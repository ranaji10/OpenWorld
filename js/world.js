/* Open World: streams the ground, buildings and trees around you, at any height.

   The ground is a tree of map tiles, each with four finer ones below it. Three rules keep it from ever dropping out:
   1. a finer tile is only drawn once it has arrived, and until then its quarter of the coarser tile above it is drawn
      instead, so whatever is missing is covered by the picture one step coarser and never by one from far up the tree;
   2. the chosen set covers the ground all round you, also behind your back (there in coarser quarters, which cost no
      loading), and the graphics card skips what is off screen for each picture, so turning fast never shows a hole;
   3. a tile leaves memory only after it has gone unused for a while, and never in the middle of a picture. */
(function () {
  'use strict';
  const OW = window.OW, T = THREE, G = OW.geo, U = OW.U, { merc } = G, N = 32, V = N + 1;
  const W = (OW.world = { tiles: new Map(), cities: new Map(), quality: 0.85, paint: [], version: 0, painted: 0, sig: '', photo: false, stats: { ground: 0, waiting: 0, buildings: 0, trees: 0, held: 0, depth: 0 } });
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
  /* flat shapes cut into triangles: [{ ring: [x, z, ...], holes: [[x, z, ...]] }] -> one list of corner numbers each */
  W.triangulate = polys => ask(pool[0], { type: 'tri', polys });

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
  const uvA = new T.BufferAttribute(uv, 2);
  /* the same triangles sorted by quarter of the tile, whole and at a quarter of the count, so that any set of quarters can be drawn alone */
  const QUAD = [[[], [], [], []], [[], [], [], []]];
  for (let n = 0; n < 2; n++) { const st = n + 1, src = n ? half : index, per = (N / st) * (N / st); for (let t = 0; t < per; t++) { const a = (t % (N / st)) * st, b = Math.floor(t / (N / st)) * st; QUAD[n][(a >> 4) + 2 * (b >> 4)].push(...src.slice(t * 6, t * 6 + 6)); } let o = per * 6; for (let e = 0; e < 4; e++) for (let i = 0; i < N; i += st, o += 6) QUAD[n][e === 0 ? i >> 4 : e === 1 ? 2 + (i >> 4) : e === 2 ? 2 * (i >> 4) : 1 + 2 * (i >> 4)].push(...src.slice(o, o + 6)); }
  const indices = new Map(), indexFor = (mask, coarse) => { const k = mask + (coarse ? 16 : 0); let a = indices.get(k); if (!a) { const l = []; for (let q = 0; q < 4; q++) if ((mask >> q) & 1) l.push(...QUAD[coarse ? 1 : 0][q]); a = new T.BufferAttribute(new Uint16Array(l), 1); indices.set(k, a); } return a; };

  /* ---- ground tiles ---- */
  const key = (z, x, y) => z + '/' + x + '/' + y;
  function tile(z, x, y) {
    const k = key(z, x, y); let t = W.tiles.get(k); if (t) return t;
    const s = 2 ** z, lat = merc.lat((y + 0.5) / s), lon = merc.lon((x + 0.5) / s), S = (2 * Math.PI * G.R * Math.cos(lat * G.D2R)) / s;
    t = { k, z, x, y, lat, lon, S, cap: y === 0 || y === s - 1 ? 560000 : 0, frame: new G.Frame(lat, lon), mesh: null, lo: -50, hi: z < 6 ? 9000 : z < 11 ? 3000 : 600, state: 0, painted: -1, used: 0, pick: -1, mask: 0, open: false, openTick: -1, fails: 0, d: 0, sphere: new T.Sphere() };
    if (z >= 11) { const g = W.heightAt(lat, lon); if (g !== null) { t.lo = g - 150; t.hi = g + 200; } }
    W.tiles.set(k, t); return t;
  }
  const tmp = [0, 0, 0], vec = new T.Vector3(), frustum = new T.Frustum(), pm = new T.Matrix4();
  function ball(t) { // the round box of a tile, in the world as it is placed right now
    const sag = (t.S * t.S) / (4 * G.R), r = (t.z < 4 ? t.S * 0.95 : Math.hypot(t.S * 0.76, (t.hi - t.lo) / 2 + sag)) + t.cap; OW.frame.toWorld(t.lat, t.lon, (t.lo + t.hi) / 2 - (t.z < 4 ? 0 : sag / 2), tmp);
    t.sphere.center.set(tmp[0], tmp[1], tmp[2]); t.sphere.radius = r; return t.sphere;
  }
  /* over the horizon: hidden whichever way you look */
  function beyond(t, cam) { const s = ball(t), h = Math.max(2, cam.h, cam.agl), reach = Math.sqrt(h * (2 * G.R + h)) + Math.sqrt(Math.max(0, t.hi) * 2 * G.R) + s.radius; return vec.copy(s.center).distanceTo(OW.view.camera.position) > reach * 1.02; }
  /* could any of it be on screen as you look now? Decides where detail is spent, not what is drawn */
  function seen(t, cam) { if (t.d < t.S * 0.6) return true; return !beyond(t, cam) && frustum.intersectsSphere(t.sphere); } // what is close counts as seen whichever way you look: a turn of the head must not find it missing
  function gap(t, cam) { // metres from the eye to the nearest part of a tile
    const p = t.frame.toWorld(cam.lat, cam.lon, cam.h, tmp), a = t.S / 2, dx = Math.max(0, Math.abs(p[0]) - a), dz = Math.max(0, Math.abs(p[2]) - a), sag = (a * a) / (2 * G.R), dy = Math.max(0, p[1] - t.hi, t.lo - sag - p[1]); return Math.hypot(dx, dy, dz);
  }
  let show = [], wish = [];
  const kid = Array.from({ length: 24 }, () => [null, null, null, null]);
  const kids = (t, cam) => { const l = kid[t.z]; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const c = tile(t.z + 1, t.x * 2 + i, t.y * 2 + j); c.d = gap(c, cam); l[j * 2 + i] = c; } return l; };
  /* ask for a missing tile, and straight away for the finer ones that will be wanted under it */
  function want(c, p, cam, K, top) {
    c.used = W.tick; wish.push([p, c]);
    if (c.z >= top || c.d >= c.S * K) return;
    for (const g of kids(c, cam)) if (!g.mesh && seen(g, cam)) want(g, c.d / c.S + g.z * 0.2, cam, K, top);
  }
  const draw = (t, mask) => { t.pick = W.tick; t.mask = mask; show.push(t); if (t.painted !== W.version) wish.push([9 + t.d / t.S, t]); };
  /* t has arrived and is in sight. Each quarter of it is drawn by its finer tile if that one is wanted and here, and by t itself otherwise */
  function visit(t, cam, K, top) {
    t.used = W.tick; const z = t.z;
    if (z >= top || (z > 2 && t.d >= t.S * K * (t.open ? 1.12 : 1))) { t.open = false; draw(t, 15); return; }
    const l = kids(t, cam), a = l[0], b = l[1], c = l[2], d = l[3]; let mask = 0; t.open = true; t.openTick = W.tick; // (the list is copied: the tiles below use it again)
    for (let q = 0; q < 4; q++) {
      const k = q === 0 ? a : q === 1 ? b : q === 2 ? c : d, on = seen(k, cam);
      if (k.mesh) { if (on) visit(k, cam, K, top); else { k.open = false; draw(k, 15); } } // out of sight but still in memory: drawn as it is, and free to be forgotten
      else { mask |= 1 << q; if (on) want(k, t.d / t.S + k.z * 0.2, cam, K, top); }
    }
    if (mask) draw(t, mask);
  }
  function finish(t, o, repaint, photo) {
    const map = new T.Texture(o.image); map.colorSpace = T.SRGBColorSpace; map.flipY = false; map.generateMipmaps = true; map.minFilter = T.LinearMipmapLinearFilter; map.anisotropy = W.quality > 0.8 ? 4 : 2; map.needsUpdate = true;
    const mask = new T.DataTexture(o.mask, 256, 256, T.RGBAFormat); mask.minFilter = T.LinearMipmapLinearFilter; mask.magFilter = T.LinearFilter; mask.generateMipmaps = true; mask.needsUpdate = true;
    map.onUpdate = () => { if (o.image.close) o.image.close(); map.onUpdate = null; };
    if (!repaint || !t.mesh) {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(o.pos, 3)); g.setAttribute('aH', new T.BufferAttribute(o.hgt, 1)); g.setAttribute('uv', uvA); g.setIndex(indexFor(15, false)); t.lo = o.lo; t.hi = o.hi; t.hgt = o.hgt;
      g.boundingSphere = new T.Sphere(new T.Vector3(0, (o.lo + o.hi) / 2, 0), (t.z < 5 ? t.S * 1.2 : Math.hypot(t.S * 0.76, (o.hi - o.lo) / 2 + (t.S * t.S) / (4 * G.R))) + t.cap);
      const m = OW.gfx.ground(); m.uniforms.uGrain.value = 14 * 2 ** (18 - t.z); m.uniforms.uTiny.value = t.z < 13 ? 0.8 : 1; t.mesh = new T.Mesh(g, m); t.mesh.visible = false; t.mesh.layers.enable(3); scene().add(t.mesh); OW.place(t.mesh, t.lat, t.lon); // layer 3: what is copied from straight above for the roofs (js/gfx.js)
    } else { t.mesh.material.uniforms.uMap.value.dispose(); t.mesh.material.uniforms.uMask.value.dispose(); }
    t.mesh.material.uniforms.uMap.value = map; t.mesh.material.uniforms.uMask.value = mask; t.mesh.material.uniforms.uPhoto.value = photo ? 1 : 0; W.painted++;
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
    const mx = merc.x(lon), my = merc.y(lat), at = z => { const s = 2 ** z; return W.tiles.get(key(z, Math.min(s - 1, Math.max(0, Math.floor(mx * s))), Math.min(s - 1, Math.max(0, Math.floor(my * s))))); };
    let t = at(1), best = null;
    while (t && t.hgt) { best = t; if (t.openTick !== W.tick) break; const k = at(t.z + 1); if (!k || !k.hgt || (k.pick !== W.tick && k.openTick !== W.tick)) break; t = k; } // down the tree as far as the tiles are drawn
    if (!best) return null; W.heightZ = best.z;
    const s = 2 ** best.z, u = (mx * s - best.x) * N, v = (my * s - best.y) * N, i = Math.max(0, Math.min(N - 1, u | 0)), j = Math.max(0, Math.min(N - 1, v | 0)), a = u - i, b = v - j, h = best.hgt, q = j * V + i; return (h[q] * (1 - a) + h[q + 1] * a) * (1 - b) + (h[q + V] * (1 - a) + h[q + V + 1] * a) * b;
  };

  /* ---- buildings and trees, one block per map tile ---- */
  let matCity, matDepth, treeNear, treeFar, matTree, matTreeDepth;
  function cityMaterials() { matCity = OW.gfx.city(); matDepth = OW.gfx.cityDepth(); treeNear = OW.gfx.treeShape(1); treeFar = OW.gfx.treeShape(0); matTree = OW.gfx.tree(); matTreeDepth = OW.gfx.treeDepth(); W.matCity = matCity; }
  const instanced = (base, at, look) => { const g = new T.InstancedBufferGeometry(); for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.setIndex(base.index); g.setAttribute('iAt', at); g.setAttribute('iLook', look); return g; };
  const discard = group => { OW.unplace(group); scene().remove(group); group.traverse(m => { if (m.geometry) { OW.gfx.dropShadow(m); if (m.material !== matCity) { for (const k of ['position', 'normal', 'aPart']) m.geometry.deleteAttribute(k); m.geometry.setIndex(null); } m.geometry.dispose(); } }); };
  function buildCity(c, o) {
    const old = c.group; c.o = o; c.grid = null; c.group = new T.Group(); c.count = o.info.length / 8; c.cells = null;
    o.top = -1e9; for (let b = 0; b < c.count; b++) if (o.info[b * 8 + 1] > o.top) o.top = o.info[b * 8 + 1]; // the tallest roof of the block: above it there is nothing to bump into
    if (o.idx.length) {
      // sixteen cells share the same points, so whatever is behind you or far away can be skipped
      const A = { aPos: new T.BufferAttribute(o.pos, 4), aNrm: new T.BufferAttribute(o.nrm, 4), aUv: new T.BufferAttribute(o.uvs, 2), aCol: new T.BufferAttribute(o.col, 4, true) }, ix = new T.BufferAttribute(o.idx, 1); c.cells = [];
      for (let i = 0; i < 16; i++) {
        const L = o.cells.subarray(i * 4, i * 4 + 4); if (L[3] === L[0]) continue; const g = new T.BufferGeometry(); for (const k in A) g.setAttribute(k, A[k]); g.setIndex(ix); g.setDrawRange(L[0], L[3] - L[0]);
        const b = o.boxes.subarray(i * 6, i * 6 + 6), mid = new T.Vector3((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2), r = Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2; g.boundingSphere = new T.Sphere(mid.clone().multiplyScalar(20), r * 20);
        const m = new T.Mesh(g, matCity); m.renderOrder = -2; m.scale.setScalar(0.05); m.updateMatrix(); // drawn first: hides the ground behind it, which then costs nothing
        c.cells.push({ m, L, mid, r, k: 0 }); c.group.add(m); OW.gfx.castShadow(m, matDepth);
      }
    }
    c.trees = []; const tr = o.trees, q = c.S / 4;
    for (let i = 0; i < 16; i++) { const a = tr.from[i], b = tr.from[i + 1]; if (a === b) continue; const at = new T.InstancedBufferAttribute(tr.at.subarray(a * 4, b * 4), 4), look = new T.InstancedBufferAttribute(tr.look.subarray(a * 4, b * 4), 4, true); let lo = 1e9, hi = -1e9; for (let k = a; k < b; k++) { const y = tr.at[k * 4 + 1]; if (y < lo) lo = y; if (y > hi) hi = y; }
      const cx = ((i % 4) - 1.5) * q, cz = ((i >> 2) - 1.5) * q, sp = new T.Sphere(new T.Vector3(cx, (lo + hi) / 2 + 6, cz), Math.hypot(q * 0.72, (hi - lo) / 2 + 12)), pair = [treeNear, treeFar].map((s, f) => { const g = instanced(s, at, look); g.boundingSphere = sp; const m = new T.Mesh(g, matTree); m.renderOrder = -1; m.visible = false; c.group.add(m); if (!f) OW.gfx.castShadow(m, matTreeDepth); return m; }); c.trees.push({ near: pair[0], far: pair[1], n: b - a, c: sp.center, close: false }); }
    c.group.visible = old ? old.visible : false; scene().add(c.group); OW.place(c.group, c.lat, c.lon, o.y0); if (old) discard(old); // a block built again (finer roofs have arrived) takes the old one's place within the same picture
    const first = !c.ready; c.ready = true; if (c.years) W.setYears(c, c.years); for (const f of first ? W.onCity : W.onAgain) f(c);
  }
  W.onCity = new Set(); W.offCity = new Set(); W.onAgain = new Set();
  function dropCity(c) { if (c.group) { for (const f of W.offCity) f(c); discard(c.group); } W.cities.delete(c.k); }
  function cityList(cam) {
    const R1 = (cam.agl > 5600 ? 0 : Math.min(3300, 1500 + cam.agl * 0.9)) * W.quality, s = 2 ** 14, fx = merc.x(cam.lon) * s, fy = merc.y(cam.lat) * s, S = (2 * Math.PI * G.R * Math.cos(cam.lat * G.D2R)) / s, n = Math.ceil(R1 / S), out = [];
    // across the date line the tile column wraps round; near the poles tiles shrink, so more of them are needed for the same ground
    if (R1) for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const x0 = Math.floor(fx) + i, y = Math.floor(fy) + j; if (y < 0 || y >= s) continue; const x = ((x0 % s) + s) % s, dx = Math.max(0, x0 - fx, fx - x0 - 1) * S, dy = Math.max(0, y - fy, fy - y - 1) * S, d = Math.hypot(dx, dy); if (d < R1) out.push([d, x, y, S]); }
    out.sort((a, b) => a[0] - b[0]); return [out.slice(0, Math.max(14, Math.min(30, Math.ceil((Math.PI * R1 * R1) / (S * S)) + 4))), R1];
  }

  /* ---- outlines: which house stands where. Used for clicks, for dating houses, and for not walking through walls ---- */
  function grid(c) { // which buildings are near a spot
    if (c.grid) return c.grid; const o = c.o, m = new Map(); for (let b = 0; b < c.count; b++) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = o.start[b]; i < o.start[b + 1]; i++) { const x = o.ring[i * 2], z = o.ring[i * 2 + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } for (let j = Math.floor(z0 / 32); j <= Math.floor(z1 / 32); j++) for (let i = Math.floor(x0 / 32); i <= Math.floor(x1 / 32); i++) { const k = j * 4096 + i; let l = m.get(k); if (!l) m.set(k, (l = [])); l.push(b); } } return (c.grid = m);
  }
  W.grid = grid;
  const inRing = (a, i0, i1, x, z) => { let hit = false; for (let i = i0, j = i1 - 1; i < i1; j = i++) { const xi = a[i * 2], zi = a[i * 2 + 1], xj = a[j * 2], zj = a[j * 2 + 1]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit; } return hit; };
  W.cityAt = (lat, lon) => { const s = 2 ** 14; return W.cities.get(Math.floor(merc.x(lon) * s) + '/' + Math.floor(merc.y(lat) * s)); };
  /* inside the walls of house b? A courtyard counts as outside */
  W.inside = (c, b, x, z) => { const o = c.o; if (!inRing(o.ring, o.start[b], o.start[b + 1], x, z)) return false; if (o.hown) for (let h = o.hown[b]; h < o.hown[b + 1]; h++) if (inRing(o.hole, o.hstart[h], o.hstart[h + 1], x, z)) return false; return true; };
  W.houseAt = (c, x, z) => { const l = grid(c).get(Math.floor(z / 32) * 4096 + Math.floor(x / 32)); if (l) for (const b of l) if (W.inside(c, b, x, z)) return b; return -1; }; // which house of a block stands on this spot, in the block's own metres
  /* a house that the time machine has not built yet is not there */
  W.standing = (c, b) => !(U.uYear.value < 9000 && c.years && c.years[b] > U.uYear.value);
  W.buildingAt = (lat, lon) => { const c = W.cityAt(lat, lon); if (!c || !c.ready) return null; const p = c.frame.toWorld(lat, lon, 0, [0, 0, 0]), l = grid(c).get(Math.floor(p[2] / 32) * 4096 + Math.floor(p[0] / 32)); let best = null; if (l) for (const b of l) if (W.inside(c, b, p[0], p[2]) && W.standing(c, b)) { const top = c.o.info[b * 8 + 1]; if (!best || top > best.top) best = { city: c, b, top, base: c.o.info[b * 8], height: c.o.info[b * 8 + 7], x: p[0], z: p[2] }; } return best; };
  /* give every building of a block a year (0 = unknown) */
  W.setYears = (c, years) => { c.years = years; if (!c.cells) return; const a = new Float32Array(c.o.pos.length / 4), o = c.o.info; for (let b = 0; b < c.count; b++) a.fill(years[b], o[b * 8 + 2], o[b * 8 + 2] + o[b * 8 + 3]); const y = new T.BufferAttribute(a, 1); for (const q of c.cells) q.m.geometry.setAttribute('aYear', y); };

  /* ---- what the layers drape over the ground ---- */
  const drapes = new Map();
  function sendDrapes() { const l = [...drapes.values()].map(({ seen, ...o }) => o).sort((a, b) => (a.order || 0) - (b.order || 0)); tell({ type: 'overlays', list: l }); W.version++; U.uGlow.value = Math.max(0, ...l.map(o => o.glow || 0)); U.uCity.value = l.some(o => o.emit) ? 0.95 : 0; U.uGhost.value = Math.max(0, ...l.map(o => o.ghost || 0)); W.photo = l.some(o => o.roofs); U.uRoofs.value = W.photo ? 1 : 0; } // roofs: an aerial photo sharp enough to show the roofs, which the houses then wear (js/gfx.js)
  W.drape = o => { const id = 'd' + nextId++, sq = a => a && [merc.x(a[0]), merc.y(a[3]), merc.x(a[2]), merc.y(a[1])], box = sq(o.area), hole = sq(o.except); drapes.set(id, { ...o, id, box, hole }); /* except: an area another, sharper picture covers, so this one is not fetched there */ sendDrapes(); const seen = { hit: 0, miss: 0 }; drapes.get(id).seen = seen; return { seen, set: p => { if (!drapes.has(id)) return; Object.assign(drapes.get(id), p); sendDrapes(); }, shapes: d => { tell({ type: 'shapes', id, data: d }); W.version++; }, off: () => { if (drapes.delete(id)) { tell({ type: 'shapes', id, data: null }); sendDrapes(); } } }; };
  W.pois = (x, y) => ask(owner(14, x, y), { type: 'pois', x, y });
  W.features = q => ask(pool[Math.abs(q.x * 7 + q.y * 13) % pool.length], { type: 'features', ...q });

  /* ---- keep up with the camera ---- */
  W.init = async () => {
    startWorkers(); cityMaterials(); W.tick = 0;
    const tj = await OW.net.json('https://tiles.openfreemap.org/planet', { keep: 43200 }); W.source = tj.tiles[0];
    const font = (f, range) => [new URL('fonts/' + f, document.baseURI).href, range]; // the workers paint street names and need the lettering themselves
    tell({ type: 'config', cfg: { vector: W.source, page: /^http/.test(location.protocol) ? location.origin + '/' : '', winter: OW.sky.winter(OW.cam.lat, OW.time.ms()), fonts: [font('sofiasans-latin.woff2', 'U+0000-00FF, U+0131, U+0152-0153, U+2000-206F'), font('sofiasans-latin-ext.woff2', 'U+0100-02BA, U+1E00-1E9F, U+1EF2-1EFF')] } }); W.started = true;
  };
  /* a block of houses: straight away with the roof shapes this browser already knows, later once more if OpenStreetMap has better ones */
  function askCity(c, tags) {
    const p = owner(14, c.x, c.y); c.busy = true;
    return ask(p, { type: 'city', x: c.x, y: c.y, tags }).then(o => { c.busy = false; if (W.cities.get(c.k) === c) buildCity(c, o); }, e => { c.busy = false; c.retry = performance.now() + 6000; W.lastError = e.message; });
  }
  function startCity(c) { c.busy = true; const R = OW.osm; (R ? R.known(c.x, c.y) : Promise.resolve(null)).then(t => { if (t !== null) c.roofs = 2; askCity(c, t); }, () => askCity(c, null)); }
  let roofBusy = false;
  function roofs(cam, now) { // one block at a time, the nearest first, and only when you are low and unhurried
    const R = OW.osm; if (!R || roofBusy || cam.flight || cam.agl > 1500 || cam.speed > 90 || !R.free(now)) return; let best = null;
    for (const c of W.cities.values()) if (c.ready && !c.busy && !c.roofs && c.d < 650 && now > (c.roofRetry || 0) && (!best || c.d < best.d)) best = c;
    if (!best) return; roofBusy = true; best.roofs = 1;
    R.roofs(best.x, best.y).then(t => { roofBusy = false; best.roofs = 2; if (t && t.length > 12 && W.cities.get(best.k) === best) askCity(best, t); }, () => { roofBusy = false; best.roofs = 0; best.roofRetry = performance.now() + 90000; });
  }
  let clock = 0;
  W.update = (dt, cam) => {
    if (!W.started) return; const c3 = OW.view.camera, now = performance.now(); clock += dt;
    // textures go to the graphics card a few at a time, so arriving tiles never cause a stutter
    for (let n = 0; n < (cam.flight || !W.settled ? 3 : 2) && arrived.length; n++) { const [t, o, ver, re] = arrived.shift(); let photo = false, over = -1e9; for (const [id, ok] of o.sheets) { const d = drapes.get(id); if (d && d.seen) d.seen[ok ? 'hit' : 'miss']++; if (d && ok && d.solid && (d.order || 0) >= over) { over = d.order || 0; photo = !!d.roofs; } } /* photo: the picture that lies on top here is an aerial photo, so the roofs may wear it; an old map laid over it is no roof */ t.state = 0; t.fails = 0; W.paint.push(o.ms); if (W.paint.length > 60) W.paint.shift(); if (W.tiles.get(t.k) !== t) { if (o.image.close) o.image.close(); n--; continue; } finish(t, o, re, photo); t.painted = ver; }
    if (clock < 0.09) return; clock = 0; W.tick++;
    pm.multiplyMatrices(c3.projectionMatrix, c3.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
    const px = (innerHeight * OW.view.ratio) / (2 * Math.tan((cam.fov * G.D2R) / 2)), rush = cam.flight && cam.flight.t < 0.7 ? 0.5 : 1, K = Math.min(2.1, (px / 620) * W.quality * rush), top = 18; // coarser while rushing past
    // forgetting comes first, so that no tile is dropped between being chosen and being drawn
    if (W.tick % 12 === 0) { const all = [...W.tiles.values()]; let held = 0; for (const t of all) if (t.mesh) held++; if (held > 200 || all.length > 1200) { all.sort((a, b) => a.used - b.used); for (const t of all) { if (held <= 170 && W.tiles.size <= 800) break; if (t.used < W.tick - 20 && t.state === 0 && t.z > 1) { if (t.mesh) held--; drop(t); } } } W.stats.held = held; for (const c of W.cities.values()) if (c.used < W.tick - 120 && !c.busy) dropCity(c); }
    show = []; wish = []; let roots = 0;
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const t = tile(1, x, y); t.used = W.tick; t.d = gap(t, cam); if (t.mesh) { roots++; visit(t, cam, K, top); } else wish.push([-9, t]); }
    let deep = 0; for (const t of W.tiles.values()) { if (!t.mesh) continue; if ((t.mesh.visible = t.pick === W.tick && !beyond(t, cam))) { const i = indexFor(t.mask, !(t.z < 6 || t.d < t.S * 0.4)); if (t.mesh.geometry.index !== i) t.mesh.geometry.setIndex(i); if (t.d < 1 && t.z > deep) deep = t.z; } }
    const [near, R1] = cityList(cam); let built = 0;
    for (const [d, x, y, S] of near) { const k = x + '/' + y; let c = W.cities.get(k); if (!c) { const s = 2 ** 14, lat = merc.lat((y + 0.5) / s), lon = merc.lon((x + 0.5) / s); c = { k, x, y, S, lat, lon, frame: new G.Frame(lat, lon), roofs: 0 }; W.cities.set(k, c); } c.used = W.tick; c.d = d; if (!c.busy && !c.ready && now > (c.retry || 0)) wish.push([0.9 + d / 900, c, 1]); }
    wish.sort((a, b) => a[0] - b[0]); let started = 0, missing = 0;
    for (const [p, t, isCity] of wish) {
      if (p < 9) missing++; if (started > 10) continue;
      if (isCity) { if (owner(14, t.x, t.y).busy >= 5) continue; started++; startCity(t); }
      else if (t.state === 0 && now > (t.retry || 0) && fetchGround(t)) started++;
    }
    W.stats.waiting = wish.length; W.stats.missing = missing; W.stats.ground = show.length; W.stats.depth = deep;
    { let h = 0; for (const t of show) h = (Math.imul(h, 31) + t.z * 7 + t.x * 13 + t.y * 17 + t.mask) | 0; W.sig = W.painted + ':' + h; } // changes whenever the ground looks different: other tiles drawn, or a new picture on one
    if (!W.settled && roots === 4 && (missing === 0 || deep >= Math.min(top, 15))) W.settled = true; // enough of the ground stands to lift the curtain
    // houses thin out with distance, in steps that do not flip back and forth; trees thin out one by one
    U.uStand.value = 1 - OW.sky.smooth(4300, 5500, cam.agl);
    let nt = 0; const qa = 800 * W.quality, qb = 1700 * W.quality;
    for (const c of W.cities.values()) if (c.ready) {
      c.group.visible = c.d < R1 * (c.group.visible ? 1.32 : 1.22) && c.used > W.tick - 25; built += c.count; const p = c.frame.toWorld(cam.lat, cam.lon, cam.h, [0, 0, 0]); p[1] -= c.o.y0;
      if (c.cells) for (const q of c.cells) { const r = Math.hypot(p[0] - q.mid.x, p[1] - q.mid.y, p[2] - q.mid.z) - q.r; let k = q.k || 1; if (k === 3) { if (r > qa * 1.07) k = r > qb * 1.07 ? 1 : 2; } else if (k === 2) { if (r < qa * 0.93) k = 3; else if (r > qb * 1.07) k = 1; } else if (r < qb * 0.93) k = r < qa * 0.93 ? 3 : 2; q.k = k; q.m.geometry.setDrawRange(q.L[0], q.L[k] - q.L[0]); q.m.visible = q.L[k] > q.L[0]; }
      for (const t of c.trees) { const d = Math.hypot(p[0] - t.c.x, p[1] - t.c.y, p[2] - t.c.z) - c.S / 8, f = d < 150 ? 1 : d < 700 ? 1 - ((d - 150) / 550) * 0.5 : d < 1600 ? 0.5 - ((d - 700) / 900) * 0.3 : 0.2; t.close = d < (t.close ? 255 : 225) * W.quality; t.near.visible = t.close; t.far.visible = !t.close && d < 2600 * W.quality; const n = Math.ceil(t.n * f * Math.min(1, 0.4 + 0.6 * W.quality)); t.near.geometry.instanceCount = t.far.geometry.instanceCount = n; if (c.group.visible) nt += n; }
    }
    W.stats.buildings = built; W.stats.trees = nt;
    OW.sky.urban = Math.min(1, built / 5000) * (cam.agl > 5200 ? 0.6 : 1);
    if (W.tick % 4 === 0) roofs(cam, now);
  };
  W.busy = () => W.stats.missing || 0;
  /* the graphics card was reset: forget everything it held and stream it again, a little lighter */
  W.restart = () => { for (const t of [...W.tiles.values()]) drop(t); for (const c of [...W.cities.values()]) if (c.group) dropCity(c); arrived.length = 0; W.version++; W.settled = false; W.quality = Math.max(0.55, W.quality - 0.15); };
})();
