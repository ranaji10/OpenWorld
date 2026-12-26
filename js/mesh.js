/* Open World: a city as a plane photographed it, in 3D.

   Some cities have had themselves photographed from all sides and turned into one textured surface: every roof, wall and
   tree as it stood that summer. Where such a model is open data and a web page may read it, it takes the place of the
   drawn houses, the drawn trees and the land beneath them.

   A model is a tree of pieces. Far away one coarse piece stands for a whole quarter; as you come closer it is exchanged
   for its four finer ones, down to pieces the size of a house. What decides is how large a piece appears on the screen,
   so the number of pieces in the picture stays about the same at any height.
   - A piece is only shown once it has arrived. Until then the coarser one above it stays, and where there is none the
     drawn world shows through, so nothing is ever missing.
   - Reading, unpacking and placing a piece is done by a worker. The page itself only hands the result to the graphics card,
     two pieces a picture at most.
   - Pieces not looked at for a while are forgotten, so the memory of the graphics card stays within bounds.

   A city is one line in CITIES below. Read today: Esri I3S scene services holding an integrated mesh (version 1.7 and later). */
(function () {
  'use strict';
  const OW = window.OW, T = THREE, G = OW.geo, L = OW.layers, cam = OW.cam, A = 6378137;
  const CITIES = [
    { id: 'praha', name: 'Prague', year: 2023, url: 'https://tiles.arcgis.com/tiles/SBTXIEUGWbqzUecw/arcgis/rest/services/praha2023_merged_WM/SceneServer/layers/0', box: [14.208, 49.928, 14.722, 50.189], by: ['3D model © IPR Praha', 'https://geoportalpraha.cz/'], licence: 'CC BY 4.0' },
  ];
  OW.meshCities = CITIES;

  /* ---- the worker: fetches one piece, turns its corners into metres around the middle of the piece, decodes its photo ---- */
  OW.meshWorker = function () {
    const A = 6378137, R = 6371008.8, D = Math.PI / 180, SIZE = { Float32: 4, Float64: 8, UInt8: 1, Int8: 1, UInt16: 2, Int16: 2, UInt32: 4, Int32: 4, UInt64: 8 }, jobs = new Map();
    const get = async (u, signal, as) => { const r = await fetch(u, { signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return r[as](); };
    self.onmessage = async e => {
      const m = e.data; if (m.type === 'drop') { const a = jobs.get(m.id); if (a) a.abort(); return; }
      const ac = new AbortController(); jobs.set(m.id, ac);
      try {
        const [gb, tb] = await Promise.all([get(m.geo, ac.signal, 'arrayBuffer'), m.tex ? get(m.tex, ac.signal, 'blob') : null]);
        const n = new DataView(gb).getUint32(0, true); let o = m.offset, po = -1, uo = -1;
        for (const [k, t, c] of m.layout) { if (k === 'position') po = o; else if (k === 'uv0') uo = o; o += SIZE[t] * c * n; }
        if (po < 0 || gb.byteLength < po + n * 12) throw new Error('not a mesh');
        const src = new Float32Array(gb.slice(po, po + n * 12)), pos = new Float32Array(n * 3), uv = uo < 0 ? new Float32Array(n * 2) : new Float32Array(gb.slice(uo, uo + n * 8)), [cx, cy, cz] = m.c, deg = m.deg;
        const lat0 = deg ? cy * D : 2 * Math.atan(Math.exp(cy / A)) - Math.PI / 2, sc = Math.sin(lat0), cc = Math.cos(lat0); let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
        /* each corner: where on Earth it is, then where that lies on the flat patch round the middle of the piece (east, up, south).
           Worked out on the round Earth, so that a piece twenty kilometres wide still lies on the ground at its edges. */
        for (let i = 0; i < n; i++) {
          const dl = deg ? src[i * 3] * D : src[i * 3] / A, p = deg ? (cy + src[i * 3 + 1]) * D : 2 * Math.atan(Math.exp((cy + src[i * 3 + 1]) / A)) - Math.PI / 2, cp = Math.cos(p), sp = Math.sin(p), cl = Math.cos(dl), r = R + cz + src[i * 3 + 2];
          const x = r * cp * Math.sin(dl), y = r * (cp * cl * cc + sp * sc) - R, z = r * (cp * cl * sc - sp * cc); pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
        }
        let bm = null; if (tb) { bm = await createImageBitmap(tb, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if (m.half && bm.width > 256) { const small = await createImageBitmap(bm, { resizeWidth: bm.width >> 1, resizeHeight: bm.height >> 1, resizeQuality: 'medium' }); bm.close(); bm = small; } }
        if (ac.signal.aborted) { if (bm) bm.close(); throw new Error('dropped'); }
        self.postMessage({ id: m.id, ok: true, pos, uv, bm, ball: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2], box: [x0, z0, x1, z1] }, [pos.buffer, uv.buffer, ...(bm ? [bm] : [])]);
      } catch (err) { self.postMessage({ id: m.id, ok: false, error: String((err && err.message) || err) }); }
      jobs.delete(m.id);
    };
  };

  const P = [0, 0, 0], ball = new T.Sphere(), frustum = new T.Frustum(), pm = new T.Matrix4();
  const mlat = y => (2 * Math.atan(Math.exp(y / A)) - Math.PI / 2) * G.R2D;
  const small = matchMedia('(pointer: coarse)').matches; // a phone or a tablet: fewer and lighter pieces. (How much memory a device has is no guide: some browsers blur that figure on purpose.)

  /* one city's model, streamed while its layer is on */
  function City(def, on) {
    const nodes = new Map(), pages = new Map(), jobs = new Map(), arrived = [], shown = new Set(), src = URL.createObjectURL(new Blob(['(' + OW.meshWorker.toString() + ')()'], { type: 'text/javascript' }));
    const workers = [0, 1].map(() => { const w = new Worker(src); w.onmessage = e => { const j = jobs.get(e.data.id); if (!j) { if (e.data.bm) e.data.bm.close(); return; } jobs.delete(e.data.id); j.n.job = 0; if (e.data.ok) arrived.push([j.n, e.data]); else { j.n.state = 0; if (e.data.error !== 'dropped' && !/abort/i.test(e.data.error)) { j.n.fails = (j.n.fails || 0) + 1; j.n.retry = performance.now() + 4000 * j.n.fails; } } }; return w; });
    let info = null, tick = 0, clock = 9, nextJob = 1, loaded = 0, bytes = 0, dead = false, failed = '';
    const MAX = small ? 60 : 150, FINE = 800; let fine = []; // pieces kept at once; a piece whose ball is smaller than this stands in for the drawn houses and trees too
    /* the list of pieces comes in pages of 64, each fetched once when the walk first needs it */
    const page = p => { let q = pages.get(p); if (!q) { q = OW.net.json(`${def.url}/nodepages/${p}`, { signal: on.signal, keep: 259200, parallel: 6 }).then(j => { for (const r of j.nodes) { const c = r.obb.center, lat = info.deg ? c[1] : mlat(c[1]), k = info.deg ? 111195 : Math.cos(lat * G.D2R) * (G.R / A), h = r.obb.halfSize, m = r.mesh, geo = m && m.geometry, mat = m && m.material; nodes.set(r.index, { i: r.index, kids: r.children || [], th: info.sq ? Math.sqrt(((r.lodThreshold || 0) * 4) / Math.PI) : r.lodThreshold || 0, c, lat, lon: info.deg ? c[0] : (c[0] / A) * G.R2D, r: info.deg ? Math.hypot(h[0] * k * Math.cos(lat * G.D2R), h[1] * k, h[2]) : k * Math.hypot(h[0], h[1], h[2]), res: geo ? geo.resource : null, gdef: geo ? geo.definition || 0 : 0, tex: mat && mat.resource !== undefined ? mat.resource : null, state: 0, used: 0, mesh: null }); } q.done = true; }, e => { pages.delete(p); if (!on.signal.aborted) console.info('[mesh] a page of pieces did not arrive:', e.message || e); }); pages.set(p, q); } return q; };
    const kids = n => { let all = true; for (const i of n.kids) if (!nodes.has(i)) { all = false; page(Math.floor(i / info.per)); } return all; };
    const start = async () => {
      const j = await OW.net.json(def.url, { signal: on.signal, keep: 86400 }), wk = (j.spatialReference || {}).latestWkid || (j.spatialReference || {}).wkid, deg = wk === 4326 || wk === 4490;
      if (j.layerType !== 'IntegratedMesh' || !j.nodePages || !(deg || wk === 3857 || wk === 102100)) throw new Error('a kind of model this page cannot read yet');
      const fmt = ((j.textureSetDefinitions || [])[0] || { formats: [] }).formats.find(f => /^jpe?g$|^png$/.test(f.format));
      info = { deg, per: j.nodePages.nodesPerPage || 64, sq: /SQ$/.test(j.nodePages.lodSelectionMetricType || ''), tex: fmt ? fmt.name : null, layouts: (j.geometryDefinitions || []).map(d => { const b = d.geometryBuffers[0]; return { offset: b.offset || 8, layout: Object.entries(b).filter(([k, v]) => v && v.type && v.binding !== 'per-feature').map(([k, v]) => [k, v.type, v.component]) }; }) };
      await page(0);
    };
    const want = n => { // ask a worker for this piece
      if (n.state !== 0 || performance.now() < (n.retry || 0)) return false; const lay = info.layouts[n.gdef] || info.layouts[0], id = nextJob++; n.state = 1; n.job = id; n.w = workers[id % workers.length]; jobs.set(id, { n });
      n.w.postMessage({ id, geo: `${def.url}/nodes/${n.res}/geometries/0`, tex: info.tex !== null && n.tex !== null ? `${def.url}/nodes/${n.tex}/textures/${info.tex}` : null, c: n.c, deg: info.deg, offset: lay.offset, layout: lay.layout, half: small || n.r > 45 }); return true; // only the pieces the size of a house keep their photo at full size: the others are seen from afar, and at half size cost a quarter of the memory
    };
    const build = (n, d) => { // a piece has arrived: hand it to the graphics card
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(d.pos, 3)); g.setAttribute('uv', new T.BufferAttribute(d.uv, 2)); g.boundingSphere = new T.Sphere(new T.Vector3(d.ball[0], d.ball[1], d.ball[2]), d.ball[3]);
      const m = OW.gfx.photo(), t = new T.Texture(d.bm); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = small ? 1 : 4; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.needsUpdate = true; t.onUpdate = () => { if (d.bm && d.bm.close) d.bm.close(); t.onUpdate = null; }; m.uniforms.uMap.value = t;
      n.box = d.box; n.bytes = d.pos.byteLength + d.uv.byteLength + (d.bm ? d.bm.width * d.bm.height * 5.4 : 0); bytes += n.bytes; loaded++;
      n.mesh = new T.Mesh(g, m); n.mesh.renderOrder = -3; n.mesh.visible = false; OW.view.scene.add(n.mesh); OW.place(n.mesh, n.lat, n.lon, 0); n.state = 2; // drawn before the land and the drawn houses, so they can make way for it
    };
    const forget = n => { n.bins = null; if (n.mesh) { OW.unplace(n.mesh); OW.view.scene.remove(n.mesh); n.mesh.geometry.dispose(); const t = n.mesh.material.uniforms.uMap.value; if (t) t.dispose(); n.mesh.material.dispose(); n.mesh = null; bytes -= n.bytes; loaded--; } shown.delete(n); n.state = 0; };

    /* Walk down from the top. A piece that looks too large on the screen is exchanged for its children. Gives back whether
       this part of the model can be shown as it should be, and puts what to draw into out. */
    let f = 1, q = 1, asks = [], thin = 0; const AIM = small ? 50 : 120; // thin: how much coarser the far pieces are taken, so that a view to the horizon holds no more pieces than a view from the air
    const walk = (n, out) => {
      n.used = tick; OW.frame.toWorld(n.lat, n.lon, n.c[2], P); const c = OW.view.camera.position, d = Math.hypot(P[0] - c.x, P[1] - c.y, P[2] - c.z); ball.center.set(P[0], P[1], P[2]); ball.radius = n.r;
      const vis = d < n.r * 1.2 || frustum.intersectsSphere(ball); n.vis = vis; const size = d < n.r ? 1e9 : (2 * n.r * f) / d; // what is behind your back is kept coarser: it costs little, and a turn of the head finds something there
      const lim = n.th * q * (vis ? 1 : 3.2) * (d > 250 ? 1 + thin * Math.min(1, (d - 250) / 1200) : 1), fits = n.state === 2 && size <= lim * 2.2; // fits: sharp enough to stand in for finer pieces. A piece far too coarse for its place is not shown: the drawn world is the better picture until the fine ones are there
      if (n.kids.length && size > lim) {
        if (kids(n)) { const mine = []; let all = true; for (const i of n.kids) if (!walk(nodes.get(i), mine)) all = false; if (all || !fits) { for (const k of mine) out.push(k); return all; } out.push(n); return true; } // not all the finer ones are here yet: this one stays for all of them
        if (fits) { out.push(n); return true; } return n.res === null; // its children are not known yet
      }
      if (n.res === null) return true; if (n.state === 2) { out.push(n); return true; }
      if (n.state === 0) asks.push([(vis ? 0 : 1e6) - size, n]); n.wanted = tick; return false;
    };
    this.frame = (dt, live) => {
      if (dead || !info) return;
      for (let cost = 0; cost < (dt > 0.03 ? 1 : 3) && arrived.length; ) { const [n, d] = arrived.shift(); cost += d.bm && d.bm.width * d.bm.height > 300000 ? 3 : 1; if (n.state === 1 && !dead) build(n, d); else if (d.bm) d.bm.close(); } // a large photo alone, small ones three a picture
      clock += dt; if (clock < 0.12) return; clock = 0; tick++;
      const root = nodes.get(0); if (!root) return; const show = []; asks = [];
      if (live) {
        f = (innerHeight * OW.view.ratio) / (2 * Math.tan((cam.fov * G.D2R) / 2)); q = (small ? 1.9 : 1.5) * (0.85 / Math.max(0.55, OW.world.quality)) * (cam.flight && cam.flight.t < 0.7 ? 1.8 : 1); // coarser on a weak card, and while rushing past
        const c3 = OW.view.camera; pm.multiplyMatrices(c3.projectionMatrix, c3.matrixWorldInverse); frustum.setFromProjectionMatrix(pm); walk(root, show);
      }
      if (live) thin = show.length > AIM ? Math.min(5, thin + 0.2) : show.length < AIM * 0.7 ? Math.max(0, thin - 0.05) : thin;
      const now = new Set(show); for (const n of shown) if (!now.has(n) && n.mesh) n.mesh.visible = false; for (const n of show) { n.mesh.visible = true; n.used = tick; } shown.clear(); fine = []; for (const n of show) { shown.add(n); if (n.r < FINE || !n.vis) fine.push(n); }
      const pw = OW.U.uPart.value; for (const n of show) { let near = false; if (pw.w > 0) { OW.frame.toWorld(n.lat, n.lon, n.c[2], P); near = Math.hypot(P[0] - pw.x, P[1] - pw.y, P[2] - pw.z) < n.r + pw.w + 8; } const m = n.mesh.material; if (!!m.defines.PART !== near) { if (near) m.defines.PART = 1; else delete m.defines.PART; m.needsUpdate = true; } } /* only the pieces that reach into the shaft round walker or car are drawn with holes: that way of drawing is slower */
      asks.sort((a, b) => a[0] - b[0]); let busy = jobs.size; for (const [, n] of asks) { if (busy >= (small ? 5 : 12)) break; if (want(n)) busy++; }
      for (const [id, j] of jobs) if (j.n.wanted < tick - 8) { j.n.w.postMessage({ type: 'drop', id }); } // nobody is waiting for it any more
      if (loaded > MAX && tick % 4 === 0) { const old = [], grace = loaded > MAX * 1.4 ? 2 : 14; for (const n of nodes.values()) if (n.state === 2 && n.used < tick - grace && !shown.has(n)) old.push(n); old.sort((a, b) => a.used - b.used); for (const n of old) { if (loaded <= MAX * 0.85) break; forget(n); } } // what has not been needed for a moment goes first; when far over, at once
      this.n = show.length; this.waiting = asks.length + jobs.size; this.loaded = loaded; this.mb = bytes / 1048576;
    };
    /* What of the model stands over this spot right now? 2: a fine piece. 1: a coarse one that is out of the picture, so it does not matter. 0: a coarse one in the picture, or nothing */
    this.covers = (lat, lon) => { let best = 0; for (const n of fine) { const e = (lon - n.lon) * 111195 * Math.cos(n.lat * G.D2R), z = (n.lat - lat) * 111195, b = n.box; if (e >= b[0] && e <= b[2] && z >= b[1] && z <= b[3]) { if (n.r < FINE) return 2; best = 1; } } return best; };
    /* How high does the model stand over a spot? The highest point there of the finest piece in the picture, and not above
       `below`: so the roof over your head does not count as the ground under your feet. Null where no fine piece stands.
       The corners of a piece are sorted into a small grid the first time it is asked, so a question costs a handful of
       triangles. This is what lets you land beside a hedge instead of in it, and makes a house as high as it looks. */
    const SURF = 70, binned = n => { if (n.bins) return n.bins; const p = n.mesh.geometry.attributes.position.array, b = n.box, w = Math.max(b[2] - b[0], b[3] - b[1], 1) / 28, cells = new Map(); for (let t = 0; t + 8 < p.length; t += 9) { const x0 = Math.min(p[t], p[t + 3], p[t + 6]), x1 = Math.max(p[t], p[t + 3], p[t + 6]), z0 = Math.min(p[t + 2], p[t + 5], p[t + 8]), z1 = Math.max(p[t + 2], p[t + 5], p[t + 8]); for (let j = Math.floor((z0 - b[1]) / w); j <= Math.floor((z1 - b[1]) / w); j++) for (let i = Math.floor((x0 - b[0]) / w); i <= Math.floor((x1 - b[0]) / w); i++) { const k = j * 64 + i; let l = cells.get(k); if (!l) cells.set(k, (l = [])); l.push(t); } } return (n.bins = { w, cells }); };
    this.top = (lat, lon, below = 1e9) => {
      let best = null, br = SURF;
      for (const n of shown) {
        if (!n.mesh || n.r >= br) continue; const e = (lon - n.lon) * 111195 * Math.cos(n.lat * G.D2R), z = (n.lat - lat) * 111195, b = n.box; if (e < b[0] || e > b[2] || z < b[1] || z > b[3]) continue;
        const g = binned(n), l = g.cells.get(Math.floor((z - b[1]) / g.w) * 64 + Math.floor((e - b[0]) / g.w)); if (!l) continue; const p = n.mesh.geometry.attributes.position.array; let y = null;
        for (const t of l) { const ax = p[t], az = p[t + 2], bx = p[t + 3], bz = p[t + 5], cx = p[t + 6], cz = p[t + 8], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-9) continue; const u = ((bz - cz) * (e - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (e - cx) + (ax - cx) * (z - cz)) / d, w = 1 - u - v; if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue; const yy = u * p[t + 1] + v * p[t + 4] + w * p[t + 7]; if (yy <= below && (y === null || yy > y)) y = yy; }
        if (y !== null) { best = y; br = n.r; }
      }
      return best;
    };
    this.off = () => { dead = true; for (const n of nodes.values()) if (n.mesh) forget(n); for (const w of workers) w.terminate(); URL.revokeObjectURL(src); for (const [, d] of arrived) if (d.bm) d.bm.close(); };
    this.ready = start().catch(e => { failed = String(e.message || e); dead = true; throw e; });
    Object.defineProperty(this, 'failed', { get: () => failed });
  }

  /* While a model stands, the land is not drawn where a piece of it is in the picture (each piece marks its place, see
     js/gfx.js), and the drawn houses and trees of a block are left out wherever fine pieces of the model stand over it.
     Land that lies outside the model altogether is drawn as ever, so a hill between you and the city still hides it.
     The houses stay solid all the same: what stops you is their outline, and that is the same house. */
  const W = OW.world;
  const land = box => { const indoors = OW.indoor && OW.indoor.on; for (const t of W.tiles.values()) { if (!t.mesh) continue; let out = false; if (box && !indoors) { const dLon = 180 / 2 ** t.z, dLat = (t.S / 2 / 111195) * 1.05; out = t.lon - dLon > box[2] || t.lon + dLon < box[0] || t.lat - dLat > box[3] || t.lat + dLat < box[1]; } t.mesh.material.stencilFunc = out ? 519 : 517; } };
  const CORNERS = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]];
  const under = (c, x, z, city) => { const r = c.S * 0.085; let fine = false; for (const [i, j] of CORNERS) { const p = G.offset(c.lat, c.lon, x + i * r, -(z + j * r)), k = city.covers(p[0], p[1]); if (!k) return false; if (k === 2) fine = true; } return fine; }; // the middle of a sixteenth of a block and four spots round it: fine pieces over what of it can be seen
  const judge = city => { for (const c of W.cities.values()) { if (!c.ready) continue; if (c.cells) for (const q of c.cells) q.gone = !!city && under(c, q.mid.x, q.mid.z, city); for (const t of c.trees || []) t.gone = !!city && under(c, t.c.x, t.c.z, city); } };
  const clear = () => { for (const c of W.cities.values()) { if (c.cells) for (const q of c.cells) if (q.gone) q.m.visible = false; for (const t of c.trees || []) if (t.gone) t.near.visible = t.far.visible = false; } }; // every picture: the world decides afresh what it shows a few times a second

  OW.layer({
    id: 'mesh', group: 'ground', name: 'The city in 3D, as photographed', quiet: true,
    about: 'Some cities have had themselves photographed from all sides and built into one surface: every roof, wall and tree as it stood that summer. Where such a model is open, it takes the place of the drawn houses. On from the start, together with the aerial photo. Open today: Prague (2023). It steps aside while another map is laid on the ground.',
    source: ['Cities that have opened their 3D models', 'https://github.com/ranaji10/OpenWorld/blob/main/SOURCES.md'], licence: 'open, credited for each city',
    go: [{ name: 'Vítězné náměstí, Prague', lat: 50.0972, lon: 14.3925, agl: 260, heading: 40, pitch: -32 }, { name: 'Prague Castle', lat: 50.0868, lon: 14.4062, agl: 330, heading: 330, pitch: -30 }, { name: 'Old Town Square, Prague', lat: 50.0853, lon: 14.4228, agl: 220, heading: 30, pitch: -35 }],
    start(on) {
      let city = null, def = null, t = 0, state = '';
      const say = (s, tone) => { if (s !== state) { state = s; on.say(s, tone); } };
      const leave = () => { if (city) { city.off(); city = null; } def = null; OW.mesh.city = null; OW.mesh.live = false; on.by(null); };
      on.off(() => { leave(); judge(null); land(null); part.w = 0; });
      /* The plan of the houses round you (white where one stands, a little wider than its outline), painted afresh as you
         move on, and the spot round which everything that is no house opens: your feet when you walk, the car when you drive. */
      const part = OW.U.uPart.value, sbox = OW.U.uSolidBox.value, tw = [0, 0, 0], MS = 112, MN = 256, mc = document.createElement('canvas'); mc.width = mc.height = MN; const mx = mc.getContext('2d'), mt = new T.CanvasTexture(mc); mt.flipY = false; mt.generateMipmaps = false; mt.minFilter = mt.magFilter = T.LinearFilter; mt.colorSpace = T.NoColorSpace; OW.U.uSolid.value = mt; on.off(() => { OW.U.uSolid.value = null; mt.dispose(); });
      let mAt = null, mKey = -1;
      const plan = (lat, lon) => { mAt = [lat, lon]; mKey = W.stats.buildings; const k = MN / MS; mx.fillStyle = '#000'; mx.fillRect(0, 0, MN, MN); mx.fillStyle = mx.strokeStyle = '#fff'; mx.lineWidth = 2.2 * k; mx.lineJoin = 'round';
        OW.phys.near(lat, lon, MS * 0.72, -1e9, (c, b, x, z) => { if (!W.standing(c, b)) return; const o = c.o, ring = (a, i0, i1) => { for (let i = i0; i < i1; i++) { const px = (a[i * 2] - x) * k + MN / 2, py = (a[i * 2 + 1] - z) * k + MN / 2; if (i === i0) mx.moveTo(px, py); else mx.lineTo(px, py); } mx.closePath(); }; mx.beginPath(); ring(o.ring, o.start[b], o.start[b + 1]); if (o.hown) for (let h = o.hown[b]; h < o.hown[b + 1]; h++) ring(o.hole, o.hstart[h], o.hstart[h + 1]); mx.fill('evenodd'); mx.stroke(); });
        mt.needsUpdate = true; };
      let crownT = 9, wideTo = 0, tallTo = 0;
      on.frame(dt => {
        const car = OW.controls.car, drive = cam.mode === 'drive' && !cam.flight && car && car.body && car.body.visible, walk = cam.mode === 'walk' && !cam.flight && !cam.inside, low = cam.mode === 'fly' && !cam.flight && !cam.inside && cam.agl < 40 && (cam.speed || 0) < 25; /* low: hovering among the trees. The space then opens round your head, so that a crown you drift into does not swallow the picture */
        if (!OW.mesh.live || !(drive || walk || low)) { part.w = 0; crownT = 9; return; }
        const lat = drive ? car.lat : cam.lat, lon = drive ? car.lon : cam.lon, base = drive ? car.h : low ? Math.max(cam.h - 3.2, cam.ground ?? -1e9) : cam.floor ?? cam.h - 1.7; OW.frame.toWorld(lat, lon, base, tw); /* never below the ground: the photographed ground itself stays */
        /* Under the crown of a big tree the usual space is too small: the leaves close in again a few steps on. A few times a
           second it is asked how high the photographed surface stands over you; where that is well above your head and no
           house, the space widens and reaches up through the crown. It grows and shrinks over a moment, never at a jump. */
        if ((crownT += dt) > 0.15) { crownT = 0; wideTo = drive ? 7 : low ? 4.5 : 5; tallTo = drive ? 5 : low ? 6.4 : 9; const top = drive ? null : OW.mesh.top(lat, lon); if (top !== null && top > cam.h + 0.6 && top - base < 45 && !W.buildingAt(lat, lon)) { wideTo = Math.min(11, Math.max(wideTo, (top - base) * 0.55)); tallTo = Math.max(tallTo, top - base + 1.5); } }
        const k = part.w > 0 ? Math.min(1, dt * 5) : 1; part.set(tw[0], tw[1], tw[2], part.w + (wideTo - part.w) * k); OW.U.uPartH.value += (tallTo - OW.U.uPartH.value) * k;
        if (!mAt || mKey !== W.stats.buildings || G.distance(mAt[0], mAt[1], lat, lon) > 14) plan(lat, lon);
        OW.frame.toWorld(mAt[0], mAt[1], 0, tw); sbox.set(tw[0], tw[2], 1 / MS);
      });
      on.frame(dt => {
        t += dt; const near = CITIES.find(c => cam.lon > c.box[0] - 0.4 && cam.lon < c.box[2] + 0.4 && cam.lat > c.box[1] - 0.3 && cam.lat < c.box[3] + 0.3) || null;
        if (near !== def) { leave(); def = near; if (def) { city = new City(def, on); city.ready.catch(() => {}); on.by(def.by[0], def.by[1]); } OW.mesh.city = city; }
        if (!city) { OW.mesh.live = false; if (t > 1) { t = 0; judge(null); land(null); say('No city has opened such a model here yet. Prague has', 'none'); } return; }
        const photo = L.running.has('aerial'), other = [...L.running.values()].some(o => o.draped && o.def.id !== 'aerial'), live = photo && !other && cam.agl < 90000;
        city.frame(dt, live); clear();
        if (t < 0.25) return; t = 0; const up = live && city.n > 0; OW.mesh.live = up; judge(up ? city : null); clear(); land(up ? def.box : null);
        if (city.failed) say('The model did not answer: ' + city.failed, 'warn'); else if (!photo) say('Shown together with the aerial photo. Switch that on, right above this one', 'none'); else if (other) say('Stepped aside for the map that is laid on the ground', 'none'); else if (!live) say('Come closer to the ground to see it', 'none');
        else say(city.n ? `${def.name} as photographed in ${def.year}: ${city.n} pieces in the picture${city.waiting ? ', more on their way' : ''}` : 'Loading', city.n ? '' : 'load');
      });
    },
  });
  { const i = L.list.findIndex(d => d.id === 'aerial'); if (i >= 0) L.list.splice(i + 1, 0, L.list.pop()); } // its switch stands right below the aerial photo's
  OW.mesh = { CITIES, live: false, city: null, top: (lat, lon, below) => (OW.mesh.live && OW.mesh.city ? OW.mesh.city.top(lat, lon, below) : null) }; // top: how high the photographed city stands over a spot, or null where it does not
})();
