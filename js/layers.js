/* Open World: the layer registry.
   A layer is one small object. It never touches the engine; it gets a helper called `on`
   and everything it creates through that helper is cleaned up when it is switched off.

   OW.layer({
     id, group, name, about,
     source: ['Name', 'https://...'], licence: '...', personal: true if not free for commercial use,
     go: { lat, lon, agl, heading, pitch, name }   // a good place to see it from
     controls: [{ id, type: 'range'|'choice', label, ... , value }],
     start(on) { ... }
   })                                                                                         */
(function () {
  'use strict';
  const OW = window.OW, G = OW.geo;
  const L = (OW.layers = { list: [], byId: new Map(), running: new Map(), groups: [] });
  OW.group = g => L.groups.push(g);
  OW.layer = d => { if (OW.commercial && d.personal) return; d.controls = d.controls || []; L.list.push(d); L.byId.set(d.id, d); };

  const friendly = e => { const m = String((e && e.message) || e); if (m === 'once') return 'CelesTrak hands out this big list once every two hours per household. Try again a little later.'; if (/asked too often|429/.test(m)) return 'The source wants a pause. Trying again soon.'; if (/HTTP 5|too-busy|overload/.test(m)) return 'The source is busy. Trying again soon.'; if (/HTTP 4/.test(m)) return 'The source refused the request.'; if (/abort|timeout/i.test(m)) return 'The source is slow. Trying again soon.'; return 'Could not reach the source. Trying again soon.'; };

  class On {
    constructor(def) { this.def = def; this.live = true; this.clean = []; this.frames = []; this.nears = []; this.values = {}; for (const c of def.controls) this.values[c.id] = c.value; this.color = (L.groups.find(g => g.id === def.group) || {}).color || '#000'; this.ac = new AbortController(); this.signal = this.ac.signal; this.note = ''; }
    /* credit a source that changes with the place you are in */
    by(name, url) { const k = name ? name + url : ''; if (k === this.byKey) return; this.byKey = k; this.credit = name ? [name, url] : null; if (OW.ui) OW.ui.credits(); }
    say(text, tone) { if (this.live) { this.note = text; this.tone = tone || ''; if (OW.ui) OW.ui.note(this.def.id, text, tone); } }
    count(n, one, many) { this.n = n; if (OW.ui && OW.ui.empty) OW.ui.empty(this.def.id, !n); /* a layer of fixed things that finds none here steps out of the list for this neighbourhood (js/ui.js) */ this.say(n ? `${n.toLocaleString('en')} ${n === 1 ? one : many || one + 's'}` : `No ${many || one + 's'} here`, n ? '' : 'none'); }
    get(k) { return this.values[k]; }
    onChange(fn) { this.changed = fn; }
    pins(o) { const p = OW.pins.make({ color: this.color, ...o }); this.clean.push(() => p.off()); return p; }
    boards(o) { const b = OW.pins.boards(o); this.clean.push(() => b.off()); return b; }
    drape(o) { const d = OW.world.drape(o); this.draped = (this.draped || 0) + 1; this.clean.push(() => { d.off(); this.draped--; }); return d; } // draped: this layer has laid something on the ground (js/mesh.js steps aside for it)
    json(u, o) { return OW.net.json(u, { signal: this.signal, ...o }); }
    text(u, o) { return OW.net.text(u, { signal: this.signal, ...o }); }
    buffer(u, o) { return OW.net.buffer(u, { signal: this.signal, ...o }); }
    add(obj, lat, lon, h) { OW.view.scene.add(obj); if (lat !== undefined) OW.place(obj, lat, lon, h); this.clean.push(() => { OW.unplace(obj); OW.view.scene.remove(obj); obj.traverse(m => { OW.gfx.dropShadow(m); if (m.geometry && !m.geometry.shared) m.geometry.dispose(); }); }); return obj; }
    frame(fn) { this.frames.push(fn); }
    off(fn) { this.clean.push(fn); }
    /* run now, then every so many seconds; failures are reported and retried */
    every(seconds, fn) { this.jobs = true; let t; const go = async () => { if (!this.live) return; let next = seconds; try { await fn(); this.fails = 0; } catch (e) { if (!this.live) return; this.fails = (this.fails || 0) + 1; console.info('[layer ' + this.def.id + ']', e.message || e); this.say(friendly(e), 'warn'); next = Math.min(seconds || 60, 12 * this.fails); } if (this.live && next) t = setTimeout(go, next * 1000); }; go(); this.clean.push(() => clearTimeout(t)); }
    /* run here, and again whenever you have moved far enough; km = radius of interest */
    near(km, fn, { top = 6000, far = 'Come closer to the ground to see this' } = {}) { this.nears.push({ km, fn, top, far, at: null, t: 0, busy: false, fails: 0 }); }
    async pulse(now) {
      const c = OW.cam;
      for (const n of this.nears) {
        if (n.busy || now < n.t) continue;
        if (c.agl > n.top) { if (n.state !== 'high') { n.state = 'high'; this.say(n.far, 'none'); } continue; }
        const km = typeof n.km === 'function' ? n.km(c) : n.km; if (n.at && n.state === 'ok' && G.distance(n.at[0], n.at[1], c.lat, c.lon) < km * 420 && Math.abs(Math.log(km / n.at[2])) < 0.5) continue; if (c.flight || c.speed > km * 700) continue;
        n.busy = true; n.at = [c.lat, c.lon, km]; if (n.state !== 'ok') this.say('Loading', 'load');
        (async () => { try { await n.fn(c.lat, c.lon, km); n.state = 'ok'; n.fails = 0; n.t = performance.now() + 1800; } catch (e) { if (this.live) { n.fails++; n.state = 'bad'; console.info('[layer ' + this.def.id + ']', e.message || e); this.say(friendly(e), 'warn'); n.t = performance.now() + Math.min(60000, 7000 * n.fails); } } n.busy = false; })();
      }
    }
    again() { for (const n of this.nears) { n.at = null; n.t = 0; } }
    /* run now, and again whenever you cross into another country or region: fn(OW.here) */
    where(fn) { const f = () => { if (!this.live) return; try { const p = fn(OW.here); if (p && p.catch) p.catch(e => { if (this.live) { console.info('[layer ' + this.def.id + ']', e.message || e); this.say(friendly(e), 'warn'); } }); } catch (e) { console.warn('[layer ' + this.def.id + ']', e); } }; OW.here.subs.add(f); this.clean.push(() => OW.here.subs.delete(f)); f(); }
    stop() { this.live = false; this.ac.abort(); for (const f of this.clean.reverse()) { try { f(); } catch (e) { console.warn(e); } } }
  }

  L.turnOn = async id => {
    const d = L.byId.get(id); if (!d || L.running.has(id)) return; const on = new On(d); L.running.set(id, on);
    if (OW.ui) OW.ui.row(id); on.say('Loading', 'load');
    if (d.needsWeb && location.protocol === 'file:') { on.say('This source only answers pages that are online', 'warn'); return; }
    try { await d.start(on); if (!on.nears.length && !on.jobs && !on.frames.length && on.note === 'Loading' && !d.quiet) on.say('On'); } catch (e) { console.warn('[layer ' + id + ']', e); on.say(friendly(e), 'warn'); }
  };
  L.turnOff = id => { const on = L.running.get(id); if (!on) return; L.running.delete(id); on.stop(); if (OW.ui) OW.ui.row(id); };
  L.toggle = id => (L.running.has(id) ? L.turnOff(id) : L.turnOn(id));
  L.set = (id, k, v) => { const on = L.running.get(id), d = L.byId.get(id); for (const c of d.controls) if (c.id === k) c.value = v; if (on) { on.values[k] = v; if (on.changed) on.changed(k, v); } };
  let t = 0;
  L.update = dt => { t += dt; const p = t > 0.35; if (p) t = 0; for (const on of L.running.values()) { for (const f of on.frames) { try { f(dt); } catch (e) { if (!on.warned) { on.warned = 1; console.warn('[layer ' + on.def.id + ']', e); } } } if (p) on.pulse(performance.now()); } };

  /* ---- where on Earth are you? One question to the geocoder names the place on the signpost
          and tells every layer which country's own sources to use. ---- */
  const SEAS = [['Western Mediterranean', 39, 5, 700], ['Tyrrhenian Sea', 40, 12, 300], ['Adriatic Sea', 43, 15.5, 400], ['Ionian Sea', 37.5, 18.5, 350], ['Aegean Sea', 38.5, 25, 320], ['Eastern Mediterranean', 34, 29, 650], ['Black Sea', 43.3, 34.5, 560], ['Baltic Sea', 57.5, 19.5, 620], ['Gulf of Bothnia', 63, 20.5, 330], ['North Sea', 56, 3.5, 520], ['Norwegian Sea', 68, 3, 800], ['Barents Sea', 74, 38, 800], ['Kara Sea', 76, 75, 600], ['Laptev Sea', 76, 125, 500], ['East Siberian Sea', 73, 163, 500], ['Chukchi Sea', 69, -172, 450], ['Beaufort Sea', 73, -140, 550], ['Greenland Sea', 76, -8, 600], ['Labrador Sea', 58, -53, 650], ['Hudson Bay', 60, -85, 600], ['Baffin Bay', 73.5, -67, 500], ['Gulf of Mexico', 25, -90, 780], ['Caribbean Sea', 15, -75, 1300], ['Bay of Biscay', 45, -5, 380], ['English Channel', 50, -1.5, 260], ['Irish Sea', 53.7, -5, 170], ['Red Sea', 24, 36.5, 520], ['Red Sea', 16.5, 40.5, 470], ['Persian Gulf', 26.8, 51.5, 420], ['Arabian Sea', 15, 63, 1100], ['Gulf of Aden', 12.5, 48, 450], ['Bay of Bengal', 15, 88, 1000], ['Andaman Sea', 10.5, 96.5, 500], ['South China Sea', 12, 114, 1100], ['Gulf of Thailand', 10, 101.5, 400], ['East China Sea', 29, 125, 520], ['Yellow Sea', 36, 123, 400], ['Sea of Japan', 40, 135, 600], ['Sea of Okhotsk', 53, 149, 800], ['Bering Sea', 58, -178, 1000], ['Gulf of Alaska', 57, -145, 700], ['Philippine Sea', 18, 132, 1200], ['Java Sea', -5.5, 111, 600], ['Banda Sea', -5.5, 127, 450], ['Celebes Sea', 3.5, 122, 380], ['Timor Sea', -11.5, 127, 420], ['Arafura Sea', -9.5, 135, 500], ['Coral Sea', -17, 153, 900], ['Tasman Sea', -38, 160, 1000], ['Great Australian Bight', -35, 131, 700], ['Mozambique Channel', -18, 41, 700], ['Gulf of Guinea', 2, 3, 900], ['Caspian Sea', 41.5, 51, 600], ['Gulf of California', 27.5, -111.5, 550], ['Scotia Sea', -57, -45, 900], ['Weddell Sea', -72, -45, 900], ['Ross Sea', -76, -175, 700], ['Drake Passage', -59, -65, 450], ['Lake Superior', 47.7, -87.5, 280], ['Lake Michigan', 44, -87, 230], ['Lake Huron', 44.8, -82.4, 200], ['Lake Victoria', -1, 33, 190]];
  const ocean = (lat, lon) => (lat > 66 ? 'Arctic Ocean' : lat < -60 ? 'Southern Ocean' : (lat >= 0 ? lon > -100 && lon < 20 : lon > -70 && lon < 20) ? (lat >= 0 ? 'North' : 'South') + ' Atlantic Ocean' : lon >= 20 && lon < 147 && lat < 31 ? 'Indian Ocean' : (lat >= 0 ? 'North' : 'South') + ' Pacific Ocean');
  const seaAt = (lat, lon) => { let best = null, bk = 1; for (const s of SEAS) { const k = G.distance(lat, lon, s[1], s[2]) / 1000 / s[3]; if (k < bk) { bk = k; best = s[0]; } } return best || ocean(lat, lon); };
  const here = (OW.here = { cc: '', country: '', state: '', city: '', sea: '', p: null, at: null, high: false, asked: 0, subs: new Set(), seaAt });
  here.update = async () => {
    const c = OW.cam; if (c.agl > 2.5e6 || c.flight || Date.now() - here.asked < 4000) return;
    const d = here.at ? G.distance(here.at[0], here.at[1], c.lat, c.lon) : 1e9, high = c.agl > 60000; if (d < Math.max(280, c.agl * 0.5) && here.high === high) return;
    here.asked = Date.now(); const at = [c.lat, c.lon], was = here.cc + '/' + here.state;
    try {
      const j = await OW.net.json(`https://photon.komoot.io/reverse?lat=${at[0].toFixed(4)}&lon=${at[1].toFixed(4)}&limit=1&lang=en&radius=${high ? 300 : c.agl > 4000 ? 40 : 6}${high ? '&layer=country&layer=state' : ''}`, { keep: 86400 }), p = (j.features[0] || {}).properties || null;
      Object.assign(here, { at, high, p, cc: p ? String(p.countrycode || '').toUpperCase() : '', country: p ? p.country || '' : '', state: p ? p.state || (p.type === 'state' ? p.name : '') || '' : '', city: p ? p.city || (p.type === 'city' ? p.name : '') || '' : '', sea: p ? '' : seaAt(at[0], at[1]) });
    } catch (e) { here.at = at; here.high = high; }
    if (was !== here.cc + '/' + here.state) for (const f of [...here.subs]) f(here);
    if (OW.ui) OW.ui.place();
  };

  /* ---- helpers many layers share ---- */
  const H = (OW.help = {});
  /* the main Wikipedia language of each country, for stories in the local tongue */
  H.LOCAL = { CZ: 'cs', SK: 'sk', DE: 'de', AT: 'de', CH: 'de', LI: 'de', FR: 'fr', LU: 'fr', MC: 'fr', IT: 'it', SM: 'it', VA: 'it', ES: 'es', AD: 'ca', PT: 'pt', BR: 'pt', AO: 'pt', MZ: 'pt', PL: 'pl', NL: 'nl', BE: 'nl', SE: 'sv', NO: 'no', FI: 'fi', DK: 'da', IS: 'is', EE: 'et', LV: 'lv', LT: 'lt', HU: 'hu', RO: 'ro', MD: 'ro', BG: 'bg', RS: 'sr', HR: 'hr', SI: 'sl', BA: 'bs', MK: 'mk', AL: 'sq', GR: 'el', CY: 'el', TR: 'tr', RU: 'ru', BY: 'be', UA: 'uk', GE: 'ka', AM: 'hy', AZ: 'az', KZ: 'kk', UZ: 'uz', MN: 'mn', JP: 'ja', CN: 'zh', TW: 'zh', HK: 'zh', KR: 'ko', KP: 'ko', VN: 'vi', TH: 'th', ID: 'id', MY: 'ms', PH: 'tl', KH: 'km', LA: 'lo', MM: 'my', IN: 'hi', PK: 'ur', BD: 'bn', LK: 'si', NP: 'ne', IL: 'he', IR: 'fa', AF: 'fa', EG: 'ar', SA: 'ar', AE: 'ar', QA: 'ar', KW: 'ar', OM: 'ar', BH: 'ar', JO: 'ar', LB: 'ar', SY: 'ar', IQ: 'ar', YE: 'ar', LY: 'ar', TN: 'ar', DZ: 'ar', MA: 'ar', SD: 'ar', ET: 'am', KE: 'sw', TZ: 'sw', ZA: 'af', MX: 'es', AR: 'es', CL: 'es', CO: 'es', PE: 'es', VE: 'es', EC: 'es', BO: 'es', PY: 'es', UY: 'es', CU: 'es', DO: 'es', GT: 'es', HN: 'es', SV: 'es', NI: 'es', CR: 'es', PA: 'es' };
  /* label languages for Wikidata, the local one right after English */
  H.langs = () => [...new Set(['en', H.LOCAL[here.cc], 'de', 'fr', 'es', 'it', 'pt', 'nl', 'pl', 'cs', 'ru', 'ja', 'zh'].filter(Boolean))].join(',');
  H.box = (lat, lon, km) => { const a = (km / 111.2), b = a / Math.max(0.05, Math.cos(lat * G.D2R)); return { s: Math.max(-90, lat - a), n: Math.min(90, lat + a), w: Math.max(-180, lon - b), e: Math.min(180, lon + b) }; }; // stops at the date line and the poles, which the public services do not cross
  H.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  H.plain = s => { const d = new DOMParser().parseFromString(String(s ?? ''), 'text/html'); return (d.body.textContent || '').replace(/\s+/g, ' ').trim(); };
  H.privacy = () => new URL('privacy.html', location.href.split(/[?#]/)[0]).href; /* beside the page itself, also in a test build, whose files come from elsewhere */
  H.short = (s, n = 220) => { s = String(s ?? ''); return s.length > n ? s.slice(0, s.lastIndexOf(' ', n) > n * 0.6 ? s.lastIndexOf(' ', n) : n) + '…' : s; };
  H.ago = t => { const s = (Date.now() - new Date(t)) / 1000; return s < 0 ? 'soon' : s < 90 ? 'just now' : s < 5400 ? Math.round(s / 60) + ' minutes ago' : s < 129600 ? Math.round(s / 3600) + ' hours ago' : Math.round(s / 86400) + ' days ago'; };
  H.date = t => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
  H.nearest = (l, n) => { const c = OW.cam; return l.map(i => [(i.lat - c.lat) ** 2 + ((i.lon - c.lon) * Math.cos(c.lat * G.D2R)) ** 2, i]).sort((a, b) => a[0] - b[0]).slice(0, n).map(a => a[1]); };
  /* OpenStreetMap questions, spread over volunteer servers */
  const OVER = ['https://overpass.openstreetmap.fr/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
  H.osm = async (on, q, csv) => { let last; for (const s of OVER) { try { const o = { signal: on.signal, tries: 1, timeout: 28000, parallel: 1, keep: csv ? 604800 : 86400 }, u = s + '?data=' + encodeURIComponent(`[out:${csv ? `csv(${csv};false;"|")` : 'json'}][timeout:25];` + q); if (!csv) return (await OW.net.json(u, o)).elements; const t = await OW.net.text(u, o); if (/^\s*</.test(t)) throw new Error('too-busy'); return t.split('\n').filter(Boolean).map(l => l.split('|')); } catch (e) { last = e; if (on.signal.aborted) throw e; } } throw last; }; // csv: a list of columns such as '::lat,::lon,name' gives rows of plain text, much lighter than full tags
  /* Wikidata questions. Plain ones go to QLever, a much faster public copy, then to Wikidata itself; ones that use Wikidata's own extras go straight there */
  const PRE = 'PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> ';
  H.wikidata = async (on, q, keep = 604800) => {
    if (!q.includes('SERVICE')) { try { return (await OW.net.json('https://qlever.dev/api/wikidata?query=' + encodeURIComponent(PRE + q), { signal: on.signal, keep, timeout: 15000, tries: 1, parallel: 2, headers: { Accept: 'application/sparql-results+json' } })).results.bindings; } catch (e) { if (on.signal.aborted) throw e; } }
    return (await OW.net.json('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q), { signal: on.signal, keep, timeout: 40000, parallel: 2 })).results.bindings;
  };
  H.INAT = encodeURIComponent('(id:!t,location:!t,observed_on:!t,uri:!t,species_guess:!t,taxon:(name:!t,preferred_common_name:!t,iconic_taxon_name:!t),photos:(url:!t,attribution:!t),sounds:(file_url:!t,attribution:!t))');
  /* a data file of this folder, fetched only when a layer needs it; works for pages opened from disk too */
  const scripts = new Map(); H.script = src => { if (!scripts.has(src)) scripts.set(src, new Promise((yes, no) => { const s = document.createElement('script'); s.src = src; s.onload = yes; s.onerror = () => { scripts.delete(src); no(new Error('HTTP 404')); }; document.head.append(s); })); return scripts.get(src); };
  H.point = s => { const m = /^Point\((-?[\d.]+) (-?[\d.]+)\)/i.exec(s || ''); return m ? { lon: +m[1], lat: +m[2] } : null; };
  /* Prague's open data (IPR Praha, CC BY) and other ArcGIS services */
  H.arcgis = async (on, url, b, fields, more = '', keep = 86400) => {
    const env = encodeURIComponent(JSON.stringify({ xmin: +b.w.toFixed(5), ymin: +b.s.toFixed(5), xmax: +b.e.toFixed(5), ymax: +b.n.toFixed(5), spatialReference: { wkid: 4326 } })), out = [];
    for (let o = 0; o < 14000; o += 2000) { const j = await OW.net.json(`${url}/query?where=1%3D1&geometry=${env}&geometryType=esriGeometryEnvelope&inSR=4326&outSR=4326&outFields=${fields}&geometryPrecision=6&resultOffset=${o}&resultRecordCount=2000&f=geojson${more}`, { signal: on.signal, keep, timeout: 45000 }); if (j.error) throw new Error('HTTP 500'); out.push(...(j.features || [])); if ((j.features || []).length < 2000) break; }
    return out;
  };
  /* GeoJSON shapes -> what the ground painter wants */
  H.shapes = (features, style) => {
    const mx = G.merc.x, my = G.merc.y, out = [];
    for (const f of features) { const g = f.geometry; if (!g) continue; const s = style(f.properties || {}, f); if (!s) continue; const parts = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : g.type === 'LineString' ? [[g.coordinates]] : g.type === 'MultiLineString' ? g.coordinates.map(c => [c]) : [];
      for (const p of parts) { const rings = p.map(r => { const a = new Float64Array(r.length * 2); r.forEach((c, i) => { a[i * 2] = mx(c[0]); a[i * 2 + 1] = my(c[1]); }); return a; }); const o = rings[0]; if (!o) continue; let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (let i = 0; i < o.length; i += 2) { x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i]); y0 = Math.min(y0, o[i + 1]); y1 = Math.max(y1, o[i + 1]); } out.push({ ...s, rings, box: [x0, y0, x1, y1] }); } }
    return out;
  };
  H.polyline = (s, p = 5) => { const f = 10 ** p, o = []; let i = 0, a = 0, b = 0; while (i < s.length) { for (const k of [0, 1]) { let r = 0, h = 0, c; do { c = s.charCodeAt(i++) - 63; r |= (c & 31) << h; h += 5; } while (c >= 32); const d = r & 1 ? ~(r >> 1) : r >> 1; if (k) b += d; else a += d; } o.push([a / f, b / f]); } return o; };
  /* a layer that is only a picture laid on the ground */
  H.picture = o => ({ quiet: true, ...o, start(on) { const d = on.drape(typeof o.tiles === 'function' ? o.tiles(on) : o.tiles); on.say('Loading', 'load'); let t = 0; on.frame(dt => { t += dt; if (t < 0.5) return; t = 0; const { hit, miss } = d.seen; if (hit) on.note !== (o.note || 'On the ground now') && on.say(o.note || 'On the ground now'); else if (miss > 6) on.say('Nothing to show at this spot and height', 'none'); }); } });
  /* points of interest that already came with the map */
  H.poiLayer = o => ({ source: ['OpenStreetMap', 'https://www.openstreetmap.org/copyright'], licence: 'ODbL', ...o, start(on) {
    const pins = on.pins({ icon: o.icon, alt: o.alt || 6, labelRange: o.labelRange || 260 }), got = new Map();
    on.near(1.1, async (lat, lon) => { const s = 16384, x = Math.floor(G.merc.x(lon) * s), y = Math.floor(G.merc.y(lat) * s), S = 40030 * Math.cos(lat * G.D2R) / s, n = S < 0.9 ? 2 : 1; const want = []; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (y + j >= 0 && y + j < s) want.push([(x + i + s) % s, y + j]); const all = (await Promise.all(want.map(([a, b]) => { const k = a + '/' + b; if (!got.has(k)) got.set(k, L.poiTile(a, b)); return got.get(k); }))).flat().map(p => o.pick(p)).filter(Boolean); const l = H.nearest(all, o.max || 450); pins.set(l); on.count(l.length, o.one, o.many); }, { top: 2600 });
  } });
  const poiCache = new Map(); L.poiTile = (x, y) => { const k = x + '/' + y; if (!poiCache.has(k)) { poiCache.set(k, OW.world.pois(x, y).catch(e => { poiCache.delete(k); throw e; })); if (poiCache.size > 60) poiCache.delete(poiCache.keys().next().value); } return poiCache.get(k); };

  /* ---- one shared player: only one voice at a time ---- */
  const A = (OW.sound = { el: null, owner: null, title: '' });
  A.play = (url, title, owner, { volume = 0.8, loop = false, link } = {}) => {
    if (A.url === url && A.el) { A.el.volume = volume; return A.el; } A.stop(); const e = new Audio(); e.src = url; e.volume = volume; e.loop = loop; e.preload = 'none'; A.el = e; A.url = url; A.owner = owner; A.title = title; A.state = 'load'; A.link = link;
    const say = s => { if (A.el === e) { A.state = s; if (OW.ui) OW.ui.player(); } }; e.onplaying = () => say('on'); e.onwaiting = () => say('load'); e.onerror = () => say('bad'); e.onended = () => { if (A.el === e) A.stop(); }; e.play().catch(x => say(x.name === 'NotAllowedError' ? 'click' : 'bad')); say('load'); return e;
  };
  A.stop = owner => { if (owner && A.owner !== owner) return; if (A.el) { A.el.pause(); A.el.removeAttribute('src'); A.el.load(); } A.el = A.url = A.owner = null; A.title = ''; if (OW.ui) OW.ui.player(); };
})();
