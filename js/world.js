/* Open World: streams the ground, buildings and trees around you, at any height. */
(function () {
  'use strict';
  const OW = window.OW, T = THREE, G = OW.geo, U = OW.U, { merc } = G, N = 32, V = N + 1;
  const W = (OW.world = { tiles: new Map(), cities: new Map(), quality: 0.85, paint: [], version: 0, stats: { ground: 0, waiting: 0, buildings: 0, trees: 0 } });
  const scene = () => OW.view.scene;

  /* ---- workers ---- */
  const pool = [], waiting = new Map(); let nextId = 1;
  function startWorkers() {
    const src = URL.createObjectURL(new Blob(['(' + OW.workerMain.toString() + ')()'], { type: 'text/javascript' })), n = Math.min(4, Math.max(2, (navigator.hardwareConcurrency || 4) - 1));
    for (let i = 0; i < n; i++) { const w = new Worker(src), p = { w, busy: 0 }; w.onmessage = e => { const j = waiting.get(e.data.id); if (!j) return; waiting.delete(e.data.id); p.busy--; e.data.ok ? j.yes(e.data.out) : j.no(new Error(e.data.error)); }; w.onerror = e => console.warn('worker', e.message); pool.push(p); }
  }
  const tell = m => pool.forEach(p => p.w.postMessage(m));
  const ask = (p, m) => new Promise((yes, no) => { const id = nextId++; waiting.set(id, { yes, no }); p.busy++; p.w.postMessage({ ...m, id }); });
  /* sibling tiles go to the same worker, which already holds their map data */
  const owner = (z, x, y) => { const k = z > 14 ? 2 ** (z - 14) : 1, a = Math.floor(x / k), b = Math.floor(y / k); return pool[Math.abs(Math.imul(a, 31) + Math.imul(b, 17) + z * (z < 14 ? 7 : 0)) % pool.length]; };

  /* ---- things fixed to a place on Earth ---- */
  const placed = new Set();
  OW.place = (obj, lat, lon, h = 0) => { obj.matrixAutoUpdate = false; obj.userData.at = [lat, lon, h]; obj.matrix.set(...OW.frame.placing(lat, lon, h)); if (obj.userData.scale) obj.matrix.scale(obj.userData.scale); obj.matrixWorldNeedsUpdate = true; placed.add(obj); return obj; };
  OW.unplace = obj => placed.delete(obj);
  W.rebase = () => { for (const o of placed) OW.place(o, ...o.userData.at); };

  /* ---- shared terrain mesh parts ---- */
  const uv = new Float32Array((V * V + V * 4) * 2), index = [];
  for (let b = 0, i = 0; b < V; b++) for (let a = 0; a < V; a++, i++) { uv[i * 2] = a / N; uv[i * 2 + 1] = b / N; }
  for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const i = b * V + a; index.push(i, i + V, i + 1, i + 1, i + V, i + V + 1); }
  { const edge = (e, i) => (e === 0 ? i : e === 1 ? N * V + i : e === 2 ? i * V : i * V + N); for (let e = 0, o = V * V; e < 4; e++, o += V) for (let i = 0; i < V; i++) { const f = edge(e, i); uv[(o + i) * 2] = uv[f * 2]; uv[(o + i) * 2 + 1] = uv[f * 2 + 1]; if (i < N) { const p = edge(e, i), q = edge(e, i + 1), s = o + i, t = s + 1; if (e === 0 || e === 3) index.push(p, q, s, q, t, s); else index.push(p, s, q, q, s, t); } } }
  const half = []; for (let b = 0; b < N; b += 2) for (let a = 0; a < N; a += 2) { const i = b * V + a; half.push(i, i + 2 * V, i + 2, i + 2, i + 2 * V, i + 2 * V + 2); }
  { const edge = (e, i) => (e === 0 ? i : e === 1 ? N * V + i : e === 2 ? i * V : i * V + N); for (let e = 0; e < 4; e++) for (let i = 0; i < N; i += 2) { const p = edge(e, i), q = edge(e, i + 2), s = V * V + e * V + i, t = s + 2; if (e === 0 || e === 3) half.push(p, q, s, q, t, s); else half.push(p, s, q, q, s, t); } }
  const uvA = new T.BufferAttribute(uv, 2), idxA = new T.BufferAttribute(new Uint16Array(index), 1), idxB = new T.BufferAttribute(new Uint16Array(half), 1); // idxB: a quarter of the triangles

  /* ---- ground tiles ---- */
  const key = (z, x, y) => z + '/' + x + '/' + y;
  function tile(z, x, y) {
    const k = key(z, x, y); let t = W.tiles.get(k); if (t) return t;
    const s = 2 ** z, lat = merc.lat((y + 0.5) / s), lon = merc.lon((x + 0.5) / s), S = (2 * Math.PI * G.R * Math.cos(lat * G.D2R)) / s;
    t = { k, z, x, y, lat, lon, S, cap: y === 0 || y === s - 1 ? 560000 : 0, frame: new G.Frame(lat, lon), mesh: null, lo: -50, hi: z < 6 ? 9000 : z < 11 ? 3000 : 600, state: 0, painted: -1, used: 0, fails: 0, sphere: new T.Sphere() };
    if (z >= 11) { const g = W.heightAt(lat, lon); if (g !== null) { t.lo = g - 150; t.hi = g + 200; } }
    W.tiles.set(k, t); return t;
  }
  const tmp = [0, 0, 0], vec = new T.Vector3(), frustum = new T.Frustum(), pm = new T.Matrix4();
  function seen(t, cam, d) {
    if (d < t.S * 0.75) return true;
    const sag = (t.S * t.S) / (4 * G.R), r = (t.z < 4 ? t.S * 0.95 : Math.hypot(t.S * 0.76, (t.hi - t.lo) / 2 + sag)) + t.cap; OW.frame.toWorld(t.lat, t.lon, (t.lo + t.hi) / 2 - (t.z < 4 ? 0 : sag / 2), tmp);
    t.sphere.center.set(tmp[0], tmp[1], tmp[2]); t.sphere.radius = r; if (!frustum.intersectsSphere(t.sphere)) return false;
    // over the horizon?
    const h = Math.max(2, cam.h), reach = Math.sqrt(h * (2 * G.R + h)) + Math.sqrt(Math.max(0, t.hi) * 2 * G.R) + r; vec.set(tmp[0], tmp[1], tmp[2]); return vec.distanceTo(OW.view.camera.position) < reach * 1.02;
  }
  function gap(t, cam) { // metres from the eye to the nearest part of a tile
    const p = t.frame.toWorld(cam.lat, cam.lon, cam.h, tmp), a = t.S / 2, dx = Math.max(0, Math.abs(p[0]) - a), dz = Math.max(0, Math.abs(p[2]) - a), sag = (a * a) / (2 * G.R), dy = Math.max(0, p[1] - t.hi, t.lo - sag - p[1]); return Math.hypot(dx, dy, dz);
  }
  let show = [], wish = [];
  function visit(z, x, y, cam, K, top) {
    const t = tile(z, x, y), d = gap(t, cam); t.used = W.tick; t.d = d;
    if (z > 1 && !seen(t, cam, d)) return true;
    if (z >= top || (z > 2 && d > t.S * K)) { if (!t.mesh || t.painted !== W.version) wish.push([d / t.S + (t.mesh ? 6 : 0) + (z < 6 ? -4 : 0), t]); if (t.mesh) { show.push(t); return true; } return false; }
    const mark = show.length; let ok = true; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) ok = visit(z + 1, x * 2 + i, y * 2 + j, cam, K, top) && ok;
    if (ok) return true;
    if (t.mesh) { show.length = mark; show.push(t); if (t.painted !== W.version) wish.push([9, t]); return true; }
    if (z < 3 || z % 3 === 2) wish.push([-3 + z * 0.05 + d / t.S, t]); // a coarse stand-in, quickly
    return false;
  }
  function finish(t, o, repaint) {
    const map = new T.Texture(o.image); map.colorSpace = T.SRGBColorSpace; map.flipY = false; map.generateMipmaps = true; map.minFilter = T.LinearMipmapLinearFilter; map.anisotropy = W.quality > 0.8 ? 4 : 2; map.needsUpdate = true;
    const mask = new T.DataTexture(o.mask, 256, 256, T.RGBAFormat); mask.minFilter = T.LinearMipmapLinearFilter; mask.magFilter = T.LinearFilter; mask.generateMipmaps = true; mask.needsUpdate = true;
    map.onUpdate = () => { if (o.image.close) o.image.close(); map.onUpdate = null; };
    if (!repaint || !t.mesh) {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(o.pos, 3)); g.setAttribute('aH', new T.BufferAttribute(o.hgt, 1)); g.setAttribute('uv', uvA); g.setIndex(idxA); t.lo = o.lo; t.hi = o.hi; t.hgt = o.hgt;
      g.boundingSphere = new T.Sphere(new T.Vector3(0, (o.lo + o.hi) / 2, 0), (t.z < 5 ? t.S * 1.2 : Math.hypot(t.S * 0.76, (o.hi - o.lo) / 2 + (t.S * t.S) / (4 * G.R))) + t.cap);
      const m = OW.gfx.ground(); m.uniforms.uGrain.value = 14 * 2 ** (18 - t.z); m.uniforms.uTiny.value = t.z < 13 ? 0.8 : 1; t.mesh = new T.Mesh(g, m); t.mesh.visible = false; scene().add(t.mesh); OW.place(t.mesh, t.lat, t.lon);
    } else { t.mesh.material.uniforms.uMap.value.dispose(); t.mesh.material.uniforms.uMask.value.dispose(); }
    t.mesh.material.uniforms.uMap.value = map; t.mesh.material.uniforms.uMask.value = mask;
  }
  function drop(t) { if (t.mesh) { OW.unplace(t.mesh); scene().remove(t.mesh); t.mesh.geometry.deleteAttribute('uv'); t.mesh.geometry.setIndex(null); t.mesh.geometry.dispose(); t.mesh.material.uniforms.uMap.value.dispose(); t.mesh.material.uniforms.uMask.value.dispose(); t.mesh.material.dispose(); } W.tiles.delete(t.k); }
  const arrived = [];
  function fetchGround(t) {
    const p = owner(t.z, t.x, t.y); if (p.busy >= 5) return false; t.state = 1; const ver = W.version, repaint = !!t.mesh;
    ask(p, { type: 'ground', z: t.z, x: t.x, y: t.y, paintOnly: repaint, size: 512 }).then(o => arrived.push([t, o, ver, repaint]), e => { t.state = 0; t.fails++; t.retry = performance.now() + 2500 * t.fails; W.lastError = e.message; });
    return true;
  }

  /* ---- height of the ground, matching what is drawn ---- */
  W.heightAt = (lat, lon) => {
    const mx = merc.x(lon), my = merc.y(lat);
    for (let z = 18; z > 1; z--) { const s = 2 ** z, fx = mx * s, fy = my * s, x = Math.floor(fx), y = Math.floor(fy), t = W.tiles.get(key(z, x, y)); if (!t || !t.hgt) continue; const u = (fx - x) * N, v = (fy - y) * N, i = Math.min(N - 1, u | 0), j = Math.min(N - 1, v | 0), a = u - i, b = v - j, h = t.hgt, q = j * V + i; return (h[q] * (1 - a) + h[q + 1] * a) * (1 - b) + (h[q + V] * (1 - a) + h[q + V + 1] * a) * b; }
    return null;
  };

  /* ---- buildings and trees, one block per map tile ---- */
  let matCity, matDepth, treeNear, treeFar, matTree, matTreeDepth;
  function cityMaterials() { matCity = OW.gfx.city(); matDepth = OW.gfx.cityDepth(); treeNear = OW.gfx.treeShape(1); treeFar = OW.gfx.treeShape(0); matTree = OW.gfx.tree(); matTreeDepth = OW.gfx.treeDepth(); W.matCity = matCity; }
  const instanced = (base, at, look) => { const g = new T.InstancedBufferGeometry(); for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.setIndex(base.index); g.setAttribute('iAt', at); g.setAttribute('iLook', look); return g; };
  function buildCity(c, o) {
    c.o = o; c.group = new T.Group(); c.count = o.info.length / 8;
    if (o.idx.length) {
      // sixteen cells share the same points, so whatever is behind you or far away can be skipped
      const A = { aPos: new T.BufferAttribute(o.pos, 4), aNrm: new T.BufferAttribute(o.nrm, 4), aUv: new T.BufferAttribute(o.uvs, 2), aCol: new T.BufferAttribute(o.col, 4, true) }, ix = new T.BufferAttribute(o.idx, 1); c.cells = [];
      for (let i = 0; i < 16; i++) {
        const L = o.cells.subarray(i * 4, i * 4 + 4); if (L[3] === L[0]) continue; const g = new T.BufferGeometry(); for (const k in A) g.setAttribute(k, A[k]); g.setIndex(ix); g.setDrawRange(L[0], L[3] - L[0]);
        const b = o.boxes.subarray(i * 6, i * 6 + 6), mid = new T.Vector3((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2), r = Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2; g.boundingSphere = new T.Sphere(mid.clone().multiplyScalar(20), r * 20);
      const m = new T.Mesh(g, matCity); m.renderOrder = -2; m.scale.setScalar(0.05); m.updateMatrix(); // drawn first: hides the ground behind it, which then costs nothing
      c.cells.push({ m, L, mid, r }); c.group.add(m); OW.gfx.castShadow(m, matDepth);
      }
    }
    c.trees = []; const tr = o.trees, q = c.S / 4;
    for (let i = 0; i < 16; i++) { const a = tr.from[i], b = tr.from[i + 1]; if (a === b) continue; const at = new T.InstancedBufferAttribute(tr.at.subarray(a * 4, b * 4), 4), look = new T.InstancedBufferAttribute(tr.look.subarray(a * 4, b * 4), 4, true); let lo = 1e9, hi = -1e9; for (let k = a; k < b; k++) { const y = tr.at[k * 4 + 1]; if (y < lo) lo = y; if (y > hi) hi = y; }
      const cx = ((i % 4) - 1.5) * q, cz = ((i >> 2) - 1.5) * q, sp = new T.Sphere(new T.Vector3(cx, (lo + hi) / 2 + 6, cz), Math.hypot(q * 0.72, (hi - lo) / 2 + 12)), pair = [treeNear, treeFar].map((s, f) => { const g = instanced(s, at, look); g.boundingSphere = sp; const m = new T.Mesh(g, matTree); m.renderOrder = -1; m.visible = false; c.group.add(m); if (!f) OW.gfx.castShadow(m, matTreeDepth); return m; }); c.trees.push({ near: pair[0], far: pair[1], n: b - a, c: sp.center }); }
    scene().add(c.group); OW.place(c.group, c.lat, c.lon, o.y0); c.ready = true; for (const f of W.onCity) f(c);
  }
  W.onCity = new Set(); W.offCity = new Set();
  function dropCity(c) { if (c.group) { for (const f of W.offCity) f(c); OW.unplace(c.group); scene().remove(c.group); c.group.traverse(m => { if (m.geometry) { OW.gfx.dropShadow(m); if (m.material !== matCity) { for (const k of ['position', 'normal', 'aPart']) m.geometry.deleteAttribute(k); m.geometry.setIndex(null); } m.geometry.dispose(); } }); } W.cities.delete(c.k); }
  function cityList(cam) {
    const R1 = (cam.agl > 5200 ? 0 : Math.min(3300, 1500 + cam.agl * 0.9)) * W.quality, s = 2 ** 14, fx = merc.x(cam.lon) * s, fy = merc.y(cam.lat) * s, S = (2 * Math.PI * G.R * Math.cos(cam.lat * G.D2R)) / s, n = Math.ceil(R1 / S), out = [];
    // across the date line the tile column wraps round; near the poles tiles shrink, so more of them are needed for the same ground
    if (R1) for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const x0 = Math.floor(fx) + i, y = Math.floor(fy) + j; if (y < 0 || y >= s) continue; const x = ((x0 % s) + s) % s, dx = Math.max(0, x0 - fx, fx - x0 - 1) * S, dy = Math.max(0, y - fy, fy - y - 1) * S, d = Math.hypot(dx, dy); if (d < R1) out.push([d, x, y, S]); }
    out.sort((a, b) => a[0] - b[0]); return [out.slice(0, Math.max(14, Math.min(30, Math.ceil((Math.PI * R1 * R1) / (S * S)) + 4))), R1];
  }
  function grid(c) { // which buildings are near a spot
    if (c.grid) return c.grid; const o = c.o, m = new Map(); for (let b = 0; b < c.count; b++) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = o.start[b]; i < o.start[b + 1]; i++) { const x = o.ring[i * 2], z = o.ring[i * 2 + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } for (let j = Math.floor(z0 / 32); j <= Math.floor(z1 / 32); j++) for (let i = Math.floor(x0 / 32); i <= Math.floor(x1 / 32); i++) { const k = j * 4096 + i; let l = m.get(k); if (!l) m.set(k, (l = [])); l.push(b); } } return (c.grid = m);
  }
  W.cityAt = (lat, lon) => { const s = 2 ** 14; return W.cities.get(Math.floor(merc.x(lon) * s) + '/' + Math.floor(merc.y(lat) * s)); };
  W.inside = (c, b, x, z) => { const o = c.o; let hit = false; for (let i = o.start[b], e = o.start[b + 1], j = e - 1; i < e; j = i++) { const xi = o.ring[i * 2], zi = o.ring[i * 2 + 1], xj = o.ring[j * 2], zj = o.ring[j * 2 + 1]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit; } return hit; };
  W.houseAt = (c, x, z) => { const l = grid(c).get(Math.floor(z / 32) * 4096 + Math.floor(x / 32)); if (l) for (const b of l) if (W.inside(c, b, x, z)) return b; return -1; }; // which house of a block stands on this spot, in the block's own metres
  W.buildingAt = (lat, lon) => { const c = W.cityAt(lat, lon); if (!c || !c.ready) return null; const p = c.frame.toWorld(lat, lon, 0, [0, 0, 0]), l = grid(c).get(Math.floor(p[2] / 32) * 4096 + Math.floor(p[0] / 32)); if (l) for (const b of l) if (W.inside(c, b, p[0], p[2])) { if (U.uYear.value < 9000 && c.years && c.years[b] > U.uYear.value) continue; return { city: c, b, top: c.o.info[b * 8 + 1], base: c.o.info[b * 8], height: c.o.info[b * 8 + 7] }; } return null; };
  /* give every building of a block a year (0 = unknown) */
  W.setYears = (c, years) => { c.years = years; if (!c.cells) return; const a = new Float32Array(c.o.pos.length / 4), o = c.o.info; for (let b = 0; b < c.count; b++) a.fill(years[b], o[b * 8 + 2], o[b * 8 + 2] + o[b * 8 + 3]); const y = new T.BufferAttribute(a, 1); for (const q of c.cells) q.m.geometry.setAttribute('aYear', y); };

  /* ---- what the layers drape over the ground ---- */
  const drapes = new Map();
  function sendDrapes() { const l = [...drapes.values()].map(({ seen, ...o }) => o).sort((a, b) => (a.order || 0) - (b.order || 0)); tell({ type: 'overlays', list: l }); W.version++; U.uGlow.value = Math.max(0, ...l.map(o => o.glow || 0)); U.uCity.value = l.some(o => o.emit) ? 0.95 : 0; U.uGhost.value = Math.max(0, ...l.map(o => o.ghost || 0)); }
  W.drape = o => { const id = 'd' + nextId++, box = o.area && [merc.x(o.area[0]), merc.y(o.area[3]), merc.x(o.area[2]), merc.y(o.area[1])]; drapes.set(id, { ...o, id, box }); sendDrapes(); const seen = { hit: 0, miss: 0 }; drapes.get(id).seen = seen; return { seen, set: p => { if (!drapes.has(id)) return; Object.assign(drapes.get(id), p); sendDrapes(); }, shapes: d => { tell({ type: 'shapes', id, data: d }); W.version++; }, off: () => { if (drapes.delete(id)) { tell({ type: 'shapes', id, data: null }); sendDrapes(); } } }; };
  W.pois = (x, y) => ask(owner(14, x, y), { type: 'pois', x, y });
  W.features = q => ask(pool[Math.abs(q.x * 7 + q.y * 13) % pool.length], { type: 'features', ...q });

  /* ---- keep up with the camera ---- */
  W.init = async () => {
    startWorkers(); cityMaterials(); W.tick = 0;
    const tj = await OW.net.json('https://tiles.openfreemap.org/planet', { keep: 43200 }); W.source = tj.tiles[0];
    tell({ type: 'config', cfg: { vector: W.source, page: /^http/.test(location.protocol) ? location.origin + '/' : '', winter: OW.sky.winter(OW.cam.lat, OW.time.ms()) } }); W.started = true;
  };
  let clock = 0;
  W.update = (dt, cam) => {
    if (!W.started) return; const c3 = OW.view.camera, now = performance.now(); clock += dt;
    // textures go to the graphics card a few at a time, so arriving tiles never cause a stutter
    for (let n = 0; n < (cam.flight ? 3 : 2) && arrived.length; n++) { const [t, o, ver, re] = arrived.shift(); for (const [id, ok] of o.sheets) { const d = drapes.get(id); if (d && d.seen) d.seen[ok ? 'hit' : 'miss']++; } t.state = 0; t.fails = 0; W.paint.push(o.ms); if (W.paint.length > 60) W.paint.shift(); if (W.tiles.get(t.k) !== t) { if (o.image.close) o.image.close(); n--; continue; } finish(t, o, re); t.painted = ver; }
    if (clock < 0.09) return; clock = 0; W.tick++;
    pm.multiplyMatrices(c3.projectionMatrix, c3.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
    const px = (innerHeight * OW.view.ratio) / (2 * Math.tan((cam.fov * G.D2R) / 2)), rush = cam.flight && cam.flight.t < 0.7 ? 0.5 : 1, K = Math.min(2.1, (px / 620) * W.quality * rush), top = 18; // coarser while rushing past
    show = []; wish = []; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) visit(1, x, y, cam, K, top);
    const on = new Set(show); for (const t of W.tiles.values()) if (t.mesh && (t.mesh.visible = on.has(t))) { const i = t.z < 6 || t.d < t.S * 0.4 ? idxA : idxB; if (t.mesh.geometry.index !== i) t.mesh.geometry.setIndex(i); }
    const [near, R1] = cityList(cam); let built = 0;
    for (const [d, x, y, S] of near) { const k = x + '/' + y; let c = W.cities.get(k); if (!c) { const s = 2 ** 14, lat = merc.lat((y + 0.5) / s), lon = merc.lon((x + 0.5) / s); c = { k, x, y, S, lat, lon, frame: new G.Frame(lat, lon) }; W.cities.set(k, c); } c.used = W.tick; c.d = d; if (!c.busy && !c.ready && now > (c.retry || 0)) wish.push([0.9 + d / 900, c, 1]); }
    wish.sort((a, b) => a[0] - b[0]); let started = 0;
    for (const [, t, isCity] of wish) {
      if (started > 10) break;
      if (isCity) { const p = owner(14, t.x, t.y); if (p.busy >= 5) continue; t.busy = true; started++; ask(p, { type: 'city', x: t.x, y: t.y }).then(o => { t.busy = false; if (W.cities.get(t.k) === t) buildCity(t, o); }, e => { t.busy = false; t.retry = performance.now() + 6000; W.lastError = e.message; }); }
      else if (t.state === 0 && now > (t.retry || 0) && fetchGround(t)) started++;
    }
    W.stats.waiting = wish.length; W.stats.ground = show.length;
    // trees thin out with distance
    let nt = 0; for (const c of W.cities.values()) if (c.ready) { c.group.visible = c.d < R1 * 1.25 && c.used > W.tick - 25; built += c.count; const p = c.frame.toWorld(cam.lat, cam.lon, cam.h, [0, 0, 0]); p[1] -= c.o.y0; if (c.cells) for (const q of c.cells) { const r = Math.hypot(p[0] - q.mid.x, p[1] - q.mid.y, p[2] - q.mid.z) - q.r, k = r < 800 * W.quality ? 3 : r < 1700 * W.quality ? 2 : 1; q.m.geometry.setDrawRange(q.L[0], q.L[k] - q.L[0]); q.m.visible = q.L[k] > q.L[0]; } for (const t of c.trees) { const d = Math.hypot(p[0] - t.c.x, p[1] - t.c.y, p[2] - t.c.z) - c.S / 8, f = d < 200 ? 1 : d < 600 ? 0.7 : d < 1200 ? 0.42 : 0.2, near = d < 230 * W.quality; t.near.visible = near; t.far.visible = !near && d < 2600 * W.quality; const n = Math.ceil(t.n * f * Math.min(1, 0.4 + 0.6 * W.quality)); t.near.geometry.instanceCount = t.far.geometry.instanceCount = n; if (c.group.visible) nt += n; } }
    W.stats.buildings = built; W.stats.trees = nt;
    OW.sky.urban = Math.min(1, built / 5000) * (cam.agl > 5200 ? 0.6 : 1);
    if (W.tick % 12 === 0) { const all = [...W.tiles.values()]; const held = all.filter(t => t.mesh).length; if (held > 190 || all.length > 900) { all.sort((a, b) => a.used - b.used); let n = held; for (const t of all) { if (n <= 150 && W.tiles.size <= 600) break; if (t.mesh && t.used < W.tick - 20) n--; if (t.used < W.tick - 20 && t.state === 0 && t.z > 2) drop(t); } } for (const c of W.cities.values()) if (c.used < W.tick - 120 && !c.busy) dropCity(c); }
  };
  W.busy = () => W.stats.waiting;
  /* the graphics card was reset: forget everything it held and stream it again, a little lighter */
  W.restart = () => { for (const t of [...W.tiles.values()]) drop(t); for (const c of [...W.cities.values()]) if (c.group) dropCity(c); arrived.length = 0; W.version++; W.quality = Math.max(0.55, W.quality - 0.15); };
})();
