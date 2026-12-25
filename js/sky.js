/* Open World: time, sun, moon, sky, clouds, rain and snow, driven by live weather. */
(function () {
  'use strict';
  const OW = window.OW, T = THREE, G = OW.geo, U = OW.U, R = G.R, half = T.DataUtils.toHalfFloat;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const ramp = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i], t = (x - a[0]) / (b[0] - a[0]); return Array.isArray(a[1]) ? a[1].map((v, k) => v + (b[1][k] - v) * t) : a[1] + (b[1] - a[1]) * t; } return pts[pts.length - 1][1]; };

  /* ---- time: live by default, or any hour you pick ---- */
  const time = (OW.time = { shift: 0, live: true, offset: 3600, ms: () => Date.now() + time.shift, local: () => new Date(time.ms() + time.offset * 1000) });
  time.set = hour => { const l = time.local(), now = l.getUTCHours() + l.getUTCMinutes() / 60 + l.getUTCSeconds() / 3600; time.shift += (hour - now) * 3600000; time.live = false; };
  time.goLive = () => { time.shift = 0; time.live = true; };

  /* ---- light through air ---- */
  const TOP = 80000, BR = [5.8e-6, 13.5e-6, 33.1e-6], BO = [0.65e-6, 1.88e-6, 0.085e-6], NH = 24, NM = 72, MU0 = -0.3;
  const table = new Float32Array(NH * NM * 3);
  for (let i = 0; i < NH; i++) for (let j = 0; j < NM; j++) {
    const h = (i / (NH - 1)) ** 2 * TOP, mu = MU0 + (j / (NM - 1)) * (1 - MU0), r0 = R + h, b = r0 * mu, disc = b * b - r0 * r0 + (R + TOP) ** 2, L = -b + Math.sqrt(disc);
    let r = 0, m = 0, o = 0; const n = 40;
    for (let k = 0; k < n; k++) { const t = ((k + 0.5) / n) * L, q = Math.sqrt(r0 * r0 + t * t + 2 * t * b) - R; if (q < -200) { r = 1e9; break; } const w = L / n; r += Math.exp(-q / 8000) * w; m += Math.exp(-q / 1200) * w; o += Math.max(0, 1 - Math.abs(q - 25000) / 15000) * w; }
    table.set([r, m, o], (i * NM + j) * 3);
  }
  const col = [0, 0, 0];
  const through = (h, mu, bm) => { // sunlight reaching height h
    const fi = Math.sqrt(clamp(h / TOP, 0, 1)) * (NH - 1), fj = clamp((mu - MU0) / (1 - MU0), 0, 1) * (NM - 1), i = Math.min(NH - 2, fi | 0), j = Math.min(NM - 2, fj | 0), u = fi - i, v = fj - j, a = (i * NM + j) * 3, b = a + NM * 3;
    const g = k => (table[a + k] * (1 - v) + table[a + 3 + k] * v) * (1 - u) + (table[b + k] * (1 - v) + table[b + 3 + k] * v) * u, r = g(0), m = g(1), o = g(2);
    for (let c = 0; c < 3; c++) col[c] = Math.exp(-(r * BR[c] + m * bm * 1.1 + o * BO[c])); return col;
  };
  const AMB = [[-90, [0.0011, 0.0016, 0.0032]], [-18, [0.0012, 0.0017, 0.0035]], [-12, [0.0024, 0.0033, 0.0062]], [-8, [0.0082, 0.0112, 0.0195]], [-5, [0.0245, 0.031, 0.0485]], [-2, [0.066, 0.075, 0.104]], [1, [0.128, 0.138, 0.18]], [5, [0.215, 0.25, 0.345]], [12, [0.34, 0.41, 0.56]], [30, [0.46, 0.58, 0.8]], [90, [0.52, 0.66, 0.92]]];

  const skylight = (el, cloud) => { const a = ramp(AMB, el), g = (a[0] * 0.3 + a[1] * 0.55 + a[2] * 0.15) * (1 - 0.12 * cloud); return a.map((v, k) => v + (g * [0.96, 1, 1.05][k] - v) * cloud * 0.85); };
  function paintAmbient(cloud) {
    const d = OW.gfx.amb.image.data;
    for (let i = 0; i < 128; i++) { skylight(Math.asin(clamp((i + 0.5) / 64 - 1, -1, 1)) * G.R2D, cloud).forEach((v, k) => (d[i * 4 + k] = half(v))); d[i * 4 + 3] = half(1); }
    OW.gfx.amb.needsUpdate = true;
  }
  /* one table of the whole sky for this sun height, altitude and weather */
  function paintSky(sinSun, alt, dip, cloud, hazy, moonUp, urban) {
    const W = OW.gfx.SKYW, H = OW.gfx.SKYH, d = OW.gfx.sky.image.data, cs = Math.sqrt(1 - sinSun * sinSun), bm = 4e-6 * (1 + hazy * 5), E = 9.7, g = 0.77, o = R + clamp(alt, 1, TOP * 6), sunEl = Math.asin(sinSun) * G.R2D;
    const amb = ramp(AMB, sunEl), lum = amb[0] * 0.3 + amb[1] * 0.55 + amb[2] * 0.15, over = smooth(0.35, 1, cloud) * 0.92 * (1 - smooth(1500, 5000, alt)), night = smooth(-4, -13, sunEl);
    for (let j = 0; j < H; j++) {
      const q = ((j + 0.5) / H) * 2 - 1, el = dip + Math.sign(q) * q * q * 1.5708, dy = Math.sin(clamp(el, -1.5707, 1.5707)), dh = Math.cos(el);
      const b = o * dy, top = b * b - o * o + (R + TOP) ** 2, gr = b * b - o * o + R * R; let t0 = 0, t1 = 0;
      if (top > 0) { t0 = Math.max(0, -b - Math.sqrt(top)); t1 = -b + Math.sqrt(top); if (gr > 0 && -b - Math.sqrt(gr) > 0) t1 = Math.min(t1, -b - Math.sqrt(gr)); }
      for (let i = 0; i < W; i++) {
        const az = (i / (W - 1)) * Math.PI, dx = dh * Math.cos(az), nu = dx * cs + dy * sinSun, pr = 0.0597 * (1 + nu * nu), pm = (0.1194 * (1 - g * g) * (1 + nu * nu)) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * nu, 1.5));
        let r = 0, gg = 0, bb = 0, od = 0, om = 0; const n = 14;
        if (t1 > t0) for (let k = 0; k < n; k++) {
          const a = k / n, c = (k + 1) / n, s0 = t0 + (t1 - t0) * a * a, s1 = t0 + (t1 - t0) * c * c, ds = s1 - s0, t = (s0 + s1) / 2;
          const px = dx * t, py = o + dy * t, pz = dh * Math.sin(az) * t, rr = Math.hypot(px, py, pz), h = Math.max(0, rr - R), ms = (px * cs + py * sinSun) / rr, dr = Math.exp(-h / 8000) * ds, dm = Math.exp(-h / 1200) * ds;
          const f = through(h, ms, bm), glow = (0.055 + 0.075 * Math.max(ms, 0)) * smooth(-0.16, 0.06, ms), o1 = od + dr / 2, o2 = om + dm / 2;
          for (let q2 = 0; q2 < 3; q2++) { const tr = Math.exp(-(o1 * BR[q2] + o2 * bm * 1.1)), v = E * tr * (dr * BR[q2] * (f[q2] * pr + glow * (0.45 + 0.55 * f[q2])) + dm * bm * (f[q2] * pm + glow * 0.8)); if (q2 === 0) r += v; else if (q2 === 1) gg += v; else bb += v; }
          od += dr; om += dm;
        }
        const up = Math.max(0, Math.sin(el - dip)), lo = 1 - up, m = moonUp, nr = (0.00022 + 0.0005 * m) * (0.6 + lo * lo * 0.9) + 0.0011 * urban * lo ** 7, ng = (0.00036 + 0.0008 * m) * (0.6 + lo * lo * 0.8) + 0.0008 * urban * lo ** 7, nb = (0.00085 + 0.0016 * m) * (0.7 + lo * lo * 0.55) + 0.00065 * urban * lo ** 7;
        r += nr * night; gg += ng * night; bb += nb * night;
        const gy = lum * (0.62 + 0.5 * up) * (1 + 0.25 * night * urban); r += (gy * (0.97 + 0.25 * night * urban) - r) * over; gg += (gy - gg) * over; bb += (gy * 1.05 - bb) * over;
        const x = (j * W + i) * 4; d[x] = half(r); d[x + 1] = half(gg); d[x + 2] = half(bb); d[x + 3] = half(1);
      }
    }
    OW.gfx.sky.needsUpdate = true;
    // the row just above the horizon, spread by the cosine of the angle to the sun
    const from = T.DataUtils.fromHalfFloat, h = OW.gfx.hor.image.data, fj = (0.5 + 0.5 * Math.sqrt(0.02 / 1.5708)) * H - 0.5, j0 = Math.floor(fj), fy = fj - j0; for (let i = 0; i < 64; i++) { const fi = (Math.acos(clamp((i + 0.5) / 32 - 1, -1, 1)) / Math.PI) * (W - 1), i0 = Math.min(W - 2, fi | 0), fx = fi - i0; for (let k = 0; k < 3; k++) { const g2 = (a, b) => from(d[(b * W + a) * 4 + k]); h[i * 4 + k] = half((g2(i0, j0) * (1 - fx) + g2(i0 + 1, j0) * fx) * (1 - fy) + (g2(i0, j0 + 1) * (1 - fx) + g2(i0 + 1, j0 + 1) * fx) * fy); } h[i * 4 + 3] = half(1); } OW.gfx.hor.needsUpdate = true;
  }

  /* ---- the dome ---- */
  const dome = (() => {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const m = OW.gfx.material({
      uniforms: { uInv: { value: new T.Matrix4() }, uRot: { value: new T.Matrix4() }, uOff: { value: new T.Vector2() }, uUrban: { value: 0 }, uCover: { value: 0 } },
      depthWrite: false, depthFunc: T.LessEqualDepth,
      vs: 'uniform mat4 uInv, uRot; varying vec3 vD; void main(){ vec4 a = uInv * vec4(position.xy, 1., 1.); vD = mat3(uRot) * (a.xyz / a.w); gl_Position = vec4(position.xy, 1., 1.); }',
      fs: /* glsl */ `
varying vec3 vD; uniform vec2 uOff; uniform float uUrban, uCover;
/* the thin blue line, seen from space */
vec3 limb(vec3 d) {
  vec3 o = uCam - uEarth; float t = -dot(o, d); if (t < 0.) return vec3(0.);
  vec3 p = o + d * t; float b = length(p) - RE; if (b < 0.) b = 0.;
  float mu = dot(normalize(p), uSun), lit = smoothstep(-.18, .22, mu);
  vec3 c = mix(vec3(.10, .28, .95), vec3(.62, .82, 1.), exp(-b / 9000.)); c = mix(c, vec3(1., .45, .16), smoothstep(.16, -.08, mu) * exp(-b / 12000.));
  return c * exp(-b / 21000.) * lit * 1.35 / max(1., uExp * .75);
}
void main() {
  vec3 d = normalize(vD); float space = smoothstep(30000., 110000., uAlt), sd = dot(d, uSun), el = asin(clamp(d.y, -1., 1.)) - uDip;
  vec3 c = skyAt(d); if (space > 0.) c = mix(c, limb(d), space);
  float air = 1. - space; vec3 st = mix(sunTint(uSun.y), vec3(1.), space);
  float clear = 1. - uCover * .96;
  c += st * (smoothstep(.999955, .999985, sd) * 60. + mix(pow(max(sd, 0.), 1400.) * 5., (pow(max(sd, 0.), 9000.) * 3. + pow(max(sd, 0.), 800.) * .10) / uExp, space) + pow(max(sd, 0.), 90.) * .32 * air) * clear;
  float md = dot(d, uMoon);
  if (md > .9996) { // moon, lit from wherever the sun really is
    vec3 q = d - uMoon * md, x = normalize(cross(uMoon, vec3(0., 1., 0.))), y = cross(x, uMoon); vec2 p = vec2(dot(q, x), dot(q, y)) / .0128; float r2 = dot(p, p);
    if (r2 < 1.) { vec3 n = normalize(x * p.x + y * p.y - uMoon * sqrt(1. - r2)); float l = smoothstep(-.03, .12, dot(n, uSun)); float sea = texture(uNoise, p * .11 + .37).r * .7 + texture(uNoise, p * .34 + .1).g * .3; vec3 s = mix(vec3(.62, .61, .58), vec3(1., .98, .93), smoothstep(.40, .56, sea));
      float a = smoothstep(1., .93, r2) * clear * mix(1., .55, smoothstep(-.05, .15, uSun.y) * air); c = mix(c, lamp(s * (l * 1.5 + .012)), a * mix(l, 1., .15)); }
  }
  c += lamp(vec3(.62, .72, .95) * pow(max(md, 0.), 700.) * .32 + vec3(.5, .6, .85) * pow(max(md, 0.), 40.) * .035) * smoothstep(0., .004, uMoonI.z) * clear * air;
  float below = 1. - smoothstep(1300., 2300., uAlt);
  if (below > 0. && el > .004 && uCover > .02) {
    float k = (2100. - uAlt) / (max(d.y, 0.) + .055); vec2 p = (uOff + d.xz * k) / 9000.;
    float n = texture(uNoise, p).r * .62 + texture(uNoise, p * 2.7 + .3).g * .26 + texture(uNoise, p * 9.1).b * .12;
    vec2 s = normalize(uSun.xz + 1e-4) * .035; float n2 = texture(uNoise, p + s).r * .62 + texture(uNoise, p * 2.7 + .3 + s).g * .26 + .06;
    float th = mix(.70, .26, uCover), a = smoothstep(th, th + mix(.16, .30, uCover), n) * smoothstep(.004, .10, el) * below;
    float mu = uSun.y; vec3 amb = ambientAt(mu); float thick = smoothstep(th + .05, th + .5, n);
    vec3 lit = amb * (1.15 - .45 * thick * uCover) + sunTint(max(mu, .015)) * smoothstep(-.09, .06, mu) * (1.25 - .95 * uCover) * clamp(.62 + (n - n2) * 3.2, .12, 1.3) + sunTint(mu) * pow(max(sd, 0.), 14.) * .9 * (1. - thick) * (1. - uCover * .8);
    lit += uMoonI * (.55 + 2.2 * pow(max(md, 0.), 10.) * (1. - thick)) + lamp(vec3(.105, .066, .036) * uUrban * nightAt(vec3(0., 1., 0.)) * (1.2 - el * .6));
    c = mix(c, mix(lit, skyAt(d), .72 * smoothstep(.22, .0, el)), a * .96);
  }
  gl_FragColor = vec4(tone(c), 1.);
}` });
    const q = new T.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 5; return q;
  })();

  /* ---- the real stars, turned to this place and minute ---- */
  const stars = (() => {
    const D = OW.starData, raw = Uint8Array.from(atob(D.b64), c => c.charCodeAt(0)), a = new Int16Array(raw.buffer), n = a.length / 4, pos = new Float32Array(n * 3), look = new Float32Array(n * 4), uM = { value: new T.Matrix3() }, uV = { value: 0 }, Q = G.D2R;
    const dir = (ra, dec) => [Math.cos(dec * Q) * Math.cos(ra * Q), Math.cos(dec * Q) * Math.sin(ra * Q), Math.sin(dec * Q)];
    const tint = bv => { const t = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62)), x = clamp((t - 3000) / 9000, 0, 1); return x < 0.4 ? [1, 0.72 + x * 0.6, 0.45 + x * 1.2] : [1 - (x - 0.4) * 0.45, 0.95 - (x - 0.4) * 0.1, 1]; };
    for (let i = 0; i < n; i++) { pos.set(dir(a[i * 4] / 180, a[i * 4 + 1] / 300), i * 3); look.set([...tint(a[i * 4 + 3] / 100), a[i * 4 + 2] / 100], i * 4); }
    const place = 'uniform mat3 uM; uniform float uV; vec4 place(vec3 d){ vec4 c = projectionMatrix * vec4(mat3(viewMatrix) * (uM * d) * 1000., 1.); c.z = c.w * .99998; return c; }', g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aLook', new T.BufferAttribute(look, 4));
    const mesh = new T.Points(g, OW.gfx.material({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uM, uV }, vs: place + 'attribute vec4 aLook; varying vec3 vC; varying float vA; void main(){ gl_Position = place(position); float m = aLook.w, tw = .82 + .18 * sin(uTime * (3. + fract(position.x * 91.) * 4.) + position.y * 300.); gl_PointSize = clamp(7.6 - m * 1.05, 1.7, 9.); vA = clamp(1.28 - m * .16, .12, 1.) * uV * tw; vC = aLook.rgb; }', fs: 'varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = (exp(-d * d * 4.) + .35 * exp(-d * d * 22.)) * vA; if (a < .01) discard; gl_FragColor = vec4(vC * a, a); }' }));
    mesh.frustumCulled = false; mesh.renderOrder = 6;
    const turn = (ms, f) => { const s = G.siderealDeg(ms) * Q, c = Math.cos(s), k = Math.sin(s), col = v => f.dir([v[0] * c + v[1] * k, -v[0] * k + v[1] * c, v[2]]), x = col([1, 0, 0]), y = col([0, 1, 0]), z = col([0, 0, 1]); uM.value.set(x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]); };
    return { mesh, uM, dir, place, turn, uV, boost: 0 };
  })();

  /* ---- falling rain and snow ---- */
  const fall = (() => {
    const n = 2600, g = new T.InstancedBufferGeometry(), seed = new Float32Array(n * 3); for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setAttribute('iSeed', new T.InstancedBufferAttribute(seed, 3)); g.instanceCount = 0;
    const m = OW.gfx.material({
      uniforms: { uBox: { value: new T.Vector3() }, uVel: { value: new T.Vector3() }, uFlake: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide,
      vs: `attribute vec3 iSeed; uniform vec3 uBox, uVel; uniform float uFlake; varying vec2 vQ; varying float vA;
void main(){ vec3 s = vec3(36., 26., 36.), p = (fract(iSeed + uBox) - .5) * s; if (uFlake > .5) p.xz += vec2(sin(uTime * 1.3 + iSeed.x * 40.), cos(uTime * 1.1 + iSeed.y * 40.)) * .5;
 float d = length(p); vec3 v = normalize(uVel), r = normalize(cross(v, p + 1e-4)); vec3 q = uFlake > .5 ? p + (vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * position.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * (position.y * 2. - 1.)) * (.014 + .016 * iSeed.z) : p + r * position.x * .0045 - v * position.y * .55;
 vQ = vec2(position.x, position.y * 2. - 1.); vA = smoothstep(18., 9., d) * smoothstep(.4, 1.6, d); gl_Position = projectionMatrix * viewMatrix * vec4(uCam + q, 1.); }`,
      fs: `uniform float uFlake; varying vec2 vQ; varying float vA; void main(){ float a = uFlake > .5 ? smoothstep(1., .2, dot(vQ, vQ)) * .9 : (1. - abs(vQ.x)) * .30; vec3 l = ambientAt(uSun.y) * 1.2 + uMoonI + lamp(vec3(.12, .10, .08)); gl_FragColor = vec4(tone(l), a * vA); }` });
    const q = new T.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 30; q.visible = false; return q;
  })();

  /* ---- live weather ---- */
  const calm = { cloud: 0.25, wind: 2, from: 270, rain: 0, snow: 0, depth: 0, vis: 24000, text: '', temp: null };
  const now = { ...calm }, want = { ...calm };
  const WMO = { 0: 'clear', 1: 'mostly clear', 2: 'partly cloudy', 3: 'overcast', 45: 'fog', 48: 'freezing fog', 51: 'light drizzle', 53: 'drizzle', 55: 'heavy drizzle', 56: 'freezing drizzle', 57: 'freezing drizzle', 61: 'light rain', 63: 'rain', 65: 'heavy rain', 66: 'freezing rain', 67: 'freezing rain', 71: 'light snow', 73: 'snow', 75: 'heavy snow', 77: 'snow grains', 80: 'light showers', 81: 'showers', 82: 'heavy showers', 85: 'snow showers', 86: 'heavy snow showers', 95: 'thunderstorm', 96: 'thunderstorm with hail', 99: 'thunderstorm with hail' };
  let at = null, asked = 0, busy = false;
  async function weather(lat, lon) {
    busy = true; asked = Date.now(); at = [lat, lon];
    try {
      if (OW.commercial) throw 0; // Open-Meteo's free service is for non-commercial use
      const q = `latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}`;
      const j = await OW.net.json(`https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,precipitation,snowfall,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,visibility,snow_depth&wind_speed_unit=ms&timezone=auto`, { keep: 600 });
      const c = j.current, k = c.weather_code, snowy = (k >= 71 && k <= 77) || k === 85 || k === 86, wet = (k >= 51 && k <= 67) || (k >= 80 && k <= 82) || k >= 95;
      Object.assign(want, { cloud: c.cloud_cover / 100, wind: c.wind_speed_10m, from: c.wind_direction_10m, rain: wet ? Math.max(0.25, Math.min(1, (c.precipitation || 0.2) / 3)) : 0, snow: snowy ? Math.max(0.35, Math.min(1, (c.snowfall || 0.3) / 1.2)) : 0, depth: c.snow_depth || 0, vis: k === 45 || k === 48 ? Math.min(c.visibility || 500, 700) : Math.max(wet || snowy ? 3500 : 9000, c.visibility || 24000), /* forecasts often give a clear night a visibility of a kilometre or two; taken at their word, "clear" would be drawn as fog */ text: WMO[k] || '', temp: c.temperature_2m, source: 'Open-Meteo' });
      time.offset = j.utc_offset_seconds;
    } catch (e) {
      try { // Norway's weather service, free for commercial use too
        const j = await OW.net.json(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`, { keep: 1800 }), a = j.properties.timeseries[0].data, d = a.instant.details, s = (a.next_1_hours || a.next_6_hours || { summary: { symbol_code: '' }, details: {} }), code = s.summary.symbol_code, mm = s.details.precipitation_amount || 0;
        Object.assign(want, { cloud: d.cloud_area_fraction / 100, wind: d.wind_speed, from: d.wind_from_direction, rain: /rain|sleet/.test(code) ? clamp(mm / 3, 0.25, 1) : 0, snow: /snow/.test(code) ? clamp(mm / 2, 0.35, 1) : 0, depth: 0, vis: /fog/.test(code) ? 600 : 20000, text: code.replace(/_.*/, '').replace(/(partly|light|heavy)(\w)/, '$1 $2'), temp: d.air_temperature, source: 'MET Norway' });
        time.offset = Math.round(lon / 15) * 3600;
      } catch (e2) { want.text = ''; want.temp = null; }
    }
    busy = false; if (!at.fresh) { Object.assign(now, want); at.fresh = true; } if (OW.ui) OW.ui.place();
  }

  /* ---- every frame ---- */
  const key = [9, 9, 9, 9, 9, 9]; let ambKey = -1; const vec = new T.Vector3();
  const S = (OW.sky = { now, want, dome, fall, sunEl: 0, override: null, urban: 0, hazeBoost: 0, ramp, smooth, clamp, refresh: () => { asked = 0; } });
  S.stars = stars; S.init = scene => { scene.add(dome, stars.mesh, fall); };
  S.update = (dt, cam, three) => {
    const ms = time.ms(), f = OW.frame, sunE = G.sun(ms), moon = G.moon(ms), here = new G.Frame(cam.lat, cam.lon), k = 1 - Math.exp(-dt * 1.2);
    for (const q of ['cloud', 'wind', 'rain', 'snow', 'depth', 'vis']) now[q] += (want[q] - now[q]) * k; now.from = want.from; now.text = want.text; now.temp = want.temp;
    if (!busy && cam.h < 400000 && (Date.now() - asked > 900000 || !at || (G.distance(at[0], at[1], cam.lat, cam.lon) > 25000 && OW.cam.speed < 4000 && Date.now() - asked > 3000))) weather(cam.lat, cam.lon);
    U.uSun.value.set(...f.dir(sunE)); U.uMoon.value.set(...f.dir(moon.dir));
    const sinSun = G.dot(sunE, here.u), sinMoon = G.dot(moon.dir, here.u), el = Math.asin(sinSun) * G.R2D, alt = Math.max(1, cam.h); S.sunEl = el; S.moonLit = moon.lit; S.moonEl = Math.asin(sinMoon) * G.R2D;
    const low = 1 - smooth(1500, 9000, alt), cloud = now.cloud * low, moonUp = smooth(-0.02, 0.35, sinMoon) * moon.lit ** 2 * (1 - 0.75 * cloud);
    U.uDirect.value = 1 - 0.93 * smooth(0.45, 1, cloud) - 0.12 * cloud; if (U.uDirect.value < 0.04) U.uDirect.value = 0.04;
    U.uCloud.value = cloud; U.uMoonI.value.set(0.0046, 0.0058, 0.0084).multiplyScalar(moon.lit ** 2 * (1 - 0.8 * smooth(0.4, 1, cloud)));
    U.uAlt.value = alt; U.uDip.value = -Math.acos(R / (R + alt)); U.uTime.value = (performance.now() / 1000) % 3600; U.uSnow.value = smooth(0.004, 0.07, now.depth) * low; U.uWet.value = clamp(now.rain * 1.4, 0, 1);
    const thin = smooth(4000, 40000, alt), vis = Math.max(now.vis, cam.agl * 24); S.vis = vis; U.uHaze.value = ((3 / vis) * (0.3 + 0.7 * smooth(20000, 9000, vis)) + S.hazeBoost) * (1 - thin) + 1.5e-5 * thin; // fog and rain lie low: rise, and the ground comes clear again
    const a = (now.from + 180) * G.D2R; U.uWind.value.set(Math.sin(a), -Math.cos(a)).multiplyScalar(now.wind);
    { // one set of values for everything close by: air per metre, skylight, sunlight, night
      const lo = Math.max(0, cam.ground + 12), thick = H => { const q = lo - alt; return Math.abs(q) < 1 ? Math.exp(-alt / H) : (H * (Math.exp(-alt / H) - Math.exp(-lo / H))) / q; }, w = U.uHaze.value * thick(1100), y = thick(8000), m = 1 / (Math.max(sinSun, 0) + 0.025 * Math.exp(-11 * Math.max(sinSun, 0))), s = 3.1 * U.uDirect.value * smooth(-0.02, 0.035, sinSun);
      U.uAirK.value.set(w + 5.8e-6 * y, w + 13.5e-6 * y, w + 33.1e-6 * y); U.uAmbN.value.set(...skylight(el, cloud)); U.uSolN.value.set(Math.exp(-0.055 * m * 0.8) * s, Math.exp(-0.115 * m * 0.8) * s, Math.exp(-0.27 * m * 0.8) * s); U.uNitN.value = smooth(-0.02, 0.1, -sinSun); const az = U.uSun.value, l = Math.hypot(az.x, az.z) || 1; U.uSunAz.value.set(az.x / l, az.z / l);
    }
    // eyes adapt to the dark, and back to daylight in space
    const ex = Math.exp(ramp([[-90, 4.25], [-14, 4.2], [-10, 3.65], [-6, 2.35], [-3, 1.3], [0, 0.62], [6, 0.12], [18, -0.12], [35, -0.3], [60, -0.48], [90, -0.52]], el)) * (1 + 0.35 * cloud * smooth(-4, 8, el)) * (1 - 0.18 * moonUp * smooth(-6, -12, el)), out = smooth(60000, 400000, alt);
    U.uExp.value = Math.exp(Math.log(ex) * (1 - out) + ramp([[-90, 1.35], [-16, 1.35], [-4, 0.75], [10, -0.32], [90, -0.36]], el) * out);
    stars.turn(ms, f); stars.uV.value = Math.max(smooth(-6, -13, el) * Math.max((1 - cloud) ** 2 * (1 - 0.35 * S.urban), stars.boost), out * (0.45 + 0.4 * smooth(2, -8, el))); stars.mesh.visible = stars.uV.value > 0.02;
    const hour = time.local(), h = hour.getUTCHours() + hour.getUTCMinutes() / 60; U.uLit.value = ramp([[0, 0.17], [2, 0.07], [4.5, 0.05], [6, 0.24], [7.5, 0.4], [9, 0.25], [15.5, 0.3], [17.5, 0.5], [20, 0.58], [22, 0.44], [24, 0.17]], h);
    OW.gfx.winter.value = OW.world.photo ? 0 : S.winter(cam.lat, ms); // over an aerial photo, which is taken in summer, the trees keep their leaves
    const c2 = Math.round(cloud * 40) / 40, urban = Math.round(S.urban * 10) / 10; if (ambKey !== c2) { paintAmbient(c2); ambKey = c2; }
    const want2 = [sinSun, Math.log(alt + 30), c2, Math.min(1, 3 / vis / 0.0006 + S.hazeBoost * 900), moonUp, urban]; if (want2.some((v, i) => Math.abs(v - key[i]) > [0.0025, 0.06, 0.02, 0.05, 0.05, 0.05][i])) { paintSky(sinSun, alt, U.uDip.value, c2, want2[3], moonUp, urban); want2.forEach((v, i) => (key[i] = v)); }
    const u = dome.material.uniforms; u.uInv.value.copy(three.projectionMatrixInverse); u.uRot.value.copy(three.matrixWorld); u.uUrban.value = S.urban * (1 - 0.4 * smooth(200, 1500, alt)); u.uCover.value = cloud;
    const mE = cam.lon * G.D2R * R * Math.cos(cam.lat * G.D2R), mS = -cam.lat * G.D2R * R, P = 9000 * 100, drift = performance.now() / 1000; u.uOff.value.set((mE % P) - U.uWind.value.x * drift * 2, (mS % P) - U.uWind.value.y * drift * 2);
    // rain or snow around you
    const amount = Math.max(now.rain, now.snow), fl = now.snow > now.rain; fall.visible = amount > 0.04 && cam.agl < 1600;
    if (fall.visible) { const w = fall.material.uniforms, v = w.uVel.value.set(U.uWind.value.x * (fl ? 0.8 : 0.6), fl ? -1.3 : -9.5, U.uWind.value.y * (fl ? 0.8 : 0.6)), t = performance.now() / 1000; w.uFlake.value = fl ? 1 : 0; fall.geometry.instanceCount = Math.round(2600 * amount); const fr = (x, s) => ((x / s) % 1 + 1) % 1; w.uBox.value.set(fr(v.x * t - (mE % 3600), 36), fr(v.y * t - cam.h, 26), fr(v.z * t - (mS % 3600), 36)); }
    void vec;
  };
  S.winter = (lat, ms) => { const d = new Date(ms), m = d.getUTCMonth() + d.getUTCDate() / 31, x = lat >= 0 ? m : (m + 6) % 12, w = ramp([[0, 1], [3, 1], [4.4, 0], [9, 0], [11, 1], [12, 1]], x); return w * smooth(24, 42, Math.abs(lat)); };
})();
