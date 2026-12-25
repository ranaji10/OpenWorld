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
  const lower = o => { const l = {}; for (const k in o) l[k.toLowerCase()] = o[k]; return l; }; // names of columns are read whatever their capitals: Date, date and DATE are one
  const when = v => (typeof v === 'number' || /^\d{9,13}$/.test(v) ? new Date(+v < 1e11 ? +v * 1000 : +v).toISOString() : v); // seconds or milliseconds since 1970, as exports like to give them
  const num = v => (v === undefined || v === null || v === '' || isNaN(+v) ? undefined : +v), name = v => (Array.isArray(v) ? name(v[0]) : v && typeof v === 'object' ? v.name || v.title || v.login || v.url || '' : v);
  function fromObject(o, i) {
    if (!o || typeof o !== 'object') return { id: 'i' + i, text: String(o ?? '') };
    const g = o.geometry || {}, p0 = o.properties && typeof o.properties === 'object' ? { ...o.properties, id: o.id ?? o.properties.id } : o, p = lower(p0), pt = g.type === 'Point' ? g.coordinates : Array.isArray(p.coordinates) ? p.coordinates : Array.isArray(p.location) ? [p.location[1], p.location[0]] : null;
    const lat = num(pt ? pt[1] : first(p, ['lat', 'latitude', 'geo_lat'])), lon = num(pt ? pt[0] : first(p, ['lon', 'lng', 'long', 'longitude', 'geo_long']));
    const track = g.type === 'LineString' ? g.coordinates : g.type === 'MultiLineString' ? g.coordinates.flat() : null, link = first(p, ['link', 'url', 'external_url', 'permalink', 'sharelink', 'spotify_track_uri']);
    /* besides the usual names, the columns of a few exports people are handed: LinkedIn's Shares.csv, Spotify's listening history */
    return { id: String(first(p, ['id', 'guid', 'uuid', 'key', 'url', 'link', 'sharelink']) ?? 'i' + i), title: name(first(p, ['title', 'name', 'headline', 'subject', 'label', 'trackname', 'master_metadata_track_name', 'episode_name'])), text: H.plain(first(p, ['text', 'content_text', 'content_html', 'content', 'summary', 'description', 'body', 'message', 'note', 'caption', 'desc', 'sharecommentary']) ?? ''), by: name(first(p, ['by', 'author', 'authors', 'creator', 'user', 'username', 'from', 'artistname', 'master_metadata_album_artist_name'])), at: when(first(p, ['at', 'date', 'time', 'timestamp', 'created', 'created_at', 'published', 'date_published', 'pubdate', 'updated', 'datetime', 'endtime', 'ts', 'creation_timestamp'])), link: /^spotify:track:/.test(link || '') ? 'https://open.spotify.com/track/' + link.slice(14) : link, img: name(first(p, ['image', 'img', 'photo', 'thumbnail', 'picture', 'image_url'])), lat, lon, track: track && track.length > 1 ? track.map(c => [c[1], c[0]]) : undefined, raw: p0 };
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
  /* Plain words. A list (lines that begin with a dash or a number, or a column of short lines) is as many things as it has
     lines. Anything else is one text: a letter, a report, a poem. It stays whole, and takes its name from its first line. */
  function prose(t) {
    const lines = t.split(/\n/).map(s => s.trim()).filter(Boolean), mark = /^(?:[-*•–·]|\d{1,3}[.)])\s+/, listed = lines.filter(s => mark.test(s)).length;
    const column = lines.length >= 4 && !/\n\s*\n/.test(t) && lines.every(s => s.length <= 90) && lines.filter(s => /[.!?:;,]$/.test(s)).length < lines.length * 0.4;
    if (lines.length >= 3 && (listed >= lines.length * 0.7 || column)) return lines.map((s, i) => ({ id: 'l' + i, text: s.replace(mark, '') }));
    const head = lines[0] || '', title = H.short(head.replace(/^#+\s*/, '').replace(/[*_`]/g, ''), 80), body = /^#+\s/.test(head) || (head.length <= 80 && lines.length > 1 && !/[.!?]$/.test(head)) ? t.slice(t.indexOf(head) + head.length).trim() : t;
    return [{ id: 'doc' + Math.round(hash(t) * 1e9).toString(36), title: body === t ? '' : title, text: body.replace(/^#+\s*/gm, '').replace(/\n{3,}/g, '\n\n'), doc: true }];
  }
  /* any text -> items */
  function read(t) {
    t = String(t).replace(/^\uFEFF/, '').trim(); let l;
    if (t[0] === '{' || t[0] === '[') { const j = JSON.parse(t); l = Array.isArray(j) ? j : j.items || j.features || j.wingbeats || j.entries || j.results || j.data || j.records || j.posts || Object.values(j).find(Array.isArray) || [j]; l = (Array.isArray(l) ? l : [l]).map(fromObject); }
    else if (t[0] === '<') l = xml(t);
    else if (/[,;\t]/.test(t.split('\n')[0]) && t.split('\n').length > 1) l = csv(t).map(fromObject);
    else l = prose(t);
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

  /* ---------------------------------------------------------------- weaving one stream into the world
     Every thing is shown as what it is:
       a thing with a place     a sign where it belongs; a note somebody left is a page standing there
       a track                  a line on the ground
       a text                   one page you can walk up to and read, where it was woven in
       pictures without a place an exhibition: boards in a ring where they were woven in
       anything else            a butterfly (see above)
     Whoever wove the stream in can ask for another form (the control "Shown as"). Signs, pages and butterflies take
     part in the crowd (js/crowd.js): the picture only ever holds so many, and what you have not seen comes first. */
  const FORMS = [['auto', 'as fits each thing'], ['fly', 'butterflies that travel'], ['signs', 'signs standing where it was woven in'], ['boards', 'an exhibition of its pictures'], ['pages', 'pages you can walk up to and read']];
  const placedOk = i => isFinite(i.lat) && isFinite(i.lon) && Math.abs(i.lat) <= 90 && i.lat !== null && i.lon !== null;
  /* the k-th place in rings round a spot, and the way it faces (outwards); gap: metres between neighbours */
  const slot = (home, k, gap, r0 = 9) => { let r = r0, n = Math.max(6, Math.floor((6.283 * r) / gap)); while (k >= n) { k -= n; r += Math.max(5, gap * 1.3); n = Math.floor((6.283 * r) / gap); } const a = (k / n) * 360 + (r * 7) % 40, p = G.dest(home.lat, home.lon, a, r); return { lat: p[0], lon: p[1], azimuth: a }; };
  /* a text as a page: paper, its first lines in the lettering of the site, and who left it */
  const wrap = (cx, text, width, max) => { const out = []; for (const para of String(text).split(/\n+/)) { let line = ''; for (const w of para.split(/\s+/)) { const t = line ? line + ' ' + w : w; if (cx.measureText(t).width > width && line) { out.push(line); line = w; if (out.length >= max) return out; } else line = t; } if (line) out.push(line); if (out.length >= max) return out; } return out; };
  function page(it, small) {
    const W0 = 512, H0 = small ? 400 : 704, cv = document.createElement('canvas'), cx = cv.getContext('2d'); cv.width = W0; cv.height = H0;
    cx.fillStyle = '#efe6d4'; cx.fillRect(0, 0, W0, H0); cx.fillStyle = 'rgba(120, 96, 60, .09)'; for (let i = 0; i < 70; i++) cx.fillRect((hash(it.id + i) * W0) | 0, (hash(i + it.id) * H0) | 0, 2 + hash(it.id + 'w' + i) * 60, 1); // a little grain in the paper
    cx.fillStyle = '#1b1917'; cx.textBaseline = 'top'; let y = 34;
    const title = it.title && it.title !== it.text ? it.title : '', body = it.text || it.title || '';
    if (title) { cx.font = '400 38px "Old Standard", Georgia, serif'; for (const l of wrap(cx, title, W0 - 76, 3)) { cx.fillText(l, 38, y); y += 44; } y += 10; }
    cx.font = `500 ${small && body.length < 140 ? 30 : 23}px "Sofia Sans", "Segoe UI", sans-serif`; const lh = small && body.length < 140 ? 38 : 30, room = Math.floor((H0 - y - 64) / lh), lines = wrap(cx, body, W0 - 76, room + 1); if (lines.length > room) { lines.length = room; lines[room - 1] = lines[room - 1].replace(/\s*\S*$/, '') + ' …'; }
    for (const l of lines) { cx.fillText(l, 38, y); y += lh; }
    cx.font = 'italic 400 21px "Old Standard", Georgia, serif'; cx.fillStyle = 'rgba(27, 25, 23, .62)'; cx.fillText(H.short([it.by, H.date(it.at)].filter(Boolean).join(', '), 44), 38, H0 - 46);
    return new Promise(res => cv.toBlob(b => res(b ? URL.createObjectURL(b) : null), 'image/jpeg', 0.86));
  }
  const plainCard = it => ({ img: it.img, title: it.title || H.short(it.text, 60) || 'Untitled', sub: [it.by, H.date(it.at)].filter(Boolean).join(', '), text: it.doc ? H.short(it.text, 9000) : it.title ? H.short(it.text, 700) : H.short(it.text, 700).length > 60 ? H.short(it.text, 700) : '', link: /^https?:/.test(it.link || '') ? it.link : '', linkText: 'Open where it came from', credit: it.credit });

  function weave(on, def) {
    const home = def.home || { lat: cam.lat, lon: cam.lon, name: 'here' }, km = def.speed || 90, MAX = 1500, WINGS = 56, own = !!def.own, who = def.who || def.id, key = i => def.id + '|' + i.id, card = i => (def.card || plainCard)(i);
    const join = p => OW.crowd.join(p, { by: who, own, pulse: 10 });
    const signs = join(on.pins({ icon: def.icon || 'star', alt: 9, labelRange: 900, pulse: true })), flock = join(on.pins({ icon: 'butterfly', alt: 19, labelRange: 2600, size: 0.62, noStem: true, noGhost: true })); flock.moving = true;
    const boards = on.boards({ width: 3.2, pole: 1.5 }), pages = on.boards({ width: 1.9, pole: 1.2 }), urls = new Map(); on.off(() => { for (const u of urls.values()) if (u && u.length) URL.revokeObjectURL(u); });
    let fly = [], mesh = null, geo = null, tex = null, at = null, look = null, paths = null, stand = [], bills = [], shown = 0;
    const tag = i => i.title || H.short(i.text, 44), sub = i => [i.by, H.date(i.at)].filter(Boolean).join(', ');
    const build = items => {
      const form = def.form || on.get('form') || 'auto', notes = def.kind === 'marks', placed = items.filter(placedOk), tracks = items.filter(i => i.track), loose = items.filter(i => !placedOk(i) && !i.track);
      const pics = loose.filter(i => i.img), texts = loose.filter(i => i.doc || (loose.length <= 3 && String(i.text || '').length > 280));
      /* which loose things stand as pictures, which as pages, which as signs; the rest fly */
      const asBoard = new Set(form === 'boards' || (form === 'auto' && pics.length >= 2 && pics.length >= loose.length * 0.6) ? pics : []), asPage = new Set(form === 'pages' ? loose.filter(i => !asBoard.has(i) && (i.text || i.title)) : form === 'auto' || form === 'boards' || form === 'signs' ? texts.filter(i => !asBoard.has(i)) : []);
      const asSign = form === 'signs' ? loose.filter(i => !asBoard.has(i) && !asPage.has(i)) : [], flying = form === 'signs' ? [] : loose.filter(i => !asBoard.has(i) && !asPage.has(i));
      const before = new Map(fly.map(b => [b.id, b]));
      fly = flying.slice(-MAX).map((i, k, all) => { const t = Date.parse(i.at), o = before.get(i.id); return { ...i, born: isFinite(t) ? Math.min(t, Date.now()) : Date.now() - (all.length - k) * 3600000, h0: hash(i.id + '/a'), h1: hash(i.id + '/b'), up: o ? o.up : 0, roof: o ? o.roof : 0, tag: tag(i), sub: sub(i), key: key(i) }; }); // the words on its sign are worked out once, not twice a second
      /* the ones whose wings are drawn: those you have not seen first, then the newest. The others are marks only, and wait their turn */
      fly.forEach((b, k) => (b.k = k)); const rank = fly.slice().sort((a, b) => OW.seen.has(a.key) - OW.seen.has(b.key) || b.born - a.born); rank.forEach((b, r) => (b.rank = r));
      /* what stands: signs at their own places, then pages and picture boards, at their own place or in rings round where the stream was woven in */
      let np = 0, nb = 0; stand = []; bills = [];
      const st = (i, o) => ({ lat: i.lat, lon: i.lon, title: tag(i) || 'Untitled', sub: sub(i), it: i, key: key(i), who: i.who, at: Date.parse(i.at) || 0, card: () => card(i), ...o });
      for (const i of placed) { if (form === 'boards' && i.img) bills.push(st(i, { id: i.id, url: i.img, wide: true })); else if (notes || (form === 'pages' && (i.text || i.title))) { const s = st(i, { id: i.id, small: true }); bills.push(s); stand.push({ ...s, icon: 'note' }); } else stand.push(st(i)); }
      for (const i of asPage) { const q = slot(home, np++, 3.1, 6), s = st(i, { ...q, id: i.id }); bills.push(s); stand.push({ ...s, icon: 'note' }); }
      for (const i of [...asBoard].slice(0, 120)) bills.push(st(i, { ...slot(home, nb++, 4.6, np ? 14 : 9), id: i.id, url: i.img, wide: true }));
      asSign.slice(-300).forEach((i, k) => stand.push(st(i, slot(home, k, 6, 10))));
      if (nb) stand.push({ lat: home.lat, lon: home.lon, title: `${nb} picture${nb === 1 ? '' : 's'}: ${def.name}`, sub: 'An exhibition. Walk up to it', icon: 'photo', key: def.id + '|show', at: Date.now(), star: 0.2, card: () => ({ title: def.name, sub: `An exhibition of ${nb} picture${nb === 1 ? '' : 's'}`, text: 'The pictures stand in a ring here. Come down to the ground and walk among them.' }) });
      signs.set(stand);
      if (paths) paths.off(); paths = null; if (tracks.length) { paths = on.drape({ kind: 'shapes', order: 55, glow: 0.3 }); paths.shapes(H.shapes(tracks.map(i => ({ geometry: { type: 'LineString', coordinates: i.track.map(p => [p[1], p[0]]) }, properties: {} })), () => ({ line: '#ffd23a', px: 3.4, m: 4, halo: 'rgba(20,20,30,.8)' }))); }
      if (mesh) { OW.view.scene.remove(mesh); geo.dispose(); tex.dispose(); mesh = null; } near();
      on.things = () => [...stand, ...bills.filter(r => !stand.some(s => s.key === r.key)), ...fly.filter(b => isFinite(b.lat)).map(b => ({ lat: b.lat, lon: b.lon, key: b.key, title: b.tag, card: () => card(b), flies: true, up: b.up }))];
      if (!fly.length) return;
      const rows = Math.ceil(fly.length / COLS), px = new Uint8Array(COLS * FW * rows * FH * 4).fill(255);
      fly.forEach((b, i) => { const f = b.field && b.field.length >= FW * FH * 6 ? hexField(b.field) : field(b.id), cx = (i % COLS) * FW, cy = Math.floor(i / COLS) * FH; for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const o = ((cy + y) * COLS * FW + cx + x) * 4, s = (y * FW + x) * 3; px[o] = f[s]; px[o + 1] = f[s + 1]; px[o + 2] = f[s + 2]; } b.cell = [i % COLS, Math.floor(i / COLS)]; });
      tex = new T.DataTexture(px, COLS * FW, rows * FH, T.RGBAFormat); tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
      geo = new T.InstancedBufferGeometry(); geo.setAttribute('position', wings.attributes.position); at = new T.InstancedBufferAttribute(new Float32Array(fly.length * 4), 4); at.setUsage(T.DynamicDrawUsage); look = new T.InstancedBufferAttribute(new Float32Array(fly.length * 4), 4); geo.setAttribute('iAt', at); geo.setAttribute('iLook', look); geo.instanceCount = 0;
      mesh = new T.Mesh(geo, OW.gfx.material({ vs: VS, fs: FS, side: T.DoubleSide, uniforms: { uTex: { value: tex }, uAtlas: { value: new T.Vector2(COLS, rows) } } })); mesh.frustumCulled = false; mesh.renderOrder = 9; OW.view.scene.add(mesh);
    };
    /* pages and pictures are real boards, so only the nearest few stand at a time; a page is painted when it is first needed */
    const near = () => {
      const l = bills.map(r => [G.distance(cam.lat, cam.lon, r.lat, r.lon), r]).filter(a => a[0] < 700).sort((a, b) => a[0] - b[0]).slice(0, 26).map(a => a[1]), pg = [], bd = [];
      for (const r of l) { if (r.wide) { bd.push(r); continue; } const u = urls.get(r.key); if (u === undefined) { urls.set(r.key, ''); page(r.it, r.small).then(v => { if (on.live) urls.set(r.key, v || null); else if (v) URL.revokeObjectURL(v); }); } else if (u) pg.push({ ...r, url: u }); }
      boards.set(bd); pages.set(pg); shown = bd.length + pg.length;
    };
    on.off(() => { if (mesh) { OW.view.scene.remove(mesh); geo.dispose(); tex.dispose(); } });
    /* every frame: the near ones as butterflies; twice a second: all of them as signs you can click from any height.
       Among houses they keep above the roofs: a few at a time, each looks for the highest roof just around it. */
    let tick = 9, called = null, turn = 0, chase = null, slow = 0; const a = [0, 0, 0], AROUND = [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]];
    on.frame(dt => {
      slow += dt; if (slow > 1) { slow = 0; if (bills.length) near(); }
      if (!fly.length) return; const now = Date.now(), here = on.get('where') === 'here'; let n = 0;
      if (chase && !cam.flight) { const want = 30 + chase.b.up; chase.calm = OW.world.stats && OW.world.stats.waiting ? 0 : chase.calm + dt; if ((chase.t += dt) > 20 || chase.calm > 2 || cam.mode !== 'fly') chase = null; else if (Math.abs(cam.agl - want) > 0.3) { cam.h += (cam.ground + want - cam.h) * Math.min(1, dt * 6); cam.agl = Math.max(0.5, cam.h - cam.ground); } }
      if (!here) called = null; else if (!called || (!cam.flight && G.distance(called[0], called[1], cam.lat, cam.lon) > 320 + cam.agl)) called = [cam.lat, cam.lon]; // called butterflies catch up when you move on
      for (const b of fly) { if (called && b.rank < WINGS) { const r = 25 + 200 * Math.sqrt(b.h1), q = G.offset(called[0], called[1], Math.cos(b.h0 * 6.283) * r, Math.sin(b.h0 * 6.283) * r); b.lat = q[0]; b.lon = q[1]; b.far = 0; } else [b.lat, b.lon, b.far] = whereNow(b, home, now, km); // only so many answer the call: a whole stream round your head would be a cloud
        if (n < WINGS * 2 && (b.rank < WINGS || !called) && Math.abs(b.lat - cam.lat) < 0.08 && Math.abs(G.wrapLon(b.lon - cam.lon)) < 0.08 / Math.max(0.1, Math.cos(cam.lat * G.D2R)) && cam.agl < 6000) { const g = OW.world.heightAt(b.lat, b.lon); if (g !== null) b.g = g; b.up += (b.roof - b.up) * Math.min(1, dt * 1.2); OW.frame.toWorld(b.lat, b.lon, (b.g ?? cam.ground) + b.up + 5 + 9 * b.h1, a); const o = n * 4, A = at.array, K = look.array; A[o] = a[0]; A[o + 1] = a[1]; A[o + 2] = a[2]; A[o + 3] = 0.8 + 0.5 * b.h0; K[o] = b.cell[0]; K[o + 1] = b.cell[1]; K[o + 2] = b.h0; K[o + 3] = 0; n++; } }
      geo.instanceCount = n; at.needsUpdate = look.needsUpdate = true; tick += dt; if (tick < 0.5) return; tick = 0;
      turn = (turn + 1) % 5; if (cam.agl < 3000) fly.forEach((b, i) => { if (i % 5 !== turn || b.g == null || Math.abs(b.lat - cam.lat) > 0.012 || Math.abs(G.wrapLon(b.lon - cam.lon)) > 0.02) return; let top = b.g; for (const [de, dn] of AROUND) { const q = de || dn ? G.offset(b.lat, b.lon, de, dn) : [b.lat, b.lon], r = OW.world.buildingAt(q[0], q[1]); if (r && r.top > top) top = r.top; } b.roof = Math.min(150, top - b.g); });
      flock.set(OW.crowd.dress(flock, fly.map(b => ({ lat: b.lat, lon: b.lon, alt: 19 + b.up, title: b.tag, sub: b.sub, star: 0.15, key: b.key, at: b.born, card: () => { const c = card(b), far = b.far > 2000 ? `${Math.round(b.far / 1000).toLocaleString('en')} km from ${home.name || 'home'}, after ${Math.max(1, Math.round((Date.now() - b.born) / DAY))} days on the wing` : ''; return { ...c, rows: [...(c.rows || []), ['Travelled', far]] }; } }))));
      const near1 = fly.map(b => [G.distance(cam.lat, cam.lon, b.lat, b.lon), b]).sort((p, q) => p[0] - q[0])[0]; on.nearest = near1[1]; on.nearD = near1[0];
    });
    /* what the row of this stream says: how much there is of each kind, and how much of it is new to you */
    let said = 9; on.frame(dt => { said += dt; if (said < 1) return; said = 0; if (!on.things) return;
      const k = stand.filter(s => s.icon !== 'note' && !/\|show$/.test(s.key)).length, pg = bills.filter(r => !r.wide).length, bd = bills.filter(r => r.wide).length, parts = [[fly.length, 'butterfly', 'butterflies'], [k, 'sign'], [pg, 'page'], [bd, 'picture']].filter(p => p[0]).map(p => `${p[0].toLocaleString('en')} ${p[0] === 1 ? p[1] : p[2] || p[1] + 's'}`);
      if (!parts.length) return; const fresh = [...stand, ...fly].filter(s => !OW.seen.has(s.key)).length; let where = '';
      if (fly.length && on.nearest) { const d = on.nearD, dir = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(G.bearing(cam.lat, cam.lon, on.nearest.lat, on.nearest.lon) / 45) % 8]; where = `. The nearest butterfly is ${d < 1500 ? 'right here' : `${d < 20000 ? (d / 1000).toFixed(1) : Math.round(d / 1000).toLocaleString('en')} km to the ${dir}`}`; }
      on.say(parts.join(', ').replace(/, ([^,]*)$/, ' and $1') + (fresh ? `, ${fresh === stand.length + fly.length ? 'all' : fresh.toLocaleString('en')} new to you` : '') + where); });
    /* The nearest one: stop a little short of it and face it, because from straight above it is out of sight.
       At the far end of a flight the ground is often still coarse and can be hundreds of metres out, so the
       height is held over the ground as it comes into focus, until that is done or you touch anything. */
    const letGo = () => { chase = null; }, TOUCH = ['pointerdown', 'wheel', 'keydown', 'touchstart'];
    for (const e of TOUCH) addEventListener(e, letGo, true); on.off(() => { for (const e of TOUCH) removeEventListener(e, letGo, true); });
    let last = null;
    on.onChange((k, v) => { if (k === 'form') { if (last) build(last); return; } if (k === 'newest' && stand.length) { const s = stand.map(q => [q.at || 0, q]).sort((a, b) => b[0] - a[0])[0][1]; return OW.go({ lat: s.lat, lon: s.lon, agl: 260, pitch: -32 }); } if (k !== 'near' || !on.nearest) return; const b = on.nearest, back = G.distance(cam.lat, cam.lon, b.lat, b.lon) > 5 ? G.bearing(b.lat, b.lon, cam.lat, cam.lon) : cam.heading + 180, q = G.offset(b.lat, b.lon, Math.sin(back * G.D2R) * 60, Math.cos(back * G.D2R) * 60); OW.go({ lat: q[0], lon: q[1], agl: 30 + b.up, heading: (back + 180) % 360, pitch: -17 }); chase = { b, t: 0, calm: 0 }; });
    on.every(def.every || 1800, async () => { last = await def.load(on); build(last); if (!last.length) on.say('Nothing in it yet', 'none'); });
  }
  const CONTROLS = () => [{ id: 'where', type: 'choice', label: 'The butterflies', value: 'far', options: [['far', 'are wherever their journey has taken them'], ['here', 'come to me']] }, { id: 'near', type: 'button', label: 'Take me to the nearest one', stop: 'Take me to the nearest one' }];
  OW.group({ id: 'streams', name: 'Streams woven in', color: '#f0c690', mark: 'learn', last: true, foot: () => foot() }); // last: it stands at the end of the list of layers
  OW.stream = def => { const d = { group: 'streams', quiet: true, licence: 'as given by its source', ...def, controls: [...(def.controls || []), ...(def.placed ? [{ id: 'newest', type: 'button', label: 'Take me to the newest one', stop: 'Take me to the newest one' }] : CONTROLS().map(c => (c.id === 'where' && def.where ? { ...c, value: def.where } : c)))], load: def.load || (async on => read(await on.text(def.url, { keep: 300 }))), start(on) { weave(on, d); } }; OW.layer(d); return d; };
  OW.weave = { read, field, hash, FORMS };


  /* ---------------------------------------------------------------- ways to weave something in
     A way is one kind of place that things can come from. It knows how to read what somebody typed (norm), how to
     fetch the things (load) and what to call the result. Every one of these answers a browser directly and asks for
     no key and no sign-in, so the page stays plain files.
       placed:  every thing has a spot on Earth, so there are no butterflies
       travels: the stream can be named in an address and sent to somebody (a file cannot)                          */
  const HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i, bad = m => { throw new Error('say:' + m); };
  const tail = (v, re) => { const m = re.exec(v.trim()); let t = m ? m[1] : v.trim(); try { t = decodeURIComponent(t); } catch (e) { /* as typed, then */ } return t.replace(/^@/, '').replace(/\/+$/, ''); };
  const plainName = (v, re, eg) => { v = tail(v, re); return /^[^\s/?#:@]{1,80}$/.test(v) ? v : bad('A name looks like ' + eg); };
  const WAYS = [
    { id: 'bsky', name: 'Posts on Bluesky', hint: 'Yours or anybody’s. Every post becomes a butterfly', ask: 'Name on Bluesky', eg: 'name.bsky.social', icon: 'note', travels: true, from: 'Bluesky',
      norm: v => { v = tail(v, /bsky\.app\/profile\/([^/?#]+)/i).toLowerCase(); if (/^[a-z0-9-]+$/.test(v)) v += '.bsky.social'; return /^did:[a-z]+:[\w.:%-]+$/.test(v) || HOST.test(v) ? v : bad('A Bluesky name looks like name.bsky.social'); },
      title: r => '@' + r, link: r => 'https://bsky.app/profile/' + r,
      load: async (on, r) => { const out = []; let cur = ''; for (let n = 0; n < 3; n++) { const j = await on.json(`https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=${encodeURIComponent(r)}&limit=100&filter=posts_no_replies${cur ? '&cursor=' + encodeURIComponent(cur) : ''}`, { keep: 600 }), l = j.feed || [];
        for (const f of l) { if (f.reason) continue; /* what they passed on from others is not theirs */ const p = f.post, rec = p.record || {}, e = p.embed || {}, im = (e.images || (e.media && e.media.images) || [])[0]; out.push({ id: p.uri, text: rec.text || '', by: p.author.displayName || p.author.handle, at: rec.createdAt || p.indexedAt, link: `https://bsky.app/profile/${p.author.handle}/post/${p.uri.split('/').pop()}`, img: im && im.thumb }); }
        cur = j.cursor; if (!cur || l.length < 100) break; } return out; } },
    { id: 'masto', name: 'Posts on Mastodon or Threads', hint: 'Any account of the open social web, by its full name', ask: 'Full name of the account', eg: '@name@mastodon.social', icon: 'note', travels: true, from: 'the open social web',
      norm: v => { v = v.trim(); const u = /^https?:\/\/([^/]+)\/(?:@|users\/)([\w.-]+)/i.exec(v), m = u ? [0, u[2], u[1]] : /^@?([\w.-]+)@([^@\s/]+)$/.exec(v), h = m && m[2].toLowerCase().replace(/^www\./, '').replace(/^threads\.com$/, 'threads.net'); return m && HOST.test(h) ? m[1] + '@' + h : bad('Give the full name, like @name@mastodon.social'); },
      title: r => '@' + r, link: r => { const [u, h] = r.split('@'); return `https://${h}/@${u}`; },
      load: async (on, r) => { const [u, h] = r.split('@'); let base = 'https://' + h, a = null;
        if (h !== 'threads.net') try { a = await on.json(`${base}/api/v1/accounts/lookup?acct=${encodeURIComponent(u)}`, { keep: 86400, tries: 1, timeout: 12000 }); } catch (e) { if (on.signal.aborted) throw e; }
        if (!a) { base = 'https://mastodon.social'; a = await on.json(`${base}/api/v1/accounts/lookup?acct=${encodeURIComponent(r)}`, { keep: 86400, tries: 1 }); } // a server that does not speak Mastodon's language (Threads, for one) is asked through a big one that follows it
        const out = []; let max = ''; for (let n = 0; n < 4; n++) { const l = await on.json(`${base}/api/v1/accounts/${a.id}/statuses?limit=40&exclude_replies=true&exclude_reblogs=true${max ? '&max_id=' + max : ''}`, { keep: 600 }); for (const s of l) { const m = (s.media_attachments || [])[0]; out.push({ id: s.uri || s.url, text: H.plain(s.content), by: a.display_name || a.username, at: s.created_at, link: s.url || s.uri, img: m && m.preview_url }); } if (l.length < 40) break; max = l[l.length - 1].id; } return out; } },
    { id: 'inat', name: 'Nature recorded on iNaturalist', hint: 'Every plant and animal, where it was met', ask: 'Name on iNaturalist', eg: 'name', icon: 'leaf', placed: true, travels: true, from: 'iNaturalist',
      norm: v => plainName(v, /inaturalist\.org\/(?:people|observations\?[^#]*user_id=)([^/?#&]+)/i, 'the one in your iNaturalist address'), title: r => r + ' on iNaturalist', link: r => 'https://www.inaturalist.org/people/' + encodeURIComponent(r),
      load: async (on, r) => { const out = []; for (let page = 1; page <= 2; page++) { const j = await on.json(`https://api.inaturalist.org/v1/observations?user_login=${encodeURIComponent(r)}&per_page=200&page=${page}&order_by=observed_on&fields=${H.INAT}`, { keep: 3600 }), l = j.results || [];
        for (const o of l) { const [la, lo] = String(o.location || '').split(',').map(Number), t = o.taxon || {}, ph = (o.photos || [])[0], nm = t.preferred_common_name || o.species_guess || t.name || 'Something alive'; out.push({ id: 'inat' + o.id, title: nm, text: t.name && t.name !== nm ? t.name : '', by: r, at: o.observed_on, link: o.uri, img: ph && ph.url.replace('square', 'medium'), lat: la, lon: lo, credit: (ph && ph.attribution) || 'iNaturalist' }); }
        if (l.length < 200) break; } return out; } },
    { id: 'commons', name: 'Photos given to Wikimedia Commons', hint: 'Those that carry a place stand there, the others fly', ask: 'User name on Wikimedia Commons', eg: 'Name', icon: 'photo', travels: true, from: 'Wikimedia Commons',
      norm: v => plainName(v.replace(/^User:/i, ''), /commons\.wikimedia\.org\/wiki\/(?:User:|Special:ListFiles\/)([^/?#]+)/i, 'the one on your user page').replace(/_/g, ' '), title: r => r + ' on Wikimedia Commons', link: r => 'https://commons.wikimedia.org/wiki/Special:ListFiles/' + encodeURIComponent(r.replace(/ /g, '_')),
      load: async (on, r) => { const out = []; let more = ''; // fifty at a time: more than that, and the answer leaves out the pictures of some
        for (let n = 0; n < 4; n++) { const j = await on.json(`https://commons.wikimedia.org/w/api.php?action=query&generator=allimages&gaiuser=${encodeURIComponent(r)}&gaisort=timestamp&gaidir=descending&gailimit=50&prop=coordinates%7Cimageinfo&coprimary=primary&colimit=max&iiprop=url%7Ctimestamp%7Cextmetadata&iiextmetadatafilter=LicenseShortName%7CImageDescription&iiurlwidth=640&format=json&formatversion=2&origin=*${more}`, { keep: 3600 });
          for (const p of (j.query && j.query.pages) || []) { const ii = (p.imageinfo || [])[0], c = (p.coordinates || [])[0]; if (!ii) continue; const m = ii.extmetadata || {}; out.push({ id: 'c' + p.pageid, title: p.title.replace(/^File:/, '').replace(/\.\w+$/, '').replace(/_/g, ' ').trim(), text: H.short(H.plain(m.ImageDescription && m.ImageDescription.value), 500), by: r, at: ii.timestamp, link: ii.descriptionurl, img: ii.thumburl, lat: c && c.lat, lon: c && c.lon, credit: `${r}, ${(m.LicenseShortName && m.LicenseShortName.value) || 'licence on the file page'}, via Wikimedia Commons` }); }
          if (!j.continue || !j.continue.gaicontinue) break; more = '&gaicontinue=' + encodeURIComponent(j.continue.gaicontinue) + '&continue=' + encodeURIComponent(j.continue.continue || ''); }
        return out.sort((x, y) => (x.at < y.at ? 1 : -1)); } },
    { id: 'osm', name: 'Places mapped in OpenStreetMap', hint: 'A sign wherever somebody improved the map', ask: 'Name in OpenStreetMap', eg: 'Name', icon: 'edit', placed: true, travels: true, from: 'OpenStreetMap',
      norm: v => { v = tail(v, /openstreetmap\.org\/user\/([^/?#]+)/i); return /^[^/?#]{1,255}$/.test(v) ? v : bad('A name looks like the one on your OpenStreetMap page'); }, title: r => r + ' mapping the world', link: r => 'https://www.openstreetmap.org/user/' + encodeURIComponent(r),
      load: async (on, r) => { const j = await on.json(`https://api.openstreetmap.org/api/0.6/changesets.json?display_name=${encodeURIComponent(r)}&limit=100`, { keep: 3600 });
        return (j.changesets || []).map(c => { const small = isFinite(c.min_lat) && c.max_lon - c.min_lon < 0.6 && c.max_lat - c.min_lat < 0.6, t = c.tags || {}; return { id: 'cs' + c.id, title: t.comment || 'A change to the map', text: `${(c.changes_count || 0).toLocaleString('en')} things changed${t.created_by ? ', with ' + t.created_by.split(/[ /]/)[0] : ''}`, by: c.user, at: c.created_at, link: 'https://www.openstreetmap.org/changeset/' + c.id, lat: small ? (c.min_lat + c.max_lat) / 2 : undefined, lon: small ? (c.min_lon + c.max_lon) / 2 : undefined }; }); } }, // a change spread over half a continent has no one spot, and is left out
    { id: 'wiki', name: 'Articles worked on in Wikipedia', hint: 'Each one stands at the place it is about', ask: 'User name, with the language in front if it is not English', eg: 'Name, or cs:Name', icon: 'book', placed: true, travels: true, from: 'Wikipedia',
      norm: v => { v = v.trim(); const u = /^https?:\/\/([a-z-]+)\.wikipedia\.org\/wiki\/[^:/?#]+:([^/?#]+)/i.exec(v), m = u ? [0, u[1], decodeURIComponent(u[2])] : /^(?:([a-z]{2,3}(?:-[a-z]+)?):)?([^:/?#]{1,85})$/i.exec(v.replace(/^User:/i, '')); return m ? (m[1] || 'en').toLowerCase() + ':' + m[2].replace(/_/g, ' ').trim() : bad('Give the user name, like Name or cs:Name'); },
      title: r => r.slice(r.indexOf(':') + 1) + ' in Wikipedia', link: r => { const i = r.indexOf(':'); return `https://${r.slice(0, i)}.wikipedia.org/wiki/Special:Contributions/${encodeURIComponent(r.slice(i + 1).replace(/ /g, '_'))}`; },
      load: async (on, r) => { const i = r.indexOf(':'), lang = r.slice(0, i), user = r.slice(i + 1), api = `https://${lang}.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*&action=query`, seen = new Map(), out = [];
        const c = await on.json(`${api}&list=usercontribs&ucuser=${encodeURIComponent(user)}&uclimit=500&ucnamespace=0&ucprop=title%7Ctimestamp`, { keep: 3600 }); for (const e of (c.query && c.query.usercontribs) || []) { const s = seen.get(e.title); if (s) s.n++; else seen.set(e.title, { n: 1, at: e.timestamp }); }
        const titles = [...seen.keys()].slice(0, 300); for (let k = 0; k < titles.length; k += 50) { const j = await on.json(`${api}&prop=coordinates%7Cpageimages&coprimary=primary&colimit=max&piprop=thumbnail&pithumbsize=480&pilimit=50&titles=${encodeURIComponent(titles.slice(k, k + 50).join('|'))}`, { keep: 86400 });
          for (const p of (j.query && j.query.pages) || []) { const q = seen.get(p.title), g = (p.coordinates || [])[0]; if (q && g) out.push({ id: lang + p.pageid, title: p.title, text: `Worked on ${q.n === 1 ? 'once' : q.n + ' times'} by ${user}`, by: user, at: q.at, link: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`, img: p.thumbnail && p.thumbnail.source, lat: g.lat, lon: g.lon, credit: 'Wikipedia, CC BY-SA 4.0' }); } }
        return out; } },
    { id: 'listen', name: 'Music listened to, by ListenBrainz', hint: 'The open diary of listening, which Spotify and others can write into. Every song becomes a butterfly', ask: 'Name on ListenBrainz', eg: 'name', icon: 'radio', travels: true, from: 'ListenBrainz',
      norm: v => plainName(v, /listenbrainz\.org\/user\/([^/?#]+)/i, 'the one in your ListenBrainz address'), title: r => 'What ' + r + ' listens to', link: r => `https://listenbrainz.org/user/${encodeURIComponent(r)}/`,
      load: async (on, r) => { const j = await on.json(`https://api.listenbrainz.org/1/user/${encodeURIComponent(r)}/listens?count=100`, { keep: 600 }); return ((j.payload && j.payload.listens) || []).map(l => { const m = l.track_metadata || {}, x = m.additional_info || {}; return { id: 'lb' + l.listened_at + (m.track_name || ''), title: m.track_name || 'A song', text: [m.artist_name, m.release_name].filter(Boolean).join(', '), by: r, at: new Date(l.listened_at * 1000).toISOString(), link: /^https:/.test(x.origin_url || '') ? x.origin_url : `https://listenbrainz.org/user/${encodeURIComponent(r)}/` }; }); } },
    { id: 'github', name: 'Work done in the open on GitHub', hint: 'What somebody pushed, opened and released lately', ask: 'Name on GitHub', eg: 'name', icon: 'sign', travels: true, from: 'GitHub',
      norm: v => { v = tail(v, /github\.com\/([^/?#]+)/i); return /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(v) ? v : bad('A GitHub name has letters, digits and hyphens only'); }, title: r => r + ' on GitHub', link: r => 'https://github.com/' + r,
      load: async (on, r) => { const l = await on.json(`https://api.github.com/users/${encodeURIComponent(r)}/events/public?per_page=100`, { keep: 1800 }), did = (a, what, repo) => `${a === 'opened' ? 'Opened' : a === 'closed' ? 'Closed' : 'Worked on'} ${what} in ${repo}`;
        const say = e => { const p = e.payload || {}, n = e.repo.name; return e.type === 'PushEvent' ? ['Pushed to ' + n, ''] : e.type === 'PullRequestEvent' ? [did(p.action, 'a pull request', n), (p.pull_request || {}).title] : e.type === 'IssuesEvent' ? [did(p.action, 'an issue', n), (p.issue || {}).title] : e.type === 'IssueCommentEvent' ? ['Commented in ' + n, (p.comment || {}).body] : e.type === 'CreateEvent' ? [p.ref_type === 'repository' ? 'Created ' + n : `Created a ${p.ref_type} in ${n}`, p.description] : e.type === 'ReleaseEvent' ? [`Released ${(p.release || {}).name || (p.release || {}).tag_name || 'a version'} of ${n}`, ''] : e.type === 'WatchEvent' ? ['Starred ' + n, ''] : e.type === 'ForkEvent' ? ['Forked ' + n, ''] : e.type === 'PublicEvent' ? ['Opened ' + n + ' to everyone', ''] : null; };
        return l.map(e => { const s = say(e); return s && { id: 'gh' + e.id, title: s[0], text: H.short(H.plain(s[1] || ''), 400), by: e.actor.login, at: e.created_at, link: 'https://github.com/' + e.repo.name }; }).filter(Boolean); } },
    { id: 'feed', name: 'A feed or a table on the web', hint: 'A blog, a podcast, a newsletter, a Google Sheet published to the web: RSS, Atom, JSON, CSV, GeoJSON or GPX', ask: 'Its address', eg: 'https://', url: true, icon: 'star', travels: true, from: null,
      norm: v => (/^https:\/\/[^\s]+\.[^\s]+$/.test(v.trim()) ? v.trim() : bad('Give an address that starts with https://')), title: r => r.replace(/^https?:\/\/(www\.)?/, '').split(/[?#]/)[0].replace(/\/$/, ''), link: r => r,
      load: async (on, r) => read(await on.text(r, { keep: 300 })) },
    { id: 'model', name: 'A 3D model', hint: 'An installation, a house on its plot, something you made: a .glb file on the web. It is set down where you are looking and can be given a little life. A file from this computer works too: the last way in this list', ask: 'Address of the .glb file', eg: 'https://…/model.glb', url: true, icon: 'star', placed: true, travels: true, model: true, from: null,
      norm: v => (/^https:\/\/[^\s]+\.glb(\?[^\s]*)?$/i.test(v.trim()) ? v.trim() : bad('Give the address of a .glb file. It starts with https:// and ends with .glb')), title: r => { try { return decodeURIComponent(r.split(/[?#]/)[0].split('/').pop().replace(/\.glb$/i, '')) || 'A model'; } catch (e) { return 'A model'; } }, link: r => r, load: async () => [] },
    { id: 'marks', name: 'A note, left right here', hint: 'A few words set down at the spot you are looking at', write: true, icon: 'pin', placed: true, from: 'You', title: () => 'Notes I left', link: () => '#',
      load: async (on, r, s) => (s.items || []).map(i => ({ ...i })) },
    { id: 'file', name: 'A file from this computer', hint: 'A walk you recorded, a table, a list, a text, a 3D model (.glb). Also the copy of your own data that Instagram, Facebook, TikTok, LinkedIn and Spotify hand out on request', pick: true, icon: 'star', from: 'Your own file', title: () => 'My file', link: () => '#',
      load: async (on, r, s) => read(s.text || '') },
  ];
  const WAY = Object.fromEntries(WAYS.map(w => [w.id, w]));
  const tidy = l => { const seen = new Set(); return (l || []).filter(i => i && (i.text || i.title || i.track || i.img) && !seen.has(i.id) && seen.add(i.id)).slice(0, 4000); };
  const settle = (w, l) => (w.placed ? l.filter(i => isFinite(i.lat) && isFinite(i.lon) && Math.abs(i.lat) <= 90 && (i.lat || i.lon)) : l);
  const from = (w, ref) => (w.from === null ? new URL(ref).hostname : w.from);

  /* A wish in plain words -> how a stream is shown. Nothing clever: it listens for a few words, in English and a little Czech.
     With an AI connected (js/guide.js) a wish it does not understand is passed on to that. */
  const WISH = [['boards', /exhibit|galler|picture|photo|image|board|frame|poster|výstav|obraz|fotk/i, 'an exhibition of its pictures'], ['pages', /\bpage|letter|\bread|\btext|document|sheet|paper|dopis|strán|číst/i, 'pages you can walk up to and read'], ['signs', /\bsign|\bpin|marker|\bstand|\bstay|fixed|\bstill\b|in a (ring|circle)|značk|cedul/i, 'signs standing where it was woven in'], ['fly', /butterfl|\bfly|flying|travel|wander|motýl|letí/i, 'butterflies that travel']];
  function wish(text) {
    const t = String(text || ''), f = WISH.find(w => w[1].test(t)), where = /come to me|around me|follow me|with me|near me|ke mně|kolem mě/i.test(t) ? 'here' : null, vis = /\bpublic|every(one|body)|all (to )?see|veřejn/i.test(t) ? 'all' : /\bprivate|only me|just me|soukrom/i.test(t) ? 'me' : null;
    return { form: f ? f[0] : null, where, vis, said: [f && f[2], where && 'the butterflies come to you', vis === 'all' && 'open to every visitor', vis === 'me' && 'yours alone'].filter(Boolean).join(', ') };
  }

  /* ---------------------------------------------------------------- what people wove in
     Whoever is signed in can weave (js/me.js). A stream is kept on the shelf of their account, private (they alone
     can read it) or public (every visitor finds it in the list, with their name beside it), and that can be changed
     at any time. A file from the computer is the one exception: it is sent nowhere, so it stays in the browser it was
     chosen in, as do streams woven in before there were accounts. */
  const me = OW.me, KEY = 'openworld.streams', BY = 'openworld.by', mem = new Map(), docs = new Map(); // docs: what the shelf holds, by the name of its switch; mem: what is too big to keep
  const local = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]').map(s => (s.kind ? s : { ...s, kind: s.url ? 'feed' : 'file', ref: s.url || '' })); } catch (e) { return []; } }, keepLocal = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); return true; } catch (e) { return false; } };
  const cur = id => docs.get(id) || local().find(s => s.id === id) || mem.get(id) || {};
  const byName = () => { let n = ''; try { n = localStorage.getItem(BY) || ''; } catch (e) { /* then the name Google gave */ } return H.short(n || (me.user && me.user.name) || 'A weaver', 40); };
  const here = () => ({ lat: +cam.lat.toFixed(5), lon: +cam.lon.toFixed(5), name: OW.here.city || OW.here.country || 'where it was let go' });
  const show = d => { if (OW.ui && OW.ui.addLayer) OW.ui.addLayer(d); return d; };
  const drop = id => { L.turnOff(id); const d = L.byId.get(id); if (d) { L.byId.delete(id); L.list.splice(L.list.indexOf(d), 1); } mem.delete(id); if (OW.ui && OW.ui.dropLayer) OW.ui.dropLayer(id); };
  const FORM = v => ({ id: 'form', type: 'choice', label: 'Shown as', value: FORMS.some(f => f[0] === v) ? v : 'auto', options: FORMS }), AMBIENT = {}, ambient = new Map(); // ambient: the public notes of other people, which all stand in the world as one layer
  const VIS = [['me', 'only me'], ['all', 'every visitor']], FORGET = { id: 'forget', type: 'button', label: 'Take this stream out again', stop: 'Take this stream out again' };
  /* a stream from the shelf: your own, with the means to change it, or a public one of somebody else */
  const shelf = s => { const w = WAY[s.kind]; if (!w || w.pick || typeof s.ref !== 'string' || typeof s.name !== 'string') return null; let ref = s.ref; try { if (w.norm) ref = w.norm(s.ref); } catch (e) { return null; } // whatever is written on the shelf is read with the same care as what somebody types
    const id = 'w' + s.id, own = !!me.user && s.owner === me.user.uid, who = H.short(s.by || 'a visitor', 40), src = w.write ? (own ? 'You' : who) : from(w, ref), form = (s.home || {}).form; docs.set(id, s);
    if (w.write && !own) { ambient.set(s.id, s); return AMBIENT; }
    if (w.model) return OW.model.stream({ id, name: H.short(s.name, 60), own, who: s.owner, by: own ? '' : who, ref, home: s.home || {}, at: s.at, bytes: on => on.buffer(ref, { keep: 86400, timeout: 60000 }), save: p => { const q = docs.get(id); if (q) { q.home = { ...(q.home || {}), ...p }; keep(q).catch(() => { if (OW.ui) OW.ui.note(id, 'That could not be saved. Try again in a moment', 'warn'); }); } }, about: `A 3D model, read from ${src}.` + (own ? '' : ` Set down by ${who}.`), source: [src, ref], tag: own ? () => (cur(id).public ? 'public' : 'private') : () => 'by ' + H.short(who, 18), shared: () => !!cur(id).public, report: own ? null : ['Something wrong with it? Tell the keeper', tell(s.name, s.id)], extra: own ? [{ id: 'vis', type: 'choice', label: 'Who may see it', value: s.public ? 'all' : 'me', options: VIS }, FORGET] : [] });
    return OW.stream({ id, name: H.short(s.name, 60), own, who: s.owner, form: own ? undefined : form, kind: w.id, ref, icon: w.icon, placed: w.placed, home: s.home && isFinite(s.home.lat) && isFinite(s.home.lon) ? { lat: +s.home.lat, lon: +s.home.lon, name: H.short(s.home.name || '', 40) } : undefined, where: own ? 'here' : undefined, source: [src, w.link(ref)], licence: w.write ? (own ? 'yours' : 'theirs') : 'as its source gives it',
      about: (w.write ? (own ? 'Notes you set down in the world.' : 'Notes set down in the world.') : `${w.name}: ${w.title(ref)}. Your browser reads it from ${src}.`) + (own ? '' : ` Woven in by ${who}.`),
      tag: own ? () => (cur(id).public ? 'public' : 'private') : () => 'by ' + H.short(who, 18), shared: () => !!cur(id).public, load: async on => settle(w, tidy(await w.load(on, ref, cur(id)))),
      controls: own ? [...(w.write ? [] : [FORM(form)]), { id: 'vis', type: 'choice', label: 'Who may see it', value: s.public ? 'all' : 'me', options: VIS }, FORGET] : [{ id: 'report', type: 'button', label: 'Something wrong with it? Tell the keeper', stop: 'Something wrong with it? Tell the keeper' }] }); };
  /* a stream that lives in this browser only: a file, or one from before there were accounts */
  const mine = s => { if (s.kind === 'model') return OW.model.stream({ id: s.id, name: s.name, own: true, home: s.home || {}, at: s.at, bytes: async () => { const b = await OW.net.recall('mine:' + s.id, 1e10); if (!b) throw new Error('say:This model was kept in this browser, and the browser has cleared it. Choose the file again'); return b; }, save: p => { const l = local(), q = l.find(x => x.id === s.id); if (q) { q.home = { ...(q.home || {}), ...p }; keepLocal(l); } }, about: 'Your file. It is kept in this browser only and sent nowhere.', source: ['Your own file', '#'], tag: () => 'this browser', shared: () => false, extra: [FORGET] });
    const w = WAY[s.kind] || WAY.feed, src = from(w, s.ref); return OW.stream({ id: s.id, name: s.name, own: true, kind: w.id, ref: s.ref, icon: w.icon, placed: w.placed, home: s.home, where: 'here', source: [src, w.link(s.ref)], licence: w.travels ? 'as its source gives it' : 'yours',
    about: w.pick ? 'Your file. It is kept in this browser only and sent nowhere.' : `${w.name}${w.travels ? ': ' + w.title(s.ref) : ''}. Kept in this browser only.`, tag: () => 'this browser', shared: () => false, load: async on => settle(w, tidy(await w.load(on, s.ref, cur(s.id)))), controls: [FORM(s.form), FORGET] }); };
  /* a stream the world itself offers to every visitor: one line in layers/streams.js */
  const listed = o => { const w = WAY[o.kind]; if (!w || !w.travels) return null; const ref = w.norm(o.ref); return OW.stream({ id: o.id || 'l' + Math.round(hash(w.id + '/' + ref) * 1e9).toString(36), name: o.name || w.title(ref), kind: w.id, ref, icon: w.icon, placed: w.placed, home: o.home, where: o.where, go: o.go, source: [from(w, ref), w.link(ref)], licence: o.licence || 'as its source gives it', about: o.about || `${w.name}: ${w.title(ref)}.`, load: async on => settle(w, tidy(await w.load(on, ref, {}))) }); };

  /* the shelf is read when the page opens (the public streams, for everybody) and whenever somebody signs in or out */
  const asked = new Set((((/[#&]on=([\w,-]*)/.exec(location.hash)) || [])[1] || '').split(',')), whenUp = fn => { if (OW.view && OW.view.settled) fn(); else setTimeout(() => whenUp(fn), 600); }; // a public stream named in an address is switched on once the shelf has answered
  let again = 0; const renote = () => { clearTimeout(again); again = setTimeout(() => { if (L.running.has('left')) { L.turnOff('left'); L.turnOn('left'); } }, 400); }; // the notes of other people have changed: set them down afresh
  const put = s => { const id = 'w' + s.id, was = L.running.has(id); if (L.byId.has(id)) drop(id); if (ambient.delete(s.id)) renote(); const d = shelf(s); if (d === AMBIENT) { renote(); return null; } if (!d) { docs.delete(id); return null; } show(d); if (was || asked.delete(id)) whenUp(() => L.turnOn(id)); return d; };
  const old = (a, b) => (a.at || 0) - (b.at || 0);
  async function stock() { if (!me || !OW.firebase) return; try { for (const s of (await me.db.public()).sort(old)) if (!docs.has('w' + s.id)) put(s); } catch (e) { console.info('[streams] the public shelf did not answer:', e.message || e); } }
  let who = null;
  let footSay = () => {}; // the line under the button in the list of layers; set once that list is built
  if (me) me.watch(async u => { const now = u ? u.uid : null; if (now === who) return; who = now; footSay('', 'none');
    for (const [id, s] of [...docs]) { if (s.public) put(s); else { drop(id); docs.delete(id); if (ambient.delete(s.id)) renote(); } } // what was private leaves with whoever signs out; what is public stays, as anybody's
    if (u) try { for (const s of (await me.db.mine()).sort(old)) { const d = put(s); if (d && s.kind === 'marks') whenUp(() => L.turnOn(d.id)); } /* your own notes stand in your world without being asked for, as other people's public ones do */ } catch (e) { console.info('[streams] your shelf did not answer:', e.message || e); }
    if (OW.ui && OW.ui.who) OW.ui.who(); });
  const keep = s => { const { id, ...d } = s; return me.db.put(id, d); };

  /* weave one in. It is read first, so a wrong name is told at once and nothing empty is kept */
  async function take(w, input, { vis = 'me', name: n0, text, item, form, where } = {}) {
    if (!me || !me.user) throw new Error('say:Sign in first');
    const ref = w.norm ? w.norm(input || '') : '', probe = { signal: new AbortController().signal, json: (u, o) => OW.net.json(u, o), text: (u, o) => OW.net.text(u, o) };
    const twin = w.travels && [...docs].find(([, s]) => s.owner === me.user.uid && s.kind === w.id && s.ref === ref); if (twin) { L.turnOn(twin[0]); if (OW.ui && OW.ui.show) OW.ui.show(twin[0]); return 'That one is woven in already. It is switched on now'; }
    const s = { id: w.pick ? 'my' + Math.round(hash(n0 + Date.now()) * 1e9).toString(36) : me.newId(), kind: w.id, ref, name: H.short(n0 || w.title(ref), 42), at: Date.now(), home: here() }; if (form && form !== 'auto') { if (w.pick) s.form = form; else s.home.form = form; }
    if (w.pick) s.text = text; else Object.assign(s, { owner: me.user.uid, by: byName(), public: vis === 'all' }); if (w.write) s.items = [item];
    if (w.model) { room(); s.home = spot(); OW.model.check(await OW.net.buffer(ref, { keep: 86400, timeout: 60000 })); await keep(s); const m = put(s); L.turnOn(m.id); if (OW.ui && OW.ui.show) OW.ui.show(m.id); return 'Set down where you were looking. Its size, the way it faces and its life are set where it is switched on and off'; }
    const items = settle(w, tidy(await w.load(probe, ref, s))); if (!items.length) throw new Error('empty');
    let d, kept = true; if (w.pick) { kept = text.length < 900000 && keepLocal([...local(), s]); if (!kept) mem.set(s.id, s); d = show(mine(s)); } else { await keep(s); d = put(s); }
    if (where) for (const c of d.controls) if (c.id === 'where') c.value = where;
    L.turnOn(d.id); if (OW.ui && OW.ui.show) OW.ui.show(d.id);
    const p = !w.write && items.find(i => isFinite(i.lat) && isFinite(i.lon)); if (p) OW.go({ lat: p.lat, lon: p.lon, agl: 600, pitch: -35 });
    const one1 = items.length === 1 && items[0].doc; return (one1 ? 'One text woven in. It stands as a page where you were, for you to walk up to' : `${items.length.toLocaleString('en')} ${items.length === 1 ? 'thing' : 'things'} woven in`) + (kept ? '' : '. Too big to keep: it will be gone when you close the page');
  }
  /* a model: the spot in the middle of the picture, facing the way you look; and no more of them than the plan holds */
  const spot = () => { const p = OW.view.pick(innerWidth / 2, innerHeight / 2), at = p && p.dist < 2000 ? p : cam; return { lat: +at.lat.toFixed(6), lon: +at.lon.toFixed(6), name: OW.here.city || OW.here.country || '', turn: Math.round(cam.heading / 5) * 5 % 360 }; };
  const room = () => { const n = [...docs.values()].filter(x => x.owner === me.user.uid && x.kind === 'model').length + local().filter(x => x.kind === 'model').length; if (OW.plan && n >= OW.plan.limit('models')) bad(`You have ${n} models here, which is as many as your plan holds. Take one out first`); };
  async function takeFile(x) { if (!me || !me.user) throw new Error('say:Sign in first'); if (x.size > 40e6) bad('That file is larger than 40 MB. Thin the model out first'); room(); const buf = await x.arrayBuffer(); OW.model.check(buf); const s = { id: 'my' + Math.round(hash(x.name + Date.now()) * 1e9).toString(36), kind: 'model', ref: '', name: H.short(x.name.replace(/\.\w+$/, ''), 42), at: Date.now(), home: spot() }; OW.net.remember('mine:' + s.id, buf); if (!keepLocal([...local(), s])) bad('This browser will not keep it'); const d = show(mine(s)); L.turnOn(d.id); if (OW.ui && OW.ui.show) OW.ui.show(d.id); return 'Set down where you were looking. It is kept in this browser only'; }
  /* a note, set down at the spot in the middle of the picture; from high up, right below you */
  const notes = () => (me && me.user ? [...docs].find(([, s]) => s.owner === me.user.uid && s.kind === 'marks') : null);
  async function leave(text, link, vis) {
    const p = OW.view.pick(innerWidth / 2, innerHeight / 2), at = p && p.dist < 900 ? p : cam, it = { id: 'n' + Date.now().toString(36), text: H.short(text.trim(), 600), lat: +at.lat.toFixed(6), lon: +at.lon.toFixed(6), at: new Date().toISOString() }; if (/^https:\/\/\S+$/.test((link || '').trim())) it.link = link.trim();
    const have = notes(); if (!have) { await take(WAY.marks, '', { item: it, vis }); return 'Set down. It stands where you were looking'; }
    const [id, s] = have, next = { ...s, items: [...(s.items || []), it].slice(-300) }; await keep(next); docs.set(id, next); L.turnOff(id); L.turnOn(id); if (OW.ui && OW.ui.show) OW.ui.show(id);
    return `Set down. ${next.items.length} notes of yours stand in the world`;
  }
  const forget = async id => { const s = docs.get(id); if (s) { try { await me.db.drop(s.id); } catch (e) { if (OW.ui) OW.ui.note(id, 'That could not be taken out just now. Try again in a moment', 'warn'); return; } docs.delete(id); } else { keepLocal(local().filter(q => q.id !== id)); OW.net.remember('mine:' + id, null); } drop(id); footSay('', 'none'); };
  L.forget = forget;
  const see = async (id, v) => { const s = docs.get(id); if (!s) return; const was = s.public; s.public = v === 'all'; set(id, 'vis', v); if (OW.ui) OW.ui.row(id); try { await keep(s); } catch (e) { s.public = was; set(id, 'vis', was ? 'all' : 'me'); if (OW.ui) { OW.ui.row(id); OW.ui.note(id, 'That could not be saved. Try again in a moment', 'warn'); } } };
  const reform = async (id, v) => { const s = docs.get(id); if (s) { const was = (s.home || {}).form; s.home = { ...(s.home || {}), form: v }; try { await keep(s); } catch (e) { s.home.form = was; if (OW.ui) OW.ui.note(id, 'That could not be saved. Try again in a moment', 'warn'); } return; } const l = local(), q = l.find(x => x.id === id); if (q) { q.form = v; keepLocal(l); } else if (mem.has(id)) mem.get(id).form = v; };
  const report = d => window.open('https://github.com/ranaji10/OpenWorld/issues/new?title=' + encodeURIComponent('About a stream: ' + d.name) + '&body=' + encodeURIComponent(`Something is wrong with this stream in Open World.\n\nIts name: ${d.name}\nIts switch: ${d.id}\nWhere it comes from: ${d.kind} ${d.ref}\n\nWhat is wrong with it:\n`), '_blank', 'noopener');
  const set = L.set; L.set = (id, k, v) => { const d = L.byId.get(id); if (d && d.group === 'streams') { if (k === 'forget') return forget(id); if (k === 'vis') return see(id, v); if (k === 'report') return report(d); if (k === 'form') { set(id, k, v); return reform(id, v); } } set(id, k, v); };

  /* ---------------------------------------------------------------- the loom: signing in, choosing a way, saying who may see it */
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }, esc = H.esc;
  const why = (e, w) => { const m = String((e && e.message) || e); return m.startsWith('say:') ? m.slice(4) : m === 'empty' ? (w.placed ? 'Nothing there that carries a place' : 'Nothing there that I can read as a list') : /signed-out/.test(m) ? 'You were signed out meanwhile. Sign in again and try once more' : /HTTP 4/.test(m) ? (w.url ? 'That address refused. Is it open to everyone?' : 'Nobody of that name there, or what they keep is not open to everyone') : w.url ? 'That address does not let other pages read it. Save the file and choose it instead' : w.pick ? 'I could not read that file as a feed, a list or a table' : 'That place did not answer. Try again in a moment'; };
  const WISHBOX = '<label><span>Say how you would like it shown, if you like</span><input type="text" name="wish" maxlength="200" placeholder="as an exhibition of the pictures" autocomplete="off"></label><p class="fine" data-echo></p>';
  function loom(first, say0) {
    const d = document.getElementById('loom'), box = document.getElementById('loomIn'), put1 = p => { box.replaceChildren(p); box.scrollTop = 0; }; footSay('', 'none'); // what the last weaving said is old news now
    const signin = next => {
      const p = el('div', 'one', '<h3>Sign in to weave</h3><p>With an account, what you weave in is kept for you and follows you to every device. For each stream you decide whether it is yours alone or open to every visitor.</p><button type="button" class="act" disabled>Continue with Google</button><p class="note" data-tone="load">Fetching Google’s sign-in</p><p class="fine">Google tells this page your name and your picture. Nothing else is asked for, and nothing is ever posted for you. Your streams are kept in a database in the European Union, run on Google’s Firebase. You can delete your account here, with all of it, whenever you like.</p>'), b = p.querySelector('button'), n = p.querySelector('.note'), say = (t, tone) => { n.textContent = t; n.dataset.tone = tone || ''; };
      if (!me || !me.can) say('Signing in works on the website only: ranaji10.github.io/OpenWorld', 'warn'); else me.load().then(() => { if (me.user) return next(); b.disabled = false; say('', 'none'); }, e => say(me.why(e), 'warn'));
      b.onclick = () => { say('Waiting for Google’s window', 'load'); me.signIn().then(async () => { if (OW.guide && (await OW.guide.due().catch(() => false))) { d.close(); OW.guide.open(); } else next(); }, e => say(me.why(e), 'warn')); }; put1(p); // somebody new is welcomed first (js/guide.js)
    };
    const account = () => {
      if (!me || !me.user) return signin(account); const n = [...docs.values()].filter(s => s.owner === me.user.uid).length;
      const p = el('div', 'one', `<h3>${esc(me.user.name)}</h3><p>You are signed in with Google. ${n ? (n === 1 ? 'One stream of yours is' : n + ' streams of yours are') + ' kept here. You find them under Layers, in <em>Streams woven in</em>.' : 'Nothing of yours is woven in yet.'}</p><div class="pair"><button type="button" class="act" data-a="weave">Weave something in</button><button type="button" class="act" data-a="can">What you can do here</button><button type="button" class="act" data-a="out">Sign out</button></div><p class="note" data-tone="none"></p><p class="fine">To leave for good: <button type="button" class="quiet" data-a="gone">delete my account and all I wove in</button></p>`), note = p.querySelector('.note'), say = (t, tone) => { note.textContent = t; note.dataset.tone = tone || ''; };
      p.querySelector('[data-a=weave]').onclick = ways; p.querySelector('[data-a=can]').onclick = () => { d.close(); OW.guide.open(1); }; p.querySelector('[data-a=out]').onclick = () => me.signOut().then(() => d.close(), e => say(me.why(e), 'warn'));
      const gone = p.querySelector('[data-a=gone]'); gone.onclick = async () => { if (!gone.dataset.sure) { gone.dataset.sure = 1; gone.textContent = 'yes, delete it all. This cannot be undone'; return; } say('Deleting', 'load'); try { for (const [id, s] of [...docs]) if (s.owner === me.user.uid) { await me.db.drop(s.id); docs.delete(id); drop(id); } await me.self.drop(); await me.remove(); d.close(); } catch (e) { say('That did not go through. Sign in afresh and try again', 'warn'); } };
      put1(p);
    };
    const all = () => put1(el('div', 'ways', '<p class="lead">Whatever has a public address can live in this world. What carries a place is set down there. A text becomes a page you can walk up to, pictures become an exhibition, and everything else becomes a butterfly that hatches where you stand and then travels.</p>'));
    const ways = () => { all(); const box2 = box.firstChild; for (const w of WAYS) { const b = el('button', 'way', `<b>${esc(w.name)}</b><i>${esc(w.hint)}</i>`); b.type = 'button'; b.onclick = () => one(w); box2.append(b); } box2.append(el('p', 'fine', 'Instagram, Facebook, TikTok, LinkedIn and Spotify let a page read what you posted there only after they have approved the page, and this one is not approved by any of them yet. They must hand you a copy of your own data when you ask, and the files in that copy can be woven in as <em>A file from this computer</em>.')); };
    const one = w => {
      const f = el('form', 'one'), have = w.write && notes(), who = w.pick ? '<p class="fine">A file is private: it stays in this browser and is sent nowhere. To show it to others, put it on the web and weave in its address.</p>' : have ? `<p class="fine">Your notes are ${have[1].public ? 'public: every visitor can read them' : 'private: only you see them'}. You change that where the stream is switched on and off.</p>` : `<fieldset><legend>Who may see it?</legend><label><input type="radio" name="vis" value="me" checked><span><b>Private</b>Only you, on any device you sign in on.</span></label><label><input type="radio" name="vis" value="all"><span><b>Public</b>Every visitor finds it in the list of streams, with your name beside it.</span></label><label class="as"><span>Your name beside it</span><input type="text" name="by" maxlength="40" value="${esc(byName())}" autocomplete="off"></label><p class="fine">You can change this at any time, where the stream is switched on and off.</p></fieldset>`;
      f.innerHTML = `<button type="button" class="quiet">All the ways</button><h3>${esc(w.name)}</h3><p>${esc(w.hint)}.</p>` + (w.pick ? WISHBOX + '<label class="act">Choose the file<input type="file" hidden accept=".json,.geojson,.csv,.tsv,.xml,.rss,.atom,.gpx,.txt,.md,.markdown,.text,.glb"></label>' : w.write ? '<label><span>What should it say?</span><textarea rows="3" maxlength="600" required></textarea></label><label><span>A link, if you like</span><input type="url" name="link" placeholder="https://" autocomplete="off"></label>' : `<label><span>${esc(w.ask)}</span><input type="${w.url ? 'url' : 'text'}" name="ref" placeholder="${esc(w.eg)}" autocomplete="off" autocapitalize="off" spellcheck="false" required></label>` + WISHBOX) + who + '<p class="note" data-tone="none"></p>' + (w.pick ? '' : `<button type="submit" class="act">${w.write ? 'Set it down' : 'Weave it in'}</button>`);
      const say = (t, tone) => { const n = f.querySelector('.note'); n.textContent = t; n.dataset.tone = tone || ''; }, vis = () => (f.querySelector('input[name=vis]:checked') || {}).value || 'me', q = n => f.querySelector(`[name=${n}]`);
      const run = job => { const by = q('by'); if (by && by.value.trim()) try { localStorage.setItem(BY, by.value.trim()); } catch (e) { /* then the name Google gave */ } say(w.write ? 'Setting it down' : 'Reading', 'load'); f.inert = true; job().then(m => { f.inert = false; d.close(); footSay(m); }, e => { f.inert = false; say(why(e, w), 'warn'); const i = f.querySelector('textarea, input[name=ref]'); if (i) i.focus(); }); };
      f.querySelector('.quiet').onclick = ways;
      const wi = q('wish'), echo = f.querySelector('[data-echo]'); if (wi) wi.oninput = () => { const r = wish(wi.value); echo.textContent = r.said ? 'Understood: ' + r.said + '.' : wi.value.trim() ? (OW.ai && OW.ai.ready() ? 'I will ask the AI you connected what you mean.' : 'I listen for: exhibition, pages, signs, butterflies, come to me, public, private. Otherwise each thing is shown as fits it.') : ''; if (r.vis) { const b = f.querySelector(`input[name=vis][value=${r.vis}]`); if (b) b.checked = true; } };
      const asked = async () => { const r = wi ? wish(wi.value) : {}; if (wi && wi.value.trim() && !r.form && OW.ai && OW.ai.ready()) try { Object.assign(r, await OW.ai.wish(wi.value)); } catch (e) { /* then as fits each thing */ } return r; };
      f.onsubmit = e => { e.preventDefault(); const t = f.querySelector('textarea'); if (w.write) { if (!t.value.trim()) return say('Write a few words first', 'warn'); return run(() => leave(t.value, q('link').value, vis())); } run(async () => { const r = await asked(); return take(w, q('ref').value, { vis: r.vis || vis(), form: r.form, where: r.where }); }); };
      if (w.pick) f.querySelector('input[type=file]').onchange = async e => { const x = e.target.files[0]; if (x && /\.glb$/i.test(x.name)) return run(() => takeFile(x)); if (x) { const text = await x.text(); run(async () => { const r = await asked(); return take(w, '', { name: x.name.replace(/\.\w+$/, ''), text, form: r.form, where: r.where }); }); } };
      put1(f); const i = f.querySelector('textarea, input[name=ref]'); if (i) i.focus(); if (say0 && wi) { wi.value = say0; wi.oninput(); }
    };
    if (!d.open) d.showModal();
    if (first === 'me') return account(); if (!me || !me.user) return signin(() => (first ? one(first) : ways())); if (first) one(first); else ways();
  }
  function foot() {
    const f = el('div', 'weave', '<p>Weave in something of your own: your posts, your photos, the places you mapped, a feed, a note left where you stand.</p><div><button type="button" class="act">Weave something in</button></div><p class="note" data-tone="none"></p>'), n = f.querySelector('.note');
    footSay = (t, tone) => { n.textContent = t; n.dataset.tone = tone || ''; }; f.querySelector('button').onclick = () => loom();
    /* a file dropped onto the world goes straight to the loom, which asks you to sign in first if need be */
    addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', async e => { e.preventDefault(); const x = e.dataTransfer && e.dataTransfer.files[0]; if (!x) return; if (!me || !me.user) return loom(WAY.file); document.body.classList.add('menu'); footSay('Reading', 'load'); try { footSay(/\.glb$/i.test(x.name) ? await takeFile(x) : await take(WAY.file, '', { name: x.name.replace(/\.\w+$/, ''), text: await x.text() })); } catch (err) { footSay(why(err, WAY.file), 'warn'); } });
    return f;
  }

  /* What other people left: every public note stands in the world as part of one layer, without anybody having to look
     for its writer in a list. The crowd keeps their number in check, and each can be reported from its own card. */
  const tell = (name, id) => 'https://github.com/ranaji10/OpenWorld/issues/new?title=' + encodeURIComponent('About a note: ' + name) + '&body=' + encodeURIComponent(`Something is wrong with this note in Open World.\n\nIts number: ${id}\n\nWhat is wrong with it:\n`);
  const notes0 = () => OW.stream({ id: 'left', name: 'Notes people left', kind: 'marks', icon: 'note', placed: true, every: 900, about: 'A few words somebody set down at a spot, for whoever comes by. Each stands where it was left, as a page you can walk up to. Sign in and you can leave one of your own.', source: ['Visitors of Open World', 'https://github.com/ranaji10/OpenWorld#weave-in-a-stream-of-your-own'], licence: 'theirs',
    load: async () => { const out = []; for (const s of ambient.values()) for (const i of Array.isArray(s.items) ? s.items : []) if (i && typeof i.text === 'string') out.push({ id: s.id + '/' + i.id, text: H.short(i.text, 600), lat: +i.lat, lon: +i.lon, at: i.at, link: /^https:\/\/\S+$/.test(i.link || '') ? i.link : '', by: H.short(s.by || 'a visitor', 40), who: s.owner }); return settle(WAY.marks, tidy(out)); },
    card: i => ({ title: H.short(i.text, 60), sub: [i.by, H.date(i.at)].filter(Boolean).join(', '), text: i.text.length > 60 ? i.text : '', link: i.link, linkText: 'The link left with it', more: ['Something wrong with it? Tell the keeper', tell(H.short(i.text, 40), i.id)] }) });

  /* Take me to something I have not seen: first among what is switched on (other people's before your own, the nearest
     first), then by switching on a stream nobody here has opened yet. Stops a little short of it and opens it. */
  const tried = new Set(), stream = id => { const d = L.byId.get(id); return d && d.group === 'streams' ? d : null; };
  const things = only => { const l = []; for (const [id, on] of L.running) { const d = stream(id); if (d && on.things && (!only || id === only)) for (const t of on.things()) l.push({ ...t, own: d.own }); } return l; };
  const pick = l => { const f = OW.crowd.fresh(l); return f.find(t => !t.own) || f[0] || null; };
  const news = () => OW.crowd.fresh(things()).length;
  async function discover(say = () => {}) {
    let t = pick(things());
    if (!t) { const next = L.list.find(d => d.group === 'streams' && !d.own && !L.running.has(d.id) && !tried.has(d.id)); if (next) { tried.add(next.id); say('Opening ' + next.name); L.turnOn(next.id); for (let k = 0; k < 30 && !t && L.running.has(next.id); k++) { await OW.net.wait(400); t = pick(things(next.id)); } } }
    if (!t) { say('Nothing here that you have not seen yet'); return false; }
    const back = G.distance(cam.lat, cam.lon, t.lat, t.lon) > 5 ? G.bearing(t.lat, t.lon, cam.lat, cam.lon) : cam.heading + 180, q = G.dest(t.lat, t.lon, back, t.flies ? 60 : 12);
    say(t.title ? H.short(t.title, 40) : 'On the way'); if (OW.ui) { OW.ui.card(null); OW.ui.touched = true; }
    OW.controls.flyTo({ lat: q[0], lon: q[1], agl: t.flies ? 30 + (t.up || 0) : 3.2, heading: (back + 180) % 360, pitch: t.flies ? -17 : -3, done: () => { OW.seen.add(t.key); const c = t.card && t.card(); if (c && OW.ui) OW.ui.card(c); } });
    return true;
  }

  for (const s of local()) { try { mine(s); } catch (e) { /* a stream that no longer reads is left out */ } }
  Object.assign(OW.weave, { WAYS, WAY, listed, loom, stock, notes: notes0, discover, news, wish });
  stock();
})();
