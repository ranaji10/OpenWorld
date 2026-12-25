/* Open World: walking, flying, zooming out to orbit, and flying to places.
   Near the ground every move goes through js/phys.js: walls stop you, roofs carry you, and off an edge you fall. */
(function () {
  'use strict';
  const OW = window.OW, G = OW.geo, { clamp, smooth } = OW.sky, EYE = 1.7;
  const cam = (OW.cam = { lat: 50.1052, lon: 14.3862, h: 420, heading: 122, pitch: -13, ground: 225, floor: 225, agl: 195, mode: 'fly', speed: 0, fov: 62, flight: null, v: [0, 0, 0], fall: 0, clear: 1e9 });
  const keys = new Set(), touch = { x: 0, y: 0, up: 0 };
  let zoom = 0, moved = false, spot = null;
  /* how far ahead of you the spot in the middle of the picture lies, for a height and a tilt. From high up it draws in under you. */
  const ahead = (h, pitch) => (pitch > -7 ? 0 : Math.min(h / Math.tan(-pitch * G.D2R), h * 7) * (1 - smooth(3e5, 3e6, h)));
  const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') && document.activeElement.type !== 'range';
  const MOVE = /^(KeyW|KeyA|KeyS|KeyD|KeyQ|KeyE|KeyC|Space|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/;

  const C = (OW.controls = { keys, touch, onClick: null, onMove: null });
  /* the steepest you may look up at a given height, so the Earth stays in view from orbit */
  const dip = h => Math.acos(G.R / (G.R + Math.max(1, h))) * G.R2D;
  const maxPitch = h => (h < 60000 ? 88 : clamp(88 - smooth(60000, 400000, h) * 78 - dip(h) * 0.75, -88, 88));
  const orbiting = () => cam.agl > 80000;

  C.setMode = m => {
    if (m === cam.mode && !cam.flight) return;
    cam.flight = null; spot = null;
    if (m === 'walk') { const f = cam.agl < 600 ? OW.phys.floor(cam.lat, cam.lon, cam.h) : null, on = f === null ? 0 : Math.max(0, f - cam.ground); if (cam.h - cam.ground - on > 60) C.flyTo({ lat: cam.lat, lon: cam.lon, agl: on + EYE, pitch: -2, then: 'walk' }); else { cam.mode = 'walk'; cam.fall = 0; } } // down to whatever is right below: the street, or the roof you hover over
    else { cam.mode = 'fly'; if (cam.agl < 12) C.flyTo({ lat: cam.lat, lon: cam.lon, agl: 45, pitch: Math.min(cam.pitch, -12), time: 1.6 }); }
    if (OW.ui) OW.ui.mode();
  };

  C.flyTo = o => {
    if (!isFinite(o.lat) || !isFinite(o.lon)) return; o = { ...o, lat: clamp(o.lat, -84.9, 84.9), lon: G.wrapLon(o.lon) }; spot = null; // the map ends at 85 degrees, whatever an address or a search asks for
    const d = G.distance(cam.lat, cam.lon, o.lat, o.lon), h0 = Math.max(1.5, cam.agl), h1 = Math.max(EYE, o.agl ?? 200);
    const top = Math.max(h0, h1, Math.min(d * 0.42, 5200000)), lift = Math.log(top / Math.max(h0, h1));
    const climb = Math.abs(Math.log(h1 / h0));
    let turn = ((o.heading ?? cam.heading) - cam.heading) % 360; if (turn > 180) turn -= 360; if (turn < -180) turn += 360;
    cam.mode = 'fly'; cam.v = [0, 0, 0]; zoom = 0;
    cam.flight = { t: 0, time: o.time || clamp(1.3 + Math.log(1 + d / 400) * 0.52 + climb * 0.28, 1.4, 8.5), a: [cam.lat, cam.lon], b: [o.lat, o.lon], h0, h1, lift, head: cam.heading, turn, p0: cam.pitch, p1: o.pitch ?? cam.pitch, then: o.then, done: o.done, g0: cam.ground };
    if (OW.ui) OW.ui.mode();
  };
  C.stop = () => { cam.hold = null; if (cam.flight) { const f = cam.flight; cam.flight = null; if (f.then === 'walk' && cam.agl < 40) cam.mode = 'walk'; if (OW.ui) OW.ui.mode(); } };
  /* Change only the height. The spot in the middle of the picture stays there: you stand back from it as far as the new
     height and its tilt ask for, from orbit you look straight down on it, and the street stop sets you down on it. So
     going up the scale and down again brings you back to where you were, and not to wherever the tilt happened to
     point from high up. */
  C.rise = agl => {
    if (agl <= 3 && cam.mode === 'walk' && !cam.flight) return;
    const high = agl > 1e6, want = high ? -89 : agl > 20000 ? -52 : agl > 700 ? -34 : agl > 30 ? -16 : -4, head = cam.heading;
    const reach = cam.pitch < -80 ? 0 : Math.min(cam.agl / Math.tan(clamp(-cam.pitch, 4, 89) * G.D2R), 6 * cam.agl, 4e5), s = G.dest(cam.lat, cam.lon, head, reach);
    if (agl <= 3) return C.flyTo({ lat: s[0], lon: s[1], agl: EYE, pitch: -2, then: 'walk' }); // down to the street: onto that very spot
    const back = high ? 0 : Math.min(agl / Math.tan(-want * G.D2R), agl * 4), p = G.dest(s[0], s[1], reach > 1 ? G.bearing(s[0], s[1], cam.lat, cam.lon) : head + 180, back);
    C.flyTo({ lat: p[0], lon: p[1], agl, pitch: want, heading: high ? 0 : head });
  };

  C.init = el => {
    const ptr = new Map(); let down = null, pinch = 0;
    const look = (dx, dy) => { spot = null; const k = cam.fov / innerHeight; cam.heading = (cam.heading - (dx * k) / Math.max(0.35, Math.cos(cam.pitch * G.D2R)) + 360) % 360; cam.pitch = clamp(cam.pitch + dy * k, -89, maxPitch(cam.h)); };
    const pan = (dx, dy) => { // drag the globe round
      spot = null; const k = (2 * cam.agl * Math.tan((cam.fov * G.D2R) / 2)) / innerHeight, r = cam.heading * G.D2R, e = -dx * k, n = dy * k;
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
    const W = OW.world, Ph = OW.phys, k = n => (keys.has(n) ? 1 : 0); dt = Math.min(dt, 0.1);
    const g = W.heightAt(cam.lat, cam.lon), fine = W.heightZ >= 14 || !W.busy(); if (g !== null) cam.ground = cam.agl > 3000 || cam.flight ? cam.ground + (g - cam.ground) * Math.min(1, dt * 5) : g; // fine: the ground under you is as sharp as it will get
    const f = cam.flight, was = [cam.lat, cam.lon, cam.h];
    if (f) {
      f.t = Math.min(1, f.t + dt / f.time); const t = f.t, s = t * t * t * (t * (6 * t - 15) + 10), p = G.along(f.a[0], f.a[1], f.b[0], f.b[1], s);
      cam.lat = p[0]; cam.lon = p[1]; cam.heading = (f.head + f.turn * smooth(0, 1, t) + 360) % 360;
      const agl = Math.exp(Math.log(f.h0) * (1 - s) + Math.log(f.h1) * s + f.lift * Math.sin(Math.PI * t) ** 1.15); cam.h = cam.ground + agl; cam.agl = agl; cam.floor = cam.ground;
      const far = smooth(3e5, 3e6, agl); cam.pitch = clamp((f.p0 + (f.p1 - f.p0) * smooth(0.1, 0.95, t)) * (1 - far * 0.7 * Math.sin(Math.PI * t)) - 80 * far * 0.7 * Math.sin(Math.PI * t), -89, maxPitch(cam.h));
      if (t >= 1) { // set down: if that is inside a wall, the nearest free spot (walking) or the roof (flying)
        cam.flight = null; cam.fall = 0; if (f.then === 'walk') cam.mode = 'walk';
        if (cam.agl < 400) { if (cam.mode === 'walk') Ph.escape(cam, cam.h - EYE + 0.45, cam.h + 0.2, Ph.walkR); else { const top = Ph.within(cam.lat, cam.lon, cam.h - Ph.flyR, cam.h + Ph.flyR); if (top !== null) cam.h = top + EYE; } }
        if (cam.mode === 'fly' && f.h1 < 60000) cam.hold = f.h1; // see below
        if (f.done) f.done(); if (OW.ui) OW.ui.mode();
      }
    } else {
      /* At the far end of a flight the ground is often still a coarse stand-in and can be hundreds of metres out. Until it has
         come into focus, or you touch anything, you are kept at the height above the ground that the flight was for. */
      if (cam.hold) { if (keys.size || touch.x || touch.y || touch.up || Math.abs(zoom) > 0.0004 || cam.mode !== 'fly') cam.hold = null; else if (g !== null) { const want = g + cam.hold; if (Ph.within(cam.lat, cam.lon, want - Ph.flyR, want + Ph.flyR) !== null) cam.hold = null; else { cam.h = Math.max(cam.h + (want - cam.h) * Math.min(1, dt * 6), g + EYE); if (fine && Math.abs(want - cam.h) < 0.3) cam.hold = null; } } } // not into a house that stands there: its roof decides then
      const fast = keys.has('ShiftLeft') || keys.has('ShiftRight') || touch.fast;
      const fwd = clamp(k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') + touch.y, -1, 1), side = clamp(k('KeyD') - k('KeyA') + touch.x, -1, 1), up = clamp(k('KeyE') + k('Space') - k('KeyQ') - k('KeyC') + touch.up, -1, 1), turn = k('ArrowRight') - k('ArrowLeft');
      cam.heading = (cam.heading + turn * 70 * dt + 360) % 360; if (fwd || side || up || turn || cam.mode !== 'fly') spot = null;
      if (cam.mode === 'walk' && up > 0) { cam.mode = 'fly'; cam.v[2] = 0; if (OW.ui) OW.ui.mode(); }
      const walk = cam.mode === 'walk', low = cam.h - cam.ground < 450; // only near the ground is there anything to bump into
      const v = walk ? (fast ? 15 : 5.2) : (8 + cam.agl * 0.62) * (fast ? 3 : 1), r = cam.heading * G.D2R, e = 1 - Math.exp(-dt * (walk ? 11 : 5.5));
      const go = [(Math.sin(r) * fwd + Math.cos(r) * side) * v, (Math.cos(r) * fwd - Math.sin(r) * side) * v, walk ? 0 : up * Math.max(5, cam.agl * 0.85) * (fast ? 2 : 1)];
      for (let i = 0; i < 3; i++) cam.v[i] += (go[i] - cam.v[i]) * e;
      const rad = walk ? Ph.walkR : Ph.flyR, span = () => (walk ? [cam.h - EYE + 0.45, cam.h + 0.2] : [cam.h - rad, cam.h + rad]); // a walker steps over what is lower than the knee
      const move = (a, b) => { if (low) { const [lo, hi] = span(); if (Ph.step(cam, a, b, lo, hi, rad)) { const q = 1 - Math.min(1, dt * 6); cam.v[0] *= q; cam.v[1] *= q; } } else if (Math.abs(a) + Math.abs(b) > 1e-6) { const p = G.offset(cam.lat, cam.lon, a, b); cam.lat = clamp(p[0], -84.9, 84.9); cam.lon = p[1]; } };
      if (!walk && low) { const [lo, hi] = span(), top = Ph.within(cam.lat, cam.lon, lo, hi); if (top !== null) cam.h = top + EYE; } // a house grew round you: up to its roof
      move(cam.v[0] * dt, cam.v[1] * dt);
      const h0 = cam.h; if (walk) cam.v[2] = 0; else cam.h += cam.v[2] * dt; // on foot only the floor moves you up and down: speed left over from a descent must not push you through a roof
      if (Math.abs(zoom) > 0.0004) { // zoom slides along the line of sight, so the thing you look at stays put
        const z = zoom * (1 - Math.exp(-dt * 11)); zoom -= z; if (walk && zoom + z > 0.02) { cam.mode = 'fly'; if (OW.ui) OW.ui.mode(); }
        if (cam.mode === 'fly') { /* The spot you look at is remembered for as long as you only zoom, and you slide towards it or away from it along the same line. So zooming out to orbit and in again sets you down where you started, however the tilt changed on the way. */
          const a = Math.max(2, cam.agl), b = clamp(a * Math.exp(z), EYE, 3.2e7);
          if (!spot) { const d = ahead(a, cam.pitch), q = G.dest(cam.lat, cam.lon, cam.heading, d); spot = { lat: q[0], lon: q[1], pitch: cam.pitch, back: d > 1 ? G.bearing(q[0], q[1], cam.lat, cam.lon) : cam.heading + 180 }; }
          cam.h += b - a; const q = G.dest(spot.lat, spot.lon, spot.back, ahead(b, spot.pitch));
          if (low) move(G.wrapLon(q[1] - cam.lon) * G.D2R * G.R * Math.cos(cam.lat * G.D2R), (q[0] - cam.lat) * G.D2R * G.R); else { cam.lat = clamp(q[0], -84.9, 84.9); cam.lon = q[1]; }
        }
      }
      const g2 = W.heightAt(cam.lat, cam.lon); if (g2 !== null && cam.agl < 3000) cam.ground = g2;
      if (cam.mode === 'walk') { // feet follow the floor; more than a small step down is a fall
        let feet = cam.h - EYE; const fl = (low ? Ph.floor(cam.lat, cam.lon, feet) : null) ?? cam.ground; cam.floor = fl;
        if (feet - fl > 0.4 || cam.fall < 0) { cam.fall -= 19 * dt; feet += cam.fall * dt; if (feet <= fl) { feet = fl; cam.fall = 0; } }
        else { cam.fall = 0; feet += (fl - feet) * (1 - Math.exp(-dt * 14)); if (Math.abs(fl - feet) > 40) feet = fl; }
        cam.h = feet + EYE;
      } else { // flying: what was below you before this step still carries you, so you land on roofs instead of sinking into them
        const top = Math.max(h0, cam.h), fl = (low ? Ph.floor(cam.lat, cam.lon, top - EYE) : null) ?? cam.ground; cam.floor = fl;
        if (low && cam.h > h0) { const c = Ph.ceiling(cam.lat, cam.lon, h0 + rad); if (cam.h > c - rad) { cam.h = Math.max(h0, c - rad); cam.v[2] = 0; } }
        cam.h = clamp(cam.h, fl + EYE, 3.2e7); if ((cam.h < fl + 2.3 && up < 0) || (low && OW.indoor && OW.indoor.at(cam.lat, cam.lon, cam.h))) { cam.mode = 'walk'; cam.fall = 0; cam.v[2] = 0; if (OW.ui) OW.ui.mode(); } // indoors you walk
      }
      const m = maxPitch(cam.h); if (cam.pitch > m) cam.pitch += (m - cam.pitch) * Math.min(1, dt * 3);
    }
    cam.agl = Math.max(0.5, cam.h - cam.ground);
    cam.clear = cam.agl < 500 ? Ph.clear(cam.lat, cam.lon, cam.h) : 1e9;
    cam.speed = Math.hypot(G.distance(was[0], was[1], cam.lat, cam.lon), cam.h - was[2]) / Math.max(dt, 1e-3);
  };
})();
