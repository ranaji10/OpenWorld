/* Open World: start up, the frame loop, and the last touches every picture gets on its way to the screen. */
(function () {
  'use strict';
  const OW = window.OW, T = THREE, G = OW.geo, U = OW.U, cam = OW.cam;
  const canvas = document.getElementById('world'), boot = document.getElementById('boot'), bootSay = t => { const p = document.getElementById('bootSay'); if (p) p.textContent = t; };
  let renderer; try { renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); } catch (e) { bootSay('This needs WebGL 2, and your browser has it switched off. Turn on graphics acceleration in the browser settings and reload.'); boot.classList.add('stuck'); return; }
  OW.gfx.ready(renderer); renderer.toneMapping = T.NoToneMapping; renderer.info.autoReset = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(cam.fov, 1, 0.3, 1e5); scene.matrixWorldAutoUpdate = true;
  let lost = false;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; boot.classList.remove('gone', 'ready'); boot.inert = false; { const g = document.getElementById('go'); if (g) g.hidden = true; } bootSay('The graphics card took a break. Picking up where you were'); });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; if (cam.mode === 'fly' && cam.agl < 60000) cam.hold = cam.agl; /* the ground comes back coarse first and can stand far too high: keep the height above it, or you are lifted and left there */ OW.world.restart(); OW.gfx.ready(renderer); OW.pins.redraw(); setTimeout(() => { boot.classList.add('gone'); boot.inert = true; }, 2500); });
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const view = (OW.view = { scene, camera, renderer, canvas, ratio: 1, fps: 60, shadows: true, bloom: true, scale: 1, look: { grain: 0.05, vignette: 0.3, grade: 1, bloom: 0.55 } });

  /* #lat,lon,height above ground,heading,pitch opens the world at that spot */
  const m = /^#(-?[\d.]+),(-?[\d.]+)(?:,([\d.]+))?(?:,(-?[\d.]+))?(?:,(-?[\d.]+))?/.exec(location.hash); let agl0 = cam.agl; if (m && Math.abs(+m[1]) <= 90) { cam.lat = Math.max(-84.9, Math.min(84.9, +m[1])); cam.lon = G.wrapLon(+m[2]); agl0 = +(m[3] || 200); cam.heading = +(m[4] || 0); cam.pitch = +(m[5] || -15); cam.ground = 0; cam.h = agl0; cam.agl = agl0; bootSay('Unfolding the map'); }
  view.linked = !!m; if (OW.intro) OW.intro.on = !view.linked; // opened from a shared address: go straight there, without the title
  /* No address to go by: the world opens over the visitor's own town, if anything says which that is (js/near.js). A
     visitor in or near Prague, and one about whom nothing can be told, gets the view the world has always opened with. */
  const hover = p => { if (!p || G.distance(p.lat, p.lon, cam.lat, cam.lon) < 15000) return bootSay('Unfolding the map of Dejvice'); cam.lat = p.lat; cam.lon = G.wrapLon(p.lon); agl0 = 420; cam.heading = 20; cam.pitch = -22; cam.ground = 0; cam.h = agl0; cam.agl = agl0; view.near = p; bootSay(p.name ? 'Unfolding the map of ' + p.name : 'Unfolding the map of where you are'); const n = document.getElementById('name'), w = document.getElementById('where'); if (n) n.textContent = p.name || ''; if (w) w.textContent = ''; };
  /* The aerial photo is on from the start, and with it the photographed 3D model of a city that has opened one (js/mesh.js) and the notes visitors have left in the world. An address that names its layers (&on=..., which may be empty) gets exactly those instead. */
  const START = (OW.start = ['aerial', 'mesh', 'left']), named = /[#&]on=([\w,-]*)/.exec(location.hash), wanted = (named ? named[1].split(',') : START).filter(Boolean).slice(0, 12), early = wanted.filter(id => START.includes(id)); // other layers named in the address are switched on once the ground is there

  /* The picture is drawn to one side first, at a size that follows what the graphics card can keep up with, and then
     copied to the screen. On the way it gets what film gets: soft edges (FXAA, a tenth of the cost of hardware smoothing
     on a laptop), a little glow round bright lights, darker corners and a fine grain. The canvas itself never changes
     size while you move, so the picture never blinks. Signs mark themselves (alpha 0) so their lettering stays crisp. */
  const rt = (w, h, depth) => new T.WebGLRenderTarget(w, h, { depthBuffer: depth, stencilBuffer: depth, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); // the stencil lets the inside of a house keep the land out (js/indoor.js)
  const stage = rt(4, 4, true), glowA = rt(2, 2, false), glowB = rt(2, 2, false), px = { value: new T.Vector2() }, res = { value: new T.Vector2() };
  const tri = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), VS = 'varying vec2 vQ; void main(){ vQ = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
  const pass = (fs, uniforms) => { const q = new T.Mesh(tri, new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: VS, fragmentShader: fs })); q.frustumCulled = false; const s = new T.Scene(); s.add(q); return { scene: s, u: uniforms }; };
  const flat = new T.Camera();
  /* glow: what is nearly white, shrunk to a sixteenth and blurred both ways */
  const bright = pass(/* glsl */ `uniform sampler2D uTex; uniform vec2 uPx; varying vec2 vQ;
void main() { vec3 s = vec3(0.); for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) { vec4 c = texture2D(uTex, vQ + (vec2(float(i), float(j)) * 2. - 1.) * uPx); float l = max(c.r, max(c.g, c.b)), k = clamp((l - .8) / .2, 0., 1.); s += c.rgb * k * k * step(.5, c.a); } gl_FragColor = vec4(s * .25, 1.); }`, { uTex: { value: stage.texture }, uPx: px });
  const blurFS = /* glsl */ `uniform sampler2D uTex; uniform vec2 uStep; varying vec2 vQ;
void main() { vec3 s = texture2D(uTex, vQ).rgb * .227; s += (texture2D(uTex, vQ + uStep * 1.385).rgb + texture2D(uTex, vQ - uStep * 1.385).rgb) * .316; s += (texture2D(uTex, vQ + uStep * 3.231).rgb + texture2D(uTex, vQ - uStep * 3.231).rgb) * .070; gl_FragColor = vec4(s, 1.); }`;
  const blurH = pass(blurFS, { uTex: { value: glowA.texture }, uStep: { value: new T.Vector2() } }), blurV = pass(blurFS, { uTex: { value: glowB.texture }, uStep: { value: new T.Vector2() } });
  const soft = pass(/* glsl */ `uniform sampler2D uTex, uGlowTex; uniform vec2 uPx, uRes; uniform float uGrain, uVig, uGrade, uGlow, uSeed; varying vec2 vQ;
float lum(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec4 m = texture2D(uTex, vQ); vec3 c = m.rgb;
  if (m.a >= .5) {
    float M = lum(c), a = lum(texture2D(uTex, vQ + vec2(-1., -1.) * uPx).rgb), b = lum(texture2D(uTex, vQ + vec2(1., -1.) * uPx).rgb), e = lum(texture2D(uTex, vQ + vec2(-1., 1.) * uPx).rgb), d = lum(texture2D(uTex, vQ + uPx).rgb);
    float lo = min(M, min(min(a, b), min(e, d))), hi = max(M, max(max(a, b), max(e, d)));
    if (hi - lo >= max(.035, hi * .10)) {
      vec2 g = vec2((e + d) - (a + b), (a + e) - (b + d)); g = clamp(g / (min(abs(g.x), abs(g.y)) + max((a + b + e + d) * .03125, .0078)), -8., 8.) * uPx;
      vec3 p = .5 * (texture2D(uTex, vQ - g / 6.).rgb + texture2D(uTex, vQ + g / 6.).rgb), q = p * .5 + .25 * (texture2D(uTex, vQ - g * .5).rgb + texture2D(uTex, vQ + g * .5).rgb); float l = lum(q);
      c = l < lo || l > hi ? p : q;
    }
  }
  if (uGlow > 0.) { vec3 g = texture2D(uGlowTex, vQ).rgb * uGlow; c = c + g - c * g; } // added the way light adds on film: never past white
  float l = lum(c);
  c *= mix(vec3(1.), vec3(1.035, 1., .952), smoothstep(.42, 1., l) * uGrade); c += vec3(-.006, .002, .016) * (1. - l) * (1. - l) * uGrade; // lights a little warmer, shadows a little cooler
  vec2 v = (vQ - .5) * vec2(min(uRes.x / uRes.y, 1.9), 1.) * vec2(1., 1.12); c *= 1. - uVig * smoothstep(.36, 1.08, length(v) * 1.16);
  c += (hash(floor(gl_FragCoord.xy) + uSeed) - .5) * uGrain * (1.15 - l * .7);
  gl_FragColor = vec4(c, 1.);
}`, { uTex: { value: stage.texture }, uGlowTex: { value: glowA.texture }, uPx: px, uRes: res, uGrain: { value: 0 }, uVig: { value: 0 }, uGrade: { value: 0 }, uGlow: { value: 0 }, uSeed: { value: 0 } });

  /* the canvas follows the window; the picture inside it follows the graphics card */
  let W0 = 1, H0 = 1;
  const fit = () => { const w = Math.max(1, Math.floor(W0 * view.scale)), h = Math.max(1, Math.floor(H0 * view.scale)); stage.setSize(w, h); const gw = Math.max(1, w >> 2), gh = Math.max(1, h >> 2); glowA.setSize(gw, gh); glowB.setSize(gw, gh); px.value.set(1 / w, 1 / h); blurH.u.uStep.value.set(1 / gw, 0); blurV.u.uStep.value.set(0, 1 / gh); view.ratio = (H0 / Math.max(1, innerHeight)) * view.scale; };
  const size = () => { const r = Math.min(devicePixelRatio || 1, 1.5); renderer.setPixelRatio(r); renderer.setSize(innerWidth, innerHeight, false); W0 = Math.max(1, Math.floor(innerWidth * r)); H0 = Math.max(1, Math.floor(innerHeight * r)); res.value.set(W0, H0); camera.aspect = innerWidth / innerHeight; U.uView.value.set(innerWidth, innerHeight); fit(); };
  addEventListener('resize', size); size();

  const basis = new T.Matrix4(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), eul = new T.Euler(0, 0, 0, 'YXZ'), look = new T.Vector3(), here = [0, 0, 0];
  function aim() {
    // move the origin along with you, so numbers near the eye stay small and exact
    if (G.distance(OW.frame.lat, OW.frame.lon, cam.lat, cam.lon) > 2500 + cam.agl * 0.3) { OW.frame = new G.Frame(cam.lat, cam.lon); OW.world.rebase(); OW.pins.rebase(); OW.gfx.reshadow(); }
    const f = OW.frame, l = new G.Frame(cam.lat, cam.lon), e = f.dir(l.e), u = f.dir(l.u), s = f.dir(l.s); f.toWorld(cam.lat, cam.lon, cam.h, here);
    basis.set(e[0], u[0], s[0], 0, e[1], u[1], s[1], 0, e[2], u[2], s[2], 0, 0, 0, 0, 1); q1.setFromRotationMatrix(basis); eul.set(cam.pitch * G.D2R, -cam.heading * G.D2R, 0); q2.setFromEuler(eul);
    camera.position.set(here[0], here[1], here[2]); camera.quaternion.copy(q1).multiply(q2); const h = Math.max(1, cam.h), reach = Math.sqrt(h * (2 * G.R + h));
    // the near edge of sight stays as far out as the nearest wall allows: that is what keeps far-off houses from shimmering
    camera.near = Math.min(6e4, Math.max(0.2, Math.min(cam.agl * 0.12, (cam.clear ?? 1e9) * 0.4))); camera.far = Math.max(70000, reach * 1.25 + 4e5 * Math.min(1, cam.agl / 5e4) + (cam.agl > 2e5 ? 4.6e7 : 0)); camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); U.uCam.value.copy(camera.position); camera.getWorldDirection(look);
  }

  /* where on the ground is this pixel? */
  const ray = new T.Vector3();
  view.pick = (x, y) => {
    ray.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5).unproject(camera).sub(camera.position).normalize(); const o = camera.position, f = OW.frame, geoAt = t => f.toGeo(o.x + ray.x * t, o.y + ray.y * t, o.z + ray.z * t);
    const above = t => { const g = geoAt(t); let h = OW.world.heightAt(g.lat, g.lon) ?? 0; if (t < 4000 && cam.agl < 3000) { const b = OW.world.buildingAt(g.lat, g.lon); if (b) h = Math.max(h, b.top); const m = OW.mesh && OW.mesh.live ? OW.mesh.top(g.lat, g.lon) : null; if (m !== null) h = Math.max(h, m); /* in a photographed city, what you point at is what you see */ } return g.h - h; };
    let t = 0, d = above(0), last = 0; for (let i = 0; i < 260; i++) { last = t; t += Math.max(1.2, Math.min(d * 0.6, 1e6)); d = above(t); if (d <= 0) { let a = last, b = t; for (let k = 0; k < 18; k++) { const m2 = (a + b) / 2; if (above(m2) > 0) a = m2; else b = m2; } return { ...geoAt(b), dist: b }; } if (t > 9e7 || (d > cam.h * 1.5 && ray.y > 0)) return null; } return null;
  };

  let prev = performance.now(), frames = 0, since = prev, settled = false, landed = false, began = 0, seed = 0, seedT = 0, laid = false;
  function frame(now) {
    requestAnimationFrame(frame); if (OW.paused || lost) { prev = now; return; } const dt = Math.min(0.25, (now - prev) / 1000); prev = now;
    // until a fine enough piece of ground has arrived, keep the height you came for above whatever ground is known
    const g = OW.world.heightAt(cam.lat, cam.lon);
    if (!landed && g !== null) { if (OW.controls.used()) landed = true; else { cam.h += g - cam.ground; cam.ground = g; if (OW.world.heightZ >= 11 || OW.world.settled) { landed = true; cam.h = g + agl0; if (agl0 < 3) cam.mode = 'walk'; if (OW.ui) OW.ui.mode(); } } }
    if (g !== null) { if (OW.intro && OW.intro.on) OW.intro.frame(dt); else OW.controls.update(dt); }
    aim(); OW.sky.update(dt, cam, camera); OW.world.update(dt, cam); if (OW.indoor) OW.indoor.update(dt); OW.layers.update(dt); OW.pins.update(dt); OW.gfx.tops(renderer, scene, cam, OW.world.sig); renderer.info.reset();
    OW.gfx.shadows(renderer, scene, camera.position, look, cam.agl, view.shadows);
    renderer.setRenderTarget(stage); renderer.render(scene, camera); view.calls = renderer.info.render.calls; view.triangles = renderer.info.render.triangles;
    const L = view.look, u = soft.u, glow = view.bloom && L.bloom > 0;
    if (glow) { renderer.setRenderTarget(glowA); renderer.render(bright.scene, flat); renderer.setRenderTarget(glowB); renderer.render(blurH.scene, flat); renderer.setRenderTarget(glowA); renderer.render(blurV.scene, flat); }
    if (!still.matches && now - seedT > 41) { seedT = now; seed = (seed + 17.13) % 289; } // the grain changes 24 times a second, like film; it holds still if you asked for less motion
    u.uGlow.value = glow ? L.bloom : 0; u.uGrain.value = L.grain; u.uVig.value = L.vignette; u.uGrade.value = L.grade; u.uSeed.value = seed;
    renderer.setRenderTarget(null); renderer.render(soft.scene, flat);
    frames++; if (now - since > 1000) { view.fps = Math.round((frames * 1000) / (now - since)); frames = 0; since = now; tune(now); if (OW.ui) OW.ui.second(); }
    if (!laid && OW.world.started && (OW.here.at || now - began > 4000)) { laid = true; for (const id of early) OW.layers.turnOn(id); } // the photo goes down as soon as the world knows which country it is over, so the ground is painted once and not twice
    if (!settled && OW.world.started && (OW.world.settled || now - began > 14000) && OW.world.stats.ground > 3) { settled = true; view.settled = true; if (OW.ui && OW.ui.ready) OW.ui.ready(); else boot.classList.add('gone'); for (const id of wanted) OW.layers.turnOn(id); } // the title stays up until you say you want in (js/ui.js)
  }

  /* Keep it smooth, but only by steps that help. Each step down is checked a few seconds later: if the pictures did not
     come faster, it is taken back and that knob is left alone (a screen that shows 30 pictures a second cannot be made
     faster by showing less). Nothing here ever changes the size of the canvas, so nothing blinks. */
  const KNOBS = [
    { id: 'size', down: () => view.scale > 0.61 && ((view.scale = Math.max(0.6, +(view.scale - 0.14).toFixed(2))), fit(), true), up: () => view.scale < 0.99 && ((view.scale = Math.min(1, +(view.scale + 0.14).toFixed(2))), fit(), true) },
    { id: 'glow', down: () => view.bloom && !(view.bloom = false), up: () => !view.bloom && (view.bloom = true) },
    { id: 'shadows', down: () => view.shadows && !(view.shadows = false), up: () => !view.shadows && (view.shadows = true) },
    { id: 'detail', down: () => OW.world.quality > 0.71 && ((OW.world.quality = +(OW.world.quality - 0.15).toFixed(2)), true), up: () => OW.world.quality < 0.84 && ((OW.world.quality = +(OW.world.quality + 0.15).toFixed(2)), true) },
  ];
  const hist = []; let slow = 0, fast = 0, trial = null, patience = 14;
  const median = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
  function tune(now) {
    if (view.steady || document.hidden || !settled || OW.world.busy() > 14 || (OW.intro && OW.intro.on)) { /* view.steady is for tests that must not change the picture */ slow = fast = 0; hist.length = 0; if (trial) trial.t = now; return; }
    hist.push(view.fps); if (hist.length > 4) hist.shift();
    if (trial) { // did the last step help?
      if (now - trial.t < 3500 || hist.length < 3) return; const after = median(hist);
      if (trial.dir < 0 && after < trial.before * 1.1) { trial.k.up(); trial.k.rest = now + 300000; } // no use: put it back, leave this knob alone for five minutes
      if (trial.dir > 0 && after < 30 && after < trial.before * 0.9) { trial.k.down(); patience = Math.min(120, patience * 2); } // too much: step back down, and wait longer next time
      trial = null; slow = fast = 0; hist.length = 0; return;
    }
    if (view.fps < 26) { slow++; fast = 0; } else if (view.fps > 55) { fast++; slow = 0; } else slow = fast = 0;
    if (slow > 3 && hist.length >= 3) { const k = KNOBS.find(q => !(q.rest > now) && q.down()); if (k) { trial = { k, dir: -1, before: median(hist), t: now }; hist.length = 0; } slow = 0; }
    if (fast > patience && hist.length >= 3) { const k = KNOBS.slice().reverse().find(q => q.up()); if (k) { trial = { k, dir: 1, before: median(hist), t: now }; hist.length = 0; } fast = 0; }
  }
  view.tune = { knobs: KNOBS, state: () => ({ scale: view.scale, bloom: view.bloom, shadows: view.shadows, quality: OW.world.quality, trial: trial && trial.k.id }) };

  /* while the first pieces of map are on their way, the graphics card prepares every program it will need */
  async function warm() {
    const g = OW.gfx.warm(); scene.add(g);
    try { // each program is prepared for the kind of surface it will draw to; the waiting itself does not hold up the pictures
      renderer.setRenderTarget(stage); const jobs = [renderer.compileAsync(scene, camera)]; renderer.setRenderTarget(glowA); for (const p of [bright, blurH, blurV]) jobs.push(renderer.compileAsync(p.scene, flat)); renderer.setRenderTarget(null); jobs.push(renderer.compileAsync(soft.scene, flat)); await Promise.all(jobs);
    } catch (e) { console.info('warm-up skipped', e && e.message); }
    scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  }
  const begin = () => { OW.frame = new G.Frame(cam.lat, cam.lon); view.aim = aim; OW.sky.init(scene); OW.controls.init(canvas); OW.ui.init(); aim();
    OW.world.init().then(async () => { began = performance.now(); cam.h = cam.ground + agl0; OW.here.update(); const w = warm(); requestAnimationFrame(frame); await w; }, e => { bootSay('The map server did not answer. Check your connection and reload the page.'); boot.classList.add('stuck'); console.error(e); }); };
  if (m || !OW.near) begin(); else OW.near.then(hover, () => hover(null)).then(begin); // the answer is waited for a moment at most, and usually is there before this file has loaded
  /* markers are painted on a sheet with the same lettering as the page: paint them again once it has arrived */
  Promise.all([document.fonts.load('700 30px "Sofia Sans"'), document.fonts.ready]).then(() => OW.pins.redraw()).catch(() => {});
})();
