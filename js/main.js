/* Open World: start up and the frame loop. */
(function () {
  'use strict';
  const OW = window.OW, T = THREE, G = OW.geo, U = OW.U, cam = OW.cam;
  const canvas = document.getElementById('world');
  let renderer; try { renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); } catch (e) { document.getElementById('boot').innerHTML = '<p>This needs WebGL 2, and your browser has it switched off. Turn on graphics acceleration in the browser settings and reload.</p>'; return; }
  OW.gfx.ready(renderer); renderer.toneMapping = T.NoToneMapping; renderer.info.autoReset = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(cam.fov, 1, 0.3, 1e5); scene.matrixWorldAutoUpdate = true;
  let lost = false;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; const b = document.getElementById('boot'); b.classList.remove('gone'); b.innerHTML = '<p>The graphics card took a break. Picking up where you were</p>'; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; OW.world.restart(); OW.gfx.ready(renderer); OW.pins.redraw(); setTimeout(() => document.getElementById('boot').classList.add('gone'), 2500); });
  const view = (OW.view = { scene, camera, renderer, canvas, ratio: 1, fps: 60, shadows: true });

  /* #lat,lon,height above ground,heading,pitch opens the world at that spot */
  const m = /^#(-?[\d.]+),(-?[\d.]+)(?:,([\d.]+))?(?:,(-?[\d.]+))?(?:,(-?[\d.]+))?/.exec(location.hash); let agl0 = cam.agl; if (m && Math.abs(+m[1]) <= 90) { cam.lat = Math.max(-84.9, Math.min(84.9, +m[1])); cam.lon = G.wrapLon(+m[2]); agl0 = +(m[3] || 200); cam.heading = +(m[4] || 0); cam.pitch = +(m[5] || -15); cam.ground = 0; cam.h = agl0; cam.agl = agl0; document.querySelector('#boot p').textContent = 'Unfolding the map'; }
  const wanted = ((/[#&]on=([\w,-]+)/.exec(location.hash) || [])[1] || '').split(',').filter(Boolean).slice(0, 12); // layers named in the address are switched on once the ground is there
  OW.frame = new G.Frame(cam.lat, cam.lon);

  /* The picture is drawn to one side first, then copied to the screen with its jagged edges softened (FXAA).
     That costs a tenth of hardware smoothing on a laptop. Signs mark themselves (alpha 0) so their lettering stays crisp. */
  const stage = new T.WebGLRenderTarget(4, 4, { depthBuffer: true, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }), px = { value: new T.Vector2() };
  const soft = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uTex: { value: stage.texture }, uPx: px },
    vertexShader: 'varying vec2 vQ; void main(){ vQ = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */ `uniform sampler2D uTex; uniform vec2 uPx; varying vec2 vQ;
float lum(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
void main() {
  vec4 m = texture2D(uTex, vQ); gl_FragColor = vec4(m.rgb, 1.); if (m.a < .5) return;
  float M = lum(m.rgb), a = lum(texture2D(uTex, vQ + vec2(-1., -1.) * uPx).rgb), b = lum(texture2D(uTex, vQ + vec2(1., -1.) * uPx).rgb), c = lum(texture2D(uTex, vQ + vec2(-1., 1.) * uPx).rgb), d = lum(texture2D(uTex, vQ + uPx).rgb);
  float lo = min(M, min(min(a, b), min(c, d))), hi = max(M, max(max(a, b), max(c, d))); if (hi - lo < max(.035, hi * .10)) return;
  vec2 e = vec2((c + d) - (a + b), (a + c) - (b + d)); e = clamp(e / (min(abs(e.x), abs(e.y)) + max((a + b + c + d) * .03125, .0078)), -8., 8.) * uPx;
  vec3 p = .5 * (texture2D(uTex, vQ - e / 6.).rgb + texture2D(uTex, vQ + e / 6.).rgb), q = p * .5 + .25 * (texture2D(uTex, vQ - e * .5).rgb + texture2D(uTex, vQ + e * .5).rgb); float l = lum(q);
  gl_FragColor.rgb = l < lo || l > hi ? p : q;
}` })); soft.frustumCulled = false; const flat = new T.Scene(), still = new T.Camera(); flat.add(soft);

  let adapt = 1; const size = () => { view.ratio = Math.min(devicePixelRatio || 1, 1.75) * adapt; renderer.setPixelRatio(view.ratio); renderer.setSize(innerWidth, innerHeight, false); const w = Math.max(1, Math.floor(innerWidth * view.ratio)), h = Math.max(1, Math.floor(innerHeight * view.ratio)); stage.setSize(w, h); px.value.set(1 / w, 1 / h); camera.aspect = innerWidth / innerHeight; U.uView.value.set(innerWidth, innerHeight); };
  addEventListener('resize', size); size();

  const basis = new T.Matrix4(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), eul = new T.Euler(0, 0, 0, 'YXZ'), look = new T.Vector3(), here = [0, 0, 0];
  function aim() {
    // move the origin along with you, so numbers near the eye stay small and exact
    if (G.distance(OW.frame.lat, OW.frame.lon, cam.lat, cam.lon) > 2500 + cam.agl * 0.3) { OW.frame = new G.Frame(cam.lat, cam.lon); OW.world.rebase(); OW.pins.rebase(); OW.gfx.last.p.set(1e9, 0, 0); U.uShadowOn.value = 0; }
    const f = OW.frame, l = new G.Frame(cam.lat, cam.lon), e = f.dir(l.e), u = f.dir(l.u), s = f.dir(l.s); f.toWorld(cam.lat, cam.lon, cam.h, here);
    basis.set(e[0], u[0], s[0], 0, e[1], u[1], s[1], 0, e[2], u[2], s[2], 0, 0, 0, 0, 1); q1.setFromRotationMatrix(basis); eul.set(cam.pitch * G.D2R, -cam.heading * G.D2R, 0); q2.setFromEuler(eul);
    camera.position.set(here[0], here[1], here[2]); camera.quaternion.copy(q1).multiply(q2); const h = Math.max(1, cam.h), reach = Math.sqrt(h * (2 * G.R + h));
    camera.near = Math.min(6e4, Math.max(0.22, cam.agl * 0.12)); camera.far = Math.max(70000, reach * 1.25 + 4e5 * Math.min(1, cam.agl / 5e4) + (cam.agl > 2e5 ? 4.6e7 : 0)); camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); U.uCam.value.copy(camera.position); camera.getWorldDirection(look);
  }

  /* where on the ground is this pixel? */
  const ray = new T.Vector3();
  view.pick = (x, y) => {
    ray.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5).unproject(camera).sub(camera.position).normalize(); const o = camera.position, f = OW.frame, geoAt = t => f.toGeo(o.x + ray.x * t, o.y + ray.y * t, o.z + ray.z * t);
    const above = t => { const g = geoAt(t); let h = OW.world.heightAt(g.lat, g.lon) ?? 0; if (t < 4000 && cam.agl < 3000) { const b = OW.world.buildingAt(g.lat, g.lon); if (b) h = Math.max(h, b.top); } return g.h - h; };
    let t = 0, d = above(0), last = 0; for (let i = 0; i < 260; i++) { last = t; t += Math.max(1.2, Math.min(d * 0.6, 1e6)); d = above(t); if (d <= 0) { let a = last, b = t; for (let k = 0; k < 18; k++) { const m2 = (a + b) / 2; if (above(m2) > 0) a = m2; else b = m2; } return { ...geoAt(b), dist: b }; } if (t > 9e7 || (d > cam.h * 1.5 && ray.y > 0)) return null; } return null;
  };

  let prev = performance.now(), slow = 0, fast = 0, frames = 0, since = prev, settled = false, landed = !m, ride = null;
  /* The first height under the camera often comes from a coarse stand-in tile and can be hundreds of metres out.
     So after arriving, from an address or at the end of a flight, the camera rides the ground until it has come
     into focus or the visitor moves on. The view then opens at the height that was asked for. */
  const riding = () => { ride = { g: cam.ground, lat: cam.lat, lon: cam.lon, t: 0, calm: 0 }; };
  if (!m) riding(); // the first view of all, too
  function frame(now) {
    requestAnimationFrame(frame); if (OW.paused || lost) { prev = now; return; } const dt = Math.min(0.25, (now - prev) / 1000); prev = now;
    if (!landed) { const g = OW.world.heightAt(cam.lat, cam.lon); if (g !== null) { cam.ground = g; cam.h = g + agl0; landed = true; if (agl0 < 3) cam.mode = 'walk'; else riding(); } }
    else {
      const was = cam.h, flew = cam.flight; OW.controls.update(dt);
      if (flew && !cam.flight && cam.mode === 'fly') riding();
      else if (ride) {
        if (cam.flight || cam.mode !== 'fly' || (ride.t += dt) > 60 || G.distance(ride.lat, ride.lon, cam.lat, cam.lon) > 0.5) ride = null;
        else { if (cam.ground !== ride.g) { cam.h = was + cam.ground - ride.g; ride.g = cam.ground; cam.agl = Math.max(0.5, cam.h - cam.ground); } ride.calm = settled && !OW.world.stats.waiting ? ride.calm + dt : 0; if (ride.calm > 2) ride = null; }
      }
    }
    aim(); OW.sky.update(dt, cam, camera); OW.world.update(dt, cam); OW.layers.update(dt); OW.pins.update(dt); renderer.info.reset();
    OW.gfx.shadows(renderer, scene, camera.position, look, cam.agl, view.shadows); renderer.setRenderTarget(stage); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(flat, still); view.calls = renderer.info.render.calls; view.triangles = renderer.info.render.triangles;
    frames++; if (now - since > 1000) { view.fps = Math.round((frames * 1000) / (now - since)); frames = 0; since = now; tune(); if (OW.ui) OW.ui.second(); }
    if (!settled && OW.world.started && OW.world.stats.ground > 3 && OW.world.tick > 6) { settled = true; document.getElementById('boot').classList.add('gone'); for (const id of wanted) OW.layers.turnOn(id); }
  }
  /* keep it smooth: soften first the pixels, then the detail */
  function tune() {
    if (document.hidden || !settled || OW.world.busy() > 14) { slow = fast = 0; return; } if (view.fps < 32) { slow++; fast = 0; } else if (view.fps > 57) { fast++; slow = 0; } else slow = fast = 0;
    if (slow > 3) { slow = 0; if (adapt > 0.72) { adapt = Math.max(0.7, adapt - 0.12); size(); } else if (view.shadows) view.shadows = false; else if (OW.world.quality > 0.6) OW.world.quality -= 0.15; }
    if (fast > 14 && adapt < 1.2) { fast = 0; adapt = Math.min(1.2, adapt + 0.06); size(); }
  }

  view.aim = aim; OW.sky.init(scene); OW.controls.init(canvas); OW.ui.init(); aim();
  OW.world.init().then(() => requestAnimationFrame(frame), e => { document.getElementById('boot').innerHTML = '<p>The map server did not answer. Check your connection and reload the page.</p>'; console.error(e); });
  document.fonts.load('700 30px Signika').then(() => OW.pins.redraw()).catch(() => {});
})();
