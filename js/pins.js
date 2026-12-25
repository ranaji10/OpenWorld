/* Open World: markers (rings on thin stems), pulses on the ground, photo boards, and picking.
   All markers of a layer are one draw call, so thousands of them stay cheap. */
(function () {
  'use strict';
  const OW = window.OW, T = THREE, G = OW.geo, U = OW.U;
  const CELL = 64, COLS = 32, ROWS = 16;

  /* ---- one shared sheet of marker pictures ---- */
  const cv = document.createElement('canvas'); cv.width = CELL * COLS; cv.height = CELL * ROWS; const cx = cv.getContext('2d');
  const sheet = new T.CanvasTexture(cv); sheet.colorSpace = T.NoColorSpace; sheet.flipY = false; sheet.generateMipmaps = true; sheet.minFilter = T.LinearMipmapLinearFilter; sheet.anisotropy = 4;
  const cells = new Map(); let used = 0, dirty = false;
  function cell(icon, text, color, dark) {
    const k = (icon || '') + '|' + (text || '') + '|' + color + (dark ? 'd' : ''); let c = cells.get(k); if (c) return c;
    const i = used < COLS * ROWS ? used++ : COLS * ROWS - 1, x = (i % COLS) * CELL, y = Math.floor(i / COLS) * CELL; c = [i % COLS, Math.floor(i / COLS)]; cells.set(k, c);
    // a ring in the colour of its layer round a dark disc, with a white sign or a few letters in it; the dark kind is filled instead
    cx.save(); cx.translate(x, y); cx.clearRect(0, 0, CELL, CELL); cx.beginPath(); cx.arc(32, 32, 26.5, 0, 6.2832); cx.fillStyle = dark ? color : 'rgba(27, 25, 23, .92)'; cx.fill(); cx.lineWidth = 3.4; cx.strokeStyle = dark ? '#1b1917' : color; cx.stroke();
    cx.fillStyle = dark ? '#1b1917' : '#f4efe6';
    if (text) { let s = 28; do { cx.font = `700 ${s}px "Sofia Sans", "Segoe UI", sans-serif`; s -= 1; } while (cx.measureText(text).width > 41 && s > 10); cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(text, 32, 33.5); }
    else { let d = OW.icons[icon] || OW.icons.dot, ev = 'nonzero'; if (d[0] === '!') { ev = 'evenodd'; d = d.slice(1); } cx.translate(32 - 14.25, 32 - 14.25); cx.scale(1.9, 1.9); cx.fill(new Path2D(d), ev); }
    cx.restore(); dirty = true; return c;
  }

  const quad = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); return g; })();
  const uCamA = { value: 0 }, uScale = { value: 1 };
  const HEAD = /* glsl */ `
attribute vec3 iPos, iBase; attribute vec4 iTex; uniform vec2 uView; uniform float uCamA, uScale; varying vec2 vQ; varying vec2 vCell; varying float vFade;
float hidden(vec3 p) { // behind the curve of the Earth?
  vec3 a = p - uEarth, b = uCam - uEarth; float la = length(a), h = max(la - RE, 0.) + 3.; if (distance(p, uCam) < 4000.) return 0.;
  return smoothstep(0., .004, acos(clamp(dot(a, b) / (la * length(b)), -1., 1.)) - uCamA - acos(RE / (RE + h)));
}
float px(float d) { return iTex.z * uScale * mix(36., 19., smoothstep(120., 5000., d)) * (1. - .22 * smoothstep(2e5, 6e6, d)); }`;
  const plate = ghost => OW.gfx.material({
    blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, // see FXAA in main.js
    transparent: true, depthWrite: false, depthFunc: ghost ? T.GreaterDepth : T.LessEqualDepth, uniforms: { uView: U.uView, uCamA, uScale, uTex: { value: sheet } },
    vs: HEAD + `void main(){ float d = distance(iPos, uCam), s = px(d); vec4 c = projectionMatrix * viewMatrix * vec4(iPos, 1.); vQ = vec2(position.x + .5, 1. - position.y); vCell = iTex.xy; vFade = (1. - hidden(iPos)) * step(.01, iTex.z); c.xy += position.xy * s * 2. / uView * c.w; c.z = min(c.z, c.w * .99999); gl_Position = vFade < .01 ? vec4(2., 2., 2., 1.) : c; }`,
    fs: `uniform sampler2D uTex; varying vec2 vQ, vCell; varying float vFade; void main(){ vec4 t = texture(uTex, (vCell + clamp(vQ, .01, .99)) / vec2(${COLS}., ${ROWS}.)); float n = nightAt(vec3(0., 1., 0.)); gl_FragColor = vec4(t.rgb * mix(1., .88, n), t.a * vFade * ${ghost ? '.26' : '1.'}); if (gl_FragColor.a < .02) discard; }`,
  });
  const stem = OW.gfx.material({
    transparent: true, depthWrite: false, uniforms: { uView: U.uView, uCamA, uScale },
    vs: HEAD + `void main(){ vec4 a = projectionMatrix * viewMatrix * vec4(iBase, 1.), b = projectionMatrix * viewMatrix * vec4(iPos, 1.); vec4 c = position.y > .5 ? b : a; c.x += position.x * 1.7 * 2. / uView.x * c.w; vFade = (1. - hidden(iPos)) * step(.01, iTex.z); gl_Position = vFade < .01 || a.w < .1 || b.w < .1 ? vec4(2., 2., 2., 1.) : c; }`,
    fs: `varying float vFade; void main(){ gl_FragColor = vec4(vec3(mix(.04, .75, nightAt(vec3(0., 1., 0.)))), .75 * vFade); }`,
  });
  const ringGeo = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); return g; })();
  const ring = OW.gfx.material({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uCamA },
    vs: `attribute vec3 iBase, iTone; attribute vec2 iRing; uniform float uCamA; varying vec2 vQ; varying vec3 vT; varying float vS, vFade;
void main(){ vec3 up = normalize(iBase - uEarth), e = normalize(cross(abs(up.z) < .9 ? vec3(0., 0., 1.) : vec3(1., 0., 0.), up)), t = cross(up, e); float r = iRing.x; vec3 p = iBase + (e * position.x + t * position.y) * r + up * (r * r / (2. * RE) * 1.15 + 3. + distance(uCam, iBase) * .0025); vQ = position.xy; vT = iTone; vS = iRing.y; vFade = 1.; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fs: `varying vec2 vQ; varying vec3 vT; varying float vS; void main(){ float d = length(vQ); if (d > 1.) discard; float w = fract(d * 1.6 - uTime * .38 + vS), a = (1. - d) * (.16 + .75 * smoothstep(.55, 1., w) * smoothstep(1., .93, w)) + .55 * smoothstep(.10, .06, d); gl_FragColor = vec4(vT, a); }`,
  });

  /* ---- a layer's set of markers ----
     item: { lat, lon, alt (m above ground, or above sea with abs:true), icon | text, size, title, sub, card, pulse (m), tone } */
  const sets = new Set();
  class Pins {
    constructor(o = {}) { this.o = o; this.items = []; this.group = new T.Group(); OW.view.scene.add(this.group); this.group.renderOrder = 20; sets.add(this); this.stale = 0; }
    set(items) {
      this.items = items; const n = items.length, o = this.o;
      if (!this.geo || this.cap < n) {
        if (this.geo) this.drop(); this.cap = Math.max(16, Math.ceil(n * 1.3)); const g = (this.geo = new T.InstancedBufferGeometry()); g.setAttribute('position', quad.attributes.position);
        this.pos = new Float32Array(this.cap * 3); this.base = new Float32Array(this.cap * 3); this.tex = new Float32Array(this.cap * 4); const A = (a, k) => { const b = new T.InstancedBufferAttribute(a, k); b.setUsage(T.DynamicDrawUsage); return b; }; g.setAttribute('iPos', A(this.pos, 3)); g.setAttribute('iBase', A(this.base, 3)); g.setAttribute('iTex', A(this.tex, 4));
        const add = (m, r) => { const q = new T.Mesh(g, m); q.frustumCulled = false; q.renderOrder = r; this.group.add(q); }; if (!o.noStem) add(stem, 20); if (!o.noGhost) add(plate.g ||= plate(true), 21); add(plate.m ||= plate(false), 22);
        if (o.pulse) { const h = (this.rg = new T.InstancedBufferGeometry()); h.setAttribute('position', ringGeo.attributes.position); h.setAttribute('iBase', g.attributes.iBase); this.ring = new Float32Array(this.cap * 2); this.tone = new Float32Array(this.cap * 3); h.setAttribute('iRing', new T.InstancedBufferAttribute(this.ring, 2)); h.setAttribute('iTone', new T.InstancedBufferAttribute(this.tone, 3)); const q = new T.Mesh(h, ring); q.frustumCulled = false; q.renderOrder = 19; this.group.add(q); }
      }
      this.geo.instanceCount = n; if (this.rg) this.rg.instanceCount = n;
      items.forEach((it, i) => { const c = cell(it.icon || o.icon, it.text, it.color || o.color || '#000', it.dark); this.tex.set([c[0], c[1], it.hide ? 0 : it.size || o.size || 1, 0], i * 4); if (this.rg) { this.ring.set([it.pulse || 0, (i * 0.37) % 1], i * 2); const t = new T.Color(it.tone || o.color); this.tone.set([t.r, t.g, t.b].map(v => Math.pow(v, 1 / 2.2)), i * 3); } });
      this.geo.attributes.iTex.needsUpdate = true; if (this.rg) { this.rg.attributes.iRing.needsUpdate = this.rg.attributes.iTone.needsUpdate = true; }
      this.lift(); return this;
    }
    /* put every marker on the ground as drawn right now */
    lift() {
      const f = OW.frame, a = [0, 0, 0], W = OW.world, near = OW.cam;
      this.items.forEach((it, i) => { let g = 0; if (!it.abs) { if (Math.abs(it.lat - near.lat) < 0.35 && (it.g === undefined || near.agl < 60000)) { const h = W.heightAt(it.lat, it.lon); if (h !== null) it.g = h; } g = it.g || 0; } const h = it.abs ? it.alt : g + (it.alt ?? this.o.alt ?? 7); f.toWorld(it.lat, it.lon, h, a); this.pos.set(a, i * 3); f.toWorld(it.lat, it.lon, it.abs && it.foot === undefined ? h : it.foot ?? g, a); this.base.set(a, i * 3); });
      if (this.geo) this.geo.attributes.iPos.needsUpdate = this.geo.attributes.iBase.needsUpdate = true;
    }
    drop() { for (const m of [...this.group.children]) this.group.remove(m); for (const g of [this.geo, this.rg]) if (g) { g.deleteAttribute('position'); g.dispose(); } this.geo = this.rg = null; }
    off() { this.drop(); OW.view.scene.remove(this.group); sets.delete(this); }
  }

  /* ---- photos standing in the world like picture boards ---- */
  const boards = new Set();
  const boardGeo = (() => { const g = new T.BufferGeometry(), q = (x0, y0, x1, y1) => [x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y0, 0, x1, y1, 0, x0, y1, 0]; g.setAttribute('position', new T.BufferAttribute(new Float32Array([...q(-0.5, -0.5, 0.5, 0.5), ...q(-0.5, 0, 0.5, 1)]), 3)); g.setAttribute('aPart', new T.BufferAttribute(new Float32Array([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1]), 1)); return g; })();
  const boardMat = () => OW.gfx.material({
    transparent: true, side: T.DoubleSide, uniforms: { uTex: { value: null }, uDim: { value: new T.Vector3(3, 2, 5) }, uOn: { value: 0 } },
    vs: `attribute float aPart; uniform vec3 uDim; varying vec2 vQ; varying float vPart; varying vec3 vP; void main(){ vec3 p = aPart < .5 ? vec3(position.xy * uDim.xy, .02) : vec3(position.x * .09, -uDim.y * .5 - position.y * uDim.z, 0.); vQ = position.xy; vPart = aPart; vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fs: `uniform sampler2D uTex; uniform vec3 uDim; uniform float uOn; varying vec2 vQ; varying float vPart; varying vec3 vP; void main(){ float d = distance(vP, uCam), a = uOn * smoothstep(900., 650., d) * smoothstep(.6, 2., d); vec3 c = vec3(.22, .16, .11) * .6;
 if (vPart < .5) { vec2 e = (.5 - abs(vQ)) * uDim.xy; float m = min(e.x, e.y); vec2 b = 1. - .24 / uDim.xy; vec2 u = vQ / b + .5; if (!gl_FrontFacing) u.x = 1. - u.x; c = m < .12 ? vec3(1.) : texture(uTex, vec2(u.x, 1. - u.y)).rgb; c *= mix(1., .86, nightAt(vec3(0., 1., 0.))); } gl_FragColor = vec4(c, a); if (a < .02) discard; }`,
  });
  class Boards {
    constructor(o = {}) { this.o = o; this.list = new Map(); boards.add(this); this.queue = []; this.busy = 0; }
    /* photos: [{ id, lat, lon, url, ratio, azimuth?, title, sub, card }] */
    set(photos) {
      const keep = new Set(photos.map(p => p.id)); for (const [k, b] of this.list) if (!keep.has(k)) this.remove(k, b);
      for (const p of photos) if (!this.list.has(p.id)) { this.list.set(p.id, { p }); this.queue.push(p.id); } this.pump();
    }
    pump() { while (this.busy < 4 && this.queue.length) { const id = this.queue.shift(), b = this.list.get(id); if (!b) continue; this.busy++; this.load(b).catch(() => this.list.delete(id)).finally(() => { this.busy--; this.pump(); }); } }
    async load(b) {
      const p = b.p, blob = await OW.net.blob(p.url, { keep: 0, tries: 2 }), im = await createImageBitmap(blob); if (!this.list.has(p.id)) return;
      const t = new T.Texture(im); t.flipY = false; t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true;
      const w = this.o.width || 4, r = Math.min(2.2, Math.max(0.5, im.width / im.height)), m = boardMat(), W0 = r > 1 ? w : w * Math.sqrt(r), H0 = W0 / r, pole = this.o.pole ?? 3.2; m.uniforms.uTex.value = t; m.uniforms.uDim.value.set(W0, H0, pole);
      b.size = Math.max(W0, H0); b.h = pole + H0 / 2; b.mesh = new T.Mesh(boardGeo, m); b.mesh.frustumCulled = false; b.mesh.renderOrder = 8; OW.view.scene.add(b.mesh); b.in = 0;
    }
    remove(k, b) { this.list.delete(k); if (b.mesh) { OW.view.scene.remove(b.mesh); b.mesh.material.uniforms.uTex.value.dispose(); b.mesh.material.dispose(); } }
    off() { for (const [k, b] of this.list) this.remove(k, b); boards.delete(this); }
    frame(dt) {
      const a = [0, 0, 0], c = OW.view.camera.position;
      for (const b of this.list.values()) { if (!b.mesh) continue; const p = b.p, g = OW.world.heightAt(p.lat, p.lon); if (g !== null) b.g = g; OW.frame.toWorld(p.lat, p.lon, (b.g || 0) + b.h + (p.lift || 0), a); const m = b.mesh; m.position.set(a[0], a[1], a[2]); m.rotation.y = p.azimuth !== undefined ? Math.PI - p.azimuth * G.D2R : Math.atan2(c.x - a[0], c.z - a[2]); m.visible = m.position.distanceTo(c) < 900; b.in = Math.min(1, b.in + dt * 2); m.material.uniforms.uOn.value = b.in; }
    }
  }

  /* ---- what is under the pointer? ---- */
  const v = new T.Vector3();
  const FWD = new T.Vector3(), rel = new T.Vector3();
  function project(x, y, z) { OW.view.camera.getWorldDirection(FWD); const behind = rel.set(x, y, z).sub(OW.view.camera.position).dot(FWD) <= 0; v.set(x, y, z).project(OW.view.camera); return v.z < -1 || v.dot(FWD) !== v.dot(FWD) || behind ? null : [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]; }
  function hiddenBehindEarth(x, y, z) { const c = OW.view.camera.position, R = G.R, d = Math.hypot(x - c.x, y - c.y, z - c.z); if (d < 4000) return false; const la = Math.hypot(x, y + R, z), lb = Math.hypot(c.x, c.y + R, c.z), an = Math.acos(Math.min(1, Math.max(-1, (x * c.x + (y + R) * (c.y + R) + z * c.z) / (la * lb)))); return an > uCamA.value + Math.acos(R / (Math.max(R, la) + 3)) + 0.002; }
  const pxOf = (d, s) => s * uScale.value * (36 - 17 * OW.sky.smooth(120, 5000, d)) * (1 - 0.22 * OW.sky.smooth(2e5, 6e6, d));
  function under(mx, my) {
    let best = null, bd = 1e9; const c = OW.view.camera.position;
    for (const s of sets) { if (!s.geo || !s.group.visible) continue; for (let i = 0; i < s.items.length; i++) { const it = s.items[i]; if (it.hide || (!it.title && !it.card)) continue; const x = s.pos[i * 3], y = s.pos[i * 3 + 1], z = s.pos[i * 3 + 2], p = project(x, y, z); if (!p) continue; const d = Math.hypot(x - c.x, y - c.y, z - c.z), h = pxOf(d, it.size || s.o.size || 1), dx = Math.abs(mx - p[0]), dy = Math.abs(my - (p[1] - h / 2)); if (dx > h / 2 + 3 || dy > h / 2 + 3) continue; if (d < bd && !hiddenBehindEarth(x, y, z)) { bd = d; best = { set: s, item: it, at: [p[0], p[1] - h] }; } } }
    for (const s of boards) for (const b of s.list.values()) { if (!b.mesh || !b.mesh.visible) continue; const m = b.mesh.position, p = project(m.x, m.y, m.z); if (!p) continue; const d = m.distanceTo(c), k = ((innerHeight / (2 * Math.tan((OW.cam.fov * G.D2R) / 2))) * b.size) / d / 2; if (Math.abs(mx - p[0]) < k && Math.abs(my - p[1]) < k * 0.8 && d < bd) { bd = d; best = { set: s, item: b.p, at: [p[0], p[1] - k * 0.8] }; } }
    return best;
  }

  /* ---- names beside the nearest markers ---- */
  const tags = []; let host = null, tick = 0;
  function labels() {
    const c = OW.view.camera.position, all = []; for (const s of sets) { if (!s.geo || s.o.noLabel || !s.group.visible) continue; const far = s.o.labelRange || 420; for (let i = 0; i < s.items.length; i++) { const it = s.items[i]; if (!it.title || it.hide) continue; const x = s.pos[i * 3], y = s.pos[i * 3 + 1], z = s.pos[i * 3 + 2], d = Math.hypot(x - c.x, y - c.y, z - c.z); if (d > far && !it.star) continue; all.push([d / far - (it.star || 0), s, i, d]); } }
    all.sort((a, b) => a[0] - b[0]); const put = [], out = [];
    for (const [, s, i, d] of all.slice(0, 160)) { if (out.length >= 16) break; const x = s.pos[i * 3], y = s.pos[i * 3 + 1], z = s.pos[i * 3 + 2], p = project(x, y, z); if (!p || p[0] < -20 || p[0] > innerWidth + 20 || p[1] < 0 || p[1] > innerHeight || hiddenBehindEarth(x, y, z)) continue; const it = s.items[i], h = pxOf(d, it.size || s.o.size || 1), w = Math.min(190, it.title.length * 7.4 + 14), r = [p[0] - h / 2, p[1] - h, p[0] + h / 2 + w, p[1]]; if (put.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) continue; put.push(r); out.push([s, i, h]); }
    return out;
  }
  let shown = [];
  OW.pins = {
    Pins, Boards, sets, under, project, uScale, cell,
    make: o => new Pins(o), boards: o => new Boards(o),
    update(dt) {
      const cam = OW.cam; uCamA.value = Math.acos(G.R / (G.R + Math.max(0.5, cam.h))); if (dirty) { sheet.needsUpdate = true; dirty = false; }
      tick += dt; const slow = tick > 0.3; if (slow) { tick = 0; let n = 0; for (const s of sets) if (s.geo && s.items.length < 4000 && !s.moving && n++ < 40) { s.stale = (s.stale + 1) % 4; if (s.stale === 0) s.lift(); } }
      for (const b of boards) b.frame(dt);
      if (!host) host = document.getElementById('tags'); if (slow || !dt) shown = labels();
      for (let i = 0; i < Math.max(tags.length, shown.length); i++) {
        let e = tags[i]; if (!e) { e = document.createElement('span'); host.appendChild(e); tags.push(e); } const q = shown[i]; if (!q || !q[0].geo || !q[0].items[q[1]]) { if (e.style.display !== 'none') e.style.display = 'none'; continue; }
        const [s, k, h] = q, p = project(s.pos[k * 3], s.pos[k * 3 + 1], s.pos[k * 3 + 2]); if (!p) { e.style.display = 'none'; continue; } const t = s.items[k].title; if (e.textContent !== t) e.textContent = t; e.style.display = ''; e.style.transform = `translate(${(p[0] + h / 2 + 3).toFixed(1)}px,${(p[1] - h / 2 - 9).toFixed(1)}px)`;
      }
    },
    rebase() { for (const s of sets) if (s.geo) s.lift(); },
    redraw() { cells.clear(); used = 0; for (const s of sets) if (s.geo) s.set(s.items); },
  };
})();
