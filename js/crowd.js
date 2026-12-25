/* Open World: room for everybody, and something new for each visitor.

   Whatever people weave into the world becomes marks in it: signs, butterflies, notes. One busy stream, or a hundred
   people in one square, would bury the place under them. So everything woven in passes through one curator, which
   decides a few times a second what the picture can hold:
   - a fixed number of woven marks on the screen at once, however many there are;
   - no two closer than a finger's width: where several fall on one spot, one of them stands for all and says how many;
   - turn by turn: every weaver gets a first mark into the picture before anybody gets a second;
   - what you have not seen yet comes before what you have, your own before other people's, the new before the old.

   What you have seen is remembered in this browser only: a list of short check marks, never the things themselves and
   never sent anywhere. A thing counts as seen once you have opened it, or stood close to it for a moment. Seen things
   grow smaller and give way, so the same square shows a returning visitor something else than the first time.

   OW.seen     has(key), add(key), size()
   OW.crowd    join(pins, { by, own })   a layer's marks take part; each item carries key and, if it likes, at (a date)
               dress(pins, items)        before pins.set(items): what was decided for an item stays decided
               unseen()                  the things known right now that this visitor has not seen, nearest first
               fresh(list)               the same for any list of { key, lat, lon }                                  */
(function () {
  'use strict';
  const OW = window.OW, G = OW.geo, cam = OW.cam;
  const h32 = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h ^ (h >>> 15)) >>> 0; };

  /* ---- what this visitor has seen ---- */
  const KEY = 'openworld.seen', LIMIT = 5000; let marks = new Set(), dirty = false;
  try { for (const w of (localStorage.getItem(KEY) || '').split(' ')) if (w) marks.add(parseInt(w, 36)); } catch (e) { /* a private window: then this visit only */ }
  const save = () => { if (!dirty) return; dirty = false; if (marks.size > LIMIT) marks = new Set([...marks].slice(-LIMIT * 0.8)); try { localStorage.setItem(KEY, [...marks].map(n => n.toString(36)).join(' ')); } catch (e) { /* full or refused */ } };
  setInterval(save, 4000); addEventListener('pagehide', save);
  const seen = (OW.seen = { has: k => marks.has(h32(k)), add: k => { const m = h32(k); if (marks.has(m)) return false; marks.add(m); dirty = true; return true; }, size: () => marks.size, clear: () => { marks.clear(); dirty = true; save(); } });

  /* ---- the curator ---- */
  const sets = new Set(), gaze = new Map(), small = matchMedia('(pointer: coarse)').matches;
  const MAX = small ? 36 : 80, GAP = small ? 44 : 38, NEAR = 70; // marks in the picture; pixels between two of them; metres within which standing by a thing counts as seeing it
  const C = (OW.crowd = { sets, shown: 0, held: 0 });
  C.join = (pins, o = {}) => { pins.crowd = o; pins.state = new Map(); sets.add(pins); const off = pins.off.bind(pins); pins.off = () => { sets.delete(pins); off(); }; return pins; };
  const many = (it, n) => { it.text0 = it.text; it.dark0 = it.dark; it.title0 = it.title; it.cluster = n; it.text = n > 99 ? '99+' : String(n); it.dark = true; it.title = n + ' things here'; }, single = it => { if (it.cluster) { it.text = it.text0; it.dark = it.dark0; it.title = it.title0; it.cluster = 0; } }; // one mark standing for several wears their number
  C.dress = (pins, items) => { const st = pins.state; if (st) for (const it of items) { const s = it.key !== undefined && st.get(it.key); it.size0 = it.size ?? null; if (s) { it.hide = s.hide; it.size = s.size; if (s.n) many(it, s.n); } } return items; };
  const base = (s, it) => (it.size0 ?? s.o.size) || 1;
  function tend() {
    const W = innerWidth, H = innerHeight, c = OW.view.camera.position, now = Date.now(), by = new Map(), all = [];
    for (const s of sets) {
      if (!s.geo || !s.group.visible) continue; const A = s.items, o = s.crowd;
      for (let i = 0; i < A.length; i++) {
        const it = A[i]; if (it.size0 === undefined) it.size0 = it.size ?? null; single(it);
        const x = s.pos[i * 3], y = s.pos[i * 3 + 1], z = s.pos[i * 3 + 2], p = OW.pins.project(x, y, z);
        if (!p || p[0] < -40 || p[0] > W + 40 || p[1] < -40 || p[1] > H + 40) { it.hide = false; continue; } // out of the picture: nothing to decide
        const d = Math.hypot(x - c.x, y - c.y, z - c.z), old = it.key !== undefined && seen.has(it.key), age = it.at ? Math.max(0, (now - it.at) / 86400000) : 400;
        const q = { s, i, it, p, d, old, score: (old ? 0 : 2) + (o.own ? 1.5 : 0) + 1 / (1 + age / 30) + 1.2 / (1 + d / 400) + (it.star ? 0.3 : 0) }, who = it.who || o.by || s;
        let l = by.get(who); if (!l) by.set(who, (l = [])); l.push(q); all.push(q);
        if (!old && d < NEAR && Math.abs(p[0] - W / 2) < W * 0.34 && Math.abs(p[1] - H / 2) < H * 0.38) { const g = (gaze.get(it.key) || 0) + 0.35; if (g > 2) { seen.add(it.key); gaze.delete(it.key); } else gaze.set(it.key, g); } // you have stood by it and looked
      }
    }
    for (const l of by.values()) l.sort((a, b) => b.score - a.score);
    /* turn by turn: the best of every weaver, then the second best, and so on */
    const order = [], lists = [...by.values()]; for (let r = 0, more = true; more; r++) { more = false; const row = []; for (const l of lists) if (l[r]) { row.push(l[r]); more = true; } row.sort((a, b) => b.score - a.score); for (const q of row) order.push(q); }
    const grid = new Map(), cell = (x, y) => Math.floor(x / GAP) + ':' + Math.floor(y / GAP); let shown = 0, held = 0;
    for (const q of order) {
      let host = null; const gx = Math.floor(q.p[0] / GAP), gy = Math.floor(q.p[1] / GAP);
      for (let j = -1; j <= 1 && !host; j++) for (let i = -1; i <= 1 && !host; i++) { const l = grid.get(gx + i + ':' + (gy + j)); if (l) for (const k of l) if (Math.hypot(k.p[0] - q.p[0], k.p[1] - q.p[1]) < GAP) { host = k; break; } }
      if (host) { host.more = (host.more || 0) + 1; q.hide = true; held++; continue; }
      if (shown >= MAX) { q.hide = true; held++; continue; }
      shown++; const k = cell(q.p[0], q.p[1]); let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(q);
    }
    for (const q of all) {
      const { s, i, it } = q, b = base(s, it), size = q.hide ? 0 : b * (q.old ? 0.72 : 1), t = s.tex; it.hide = !!q.hide;
      if (q.more) many(it, q.more + 1); const cl = OW.pins.cell(it.icon || s.o.icon, it.text, it.color || s.o.color || '#000', it.dark);
      if (t[i * 4] !== cl[0] || t[i * 4 + 1] !== cl[1] || t[i * 4 + 2] !== size) { t[i * 4] = cl[0]; t[i * 4 + 1] = cl[1]; t[i * 4 + 2] = size; s.touched = true; }
      if (s.ring) { const r = !q.hide && !q.old && !q.more && q.d < 900 ? s.crowd.pulse || 0 : 0; if (s.ring[i * 2] !== r) { s.ring[i * 2] = r; s.rung = true; } } // a ring on the ground under what you have not seen yet
      if (it.key !== undefined) s.state.set(it.key, { hide: it.hide, size: size || b, n: q.more ? q.more + 1 : 0 });
    }
    for (const s of sets) { if (s.touched && s.geo) { s.geo.attributes.iTex.needsUpdate = true; s.touched = false; } if (s.rung && s.rg) { s.rg.attributes.iRing.needsUpdate = true; s.rung = false; } if (s.state.size > 6000) s.state.clear(); }
    if (gaze.size > 400) gaze.clear(); C.shown = shown; C.held = held;
  }
  /* which of these has this visitor not seen yet? Nearest first */
  C.fresh = list => list.filter(i => i && i.key !== undefined && isFinite(i.lat) && !seen.has(i.key)).map(i => [G.distance(cam.lat, cam.lon, i.lat, i.lon), i]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
  C.unseen = () => { const l = []; for (const s of sets) if (s.geo) for (const it of s.items) l.push(it); return C.fresh(l); };

  let t = 0; const up = OW.pins.update;
  OW.pins.update = dt => { t += dt; if (t > 0.33 || !dt) { t = 0; if (sets.size) tend(); } up(dt); }; // before the names are placed, so that no name is given to a mark that has stepped back
})();
