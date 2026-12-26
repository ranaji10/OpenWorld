/* Open World: shared look. One set of light, haze and shadow values feeds every material,
   so the sun, the moon and the weather treat all layers the same way. */
(function () {
  'use strict';
  const OW = window.OW, T = THREE, R = OW.geo.R;
  const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

  /* small textures filled by sky.js */
  const amb = new T.DataTexture(new Uint16Array(128 * 4), 128, 1, T.RGBAFormat, T.HalfFloatType);
  amb.minFilter = amb.magFilter = T.LinearFilter;
  const SKYW = 32, SKYH = 64;
  const sky = new T.DataTexture(new Uint16Array(SKYW * SKYH * 4), SKYW, SKYH, T.RGBAFormat, T.HalfFloatType);
  sky.minFilter = sky.magFilter = T.LinearFilter; sky.wrapS = sky.wrapT = T.ClampToEdgeWrapping;

  const hor = new T.DataTexture(new Uint16Array(64 * 4), 64, 1, T.RGBAFormat, T.HalfFloatType); hor.minFilter = hor.magFilter = T.LinearFilter; // the sky just above the horizon, by angle from the sun

  /* tiling cloud-like noise: rgba = four octave mixes */
  const noise = (() => {
    const n = 256, d = new Uint8Array(n * n * 4);
    const lattice = [], rnd = (() => { let s = 1234567; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 374761393) >>> 0) / 4294967296; })();
    for (let o = 0; o < 6; o++) { const k = 4 << o, a = new Float32Array(k * k); for (let i = 0; i < a.length; i++) a[i] = rnd(); lattice.push([k, a]); }
    const at = (o, x, y) => { const [k, a] = lattice[o], fx = (x / n) * k, fy = (y / n) * k, i = fx | 0, j = fy | 0; let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const g = (p, q) => a[(q % k) * k + (p % k)]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) {
      const f = at(0, x, y) * 0.42 + at(1, x, y) * 0.27 + at(2, x, y) * 0.16 + at(3, x, y) * 0.1 + at(4, x, y) * 0.05;
      d[i] = f * 255; d[i + 1] = (at(2, x, y) * 0.5 + at(3, x, y) * 0.3 + at(4, x, y) * 0.2) * 255; d[i + 2] = (at(4, x, y) * 0.5 + at(5, x, y) * 0.5) * 255; d[i + 3] = rnd() * 255;
    }
    const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();

  const SHADOW = 2048;
  const shadowRT = new T.WebGLRenderTarget(SHADOW, SHADOW, { depthBuffer: true, generateMipmaps: false });
  shadowRT.depthTexture = new T.DepthTexture(SHADOW, SHADOW);
  shadowRT.depthTexture.compareFunction = T.LessEqualCompare;
  shadowRT.depthTexture.minFilter = shadowRT.depthTexture.magFilter = T.LinearFilter;

  const U = (OW.U = {
    uSun: { value: v3(0, 1, 0) }, uMoon: { value: v3(0, -1, 0) }, uMoonI: { value: v3() }, uEarth: { value: v3(0, -R, 0) }, uCam: { value: v3() },
    uDirect: { value: 1 }, uCloud: { value: 0 }, uAlt: { value: 100 }, uDip: { value: 0 }, uHaze: { value: 1e-4 }, uHazeTint: { value: v3(1, 1, 1) }, uExp: { value: 1 }, uTime: { value: 0 }, uSnow: { value: 0 }, uWet: { value: 0 },
    uAmb: { value: amb }, uSky: { value: sky }, uNoise: { value: noise },
    uShadow: { value: shadowRT.depthTexture }, uShadowM: { value: new T.Matrix4() }, uShadowOn: { value: 0 }, uShSun: { value: 1 },
    uLit: { value: 0 }, uCity: { value: 0 }, uRoad: { value: 1 }, uGlow: { value: 0 }, uContour: { value: 0 }, uYear: { value: 99999 }, uAge: { value: 0 }, uGhost: { value: 0 }, uWind: { value: new T.Vector2(1, 0) }, uStand: { value: 1 },
    uView: { value: new T.Vector2(1, 1) },
    uAirK: { value: v3() }, uAmbN: { value: v3() }, uSolN: { value: v3() }, uNitN: { value: 0 }, uSunAz: { value: new T.Vector2(1, 0) }, uHor: { value: hor },
    uSat: { value: null }, uSatBox: { value: v3(0, 0, 0) }, // the land as a satellite saw it, a few kilometres round you: the roofs take their colour from it where no plane's photo is open (layers/ground.js)
    uSolid: { value: null }, uSolidBox: { value: v3(1e9, 1e9, 1) }, uPart: { value: new T.Vector4(0, 0, 0, 0) }, uPartH: { value: 6 }, // where houses stand around you, and the spot round which a photographed city opens (js/mesh.js)
    uTop: { value: 0 }, uRoofs: { value: 0 }, uTopA: { value: null }, uTopB: { value: null }, uTopC: { value: null }, uBoxA: { value: v3(1e9, 1e9, 1) }, uBoxB: { value: v3(1e9, 1e9, 1) }, uBoxC: { value: v3(1e9, 1e9, 1) }, // the ground seen from straight above, for the roofs (see the end of this file)
  });

  const COMMON = /* glsl */ `
precision highp sampler2DShadow;
const float RE = ${R.toFixed(1)}, PI = 3.14159265;
uniform vec3 uSun, uMoon, uMoonI, uEarth, uCam, uHazeTint;
uniform float uDirect, uCloud, uAlt, uDip, uHaze, uExp, uTime, uSnow, uWet, uShadowOn, uShSun;
uniform sampler2D uAmb, uSky, uNoise;
uniform sampler2DShadow uShadow;
uniform mat4 uShadowM;

float hash1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

/* colour of direct sunlight for a given sine of the sun's height: white at noon, red at the horizon */
vec3 sunTint(float mu) {
  float m = 1. / (max(mu, 0.) + .025 * exp(-11. * max(mu, 0.)));
  return exp(-vec3(.055, .115, .27) * m * .8) * smoothstep(-.02, .035, mu);
}
vec3 ambientAt(float mu) { return texture(uAmb, vec2(.5 + .5 * mu, .5)).rgb; }

vec3 skyAt(vec3 d) {
  vec2 a = normalize(d.xz + vec2(1e-5, 0.)), b = normalize(uSun.xz + vec2(1e-5, 0.));
  float az = acos(clamp(dot(a, b), -1., 1.)) / PI, el = asin(clamp(d.y, -1., 1.)) - uDip;
  float v = .5 + .5 * sign(el) * sqrt(min(abs(el) / 1.5708, 1.));
  return texture(uSky, vec2(az * (31. / 32.) + 1. / 64., v)).rgb;
}
float shade(vec3 p, vec3 n) {
  if (uShadowOn < .004) return 1.;
  vec3 c = (uShadowM * vec4(p + n * .45, 1.)).xyz;
  vec2 e = abs(c.xy - .5);
  float edge = max(e.x, e.y);
  if (edge > .5 || c.z > 1.) return 1.;
  float t = 1. / 2048., z = c.z - .0007;
  float s = texture(uShadow, vec3(c.xy + vec2(-.9, -.4) * t, z)) + texture(uShadow, vec3(c.xy + vec2(.4, -.9) * t, z)) + texture(uShadow, vec3(c.xy + vec2(.9, .4) * t, z)) + texture(uShadow, vec3(c.xy + vec2(-.4, .9) * t, z));
  return mix(1., mix(s * .25, 1., smoothstep(.42, .5, edge)), uShadowOn);
}
/* everything that falls on a surface: sun, sky, moon */
vec3 lightAt(vec3 n, vec3 up, vec3 p) {
  float mu = dot(up, uSun), sh = shade(p, n), open = .5 + .5 * dot(n, up);
  vec3 l = ambientAt(mu) * mix(.5, 1., open);
  l += 3.1 * uDirect * sunTint(mu) * max(dot(n, uSun), 0.) * mix(1., sh, uShSun);
  l += uMoonI * max(dot(n, uMoon), 0.) * smoothstep(-.02, .12, dot(up, uMoon)) * mix(sh, 1., uShSun);
  return l;
}
float nightAt(vec3 up) { return smoothstep(.02, -.1, dot(up, uSun)); }

float density(float a, float b, float H) { float d = b - a; return abs(d) < 1. ? exp(-a / H) : H * (exp(-a / H) - exp(-b / H)) / d; }
/* air between the eye and a point */
vec3 haze(vec3 c, vec3 p) {
  vec3 d = p - uCam; float len = length(d); d /= max(len, .001);
  float hp = max(length(p - uEarth) - RE, 0.);
  vec3 od = (uHaze * density(uAlt, hp, 1100.) * vec3(1.) + vec3(5.8, 13.5, 33.1) * 1e-6 * density(uAlt, hp, 8000.)) * len;
  vec3 tr = exp(-od);
  vec3 near = skyAt(normalize(vec3(d.x, tan(uDip) * length(d.xz) + .02, d.z))) * uHazeTint;
  vec3 far = ambientAt(dot(normalize(p - uEarth), uSun)) * vec3(.9, 1.05, 1.25);
  return c * tr + mix(near, far, smoothstep(4000., 60000., uAlt)) * (1. - tr);
}
vec3 tone(vec3 c) {
  c = max(c, 0.) * uExp;
  c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
}
/* light that should look equally bright whatever the exposure, like lamps and windows */
vec3 lamp(vec3 c) { return c / uExp; }
`;
  /* air and light change slowly from place to place, so they are worked out at the corners of a surface and blended across it */
  const AIR = 'varying vec3 vTr, vIn, vAmb, vSol; varying float vNit;\n';
  const AIRV = AIR + /* glsl */ `
void air(vec3 p) {
  vec3 d = p - uCam; float len = length(d); d /= max(len, .001); float hp = max(length(p - uEarth) - RE, 0.), mu = dot(normalize(p - uEarth), uSun);
  vTr = exp(-(uHaze * density(uAlt, hp, 1100.) * vec3(1.) + vec3(5.8, 13.5, 33.1) * 1e-6 * density(uAlt, hp, 8000.)) * len);
  vAmb = ambientAt(mu); vSol = 3.1 * uDirect * sunTint(mu); vNit = smoothstep(.02, -.1, mu);
  vIn = mix(skyAt(normalize(vec3(d.x, tan(uDip) * length(d.xz) + .02, d.z))) * uHazeTint, vAmb * vec3(.9, 1.05, 1.25), smoothstep(4000., 60000., uAlt)) * (1. - vTr);
}
`;
  /* buildings and trees are never far away, so the light and the air above you will do for all of them */
  const NEAR = 'uniform vec3 uAirK, uAmbN, uSolN; uniform float uNitN; uniform vec2 uSunAz; uniform sampler2D uHor; varying vec3 vTr, vIn;\n#define vAmb uAmbN\n#define vSol uSolN\n#define vNit uNitN\n';
  const NEARV = NEAR + 'void air(vec3 p) { vec3 d = p - uCam; vTr = exp(-uAirK * length(d)); vIn = texture(uHor, vec2(.5 + .5 * dot(d.xz, uSunAz) / max(length(d.xz), .01), .5)).rgb * uHazeTint * (1. - vTr); }\n';
  const NEARU = ['uAirK', 'uAmbN', 'uSolN', 'uNitN', 'uSunAz', 'uHor'];
  const AIRF = AIR + /* glsl */ `
vec3 litBy(vec3 n, vec3 up, float sh) { // sh: how much of the sun or moon gets through to this spot
  vec3 l = vAmb * (.75 + .25 * dot(n, up)) + vSol * max(dot(n, uSun), 0.) * mix(1., sh, uShSun);
  return l + uMoonI * max(dot(n, uMoon), 0.) * smoothstep(-.02, .12, dot(up, uMoon)) * mix(sh, 1., uShSun);
}
vec3 lit(vec3 n, vec3 up, vec3 p) { return litBy(n, up, shade(p, n)); }
/* A photo was taken in sunlight already. Lit once more by a high summer sun it would bleach, so strong light is taken back on it. */
vec3 once(vec3 l) { float x = dot(l, vec3(.3, .55, .15)) * uExp * .8; return x > .75 ? l * (.75 + .2 * (x - .75)) / x : l; }
vec3 veil(vec3 c) { return c * vTr + vIn; }
`, NEARF = NEAR + AIRF.slice(AIR.length);

  const SHARED = ['uSun', 'uMoon', 'uMoonI', 'uEarth', 'uCam', 'uDirect', 'uCloud', 'uAlt', 'uDip', 'uHaze', 'uHazeTint', 'uExp', 'uTime', 'uSnow', 'uWet', 'uAmb', 'uSky', 'uNoise', 'uShadow', 'uShadowM', 'uShadowOn', 'uShSun'];
  function material(o) {
    const uniforms = {}; for (const k of SHARED) uniforms[k] = U[k];
    for (const k of o.also || []) uniforms[k] = U[k];
    Object.assign(uniforms, o.uniforms || {});
    const { vs, fs, also, uniforms: _, ...rest } = o;
    const m = new T.ShaderMaterial({ uniforms, vertexShader: COMMON + vs, fragmentShader: COMMON + fs, ...rest });
    m.toneMapped = false; return m;
  }

  /* ---------------------------------------------------------------- ground */
  const groundVS = AIRV + /* glsl */ `
attribute float aH; varying vec3 vP, vUp, vE, vS; varying vec2 vUv; varying float vH;
void main() {
  vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vUv = uv; vH = aH;
  vUp = normalize(p.xyz - uEarth); vec3 e = modelMatrix[0].xyz; vE = normalize(e - vUp * dot(e, vUp)); vS = cross(vE, vUp); air(vP);
  gl_Position = projectionMatrix * viewMatrix * p;
}`;
  const groundFS = AIRF + /* glsl */ `
uniform sampler2D uMap, uMask; uniform float uGrain, uGlow, uCity, uRoad, uContour, uTiny, uTop, uPhoto;
varying vec3 vP, vUp, vE, vS; varying vec2 vUv; varying float vH;
void main() {
  vec3 alb = texture(uMap, vUv).rgb;
  if (uTop > .5) { gl_FragColor = vec4(alb, uPhoto); return; } // copied from straight above for the roofs: the bare picture, and whether it is a photo
  vec4 m = texture(uMask, vUv);
  vec2 q = (m.ba * 255. - 127.5) / 127.;
  vec3 up = normalize(vUp), n = normalize(vE * q.x + up * sqrt(max(1. - dot(q, q), .04)) + vS * q.y), v = uCam - vP;
  float dist = length(v); v /= dist;
  alb *= 1. - .6 * uGlow; // maps and photos laid on the ground are bright already
  float water = smoothstep(.42, .62, m.g), green = clamp((alb.g - max(alb.r, alb.b)) * 9., 0., 1.);
  float close = 1. - smoothstep(25., 260., dist);
  if (close > 0.) { // grain, so the ground under your feet is not a blurry picture
    vec4 g = texture(uNoise, vUv * uGrain), h = texture(uNoise, vUv * uGrain * 7.);
    alb *= 1. + close * ((g.b - .5) * mix(.35, .8, green) + (h.b - .5) * mix(.35, 1., green) * (1. - smoothstep(6., 60., dist)));
  }
  if (uContour > 0.) { float f = vH / uContour, w = fwidth(f); float a = 1. - smoothstep(.4, 1.5, abs(fract(f + .5) - .5) / max(w, 1e-5)); float f5 = f / 5.; float b = 1. - smoothstep(.8, 2.2, abs(fract(f5 + .5) - .5) / max(fwidth(f5), 1e-5)); alb = mix(alb, vec3(.30, .13, .05), max(a * .55, b * .85) * (1. - smoothstep(.25, .8, w)) * (1. - water)); }
  float white = uSnow * smoothstep(.35, .8, dot(n, up)) * (1. - water) * (1. - .55 * smoothstep(.1, .5, m.r)); alb = mix(alb, vec3(.80, .84, .90), white * .92);
  alb *= 1. - .35 * uWet * (1. - white) * (1. - water);
  bool high = uAlt > 150000.; // from orbit the edge of night needs every pixel
  vec3 L = high ? lightAt(n, up, vP) : litBy(n, up, mix(shade(vP, n), 1., .45 * uPhoto)); // a photo brings the shadows of its own day: those cast now lie on it more lightly
  if (uPhoto > .5 && !high) L = once(L);
  vec3 c = alb * L;
  float night = high ? nightAt(up) : vNit;
  c += lamp((alb * 1.5 + .04) * vec3(1., .66, .34) * m.r * m.r * night * uTiny * uRoad + vec3(1., .74, .42) * pow(m.r, 1.4) * night * uCity * smoothstep(3e4, 4e5, uAlt));
  if (water > .01) {
    float t = uTime * .02; vec2 w = vUv * uGrain;
    vec2 a = texture(uNoise, w * .55 + vec2(t, t * .6)).gb + texture(uNoise, w * 1.7 - vec2(t * .8, -t)).gb - 1.;
    float calm = .16 / (1. + dist * .0022);
    vec3 wn = normalize(up + (vE * a.x + vS * a.y) * calm);
    float fr = .03 + .97 * pow(1. - max(dot(wn, v), 0.), 5.); vec3 r = reflect(-v, wn); r = normalize(r - up * min(dot(r, up), 0.) * 1.02);
    float mu = dot(up, uSun);
    vec3 body = mix(alb * .55, vec3(.010, .030, .040), .55) * (ambientAt(mu) + 1.6 * uDirect * sunTint(mu) * max(mu, 0.));
    vec3 mir = uAlt < 60000. ? skyAt(r) : ambientAt(mu) * .5;
    float far = smoothstep(2e4, 3e5, uAlt), g1 = pow(max(dot(r, uSun), 0.), mix(380., 70., far)) * mix(26., .85, far) * uDirect; vec3 glint = sunTint(mu) * g1 + uMoonI * pow(max(dot(r, uMoon), 0.), mix(220., 60., far)) * mix(60., 3.5, far);
    c = mix(c, mix(body, mir, fr) + glint, water);
  }
  c += lamp(alb * uGlow * mix(.25 + .5 * uCloud, 1., night)); // under a grey sky a photo would turn dull: it keeps more of the light it was taken in
  gl_FragColor = vec4(tone(high ? haze(c, vP) : veil(c)), 1.);
}`;
  /* The land is not drawn over anything that has marked its spot in the picture: the inside of a house built into a slope (js/indoor.js). 517: not equal, 519: always, 7680: keep, 7681: replace */
  const STENCIL = { keepOut: { stencilWrite: true, stencilFunc: 517, stencilRef: 1, stencilFuncMask: 1, stencilWriteMask: 0, stencilFail: 7680, stencilZFail: 7680, stencilZPass: 7680 }, mark: { stencilWrite: true, stencilFunc: 519, stencilRef: 1, stencilFail: 7680, stencilZFail: 7680, stencilZPass: 7681 } };
  /* ---------------------------------------------------------------- a city as a plane photographed it, in 3D (js/mesh.js)
     One photographed surface, cut into pieces. Like the aerial photo on the ground it brings the light of its own day, so it is
     lit evenly and only dimmed by the hour. Each piece marks the picture where it stands (the stencil), and the land is not
     drawn there. Only the outer side of the surface is drawn: step into a hedge or a parked car and you see out of it.
     What stops you in such a city is its houses, and nothing else (js/phys.js). So that this can be seen and not only
     found out, everything that is no house opens before you: in a round shaft about a walker, and about a car, whatever
     stands above the ground and outside the outlines of the houses (uSolid, a small plan of them kept by js/mesh.js) is
     left out of the picture, with a stippled edge. The flat photo of the ground shows there instead. The shaft is a few
     metres high, so the crown of a tree opens over your head as well. A graphics card draws a picture with holes in it
     more slowly, so only the few pieces that reach into the shaft are drawn that way (PART, set by js/mesh.js). */
  const photoVS = AIRV + /* glsl */ `
varying vec3 vP, vUp; varying vec2 vUv;
void main() { vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vUv = uv; vUp = normalize(p.xyz - uEarth); air(vP); gl_Position = projectionMatrix * viewMatrix * p; }`;
  const photoFS = AIRF + /* glsl */ `
uniform sampler2D uMap, uSolid; uniform vec3 uSolidBox; uniform vec4 uPart; uniform float uGlow, uPartH; varying vec3 vP, vUp; varying vec2 vUv;
void main() {
  vec3 up = normalize(vUp);
#ifdef PART
  if (uPart.w > 0.) { vec3 d = vP - uPart.xyz; float h = dot(d, up), r = length(d - up * h); if (r < uPart.w && h > .3 && h < uPartH) { vec2 q = (vP.xz - uSolidBox.xy) * uSolidBox.z + .5; float house = q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1. ? textureLod(uSolid, q, 0.).r : 0.; if (house < .5 && hash1(floor(gl_FragCoord.xy)) > smoothstep(uPart.w * .72, uPart.w, r)) discard; } }
#endif
  vec3 alb = texture(uMap, vUv).rgb * (1. - .6 * uGlow);
  vec3 c = alb * once(litBy(up, up, 1.)) + lamp(alb * uGlow * mix(.25 + .5 * uCloud, 1., vNit));
  gl_FragColor = vec4(tone(veil(c)), 1.);
}`;
  const photo = () => material({ side: T.FrontSide, vs: photoVS, fs: photoFS, also: ['uGlow', 'uSolid', 'uSolidBox', 'uPart', 'uPartH'], uniforms: { uMap: { value: null } }, stencilWrite: true, stencilFunc: 519, stencilRef: 1, stencilFail: 7680, stencilZFail: 7680, stencilZPass: 7681 });
  const ground = () => material({ side: T.DoubleSide, ...STENCIL.keepOut, vs: groundVS, fs: groundFS, also: ['uGlow', 'uCity', 'uRoad', 'uContour', 'uTop'], uniforms: { uMap: { value: null }, uMask: { value: null }, uGrain: { value: 16 }, uTiny: { value: 1 }, uPhoto: { value: 0 } } });

  /* ---------------------------------------------------------------- buildings */
  const RISE = /* glsl */ `
attribute vec4 aPos; attribute float aYear; uniform float uYear, uStand;
/* buildings not yet built in the chosen year sink into the ground; from high above they all settle into it, so none pops away */
vec3 raised() { float k = aYear < 1. ? 1. : smoothstep(0., 1.5, uYear - aYear + 1.5); vec3 p = aPos.xyz; p.y = mix(aPos.w - 60., p.y, k); p.y = mix(aPos.w - 30., p.y, uStand); return p; }`;
  const cityVS = NEARV + RISE + /* glsl */ `
attribute vec4 aNrm, aCol; attribute vec2 aUv; varying vec3 vP, vN, vC, vUp; varying vec2 vUv; varying float vLow; flat varying float vKind, vSeed, vYear;
void main() {
  vec3 q = raised(); vec4 p = modelMatrix * vec4(q, 1.); vP = p.xyz; vN = mat3(modelMatrix) * aNrm.xyz; vUp = normalize(p.xyz - uEarth);
  vC = pow(aCol.rgb, vec3(2.2)); vSeed = aCol.a; vKind = aNrm.w; vUv = aUv / 64.; vYear = aYear; vLow = (q.y - aPos.w) / 20.; air(vP);
  gl_Position = projectionMatrix * viewMatrix * p;
}`;
  const cityFS = NEARF + /* glsl */ `
uniform float uLit, uAge, uGhost, uGlow, uRoofs; uniform sampler2D uTopA, uTopB, uTopC, uSat; uniform vec3 uBoxA, uBoxB, uBoxC, uSatBox; varying vec3 vP, vN, vC, vUp; varying vec2 vUv; varying float vLow; flat varying float vKind, vSeed, vYear;
/* The photo on the ground shows the roofs as well. Three copies of the ground seen from straight above are kept, each four
   times wider than the last: a roof takes its picture from the sharpest one that reaches it, with a soft join between them. */
vec4 above(sampler2D t, vec3 box, vec2 p, vec2 dx, vec2 dy, out float w) {
  vec2 q = (p - box.xy) * box.z; w = 1. - smoothstep(.43, .49, max(abs(q.x), abs(q.y)));
  return w > 0. ? textureGrad(t, vec2(.5 + q.x, .5 - q.y), vec2(dx.x, -dx.y) * box.z, vec2(dy.x, -dy.y) * box.z) : vec4(0.);
}
vec4 fromAbove(vec2 p) {
  vec2 dx = dFdx(p), dy = dFdy(p); float wa, wb, wc;
  vec4 a = above(uTopA, uBoxA, p, dx, dy, wa); if (wa > .999) return a;
  vec4 b = above(uTopB, uBoxB, p, dx, dy, wb); if (wb > .999) return mix(b, a, wa);
  vec4 c = above(uTopC, uBoxC, p, dx, dy, wc); return mix(mix(c * wc, b, wb), a, wa);
}
/* share of a pixel of width w covered by the span a..b of a repeating cell */
float span(float a, float b, float x, float w) { float f = fract(x), s = clamp((min(f + w * .5, b) - max(f - w * .5, a)) / max(w, 1e-4), 0., 1.); return mix(s, b - a, smoothstep(.55, 1.3, w)); }
vec3 ages(float y) { // oldest deep red, newest pale blue
  float t = clamp((y - 1840.) / 180., 0., 1.);
  vec3 a = vec3(.42, .02, .05), b = vec3(.85, .22, .04), c = vec3(.93, .66, .12), d = vec3(.35, .62, .42), e = vec3(.16, .38, .72);
  return t < .25 ? mix(a, b, t * 4.) : t < .5 ? mix(b, c, t * 4. - 1.) : t < .75 ? mix(c, d, t * 4. - 2.) : mix(d, e, t * 4. - 3.);
}
void main() {
  vec3 n = normalize(vN), up = normalize(vUp), v = uCam - vP; float dist = length(v); v /= dist;
  vec3 alb = vC, emit = vec3(0.); float night = vNit, gloss = 0., photo = 0.;
  if (uAge > .5) alb = vYear > 1. ? ages(vYear) : vec3(.22);
  if (vKind < 7.) {
    if (uRoofs > 0. && uAge < .5) alb = mix(alb, vec3(dot(alb, vec3(.3, .5, .2))), .3 * uRoofs) * (1. - .13 * uRoofs); // beside a photo the invented walls step back a little: less colour, less light
    vec2 w = fwidth(vUv), id = floor(vUv); float shop = step(vUv.y, 1.) * step(.5, vKind) * step(vKind, 1.5);
    bool tower = vKind > 1.5 && vKind < 2.5, hall = vKind > 2.5;
    float x0 = tower ? .06 : hall ? .3 : mix(.29, .16, shop), y0 = tower ? .2 : hall ? .62 : mix(.27, .12, shop), y1 = tower ? .92 : hall ? .86 : mix(.83, .74, shop);
    float win = span(x0, 1. - x0, vUv.x, w.x) * span(y0, y1, vUv.y, w.y) * step(0., vUv.y) * step(.001, w.x + w.y);
    float frame = span(x0 - .05, 1.05 - x0, vUv.x, w.x) * span(y0 - .05, y1 + .04, vUv.y, w.y) * step(0., vUv.y);
    if (uAge < .5) alb *= mix(1., 1.16, clamp(frame - win, 0., 1.));
    alb *= mix(.72, 1., smoothstep(-.02, .28, vUv.y)) * (.93 + .07 * smoothstep(0., 9., vLow));
    float r = hash1(id + floor(vSeed * 255.) * vec2(1.37, 3.91) + .5), fine = 1. - smoothstep(.5, 1.2, max(w.x, w.y));
    float on = mix(uLit, step(r, uLit), fine);
    vec3 warm = mix(vec3(1., .60, .24), vec3(1., .80, .52), fract(r * 7.13)); if (tower) warm = mix(warm, vec3(.86, .93, 1.), .55);
    warm = mix(warm, vec3(.52, .70, 1.), step(.955, fract(r * 23.7)) * fine);
    float f = fract(vUv.x), curtain = mix(1., .55 + .45 * smoothstep(.0, .25, abs(f - .5)), fine);
    emit = warm * win * on * night * (.55 + .75 * fract(r * 3.7)) * curtain * 1.15;
    float fr = .04 + .96 * pow(1. - max(dot(n, v), 0.), 5.);
    alb = mix(alb, vec3(.022, .028, .034), win * (1. - on * night)); gloss = win * mix(.28, 1., fr);
  } else {
    float s = texture(uNoise, vP.xz * .11).b; alb *= .86 + .28 * s;
    if (vKind > 7.5 && vKind < 8.5) { float f = vP.y * 3., w = fwidth(f); alb *= mix(1., .86 + .14 * smoothstep(0., .3, fract(f)), 1. - smoothstep(.25, .9, w)); } // rows of tiles on a sloping roof, while near enough to tell them apart
    if (uRoofs > 0. && vKind > 7.5 && uAge < .5) { vec4 t = fromAbove(vP.xz); photo = t.a * uRoofs; alb = mix(alb, t.rgb * (1. - .6 * uGlow), photo); } // the real roof, as the plane saw it
    if (uSatBox.z > 0. && photo < .5 && vKind > 7.5 && uAge < .5) { vec2 q = (vP.xz - uSatBox.xy) * uSatBox.z; float k = 1. - smoothstep(.43, .5, max(abs(q.x), abs(q.y))); if (k > 0.) { vec3 s = texture(uSat, q + .5).rgb * 1.22; k *= .88; alb = mix(alb, s * (1. - .6 * uGlow), k); photo = max(photo, k * .8); } } // no plane's photo here: the hue a satellite saw at this roof, ten metres to a dot
    alb = mix(alb, vec3(.80, .84, .90), uSnow * smoothstep(.45, .8, dot(n, up)) * .95);
  }
  float sh = shade(vP, n); vec3 L = litBy(n, up, sh);
  if (photo > 0.) { L = mix(L, litBy(up, up, mix(sh, 1., .45)), photo * .85); L = mix(L, once(L), photo); } // a photographed roof already carries the light of its day: it is lit like the flat photo on the ground, so both match, with only a hint of its own slope
  else if (uRoofs > 0. && uAge < .5) L = mix(L, litBy(up, up, sh), .4 * uRoofs); // and the invented walls beside it are lit more evenly, so a low sun does not bleach them next to the photo
  vec3 c = alb * L;
  if (gloss > 0.) c += skyAt(normalize(reflect(-v, n) + up * .06)) * gloss * .8;
  c += lamp(emit + alb * vec3(1., .62, .3) * .34 * night * exp(-max(vLow, 0.) * .22) * step(vKind, 6.));
  c += lamp(alb * uAge * .28 * mix(.3, 1., night)) + lamp(alb * uGlow * mix(.25 + .5 * uCloud, 1., night)) * photo; // a photographed roof is lit like the photographed ground beside it
  float a = 1.; if (uGhost > 0.) { a = 1. - uGhost * .72; if (hash1(gl_FragCoord.xy) > a) discard; }
  gl_FragColor = vec4(tone(veil(c)), 1.);
}`;
  const city = () => material({ vs: cityVS, fs: cityFS, also: ['uLit', 'uYear', 'uStand', 'uAge', 'uGhost', 'uGlow', 'uRoofs', 'uTopA', 'uTopB', 'uTopC', 'uBoxA', 'uBoxB', 'uBoxC', 'uSat', 'uSatBox', ...NEARU] });
  const cityDepth = () => new T.ShaderMaterial({ uniforms: { uYear: U.uYear, uStand: U.uStand }, vertexShader: RISE + 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(raised(),1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });

  /* ---------------------------------------------------------------- trees */
  /* a sheet with two leafless trees, grown branch by branch */
  const twigs = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); let s = 4711; const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 374761393) >>> 0) / 4294967296; g.strokeStyle = '#fff'; g.lineCap = 'round';
    const grow = (x, y, a, len, w, n) => { // short bent pieces, so nothing looks ruled
      let px = x, py = y; const k = 3; for (let i = 0; i < k; i++) { a += (rnd() - 0.5) * 0.34; const qx = px + Math.sin(a) * len / k, qy = py - Math.cos(a) * len / k; g.lineWidth = Math.max(1, w * (1 - 0.3 * i / k)); g.globalAlpha = Math.min(1, 0.45 + w * 0.3); g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke(); px = qx; py = qy; if (n > 1 && i && rnd() < 0.5) grow(px, py, a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.5), len * (0.42 + rnd() * 0.2), w * 0.42, n - 3); }
      if (n > 0) { const f = 0.26 + rnd() * 0.3; grow(px, py, a * 0.92 - f, len * (0.70 + rnd() * 0.16), w * 0.64, n - 1); grow(px, py, a * 0.92 + f * (0.8 + rnd() * 0.5), len * (0.66 + rnd() * 0.18), w * 0.58, n - 1); }
    };
    for (const cx of [128, 384]) { g.save(); g.beginPath(); g.rect(cx - 128, 0, 256, 256); g.clip(); grow(cx, 258, 0, 68, 9, 6); g.restore(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.flipY = false; return t;
  })();
  const TREE = /* glsl */ `
attribute vec4 iAt, iLook; attribute float aPart; uniform vec2 uWind; uniform float uSize, uWinter; varying vec2 vTwig;
/* leaves fall tree by tree through the autumn; a bare tree swaps its crown for branches */
bool leafless() { return iLook.x * 255. < .5 && uWinter > .15 + iLook.z * .7; }
vec3 grown(vec3 p) {
  float kind = floor(iLook.x * 255. + .5), a = iLook.w * 6.2832, c = cos(a), s = sin(a); bool bare = leafless();
  vTwig = aPart > 1.5 ? vec2((normal.x + step(.5, iLook.y)) * .5, normal.y) : vec2(-1.);
  if (aPart > 1.5 ? !bare : bare && aPart < 1.1) return vec3(0.);
  if (kind > .5 && kind < 1.5 && aPart > .5) { float h = clamp((p.y - .24) / .78, 0., 1.), b = 2. * h - 1.; p.xz *= (.34 * (1. - h) + .012) / max(.33 * sqrt(max(1. - b * b, 0.)), .1); p.y = .12 + h * 1.12; }
  p.xz = mat2(c, s, -s, c) * p.xz * mix(.82, 1.15, iLook.y);
  return p * iAt.w * uSize;
}`;
  const treeVS = NEARV + TREE + /* glsl */ `
varying vec3 vP, vN, vUp, vC; varying float vPart, vBare, vRim;
void main() {
  vec3 q = grown(position); q.xz += uWind * sin(uTime * 1.7 + iAt.x * .7 + iAt.z * .4 + q.y * .3) * q.y * .006;
  vec4 p = modelMatrix * vec4(iAt.xyz + q, 1.); vP = p.xyz; vUp = normalize(p.xyz - uEarth); vN = aPart > 1.5 ? vUp : normalize(mat3(modelMatrix) * normalize(normal + vec3(0., .35, 0.)));
  float kind = floor(iLook.x * 255. + .5); vPart = aPart;
  vec3 leaf = mix(vec3(.060, .112, .028), vec3(.120, .165, .044), iLook.z), fir = vec3(.030, .070, .034) * (.8 + .5 * iLook.z), bare = vec3(.115, .088, .066) * (.8 + .4 * iLook.z);
  vRim = kind > .5 && kind < 1.5 ? 0. : 1. - abs(dot(normalize(mat3(modelMatrix) * normal), normalize(uCam - vP)));
  vBare = kind < .5 ? uWinter : 0.; vC = aPart < .5 ? vec3(.09, .065, .045) : aPart > 1.5 ? vec3(.052, .044, .038) * (.7 + .7 * iLook.z) : kind > .5 && kind < 1.5 ? fir : mix(leaf, bare, vBare); air(vP);
  gl_Position = projectionMatrix * viewMatrix * p;
}`;
  const treeFS = NEARF + /* glsl */ `
uniform sampler2D uTwigs; varying vec3 vP, vN, vUp, vC; varying float vPart, vBare, vRim; varying vec2 vTwig;
void main() {
  vec3 up = normalize(vUp), n = normalize(vN);
  if (vPart > 1.5) { float d = distance(vP, uCam); if (texture(uTwigs, vTwig).a < mix(.44, .20, smoothstep(12., 150., d))) discard; n = normalize(mix(normalize(uCam - vP), up, .45)); }
  else if (vPart > .5 && vBare > .5) { float k = texture(uNoise, vP.xz * .31 + vP.y * .23).b * .7 + .5 * hash1(gl_FragCoord.xy); if (k < .52) discard; } // far away a bare crown is only a thin veil
  vec3 c = mix(vC, vec3(.74, .78, .85), uSnow * (vPart > 1.5 ? .25 : .55) * smoothstep(.2, .9, dot(n, up)) * step(.5, vPart));
  if (vPart > .5 && vPart < 1.5) { // leaves: ragged at the edge, uneven inside
    vec2 q = vec2(vP.x + vP.y * .7, vP.z - vP.y * .6); float lf = texture(uNoise, q * .0135).a * .6 + texture(uNoise, q.yx * .031).a * .4, near = 1. - smoothstep(60., 220., distance(vP, uCam));
    if (lf < (vRim - .48) * 1.25 * near) discard; c *= mix(1., mix(.42, 1.6, lf), near);
  }
  c *= lit(n, up, vP) * (.75 + .5 * texture(uNoise, vP.xz * .23 + vP.y * .17).b);
  gl_FragColor = vec4(tone(veil(c)), 1.);
}`;
  const winter = { value: 0 };
  const tree = size => material({ vs: treeVS, fs: treeFS, also: ['uWind', ...NEARU], uniforms: { uWinter: winter, uTwigs: { value: twigs }, uSize: { value: size || 1 } }, side: T.DoubleSide });
  const treeDepth = size => new T.ShaderMaterial({ uniforms: { uWind: U.uWind, uWinter: winter, uTwigs: { value: twigs }, uSize: { value: size || 1 } }, vertexShader: TREE + 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(iAt.xyz+grown(position),1.);}', fragmentShader: 'uniform sampler2D uTwigs; varying vec2 vTwig; void main(){ if (vTwig.x >= 0. && texture2D(uTwigs, vTwig).a < .3) discard; gl_FragColor=vec4(1.);}', side: T.DoubleSide });

  function welded(g) { // share equal corners: far fewer points for the graphics card to move
    const p = g.attributes.position.array, m = g.attributes.normal.array, a = g.attributes.aPart.array, seen = new Map(), P = [], M = [], A = [], I = [];
    for (let i = 0; i < p.length / 3; i++) { const k = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2], m[i * 3], m[i * 3 + 1], m[i * 3 + 2], a[i]].map(v => v.toFixed(3)).join(); let j = seen.get(k); if (j === undefined) { j = A.length; seen.set(k, j); P.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); M.push(m[i * 3], m[i * 3 + 1], m[i * 3 + 2]); A.push(a[i]); } I.push(j); }
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); o.setAttribute('normal', new T.BufferAttribute(new Float32Array(M), 3)); o.setAttribute('aPart', new T.BufferAttribute(new Float32Array(A), 1)); o.setIndex(new T.BufferAttribute(new Uint16Array(I), 1)); return o;
  }
  function joined(parts) { // [geometry, partNumber] -> one plain geometry
    let n = 0; const gs = parts.map(([g, k]) => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return [q, k]; });
    const p = new Float32Array(n * 3), m = new Float32Array(n * 3), a = new Float32Array(n); let o = 0;
    for (const [g, k] of gs) { p.set(g.attributes.position.array, o * 3); m.set(g.attributes.normal.array, o * 3); a.fill(k, o, o + g.attributes.position.count); o += g.attributes.position.count; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(m, 3)); g.setAttribute('aPart', new T.BufferAttribute(a, 1)); return g;
  }
  const treeShape = detail => {
    const crown = new T.IcosahedronGeometry(0.31, detail), p = crown.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.2 * Math.sin(x * 23.1 + 1) * Math.sin(y * 19.7 + 2) * Math.sin(z * 21.3); p.setXYZ(i, x * k, y * k * 1.22 + 0.62, z * k); }
    crown.computeVertexNormals(); { const m = crown.attributes.normal; for (let i = 0; i < p.count; i++) { const v = v3(p.getX(i), (p.getY(i) - 0.62) * 0.8, p.getZ(i)).normalize(); m.setXYZ(i, v.x, v.y, v.z); } }
    const parts = [[crown, detail ? 1 : 1.25]]; // 1.25: seen from far, keeps its crown in winter
    if (detail) {
      const t = new T.CylinderGeometry(0.018, 0.032, 0.45, 5, 1, true); t.translate(0, 0.2, 0); parts.push([t, 0]);
      // branches: the place on the picture travels where the direction of the surface usually goes
      const p2 = [], u2 = []; for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI, c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5, q = [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]; for (const [x, y] of q) { p2.push(x * c, y * 1.04 - 0.02, x * s); u2.push(x * 0.5 + 0.5, 1 - y, 0); } }
      const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(new Float32Array(p2), 3)); b.setAttribute('normal', new T.BufferAttribute(new Float32Array(u2), 3)); parts.push([b, 2]);
    }
    return welded(joined(parts));
  };

  /* ---------------------------------------------------------------- plain solids: vehicles, lamps, towers */
  const solidVS = AIRV + /* glsl */ `
varying vec3 vP, vN, vUp, vC; varying vec3 vL;
#ifdef TINT
attribute vec3 aTint;
#endif
#ifdef MAP
varying vec2 vUv;
#endif
#ifdef VCOL
attribute vec3 color;
#endif
void main() {
  vec4 q = vec4(position, 1.); vec3 n = normal; vec3 c = vec3(1.);
#ifdef MAP
  vUv = uv;
#endif
#ifdef VCOL
  c = color;
#endif
#ifdef USE_INSTANCING
  q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
#endif
#ifdef USE_INSTANCING_COLOR
  c = instanceColor.rgb;
#endif
#ifdef TINT
  c = mix(aTint, c * aTint * 1.6, step(.999, max(aTint.r, max(aTint.g, aTint.b))));
#endif
  vec4 p = modelMatrix * q; vP = p.xyz; vN = normalize(mat3(modelMatrix) * n); vUp = normalize(p.xyz - uEarth); vC = c; vL = position; air(vP);
  gl_Position = projectionMatrix * viewMatrix * p;
}`;
  const solidFS = AIRF + /* glsl */ `
uniform vec3 uColor; uniform float uShine, uSelf; varying vec3 vP, vN, vUp, vC; varying vec3 vL;
#ifdef MAP
uniform sampler2D uMap; varying vec2 vUv;
#endif
void main() {
  vec3 up = normalize(vUp), n = normalize(vN), v = normalize(uCam - vP), alb = uColor * vC; if (!gl_FrontFacing) n = -n;
#ifdef MAP
  vec4 t = texture(uMap, vUv); if (t.a < .35) discard; alb *= t.rgb;
#endif
  vec3 c = alb * lit(n, up, vP) + skyAt(normalize(reflect(-v, n) + up * .05)) * uShine * (.05 + .95 * pow(1. - max(dot(n, v), 0.), 5.));
  c += lamp(alb * uSelf * mix(.35, 1., vNit));
  gl_FragColor = vec4(tone(veil(c)), 1.);
}`;
  const solid = (o = {}) => material({ vs: solidVS, fs: solidFS, defines: { ...(o.tint ? { TINT: 1 } : {}), ...(o.map ? { MAP: 1 } : {}), ...(o.vcol ? { VCOL: 1 } : {}) }, side: o.double ? T.DoubleSide : T.FrontSide, uniforms: { uColor: { value: new T.Color(o.color ?? '#ffffff') }, uShine: { value: o.shine ?? 0.4 }, uSelf: { value: o.self ?? 0 }, ...(o.map ? { uMap: { value: o.map } } : {}) } }); // map: a picture on it; vcol: a colour at every corner (models people bring, js/model.js)

  /* thin lines and light dots; anything beyond the far plane is held just inside it */
  const lines = (o = {}) => material({ transparent: true, depthWrite: false, blending: o.glow ? T.AdditiveBlending : T.NormalBlending, uniforms: { uColor: { value: new T.Color(o.color || '#ffffff').convertLinearToSRGB() }, uOpacity: { value: o.opacity ?? 0.8 } },
    vs: `${o.each ? 'attribute vec3 color; varying vec3 vC;' : ''} void main(){ ${o.each ? 'vC = color;' : ''} vec4 c = projectionMatrix * viewMatrix * vec4(position, 1.); c.z = min(c.z, c.w * .99999); gl_Position = c; }`,
    fs: `uniform vec3 uColor; uniform float uOpacity; ${o.each ? 'varying vec3 vC;' : ''} void main(){ gl_FragColor = vec4(${o.each ? 'vC' : 'uColor'}, uOpacity); }` });

  /* ---------------------------------------------------------------- sun and moon shadows near you */
  const casters = new Set();
  function castShadow(mesh, depthMaterial) { mesh.layers.enable(1); mesh.userData.depth = depthMaterial; casters.add(mesh); }
  function dropShadow(mesh) { casters.delete(mesh); }
  const sc = new T.OrthographicCamera(-1, 1, 1, -1, 1, 2400); sc.layers.set(1);
  const last = { p: v3(1e9, 0, 0), d: v3(), t: 0, r: 0 }, ax = v3(), ay = v3(), up0 = v3(0, 1, 0.001).normalize();
  /* The shadow picture follows you. It moves in whole steps of its own grain, so shadow edges stay still instead of
     crawling, and it fades in and out with height instead of switching. */
  function shadows(renderer, scene, cam, look, agl, on) {
    const sunUp = U.uSun.value.y > 0.035 && U.uDirect.value > 0.12, moonUp = !sunUp && U.uSun.value.y < -0.06 && U.uMoon.value.y > 0.12 && U.uMoonI.value.z > 0.0012 && U.uDirect.value > 0.12;
    const want = on && (sunUp || moonUp) && casters.size ? 1 - Math.min(1, Math.max(0, (agl - 600) / 300)) : 0, have = U.uShadowOn.value;
    if (want <= 0 && have <= 0.004) { U.uShadowOn.value = 0; return; }
    const d = sunUp ? U.uSun.value : U.uMoon.value, r = 130 * 1.3 ** Math.round(Math.log(Math.min(700, 130 + agl * 1.5) / 130) / Math.log(1.3)), now = performance.now();
    const c = cam.clone(); c.x += look.x * r * 0.7; c.z += look.z * r * 0.7; c.y -= Math.min(agl, r);
    const fresh = last.ok && c.distanceTo(last.p) < r * 0.05 && d.distanceTo(last.d) < 0.004 && r === last.r && now - last.t < 900;
    U.uShadowOn.value = last.ok || fresh ? have + Math.min(0.07, Math.max(-0.07, want - have)) : have; // nothing is shown before the first picture exists
    if (fresh) return;
    last.p.copy(c); last.d.copy(d); last.t = now; last.r = r; last.ok = true;
    ax.crossVectors(up0, d).normalize(); ay.crossVectors(d, ax); const px = (2 * r) / SHADOW, u = c.dot(ax), w = c.dot(ay); c.addScaledVector(ax, Math.round(u / px) * px - u).addScaledVector(ay, Math.round(w / px) * px - w);
    sc.left = sc.bottom = -r; sc.right = sc.top = r; sc.position.copy(c).addScaledVector(d, 1200); sc.up.copy(up0); sc.lookAt(c); sc.updateMatrixWorld(); sc.updateProjectionMatrix();
    U.uShadowM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(sc.projectionMatrix).multiply(sc.matrixWorldInverse);
    U.uShSun.value = sunUp ? 1 : 0; const keep = U.uShadowOn.value; U.uShadowOn.value = 0;
    const swap = []; for (const m of casters) if (m.visible) { swap.push([m, m.material]); m.material = m.userData.depth; }
    renderer.setRenderTarget(shadowRT); renderer.clear(); renderer.render(scene, sc); renderer.setRenderTarget(null);
    for (const [m, a] of swap) m.material = a;
    U.uShadowOn.value = keep;
  }
  /* after the world's origin moved, the old shadow picture no longer fits: draw it again at once */
  const reshadow = () => { last.p.set(1e9, 0, 0); };

  /* ---------------------------------------------------------------- the ground from straight above, for the roofs
     An aerial photo shows the roofs too, but it lies flat on the ground under the houses. So where one is on (a layer
     says so with roofs: true), the picture of the ground is copied into three squares around you, as seen from straight
     above: 360 m, 1.4 km and 5.8 km wide, the nearest the sharpest. The houses read their roofs from these. A copy is
     made again when you have moved on, or when the ground has changed, one copy at a time and never more than a few
     times a second, so it costs next to nothing. Only the ground is copied: it alone is on the fourth layer of sight. */
  const small = matchMedia('(pointer: coarse)').matches, tc = new T.OrthographicCamera(-1, 1, 1, -1, 1000, 60000); tc.layers.set(3); tc.up.set(0, 0, -1);
  const TOPS = [[360, 2048, 380, 'A'], [1440, 2048, 900, 'B'], [5760, 1024, 2000, 'C']].map(([size, n, wait, k]) => { const rt = new T.WebGLRenderTarget(small ? n / 2 : n, small ? n / 2 : n, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, colorSpace: T.SRGBColorSpace }); rt.texture.anisotropy = 4; U['uTop' + k].value = rt.texture; return { size, wait, rt, box: U['uBox' + k].value, at: null, sig: '', t: 0 }; });
  const tw = [0, 0, 0], was = new T.Color();
  function tops(renderer, scene, cam, sig) {
    if (U.uRoofs.value < 0.5) return; const f = OW.frame, G = OW.geo, now = performance.now(), ahead = cam.pitch > -62 ? 0.2 : 0, slow = cam.speed > 40 ? 2.2 : 1; let due = null, most = 0; // slow: while you travel fast the ground changes all the time, and a copy every moment would only cost
    for (const c of TOPS) {
      if (c.at) { f.toWorld(c.at[0], c.at[1], 0, tw); c.box.set(tw[0], tw[2], 1 / c.size); } // where the copy lies in the world as it is placed right now
      const want = G.dest(cam.lat, cam.lon, cam.heading, c.size * ahead), off = c.at ? G.distance(c.at[0], c.at[1], want[0], want[1]) / c.size : 9;
      const need = off > 0.14 ? 2 + off : c.sig !== sig && now - c.t > c.wait * slow ? 1 : 0; if (need > most) { most = need; due = c; c.want = want; } // moved on, or the ground has changed
    }
    if (!due || cam.flight && cam.flight.t < 0.8 && most < 9) return; // not while rushing past: what you fly over is gone before it is sharp
    const c = due, h = c.size / 2; c.at = c.want; c.sig = sig; c.t = now; f.toWorld(c.at[0], c.at[1], 0, tw); c.box.set(tw[0], tw[2], 1 / c.size);
    tc.left = tc.bottom = -h; tc.right = tc.top = h; tc.position.set(tw[0], tw[1] + 30000, tw[2]); tc.lookAt(tw[0], tw[1], tw[2]); tc.updateMatrixWorld(); tc.updateProjectionMatrix();
    const a = renderer.getClearAlpha(); renderer.getClearColor(was); renderer.setClearColor(0x000000, 0); U.uTop.value = 1;
    try { renderer.setRenderTarget(c.rt); renderer.clear(); renderer.render(scene, tc); } finally { renderer.setRenderTarget(null); U.uTop.value = 0; renderer.setClearColor(was, a); } // whatever happens, the ground goes back to being drawn in full
  }
  const retop = () => { for (const c of TOPS) { c.at = null; c.sig = ''; c.box.set(1e9, 1e9, 1); } };

  /* One small thing of every kind, so the graphics card can prepare its programs while the curtain is still down.
     Without this the first tree, the first shadow and the first house each cost a stutter in mid flight. */
  function warm() {
    const g = new T.Group(), f32 = (a, n) => new T.BufferAttribute(new Float32Array(a), n), dot = () => { const t = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, T.RGBAFormat); t.needsUpdate = true; return t; }, add = (geo, mat) => { const m = new T.Mesh(geo, mat); m.frustumCulled = false; g.add(m); return m; };
    const tri = [0, 0, 0, 1e-3, 0, 0, 0, 0, 1e-3];
    const gg = new T.BufferGeometry(); gg.setAttribute('position', f32(tri, 3)); gg.setAttribute('aH', f32([0, 0, 0], 1)); gg.setAttribute('uv', f32([0, 0, 1, 0, 0, 1], 2)); gg.setIndex([0, 1, 2]); const gm = ground(); gm.uniforms.uMap.value = dot(); gm.uniforms.uMask.value = dot(); add(gg, gm);
    const cg = new T.BufferGeometry(); cg.setAttribute('aPos', f32([0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0], 4)); cg.setAttribute('aNrm', f32([0, 127, 0, 1, 0, 127, 0, 1, 0, 127, 0, 1], 4)); cg.setAttribute('aUv', f32([0, 0, 1, 0, 0, 1], 2)); cg.setAttribute('aCol', new T.BufferAttribute(new Uint8Array(12).fill(128), 4, true)); cg.setIndex([0, 1, 2]); add(cg, city()); add(cg, cityDepth());
    const base = treeShape(1), tg = new T.InstancedBufferGeometry(); for (const k in base.attributes) tg.setAttribute(k, base.attributes[k]); tg.setIndex(base.index); tg.setAttribute('iAt', new T.InstancedBufferAttribute(new Float32Array([0, 0, 0, 1e-3]), 4)); tg.setAttribute('iLook', new T.InstancedBufferAttribute(new Uint8Array(4), 4, true)); tg.instanceCount = 1; add(tg, tree()); add(tg, treeDepth());
    const sg = new T.BufferGeometry(); sg.setAttribute('position', f32(tri, 3)); sg.setAttribute('normal', f32([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); sg.setAttribute('aTint', f32([1, 1, 1, 1, 1, 1, 1, 1, 1], 3)); add(sg, solid({ tint: true, double: true })); add(sg, solid({ tint: true }));
    g.position.set(0, -1e5, 0); g.updateMatrixWorld(true); return g;
  }

  /* the shadow picture must exist before anything reads it */
  const ready = renderer => { renderer.setRenderTarget(shadowRT); renderer.clear(); renderer.setRenderTarget(null); last.ok = false; U.uShadowOn.value = 0; retop(); };

  OW.gfx = { ready, lines, material, welded, STENCIL, photo, ground, city, cityDepth, tree, treeDepth, treeShape, solid, joined, winter, castShadow, dropShadow, shadows, reshadow, tops, retop, warm, COMMON, amb, sky, hor, SKYW, SKYH, noise, last };
})();
