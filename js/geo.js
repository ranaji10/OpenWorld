/* Open World: geography, sun and moon. No dependencies.
   The Earth is a sphere here. Near you, the world is a flat-looking patch of metres:
   x = east, y = up, z = south, with its origin on the ground close to the camera. */
(function () {
  'use strict';
  const OW = (window.OW = window.OW || {});
  const R = 6371008.8, D2R = Math.PI / 180, R2D = 180 / Math.PI;

  const unit = (lat, lon) => {
    const p = lat * D2R, l = lon * D2R, c = Math.cos(p);
    return [c * Math.cos(l), c * Math.sin(l), Math.sin(p)];
  };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  /* A local patch of world, anchored at one point on the ground. */
  class Frame {
    constructor(lat, lon) {
      const sl = Math.sin(lon * D2R), cl = Math.cos(lon * D2R), sp = Math.sin(lat * D2R), cp = Math.cos(lat * D2R);
      this.lat = lat; this.lon = lon;
      this.e = [-sl, cl, 0];
      this.u = [cp * cl, cp * sl, sp];
      this.s = [sp * cl, sp * sl, -cp];
    }
    /* lat, lon, metres above sea level -> world metres */
    toWorld(lat, lon, h = 0, out = [0, 0, 0]) {
      const p = unit(lat, lon), r = R + h;
      const x = p[0] * r - this.u[0] * R, y = p[1] * r - this.u[1] * R, z = p[2] * r - this.u[2] * R;
      out[0] = x * this.e[0] + y * this.e[1] + z * this.e[2];
      out[1] = x * this.u[0] + y * this.u[1] + z * this.u[2];
      out[2] = x * this.s[0] + y * this.s[1] + z * this.s[2];
      return out;
    }
    toGeo(x, y, z) {
      const e = this.e, u = this.u, s = this.s, yy = y + R;
      const X = x * e[0] + yy * u[0] + z * s[0], Y = x * e[1] + yy * u[1] + z * s[1], Z = x * e[2] + yy * u[2] + z * s[2];
      const r = Math.hypot(X, Y, Z);
      return { lat: Math.asin(Z / r) * R2D, lon: Math.atan2(Y, X) * R2D, h: r - R };
    }
    /* direction in Earth axes -> direction in world axes */
    dir(v) { return [dot(v, this.e), dot(v, this.u), dot(v, this.s)]; }
    /* 4x4 (row order, for THREE.Matrix4.set) that puts a patch built around lat/lon/h into this world */
    placing(lat, lon, h = 0) {
      const t = new Frame(lat, lon), p = this.toWorld(lat, lon, h);
      const e = this.dir(t.e), u = this.dir(t.u), s = this.dir(t.s);
      return [e[0], u[0], s[0], p[0], e[1], u[1], s[1], p[1], e[2], u[2], s[2], p[2], 0, 0, 0, 1];
    }
  }

  const merc = {
    x: lon => lon / 360 + 0.5,
    y: lat => { const s = Math.sin(Math.max(-85.0511, Math.min(85.0511, lat)) * D2R); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); },
    lon: x => (x - 0.5) * 360,
    lat: y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * R2D,
  };

  const wrapLon = l => ((((l + 180) % 360) + 360) % 360) - 180;

  /* Great-circle distance in metres, and first bearing in degrees */
  function distance(a, b, c, d) {
    const A = unit(a, b), B = unit(c, d);
    return R * 2 * Math.asin(Math.min(1, Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) / 2));
  }
  function bearing(a, b, c, d) {
    const y = Math.sin((d - b) * D2R) * Math.cos(c * D2R);
    const x = Math.cos(a * D2R) * Math.sin(c * D2R) - Math.sin(a * D2R) * Math.cos(c * D2R) * Math.cos((d - b) * D2R);
    return (Math.atan2(y, x) * R2D + 360) % 360;
  }
  /* Point part-way along the great circle, t from 0 to 1 */
  function along(a, b, c, d, t) {
    const A = unit(a, b), B = unit(c, d), w = Math.acos(Math.max(-1, Math.min(1, dot(A, B))));
    if (w < 1e-9) return [a, b];
    const s = Math.sin(w), k0 = Math.sin((1 - t) * w) / s, k1 = Math.sin(t * w) / s;
    const p = [A[0] * k0 + B[0] * k1, A[1] * k0 + B[1] * k1, A[2] * k0 + B[2] * k1], r = Math.hypot(...p);
    return [Math.asin(p[2] / r) * R2D, Math.atan2(p[1], p[0]) * R2D];
  }
  /* Move by metres east and north */
  function offset(lat, lon, east, north) {
    return [lat + (north / R) * R2D, wrapLon(lon + (east / (R * Math.max(0.01, Math.cos(lat * D2R)))) * R2D)];
  }
  /* The point so many metres away in a given direction, along a great circle: right for any distance, where offset is only right nearby */
  function dest(lat, lon, bearing, metres) {
    const r = metres / R, la = lat * D2R, b = bearing * D2R, s = Math.max(-1, Math.min(1, Math.sin(la) * Math.cos(r) + Math.cos(la) * Math.sin(r) * Math.cos(b)));
    return [Math.asin(s) * R2D, wrapLon(lon + Math.atan2(Math.sin(b) * Math.sin(r) * Math.cos(la), Math.cos(r) - Math.sin(la) * s) * R2D)];
  }

  /* ---- Sky: where the sun, moon and planets are, as directions in Earth axes ---- */
  const days = ms => ms / 86400000 + 2440587.5 - 2451545;
  const siderealDeg = ms => (((280.46061837 + 360.98564736629 * days(ms)) % 360) + 360) % 360;
  const raDecToEarth = (ra, dec, ms) => unit(dec, ra - siderealDeg(ms)); // degrees in

  function eclToRaDec(lon, lat, d) {
    const e = (23.439 - 4e-7 * d) * D2R, l = lon * D2R, b = lat * D2R;
    return [
      Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)) * R2D,
      Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)) * R2D,
    ];
  }
  function sunEcl(d) {
    const g = (357.528 + 0.9856003 * d) * D2R;
    return 280.46 + 0.9856474 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g);
  }
  function sun(ms) { const d = days(ms); return raDecToEarth(...eclToRaDec(sunEcl(d), 0, d), ms); }
  function moon(ms) {
    const d = days(ms), L = 218.316 + 13.176396 * d, M = (134.963 + 13.064993 * d) * D2R, F = (93.272 + 13.22935 * d) * D2R;
    const D = (297.85 + 12.190749 * d) * D2R, Ms = (357.529 + 0.98560028 * d) * D2R;
    const lon = L + 6.289 * Math.sin(M) + 1.274 * Math.sin(2 * D - M) + 0.658 * Math.sin(2 * D) - 0.186 * Math.sin(Ms) - 0.114 * Math.sin(2 * F);
    const lat = 5.128 * Math.sin(F) + 0.281 * Math.sin(M + F) + 0.278 * Math.sin(M - F);
    const v = raDecToEarth(...eclToRaDec(lon, lat, d), ms), s = sun(ms);
    return { dir: v, lit: (1 - dot(v, s)) / 2, waxing: (((lon - sunEcl(d)) % 360) + 360) % 360 < 180 };
  }
  /* Planet positions from mean orbital elements (JPL, valid 1800-2050) */
  const EL = {
    Mercury: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 149472.67411175],
    Venus: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 58517.81538729],
    Earth: [1.00000261, 0.01671123, 0, 100.46457166, 102.93768193, 0, 35999.37244981],
    Mars: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 19140.30268499],
    Jupiter: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, 3034.74612775],
    Saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, 1222.49362201],
  };
  function helio(n, T) {
    const [a, e, i, L0, w, O, Lr] = EL[n], M = (((L0 + Lr * T - w) % 360) + 540) % 360 - 180;
    let E = M * D2R + e * Math.sin(M * D2R);
    for (let k = 0; k < 6; k++) E -= (E - e * Math.sin(E) - M * D2R) / (1 - e * Math.cos(E));
    const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const q = (w - O) * D2R, o = O * D2R, c = i * D2R, cq = Math.cos(q), sq = Math.sin(q), co = Math.cos(o), so = Math.sin(o), ci = Math.cos(c), si = Math.sin(c);
    return [(cq * co - sq * so * ci) * xp + (-sq * co - cq * so * ci) * yp, (cq * so + sq * co * ci) * xp + (-sq * so + cq * co * ci) * yp, sq * si * xp + cq * si * yp];
  }
  function planets(ms) {
    const d = days(ms), T = d / 36525, E = helio('Earth', T);
    return ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'].map(n => {
      const p = helio(n, T), x = p[0] - E[0], y = p[1] - E[1], z = p[2] - E[2];
      const [ra, dec] = eclToRaDec(Math.atan2(y, x) * R2D, Math.atan2(z, Math.hypot(x, y)) * R2D, d);
      return { name: n, ra, dec };
    });
  }

  OW.geo = { R, D2R, R2D, unit, dot, Frame, merc, wrapLon, distance, bearing, along, offset, dest, sun, moon, planets, siderealDeg };
})();
