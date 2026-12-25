/* Open World: streams, and the weaver that gives them a place in the world.
   A stream is a list of things that were never meant for a map: notes, posts, marks, a table.
   Whatever carries a position is set down where it belongs, and tracks are drawn on the ground.
   Everything else becomes a butterfly: it hatches at the stream's home on the day it was written
   and, after a few days close by, has been travelling since, at the pace of a real one, on a course of its own.

   OW.stream({
     id, name, about, source: ['Name', 'https://...'], licence,
     home: { lat, lon, name },          // where things without a position hatch
     every: seconds between looks for new items,
     load: async on => [items],         // or url: 'https://...' for any feed, list or table
     card: item => ({ ... }),           // what a click shows; a plain one is made if you leave this out
   })
   item: { id, text, title, by, at (date), link, img, lat, lon, track [[lat, lon]...], field (hex colours, 16 by 9) }      */
(function () {
  'use strict';
  const OW = window.OW, T = THREE, G = OW.geo, H = OW.help, L = OW.layers, cam = OW.cam;
  OW.icons.butterfly = 'M7.5 4.4C5.6 1 1.2 0.8 1 4.3C0.9 6.6 3.2 7.9 5.1 7.9C3.3 8.4 2 9.9 2.4 11.8C2.9 14 6.4 13.4 7.5 9.6C8.6 13.4 12.1 14 12.6 11.8C13 9.9 11.7 8.4 9.9 7.9C11.8 7.9 14.1 6.6 14 4.3C13.8 0.8 9.4 1 7.5 4.4Z';
  const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
  const DAY = 86400000;

  /* ---------------------------------------------------------------- reading whatever people have */
  const first = (o, keys) => { for (const k of keys) { const v = o[k]; if (v !== undefined && v !== null && v !== '') return v; } };
  const num = v => (v === undefined || v === null || v === '' || isNaN(+v) ? undefined : +v), name = v => (Array.isArray(v) ? name(v[0]) : v && typeof v === 'object' ? v.name || v.title || v.login || v.url || '' : v);
  function fromObject(o, i) {
    if (!o || typeof o !== 'object') return { id: 'i' + i, text: String(o ?? '') };
    const g = o.geometry || {}, p = o.properties && typeof o.properties === 'object' ? { ...o.properties, id: o.id ?? o.properties.id } : o, pt = g.type === 'Point' ? g.coordinates : Array.isArray(p.coordinates) ? p.coordinates : Array.isArray(p.location) ? [p.location[1], p.location[0]] : null;
    const lat = num(pt ? pt[1] : first(p, ['lat', 'latitude', 'Latitude', 'LAT', 'geo_lat'])), lon = num(pt ? pt[0] : first(p, ['lon', 'lng', 'long', 'longitude', 'Longitude', 'LON', 'geo_long']));
    const track = g.type === 'LineString' ? g.coordinates : g.type === 'MultiLineString' ? g.coordinates.flat() : null;
    return { id: String(first(p, ['id', 'guid', 'uuid', 'key', 'url', 'link']) ?? 'i' + i), title: name(first(p, ['title', 'name', 'headline', 'subject', 'label'])), text: H.plain(first(p, ['text', 'content_text', 'content_html', 'content', 'summary', 'description', 'body', 'message', 'note', 'caption', 'desc']) ?? ''), by: name(first(p, ['by', 'author', 'authors', 'creator', 'user', 'username', 'from'])), at: first(p, ['at', 'date', 'time', 'timestamp', 'created', 'created_at', 'published', 'date_published', 'pubDate', 'updated', 'datetime']), link: first(p, ['link', 'url', 'external_url', 'permalink']), img: name(first(p, ['image', 'img', 'photo', 'thumbnail', 'picture', 'image_url'])), lat, lon, track: track && track.length > 1 ? track.map(c => [c[1], c[0]]) : undefined, raw: p };
  }
  function csv(t) {
    const rows = []; let row = [], cell = '', q = false; const d = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : t.split('\n')[0].includes('\t') ? '\t' : ',';
    for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"') q = true; else if (c === d) { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c; }
    if (cell || row.length) { row.push(cell); rows.push(row); } const head = rows.shift() || []; return rows.filter(r => r.some(Boolean)).map(r => Object.fromEntries(head.map((h, i) => [h.trim(), r[i]])));
  }
  function xml(t) {
    const x = new DOMParser().parseFromString(t, 'text/xml'), all = (e, n) => [...e.getElementsByTagName(n)], one = (e, ...ns) => { for (const n of ns) { const c = e.getElementsByTagName(n)[0]; if (c && c.textContent.trim()) return c.textContent.trim(); } }, geo = e => { const p = (one(e, 'georss:point', 'point') || '').split(/\s+/).map(Number); return p.length === 2 && isFinite(p[0]) ? p : [num(one(e, 'geo:lat', 'lat')), num(one(e, 'geo:long', 'geo:lon', 'long', 'lon'))]; };
    if (x.getElementsByTagName('parsererror').length) throw new Error('not a feed');
    const out = [];
    for (const e of all(x, 'trk')) { const pts = all(e, 'trkpt').map(p => [+p.getAttribute('lat'), +p.getAttribute('lon')]); if (pts.length > 1) out.push({ id: 'trk' + out.length, title: one(e, 'name') || 'Track', text: one(e, 'desc') || '', at: one(e, 'time'), track: pts, lat: pts[0][0], lon: pts[0][1] }); }
    for (const e of all(x, 'wpt')) out.push({ id: 'wpt' + out.length, title: one(e, 'name') || 'Waypoint', text: one(e, 'desc', 'cmt') || '', at: one(e, 'time'), lat: +e.getAttribute('lat'), lon: +e.getAttribute('lon') });
    for (const e of [...all(x, 'entry'), ...all(x, 'item')]) { const l = all(e, 'link')[0], g = geo(e), m = all(e, 'enclosure')[0] || all(e, 'media:thumbnail')[0] || all(e, 'media:content')[0]; out.push({ id: one(e, 'id', 'guid') || 'e' + out.length, title: H.plain(one(e, 'title') || ''), text: H.plain(one(e, 'summary', 'content', 'description', 'content:encoded') || ''), by: one(e, 'name', 'dc:creator', 'author'), at: one(e, 'published', 'updated', 'pubDate', 'dc:date'), link: l && (l.getAttribute('href') || l.textContent.trim()), img: m && /image|jpe?g|png|webp/i.test(`${m.getAttribute('type')} ${m.getAttribute('url')}`) ? m.getAttribute('url') : undefined, lat: g[0], lon: g[1] }); }
    return out;
  }
  /* any text -> items */
  function read(t) {
    t = String(t).replace(/^\uFEFF/, '').trim(); let l;
    if (t[0] === '{' || t[0] === '[') { const j = JSON.parse(t); l = Array.isArray(j) ? j : j.items || j.features || j.wingbeats || j.entries || j.results || j.data || j.records || j.posts || Object.values(j).find(Array.isArray) || [j]; l = (Array.isArray(l) ? l : [l]).map(fromObject); }
    else if (t[0] === '<') l = xml(t);
    else if (/[,;\t]/.test(t.split('\n')[0]) && t.split('\n').length > 1) l = csv(t).map(fromObject);
    else l = t.split(/\n+/).filter(s => s.trim()).map((s, i) => ({ id: 'l' + i, text: s.trim() }));
    const seen = new Set(); return l.filter(i => i && (i.text || i.title || i.track || i.img) && !seen.has(i.id) && seen.add(i.id)).slice(0, 4000);
  }

  /* ---------------------------------------------------------------- butterflies */
  const wings = (() => { // two wings, each a square the wing shape is cut out of
    const g = new T.BufferGeometry(), q = s => [0, -0.6, s, 1, -0.6, s, 1, 0.6, s, 0, -0.6, s, 1, 0.6, s, 0, 0.6, s]; g.setAttribute('position', new T.BufferAttribute(new Float32Array([...q(-1), ...q(1)]), 3)); g.shared = true; return g;
  })();
  const COLS = 32, FW = 16, FH = 9;
  const VS = /* glsl */ `
attribute vec4 iAt, iLook; uniform vec2 uAtlas; varying vec2 vW, vCell;
void main() {
  float ph = iLook.z * 6.2832, t = uTime, d0 = distance(iAt.xyz, uCam), s = iAt.w * max(.34, d0 * .03), r = (2.5 + 7. * fract(iLook.z * 7.3)) * min(1., .3 + d0 / 60.);
  // a restless loop around its own spot, nose into the turn
  vec3 off = vec3(sin(t * .31 + ph) * r + sin(t * .93 + ph * 2.) * 1.2, 1.6 + 1.2 * sin(t * .57 + ph * 3.) + .4 * sin(t * 2.1 + ph), cos(t * .27 + ph * 1.7) * r + cos(t * 1.1 + ph) * 1.2);
  vec2 f = normalize(vec2(cos(t * .31 + ph) * .31 * r + cos(t * .93 + ph * 2.) * 1.1, -sin(t * .27 + ph * 1.7) * .27 * r - sin(t * 1.1 + ph) * 1.3) + 1e-4);
  float a = (.12 + .88 * abs(sin(t * (8. + 5. * fract(iLook.z * 3.7)) + ph))) * 1.22, u = position.x;
  vec3 fw = vec3(f.x, 0., f.y), rt = vec3(-f.y, 0., f.x), p = iAt.xyz + off + s * (rt * (position.z * u * cos(a)) + vec3(0., u * sin(a), 0.) + fw * position.y);
  vW = position.xy; vCell = iLook.xy; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`, FS = /* glsl */ `
uniform sampler2D uTex; uniform vec2 uAtlas; varying vec2 vW, vCell;
void main() {
  vec2 p = vW; float e = min(length((p - vec2(.50, .22)) / vec2(.52, .37)), length((p - vec2(.36, -.27)) / vec2(.38, .31))); if (e > 1.) discard;
  vec3 c = pow(texture(uTex, (vCell + vec2(clamp(p.x, .05, .95), clamp((p.y + .6) / 1.2, .08, .92))) / uAtlas).rgb, vec3(2.2));
  c = c * 1.15 * mix(1., .1, smoothstep(.78, 1., e)) * mix(.12, 1., smoothstep(.015, .07, p.x));
  vec3 l = ambientAt(uSun.y) * 1.3 + sunTint(max(uSun.y, .02)) * uDirect * 2. * smoothstep(-.03, .06, uSun.y) + uMoonI * 2.5;
  gl_FragColor = vec4(tone(c * l + lamp(c * .06)), 1.);
}`;
  /* a wing pattern for things that bring no colours of their own: three tones drawn from the words */
  function field(seed) {
    const hsl = (h, s, l) => { const f = n => { const k = (n + h * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; }, h0 = hash(seed), A = hsl(h0, 0.75, 0.55), B = hsl((h0 + 0.08 + hash(seed + 'b') * 0.3) % 1, 0.8, 0.42), C = hsl((h0 + 0.5) % 1, 0.5, 0.82), k = 2 + Math.floor(hash(seed + 'k') * 4), out = new Uint8Array(FW * FH * 3);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const d = Math.hypot(x / FW - 0.55, (y / FH - 0.5) * 0.8), band = Math.sin(d * k * 9 + h0 * 6), spot = Math.hypot(x / FW - 0.72, y / FH - 0.3 - 0.4 * hash(seed + 's')) < 0.11, c = spot ? C : band > 0.2 ? A : B; out.set(c.map(v => Math.round(v * 255)), (y * FW + x) * 3); }
    return out;
  }
  const hexField = s => { const o = new Uint8Array(FW * FH * 3); for (let i = 0; i < o.length; i++) o[i] = parseInt(s.substr(i * 2, 2), 16) || 0; for (let i = 0; i < o.length; i += 3) { const m = Math.max(o[i], o[i + 1], o[i + 2], 1), k = Math.min(3, 150 / m); if (k > 1) { o[i] *= k; o[i + 1] *= k; o[i + 2] *= k; } } return o; }; // dark screenshots are lifted so the wings still show

  /* where a butterfly is now: it spends its first days close to home, then keeps a wandering course at about 90 km a day */
  function whereNow(it, home, now, km) {
    const days = Math.max(0, (now - it.born) / DAY), d = Math.max(0, days - 2.5) * km * 1000 * (0.6 + 0.8 * it.h1) + Math.min(days, 2.5) * 900 * (0.4 + it.h0), b = it.h0 * 360 + 28 * Math.sin(d / 9e5 + it.h1 * 6.3) + 14 * Math.sin(d / 2.3e5 + it.h0 * 9), r = d / G.R, la = home.lat * G.D2R, lo = home.lon * G.D2R, br = b * G.D2R;
    const lat = Math.asin(Math.max(-1, Math.min(1, Math.sin(la) * Math.cos(r) + Math.cos(la) * Math.sin(r) * Math.cos(br)))), lon = lo + Math.atan2(Math.sin(br) * Math.sin(r) * Math.cos(la), Math.cos(r) - Math.sin(la) * Math.sin(lat));
    return [Math.max(-84, Math.min(84, lat * G.R2D)), G.wrapLon(lon * G.R2D), d];
  }
  const plainCard = it => ({ img: it.img, title: it.title || H.short(it.text, 60) || 'Untitled', sub: [it.by, H.date(it.at)].filter(Boolean).join(', '), text: it.title ? H.short(it.text, 700) : H.short(it.text, 700).length > 60 ? H.short(it.text, 700) : '', link: /^https?:/.test(it.link || '') ? it.link : '', linkText: 'Open where it came from' });

  /* ---------------------------------------------------------------- weaving one stream into the world */
  function weave(on, def) {
    const home = def.home || { lat: cam.lat, lon: cam.lon, name: 'here' }, km = def.speed || 90, MAX = 1500;
    const signs = on.pins({ icon: def.icon || 'star', alt: 9, labelRange: 900 }), flock = on.pins({ icon: 'butterfly', alt: 19, labelRange: 2600, size: 0.62, noStem: true, noGhost: true }); flock.moving = true;
    let fly = [], mesh = null, geo = null, tex = null, at = null, look = null, paths = null;
    const build = items => {
      const placed = items.filter(i => isFinite(i.lat) && isFinite(i.lon) && Math.abs(i.lat) <= 90), tracks = items.filter(i => i.track);
      const before = new Map(fly.map(b => [b.id, b]));
      fly = items.filter(i => !placed.includes(i) && !i.track).slice(-MAX).map((i, k, all) => { const t = Date.parse(i.at), o = before.get(i.id); return { ...i, born: isFinite(t) ? Math.min(t, Date.now()) : Date.now() - (all.length - k) * 3600000, h0: hash(i.id + '/a'), h1: hash(i.id + '/b'), up: o ? o.up : 0, roof: o ? o.roof : 0, tag: i.title || H.short(i.text, 44), sub: [i.by, H.date(i.at)].filter(Boolean).join(', ') }; }); // the words on its sign are worked out once, not twice a second
      signs.set(placed.map(i => ({ lat: i.lat, lon: i.lon, title: i.title || H.short(i.text, 40), sub: [i.by, H.date(i.at)].filter(Boolean).join(', '), it: i, card: () => (def.card || plainCard)(i) })));
      if (paths) paths.off(); paths = null; if (tracks.length) { paths = on.drape({ kind: 'shapes', order: 55, glow: 0.3 }); paths.shapes(H.shapes(tracks.map(i => ({ geometry: { type: 'LineString', coordinates: i.track.map(p => [p[1], p[0]]) }, properties: {} })), () => ({ line: '#ffd23a', px: 3.4, m: 4, halo: 'rgba(20,20,30,.8)' }))); }
      if (mesh) { OW.view.scene.remove(mesh); geo.dispose(); tex.dispose(); mesh = null; } if (!fly.length) return;
      const rows = Math.ceil(fly.length / COLS), px = new Uint8Array(COLS * FW * rows * FH * 4).fill(255);
      fly.forEach((b, i) => { const f = b.field && b.field.length >= FW * FH * 6 ? hexField(b.field) : field(b.id), cx = (i % COLS) * FW, cy = Math.floor(i / COLS) * FH; for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const o = ((cy + y) * COLS * FW + cx + x) * 4, s = (y * FW + x) * 3; px[o] = f[s]; px[o + 1] = f[s + 1]; px[o + 2] = f[s + 2]; } b.cell = [i % COLS, Math.floor(i / COLS)]; });
      tex = new T.DataTexture(px, COLS * FW, rows * FH, T.RGBAFormat); tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
      geo = new T.InstancedBufferGeometry(); geo.setAttribute('position', wings.attributes.position); at = new T.InstancedBufferAttribute(new Float32Array(fly.length * 4), 4); at.setUsage(T.DynamicDrawUsage); look = new T.InstancedBufferAttribute(new Float32Array(fly.length * 4), 4); geo.setAttribute('iAt', at); geo.setAttribute('iLook', look); geo.instanceCount = 0;
      mesh = new T.Mesh(geo, OW.gfx.material({ vs: VS, fs: FS, side: T.DoubleSide, uniforms: { uTex: { value: tex }, uAtlas: { value: new T.Vector2(COLS, rows) } } })); mesh.frustumCulled = false; mesh.renderOrder = 9; OW.view.scene.add(mesh);
    };
    on.off(() => { if (mesh) { OW.view.scene.remove(mesh); geo.dispose(); tex.dispose(); } });
    /* every frame: the near ones as butterflies; twice a second: all of them as signs you can click from any height.
       Among houses they keep above the roofs: a few at a time, each looks for the highest roof just around it. */
    let tick = 9, called = null, turn = 0, chase = null; const a = [0, 0, 0], AROUND = [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]];
    on.frame(dt => {
      if (!fly.length) return; const now = Date.now(), here = on.get('where') === 'here'; let n = 0;
      if (chase && !cam.flight) { const want = 30 + chase.b.up; chase.calm = OW.world.stats && OW.world.stats.waiting ? 0 : chase.calm + dt; if ((chase.t += dt) > 20 || chase.calm > 2 || cam.mode !== 'fly') chase = null; else if (Math.abs(cam.agl - want) > 0.3) { cam.h += (cam.ground + want - cam.h) * Math.min(1, dt * 6); cam.agl = Math.max(0.5, cam.h - cam.ground); } }
      if (!here) called = null; else if (!called || (!cam.flight && G.distance(called[0], called[1], cam.lat, cam.lon) > 320 + cam.agl)) called = [cam.lat, cam.lon]; // called butterflies catch up when you move on
      for (const b of fly) { if (called) { const r = 25 + 260 * Math.sqrt(b.h1), q = G.offset(called[0], called[1], Math.cos(b.h0 * 6.283) * r, Math.sin(b.h0 * 6.283) * r); b.lat = q[0]; b.lon = q[1]; b.far = 0; } else [b.lat, b.lon, b.far] = whereNow(b, home, now, km);
        if (Math.abs(b.lat - cam.lat) < 0.08 && Math.abs(G.wrapLon(b.lon - cam.lon)) < 0.08 / Math.max(0.1, Math.cos(cam.lat * G.D2R)) && cam.agl < 6000) { const g = OW.world.heightAt(b.lat, b.lon); if (g !== null) b.g = g; b.up += (b.roof - b.up) * Math.min(1, dt * 1.2); OW.frame.toWorld(b.lat, b.lon, (b.g ?? cam.ground) + b.up + 5 + 9 * b.h1, a); const o = n * 4, A = at.array, K = look.array; A[o] = a[0]; A[o + 1] = a[1]; A[o + 2] = a[2]; A[o + 3] = 0.8 + 0.5 * b.h0; K[o] = b.cell[0]; K[o + 1] = b.cell[1]; K[o + 2] = b.h0; K[o + 3] = 0; n++; } }
      geo.instanceCount = n; at.needsUpdate = look.needsUpdate = true; tick += dt; if (tick < 0.5) return; tick = 0;
      turn = (turn + 1) % 5; if (cam.agl < 3000) fly.forEach((b, i) => { if (i % 5 !== turn || b.g == null || Math.abs(b.lat - cam.lat) > 0.012 || Math.abs(G.wrapLon(b.lon - cam.lon)) > 0.02) return; let top = b.g; for (const [de, dn] of AROUND) { const q = de || dn ? G.offset(b.lat, b.lon, de, dn) : [b.lat, b.lon], r = OW.world.buildingAt(q[0], q[1]); if (r && r.top > top) top = r.top; } b.roof = Math.min(150, top - b.g); });
      flock.set(fly.map(b => ({ lat: b.lat, lon: b.lon, alt: 19 + b.up, title: b.tag, sub: b.sub, star: 0.15, card: () => { const c = (def.card || plainCard)(b), far = b.far > 2000 ? `${Math.round(b.far / 1000).toLocaleString('en')} km from ${home.name || 'home'}, after ${Math.max(1, Math.round((Date.now() - b.born) / DAY))} days on the wing` : ''; return { ...c, rows: [...(c.rows || []), ['Travelled', far]] }; } })));
      const near = fly.map(b => [G.distance(cam.lat, cam.lon, b.lat, b.lon), b]).sort((p, q) => p[0] - q[0])[0], dir = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(G.bearing(cam.lat, cam.lon, near[1].lat, near[1].lon) / 45) % 8], k = signs.items.length;
      on.nearest = near[1]; on.say(`${fly.length.toLocaleString('en')} butterfl${fly.length === 1 ? 'y' : 'ies'}${k ? ` and ${k.toLocaleString('en')} sign${k === 1 ? '' : 's'}` : ''}. The nearest is ${near[0] < 1500 ? 'right here' : `${near[0] < 20000 ? (near[0] / 1000).toFixed(1) : Math.round(near[0] / 1000).toLocaleString('en')} km to the ${dir}`}`);
    });
    /* The nearest one: stop a little short of it and face it, because from straight above it is out of sight.
       At the far end of a flight the ground is often still coarse and can be hundreds of metres out, so the
       height is held over the ground as it comes into focus, until that is done or you touch anything. */
    const letGo = () => { chase = null; }, TOUCH = ['pointerdown', 'wheel', 'keydown', 'touchstart'];
    for (const e of TOUCH) addEventListener(e, letGo, true); on.off(() => { for (const e of TOUCH) removeEventListener(e, letGo, true); });
    on.onChange((k, v) => { if (k !== 'near' || !on.nearest) return; const b = on.nearest, back = G.distance(cam.lat, cam.lon, b.lat, b.lon) > 5 ? G.bearing(b.lat, b.lon, cam.lat, cam.lon) : cam.heading + 180, q = G.offset(b.lat, b.lon, Math.sin(back * G.D2R) * 60, Math.cos(back * G.D2R) * 60); OW.go({ lat: q[0], lon: q[1], agl: 30 + b.up, heading: (back + 180) % 360, pitch: -17 }); chase = { b, t: 0, calm: 0 }; });
    on.every(def.every || 1800, async () => { const items = await def.load(on); build(items); if (!fly.length) on.count(signs.items.length, 'thing set down where it belongs', 'things set down where they belong'); });
  }
  const CONTROLS = () => [{ id: 'where', type: 'choice', label: 'The butterflies', value: 'far', options: [['far', 'are wherever their journey has taken them'], ['here', 'come to me']] }, { id: 'near', type: 'button', label: 'Take me to the nearest one', stop: 'Take me to the nearest one' }];
  OW.group({ id: 'streams', name: 'Streams woven in', color: '#f0c690', mark: 'learn', open: true, foot: () => form() });
  OW.stream = def => { const d = { group: 'streams', quiet: true, licence: 'as given by its source', ...def, controls: [...(def.controls || []), ...CONTROLS().map(c => (c.id === 'where' && def.where ? { ...c, value: def.where } : c))], load: def.load || (async on => read(await on.text(def.url, { keep: 300 }))), start(on) { weave(on, d); } }; OW.layer(d); return d; };
  OW.weave = { read, field, hash };

  /* ---------------------------------------------------------------- your own streams, kept in this browser only */
  const KEY = 'openworld.streams', saved = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }, save = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); return true; } catch (e) { return false; } };
  const mine = s => OW.stream({ id: s.id, name: s.name, about: s.url ? 'Your stream from ' + s.url.replace(/^https?:\/\//, '').slice(0, 60) : 'Your file, kept in this browser only.', source: [s.url ? new URL(s.url).hostname : 'Your own file', s.url || '#'], licence: 'yours', own: true, home: s.home, where: 'here', url: s.url, load: s.url ? undefined : async () => read(s.text), controls: [{ id: 'forget', type: 'button', label: 'Take this stream out again', stop: 'Take this stream out again' }] });
  function add(s) { const d = mine(s); if (OW.ui && OW.ui.addLayer) OW.ui.addLayer(d); return d; }
  async function take(nameOf, url, text) {
    const items = read(text ?? (await OW.net.text(url, { keep: 0, tries: 1 }))); if (!items.length) throw new Error('empty');
    const s = { id: 'my' + Math.round(hash(nameOf + Date.now()) * 1e9).toString(36), name: H.short(nameOf, 42), url, text: url ? undefined : text.length < 900000 ? text : undefined, home: { lat: cam.lat, lon: cam.lon, name: OW.here.city || OW.here.country || 'where it was let go' } };
    const kept = s.url || s.text ? save([...saved(), s]) : false, d = add(url || s.text ? s : { ...s, text }); L.turnOn(d.id); const p = items.find(i => isFinite(i.lat) && isFinite(i.lon)); if (p) OW.go({ lat: p.lat, lon: p.lon, agl: 600, pitch: -35 });
    return `${items.length.toLocaleString('en')} things woven in` + (kept ? '' : '. Too big to keep: it will be gone when you close the page');
  }
  L.forget = id => { save(saved().filter(s => s.id !== id)); L.turnOff(id); const d = L.byId.get(id); if (d) { L.byId.delete(id); L.list.splice(L.list.indexOf(d), 1); } if (OW.ui && OW.ui.dropLayer) OW.ui.dropLayer(id); };
  function form() {
    const f = document.createElement('form'); f.className = 'weave'; f.innerHTML = '<p>Weave in a stream of your own: a feed, a list of notes, a table, a walk you recorded. It stays in this browser.</p><input type="url" placeholder="Address of a feed or file" aria-label="Address of a feed or file"><div><button type="submit" class="act">Weave it in</button><label class="act">Choose a file<input type="file" hidden accept=".json,.geojson,.csv,.tsv,.xml,.rss,.atom,.gpx,.txt,.md"></label></div><p class="note" data-tone="none">RSS, Atom, JSON, CSV, GeoJSON, GPX or plain lines. You can also drop a file onto the world.</p>';
    const say = (t, tone) => { const n = f.querySelector('.note'); n.textContent = t; n.dataset.tone = tone || ''; }, go = (n, u, t) => { say('Reading', 'load'); take(n, u, t).then(m => { say(m); f.reset(); }, e => say(/empty/.test(e.message) ? 'Nothing in there that I can read as a list' : u ? 'That address does not let other pages read it. Save the file and choose it instead' : 'I could not read that file as a feed, a list or a table', 'warn')); };
    f.onsubmit = e => { e.preventDefault(); const u = f.querySelector('input[type=url]').value.trim(); if (/^https:\/\//.test(u)) go(u.replace(/^https?:\/\/(www\.)?/, '').split(/[?#]/)[0].replace(/\/$/, ''), u); else say('Give an address that starts with https://', 'warn'); };
    const file = async x => { if (x) go(x.name.replace(/\.\w+$/, ''), null, await x.text()); }; f.querySelector('input[type=file]').onchange = e => file(e.target.files[0]);
    addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const x = e.dataTransfer && e.dataTransfer.files[0]; if (x) { document.body.classList.add('menu'); file(x); } });
    return f;
  }
  for (const s of saved()) { try { mine(s); } catch (e) { /* a stream that no longer reads is left out */ } }
  const set = L.set; L.set = (id, k, v) => { if (k === 'forget') return L.forget(id); set(id, k, v); };
})();
