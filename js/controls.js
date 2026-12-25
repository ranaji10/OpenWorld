/* Open World: walking, flying, zooming out to orbit, and flying to places. */
(function () {
  'use strict';
  const OW = window.OW, G = OW.geo, { clamp, smooth } = OW.sky, EYE = 1.7;
  const cam = (OW.cam = { lat: 50.1052, lon: 14.3862, h: 420, heading: 122, pitch: -13, ground: 225, agl: 195, mode: 'fly', speed: 0, fov: 62, flight: null, v: [0, 0, 0] });
  const keys = new Set(), touch = { x: 0, y: 0, up: 0 };
  let zoom = 0, moved = false;
  const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') && document.activeElement.type !== 'range';
  const MOVE = /^(KeyW|KeyA|KeyS|KeyD|KeyQ|KeyE|KeyC|Space|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/;

  const C = (OW.controls = { keys, touch, onClick: null, onMove: null });
  /* the steepest you may look up at a given height, so the Earth stays in view from orbit */
  const dip = h => Math.acos(G.R / (G.R + Math.max(1, h))) * G.R2D;
  const maxPitch = h => (h < 60000 ? 88 : clamp(88 - smooth(60000, 400000, h) * 78 - dip(h) * 0.75, -88, 88));
  const orbiting = () => cam.agl > 80000;

  C.setMode = m => {
    if (m === cam.mode && !cam.flight) return;
    cam.flight = null;
    if (m === 'walk') { if (cam.agl > 60) C.flyTo({ lat: cam.lat, lon: cam.lon, agl: EYE, pitch: -2, then: 'walk' }); else { cam.mode = 'walk'; } }
    else { cam.mode = 'fly'; if (cam.agl < 12) C.flyTo({ lat: cam.lat, lon: cam.lon, agl: 45, pitch: Math.min(cam.pitch, -12), time: 1.6 }); }
    if (OW.ui) OW.ui.mode();
  };

  C.flyTo = o => {
    const d = G.distance(cam.lat, cam.lon, o.lat, o.lon), h0 = Math.max(1.5, cam.agl), h1 = Math.max(EYE, o.agl ?? 200);
    const top = Math.max(h0, h1, Math.min(d * 0.42, 5200000)), lift = Math.log(top / Math.max(h0, h1));
    const climb = Math.abs(Math.log(h1 / h0));
    let turn = ((o.heading ?? cam.heading) - cam.heading) % 360; if (turn > 180) turn -= 360; if (turn < -180) turn += 360;
    cam.mode = 'fly'; cam.v = [0, 0, 0]; zoom = 0;
    cam.flight = { t: 0, time: o.time || clamp(1.3 + Math.log(1 + d / 400) * 0.52 + climb * 0.28, 1.4, 8.5), a: [cam.lat, cam.lon], b: [o.lat, o.lon], h0, h1, lift, head: cam.heading, turn, p0: cam.pitch, p1: o.pitch ?? cam.pitch, then: o.then, done: o.done, g0: cam.ground };
    if (OW.ui) OW.ui.mode();
  };
  C.stop = () => { if (cam.flight) { const f = cam.flight; cam.flight = null; if (f.then === 'walk' && cam.agl < 40) cam.mode = 'walk'; if (OW.ui) OW.ui.mode(); } };
  /* change only the height, keeping what you look at in view */
  C.rise = agl => {
    if (agl <= 3) return C.setMode('walk');
    const high = agl > 1e6, down = clamp(-cam.pitch, 4, 89) * G.D2R, reach = Math.min(cam.agl / Math.tan(down), 6 * cam.agl), back = Math.min(agl / Math.tan(Math.max(down, 0.35)), agl * 1.6);
    const want = high ? -89 : agl > 20000 ? -52 : agl > 700 ? -34 : agl > 30 ? -16 : -4, r = cam.heading * G.D2R;
    let p = [cam.lat, cam.lon]; if (!high && cam.agl < 4e5) { const go = clamp(reach - back, -2e5, 2e5) * 0.6; p = G.offset(cam.lat, cam.lon, Math.sin(r) * go, Math.cos(r) * go); }
    C.flyTo({ lat: p[0], lon: p[1], agl, pitch: want, heading: high ? 0 : cam.heading });
  };

  C.init = el => {
    const ptr = new Map(); let down = null, pinch = 0;
    const look = (dx, dy) => { const k = cam.fov / innerHeight; cam.heading = (cam.heading - (dx * k) / Math.max(0.35, Math.cos(cam.pitch * G.D2R)) + 360) % 360; cam.pitch = clamp(cam.pitch + dy * k, -89, maxPitch(cam.h)); };
    const pan = (dx, dy) => { // drag the globe round
      const k = (2 * cam.agl * Math.tan((cam.fov * G.D2R) / 2)) / innerHeight, r = cam.heading * G.D2R, e = -dx * k, n = dy * k;
      const s = Math.min(1, (G.R * 1.2) / (cam.agl + 1)), p = G.offset(cam.lat, cam.lon, (e * Math.cos(r) + n * Math.sin(r)) * s, (n * Math.cos(r) - e * Math.sin(r)) * s); cam.lat = clamp(p[0], -84, 84); cam.lon = p[1];
    };
    el.addEventListener('pointerdown', e => { el.focus({ preventScroll: true }); try { el.setPointerCapture(e.pointerId); } catch (x) { /* fine without */ } ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) down = { x: e.clientX, y: e.clientY, t: performance.now(), far: 0, b: e.button }; C.stop(); });
    el.addEventListener('pointermove', e => {
      const p = ptr.get(e.pointerId); if (!p) { if (C.onMove) C.onMove(e.clientX, e.clientY); return; }
      const dx = e.clientX - p[0], dy = e.clientY - p[1];
      if (ptr.size === 2) { const o = [...ptr.entries()].find(q => q[0] !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); zoom -= Math.log(b / Math.max(1, a)) * 1.4; pinch = 1; }
      else if (down) { down.far += Math.abs(dx) + Math.abs(dy); if (down.far > 4) { if (orbiting() && down.b === 0 && cam.pitch < -30) pan(dx, dy); else look(dx, dy); moved = true; } }
      p[0] = e.clientX; p[1] = e.clientY;
    });
    const up = e => { ptr.delete(e.pointerId); if (down && !pinch && down.far <= 6 && performance.now() - down.t < 450 && e.type === 'pointerup' && C.onClick) C.onClick(e.clientX, e.clientY); if (!ptr.size) { down = null; pinch = 0; } };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('wheel', e => { e.preventDefault(); C.stop(); zoom += clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * 0.0016; moved = true; }, { passive: false });
    el.addEventListener('dblclick', e => { const p = OW.view.pick(e.clientX, e.clientY); if (!p) return; const d = G.distance(cam.lat, cam.lon, p.lat, p.lon), b = G.bearing(cam.lat, cam.lon, p.lat, p.lon), agl = cam.mode === 'walk' ? EYE : clamp(cam.agl * 0.35, 12, 4e6), stop = Math.max(0, d - Math.min(d * 0.4, agl * 1.8)); const q = G.along(cam.lat, cam.lon, p.lat, p.lon, d ? stop / d : 0); C.flyTo({ lat: q[0], lon: q[1], agl, heading: b, pitch: cam.mode === 'walk' ? cam.pitch : clamp(cam.pitch, -50, -14), then: cam.mode === 'walk' ? 'walk' : null }); });
    addEventListener('keydown', e => { if (typing() || e.ctrlKey || e.metaKey || e.altKey) return; if (MOVE.test(e.code)) { if (document.activeElement && document.activeElement !== document.body && document.activeElement !== el && (e.code === 'Space' || /Arrow/.test(e.code))) return; keys.add(e.code); C.stop(); e.preventDefault(); moved = true; } else if (e.code === 'KeyF') C.setMode(cam.mode === 'walk' ? 'fly' : 'walk'); });
    addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  };
  C.used = () => moved;

  C.update = dt => {
    const W = OW.world, k = n => (keys.has(n) ? 1 : 0); dt = Math.min(dt, 0.1);
    const g = W.heightAt(cam.lat, cam.lon); if (g !== null) cam.ground = cam.agl > 3000 || cam.flight ? cam.ground + (g - cam.ground) * Math.min(1, dt * 5) : g;
    const f = cam.flight, was = [cam.lat, cam.lon, cam.h];
    if (f) {
      f.t = Math.min(1, f.t + dt / f.time); const t = f.t, s = t * t * t * (t * (6 * t - 15) + 10), p = G.along(f.a[0], f.a[1], f.b[0], f.b[1], s);
      cam.lat = p[0]; cam.lon = p[1]; cam.heading = (f.head + f.turn * smooth(0, 1, t) + 360) % 360;
      const agl = Math.exp(Math.log(f.h0) * (1 - s) + Math.log(f.h1) * s + f.lift * Math.sin(Math.PI * t) ** 1.15); cam.h = cam.ground + agl; cam.agl = agl;
      const far = smooth(3e5, 3e6, agl); cam.pitch = clamp((f.p0 + (f.p1 - f.p0) * smooth(0.1, 0.95, t)) * (1 - far * 0.7 * Math.sin(Math.PI * t)) - 80 * far * 0.7 * Math.sin(Math.PI * t), -89, maxPitch(cam.h));
      if (t >= 1) { cam.flight = null; if (f.then === 'walk') cam.mode = 'walk'; if (f.done) f.done(); if (OW.ui) OW.ui.mode(); }
    } else {
      const fast = keys.has('ShiftLeft') || keys.has('ShiftRight') || touch.fast, walk = cam.mode === 'walk';
      const fwd = clamp(k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') + touch.y, -1, 1), side = clamp(k('KeyD') - k('KeyA') + touch.x, -1, 1), up = clamp(k('KeyE') + k('Space') - k('KeyQ') - k('KeyC') + touch.up, -1, 1), turn = k('ArrowRight') - k('ArrowLeft');
      cam.heading = (cam.heading + turn * 70 * dt + 360) % 360;
      if (walk && up > 0) { cam.mode = 'fly'; if (OW.ui) OW.ui.mode(); }
      const v = walk ? (fast ? 15 : 5.2) : (8 + cam.agl * 0.62) * (fast ? 3 : 1), r = cam.heading * G.D2R, e = 1 - Math.exp(-dt * (walk ? 11 : 5.5));
      const go = [(Math.sin(r) * fwd + Math.cos(r) * side) * v, (Math.cos(r) * fwd - Math.sin(r) * side) * v, up * Math.max(5, cam.agl * 0.85) * (fast ? 2 : 1)];
      for (let i = 0; i < 3; i++) cam.v[i] += (go[i] - cam.v[i]) * e;
      let dx = cam.v[0] * dt, dy = cam.v[1] * dt; if (Math.abs(dx) + Math.abs(dy) > 1e-5) {
        const step = (a, b) => { const p = G.offset(cam.lat, cam.lon, a, b); if (walk) { const l = Math.hypot(a, b) || 1, q = G.offset(cam.lat, cam.lon, a + (a / l) * 0.45, b + (b / l) * 0.45); if (W.buildingAt(q[0], q[1]) && !W.buildingAt(cam.lat, cam.lon)) return false; } cam.lat = clamp(p[0], -84.9, 84.9); cam.lon = p[1]; return true; };
        if (!step(dx, dy)) { if (!step(dx, 0)) step(0, dy); }
      }
      cam.h += cam.v[2] * dt;
      if (Math.abs(zoom) > 0.0004) { // zoom slides along the line of sight, so the thing you look at stays put
        const z = zoom * (1 - Math.exp(-dt * 11)); zoom -= z; if (walk && zoom + z > 0.02) { cam.mode = 'fly'; if (OW.ui) OW.ui.mode(); }
        if (cam.mode === 'fly') { const a = Math.max(2, cam.agl), b = clamp(a * Math.exp(z), EYE, 3.2e7); cam.h += b - a; if (cam.pitch < -7 && a < 3e5) { const go2 = Math.min((a - b) / Math.tan(-cam.pitch * G.D2R), Math.abs(a - b) * 7) * (a > b ? 1 : 1), q = G.offset(cam.lat, cam.lon, Math.sin(r) * go2, Math.cos(r) * go2); cam.lat = q[0]; cam.lon = q[1]; } }
      }
      const g2 = W.heightAt(cam.lat, cam.lon); if (g2 !== null && cam.agl < 3000) cam.ground = g2;
      if (cam.mode === 'walk') { const want = cam.ground + EYE; cam.h += (want - cam.h) * (1 - Math.exp(-dt * 14)); if (Math.abs(want - cam.h) > 40) cam.h = want; }
      else { cam.h = clamp(cam.h, cam.ground + EYE, 3.2e7); if (cam.h < cam.ground + 2.3 && up < 0) { cam.mode = 'walk'; if (OW.ui) OW.ui.mode(); } }
      const m = maxPitch(cam.h); if (cam.pitch > m) cam.pitch += (m - cam.pitch) * Math.min(1, dt * 3);
    }
    cam.agl = Math.max(0.5, cam.h - cam.ground);
    cam.speed = Math.hypot(G.distance(was[0], was[1], cam.lat, cam.lon), cam.h - was[2]) / Math.max(dt, 1e-3);
  };
})();
