/* Open World: the caption of the picture. Where you are, a way to any place, the layers, how high you are,
   how you move and what time it is, what a thing has to say, and who is to be thanked.
   How it looks is all in css/style.css; this file only fills it in and listens. */
(function () {
  'use strict';
  const OW = window.OW, G = OW.geo, L = OW.layers, { esc } = OW.help, $ = s => document.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const cam = OW.cam, rows = new Map(), UI = (OW.ui = {});
  const metres = h => (h < 1000 ? Math.round(h) + ' m' : h < 10000 ? (h / 1000).toFixed(1) + ' km' : Math.round(h / 1000).toLocaleString('en') + ' km');

  const HOME = { name: 'Vítězné náměstí', why: 'where this world began, Prague', lat: 50.09985, lon: 14.39488, agl: 1.7, heading: 62, pitch: 4, walk: true }, ORBIT = { name: 'Orbit', why: 'for the whole Earth', lat: 38, lon: 18, agl: 11500000, heading: 0, pitch: -89 };
  /* the rest of the world: [name, why, latitude and longitude of the sight, metres back from it, height, heading, tilt].
     Eight of these are drawn at random each time, so the signpost keeps pointing somewhere new. */
  const POOL = [
    ['Prague Castle', 'from above the gardens', 50.0909, 14.4005, 700, 160, 135, -14], ['Eiffel Tower, Paris', 'and maps back to 1750', 48.8584, 2.2945, 900, 260, 60, -12], ['Colosseum, Rome', 'for the Roman Empire map', 41.8902, 12.4922, 600, 260, 120, -22],
    ['Sagrada Família, Barcelona', 'for a city drawn with a ruler', 41.4036, 2.1744, 800, 300, 315, -20], ['Tower Bridge, London', 'for live street cameras', 51.5055, -0.0754, 800, 230, 100, -14], ['The Matterhorn', 'for real mountains', 45.9766, 7.6586, 7500, 1700, 205, 7],
    ['Tromsø', 'for the northern lights', 69.6492, 18.9553, 2500, 420, 20, 10], ['Helsinki', 'for ships in the harbour', 60.167, 24.955, 1800, 1300, 172, -24], ['Amsterdam', 'where every house has a birth year', 52.3702, 4.8952, 900, 320, 20, -28],
    ['Venice', 'for a city without streets', 45.4343, 12.3388, 1100, 420, 300, -24], ['The Acropolis, Athens', 'for 2,500 years on one rock', 37.9715, 23.7267, 700, 230, 40, -16], ['Hagia Sophia, Istanbul', 'between two continents', 41.0086, 28.9802, 900, 280, 45, -16],
    ['Bern', 'for a map of every year since 1844', 46.948, 7.4474, 900, 380, 80, -28], ['St Stephen’s, Vienna', 'and the city in 1938', 48.2085, 16.3731, 800, 300, 330, -22], ['Mont Saint-Michel', 'when the tide is out', 48.636, -1.5115, 1200, 220, 0, -8],
    ['Pyramids of Giza', 'for the oldest skyline', 29.9792, 31.1342, 1500, 260, 225, -8], ['Table Mountain, Cape Town', 'for a city under a mountain', -33.9628, 18.4098, 6000, 700, 190, -4], ['Kilimanjaro', 'for snow on the equator', -3.0674, 37.3556, 22000, 1800, 0, 6],
    ['Victoria Falls', 'for the smoke that thunders', -17.9243, 25.8572, 1500, 420, 20, -22], ['Burj Khalifa, Dubai', 'for the tallest tower', 25.1972, 55.2744, 1600, 420, 40, -4], ['Jerusalem, Old City', 'for stories on every stone', 31.7767, 35.2345, 900, 300, 100, -22],
    ['Petra', 'for a city cut into rock', 30.3285, 35.4444, 900, 300, 250, -24], ['Tokyo Tower', 'and aerial photos back to 1945', 35.6586, 139.7454, 1200, 330, 35, -12], ['Mount Fuji', 'for a perfect cone', 35.3606, 138.7274, 20000, 1600, 200, 5],
    ['Victoria Harbour, Hong Kong', 'for towers at the water', 22.293, 114.1694, 1800, 420, 200, -12], ['Marina Bay, Singapore', 'for live expressway cameras', 1.2834, 103.8607, 1300, 330, 160, -16], ['Taj Mahal', 'for marble at sunrise', 27.1751, 78.0421, 700, 160, 0, -14],
    ['Mount Everest', 'for the top of the world', 27.9881, 86.925, 14000, 1500, 40, 9], ['Great Wall, Mutianyu', 'for a wall on the ridges', 40.4319, 116.5704, 1500, 320, 330, -14], ['Angkor Wat', 'for a temple the size of a town', 13.4125, 103.867, 1100, 260, 90, -18],
    ['The Bund, Shanghai', 'for the skyline across the river', 31.2397, 121.4998, 1400, 300, 95, -8], ['Ha Long Bay', 'for a thousand islands', 20.9101, 107.1839, 3500, 700, 60, -14], ['Sydney Opera House', 'for sails on the harbour', -33.8568, 151.2153, 900, 230, 200, -14],
    ['Uluru', 'for a rock in the red centre', -25.3444, 131.0369, 5000, 500, 170, -6], ['Milford Sound', 'for a fjord at the end of the world', -44.6414, 167.8974, 5000, 900, 320, -8], ['Taveuni, Fiji', 'where today meets tomorrow', -16.787, 179.99, 3000, 900, 90, -24],
    ['Empire State Building', 'for towers', 40.7484, -73.9857, 1500, 430, 30, -10], ['Grand Canyon', 'for a mile of rock', 36.0544, -112.1401, 3500, 600, 0, -22], ['Golden Gate Bridge', 'for the gate to the Pacific', 37.8199, -122.4783, 2200, 300, 320, -8],
    ['Yosemite Valley', 'for granite walls', 37.7456, -119.5936, 7500, 500, 70, -2], ['Niagara Falls', 'for a river that falls off', 43.0799, -79.0747, 1300, 300, 250, -20], ['Kīlauea, Hawaii', 'for volcano cameras', 19.4069, -155.2834, 4000, 1500, 200, -28],
    ['Chichén Itzá', 'for a pyramid that tells the seasons', 20.6843, -88.5678, 600, 160, 0, -18], ['Machu Picchu', 'for a city in the clouds', -13.1631, -72.545, 1300, 520, 330, -22], ['Christ the Redeemer, Rio', 'for a city between peaks', -22.9519, -43.2105, 1400, 320, 100, -14],
    ['Iguazu Falls', 'for water on every side', -25.6953, -54.4367, 1700, 420, 200, -20], ['Torres del Paine', 'for towers of granite', -50.9423, -73.4068, 12000, 1400, 300, 4], ['Zócalo, Mexico City', 'for a square built on a lake', 19.4326, -99.1332, 900, 300, 30, -24],
    ['McMurdo Station, Antarctica', 'for the far south', -77.8463, 166.6682, 2500, 500, 150, -14], ['Longyearbyen, Svalbard', 'for the far north', 78.2232, 15.6267, 2500, 500, 220, -12], ['Ilulissat Icefjord, Greenland', 'for icebergs leaving home', 69.2198, -51.0986, 5000, 900, 140, -12],
  ].map(([name, why, la, lo, back, agl, heading, pitch]) => { const r = heading * G.D2R, q = G.offset(la, lo, -Math.sin(r) * back, -Math.cos(r) * back); return { name, why, lat: q[0], lon: q[1], agl, heading, pitch }; });
  OW.places = { HOME, ORBIT, POOL };
  OW.go = p => { if (!UI.panelId) UI.card(null); /* the panel of a layer stays: you asked where to see it, and its settings come along */ $('#tip').hidden = true; UI.touched = true; if (innerWidth < 820 && document.body.classList.contains('menu')) UI.sheet(false); /* on a narrow screen the layers step aside, so that you see where you are going */ OW.controls.flyTo({ lat: p.lat, lon: p.lon, agl: p.agl ?? 220, heading: p.heading ?? cam.heading, pitch: p.pitch ?? -16, then: p.walk ? 'walk' : null }); };

  /* a way to somewhere: an arrow showing which way it lies from where you look, what it is called, and how far it is */
  function sign(p, color, onGo) {
    const d = G.distance(cam.lat, cam.lon, p.lat, p.lon), b = ((G.bearing(cam.lat, cam.lon, p.lat, p.lon) - cam.heading + 540) % 360) - 180, here = d < 60;
    const s = el('button', 'sign' + (here ? ' here' : '')); s.type = 'button'; if (color) s.style.setProperty('--c', color); s.style.setProperty('--b', Math.round(b) + 'deg');
    s.innerHTML = `<u></u><b>${esc(p.name)}</b>${p.why ? `<i>${esc(p.why)}</i>` : ''}<em>${here ? 'here' : metres(d)}</em>`; s.onclick = () => { OW.go(p); if (onGo) onGo(); }; return s;
  }

  /* ---- layers ---- */
  function buildLayers() {
    const box = $('#layers'); L.groups.sort((a, b) => !!a.last - !!b.last); // a group that asks to stand last does: the streams
    for (const g of L.groups) {
      const items = L.list.filter(d => d.group === g.id).sort((a, b) => !!a.own - !!b.own); if (!items.length && !g.foot) continue; // what the world offers comes before what is yours
      const wrap = el('section', 'group'), head = el('button', 'head', `<b>${esc(g.name)}</b><em></em>`), list = el('div', 'list'); wrap.style.setProperty('--c', g.color); wrap.dataset.mark = g.mark; head.type = 'button';
      const open = v => { wrap.classList.toggle('open', v); head.setAttribute('aria-expanded', v); }; head.onclick = () => open(!wrap.classList.contains('open')); open(false); wrap.open = open; // every group starts closed: the list is a table of contents first
      const foot = g.foot ? g.foot() : null; if (foot) list.append(foot); // a group may end with a form of its own, and take new rows while the world runs
      /* A row is a switch and nothing more. While its layer is on it says in one line what it found. What the layer is,
         where to see it and its settings are one click away, behind the small i, in a panel on the other side of the
         picture (UI.panel), so the list stays a list however many layers are on. A stream says in a word whose it is. */
      g.row = d => { const r = el('div', 'row' + (d.own ? ' own' : '')), b = el('button', 'switch', `<i class="blaze"></i><span>${esc(d.name)}</span>${d.tag ? '<em></em>' : d.personal ? '<small>personal use</small>' : ''}`), t = el('button', 'tune', '<i>i</i>'), n = el('p', 'note'); b.type = t.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', 'false'); b.title = d.about + (d.personal ? ' Its source is free for personal use, not for a paid product.' : ''); t.title = 'What it is, where to see it, and its settings'; t.setAttribute('aria-label', 'About ' + d.name + ', and its settings'); n.hidden = true;
        b.onclick = () => { UI.touched = true; const was = L.running.has(d.id); L.toggle(d.id); if (!was && tunable(d) && innerWidth >= 820) UI.panel(d.id); /* a layer with settings shows them as it comes on */ }; t.onclick = () => UI.panel(d.id);
        r.append(b, t, n); list.insertBefore(r, d.own ? foot : list.querySelector('.row.own') || foot); rows.set(d.id, { r, b, wrap, d, head }); };
      for (const d of items) g.row(d);
      wrap.append(head, list); box.append(wrap);
    }
    UI.addLayer = d => { const g = L.groups.find(q => q.id === d.group); if (g && g.row && !rows.has(d.id)) { g.row(d); UI.row(d.id); UI.here(true); } };
    UI.dropLayer = id => { const x = rows.get(id); if (x) { x.r.remove(); rows.delete(id); const n = x.wrap.querySelectorAll('.row.on').length; x.head.querySelector('em').textContent = n ? n + ' on' : ''; x.wrap.classList.toggle('lit', n > 0); tally(); UI.here(true); } };
    UI.show = id => { const x = rows.get(id); if (!x) return; x.wrap.open(true); UI.panel(id); }; // what somebody has just woven in: its group stands open in the list, and its panel says what became of it
    $('#find').oninput = e => { const q = e.target.value.trim().toLowerCase(); document.body.classList.toggle('finding', !!q); for (const { r, d, wrap } of rows.values()) { const hit = !q || (d.name + ' ' + d.about + ' ' + d.source[0]).toLowerCase().includes(q); r.hidden = !hit; } for (const w of document.querySelectorAll('.group')) { const any = [...w.querySelectorAll('.row')].some(r => !r.hidden); w.hidden = !any; w.classList.toggle('match', !!q && any); } };
    $('#alloff').onclick = () => { for (const id of [...L.running.keys()]) L.turnOff(id); };
    const more = el('button', 'quiet'); more.id = 'away'; more.type = 'button'; more.hidden = true; more.onclick = () => { document.body.classList.toggle('everywhere'); UI.here(true); }; box.append(more);
  }
  /* ---- which layers have anything to show where you are ----
     Most are for the whole world. A few cover one country, one sea or one city (WHERE), and a layer of fixed things that
     has just found nothing around you (no lamps mapped here) counts as empty for this neighbourhood until you leave the
     page. What has nothing here steps out of the list; one line at its end says how many did, and brings them back.
     A layer that is on always stays in the list, and from orbit every layer is listed. */
  const within = (w, s, e, n) => () => cam.lon >= w && cam.lon <= e && cam.lat >= s && cam.lat <= n, lands = (...cc) => h => !h.cc || cc.includes(h.cc);
  const PRAHA = within(14.2, 49.93, 14.72, 50.19), WHERE = { ships: within(15, 56.5, 32, 66.5), aerialprague: PRAHA, cityTrees: PRAHA, roman: within(-12, 22, 46, 57), cadastre: lands('CZ', 'NL', 'FR', 'ES', 'PL', 'DE'), clouds: () => cam.lon > -150 && cam.lon < 78, mesh: () => (OW.meshCities || []).some(c => cam.lon > c.box[0] - 0.4 && cam.lon < c.box[2] + 0.4 && cam.lat > c.box[1] - 0.3 && cam.lat < c.box[3] + 0.3) };
  const FIXED = ['trees', 'lamps', 'streetnames', 'films', 'years', 'wikipedia', 'photos', 'panoramax', 'fossils', 'radio', 'birdsong', 'sensors', 'eat', 'art', 'play', 'needs', 'embassies'];
  const bare = new Map(), spotKey = () => Math.round(cam.lat * 5) + '/' + Math.round(cam.lon * 5); let away = 0, hereKey = '';
  UI.empty = (id, none) => { if (!FIXED.includes(id)) return; let s = bare.get(id); if (none) { if (!s) bare.set(id, (s = new Set())); s.add(spotKey()); } else if (s) s.delete(spotKey()); };
  const hasHere = d => { if (L.running.has(d.id) || cam.agl > 1.5e6) return true; const f = d.covers || WHERE[d.id]; if (f && !f(OW.here, cam)) return false; const s = bare.get(d.id); return !(s && s.has(spotKey())); };
  UI.here = force => {
    const all = document.body.classList.contains('everywhere'), k = [spotKey(), OW.here.cc, cam.agl > 1.5e6, L.running.size, [...bare.values()].reduce((n, s) => n + s.size, 0), all, rows.size].join('|'); if (k === hereKey && !force) return; hereKey = k; away = 0;
    for (const { r, d } of rows.values()) { const ok = hasHere(d); r.classList.toggle('away', !ok); if (!ok) away++; }
    for (const w of document.querySelectorAll('#layers .group')) w.classList.toggle('none', !w.querySelector('.row:not(.away), .weave'));
    const b = $('#away'); if (b) { b.hidden = !away; b.textContent = all ? 'List only what has something to show here' : `${away} more ${away === 1 ? 'layer has' : 'layers have'} nothing to show here. List ${away === 1 ? 'it' : 'them'} too`; } tally();
  };
  /* how many layers are on: a number on the button that opens them, and in words at the head of the sheet */
  function tally() { const k = L.running.size, n = L.list.length - away; $('#count').textContent = k || ''; $('#tally').textContent = (k ? `${k} of ${n} on` : `${n} to switch on`) + (away ? ' for this place' : ''); $('#alloff').hidden = !k; }
  function control(d, c) {
    if (c.type === 'button') { const b = el('button', 'act', esc(c.on ? c.stop : c.label)); b.type = 'button'; b.dataset.c = c.id; b.onclick = () => L.set(d.id, c.id, Date.now()); return b; }
    const w = el('label', 'ctl'); w.dataset.c = c.id;
    if (c.type === 'choice') { w.innerHTML = `<span>${esc(c.label)}</span>`; const s = el('select'); for (const [v, t] of c.options) { const o = el('option'); o.value = v; o.textContent = t; o.selected = String(v) === String(c.value); s.append(o); } s.onchange = () => L.set(d.id, c.id, s.value); w.append(s); return w; }
    const show = v => (c.show ? c.show(+v) : v); w.innerHTML = `<span>${esc(c.label)} <b>${esc(show(c.value))}</b></span>`; const i = el('input'); i.type = 'range'; i.min = c.min; i.max = c.max; i.step = c.step || 1; i.value = c.value; let t; i.oninput = () => { w.querySelector('b').textContent = show(i.value); clearTimeout(t); t = setTimeout(() => L.set(d.id, c.id, +i.value), c.lag ?? 120); }; w.append(i); return w;
  }
  /* does this layer have anything to set while it runs? Buttons that only take you somewhere do not count, and what
     belongs to the profile (who may see a stream, taking it out) is not shown in the world at all. */
  const tunable = d => { const run = L.running.get(d.id); return d.controls.some(c => !c.desk && c.type !== 'button' && (!c.when || c.when(run))); };
  UI.controls = (box, id, only) => { const d = L.byId.get(id), run = L.running.get(id); if (d && run) for (const c of d.controls) if (!c.desk && (!c.when || c.when(run)) && (!only || only.includes(c.id))) box.append(control(d, c)); }; /* the settings of a running layer, or only some of them, for a card that wants them (a model: its versions for everybody, the rest for its owner) */
  UI.retune = id => { tuned(); if (UI.panelId === id) UI.panel(id, true); }; /* a layer's settings have changed while it runs */
  UI.row = id => {
    const x = rows.get(id); if (!x) return; const { r, b, d, wrap, head } = x, on = L.running.has(id), p = r.querySelector('.note'); b.setAttribute('aria-checked', on); r.classList.toggle('on', on);
    const tag = b.querySelector('em'); if (tag) tag.textContent = d.tag();
    p.hidden = !on; if (on) { const run = L.running.get(id); UI.note(id, run.note, run.tone); } else { p.textContent = ''; for (const c of d.controls) delete c.on; }
    const n = [...wrap.querySelectorAll('.row.on')].length; head.querySelector('em').textContent = n ? n + ' on' : ''; wrap.classList.toggle('lit', n > 0); tally(); UI.credits(); UI.here(); tuned(); if (UI.panelId === id) UI.panel(id, true);
  };
  UI.setControl = (id, k, v) => { const d = L.byId.get(id), c = d && d.controls.find(q => q.id === k); if (!c) return; if (c.type === 'button') c.on = !!v; const w = UI.panelId === id ? $(`#card [data-c="${k}"]`) : null; if (!w) return; if (c.type === 'button') { w.textContent = v ? c.stop : c.label; return; } const i = w.querySelector('input,select'); i.value = v; const o = w.querySelector('b'); if (o) o.textContent = c.show ? c.show(+v) : v; };
  UI.note = (id, text, tone) => { const x = rows.get(id), p = x && x.r.querySelector('.note'); if (p) { p.textContent = text; p.title = text; p.dataset.tone = tone || ''; } if (UI.panelId === id) { const q = $('#card .state'); if (q) { q.textContent = text; q.dataset.tone = tone || ''; q.hidden = !text; } } };
  /* ---- the panel of one layer: what it is, what it says right now, its settings, where to see it, whom to thank ----
     It stands where a thing in the world explains itself (the card), on the far side of the picture from the list, and
     it stays while you fly to a place it names. For a stream of your own it leads on to your profile, where its name
     and who may see it are kept. */
  UI.panel = (id, again) => {
    const d = L.byId.get(id); if (!d) return; const g = L.groups.find(q => q.id === d.group) || {}, run = L.running.get(id), btn = (t, fn, cls = 'act') => { const b = el('button', cls, esc(t)); b.type = 'button'; b.onclick = fn; return b; };
    UI.card({ layer: id, title: d.name, sub: [g.name, d.tag ? d.tag() : '', d.personal ? 'personal use only' : ''].filter(Boolean).join(', '), build: box => {
      const st = el('p', 'note state'); st.textContent = run ? run.note : ''; st.dataset.tone = run ? run.tone || '' : ''; st.hidden = !st.textContent; box.append(st, el('p', 'about', esc(d.about)));
      if (run) for (const c of d.controls) if (!c.desk && (!c.when || c.when(run))) box.append(control(d, c));
      const acts = el('div', 'pair'); acts.append(btn(run ? 'Switch it off' : 'Switch it on', () => { UI.touched = true; L.toggle(id); if (!L.running.has(id) && !rows.has(id)) UI.card(null); })); if (d.own && d.group === 'streams' && OW.profile) acts.append(btn('Change it in your profile', () => OW.profile.open('things', { id }), 'quiet')); box.append(acts);
      if (d.go) { box.append(el('h3', '', 'Where to see it')); for (const q of [].concat(d.go)) box.append(sign({ why: '', ...q })); }
      box.append(el('p', 'src', `<a href="${esc(d.source[1])}" target="_blank" rel="noopener">${esc(d.source[0])}</a>, ${esc(d.licence)}${d.personal ? '. <b>Free for personal use, not for a paid product</b>' : ''}`));
    } }, null);
    if (!again && innerWidth < 820) UI.sheet(false); /* on a phone the list steps aside for it */ tuned();
  };
  /* the layers that are on and have settings are named in the caption, under the weather: a click on one opens its panel
     without a trip through the list */
  function tuned() { const box = $('#tuned'); if (!box) return; const l = [...L.running.keys()].map(id => L.byId.get(id)).filter(d => d && tunable(d)), more = l.length - 3; box.replaceChildren(...l.slice(-3).map(d => { const b = el('button', 'quiet', esc(OW.help.short(d.name, 34))); b.type = 'button'; b.title = 'The settings of ' + d.name; b.setAttribute('aria-pressed', UI.panelId === d.id); b.onclick = () => UI.panel(d.id); return b; })); if (more > 0) { const b = el('button', 'quiet', `and ${more} more`); b.type = 'button'; b.onclick = () => UI.sheet(true); box.append(b); } box.hidden = !l.length; }

  /* ---- places ---- */
  const KINDS = { administrative: 'municipality', city: 'city', town: 'town', village: 'village', district: 'district', locality: 'place', street: 'street', house: 'address', country: 'country', state: 'region', county: 'region', stop: 'stop', tram_stop: 'tram stop', bus_stop: 'bus stop', station: 'station' }; let hunt = 0;
  const lookup = async q => { const j = await OW.net.json(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=12&lang=en&lat=${cam.lat.toFixed(2)}&lon=${cam.lon.toFixed(2)}`, { keep: 3600 }); return j.features.map(f => { const p = f.properties, e = p.extent, km = e ? G.distance(e[1], e[0], e[3], e[2]) / 1000 : 0.5; const kind = p.name ? KINDS[p.osm_value] || (/^(yes|residential|administrative|unclassified|tertiary|secondary|primary)$/.test(p.osm_value) ? KINDS[p.type] || '' : String(p.osm_value || '').replace(/_/g, ' ')) : ''; return { kind, name: p.name || [p.street, p.housenumber].filter(Boolean).join(' ') || p.city, why: [kind && kind[0].toUpperCase() + kind.slice(1), p.name && p.street, p.district || (p.city !== p.name && p.city), p.country].filter(Boolean).join(', '), lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], agl: Math.min(4e6, Math.max(140, km * 420)), pitch: km > 400 ? -70 : km > 30 ? -40 : -22 }; }).filter((a, i, all) => !all.slice(0, i).some(b => b.name === a.name && b.kind === a.kind && G.distance(a.lat, a.lon, b.lat, b.lon) < 5000)).slice(0, 7); }; // places by name, the nearest of a name first
  const seenFrom = p => { const back = p.agl * 1.7, q2 = p.pitch > -60 ? G.offset(p.lat, p.lon, 0, -back) : [p.lat, p.lon]; return { ...p, lat: q2[0], lon: q2[1], heading: 0 }; }; // a found place is looked at from a little to the south of it
  function buildPlaces() {
    const i = $('#goto'), box = $('#places'), close = () => { box.hidden = true; i.value = ''; i.blur(); OW.view.canvas.focus({ preventScroll: true }); };
    const mine = () => { const s = el('button', 'sign here'); s.type = 'button'; s.innerHTML = '<u></u><b>Where I am now</b><i>asks your browser; nothing is kept or passed on by this page</i><em></em>'; s.onclick = () => { const say = t => (s.querySelector('i').textContent = t); if (!navigator.geolocation) return say('This browser cannot tell'); say('Asking your browser'); navigator.geolocation.getCurrentPosition(g => { OW.go({ lat: g.coords.latitude, lon: g.coords.longitude, agl: 320, heading: 0, pitch: -32 }); close(); }, () => say('The browser did not say. Type a place instead'), { maximumAge: 600000, timeout: 15000 }); }; return s; };
    /* the houses round you whose rooms somebody has mapped, so that you can walk into them: the nearest four, each by its nearest door */
    const houses = () => { const I = OW.indoor, had = new Set(), l = []; if (!I || cam.agl > 3000) return []; for (const p of I.plans.values()) { const X = p.ready && p.X; if (!X || had.has(X) || !X.ways || !X.ways.length) continue; had.add(X); let best = null, bd = 1e9; for (const w of X.ways) { const d = G.distance(cam.lat, cam.lon, w.lat, w.lon); if (d < bd) { bd = d; best = w; } } l.push({ p, w: best, d: bd, n: X.ways.length }); }
      return l.sort((a, b) => a.d - b.d).slice(0, 4).map(h => { const w = h.w, g = w.p.c.frame.toGeo(w.x + w.nx * 6, 0, w.z + w.nz * 6), s = sign({ name: I.nameOf(h.p) || 'A house with mapped rooms', why: `a house you can walk into, ${h.n === 1 ? 'one way in' : h.n + ' ways in'}${h.p.X.guessed ? ' (its door is a guess)' : ''}`, lat: g.lat, lon: g.lon }, null, close); s.onclick = () => { OW.go({ lat: g.lat, lon: g.lon, agl: 1.7, heading: (Math.atan2(-w.nx, w.nz) * G.R2D + 360) % 360, pitch: 2, walk: true }); close(); }; return s; }); };
    const suggest = () => { const some = POOL.map(p => [Math.random(), p]).sort((a, b) => a[0] - b[0]).slice(0, 8).map(a => a[1]); box.replaceChildren(sign(HOME, null, close), mine(), ...houses(), ...some.map(p => sign(p, null, close)), sign(ORBIT, null, close)); box.hidden = false; };
    i.onfocus = () => { if (!i.value) suggest(); }; i.onkeydown = e => { if (e.key === 'Escape') close(); if (e.key === 'Enter') { const f = box.querySelector('.sign'); if (f && i.value) f.click(); } if (e.key === 'ArrowDown' && !box.hidden) { const f = box.querySelector('.sign'); if (f) { e.preventDefault(); f.focus(); } } };
    box.onkeydown = e => { const a = document.activeElement; if (!a || !a.classList.contains('sign')) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); let n = e.key === 'ArrowDown' ? a.nextElementSibling : a.previousElementSibling; while (n && !n.classList.contains('sign')) n = e.key === 'ArrowDown' ? n.nextElementSibling : n.previousElementSibling; if (n) n.focus(); else if (e.key === 'ArrowUp') i.focus(); } else if (e.key === 'Escape') close(); }; // the arrow keys walk down the list and back up into the box
    i.oninput = () => { const q = i.value.trim(), n = ++hunt; if (!q) return suggest(); setTimeout(async () => { if (n !== hunt) return; const m = /^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/.exec(q); if (m) { box.replaceChildren(Math.abs(+m[1]) <= 90 && Math.abs(+m[2]) <= 180 ? sign({ name: `${(+m[1]).toFixed(4)}, ${(+m[2]).toFixed(4)}`, why: Math.abs(+m[1]) > 84.9 ? 'the map ends at 85 degrees: as near as it gets' : 'latitude, longitude', lat: +m[1], lon: +m[2] }, null, close) : el('p', 'none', 'Latitude runs from -90 to 90 and longitude from -180 to 180, latitude first: 50.10, 14.39')); return; }
      try { const l = await lookup(q); if (n !== hunt) return; box.replaceChildren(...(l.length ? l.map(p => { const s = sign(p, null, close); s.onclick = () => { OW.go(seenFrom(p)); close(); }; return s; }) : [el('p', 'none', 'No place found with that name.')])); } catch (e) { box.replaceChildren(el('p', 'none', 'Search is not answering. Try coordinates such as 50.10, 14.39.')); } }, 320); };
    document.addEventListener('pointerdown', e => { if (!e.target.closest('#seek')) box.hidden = true; });
  }
  /* The caption: OW.here (js/layers.js) asks the geocoder, this only writes what it found.
     When you arrive somewhere, by a flight or by walking into another quarter, the place is announced in large letters
     for a few seconds, the way a film titles a new scene. Water is set in italics and land upright, as on a map. */
  const deg = (v, a, b) => `${Math.abs(v).toFixed(2)}° ${v < 0 ? b : a}`, still = matchMedia('(prefers-reduced-motion: reduce)');
  let titled = '', titledAt = -1e9, flew = false, due = false, hold = 0;
  function announce(name) { const pl = $('#place'); titled = name; titledAt = performance.now(); due = false; if (still.matches || !name) return; $('#title').textContent = name; pl.classList.add('arrive'); clearTimeout(hold); hold = setTimeout(() => pl.classList.remove('arrive'), 3400); }
  UI.place = () => {
    const t = $('#name'), s = $('#where'), h = OW.here, p = h.p, pl = $('#place'), now = performance.now(); let a, b, water = false;
    if (cam.flight) flew = true; else if (flew) { flew = false; due = true; } // a flight has just ended: say where it brought you
    if (cam.agl > 2.5e6) { a = 'Earth'; b = metres(cam.agl) + ' up'; }
    else if (!h.at) return;
    else if (!p) { a = h.sea || 'Open water'; b = `${deg(h.at[0], 'N', 'S')}, ${deg(h.at[1], 'E', 'W')}`; water = true; }
    else { a = (cam.agl > 60000 ? p.country : cam.agl > 4000 ? p.city || p.county || p.state || p.name : p.district || p.locality || p.city || p.name || p.county) || p.country || ''; b = [p.city, p.state && !p.city ? p.state : '', p.country].filter(v => v && v !== a).join(', '); }
    if (t.textContent !== a) t.textContent = a; if (s.textContent !== b) s.textContent = b; pl.classList.toggle('water', water);
    if (!UI.entered || cam.flight || !a) return; const fresh = cam.agl > 2.5e6 || (h.at && G.distance(h.at[0], h.at[1], cam.lat, cam.lon) < Math.max(900, cam.agl * 0.6)); // is the name on file the name of this spot?
    if (fresh && ((due && (a !== titled || now - titledAt > 45000)) || (a !== titled && now - titledAt > 14000 && cam.speed < 140))) announce(a); else if (fresh) due = false;
  };
  /* the address bar always holds the spot you are at and the layers that are on, so any view can be bookmarked or sent to a friend */
  let shared = '';
  const share = () => { const on = [...L.running.keys()].filter(id => { const d = L.byId.get(id); return !d || !d.shared || d.shared(); }).join(','), usual = on === (OW.start || []).join(','); if (cam.flight || !OW.world.started || !OW.view.settled || !(UI.touched || OW.controls.used() || !usual)) return; const h = `#${cam.lat.toFixed(5)},${cam.lon.toFixed(5)},${cam.agl < 100 ? cam.agl.toFixed(1) : Math.round(cam.agl)},${Math.round(cam.heading)},${Math.round(cam.pitch)}${usual ? '' : '&on=' + on}`; /* the layers are named whenever they differ from what is on at the start, also when none is on */ if (h === shared) return; shared = h; try { history.replaceState(null, '', location.href.split('#')[0] + h); } catch (e) { /* some browsers refuse this for pages opened from disk */ } };
  addEventListener('hashchange', () => { if (location.hash === shared) return; const m = /^#(-?[\d.]+),(-?[\d.]+)(?:,([\d.]+))?(?:,(-?[\d.]+))?(?:,(-?[\d.]+))?/.exec(location.hash); if (m && Math.abs(+m[1]) <= 90) OW.go({ lat: +m[1], lon: G.wrapLon(+m[2]), agl: +(m[3] || 200), heading: +(m[4] || 0), pitch: +(m[5] || -15) }); });

  /* ---- how high you are: a scale of the heights worth stopping at, from the street to orbit ---- */
  const STOPS = [['Orbit', 11500000], ['Country', 130000], ['City', 1700], ['Rooftops', 75], ['Street', 1.7]], span = [Math.log(1.7), Math.log(16000000)], posOf = h => 100 - ((Math.log(Math.max(1.7, h)) - span[0]) / (span[1] - span[0])) * 100, stops = [];
  function buildRail() { const r = $('#rail'); for (const [n, h] of STOPS) { const b = el('button', 'stop', `<span>${n}</span>`); b.type = 'button'; b.style.top = posOf(h) + '%'; b.title = h < 3 ? 'Walk here' : 'Rise to ' + metres(h); b.setAttribute('aria-label', n + ', ' + metres(h)); b.onclick = () => { OW.controls.rise(h); OW.view.canvas.focus({ preventScroll: true }); }; r.append(b); stops.push([b, posOf(h)]); } r.append(el('output', 'mark', '')); }

  /* ---- bottom bar ---- */
  UI.mode = () => { for (const b of document.querySelectorAll('#mode button')) b.setAttribute('aria-pressed', b.dataset.m === cam.mode); };
  function buildBar() {
    for (const b of document.querySelectorAll('#mode button')) b.onclick = () => { OW.controls.setMode(b.dataset.m); OW.view.canvas.focus({ preventScroll: true }); };
    const h = $('#hour'); h.oninput = () => { OW.time.set(+h.value); clockFace(); }; $('#live').onclick = () => { OW.time.goLive(); clockFace(); }; $('#help').onclick = () => { const t = $('#tips'); t.toggleAttribute('hidden'); $('#help').setAttribute('aria-pressed', !t.hidden); }; $('#sources').onclick = sources;
    const pad = $('#stick'), k = pad.firstElementChild; let id = null; const move = e => { const r = pad.getBoundingClientRect(), x = OW.sky.clamp((e.clientX - r.left - r.width / 2) / (r.width / 2), -1, 1), y = OW.sky.clamp((e.clientY - r.top - r.height / 2) / (r.height / 2), -1, 1); OW.controls.touch.x = x; OW.controls.touch.y = -y; k.style.transform = `translate(${x * 30}px,${y * 30}px)`; }, end = () => { id = null; OW.controls.touch.x = OW.controls.touch.y = 0; k.style.transform = ''; };
    pad.onpointerdown = e => { id = e.pointerId; pad.setPointerCapture(id); OW.controls.stop(); move(e); }; pad.onpointermove = e => { if (e.pointerId === id) move(e); }; pad.onpointerup = pad.onpointercancel = end;
    for (const b of document.querySelectorAll('#lift button')) { const v = +b.dataset.v; b.onpointerdown = e => { b.setPointerCapture(e.pointerId); OW.controls.stop(); OW.controls.touch.up = v; }; b.onpointerup = b.onpointercancel = () => (OW.controls.touch.up = 0); }
    $('#menu').onclick = () => UI.sheet(!document.body.classList.contains('menu')); $('#shut').onclick = () => UI.sheet(false);
    $('#who').onclick = () => (OW.profile ? OW.profile.open() : OW.weave.loom('me')); $('#who').hidden = !(OW.me && OW.me.can); if (OW.me) OW.me.watch(UI.who); UI.who(); // who is signed in, and the way to sign in (js/me.js)
    { const b = $('#fresh'), n = b.querySelector('span'); let t = 0; b.onclick = () => { const say = m => { n.textContent = m; clearTimeout(t); t = setTimeout(() => (n.textContent = 'Something new'), 3200); }; b.disabled = true; OW.weave.discover(say).finally(() => (b.disabled = false)); OW.view.canvas.focus({ preventScroll: true }); }; } // to something woven in that you have not seen (js/weave.js, js/crowd.js)
    $('#north').onclick = () => { OW.controls.level(); OW.view.canvas.focus({ preventScroll: true }); }; // north up, and the middle of the picture stays where it is
    new MutationObserver(() => $('#menu').setAttribute('aria-expanded', document.body.classList.contains('menu'))).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('pointerdown', e => { if (document.body.classList.contains('menu') && !e.target.closest('#post, #menu')) document.body.classList.remove('menu'); }, true); /* a click anywhere but in the list of layers closes it; the click still does what it would have done */
  }
  UI.who = () => { const b = $('#who'), u = OW.me && OW.me.user, n = u && OW.talk ? OW.talk.unread : 0; b.innerHTML = esc(u ? u.name.split(/\s+/)[0] : 'Sign in') + (n ? `<output>${n > 99 ? '99+' : n}</output>` : ''); b.title = u ? (n ? `${n} ${n === 1 ? 'letter waits' : 'letters wait'} for you. ` : '') + 'Your profile: what you wove in, your letters and your account' : 'Sign in to weave in streams of your own, and to write to others'; b.classList.toggle('in', !!u); }; // the number: letters that wait (js/talk.js)
  /* the layers slide in from the left, and out again */
  UI.sheet = open => { document.body.classList.toggle('menu', open); if (!open) OW.view.canvas.focus({ preventScroll: true }); else if (matchMedia('(pointer: fine)').matches) setTimeout(() => $('#find').focus({ preventScroll: true }), 80); }; // on a phone the keyboard stays down until it is asked for
  /* day and night at this place across the 24 hours of the time line, from where the sun really stands */
  let dayKey = '';
  function daylight() {
    const l = OW.time.local(), k = [cam.lat.toFixed(1), cam.lon.toFixed(1), l.getUTCDate(), l.getUTCMonth(), OW.time.offset].join(); if (k === dayKey) return; dayKey = k;
    const h0 = l.getUTCHours() + l.getUTCMinutes() / 60, ms0 = OW.time.ms(), up = G.unit(cam.lat, cam.lon), LOW = -0.0145; let rise = null, set = null, prev = null, any = false; // the sun counts as up from 0.83 degrees below the horizon
    for (let i = 0; i <= 96; i++) { const h = i / 4, e = G.dot(up, G.sun(ms0 + (h - h0) * 3600000)); if (e > LOW) any = true; if (prev !== null && prev <= LOW !== e <= LOW) { const at = h - (0.25 * (e - LOW)) / (e - prev); if (e > LOW) rise = at; else set = at; } prev = e; }
    const d = $('#day'), pct = v => ((v / 24) * 100).toFixed(1) + '%';
    UI.sun = { rise, set, any }; if (rise !== null && set !== null && rise < set) { d.style.setProperty('--dawn', pct(rise)); d.style.setProperty('--dusk', pct(set)); } else { d.style.setProperty('--dawn', any ? '-10%' : '130%'); d.style.setProperty('--dusk', any ? '110%' : '140%'); }
  }
  /* the one colour of the interface is the colour of the sunlight where you are */
  const TONES = [[-14, [190, 204, 219]], [-6, [205, 213, 222]], [-2, [244, 160, 124]], [5, [246, 178, 116]], [15, [240, 198, 144]], [42, [243, 222, 178]]]; let toneKey = '';
  function sunTone() { const e = cam.agl > 1.5e6 ? 15 : OW.sky.sunEl; let c = TONES[0][1]; for (let i = 1; i < TONES.length; i++) { const [e0, c0] = TONES[i - 1], [e1, c1] = TONES[i]; if (e >= e1) { c = c1; continue; } if (e > e0) { const t = (e - e0) / (e1 - e0); c = c0.map((v, k) => Math.round(v + (c1[k] - v) * t)); } break; } const k = `rgb(${c.join()})`; if (k !== toneKey) { toneKey = k; document.documentElement.style.setProperty('--sun', k); } }
  function clockFace() { const l = OW.time.local(), h = l.getUTCHours() + l.getUTCMinutes() / 60, t = `${String(l.getUTCHours()).padStart(2, '0')}:${String(l.getUTCMinutes()).padStart(2, '0')}`; if (document.activeElement !== $('#hour') || OW.time.live) $('#hour').value = h; $('#clock').textContent = t; $('#live').setAttribute('aria-pressed', OW.time.live); const w = OW.sky.now, d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][l.getUTCDay()]; const low = cam.agl < 60000; $('#sky').textContent = [`${d} ${t}`, !low || w.temp === null || w.temp === undefined ? '' : Math.round(w.temp) + ' °C', low && w.text].filter(Boolean).join(', '); daylight(); sunTone(); }

  /* ---- cards ---- */
  /* Go and stand before a thing: a little way off, facing it. On foot and close by you walk up to it; otherwise you fly.
     Things high in the sky (aircraft, satellites) and things that move are only opened, not chased. */
  UI.visit = (it, moving) => {
    if (!it || moving || !isFinite(it.lat) || !isFinite(it.lon)) return false; const g = OW.world.heightAt(it.lat, it.lon) ?? cam.ground, top = it.abs ? it.alt - g : it.alt ?? 7; if (!(top < 2500)) return false;
    const d = G.distance(cam.lat, cam.lon, it.lat, it.lon), b = d > 2 ? G.bearing(cam.lat, cam.lon, it.lat, it.lon) : cam.heading, foot = cam.mode === 'walk' && d < 260 && top < 30, s = foot ? Math.min(d, 7) : OW.sky.clamp(d * 0.22, 18, 1600), agl = foot ? 1.7 : Math.max(5, s * 0.42 + Math.max(0, top) * 0.6);
    if (d < s * 1.2 && (foot || Math.abs(cam.agl - agl) < agl * 0.6)) return false; /* you stand before it already */ const q = G.dest(it.lat, it.lon, b + 180, s); UI.touched = true; $('#tip').hidden = true;
    OW.controls.flyTo({ lat: q[0], lon: q[1], agl, heading: b, pitch: foot ? OW.sky.clamp(Math.atan2(top - 1.7, s) * G.R2D, -10, 14) : -Math.atan2(agl - Math.max(0, top), s) * G.R2D, then: foot ? 'walk' : null }); return true;
  };
  UI.card = (c, at) => {
    const b = $('#card'), was = UI.panelId; UI.panelId = (c && c.layer) || null; if (was !== UI.panelId) tuned(); if (!c) { b.hidden = true; UI.open = null; UI.at = null; return; } UI.open = c; UI.at = at && isFinite(at.lat) && isFinite(at.lon) && !at.moving ? at : null; const p = [];
    if (c.img) p.push(`<div class="pic"><img alt="" src="${esc(c.img)}"></div>`); p.push(`<h2>${esc(c.title)}</h2>`); if (c.sub) p.push(`<p class="sub">${esc(c.sub)}</p>`); b.classList.toggle('panel', !!c.layer); if (c.text) p.push(`<p>${esc(c.text)}</p>`); if (c.rows) p.push(`<dl>${c.rows.filter(r => r && r[1] !== undefined && r[1] !== null && r[1] !== '').map(r => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>`);
    if (c.play) p.push('<button type="button" class="act" id="listen">Listen</button>'); if (c.link) p.push(`<p><a href="${esc(c.link)}" target="_blank" rel="noopener">${esc(c.linkText || 'Open the source page')}</a></p>`); if (c.credit) p.push(`<p class="credit">${esc(c.credit)}</p>`); if (c.more) p.push(`<p class="credit"><a href="${esc(c.more[1])}" target="_blank" rel="noopener">${esc(c.more[0])}</a></p>`);
    if (c.fold) p.push(`<details><summary>${esc(c.fold[0])}</summary><pre>${esc(c.fold[1])}</pre></details>`);
    $('#cardin').innerHTML = p.join(''); const im = b.querySelector('img'); if (im) im.onerror = () => im.parentNode.remove(); if (c.play) $('#listen').onclick = () => c.play(); if (c.build) { try { c.build($('#cardin')); } catch (e) { console.warn(e); } } b.hidden = false; b.scrollTop = 0;
    if (UI.at) { const t = UI.at, go = sign({ name: 'Take me there', why: '', lat: t.lat, lon: t.lon }); go.classList.add('go'); go.onclick = e => { e.stopPropagation(); UI.visit(t); OW.view.canvas.focus({ preventScroll: true }); }; const h = b.querySelector('h2'); (h && h.nextSibling ? h.parentNode.insertBefore(go, b.querySelector('.sub') ? b.querySelector('.sub').nextSibling : h.nextSibling) : $('#cardin').append(go)); const pic = b.querySelector('.pic'); if (pic) { pic.style.cursor = 'pointer'; pic.title = 'Take me there'; pic.onclick = () => UI.visit(t); } if (h) { h.style.cursor = 'pointer'; h.title = 'Take me there'; h.onclick = () => UI.visit(t); } }
  };
  UI.player = () => { const A = OW.sound, p = $('#player'); if (!A.el) { p.hidden = true; return; } p.hidden = false; $('#track').textContent = A.title; $('#playstate').textContent = { load: 'Tuning in', on: 'Playing', bad: 'This one is off the air', click: 'Click anywhere to hear it' }[A.state] || ''; };
  addEventListener('pointerdown', () => { const A = OW.sound; if (A.el && A.state === 'click') A.el.play().catch(() => {}); }, true);

  /* ---- inside a house, and beside a way into one (js/indoor.js) ---- */
  UI.inside = () => {
    const I = OW.indoor, h = $('#house'), e = $('#enter'); if (!I) return; const on = I.on;
    if (on) { const n = on.levels.length, i = on.levels.indexOf(I.level), room = I.room && (I.room.name || I.room.what); h.hidden = false; e.hidden = true; $('#houseName').textContent = I.nameOf(on) || 'Indoors'; $('#houseFloor').textContent = (room ? room + ', floor ' : 'Floor ') + I.level; $('#floorUp').disabled = i >= n - 1; $('#floorDown').disabled = i <= 0; $('#floorUp').hidden = $('#floorDown').hidden = n < 2; return; }
    h.hidden = true; const w = UI.entered && !cam.flight && cam.agl < 30 && I.near ? I.way() : null; if (w && w.d < 40) { e.hidden = false; const t = 'Go in' + (w.name ? ': ' + w.name : ''); if (e.textContent !== t) e.textContent = t; } else e.hidden = true;
  };

  /* ---- credits ---- */
  const BASE = [['© OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright'], ['OpenMapTiles', 'https://openmaptiles.org/'], ['OpenFreeMap', 'https://openfreemap.org/'], ['terrain © Mapterhorn', 'https://mapterhorn.com/attribution'], OW.commercial ? ['weather MET Norway', 'https://www.met.no/'] : ['weather Open-Meteo', 'https://open-meteo.com/'], ['imagery NASA', 'https://earthdata.nasa.gov/gibs']];
  /* One line: OpenStreetMap by name, as its licence asks, and how many more are to be thanked. Under the pointer, at a tap
     or with the Tab key the line opens and names every one of them, each a link to its own terms. */
  UI.credits = () => { const s = new Map(BASE.slice(1)), put = (n, u) => { if (n && !/^(©\s*)?OpenStreetMap( contributors)?$/i.test(n)) s.set(n, u); }; for (const on of L.running.values()) { put(on.def.credit || on.def.source[0], on.def.source[1]); if (on.credit) put(on.credit[0], on.credit[1]); }
    const link = ([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`, f = $('#foot'), k = [...s.keys()].join('|'); if (k === f.dataset.k) return; f.dataset.k = k;
    $('#credit').innerHTML = link(BASE[0]) + (s.size ? ` and <button id="thanks" type="button" aria-expanded="${f.classList.contains('open')}" aria-controls="credits">${s.size} more open ${s.size === 1 ? 'source' : 'sources'}</button>` : ''); $('#credits').innerHTML = [...s].map(link).join('');
    const b = $('#thanks'); if (b) b.onclick = () => { const o = f.classList.toggle('open'); b.setAttribute('aria-expanded', o); }; };
  document.addEventListener('pointerdown', e => { const f = $('#foot'); if (f.classList.contains('open') && !e.target.closest('#foot')) { f.classList.remove('open'); const b = $('#thanks'); if (b) b.setAttribute('aria-expanded', 'false'); } });
  function sources() { const d = $('#book'); $('#mend').innerHTML = `Seen a street or a house that is wrong? They come from OpenStreetMap, which anyone may correct: <a href="https://www.openstreetmap.org/#map=${cam.agl > 3000 ? 14 : 18}/${cam.lat.toFixed(5)}/${cam.lon.toFixed(5)}" target="_blank" rel="noopener">open this spot there</a>. Something wrong with this page itself? <a href="https://github.com/ranaji10/OpenWorld/issues" target="_blank" rel="noopener">Tell us</a>. <a href="${esc(OW.help.privacy())}" target="_blank" rel="noopener">What this world knows about you</a>.`; $('#booklist').innerHTML = L.groups.map(g => { const l = L.list.filter(x => x.group === g.id); return l.length ? `<h3>${esc(g.name)}</h3><ul>${l.map(x => `<li><b>${esc(x.name)}</b> <a href="${esc(x.source[1])}" target="_blank" rel="noopener">${esc(x.source[0])}</a>, ${esc(x.licence)}${x.personal ? ' <mark>personal use only</mark>' : ''}</li>`).join('')}</ul>` : ''; }).join(''); d.showModal(); }

  UI.second = () => { clockFace(); OW.here.update(); UI.place(); UI.inside(); share(); UI.here(); { const b = $('#fresh'), any = L.list.some(d => d.group === 'streams' && !d.own); b.hidden = !any; const k = any && OW.weave.news ? OW.weave.news() : 0; $('#freshN').textContent = k ? (k > 99 ? '99+' : k) : ''; } if (OW.controls.used() && !UI.learned) { UI.learned = true; setTimeout(() => { $('#tips').setAttribute('hidden', ''); $('#help').setAttribute('aria-pressed', 'false'); }, 9000); } const f = $('#perf'); if (!f.hidden) f.textContent = `${OW.view.fps} fps, ${OW.view.calls} draw calls, ${(OW.view.triangles / 1e6).toFixed(2)} M triangles, ${OW.world.stats.buildings.toLocaleString('en')} buildings, ${OW.world.stats.waiting} waiting`; };
  let mark = null;
  let needle = null, turned = 999;
  UI.frame = () => { { const n = needle || (needle = $('#north')), a = Math.round(cam.heading * 2) / 2; if (n && a !== turned) { turned = a; n.style.setProperty('--n', -a + 'deg'); n.classList.toggle('off', a > 3 && a < 357); } } { const s = $('#speed'), on = cam.mode === 'drive' && !cam.flight; if (s.hidden === on) s.hidden = !on; if (on) { const t = Math.round(cam.kmh || 0) + ' km/h'; if (s.textContent !== t) s.textContent = t; } } const m = mark || (mark = $('#rail .mark')); if (!m) return; const at = posOf(cam.agl), t = metres(cam.agl); m.style.top = at + '%'; if (m.textContent !== t) m.textContent = t; for (const [b, p] of stops) b.classList.toggle('near', Math.abs(p - at) < 3.4); }; // a stop steps aside while the reading stands on it

  /* ---- the way in ----
     A title, which waits until the world is there. Whoever comes for the first time is then asked three short things,
     one to a screen, with the world turning behind them: where to begin, a look at what that place is like this very
     minute, and how they would like to move. Every screen can be skipped. A visitor who has been here before is asked
     nothing, and one who followed an address somebody sent never sees the title at all. The questions after signing in
     (js/guide.js) are built the same way, by OW.scene. */
  OW.intro = { on: false, frame(dt) { OW.controls.keys.clear(); OW.controls.update(dt); if (!still.matches && !cam.flight) cam.heading = (cam.heading + dt * 0.9) % 360; } }; // meanwhile the world turns slowly behind the title
  const WAITING = ['#world', '#top', '#post', '#dock', '#rail', '#tips', '#stick', '#lift', '#card', '#player'], wait = on => { for (const q of WAITING) $(q).inert = on; }; // behind the title nothing can be reached with the Tab key either
  /* One screen: a small line over it, the question, and then some of: readings, a line of text, a box to type in, answers
     as plain words (each says a little more about itself below when pointed at), buttons, a foot note.
     Gives back the means to change its answers and its readings while it stands. */
  OW.scene = (box, o) => {
    const put = () => {
      const p = []; if (o.over !== undefined) p.push(`<p class="over">${esc(o.over)}</p>`); p.push(`<h2 class="ask">${esc(o.head)}</h2>`); if (o.small !== undefined) p.push(`<p class="tiny">${esc(o.small)}</p>`); if (o.reads) p.push('<dl class="reads"></dl>'); if (o.line) p.push(`<p class="line">${esc(o.line)}</p>`);
      if (o.field) p.push(`<input class="field" type="search" placeholder="${esc(o.field)}" aria-label="${esc(o.field)}" autocomplete="off" spellcheck="false">`); if (o.answers) p.push('<div class="answers"></div><p class="cap" aria-live="polite"></p>'); if (o.html) p.push(o.html); if (o.acts) p.push('<div class="acts"></div>'); if (o.foot) p.push(`<p class="fine">${o.foot}</p>`);
      box.innerHTML = p.join(''); box.classList.toggle('mid', !!o.mid); const cap = box.querySelector('.cap');
      const answers = l => { const a = box.querySelector('.answers'); if (!a) return; a.replaceChildren(...l.map(q => { const b = el('button', 'answer', esc(q.name) + (q.tag ? `<sup>${esc(q.tag)}</sup>` : '')); b.type = 'button'; if (q.soon) b.setAttribute('aria-disabled', 'true'); b.onmouseenter = b.onfocus = () => { if (cap) cap.textContent = q.cap || ''; }; b.onclick = () => { if (!q.soon && q.go) q.go(); }; return b; })); if (cap) cap.textContent = o.cap || ''; };
      const reads = l => { const d = box.querySelector('.reads'); if (d) d.innerHTML = l.map(r => `<div><dd>${esc(r[0])}</dd><dt>${esc(r[1])}</dt></div>`).join(''); };
      if (o.answers) answers(o.answers); if (o.reads) reads(o.reads);
      const acts = box.querySelector('.acts'); for (const a of o.acts || []) { const b = el('button', a.quiet ? 'quiet' : 'ring next', esc(a.name)); b.type = 'button'; b.onclick = a.go; acts.append(b); }
      const f = box.querySelector('.field'); if (f && o.type) { let t = 0; f.oninput = () => { clearTimeout(t); t = setTimeout(() => o.type(f.value.trim(), answers), 320); }; f.onkeydown = e => { if (e.key === 'Enter') { const b = box.querySelector('.answer:not([aria-disabled])'); if (b && f.value.trim()) b.click(); } }; }
      requestAnimationFrame(() => box.classList.remove('out')); const first = box.querySelector(o.field && matchMedia('(pointer: fine)').matches ? '.field' : '.acts .ring, [data-first], .answer'); if (first) first.focus({ preventScroll: true });
      return { answers, reads, box };
    };
    const quick = still.matches || !box.childElementCount; if (!quick) box.classList.add('out'); return new Promise(r => setTimeout(() => r(put()), quick ? 0 : 360));
  };
  const hm = h => { const m = Math.round(h * 60); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  /* how to move, said once in one line when you come in, and gone as soon as you have moved */
  let hintT = 0; UI.toast = (t, ms = 4600) => { const p = $('#hint'); if (!p || !t) return; p.textContent = t; p.hidden = false; clearTimeout(hintT); hintT = setTimeout(() => { p.hidden = true; }, ms); }; /* one line at the top that goes away by itself: what became of something you just did */ const hint = how => { const touch = matchMedia('(pointer: coarse)').matches, p = $('#hint'); p.textContent = how === 'walk' ? (touch ? 'One finger looks around. The round stick walks.' : 'Drag to look around. W A S D to walk, Shift to run. F to fly.') : how === 'drive' ? (touch ? 'The stick is pedals and wheel.' : 'W and S are the pedals, A and D steer. G to get out.') : touch ? 'One finger looks around, the stick moves, two fingers zoom out to orbit.' : 'Drag to look around. W A S D to move, E and Q to rise and sink, scroll to zoom.'; p.hidden = false; clearTimeout(hintT); const gone = () => { p.hidden = true; }, t0 = performance.now(); hintT = setTimeout(function w() { if (performance.now() - t0 > 14000 || (OW.controls.used() && performance.now() - t0 > 5000)) gone(); else hintT = setTimeout(w, 500); }, 500); };
  UI.ready = () => {
    const b = $('#boot'), box = $('#bootIn'), go = $('#go'), back = $('#bootBack'), skip = $('#bootSkip'); let poll = 0, step = 0, last = null;
    const enter = how => { if (UI.entered) return; UI.entered = true; clearInterval(poll); OW.intro.on = false; b.classList.add('gone'); b.inert = true; wait(false); document.body.classList.add('in'); removeEventListener('keydown', key, true); OW.view.canvas.focus({ preventScroll: true }); due = true; UI.place();
      if (how === 'walk') OW.controls.rise(1.7); else if (how === 'drive') OW.controls.setMode('drive'); if (typeof how === 'string') hint(how); };
    const key = e => { const typing = /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || ''); if (e.key === 'Escape') { e.preventDefault(); enter(); } else if ((e.key === 'Enter' || e.key === ' ') && step === 0 && !typing) { e.preventDefault(); e.stopPropagation(); go.click(); } };
    if (!OW.intro.on) return enter();
    let fresh = true; try { fresh = !localStorage.getItem('openworld.met'); localStorage.setItem('openworld.met', '1'); } catch (e) { /* a private window: then every visit is a first one */ } if (/[?&]first\b/.test(location.search)) fresh = true; /* ?first in the address shows the way in again, as on a first visit */
    const corners = n => { step = n; back.hidden = n < 2; skip.hidden = n < 1; b.classList.toggle('asked', n > 0); };
    const town = (OW.view.near && OW.view.near.name) || '', spot = () => $('#name').textContent || town || 'Right here';
    const where = () => { corners(1); clearInterval(poll);
      const usual = [{ name: spot(), cap: 'Stay where the world has opened' + ($('#where').textContent ? ': ' + $('#where').textContent : ''), go: () => arrive(null) }, ...['Prague Castle', 'The Matterhorn', 'Venice', 'Tokyo Tower', 'Empire State Building', 'Taj Mahal', 'Kilimanjaro', 'Sydney Opera House'].map(n => POOL.find(q => q.name.startsWith(n))).filter(Boolean).map(q => ({ name: q.name.split(',')[0].replace('Empire State Building', 'New York').replace('Tokyo Tower', 'Tokyo').replace('Sydney Opera House', 'Sydney'), cap: `${q.name}, ${q.why}`, go: () => { OW.go(q); arrive(q.name.split(',')[0]); } })), { name: 'Orbit', cap: 'The whole Earth, from 11,500 km up', go: () => { OW.go(ORBIT); arrive('Earth'); } }];
      OW.scene(box, { over: 'First, a place', head: 'Where shall we begin?', line: town ? `Anywhere on Earth. The world has opened over ${town}, because that is where you seem to be.` : 'Anywhere on Earth: a town, a mountain, an address.', field: 'Search a place', answers: usual,
        type: async (q, set) => { if (!q) return set(usual); try { const l = await lookup(q); const had = new Set(), list = []; for (const r of l) { let n = r.name; if (had.has(n)) n = `${r.name}, ${String(r.why).split(', ')[0].toLowerCase()}`; if (!n || had.has(n)) continue; had.add(n); list.push({ name: n, cap: r.why, go: () => { OW.go(seenFrom(r)); arrive(r.name); } }); } /* two places of one name are told apart by what they are */ set(list.length ? list.slice(0, 6) : [{ name: 'No place of that name', soon: true }]); } catch (e) { set(usual); } } }); };
    const arrive = name => { corners(2); clearInterval(poll); last = name;
      OW.scene(box, { mid: true, over: '', head: name || spot(), small: '', reads: [['…', 'now'], ['…', 'sunset today'], ['…', 'layers of open data here'], ['…', 'things people left nearby']], line: 'From here on all of it is real, and of this minute: the weather, the light, the hour, and what people left behind.', acts: [{ name: 'Continue', go: how }] }).then(api => {
        const fill = () => { if (step !== 2) return; const w = OW.sky.now || {}, far = cam.agl > 2.5e6, ov = box.querySelector('.over'), sm = box.querySelector('.tiny'), h1 = box.querySelector('.ask'); if (!name && h1 && !cam.flight) h1.textContent = spot(); if (ov) ov.textContent = far ? 'From orbit' : cam.flight ? 'On the way' : $('#where').textContent; if (sm) sm.textContent = `${deg(cam.lat, 'N', 'S')}  ${deg(cam.lon, 'E', 'W')}`;
          UI.here(true); let left = 0; if (OW.crowd) for (const s of OW.crowd.sets) for (const it of s.items) if (isFinite(it.lat) && G.distance(cam.lat, cam.lon, it.lat, it.lon) < (far ? 4e7 : 5000)) left++;
          api.reads(far ? [[metres(cam.agl), 'above the ground'], [$('#clock').textContent, 'your time'], [String(L.list.length), 'layers of open data'], [String(left), 'things people left']] : [[cam.flight || w.temp === null || w.temp === undefined ? '…' : Math.round(w.temp) + ' °C', cam.flight ? 'now' : w.text || 'now'], [UI.sun && UI.sun.set !== null && !cam.flight ? hm(UI.sun.set) : UI.sun && !cam.flight ? (UI.sun.any ? 'none' : 'dark') : '…', UI.sun && UI.sun.set === null && !cam.flight ? (UI.sun.any ? 'the sun stays up today' : 'the sun stays down today') : 'sunset today'], [String(L.list.length - away), 'layers of open data here'], [String(left), 'things people left nearby']]); };
        fill(); poll = setInterval(fill, 800); }); };
    const how = () => { corners(3); clearInterval(poll); const touch = matchMedia('(pointer: coarse)').matches;
      OW.scene(box, { over: 'Last, how you move', head: 'How would you like to go about?', cap: 'You can change it at any moment, down in the corner.', answers: [{ name: 'On foot', cap: touch ? 'The round stick walks, one finger looks around. Houses are solid.' : 'W A S D to walk, Shift to run, drag to look around. Houses are solid.', go: () => enter('walk') }, { name: 'Flying', cap: touch ? 'The stick moves you, the two arrows rise and sink, two fingers zoom all the way out to orbit.' : 'W A S D to move, E and Q to rise and sink, scroll to zoom all the way out to orbit.', go: () => enter('fly') }, { name: 'By car', cap: touch ? 'The stick is pedals and wheel. It follows the ground anywhere on Earth.' : 'W and S are the pedals, A and D steer, Shift goes faster. It follows the ground anywhere on Earth.', go: () => enter('drive') }] }); };
    back.onclick = () => (step === 3 ? arrive(last) : where()); skip.onclick = () => enter();
    b.classList.add('ready'); go.hidden = false; go.textContent = fresh ? 'Begin' : 'Enter'; go.onclick = fresh ? where : () => enter(); go.focus({ preventScroll: true }); addEventListener('keydown', key, true);
  };

  UI.init = () => {
    new ResizeObserver(() => document.documentElement.style.setProperty('--foot', $('#foot').offsetHeight + 'px')).observe($('#foot')); // long credits push the bottom bar up instead of running under it
    try { if (localStorage.getItem('openworld.hand') === 'left') document.body.classList.add('lefty'); } catch (e) { /* then the usual sides */ } /* the stick on the right, for whoever asked for that in their profile */
    buildLayers(); buildPlaces(); buildRail(); buildBar(); UI.mode(); UI.credits(); clockFace(); tally(); wait(true);
    $('#tips').setAttribute('hidden', ''); $('#help').setAttribute('aria-pressed', 'false'); // how to move is said in one line on the way in; the whole list is behind the ?
    $('#floorUp').onclick = () => { OW.indoor.floor(1); OW.view.canvas.focus({ preventScroll: true }); }; $('#floorDown').onclick = () => { OW.indoor.floor(-1); OW.view.canvas.focus({ preventScroll: true }); };
    $('#leave').onclick = $('#enter').onclick = () => { OW.indoor.step(); UI.inside(); OW.view.canvas.focus({ preventScroll: true }); };
    OW.controls.onClick = (x, y) => { $('#places').hidden = true; const h = OW.pins.under(x, y); if (h) { if (h.item.cluster) return OW.go({ lat: h.item.lat, lon: h.item.lon, agl: Math.max(30, cam.agl * 0.3), pitch: Math.min(cam.pitch, -30) }); /* one mark standing for several: come closer and they part */ if (h.item.key !== undefined && OW.seen) OW.seen.add(h.item.key); const it = h.item, at = { lat: it.lat, lon: it.lon, alt: it.alt ?? (h.set.o && h.set.o.alt), abs: it.abs, moving: !!(h.set.moving || it.flies) }, c = typeof it.card === 'function' ? it.card(it) : it.card; if (c && c.then) { UI.card({ title: it.title || 'Loading', text: 'Loading' }, at); const mine = UI.open; c.then(v => { if (UI.open === mine) UI.card(v, at); }).catch(() => UI.card({ title: it.title, text: 'The source did not answer.' }, at)); } else if (c) UI.card(c, at); UI.visit(at, at.moving); return; } /* a click on a thing opens what it has to say and takes you to it */ for (const on of L.running.values()) if (on.tap && on.tap(x, y)) return; UI.card(null); };
    let last = 0; OW.controls.onMove = (x, y) => { const n = performance.now(); if (n - last < 60) return; last = n; const h = OW.pins.under(x, y), t = $('#tip'); OW.view.canvas.style.cursor = h ? 'pointer' : ''; if (!h || !h.item.title) { t.hidden = true; return; } t.innerHTML = `<b>${esc(h.item.title)}</b>${h.item.sub ? `<span>${esc(h.item.sub)}</span>` : ''}`; t.hidden = false; t.style.transform = `translate(${Math.min(innerWidth - 270, x + 14)}px,${Math.min(innerHeight - 70, y + 14)}px)`; };
    OW.view.canvas.addEventListener('pointerleave', () => { $('#tip').hidden = true; }); OW.view.canvas.addEventListener('wheel', () => { $('#tip').hidden = true; }, { passive: true });
    $('#close').onclick = () => UI.card(null); $('#hush').onclick = () => { const o = OW.sound.owner; OW.sound.stop(); if (o && o.hush) o.hush(); };
    addEventListener('keydown', e => { if (e.key === 'Escape') { UI.card(null); $('#tips').setAttribute('hidden', ''); $('#help').setAttribute('aria-pressed', 'false'); if (document.body.classList.contains('menu')) UI.sheet(false); } if (e.key === 'Escape') $('#foot').classList.remove('open'); if (e.code === 'KeyP' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) $('#perf').toggleAttribute('hidden'); if (e.code === 'KeyN' && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && UI.entered) OW.controls.level(); });
    (function loop() { UI.frame(); requestAnimationFrame(loop); })();
  };
})();
