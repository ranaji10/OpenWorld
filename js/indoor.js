/* Open World: houses you can walk into.

   Most houses are solid, because nobody has mapped their insides. Where somebody has (rooms, corridors, walls and
   doors with a floor number, in OpenStreetMap), the house opens: the mapped doors of its ground floor become ways in,
   each marked by a lit doorway, and inside you walk between the real walls and through the real doors. Other floors
   are reached with the floor buttons (or Page Up and Page Down), since stairs are rarely mapped well enough to climb.

   What is real: the outline of every room, where the doors are, which floor a room is on, and its name.
   What is not: the height of a storey (the house's height shared out over its floors), colours, ceilings, and windows.
   A room without a mapped door gets one on the side that looks onto a corridor. A house without a mapped entrance
   gets one way in at the wall nearest to its doors, and its sign says so.

   A large house is often drawn as several parts (wings of different height, or halves cut by the edge of a map
   tile). Parts that touch are joined into one house here: they share floor heights, and the walls between them go. */
(function () {
  'use strict';
  const OW = window.OW, T = THREE, G = OW.geo, W = OW.world, Ph = OW.phys, cam = OW.cam, EYE = 1.7, DOOR_H = 2.25, NONE = new Float32Array(0);
  const I = (OW.indoor = { plans: new Map(), cells: new Map(), on: null, near: null, level: null, room: null, dirty: false });
  OW.icons.door = '!M3 1H12V14H3ZM4.5 2.5V12.5H10.5V2.5ZM8.4 7.5A.8.8 0 1 0 10 7.5A.8.8 0 1 0 8.4 7.5Z';
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), tmp = [0, 0, 0];
  const mid = r => { let a = 0, b = 0; for (const q of r) { a += q[0]; b += q[1]; } return [a / r.length, b / r.length]; };
  const inPoly = (r, x, z) => { let h = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) h = !h; return h; };
  /* nearest point of a piece of wall: how far, and where along it (0 to 1, not held to its ends when free is set) */
  const N = { d: 0, x: 0, z: 0, t: 0 };
  const onto = (ax, az, bx, bz, x, z, free) => { const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez; let t = l2 > 0 ? ((x - ax) * ex + (z - az) * ez) / l2 : 0; N.t = t; if (!free) t = clamp(t, 0, 1); N.x = ax + ex * t; N.z = az + ez * t; N.d = Math.hypot(x - N.x, z - N.z); return N; };

  /* ---- reading the answer ---- */
  const levelsOf = s => { // "0", "-1;0", "-2-14", "0.5"
    const out = []; for (const part of String(s ?? '').split(/[;,]/)) { const p = part.trim(); if (!p) continue; const r = /^(-?\d+(?:\.\d+)?)\s*-\s*(-?\d+(?:\.\d+)?)$/.exec(p); if (r) { const a = Math.round(+r[1]), b = Math.round(+r[2]); for (let v = Math.min(a, b); v <= Math.max(a, b) && out.length < 60; v++) out.push(v); } else if (isFinite(+p)) out.push(Math.round(+p)); }
    return [...new Set(out)];
  };
  function read(els) {
    const cell = { polys: [], lines: [], doors: [], names: [] };
    for (const e of els) {
      const t = e.tags || {};
      if (!t.indoor && !t.door && !t.entrance) { // what a house is called: best from its own outline, else from the library, station or museum in it
        const q = e.bounds, lat = q ? (q.minlat + q.maxlat) / 2 : e.lat, lon = q ? (q.minlon + q.maxlon) / 2 : e.lon; if (t.name && lat !== undefined) cell.names.push({ lat, lon, name: t.name, wd: /^Q\d+$/.test(t.wikidata || '') ? t.wikidata : '', rank: (t.building ? 0 : q ? 1 : 2) + (t.wikidata || t.wikipedia ? 0 : 0.4), size: q ? G.distance(q.minlat, q.minlon, q.maxlat, q.maxlon) : 0 }); continue; // of several names in one house, the one the encyclopedias know is the name of the house
      }
      if (e.type === 'node') {
        if (!t.door && !t.entrance) continue; const w = parseFloat(t.width), lv = t.level !== undefined ? levelsOf(t.level) : [];
        cell.doors.push({ lat: e.lat, lon: e.lon, ent: !!t.entrance, main: t.entrance === 'main', lv: lv.length ? lv : null, w: w > 0.6 && w < 12 ? w : t.entrance === 'main' || t.door === 'revolving' ? 2.4 : t.door === 'sliding' || t.door === 'no' ? 1.9 : 1.35 }); continue;
      }
      let pts = e.geometry; if (e.type === 'relation') { const m = (e.members || []).find(q => q.role === 'outer' && q.geometry) || (e.members || []).find(q => q.geometry); pts = m && m.geometry; }
      if (!pts) continue; pts = pts.filter(Boolean).map(p => [p.lat, p.lon]); if (pts.length < 2) continue;
      let lv = levelsOf(t.level).concat(levelsOf(t.repeat_on)); if (!lv.length) lv = [0]; const closed = pts.length > 3 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1], c = mid(pts);
      if (t.indoor === 'column') continue;
      if (t.indoor === 'wall' || !closed) { cell.lines.push({ pts, lv, lat: c[0], lon: c[1] }); continue; }
      cell.polys.push({ kind: t.indoor, pts: pts.slice(0, -1), lv, name: t.name || t.ref || '', what: String(t.room || t.shop || t.amenity || '').replace(/_/g, ' ').replace(/^yes$/, ''), id: e.id, lat: c[0], lon: c[1] });
    }
    return cell;
  }

  /* ---- asking: the ground is divided into boxes, so that the same question is asked again and found in memory ---- */
  const DLAT = 0.004, DLON = 0.006;
  function ensure(lat, lon) {
    const i = Math.floor(lat / DLAT), j = Math.floor(lon / DLON), k = i + '/' + j; if (I.cells.has(k) || !OW.osm) return;
    const b = [i * DLAT, j * DLON, (i + 1) * DLAT, (j + 1) * DLON].map(v => v.toFixed(4)).join(','), cell = { k, lat: (i + 0.5) * DLAT, lon: (j + 0.5) * DLON, state: 'asking', data: null, done: new Set(), retry: 0 }; I.cells.set(k, cell);
    const take = els => { cell.data = read(els || []); cell.state = 'here'; };
    const later = ms => { cell.state = 'failed'; cell.retry = performance.now() + ms; }; // the box is forgotten then, and asked for again when you are still near
    OW.osm.indoorKnown(b).then(old => (old !== null ? take(old) : OW.osm.free(performance.now()) ? OW.osm.indoor(b).then(take) : later(2500))).catch(() => later(120000));
  }

  /* ---- a part of a house that has rooms ---- */
  function planOf(c, b) {
    const a = (c.plans ||= []); let p = a[b]; if (p) return p;
    p = a[b] = { k: c.k + ':' + b, c, b, polys: [], lines: [], doors: [], edges: null, floors: new Map(), levels: [], ready: false, dead: false, X: null, mesh: null, making: false, gate: null, signs: null, hidden: false, keep: null };
    I.plans.set(p.k, p); face(p); return p;
  }
  /* rooms go to every part their middle stands in (parts can lie over each other where a map tile ends) */
  function place(cell, c) {
    const g = W.grid(c), lim = c.S / 2 + 200; let n = 0;
    const each = (o, fn) => { c.frame.toWorld(o.lat, o.lon, 0, tmp); const x = tmp[0], z = tmp[2]; if (Math.abs(x) > lim || Math.abs(z) > lim) return; const l = g.get(Math.floor(z / 32) * 4096 + Math.floor(x / 32)); if (l) for (const b of l) if (W.inside(c, b, x, z)) { fn(planOf(c, b)); n++; } };
    const xz = pts => pts.map(q => { c.frame.toWorld(q[0], q[1], 0, tmp); return [tmp[0], tmp[2]]; });
    for (const r of cell.data.polys) each(r, p => p.polys.push({ kind: r.kind, lv: r.lv, name: r.name, what: r.what, id: r.id, xz: xz(r.pts) }));
    for (const w of cell.data.lines) each(w, p => p.lines.push({ lv: w.lv, xz: xz(w.pts) }));
    if (n) I.dirty = true;
  }
  /* once per part: the pieces of its outline with the side that is outdoors, and how high it stands */
  function outline(p) {
    const c = p.c, o = c.o, b = p.b, cx = o.info[b * 8 + 4], cz = o.info[b * 8 + 5], S = o.solid; p.cx = cx; p.cz = cz; p.drop = (cx * cx + cz * cz) / (2 * G.R);
    p.foot = S[b * 5] + p.drop; p.eave = S[b * 5 + 1] + p.drop; p.ridge = S[b * 5 + 2] + p.drop; p.edges = []; p.r = 0; p.pts = [];
    const ring = (a, i0, i1) => {
      let L = 0, e = -1; for (let i = i0, j = i1 - 1; i < i1; j = i++) { const l = Math.hypot(a[i * 2] - a[j * 2], a[i * 2 + 1] - a[j * 2 + 1]); if (l > L) { L = l; e = i; } } if (L < 0.05) return;
      const j0 = e === i0 ? i1 - 1 : e - 1, ex = a[e * 2] - a[j0 * 2], ez = a[e * 2 + 1] - a[j0 * 2 + 1], s = W.inside(c, b, (a[e * 2] + a[j0 * 2]) / 2 + (ez / L) * 0.05, (a[e * 2 + 1] + a[j0 * 2 + 1]) / 2 - (ex / L) * 0.05) ? -1 : 1; // which way round does this ring run?
      for (let i = i0, j = i1 - 1; i < i1; j = i++) {
        const ax = a[j * 2], az = a[j * 2 + 1], dx = a[i * 2] - ax, dz = a[i * 2 + 1] - az, len = Math.hypot(dx, dz); if (len < 0.05) continue; p.pts.push(ax, az); p.r = Math.max(p.r, Math.hypot(ax - cx, az - cz));
        const n = Math.ceil(len / 6); for (let k = 0; k < n; k++) p.edges.push({ ax: ax + (dx * k) / n, az: az + (dz * k) / n, bx: ax + (dx * (k + 1)) / n, bz: az + (dz * (k + 1)) / n, nx: (dz / len) * s, nz: (-dx / len) * s, len: len / n, q: null }); // pieces of six metres at most, so a wall can be open along part of its length
      }
    };
    ring(o.ring, o.start[b], o.start[b + 1]); if (o.hown) for (let h = o.hown[b]; h < o.hown[b + 1]; h++) ring(o.hole, o.hstart[h], o.hstart[h + 1]);
    p.gy = undefined; p.fine = false; ground(p);
  }
  /* The highest ground along the walls: the ground floor lies just above it, so the land never comes up through the floor.
     Far away the land is drawn coarsely and can be metres off, so this is measured again until the ground there is drawn finely. */
  function ground(p) {
    let gy = -1e9, zs = 99; const a = p.pts, st = Math.max(2, Math.floor(a.length / 48) * 2), see = (x, z) => { const q = p.c.frame.toGeo(x, 0, z), h = W.heightAt(q.lat, q.lon); if (h === null) return; if (W.heightZ < zs) zs = W.heightZ; if (h > gy) gy = h; };
    for (let i = 0; i < a.length; i += st) see(a[i], a[i + 1]);
    if (p.r > 25) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const x = p.cx + (i * p.r) / 2.5, z = p.cz + (j * p.r) / 2.5; if (W.inside(p.c, p.b, x, z)) see(x, z); } else see(p.cx, p.cz);
    if (zs < 12 || zs === 99) return false; p.fine = zs >= 14; const moved = p.gy === undefined || Math.abs(gy - p.gy) > 0.04; if (moved) p.gy = gy; p.grounded = p.foot < p.gy + 1; return moved;
  }
  /* ---- whole houses: which parts belong together, their floors, and the ways in ---- */
  const find = p => { while (p.root !== p) { p.root = p.root.root; p = p.root; } return p; };
  function group() {
    I.dirty = false; const all = [];
    for (const p of I.plans.values()) { if (!p.edges) outline(p); if (p.gy === undefined) { p.ready = false; continue; } p.doors = []; p.root = p; all.push(p); } // a part whose ground is not known yet waits
    // the side of a part that looks into another part is no outer wall
    for (const p of all) for (const e of p.edges) { e.q = null; const g = p.c.frame.toGeo((e.ax + e.bx) / 2 + e.nx * 0.4, 0, (e.az + e.bz) / 2 + e.nz * 0.4); Ph.near(g.lat, g.lon, 0.1, -1e9, (c, b, x, z) => { const q = c.plans && c.plans[b]; if (q && q !== p && q.gy !== undefined && !e.q && W.inside(c, b, x, z)) e.q = q; }); if (e.q) find(p).root = find(e.q); }
    // doors: on a free outer wall they are ways in, inside they open the walls between rooms
    for (const cell of I.cells.values()) if (cell.data) for (const d of cell.data.doors) Ph.near(d.lat, d.lon, 1.6, -1e9, (c, b, x, z) => {
      const p = c.plans && c.plans[b]; if (!p || p.gy === undefined) return; let best = null, bd = 1.5; for (const e of p.edges) { const q = onto(e.ax, e.az, e.bx, e.bz, x, z); if (q.d < bd) { bd = q.d; best = { e, x: q.x, z: q.z }; } }
      if (best || W.inside(c, b, x, z)) p.doors.push({ x, z, lv: d.lv, w: d.w, ent: d.ent, main: d.main, e: best && bd < 0.9 && !best.e.q ? best.e : null, px: best ? best.x : x, pz: best ? best.z : z });
    });
    const Xs = new Map(); for (const p of all) { const r = find(p); let x = Xs.get(r); if (!x) Xs.set(r, (x = { parts: [], name: '', ways: [], guessed: false })); x.parts.push(p); p.X = x; }
    for (const x of Xs.values()) {
      const some = new Set(), any = new Set(), ent = new Map(); let gy = -1e9, eave = -1e9, rooms = 0;
      for (const p of x.parts) { if (p.grounded) gy = Math.max(gy, p.gy); eave = Math.max(eave, p.eave); rooms += p.polys.length; for (const r of p.polys) { for (const l of r.lv) any.add(l); if (r.lv.length <= 3) for (const l of r.lv) some.add(l); } for (const d of p.doors) if (d.e && d.ent && d.lv) for (const l of d.lv) ent.set(l, (ent.get(l) || 0) + 1); }
      if (gy < -1e8) for (const p of x.parts) gy = Math.max(gy, p.gy);
      const levels = [...(some.size ? some : any)].sort((a, b) => a - b); // a stairwell mapped as "floors -2 to 14" adds no floors of its own
      if (!levels.length) { for (const p of x.parts) { p.dead = true; p.ready = false; } continue; }
      let g = null, n = 0; for (const [l, k] of ent) if (levels.includes(l) && k > n) { g = l; n = k; } // the floor most entrances are on is the one at street level
      if (g === null) g = levels.includes(0) ? 0 : levels.find(l => l >= 0) ?? levels[levels.length - 1];
      // ways in: the mapped doors on free outer walls of the street floor
      const far = (w, lat, lon) => G.distance(w.lat, w.lon, lat, lon) > 0.9, cand = [];
      for (const p of x.parts) if (p.grounded) for (const d of p.doors) if (d.e && (!d.lv || d.lv.includes(g))) { const q = p.c.frame.toGeo(d.px, 0, d.pz); if (cand.every(w => far(w, q.lat, q.lon))) cand.push({ p, x: d.px, z: d.pz, nx: d.e.nx, nz: d.e.nz, w: d.w, main: d.main, lat: q.lat, lon: q.lon }); }
      if (!cand.length) { // nobody has mapped an entrance: one is made at the outer wall nearest to the doors (or else the corridors) of the street floor
        let best = null;
        for (const p of x.parts) {
          if (!p.grounded) continue; let refs = p.doors.filter(d => !d.lv || d.lv.includes(g)).map(d => [d.x, d.z]);
          if (!refs.length) for (const pass of [0, 1]) for (const r of p.polys) if (r.lv.includes(g) && r.kind !== 'room') r.xz.forEach((q, i) => { const n = r.xz[(i + 1) % r.xz.length]; refs.push(pass ? q : [(q[0] + n[0]) / 2, (q[1] + n[1]) / 2]); }); // where a hall or corridor comes nearest to an outer wall: the middles of its sides first, so the door sits in line with it
          if (!refs.length) refs = p.polys.filter(r => r.lv.includes(g)).map(r => mid(r.xz));
          for (const e of p.edges) { if (e.q || e.len < 2.3) continue; const m = Math.min(0.5, 1.15 / e.len); for (const f of refs) { const q = onto(e.ax, e.az, e.bx, e.bz, f[0], f[1], true), t = clamp(q.t, m, 1 - m), qx = e.ax + (e.bx - e.ax) * t, qz = e.az + (e.bz - e.az) * t, d = Math.hypot(f[0] - qx, f[1] - qz); if (!best || d < best.d) best = { d, p, e, x: qx, z: qz }; } }
        }
        if (best) { const q = best.p.c.frame.toGeo(best.x, 0, best.z); cand.push({ p: best.p, x: best.x, z: best.z, nx: best.e.nx, nz: best.e.nz, w: 1.9, main: true, lat: q.lat, lon: q.lon }); x.guessed = true; }
      }
      /* The ground floor is level with the street at the main door, as in a real house. On a slope the land then lies above the floor
         on one side (the house is built into it, and the land is kept out of the picture) and below it on the other. */
      for (const w of cand) w.h = W.heightAt(w.lat, w.lon);
      const known = cand.filter(w => w.h !== null), ref = known.find(w => w.main) || known.sort((a, b) => a.h - b.h)[0];
      const y0 = (ref ? ref.h : gy) + 0.12, wallH = Math.max(2.4, eave - y0), hL = clamp(wallH / Math.max(levels[levels.length - 1] - g + 1, Math.round(wallH / 3.4), 1), 2.6, 4.5);
      Object.assign(x, { levels, g, y0, hL, rooms });
      for (const p of x.parts) {
        p.levels = levels.filter(l => { const f = y0 + (l - g) * hL; return p.grounded ? l <= g || f + hL <= p.eave + 0.6 : f >= p.foot - 0.6 && f + hL <= p.eave + 0.6; }); // no floors above the roof, and none below a part that hangs in the air
        p.dead = !p.levels.length; p.ready = !p.dead; p.floors.clear(); if (p.mesh) p.mesh.stale = true;
      }
      x.ways = cand.filter(w => w.p.ready && w.p.levels.includes(g) && (w.h === null || Math.abs(w.h + 0.12 - y0) <= 1.5)); // a door whose doorstep is far above or below this floor leads to another one
    }
    // What the houses are called. A name that belongs to something much larger than the house (a campus) is not its name.
    // Each part keeps the name that lies in it; the whole house goes by the best of them (and of equally good ones, by that of the part with the most rooms)
    for (const p of all) { p.name = ''; p.named = 9; p.wd = ''; }
    for (const cell of I.cells.values()) if (cell.data) for (const n of cell.data.names) { let best = null, bd = n.rank >= 2 ? 0.01 : 30; Ph.near(n.lat, n.lon, 30, -1e9, (c, b, x, z) => { const p = c.plans && c.plans[b]; if (!p || !p.X || p.gy === undefined) return; const d = W.inside(c, b, x, z) ? 0 : Ph.edge(c, b, x, z, N).d; if (d < bd) { bd = d; best = p; } }); if (best && n.wd && !best.wd) best.wd = n.wd; if (best && n.rank < best.named && !(n.rank >= 1 && n.rank < 2 && n.size > best.r * 5)) { best.name = n.name; best.named = n.rank; if (n.wd) best.wd = n.wd; } }
    for (const x of Xs.values()) { let top = null; for (const p of x.parts) if (p.name && (!top || p.named < top.named || (p.named === top.named && p.polys.length > top.polys.length))) top = p; x.name = top ? top.name : ''; x.wd = (top && top.wd) || (x.parts.find(p => p.wd) || {}).wd || ''; }
    for (const p of all) { if (p.hidden && (!I.on || !I.on.X || p.X !== I.on.X)) shell(p, false); marks(p); }
  }

  /* ---- one floor of one part: its walls as loose pieces, with every door cut out ---- */
  const fy = (p, l) => p.X.y0 + (l - p.X.g) * p.X.hL;
  /* the floor you stand on: the highest one not above your knees. The ground floor also takes a high step up from the street */
  const lvl = (p, feet) => { const L = p.levels; let best = L[0]; for (const l of L) if (fy(p, l) <= feet + 0.6 + (l === p.X.g ? 1.4 : 0)) best = l; return best; };
  const CW = 8, hk = (x, z) => (Math.floor(z / CW) + 2048) * 4096 + Math.floor(x / CW) + 2048;
  function hash(list) { // which pieces of wall are near a spot
    const m = new Map(); for (const s of list) for (let j = Math.floor((Math.min(s[1], s[3]) - 1.7) / CW); j <= Math.floor((Math.max(s[1], s[3]) + 1.7) / CW); j++) for (let i = Math.floor((Math.min(s[0], s[2]) - 1.7) / CW); i <= Math.floor((Math.max(s[0], s[2]) + 1.7) / CW); i++) { const k = (j + 2048) * 4096 + i + 2048; let l = m.get(k); if (!l) m.set(k, (l = [])); l.push(s[0], s[1], s[2], s[3]); }
    for (const [k, l] of m) m.set(k, new Float32Array(l)); return m;
  }
  /* a room nobody has mapped a door for: one on its longest side that looks onto a corridor, an open area or unmapped floor */
  function ownDoor(p, r, rooms) {
    let best = null; const n = r.xz.length;
    for (let i = 0; i < n; i++) {
      const a = r.xz[i], b = r.xz[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); if (len < 1.3) continue; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; let nx = dz / len, nz = -dx / len; if (inPoly(r.xz, mx + nx * 0.3, mz + nz * 0.3)) { nx = -nx; nz = -nz; }
      const ox = mx + nx * 0.7, oz = mz + nz * 0.7; let sc = W.inside(p.c, p.b, ox, oz) ? 1 : -1; for (const q of rooms) if (q !== r && inPoly(q.xz, ox, oz)) { sc = q.kind === 'corridor' ? 3 : q.kind === 'area' ? 2 : -1; if (sc < 0) break; }
      if (sc > 0 && (!best || sc > best.sc || (sc === best.sc && len > best.len))) best = { sc, len, x: mx, z: mz };
    }
    return best && { x: best.x, z: best.z, w: Math.min(1.5, best.len * 0.6) };
  }
  function floorOf(p, l) {
    let F = p.floors.get(l); if (F) return F; const x = p.X, gaps = [];
    let shell = []; for (const e of p.edges) if (!(e.q && e.q.ready && e.q.levels.includes(l))) shell.push([e.ax, e.az, e.bx, e.bz, e.nx, e.nz]);
    const rooms = p.polys.filter(r => r.lv.includes(l)), doors = p.doors.filter(d => !d.lv || d.lv.includes(l)).map(d => ({ x: d.x, z: d.z, w: d.w })); let inner = [];
    for (const r of rooms) if (r.kind === 'room') for (let i = 0; i < r.xz.length; i++) { const a = r.xz[i], c = r.xz[(i + 1) % r.xz.length]; inner.push([a[0], a[1], c[0], c[1]]); }
    for (const w of p.lines) if (w.lv.includes(l)) for (let i = 0; i + 1 < w.xz.length; i++) inner.push([w.xz[i][0], w.xz[i][1], w.xz[i + 1][0], w.xz[i + 1][1]]);
    for (const r of rooms) if (r.kind === 'room' && !doors.some(d => { for (let i = 0; i < r.xz.length; i++) { const a = r.xz[i], c = r.xz[(i + 1) % r.xz.length]; if (onto(a[0], a[1], c[0], c[1], d.x, d.z).d < 0.5) return true; } return false; })) { const d = ownDoor(p, r, rooms); if (d) doors.push(d); }
    /* cut each door out of the wall it stands in, and out of every other wall along the same line (two rooms share a wall) */
    const cut = (list, ds, out) => {
      for (const d of ds) {
        let pd = 0.5, ux = 0, uz = 0, px = 0, pz = 0, s0 = null; for (const s of list) { const q = onto(s[0], s[1], s[2], s[3], d.x, d.z); if (q.d < pd) { pd = q.d; px = q.x; pz = q.z; s0 = s; } } if (!s0) continue;
        { const len = Math.hypot(s0[2] - s0[0], s0[3] - s0[1]) || 1; ux = (s0[2] - s0[0]) / len; uz = (s0[3] - s0[1]) / len; } const next = [], h = d.w / 2;
        for (const s of list) {
          const ex = s[2] - s[0], ez = s[3] - s[1], len = Math.hypot(ex, ez); if (len < 1e-3) continue; const vx = ex / len, vz = ez / len, along = (px - s[0]) * vx + (pz - s[1]) * vz, off = Math.abs((px - s[0]) * vz - (pz - s[1]) * vx);
          if (Math.abs(vx * ux + vz * uz) < 0.94 || off > 0.35 || along < -h || along > len + h) { next.push(s); continue; }
          const a = along - h, c = along + h; if (a > 0.08) next.push([s[0], s[1], s[0] + vx * a, s[1] + vz * a, s[4], s[5]]); if (c < len - 0.08) next.push([s[0] + vx * c, s[1] + vz * c, s[2], s[3], s[4], s[5]]);
        }
        list = next; out.push([px - ux * h, pz - uz * h, px + ux * h, pz + uz * h, s0[4], s0[5]]);
      }
      return list;
    };
    const ways = l === x.g ? x.ways.filter(w => w.p === p) : [], over = []; inner = cut(inner, doors, gaps); shell = cut(shell, ways, over);
    F = { l, y: fy(p, l), shell, inner, gaps, over, rooms, ways, near: hash(shell.concat(inner)) }; p.floors.set(l, F); return F;
  }
  /* what js/phys.js asks of a part that can be entered */
  function face(p) {
    p.walls = (lo, hi, x, z) => { // the pieces of wall near a spot, on the floor these heights are on; null where the part is solid (above its top floor, below its lowest)
      if (!p.ready) return null; const L = p.levels, feet = lo - 0.45; if (lo > fy(p, L[L.length - 1]) + p.X.hL - 0.3 || feet < fy(p, L[0]) - (p.grounded && L[0] === p.X.g ? 2.6 : 0.7)) return null;
      return floorOf(p, lvl(p, feet)).near.get(hk(x, z)) || NONE;
    };
    p.floorAt = y => { if (!p.ready) return null; const l = lvl(p, y - 0.6), f = fy(p, l); return p.grounded || f <= y + (l === p.X.g ? 1.4 : 0) ? f : null; };
    p.ceilingAt = head => { if (!p.ready) return null; const c = head < fy(p, p.levels[0]) - 0.5 ? p.foot : fy(p, lvl(p, head - 2.4)) + p.X.hL - 0.1; return c >= head - 0.4 ? c : null; };
  }
  I.plan = (c, b) => { const a = c.plans; if (!a) return null; const p = a[b]; return p && p.ready ? p : null; };
  /* what to call the part of a house you stand in or before: its own name if it has one, else that of the whole house */
  I.nameOf = p => (p ? p.name || (p.X && p.X.name) || '' : '');

  /* ---- drawing ---- */
  /* Inside it is lamp light, the same at noon and at midnight: no sun comes through a roof. Walls are a little darker where they meet the floor, and long halls fall off into the distance */
  const matIn = () => (matIn.m ||= OW.gfx.material({
    ...OW.gfx.STENCIL.mark, // where the inside of a house is drawn, the land is not: a house on a slope is dug into it
    vs: `attribute vec3 aTint; attribute float aRise; varying vec3 vC, vN, vP; varying float vR; void main(){ vC = aTint; vR = aRise; vN = normalize(mat3(modelMatrix) * normal); vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fs: `varying vec3 vC, vN, vP; varying float vR; void main(){ vec3 n = normalize(vN), up = normalize(vP - uEarth); float f = dot(n, up), k = f > .5 ? 1. : f < -.5 ? .92 : .74 + .26 * abs(dot(n, normalize(vec3(.42, 0., .91)))); k *= mix(.6, 1., smoothstep(0., 1.1, vR)) * mix(1., .7, smoothstep(6., 70., distance(vP, uCam))); gl_FragColor = vec4(tone(lamp(vC * k)), 1.); }`,
  }));
  const matGate = () => (matGate.m ||= OW.gfx.solid({ tint: true, shine: 0, self: 1.15 }));
  const TONE = { room: [0.125, 0.098, 0.072], corridor: [0.098, 0.086, 0.074], area: [0.112, 0.094, 0.074], base: [0.04, 0.038, 0.036], wall: [0.4, 0.365, 0.31], shell: [0.35, 0.32, 0.275], lid: [0.43, 0.41, 0.375] }; // sand plaster, dark timber, bare screed where nothing is mapped
  const drop = m => { if (!m) return; OW.unplace(m.group); OW.view.scene.remove(m.group); m.group.traverse(q => { if (q.geometry) q.geometry.dispose(); }); if (m.pins) m.pins.off(); };
  const geoAt = (p, x, z, h, foot) => { const q = p.c.frame.toGeo(x, 0, z); return { lat: q.lat, lon: q.lon, abs: true, alt: h, foot }; };
  async function build(p, l) {
    const F = floorOf(p, l), x = p.X, o = p.c.o, b = p.b, y = F.y - p.drop, top = y + x.hL - 0.05, P = [], Nn = [], C = [], R = [], ix = [];
    /* an upright piece of wall whose face looks towards (fx, fz) */
    const wall = (ax, az, bx, bz, y0, y1, fx, fz, col) => { if (-(bz - az) * fx + (bx - ax) * fz < 0) { const t = ax, u = az; ax = bx; az = bz; bx = t; bz = u; } const i = P.length / 3; P.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az); for (let k = 0; k < 4; k++) { Nn.push(fx, 0, fz); C.push(col[0], col[1], col[2]); } R.push(y0 - y, y0 - y, y1 - y, y1 - y); ix.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    for (const s of F.shell) wall(s[0], s[1], s[2], s[3], y, top, -s[4], -s[5], TONE.shell);
    for (const s of F.over) wall(s[0], s[1], s[2], s[3], y + DOOR_H, top, -s[4], -s[5], TONE.shell); // above the ways in
    for (const s of F.inner.concat(F.gaps.map(g => [g[0], g[1], g[2], g[3], 1]))) { const dx = s[2] - s[0], dz = s[3] - s[1], len = Math.hypot(dx, dz) || 1, y0 = s[4] ? y + DOOR_H : y; wall(s[0], s[1], s[2], s[3], y0, top, dz / len, -dx / len, TONE.wall); wall(s[0], s[1], s[2], s[3], y0, top, -dz / len, dx / len, TONE.wall); }
    // floors and the ceiling are flat shapes: a worker cuts them into triangles
    const ringOf = (a, i0, i1) => { const r = []; for (let i = i0; i < i1; i++) r.push(a[i * 2], a[i * 2 + 1]); return r; }, foot = { ring: ringOf(o.ring, o.start[b], o.start[b + 1]), holes: [] }; if (o.hown) for (let h = o.hown[b]; h < o.hown[b + 1]; h++) foot.holes.push(ringOf(o.hole, o.hstart[h], o.hstart[h + 1]));
    const shapes = [foot].concat(F.rooms.map(r => ({ ring: r.xz.flat(), holes: [] }))), tri = await W.triangulate(shapes);
    if (I.plans.get(p.k) !== p || !p.ready || p.floors.get(l) !== F) return null; // the house changed meanwhile
    const lay = (shape, t, yy, upward, col) => { const i = P.length / 3, a = shape.ring.concat(...shape.holes); for (let k = 0; k < a.length; k += 2) { P.push(a[k], yy, a[k + 1]); Nn.push(0, upward ? 1 : -1, 0); C.push(col[0], col[1], col[2]); R.push(9); } for (let k = 0; k + 2 < t.length; k += 3) { const u = t[k] * 2, v = t[k + 1] * 2, w = t[k + 2] * 2, faces = (a[v + 1] - a[u + 1]) * (a[w] - a[u]) - (a[v] - a[u]) * (a[w + 1] - a[u + 1]) > 0; if (faces === upward) ix.push(i + t[k], i + t[k + 1], i + t[k + 2]); else ix.push(i + t[k], i + t[k + 2], i + t[k + 1]); } };
    lay(foot, tri[0], y - 0.02, true, TONE.base); lay(foot, tri[0], top, false, TONE.lid);
    F.rooms.forEach((r, n) => { const t = TONE[r.kind] || TONE.room, v = 0.9 + 0.2 * (((Math.imul(r.id || n, 2654435761) >>> 0) % 1000) / 1000); lay(shapes[n + 1], tri[n + 1], y + (r.kind === 'room' ? 0.03 : r.kind === 'corridor' ? 0.02 : 0.012), true, [t[0] * v, t[1] * v, t[2] * v]); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(Nn), 3)); g.setAttribute('aTint', new T.BufferAttribute(new Float32Array(C), 3)); g.setAttribute('aRise', new T.BufferAttribute(new Float32Array(R), 1)); g.setIndex(ix); g.computeBoundingSphere();
    const group = new T.Group(), mesh = new T.Mesh(g, matIn()); mesh.renderOrder = -3; group.add(mesh); group.visible = false; OW.view.scene.add(group); OW.place(group, p.c.lat, p.c.lon, 0);
    const items = []; for (const r of F.rooms) if (r.name || r.what) { const c = mid(r.xz); items.push({ ...geoAt(p, c[0], c[1], F.y + 2.1), icon: 'dot', size: 0.45, title: r.name || r.what, card: { title: r.name || r.what, sub: [r.name && r.what ? r.what : '', 'floor ' + l, I.nameOf(p)].filter(Boolean).join(', '), credit: '© OpenStreetMap contributors' } }); }
    const pins = items.length ? OW.pins.make({ color: '#f6cea0', noGhost: true, noStem: true, labelRange: 15 }).set(items) : null; if (pins) pins.group.visible = false;
    return { group, l, pins, stale: false };
  }
  /* what shows a way in from outside: a lit doorway in the wall, and a sign over it */
  function marks(p) {
    drop(p.gate); p.gate = null; if (p.signs) { p.signs.off(); p.signs = null; } if (!p.ready) return; const x = p.X, ways = x.ways.filter(w => w.p === p); if (!ways.length) return;
    const P = [], Nn = [], C = [], ix = [], y = x.y0 - p.drop, items = [];
    const plate = (w, out, half, lo, hi, col) => { const tx = -w.nz, tz = w.nx, ox = w.x + w.nx * out, oz = w.z + w.nz * out, i = P.length / 3; P.push(ox - tx * half, lo, oz - tz * half, ox + tx * half, lo, oz + tz * half, ox + tx * half, hi, oz + tz * half, ox - tx * half, hi, oz - tz * half); for (let k = 0; k < 4; k++) { Nn.push(w.nx, 0, w.nz); C.push(col[0], col[1], col[2]); } ix.push(i, i + 2, i + 1, i, i + 3, i + 2); };
    for (const w of ways) {
      const h = w.h ?? x.y0, lo = Math.min(x.y0, h) - p.drop - 0.2, hi = Math.max(x.y0, h + 0.12) - p.drop + DOOR_H; plate(w, 0.05, w.w / 2 + 0.13, lo, hi + 0.13, [0.035, 0.032, 0.03]); plate(w, 0.08, w.w / 2, lo, hi, [1, 0.8, 0.56]);
      const kind = x.guessed ? 'No entrance is mapped for this house yet, so this way in was placed at the outer wall nearest to its rooms. ' : '';
      items.push({ ...geoAt(p, w.x + w.nx * 0.6, w.z + w.nz * 0.6, Math.max(x.y0, h) + DOOR_H + 1.5, Math.max(x.y0, h) + DOOR_H), icon: 'door', size: 0.8, title: I.nameOf(p) ? 'Way in: ' + I.nameOf(p) : 'Way in', card: { title: I.nameOf(p) || 'A house you can walk into', text: `${kind}${x.rooms} rooms and corridors on ${x.levels.length} ${x.levels.length === 1 ? 'floor' : 'floors'} are mapped here. Walk in through the lit doorway; inside, the floor buttons take you up and down.`, credit: '© OpenStreetMap contributors' } });
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(Nn), 3)); g.setAttribute('aTint', new T.BufferAttribute(new Float32Array(C), 3)); g.setIndex(ix); g.computeBoundingSphere();
    const group = new T.Group(), mesh = new T.Mesh(g, matGate()); mesh.renderOrder = -1; group.add(mesh); OW.view.scene.add(group); OW.place(group, p.c.lat, p.c.lon, 0); p.gate = { group };
    p.signs = OW.pins.make({ color: '#f6cea0', labelRange: 150 }).set(items);
  }
  /* The outside of the parts next to the one you are in is not drawn meanwhile: their walls would stand across the rooms.
     A part's corners are all moved onto one spot, which leaves nothing to draw, and are put back afterwards. */
  function shell(p, hide) {
    const c = p.c, o = c.o; if (p.hidden === hide || !c.cells || !c.cells.length) { if (!hide) { p.hidden = false; p.keep = null; } return; } const a = o.pos, from = o.info[p.b * 8 + 2] * 4, n = o.info[p.b * 8 + 3] * 4;
    if (hide) { p.keep = a.slice(from, from + n); for (let i = from; i < from + n; i += 4) { a[i] = a[from]; a[i + 1] = a[from + 1]; a[i + 2] = a[from + 2]; } } else if (p.keep && p.keep.length === n) { a.set(p.keep, from); p.keep = null; }
    const at = c.cells[0].m.geometry.attributes.aPos; at.addUpdateRange(from, n); at.needsUpdate = true; p.hidden = hide;
  }

  /* ---- what a house holds ----
     Rooms that nobody has furnished are bare. But of many houses the world knows more than their walls: what a museum
     keeps (Wikidata lists the works, and Wikimedia Commons has pictures of them), or what the house looks like (its own
     category of photographs on Commons). Those pictures are hung on the real walls of the floor you are on, the walls
     nearest to you first, each with a small plate that says what it is and whose picture it is. Nothing is invented:
     a house the world knows nothing about stays bare. */
  const HOLD = new Map(), asker = { signal: new AbortController().signal };
  const holdings = wd => { if (!HOLD.has(wd)) HOLD.set(wd, (async () => {
    const H = OW.help, works = [], seen = new Set(); let rows = [];
    try { rows = await H.wikidata(asker, `SELECT ?w ?l ?img ?ml ?d WHERE { { ?w wdt:P276 wd:${wd} } UNION { ?w wdt:P195 wd:${wd} } ?w wdt:P18 ?img . OPTIONAL { ?w rdfs:label ?l FILTER(LANG(?l) = "en") } OPTIONAL { ?w wdt:P170 ?m . ?m rdfs:label ?ml FILTER(LANG(?ml) = "en") } OPTIONAL { ?w wdt:P571 ?d } } LIMIT 120`); } catch (e) { rows = []; }
    for (const r of rows) { const id = r.w.value.split('/').pop(); let file = ''; try { file = decodeURIComponent(String(r.img.value).split('/Special:FilePath/')[1] || ''); } catch (e) { /* a name that cannot be read */ } if (!file || seen.has(id)) continue; seen.add(id); works.push({ id, file, title: (r.l && r.l.value) || file.replace(/\.\w+$/, '').replace(/_/g, ' '), by: (r.ml && r.ml.value) || '', year: r.d ? String(r.d.value).replace(/^(-?)0*(\d+)-.*/, '$1$2') : '', work: true }); }
    if (works.length < 24) { // no collection on record, or a small one: then also the photographs people have given of the house itself
      try { const j = await OW.net.json(`https://www.wikidata.org/w/api.php?action=wbgetclaims&entity=${wd}&property=P373&format=json&origin=*`, { keep: 604800 }), c = ((((((j.claims || {}).P373 || [])[0] || {}).mainsnak || {}).datavalue) || {}).value;
        if (c) { const k = await OW.net.json(`https://commons.wikimedia.org/w/api.php?action=query&list=categorymembers&cmtitle=${encodeURIComponent('Category:' + c)}&cmtype=file&cmlimit=80&format=json&formatversion=2&origin=*`, { keep: 604800 }); for (const m of (k.query && k.query.categorymembers) || []) if (/\.(jpe?g|png|tiff?|webp)$/i.test(m.title) && works.length < 60) works.push({ id: 'f' + m.pageid, file: m.title.replace(/^File:/, ''), title: m.title.replace(/^File:/, '').replace(/\.\w+$/, '').replace(/_/g, ' '), by: '', year: '' }); } } catch (e) { /* then it stays bare */ } }
    for (let k = 0; k < works.length; k += 50) { try { const part = works.slice(k, k + 50), j = await OW.net.json(`https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(part.map(w => 'File:' + w.file).join('|'))}&prop=imageinfo&iiprop=url%7Cextmetadata&iiextmetadatafilter=LicenseShortName%7CArtist&iiurlwidth=640&format=json&formatversion=2&origin=*`, { keep: 604800 }), by = new Map(); for (const pg of (j.query && j.query.pages) || []) by.set(String(pg.title).replace(/^File:/, '').replace(/_/g, ' '), pg);
        for (const w of part) { const pg = by.get(w.file.replace(/_/g, ' ')), ii = pg && (pg.imageinfo || [])[0]; if (!ii || !ii.thumburl) continue; const x = ii.extmetadata || {}; w.img = ii.thumburl; w.ratio = ii.thumbwidth && ii.thumbheight ? ii.thumbwidth / ii.thumbheight : 1.3; w.page = ii.descriptionurl; w.credit = [H.short(H.plain((x.Artist || {}).value || ''), 60), (x.LicenseShortName || {}).value || 'licence on its page', 'Wikimedia Commons'].filter(Boolean).join(', '); } } catch (e) { /* those go without a picture, and are left out */ } }
    return works.filter(w => w.img);
  })()); return HOLD.get(wd); };
  const matPic = () => OW.gfx.material({ ...OW.gfx.STENCIL.mark, side: T.DoubleSide, uniforms: { uTex: { value: null } }, // one for each picture: they share their program, and each keeps its own picture
    vs: `varying vec2 vQ; varying vec3 vP; void main(){ vQ = uv; vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fs: `uniform sampler2D uTex; varying vec2 vQ; varying vec3 vP; void main(){ vec3 c = pow(texture(uTex, vQ).rgb, vec3(2.2)) * mix(1., .72, smoothstep(6., 60., distance(vP, uCam))); gl_FragColor = vec4(tone(lamp(c * .6)), 1.); }` });
  let hung = null;
  const unhang = () => { const h = hung; hung = null; if (!h) return; for (const g of h.groups) { OW.unplace(g); OW.view.scene.remove(g); g.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.material && q.material.uniforms && q.material.uniforms.uTex.value) { q.material.uniforms.uTex.value.dispose(); q.material.dispose(); } }); } if (h.pins) h.pins.off(); };
  async function hang(p, l) {
    const X = p.X, key = X.wd + '|' + l + '|' + X.parts.length; if (hung && hung.key === key) return; unhang(); const mine = (hung = { key, groups: [], pins: null }), works = await holdings(X.wd); if (hung !== mine || !works.length) return;
    /* the walls of this floor, each cut into places a few steps apart, on the side that looks into a room */
    const spots = [];
    for (const q of X.parts) { if (!q.ready || !q.levels.includes(l)) continue; const F = floorOf(q, l), rooms = F.rooms; q.c.frame.toWorld(cam.lat, cam.lon, 0, tmp); const cx = tmp[0], cz = tmp[2];
      const open = (ax, az) => (rooms.some(r => r.kind !== 'room' && inPoly(r.xz, ax, az)) ? 2 : rooms.some(r => inPoly(r.xz, ax, az)) ? 1 : 0);
      const add = (s, nx, nz) => { const len = Math.hypot(s[2] - s[0], s[3] - s[1]); if (len < 2.6) return; const n = Math.max(1, Math.floor(len / 3.6)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = s[0] + (s[2] - s[0]) * t, z = s[1] + (s[3] - s[1]) * t; spots.push({ q, x: x + nx * 0.06, z: z + nz * 0.06, nx, nz, y: F.y - q.drop, top: F.y, wide: Math.min(1.5, len / n - 0.8), d: Math.hypot(x - cx, z - cz) }); } };
      for (const s of F.shell) add(s, -s[4], -s[5]);
      for (const s of F.inner) { const dx = s[2] - s[0], dz = s[3] - s[1], len = Math.hypot(dx, dz) || 1, mx = (s[0] + s[2]) / 2, mz = (s[1] + s[3]) / 2; let nx = dz / len, nz = -dx / len; if (open(mx - nx * 0.8, mz - nz * 0.8) > open(mx + nx * 0.8, mz + nz * 0.8)) { nx = -nx; nz = -nz; } add(s, nx, nz); } }
    spots.sort((a, b) => a.d - b.d); { const kept = []; for (const s of spots) if (!kept.some(t => t.q.c === s.q.c && Math.hypot(t.x - s.x, t.z - s.z) < 2 && t.nx * s.nx + t.nz * s.nz > 0.3)) kept.push(s); spots.length = 0; spots.push(...kept); } /* two walls drawn along one line (the outer wall and a room's own) would hang two pictures on one spot */
    const n = Math.min(spots.length, works.length, 36), groups = new Map(), items = [], lv = X.levels.indexOf(l), from = works.length > n ? (Math.max(0, lv) * n) % works.length : 0; // each floor gets other pictures, as far as they go
    for (let k = 0; k < n; k++) { const s = spots[k], w = works[(from + k) % works.length]; let g = groups.get(s.q); if (!g) { g = new T.Group(); groups.set(s.q, g); mine.groups.push(g); OW.view.scene.add(g); OW.place(g, s.q.c.lat, s.q.c.lon, 0); }
      const W0 = Math.min(s.wide, w.ratio > 1 ? 1.5 : 1.5 * w.ratio), H0 = Math.min(1.35, W0 / w.ratio), hw = (H0 * w.ratio) / 2, hh = H0 / 2, rx = s.nz, rz = -s.nx, y = s.y + 1.58, P = [s.x - rx * hw, y + hh, s.z - rz * hw, s.x - rx * hw, y - hh, s.z - rz * hw, s.x + rx * hw, y - hh, s.z + rz * hw, s.x + rx * hw, y + hh, s.z + rz * hw];
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 0, 1, 1, 1, 1, 0]), 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeBoundingSphere();
      const m = new T.Mesh(geo, matPic()); m.renderOrder = -2; m.visible = false; g.add(m);
      OW.net.blob(w.img, { keep: 0, tries: 2 }).then(b => createImageBitmap(b)).then(bm => { if (hung !== mine) return bm.close(); const cv = document.createElement('canvas'), k2 = 384 / Math.max(bm.width, bm.height), iw = Math.round(bm.width * k2), ih = Math.round(bm.height * k2), fr = 14, cx = cv.getContext('2d'); cv.width = iw + fr * 2; cv.height = ih + fr * 2; cx.fillStyle = '#2a211a'; cx.fillRect(0, 0, cv.width, cv.height); cx.fillStyle = '#e9e2d2'; cx.fillRect(4, 4, cv.width - 8, cv.height - 8); cx.drawImage(bm, fr, fr, iw, ih); bm.close();
        const t = new T.CanvasTexture(cv); t.flipY = false; t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; m.material.uniforms.uTex.value = t; m.visible = true; }).catch(() => {});
      items.push({ ...geoAt(s.q, s.x + s.nx * 0.04, s.z + s.nz * 0.04, s.top + 0.62), icon: 'photo', size: 0.42, title: H2(w), card: { img: w.img, title: w.title, sub: [w.by, w.year].filter(Boolean).join(', '), text: w.work ? `Kept in ${I.nameOf(p) || 'this house'}, as Wikidata has it. The picture hangs where there was a free wall, not where the work really hangs.` : `A photograph of ${I.nameOf(p) || 'this house'}, given to Wikimedia Commons.`, link: w.page, linkText: 'Its page on Wikimedia Commons', credit: w.credit } }); }
    if (items.length) mine.pins = OW.pins.make({ color: '#f6cea0', noGhost: true, noStem: true, labelRange: 7 }).set(items);
  }
  const H2 = w => OW.help.short([w.title, w.by].filter(Boolean).join(', '), 60);

  /* ---- every frame ---- */
  let clock = 0, sig = '';
  const gone = p => { drop(p.mesh); drop(p.gate); if (p.signs) p.signs.off(); p.mesh = p.gate = p.signs = null; p.ready = false; I.plans.delete(p.k); if (I.on === p) I.on = null; if (I.near === p) I.near = null; };
  const settle = () => { for (const cell of I.cells.values()) if (cell.data) for (const c of W.cities.values()) if (c.ready && c.count && !cell.done.has(c.k)) { cell.done.add(c.k); if (cell.data.polys.length && G.distance(cell.lat, cell.lon, c.lat, c.lon) < c.S * 0.75 + 700) place(cell, c); } if (I.dirty) group(); };
  /* is this spot inside a house, on one of its mapped floors? Gives the part */
  I.at = (lat, lon, h) => { let on = null; Ph.near(lat, lon, 0.1, -1e9, (c, b, x, z) => { const p = c.plans && c.plans[b]; if (p && p.ready && !on && W.standing(c, b) && W.inside(c, b, x, z) && p.walls(h - 1.25, h + 0.2, x, z)) on = p; }); return on; };
  I.update = dt => {
    clock += dt; if (clock < 0.16 || !W.started) return; clock = 0; const now = performance.now(), low = cam.h - cam.ground < 260 && !cam.flight;
    if (low && cam.speed < 45) for (const [e, n] of [[0, 0], [130, 0], [-130, 0], [0, 130], [0, -130]]) { const q = G.offset(cam.lat, cam.lon, e, n); ensure(q[0], q[1]); }
    for (const c of I.cells.values()) { if (c.state === 'failed' && now > c.retry) I.cells.delete(c.k); else if (I.cells.size > 70 && c.state !== 'asking' && G.distance(c.lat, c.lon, cam.lat, cam.lon) > 6000) I.cells.delete(c.k); }
    settle();
    const on = low || I.on ? I.at(cam.lat, cam.lon, cam.h) : null, X = on ? on.X : null; let near = null, nd = 70;
    if (on && !I.on && !(I.came && X.ways.some(w => G.distance(w.lat, w.lon, I.came.lat, I.came.lon) < 1.5))) { let best = null, bd = 9; for (const w of X.ways) { const d = G.distance(cam.lat, cam.lon, w.lat, w.lon); if (d < bd) { bd = d; best = w; } } I.came = best && { lat: best.lat, lon: best.lon }; } // you have just walked in: the door you came by is the one Leave takes you back to
    I.on = on; I.level = on ? lvl(on, cam.h - EYE) : null; cam.inside = !!on;
    for (const p of I.plans.values()) {
      if (!p.fine && p.edges && (ground(p) || p.fine)) I.dirty = true; // the doorsteps are measured again too
      if (!p.ready) { if (p.mesh) { drop(p.mesh); p.mesh = null; } continue; }
      p.c.frame.toWorld(cam.lat, cam.lon, 0, tmp); const d = Math.hypot(tmp[0] - p.cx, tmp[2] - p.cz) - p.r, here = X && p.X === X, up = W.standing(p.c, p.b);

      if (p.gate) p.gate.group.visible = up && d < 900; if (p.signs) p.signs.group.visible = up && d < 420 && !on; // indoors no signs show through the walls
      shell(p, !!here && p !== on);
      const want = !up ? null : here ? (p.levels.includes(I.level) ? I.level : null) : d < 90 && low && p.levels.includes(p.X.g) ? p.X.g : null;
      if (want === null) { if (p.mesh) { drop(p.mesh); p.mesh = null; } }
      else if ((!p.mesh || p.mesh.l !== want || p.mesh.stale) && !p.making) { p.making = true; build(p, want).then(m => { p.making = false; if (!m) return; if (I.plans.get(p.k) !== p) return drop(m); drop(p.mesh); p.mesh = m; clock = 1; }, () => { p.making = false; }); }
      if (p.mesh) { p.mesh.group.visible = !!here; if (p.mesh.pins) p.mesh.pins.group.visible = !!here && p.mesh.l === I.level; } // from outside the walls hide it all anyway
      if (!here && p.X.ways.length && d < nd && up) { nd = d; near = p; }
    }
    if (on && on.X && on.X.wd) hang(on, I.level); else if (hung && !on) unhang();
    I.near = near; I.room = null;
    if (on) { on.c.frame.toWorld(cam.lat, cam.lon, 0, tmp); for (const r of on.polys) if (r.lv.includes(I.level) && inPoly(r.xz, tmp[0], tmp[2])) { I.room = r; if (r.kind === 'room') break; } }
    const s = (on ? I.nameOf(on) + '|' + I.level + '|' + on.levels.join() + '|' + (I.room ? I.room.name || I.room.what : '') : '') + '/' + (near ? near.k : ''); if (s !== sig) { sig = s; if (OW.ui && OW.ui.inside) OW.ui.inside(); }
  };
  /* to another floor of the house you are in: the same spot if it is free there, else the nearest free one */
  I.floor = step => {
    const p = I.on; if (!p) return false; const i = p.levels.indexOf(I.level), l = p.levels[clamp(i + step, 0, p.levels.length - 1)]; if (l === undefined || l === I.level) return false;
    OW.controls.stop(); cam.h = fy(p, l) + EYE; cam.fall = 0; cam.v = [0, 0, 0]; cam.mode = 'walk'; Ph.escape(cam, cam.h - EYE + 0.45, cam.h + 0.2, Ph.walkR); clock = 1; if (OW.ui) OW.ui.mode(); return true;
  };
  /* the nearest way in of the house beside you (or of the one you are in), with the spots just inside and just outside it */
  I.way = () => {
    const p = I.on || I.near; if (!p) return null; let best = null, bd = 1e9; for (const w of p.X.ways) { const d = G.distance(cam.lat, cam.lon, w.lat, w.lon); if (d < bd) { bd = d; best = w; } }
    if (I.on && I.came) { const mine = p.X.ways.find(w => G.distance(w.lat, w.lon, I.came.lat, I.came.lon) < 1.5); if (mine) { best = mine; bd = G.distance(cam.lat, cam.lon, mine.lat, mine.lon); } } // inside, the way out is the way you came in, however far you have walked since
    return best && { w: best, d: bd, name: I.nameOf(best.p), guessed: p.X.guessed };
  };
  /* step through it: in if you are outside, out if you are inside */
  I.step = () => {
    const q = I.way(); if (!q) return false; const w = q.w, p = w.p, inside = !!I.on, k = inside ? 1.5 : -1.3, g = p.c.frame.toGeo(w.x + w.nx * k, 0, w.z + w.nz * k), s = inside ? 1 : -1;
    if (!inside) I.came = { lat: w.lat, lon: w.lon }; OW.controls.stop(); cam.lat = g.lat; cam.lon = g.lon; cam.heading = (Math.atan2(w.nx * s, -w.nz * s) * G.R2D + 360) % 360; cam.pitch = 0; cam.mode = 'walk'; cam.fall = 0; cam.v = [0, 0, 0];
    cam.h = (inside ? W.heightAt(g.lat, g.lon) ?? cam.ground : p.X.y0) + EYE; clock = 1; if (OW.ui) OW.ui.mode(); return true;
  };
  I.out = () => (I.on ? I.step() : false); // out by the door you came in, if you are in a house
  /* a block of houses left memory, or was built again with better roofs: its parts go, and their rooms are placed afresh */
  const forget = c => { for (const p of [...I.plans.values()]) if (p.c === c) gone(p); c.plans = null; for (const cell of I.cells.values()) cell.done.delete(c.k); I.dirty = true; };
  W.offCity.add(forget); W.onAgain.add(c => { forget(c); settle(); }); // at once, so that whoever stands inside is not left in a solid house for a moment
  addEventListener('keydown', e => { if (!I.on || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) return; if (e.code === 'PageUp') { I.floor(1); e.preventDefault(); } else if (e.code === 'PageDown') { I.floor(-1); e.preventDefault(); } });
})();
