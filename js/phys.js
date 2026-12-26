/* Open World: solid things. Houses stop you, roofs carry you, and you fall when you step off an edge.

   Every house keeps the outline it was drawn from (courtyards included), the height of its underside and the shape of
   its roof. You are a standing cylinder when you walk and a small ball when you fly. Each step is taken in short
   pieces, and after each piece you are moved out of whatever wall you touch, which is what makes you slide along it.
   A house with a mapped interior (js/indoor.js) hands over its own walls and floors instead, doors left open: that
   holds on the floors that are mapped, and above and below them the house is as solid as any other. */
(function () {
  'use strict';
  const OW = window.OW, G = OW.geo, W = OW.world, P = [0, 0, 0], clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const Ph = (OW.phys = { walkR: 0.4, flyR: 0.7, eye: 1.7 });
  const done = new Set();
  /* every house whose outline could be within reach of a spot: fn(c, b, x, z), with the spot in that block's own metres */
  function near(lat, lon, reach, lo, fn) {
    for (const c of W.cities.values()) {
      if (!c.ready || !c.count || lo > c.o.top + (OW.mesh && OW.mesh.live ? 90 : 0)) continue; /* in a photographed city a house is as high as its photo, which can be well above the height the map gives it */ c.frame.toWorld(lat, lon, 0, P); const x = P[0], z = P[2], lim = c.S / 2 + 160 + reach; if (Math.abs(x) > lim || Math.abs(z) > lim) continue;
      const g = W.grid(c), i0 = Math.floor((x - reach) / 32), i1 = Math.floor((x + reach) / 32), j0 = Math.floor((z - reach) / 32), j1 = Math.floor((z + reach) / 32); done.clear();
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const l = g.get(j * 4096 + i); if (l) for (const b of l) if (!done.has(b)) { done.add(b); fn(c, b, x, z); } }
    }
  }
  /* nearest point on a closed outline, or on a list of loose wall pieces [x1, z1, x2, z2, ...] */
  function closest(a, i0, i1, x, z, best) {
    for (let i = i0, j = i1 - 1; i < i1; j = i++) { const ax = a[j * 2], az = a[j * 2 + 1], ex = a[i * 2] - ax, ez = a[i * 2 + 1] - az, l2 = ex * ex + ez * ez; let t = l2 > 0 ? ((x - ax) * ex + (z - az) * ez) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = ax + ex * t, qz = az + ez * t, d = Math.hypot(x - qx, z - qz); if (d < best.d) { best.d = d; best.x = qx; best.z = qz; } }
  }
  function edge(c, b, x, z, best) { const o = c.o; best.d = 1e9; closest(o.ring, o.start[b], o.start[b + 1], x, z, best); if (o.hown) for (let h = o.hown[b]; h < o.hown[b + 1]; h++) closest(o.hole, o.hstart[h], o.hstart[h + 1], x, z, best); return best; }
  const hA = { d: 0, x: 0, z: 0 }, hB = { d: 0, x: 0, z: 0 };

  /* Heights of a block are kept in its own flat patch of ground. Away from its middle the round Earth has dropped below that patch: this much */
  const sag = (x, z) => (x * x + z * z) / (2 * G.R);
  /* how high the roof of house b is above one spot of it */
  /* In a city that stands as photographed (js/mesh.js) the roof you see is the roof that carries you and the wall you see
     is as high as it looks: the height comes from the photographed surface, and only the outline from the map. */
  const seen = (c, x, z) => { const M = OW.mesh; if (!M || !M.live) return null; const g = c.frame.toGeo(x, 0, z); return M.top(g.lat, g.lon); };
  Ph.roofAt = (c, b, x, z) => {
    const real = seen(c, x, z); if (real !== null) return Math.max(real, Ph.bottom(c, b) + 0.5);
    const o = c.o, S = o.solid, up = sag(x, z); if (!S) return o.info[b * 8 + 1] + up; const k = b * 5, eave = S[k + 1], ridge = S[k + 2], type = S[k + 3], off = S[k + 4], p = o.roofp;
    if (type === 1) { edge(c, b, x, z, hB); return up + eave + Math.min(1, hB.d / Math.max(0.05, p[off])) * (ridge - eave); } // slopes in from the eaves
    if (type === 2) { const n = p[off]; let h = 1e9; for (let i = 0; i < n; i++) { const q = off + 1 + i * 3, v = p[q] * x + p[q + 1] * z + p[q + 2]; if (v < h) h = v; } return up + clamp(h, eave, ridge); } // flat faces: the lowest one counts
    if (type === 3) { const d = Math.hypot(x - p[off], z - p[off + 1]) / Math.max(0.5, p[off + 2]); return up + eave + (ridge - eave) * (p[off + 3] ? Math.sqrt(Math.max(0, 1 - d * d)) : Math.max(0, 1 - d)); } // a point or a dome over the middle
    return up + ridge;
  };
  Ph.bottom = (c, b) => (c.o.solid ? c.o.solid[b * 5] : c.o.info[b * 8] - 1.5) + sag(c.o.info[b * 8 + 4], c.o.info[b * 8 + 5]);
  const plan = (c, b) => (OW.indoor ? OW.indoor.plan(c, b) : null);
  /* the walls near one spot on a floor you can be on, as loose pieces [x1, z1, x2, z2, ...]; null where the house is solid */
  const open = (c, b, lo, hi, x, z) => { const pl = plan(c, b); return pl ? pl.walls(lo, hi, x, z) : null; };
  const loose = (w, x, z, r, fn) => { for (let i = 0; i < w.length; i += 4) { hA.d = 1e9; closest(w, i / 2, i / 2 + 2, x, z, hA); if (hA.d < r) fn(hA); } };

  /* Move a cylinder (radius r, from height lo to hi) out of every wall it touches. Gives the metres east and north it had to move. */
  const out = [0, 0];
  function push(lat, lon, lo, hi, r) {
    let east = 0, north = 0, la = lat, lo2 = lon;
    for (let it = 0; it < 4; it++) {
      let mx = 0, mz = 0, any = false;
      near(la, lo2, r + 0.3, lo, (c, b, x, z) => {
        if (!W.standing(c, b)) return; const w = open(c, b, lo, hi, x, z);
        if (w) { loose(w, x, z, r, h => { const d = Math.max(h.d, 1e-4); mx += ((x - h.x) / d) * (r - h.d); mz += ((z - h.z) / d) * (r - h.d); any = true; }); return; } // a house you can enter: its own walls, with the doors open
        if (hi <= Ph.bottom(c, b)) return; // it hangs above your head
        const e = edge(c, b, x, z, hA), d = Math.max(e.d, 1e-4);
        if (W.inside(c, b, x, z)) { if (lo >= Ph.roofAt(c, b, x, z) - 0.05) return; mx += ((e.x - x) / d) * (e.d + r); mz += ((e.z - z) / d) * (e.d + r); any = true; } // inside a wall: out by the nearest side (unless you stand on its roof)
        else if (e.d < r) { if (lo >= Ph.roofAt(c, b, e.x, e.z) - 0.05) return; mx += ((x - e.x) / d) * (r - e.d); mz += ((z - e.z) / d) * (r - e.d); any = true; }
      });
      if (!any) break; const l = Math.hypot(mx, mz), k = l > 60 ? 60 / l : 1; east += mx * k; north -= mz * k; const q = G.offset(lat, lon, east, north); la = q[0]; lo2 = q[1];
    }
    out[0] = east; out[1] = north; return out;
  }
  /* is there room to stand here? */
  Ph.free = (lat, lon, lo, hi, r) => {
    let ok = true;
    near(lat, lon, r + 0.3, lo, (c, b, x, z) => {
      if (!ok || !W.standing(c, b)) return; const w = open(c, b, lo, hi, x, z);
      if (w) { loose(w, x, z, r * 0.9, () => { ok = false; }); return; }
      if (hi <= Ph.bottom(c, b)) return;
      if (W.inside(c, b, x, z)) { if (lo < Ph.roofAt(c, b, x, z) - 0.05) ok = false; } else if (edge(c, b, x, z, hA).d < r * 0.9 && lo < Ph.roofAt(c, b, hA.x, hA.z) - 0.05) ok = false;
    });
    return ok;
  };
  /* inside a solid house at this height? Gives the height of its roof, or null */
  Ph.within = (lat, lon, lo, hi) => { let top = null; near(lat, lon, 0.1, lo, (c, b, x, z) => { if (!W.standing(c, b) || hi <= Ph.bottom(c, b) || !W.inside(c, b, x, z) || open(c, b, lo, hi, x, z)) return; const t = Ph.roofAt(c, b, x, z); if (lo < t - 0.05 && (top === null || t > top)) top = t; }); return top; };
  /* you ended up in a wall (a flight set you down there, or the house arrived after you): the nearest free spot */
  Ph.escape = (cam, lo, hi, r) => {
    if (Ph.free(cam.lat, cam.lon, lo, hi, r)) return false;
    for (const rad of [0.6, 1.2, 2.5, 5, 9, 15, 24, 36, 54, 80, 120]) for (let k = 0; k < 16; k++) { const a = (k / 16) * 2 * Math.PI + rad, p = G.offset(cam.lat, cam.lon, Math.sin(a) * rad, Math.cos(a) * rad); if (Ph.free(p[0], p[1], lo, hi, r + 0.15)) { cam.lat = p[0]; cam.lon = p[1]; return true; } }
    return false;
  };
  /* Take one step of (east, north) metres. Walls stop you and you slide along them. True if a wall was touched. */
  Ph.step = (cam, east, north, lo, hi, r) => {
    const len = Math.hypot(east, north), n = len < 1e-6 ? 1 : Math.min(48, Math.ceil(len / (r * 0.7))); let touched = false;
    for (let i = 0; i < n; i++) {
      const p = len < 1e-6 ? [cam.lat, cam.lon] : G.offset(cam.lat, cam.lon, east / n, north / n), q = push(p[0], p[1], lo, hi, r);
      if (q[0] || q[1]) { touched = true; const s = G.offset(p[0], p[1], q[0], q[1]); p[0] = s[0]; p[1] = s[1]; }
      cam.lat = clamp(p[0], -84.9, 84.9); cam.lon = p[1];
    }
    return touched;
  };
  /* The highest floor at or just below your feet: the ground, a roof, or a floor inside a house.
     Inside a house that can be entered its own floor counts, also where the land outside lies higher: such a house is built into the slope. */
  Ph.floor = (lat, lon, feet, tol = 0.6) => {
    const g = W.heightAt(lat, lon); if (g === null) return null; let roof = -1e9, own = null;
    near(lat, lon, 0.1, -1e9, (c, b, x, z) => {
      if (!W.standing(c, b) || !W.inside(c, b, x, z)) return; const top = Ph.roofAt(c, b, x, z); if (top <= feet + tol) { if (top > roof) roof = top; return; }
      const pl = plan(c, b); if (pl) { const f = pl.floorAt(feet + tol); if (f !== null && (own === null || f > own)) own = f; }
    });
    return Math.max(own !== null ? own : g, roof);
  };
  /* the lowest thing over your head: a house built across a passage, or a ceiling inside */
  Ph.ceiling = (lat, lon, head) => {
    let h = 1e9;
    near(lat, lon, 0.1, -1e9, (c, b, x, z) => { if (!W.standing(c, b) || !W.inside(c, b, x, z)) return; const pl = plan(c, b); if (pl) { const q = pl.ceilingAt(head); if (q !== null && q < h) h = q; return; } const bot = Ph.bottom(c, b); if (bot >= head - 0.4 && bot < h) h = bot; });
    return h;
  };
  /* metres to the nearest wall or roof, up to 60: the near edge of sight is set from this */
  Ph.clear = (lat, lon, h) => {
    let d = 60;
    near(lat, lon, 60, h - 60, (c, b, x, z) => { if (!W.standing(c, b)) return; const top = c.o.info[b * 8 + 1], bot = Ph.bottom(c, b), v = h > top ? h - top : h < bot ? bot - h : 0; if (v >= d) return; const q = W.inside(c, b, x, z) ? 0 : edge(c, b, x, z, hA).d, k = Math.hypot(q, v); if (k < d) d = k; });
    return d;
  };
  Ph.near = near; Ph.edge = edge;
})();
