/* Layers: things moving right now. Each OW.layer block is one switch. */
(function () {
  'use strict';
  const OW = window.OW, T = THREE, G = OW.geo, H = OW.help, cam = OW.cam;
  OW.group({ id: 'moving', name: 'Moving right now', color: '#d4202a', mark: 'trail', open: true });

  /* ---- simple vehicle shapes, nose towards -z, in metres ---- */
  const box = (w, h, l, y, z = 0) => { const g = new T.BoxGeometry(w, h, l); g.translate(0, y, z); return g; };
  const tinted = parts => { // [geometry, colour or null for the vehicle's own colour]
    let n = 0; const gs = parts.map(([g, c]) => { const q = g.toNonIndexed(); n += q.attributes.position.count; return [q, c]; }), p = new Float32Array(n * 3), m = new Float32Array(n * 3), t = new Float32Array(n * 3); let o = 0;
    for (const [g, c] of gs) { p.set(g.attributes.position.array, o * 3); m.set(g.attributes.normal.array, o * 3); const k = c ? new T.Color(c) : { r: 1, g: 1, b: 1 }; for (let i = 0; i < g.attributes.position.count; i++) t.set([k.r, k.g, k.b], (o + i) * 3); o += g.attributes.position.count; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(m, 3)); g.setAttribute('aTint', new T.BufferAttribute(t, 3)); return g;
  };
  const SHAPE = {
    car: () => tinted([[box(2.5, 1.35, 14.4, 1.05), null], [box(2.42, 1.0, 14.2, 2.2), '#141a20'], [box(2.5, 0.75, 14.4, 3.05), '#e9e4d6'], [box(2.0, 0.35, 12, 0.3), '#1b1b1b'], [box(1.7, 0.4, 0.1, 1.0, -7.22), '#fff6da'], [box(1.7, 0.3, 0.1, 1.0, 7.22), '#c01818']]),
    bus: () => tinted([[box(2.5, 1.3, 12, 1.0), null], [box(2.42, 1.05, 11.9, 2.15), '#141a20'], [box(2.5, 0.35, 12, 2.85), '#f1efe8'], [box(1.8, 0.3, 0.1, 0.9, -6.02), '#fff6da'], [box(1.8, 0.3, 0.1, 0.9, 6.02), '#c01818']]),
    plane: () => { const f = new T.CylinderGeometry(1.9, 1.9, 30, 10); f.rotateX(Math.PI / 2); const n = new T.ConeGeometry(1.9, 5, 10); n.rotateX(-Math.PI / 2); n.translate(0, 0, -17.5); const t = new T.ConeGeometry(1.9, 8, 10); t.rotateX(Math.PI / 2); t.translate(0, 0.3, 19); const w = new T.BoxGeometry(17, 0.35, 4.6); const wl = w.clone(), wr = w.clone(); const sweep = (g, s) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 8.5; p.setX(i, s * x); p.setZ(i, p.getZ(i) * (1 - x / 26) + x * 0.5 - 2); p.setY(i, p.getY(i) + x * 0.09 - 0.8); } if (s < 0) { const q = g.index.array; for (let i = 0; i < q.length; i += 3) { const a = q[i]; q[i] = q[i + 1]; q[i + 1] = a; } } g.computeVertexNormals(); return g; }; const tail = new T.BoxGeometry(12, 0.3, 2.6); tail.translate(0, 1.2, 19); const fin = new T.BoxGeometry(0.4, 6.5, 3.6); fin.translate(0, 4.2, 19.4); return tinted([[f, '#f4f4f1'], [n, '#f4f4f1'], [t, '#f4f4f1'], [sweep(wl, 1), '#c9ccd0'], [sweep(wr, -1), '#c9ccd0'], [tail, '#c9ccd0'], [fin, null]]); },
    ship: () => { const hull = new T.BoxGeometry(20, 12, 120); const p = hull.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) { p.setX(i, p.getX(i) * 0.15); } hull.translate(0, 3, 0); hull.computeVertexNormals(); return tinted([[hull, null], [box(16, 14, 22, 15, 42), '#f0efe9'], [box(5, 6, 6, 25, 46), '#c33a2a']]); },
    balloon: () => { const s = new T.SphereGeometry(1, 14, 10); s.scale(1, 1.12, 1); return tinted([[s, null]]); },
  };
  const geo = {}, shape = k => { const g = (geo[k] ||= SHAPE[k]()); g.shared = true; return g; };
  /* many copies of one shape, each with its own place, heading and size */
  class Fleet {
    constructor(on, kind, max, o = {}) { this.max = max; this.m = new T.InstancedMesh(shape(kind), OW.gfx.solid({ tint: true, shine: 0.5, self: o.self ?? 0.12 }), max); this.m.frustumCulled = false; this.m.count = 0; this.m.instanceMatrix.setUsage(T.DynamicDrawUsage); on.add(this.m); this.a = [0, 0, 0]; this.q = new T.Quaternion(); this.e = new T.Euler(0, 0, 0, 'YXZ'); this.M = new T.Matrix4(); this.p = new T.Vector3(); this.s = new T.Vector3(); this.c = new T.Color(); }
    begin() { this.n = 0; }
    put(lat, lon, h, head, size = 1, color = '#fff', pitch = 0) { if (this.n >= this.max) return; OW.frame.toWorld(lat, lon, h, this.a); this.p.set(...this.a); this.e.set(pitch, -head * G.D2R, 0); this.q.setFromEuler(this.e); this.s.setScalar(size); this.M.compose(this.p, this.q, this.s); this.m.setMatrixAt(this.n, this.M); this.m.setColorAt(this.n, this.c.set(color)); this.n++; }
    end() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; }
  }
  const eye = () => OW.view.camera.position;
  const reach = (lat, lon, h) => { const a = OW.frame.toWorld(lat, lon, h), e = eye(); return Math.hypot(a[0] - e.x, a[1] - e.y, a[2] - e.z); };
  const line = (on, pts, color, opacity = 0.8) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pts.length * 3), 3)); const l = new T.Line(g, OW.gfx.lines({ color, opacity })); l.frustumCulled = false; l.renderOrder = 18; on.add(l); const lay = () => { const a = g.attributes.position, p = [0, 0, 0]; pts.forEach((q, i) => { OW.frame.toWorld(q[0], q[1], q[2], p); a.setXYZ(i, p[0], p[1], p[2]); }); a.needsUpdate = true; }; lay(); let f = OW.frame; on.frame(() => { if (OW.frame !== f) { f = OW.frame; lay(); } }); return { set(n) { pts = n; const ga = new T.BufferAttribute(new Float32Array(Math.max(2, n.length) * 3), 3); g.setAttribute('position', ga); lay(); }, l }; };
  OW.kit = { Fleet, shape, tinted, box, line, reach };

  /* ================================================================== */
  OW.layer({
    id: 'transit', group: 'moving', name: 'Trams, buses and trains', about: 'Every vehicle at its live or timetabled position, with its line number. Works in most of Europe and beyond.',
    source: ['Transitous', 'https://transitous.org/sources/'], licence: 'mixed open licences', personal: true, credit: 'transit data Transitous',
    go: { name: 'Vítězné náměstí', lat: 50.0988, lon: 14.3932, agl: 95, heading: 48, pitch: -22 },
    start(on) {
      const cars = new Fleet(on, 'car', 900), buses = new Fleet(on, 'bus', 500), pins = on.pins({ noStem: true, noLabel: true, size: 0.92 }); pins.moving = true; let trips = [], span = 0;
      const MODE = { TRAM: ['tram', 2], SUBWAY: ['train', 3], BUS: ['bus', 1], COACH: ['bus', 1], REGIONAL_RAIL: ['train', 5], REGIONAL_FAST_RAIL: ['train', 6], SUBURBAN: ['train', 5], LONG_DISTANCE: ['train', 9], HIGHSPEED_RAIL: ['train', 9], NIGHT_RAIL: ['train', 10], RAIL: ['train', 5], METRO: ['train', 4], FERRY: ['ship', 0], FUNICULAR: ['tram', 1], CABLE_CAR: ['tram', 1], OTHER: ['bus', 1] };
      const load = async (lat, lon, km) => {
        const b = H.box(lat, lon, km), t = Date.now(), zoom = Math.max(4, Math.min(16, Math.round(15.4 - Math.log2(Math.max(1, km / 1.6))))); span = km;
        const j = await on.json(`https://api.transitous.org/api/v5/map/trips?min=${b.s.toFixed(4)},${b.w.toFixed(4)}&max=${b.n.toFixed(4)},${b.e.toFixed(4)}&startTime=${new Date(t - 5000).toISOString()}&endTime=${new Date(t + 100000).toISOString()}&zoom=${zoom}`);
        trips = j.map(s => { const pts = H.polyline(s.polyline), acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + G.distance(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); const r = s.trips[0] || {}; return { pts, acc, len: acc[acc.length - 1], t0: +new Date(s.departure), t1: +new Date(s.arrival), name: r.displayName || r.routeShortName || '', id: r.tripId, mode: s.mode, color: '#' + (s.routeColor || '7a0603'), from: s.from.name, to: s.to.name, live: s.realTime, late: Math.round((new Date(s.departure) - new Date(s.scheduledDeparture)) / 60000) }; }).filter(s => s.pts.length > 1);
      };
      on.near(c => Math.max(1.6, Math.min(260, c.agl / 260)), load, { top: 900000, far: 'Come below 900 km to see traffic' });
      on.every(75, async () => { if (trips.length && cam.agl < 900000 && !cam.flight) await load(cam.lat, cam.lon, span); });
      const at = (s, d) => { d = OW.sky.clamp(d, 0, s.len); let lo = 0, hi = s.acc.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s.acc[m] <= d) lo = m; else hi = m; } const k = s.acc[hi] - s.acc[lo] || 1, f = (d - s.acc[lo]) / k, a = s.pts[lo], b = s.pts[hi]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, G.bearing(a[0], a[1], b[0], b[1])]; };
      let tick = 0;
      on.frame(dt => {
        const now = Date.now(), items = [], seen = new Set(); cars.begin(); buses.begin();
        for (const s of trips) {
          if (now < s.t0 || now > s.t1 || seen.has(s.id)) continue; seen.add(s.id); const u = (now - s.t0) / Math.max(1, s.t1 - s.t0), f = u * u * (3 - 2 * u) * 0.45 + u * 0.55, d = f * s.len, p = at(s, d), [icon, n] = MODE[s.mode] || MODE.OTHER, h = OW.world.heightAt(p[0], p[1]) ?? cam.ground, far = Math.hypot((p[0] - cam.lat) * 111200, (p[1] - cam.lon) * 71000);
          if (far < 4000 && cam.agl < 3500 && s.mode !== 'SUBWAY') { if (icon === 'bus') buses.put(p[0], p[1], h + 0.05, p[2], 1, s.mode === 'COACH' ? s.color : '#c3202c'); else for (let i = 0; i < n; i++) { const q = at(s, d - i * 15.1); cars.put(q[0], q[1], (OW.world.heightAt(q[0], q[1]) ?? h) + 0.05, q[2], icon === 'train' ? 1.12 : 1, s.color); } }
          items.push({ lat: p[0], lon: p[1], alt: far < 4000 ? 5.4 : 30, text: s.name.length < 6 ? s.name : '', icon, title: `${{ TRAM: 'Tram', BUS: 'Bus', SUBWAY: 'Metro', COACH: 'Coach' }[s.mode] || 'Train'} ${s.name}`, sub: `to ${s.to}`, color: s.color, s, card: () => ({ title: `${{ TRAM: 'Tram', BUS: 'Bus', SUBWAY: 'Metro', COACH: 'Coach' }[s.mode] || 'Train'} ${s.name}`, sub: `${s.from} to ${s.to}`, rows: [['Position', s.live ? 'live' : 'from the timetable'], ['Running', s.live ? (s.late > 0 ? s.late + ' min late' : s.late < 0 ? -s.late + ' min early' : 'on time') : ''], ['Next stop in', Math.max(0, Math.round((s.t1 - Date.now()) / 1000)) + ' s']], credit: 'Transitous and local operators' }) });
        }
        cars.end(); buses.end(); tick += dt; if (tick > 0.04) { tick = 0; pins.set(items.slice(0, 1500)); } if (on.n !== items.length && trips.length) on.count(items.length, 'vehicle');
      });
    },
  });

  /* ================================================================== */
  OW.layer({
    id: 'planes', group: 'moving', name: 'Aircraft overhead', about: 'Planes at their true height and heading, from volunteers’ radio receivers. Look up, or rise to a few kilometres.',
    source: ['AvioADSB', 'https://avioadsb.org'], licence: 'CC BY-NC 4.0', personal: true, credit: 'Data: AvioADSB (CC BY-NC 4.0)',
    go: { name: 'Václav Havel Airport', lat: 50.0905, lon: 14.246, agl: 700, heading: 345, pitch: -8 },
    start(on) {
      const fleet = new Fleet(on, 'plane', 400, { self: 0.35 }), pins = on.pins({ icon: 'plane', noStem: true, alt: 0, labelRange: 60000, size: 0.85 }); pins.moving = true; let list = [], asked = 0;
      const load = async (lat, lon) => { asked++; const j = await on.json(`https://avioadsb.org/v1/point/${lat.toFixed(2)}/${lon.toFixed(2)}/100`, { tries: 1 }), t = Date.now(); list = (j.ac || []).filter(a => a.lat !== undefined).map(a => ({ ...a, t: t - (a.seen_pos || 0) * 1000, alt: a.alt_baro === 'ground' ? 0 : (a.alt_baro || a.alt_geom || 0) * 0.3048, up: (a.baro_rate || 0) * 0.00508, v: (a.gs || 0) * 0.5144 })); on.count(list.length, 'aircraft', 'aircraft'); if (list.length) on.say(`${list.length} aircraft within 185 km`); };
      on.near(120, load, { top: 1500000, far: 'Come below 1,500 km to see aircraft' }); // 100 free questions a day: ask less often as time goes on
      (function again() { const w = asked < 12 ? 15 : asked < 40 ? 30 : 60; const t = setTimeout(async () => { if (!on.live) return; if (!document.hidden && cam.agl < 1500000 && asked < 95) { try { await load(cam.lat, cam.lon); } catch (e) { on.say('The source wants a pause. Trying again soon.', 'warn'); } } again(); }, w * 1000); on.off(() => clearTimeout(t)); })();
      let tick = 0; on.frame(dt => { fleet.begin(); const now = Date.now(), items = []; for (const a of list) { const s = Math.min(120, (now - a.t) / 1000), p = a.alt ? G.offset(a.lat, a.lon, Math.sin((a.track || 0) * G.D2R) * a.v * s, Math.cos((a.track || 0) * G.D2R) * a.v * s) : [a.lat, a.lon], g = a.alt ? 0 : OW.world.heightAt(a.lat, a.lon) ?? cam.ground, h = a.alt ? Math.max(a.alt + a.up * s, 60) : g + 3, d = reach(p[0], p[1], h); fleet.put(p[0], p[1], h, a.track || 0, Math.max(1, d / 900), '#d4202a', OW.sky.clamp(a.up * 0.02, -0.2, 0.2)); items.push({ lat: p[0], lon: p[1], alt: h + 20 * Math.max(1, d / 900) * 0.4, abs: true, title: (a.flight || a.r || a.hex || '').trim(), sub: a.desc || a.t || '', card: async it => { let route = {}; try { const r = await on.json(`https://api.adsbdb.com/v0/callsign/${(a.flight || '').trim()}`, { keep: 3600, tries: 1 }); route = r.response.flightroute || {}; } catch (e) { /* no known route */ } return { title: it.title || 'Aircraft', sub: a.desc || a.t, rows: [['Route', route.origin ? `${route.origin.municipality} to ${route.destination.municipality}` : ''], ['Operator', a.ownOp], ['Height', a.alt ? Math.round(a.alt).toLocaleString('en') + ' m' : 'on the ground'], ['Speed', Math.round(a.v * 3.6) + ' km/h'], ['Registration', a.r]], credit: 'Data: AvioADSB (CC BY-NC 4.0). Routes: adsbdb' }; } }); } fleet.end(); tick += dt; if (tick > 0.05) { tick = 0; pins.set(items); } });
    },
  });

  /* ================================================================== */
  const sats = (on, groups, o) => {
    const S = window.satellite, pins = o.dots ? null : on.pins({ icon: 'satellite', noStem: true, abs: true, labelRange: o.labelRange || 3e6, size: 0.9 }); if (pins) pins.moving = true; let list = [], at = 0, big = null, ps = null;
    on.every(7200, async () => { const all = (await Promise.all(groups.map(g => on.json(`https://celestrak.org/NORAD/elements/gp.php?GROUP=${g}&FORMAT=json`, { keep: 7200, timeout: 60000 }).catch(e => { if (g !== 'starlink') throw e; return on.json('https://celestrak.org/NORAD/elements/supplemental/sup-gp.php?FILE=starlink&FORMAT=json', { keep: 7200, timeout: 90000 }).catch(x => { throw x.status === 403 ? new Error('once') : x; }); })))).flat(), ids = new Set(); list = []; for (const e of all) { if (ids.has(e.NORAD_CAT_ID)) continue; ids.add(e.NORAD_CAT_ID); try { const r = S.json2satrec(e); if (!r.error) list.push({ e, r, name: e.OBJECT_NAME, p: null, v: null, t: 0 }); } catch (x) { /* skip bad entry */ } } on.count(list.length, 'satellite'); if (o.dots) dots(); if (o.done) o.done(list, S); });
    const locate = (s, ms) => { const t = new Date(ms), q = S.propagate(s.r, t); if (!q || !q.position) return false; const g = S.eciToGeodetic(q.position, S.gstime(t)); s.lat = g.latitude * G.R2D; s.lon = G.wrapLon(g.longitude * G.R2D); s.h = g.height * 1000; s.speed = Math.hypot(q.velocity.x, q.velocity.y, q.velocity.z); return s.h > 0; };
    function dots() { const n = list.length, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); big = g; if (ps) OW.view.scene.remove(ps); ps = new T.Points(g, OW.gfx.material({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vs: `void main(){ vec4 c = projectionMatrix * viewMatrix * vec4(position, 1.); c.z = min(c.z, c.w * .99999); gl_Position = c; gl_PointSize = mix(4.5, 2.2, smoothstep(2e6, 2e7, distance(position, uCam))); }`, fs: `void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(vec3(.72, .86, 1.) * (1. - d * .6), .9); }` })); ps.frustumCulled = false; ps.renderOrder = 17; on.add(ps); }
    let tick = 0; on.frame(dt => { if (!list.length) return; const ms = OW.time.ms(), a = [0, 0, 0]; if (o.dots) { const p = big.attributes.position, step = 420; for (let k = 0; k < step; k++) { const i = at++ % list.length, s = list[i]; if (locate(s, ms)) { OW.frame.toWorld(s.lat, s.lon, s.h, a); p.setXYZ(i, a[0], a[1], a[2]); } } p.needsUpdate = true; return; } tick += dt; if (tick < 0.12) return; tick = 0; pins.set(list.filter(s => locate(s, ms)).map(s => ({ lat: s.lat, lon: s.lon, alt: s.h, abs: true, title: o.title ? o.title(s) : s.name, star: /^ISS|CSS \(TIANHE|HUBBLE/.test(s.name) ? 1.4 : 0, size: /^ISS|TIANHE/.test(s.name) ? 1.35 : 0.8, sub: Math.round(s.h / 1000).toLocaleString('en') + ' km up', card: () => ({ title: s.name, sub: 'Satellite ' + s.e.OBJECT_ID, rows: [['Height', Math.round(s.h / 1000).toLocaleString('en') + ' km'], ['Speed', (s.speed * 3600).toLocaleString('en', { maximumFractionDigits: 0 }) + ' km/h'], ['Circles Earth every', Math.round(1440 / s.e.MEAN_MOTION) + ' minutes'], ['Tilt of orbit', s.e.INCLINATION.toFixed(1) + '°'], ['Above', `${Math.abs(s.lat).toFixed(1)}° ${s.lat < 0 ? 'S' : 'N'}, ${Math.abs(s.lon).toFixed(1)}° ${s.lon < 0 ? 'W' : 'E'}`]], credit: 'Orbits: CelesTrak' }) }))); });
    return { locate };
  };
  OW.layer({
    id: 'satellites', group: 'moving', name: 'Space stations and bright satellites', about: 'The ISS with its path, the Chinese station and the brightest satellites, where they really are. Look up, or go to orbit.',
    source: ['CelesTrak', 'https://celestrak.org'], licence: 'free to use', go: { name: 'Above the ISS path', lat: 20, lon: 10, agl: 9000000, heading: 0, pitch: -89 },
    start(on) { const path = line(on, [[0, 0, 0], [0, 0, 0]], '#ffd23a', 0.9); sats(on, ['stations', 'visual'], { done(list, S) { const iss = list.find(s => /^ISS/.test(s.name)); if (!iss) return; const draw = () => { const p = [], t = OW.time.ms(); for (let m = -20; m <= 72; m += 0.75) { const d = new Date(t + m * 60000), q = S.propagate(iss.r, d); if (!q || !q.position) continue; const g = S.eciToGeodetic(q.position, S.gstime(d)); p.push([g.latitude * G.R2D, g.longitude * G.R2D, g.height * 1000]); } path.set(p); }; draw(); const i = setInterval(draw, 60000); on.off(() => clearInterval(i)); } }); },
  });
  OW.layer({
    id: 'gnss', group: 'moving', name: 'Navigation satellites', about: 'GPS and Galileo, some 20,000 km up. Your phone needs at least four of them.', source: ['CelesTrak', 'https://celestrak.org'], licence: 'free to use',
    go: { name: 'High orbit', lat: 45, lon: 15, agl: 32000000, heading: 0, pitch: -89 }, start(on) { sats(on, ['gps-ops', 'galileo'], { labelRange: 2.6e7 }); },
  });
  OW.layer({
    id: 'starlink', group: 'moving', name: 'Starlink swarm', about: 'Every Starlink satellite at once, thousands of moving points. Best from orbit.', source: ['CelesTrak', 'https://celestrak.org'], licence: 'free to use',
    go: { name: 'Orbit', lat: 35, lon: 15, agl: 11500000, heading: 0, pitch: -89 }, start(on) { sats(on, ['starlink'], { dots: true }); },
  });

  /* ================================================================== */
  OW.layer({
    id: 'ships', group: 'moving', name: 'Ships in the Baltic', about: 'Live ships around Finland and the northern Baltic, from their own radio signals.', source: ['Fintraffic Digitraffic', 'https://www.digitraffic.fi/en/marine-traffic/'], licence: 'CC BY 4.0', credit: 'ships Fintraffic / digitraffic.fi',
    go: { name: 'Helsinki harbour', lat: 60.178, lon: 24.948, agl: 1400, heading: 172, pitch: -20 },
    start(on) {
      const fleet = new Fleet(on, 'ship', 700), pins = on.pins({ icon: 'ship', alt: 45, labelRange: 14000, size: 0.8 }); let list = [], meta = new Map();
      on.every(3600, async () => { const j = await on.json('https://meri.digitraffic.fi/api/ais/v1/vessels', { keep: 3600 }); meta = new Map(j.map(v => [v.mmsi, v])); });
      on.every(30, async () => { const j = await on.json('https://meri.digitraffic.fi/api/ais/v1/locations'), t = Date.now(); list = j.features.filter(f => t - f.properties.timestampExternal < 3600000).map(f => ({ lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], ...f.properties })); const n = H.nearest(list, 1400); pins.set(n.map(s => { const m = meta.get(s.mmsi) || {}; return { lat: s.lat, lon: s.lon, title: m.name || 'Ship ' + s.mmsi, sub: s.sog > 0.5 ? s.sog.toFixed(0) + ' knots' : 'at rest', card: { title: m.name || 'Ship', sub: 'MMSI ' + s.mmsi, rows: [['Speed', (s.sog * 1.852).toFixed(0) + ' km/h'], ['Heading', s.heading < 360 ? s.heading + '°' : ''], ['Bound for', m.destination], ['Draught', m.draught ? m.draught / 10 + ' m' : ''], ['Heard', H.ago(s.timestampExternal)]], credit: 'Fintraffic / digitraffic.fi, CC BY 4.0' } }; })); on.count(list.length, 'ship'); });
      on.frame(() => { fleet.begin(); if (cam.agl < 60000) for (const s of list) { if (Math.abs(s.lat - cam.lat) > 0.6 || Math.abs(s.lon - cam.lon) > 1.4) continue; const d = reach(s.lat, s.lon, 0); if (d < 60000) fleet.put(s.lat, s.lon, 0.5, s.heading < 360 ? s.heading : s.cog || 0, Math.max(0.55, d / 9000), ['#1d3a5f', '#7a1f1c', '#22423a', '#2b2b2f'][s.mmsi % 4]); } fleet.end(); });
    },
  });

  /* ================================================================== */
  OW.layer({
    id: 'sondes', group: 'moving', name: 'Weather balloons in flight', about: 'Weather balloons rise over Prague and hundreds of other places around 0:00, 6:00, 12:00 and 18:00 UTC. Follow the ones up now.', needsWeb: true,
    source: ['SondeHub', 'https://sondehub.org'], licence: 'CC BY-SA 2.0', go: { name: 'Prague-Libuš launch site', lat: 49.985, lon: 14.4465, agl: 1500, heading: 0, pitch: 4 },
    start(on) {
      const fleet = new Fleet(on, 'balloon', 200, { self: 0.5 }), pins = on.pins({ icon: 'balloon', labelRange: 400000, alt: 0 }); let list = [];
      on.every(40, async () => { const j = await on.json('https://api.v2.sondehub.org/sondes?last=5400'); list = Object.values(j).filter(s => s.lat && s.alt > 0).map(s => ({ ...s, t: +new Date(s.datetime) })); pins.set(list.map(s => ({ lat: s.lat, lon: s.lon, alt: s.alt, abs: true, foot: 0, title: s.serial, sub: `${Math.round(s.alt).toLocaleString('en')} m, ${s.vel_v > 0 ? 'rising' : 'falling'}`, card: { title: 'Weather balloon ' + s.serial, sub: s.subtype || s.type, rows: [['Height', Math.round(s.alt).toLocaleString('en') + ' m'], ['Now', s.vel_v > 0 ? `rising at ${s.vel_v.toFixed(1)} m/s` : `falling at ${Math.abs(s.vel_v || 0).toFixed(1)} m/s`], ['Air temperature', s.temp > -200 ? s.temp + ' °C' : ''], ['Humidity', s.humidity > 0 ? s.humidity + ' %' : ''], ['Heard', H.ago(s.datetime)]], credit: 'SondeHub volunteers, CC BY-SA 2.0' } }))); on.count(list.length, 'balloon'); if (!list.length) on.say('None in the air just now', 'none'); });
      on.frame(() => { fleet.begin(); for (const s of list) { const k = Math.min(90, (Date.now() - s.t) / 1000), h = Math.max(50, s.alt + (s.vel_v || 0) * k), d = reach(s.lat, s.lon, h); fleet.put(s.lat, s.lon, h, 0, Math.max(3, d / 260), '#fbfaf5'); } fleet.end(); });
    },
  });

  /* ================================================================== */
  OW.layer({
    id: 'bikes', group: 'moving', name: 'Shared bikes', about: 'Bikes free to take right now, at the nearest city scheme.', source: ['CityBikes', 'https://citybik.es'], licence: 'free with credit', go: { name: 'Vítězné náměstí', lat: 50.0982, lon: 14.394, agl: 160, heading: 20, pitch: -30 },
    start(on) {
      const pins = on.pins({ icon: 'bike', alt: 4, labelRange: 260 }); let nets = null;
      const load = async (lat, lon) => { nets = nets || (await on.json('https://api.citybik.es/v2/networks?fields=id,name,location', { keep: 86400 })).networks; const l = nets.map(n => ({ id: n.id, name: n.name, km: G.distance(lat, lon, n.location.latitude, n.location.longitude) / 1000 })).sort((a, b) => a.km - b.km).filter(n => n.km < 30).slice(0, 3), all = (await Promise.all(l.map(n => on.json('https://api.citybik.es/v2/networks/' + n.id, { keep: 55 }).then(j => j.network.stations.map(s => ({ ...s, net: j.network.name })), () => [])))).flat(); const near = H.nearest(all.map(s => ({ lat: s.latitude, lon: s.longitude, s })), 500).map(({ lat, lon, s }) => ({ lat, lon, text: String(s.free_bikes ?? '?'), size: s.free_bikes ? 1 : 0.7, title: s.name, sub: `${s.free_bikes} free, ${s.net}`, card: { title: s.name, sub: s.net, rows: [['Bikes free', s.free_bikes], ['Empty places', s.empty_slots], ['Updated', H.ago(s.timestamp)]], credit: 'CityBikes' } })); pins.set(near); on.count(near.length, 'stand'); if (!l.length) on.say('No bike scheme within 30 km', 'none'); };
      on.near(6, load, { top: 30000 }); on.every(60, async () => { if (nets && cam.agl < 30000 && !cam.flight) await load(cam.lat, cam.lon); });
    },
  });

  /* ================================================================== */
  OW.layer({
    id: 'wikiedits', group: 'moving', name: 'Wikipedia being edited', about: 'Each spark is someone improving an article about that place, seconds ago.', source: ['Wikimedia EventStreams', 'https://stream.wikimedia.org'], licence: 'CC BY-SA 4.0', go: { name: 'Orbit', lat: 40, lon: 15, agl: 10500000, heading: 0, pitch: -89 },
    start(on) {
      const pins = on.pins({ icon: 'edit', pulse: true, alt: 0, labelRange: 3e7, size: 1.05 }), wait = new Map(); let shown = [], total = 0; const es = new EventSource('https://stream.wikimedia.org/v2/stream/recentchange'); on.off(() => es.close());
      es.onmessage = e => { try { const d = JSON.parse(e.data); if (d.type !== 'edit' || d.namespace !== 0 || d.bot || !/^(en|de|fr|es|it|cs|pl|pt|nl|sv|ja|ru|uk|hi|bn|ar|tr|id|vi|zh|fi|no|da|hu|ro|he|fa|ca)\.wikipedia\.org$/.test(d.server_name)) return; const s = wait.get(d.server_name) || new Map(); s.set(d.title, d); if (s.size < 60) wait.set(d.server_name, s); } catch (x) { /* ignore */ } }; es.onerror = () => { if (on.live && !total) on.say('Listening', 'load'); };
      on.every(5, async () => { const jobs = [...wait.entries()].sort((a, b) => b[1].size - a[1].size).slice(0, 7); for (const [h] of jobs) wait.delete(h); await Promise.all(jobs.map(async ([h, m]) => { const t = [...m.keys()].slice(0, 48), j = await on.json(`https://${h}/w/api.php?action=query&format=json&origin=*&prop=coordinates&colimit=max&titles=${encodeURIComponent(t.join('|'))}`, { tries: 1 }).catch(() => null); for (const p of Object.values((j && j.query && j.query.pages) || {})) { const c = p.coordinates && p.coordinates[0]; if (!c || (c.globe && c.globe !== 'earth')) continue; const d = m.get(p.title) || {}; total++; shown.unshift({ lat: c.lat, lon: c.lon, title: p.title, sub: h.split('.')[0] + ' Wikipedia, just now', pulse: 260000, at: Date.now(), star: 0.2, card: { title: p.title, sub: h, text: H.plain(d.parsedcomment || d.comment || ''), rows: [['Size change', d.length ? `${d.length.new - (d.length.old || 0) > 0 ? '+' : ''}${d.length.new - (d.length.old || 0)} bytes` : '']], link: `https://${h}/wiki/${encodeURIComponent(p.title)}`, linkText: 'Read the article', credit: 'Wikipedia, CC BY-SA 4.0' } }); } })); shown = shown.filter(s => Date.now() - s.at < 90000).slice(0, 70); for (const s of shown) s.pulse = OW.sky.clamp(cam.agl * 0.03, 60, 300000) * (1 - (Date.now() - s.at) / 95000); pins.set(shown); on.say(total ? `${total} place${total === 1 ? '' : 's'} edited since you switched this on` : 'Listening for edits', total ? '' : 'load'); });
    },
  });

  /* ================================================================== */
  OW.layer({
    id: 'wspr', group: 'moving', name: 'Radio whispers', about: 'Hobby transmitters weaker than a light bulb, heard across oceans in the last few minutes. Colour shows the wave band.', source: ['WSPR.live', 'https://wspr.live'], licence: 'free for own use', personal: true, go: { name: 'Orbit', lat: 45, lon: 0, agl: 10000000, heading: 0, pitch: -89 },
    start(on) {
      let mesh = null, arcs = []; const BAND = { 1: '#8a5cff', 3: '#5c7cff', 5: '#4aa3ff', 7: '#39d0d8', 10: '#3fe08a', 14: '#c8e64a', 18: '#ffd23a', 21: '#ff9a3a', 24: '#ff6a3a', 28: '#ff4a5a', 50: '#ff5ac8' };
      const lay = () => { const n = 14, p = new Float32Array(arcs.length * n * 6), c = new Float32Array(arcs.length * n * 6), a = [0, 0, 0]; let k = 0; for (const r of arcs) { const col = new T.Color(BAND[r.band] || '#ffffff'), lift = Math.min(900000, r.distance * 1000 * 0.13); let q = null; for (let i = 0; i <= n; i++) { const t = i / n, s = G.along(r.tx_lat, r.tx_lon, r.rx_lat, r.rx_lon, t); OW.frame.toWorld(s[0], s[1], lift * 4 * t * (1 - t) + 4000, a); const w = [a[0], a[1], a[2]]; if (q) { p.set(q, k); p.set(w, k + 3); c.set([col.r, col.g, col.b, col.r, col.g, col.b], k); k += 6; } q = w; } } if (!mesh) { mesh = new T.LineSegments(new T.BufferGeometry(), OW.gfx.lines({ each: true, opacity: 0.34, glow: true })); mesh.frustumCulled = false; mesh.renderOrder = 17; on.add(mesh); } mesh.geometry.setAttribute('position', new T.BufferAttribute(p, 3)); mesh.geometry.setAttribute('color', new T.BufferAttribute(c, 3)); };
      on.every(130, async () => { const j = await on.json('https://db1.wspr.live/?query=' + encodeURIComponent('SELECT band, tx_sign, rx_sign, tx_lat, tx_lon, rx_lat, rx_lon, distance, power FROM wspr.rx WHERE time > subtractMinutes(now(), 12) AND distance > 700 ORDER BY rand() LIMIT 1300 FORMAT JSON')); arcs = j.data; lay(); on.count(arcs.length, 'contact'); }); let f = OW.frame; on.frame(() => { if (OW.frame !== f) { f = OW.frame; if (arcs.length) lay(); } });
    },
  });

  /* ================================================================== */
  OW.layer({
    id: 'launches', group: 'moving', name: 'Rocket launches coming up', about: 'The next 30 launches, each at its pad, with a countdown.', source: ['Launch Library 2', 'https://thespacedevs.com/llapi'], licence: 'free, 15 questions an hour',
    start(on) {
      const pins = on.pins({ icon: 'rocket', pulse: true, alt: 60, labelRange: 3e7 }); on.every(3600, async () => { const j = await on.json('https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=30&mode=normal&hide_recent_previous=true', { keep: 3600, tries: 1 }), by = new Map(); for (const l of j.results) { const k = l.pad.latitude.toFixed(2) + l.pad.longitude.toFixed(2); if (!by.has(k)) by.set(k, []); by.get(k).push(l); }
        const what = l => { const [rocket, load] = l.name.split('|').map(s => s.trim()); return !load || /^unknown/i.test(load) ? rocket : load; }, until = t => { const s = (new Date(t) - Date.now()) / 1000; return s < 0 ? 'now or just gone' : s < 7200 ? `in ${Math.round(s / 60)} minutes` : s < 172800 ? `in ${Math.round(s / 3600)} hours` : `in ${Math.round(s / 86400)} days`; }; pins.set([...by.values()].map(v => { const l = v[0]; return { lat: +l.pad.latitude, lon: +l.pad.longitude, title: what(l), sub: until(l.net), pulse: 200000, star: 0.3, card: () => ({ img: l.image && l.image.thumbnail_url, title: l.name, sub: until(l.net), text: H.short((l.mission && l.mission.description) || '', 330), rows: [['Pad', l.pad.name], ['Where', l.pad.location && l.pad.location.name], ['Planned for', new Date(l.net).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })], ['Status', l.status && l.status.name], ['Also from here', v.length > 1 ? v.length - 1 + ' more soon' : '']], credit: 'Launch Library 2, The Space Devs' }) }; })); on.count(j.results.length, 'launch', 'launches'); const n = j.results.find(l => new Date(l.net) > Date.now()); if (n) on.say(`Next: ${what(n)}, ${until(n.net)}`); });
    }, go: { name: 'Orbit', lat: 28, lon: 40, agl: 11000000, heading: 0, pitch: -89 },
  });
})();
