/* Open World: the signpost (layers and places), the height post, time, cards and credits. */
(function () {
  'use strict';
  const OW = window.OW, G = OW.geo, L = OW.layers, { esc } = OW.help, $ = s => document.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const cam = OW.cam, rows = new Map(), UI = (OW.ui = {});
  const metres = h => (h < 1000 ? Math.round(h) + ' m' : h < 10000 ? (h / 1000).toFixed(1) + ' km' : Math.round(h / 1000).toLocaleString('en') + ' km');

  const PLACES = [
    { name: 'Vítězné náměstí', why: 'Dejvice at street level', lat: 50.09985, lon: 14.39488, agl: 1.7, heading: 62, pitch: 4, walk: true },
    { name: 'Prague Castle', why: 'from above the gardens', lat: 50.0956, lon: 14.3932, agl: 150, heading: 135, pitch: -14 },
    { name: 'Tromsø', why: 'for the northern lights', lat: 69.6285, lon: 18.915, agl: 420, heading: 20, pitch: 12 },
    { name: 'Helsinki', why: 'for ships in the harbour', lat: 60.178, lon: 24.948, agl: 1400, heading: 172, pitch: -20 },
    { name: 'London', why: 'for live street cameras', lat: 51.4995, lon: -0.0905, agl: 330, heading: 330, pitch: -16 },
    { name: 'Manhattan', why: 'for towers', lat: 40.6995, lon: -74.0172, agl: 260, heading: 28, pitch: -6 },
    { name: 'Chamonix', why: 'for real mountains', lat: 45.955, lon: 6.848, agl: 1100, heading: 165, pitch: -2 },
    { name: 'Rome', why: 'for the Roman Empire map', lat: 41.8842, lon: 12.4838, agl: 320, heading: 25, pitch: -20 },
    { name: 'Kīlauea, Hawaii', why: 'for volcano cameras', lat: 19.375, lon: -155.29, agl: 2600, heading: 10, pitch: -28 },
    { name: 'Orbit', why: 'for the whole Earth', lat: 38, lon: 18, agl: 11500000, heading: 0, pitch: -89 },
  ];
  OW.go = p => { UI.card(null); $('#tip').hidden = true; OW.controls.flyTo({ lat: p.lat, lon: p.lon, agl: p.agl ?? 220, heading: p.heading ?? cam.heading, pitch: p.pitch ?? -16, then: p.walk ? 'walk' : null }); };

  /* a sign with a pointed end, aimed the way you would have to travel */
  function sign(p, color, onGo) {
    const d = G.distance(cam.lat, cam.lon, p.lat, p.lon), b = ((G.bearing(cam.lat, cam.lon, p.lat, p.lon) - cam.heading + 540) % 360) - 180, left = b < 0 && d > 60;
    const s = el('button', 'sign' + (left ? ' left' : '')); s.type = 'button'; s.style.setProperty('--c', color);
    s.innerHTML = `<span><b>${esc(p.name)}</b>${p.why ? `<i>${esc(p.why)}</i>` : ''}<em>${d < 60 ? 'here' : metres(d)}</em></span>`; s.onclick = () => { OW.go(p); if (onGo) onGo(); }; return s;
  }

  /* ---- layers ---- */
  function buildLayers() {
    const box = $('#layers');
    for (const g of L.groups) {
      const items = L.list.filter(d => d.group === g.id); if (!items.length) continue;
      const wrap = el('section', 'group'), head = el('button', 'sign head', `<span><b>${esc(g.name)}</b><em></em></span>`), list = el('div', 'list'); wrap.style.setProperty('--c', g.color); wrap.dataset.mark = g.mark; head.type = 'button';
      const open = v => { wrap.classList.toggle('open', v); head.setAttribute('aria-expanded', v); }; head.onclick = () => open(!wrap.classList.contains('open')); open(!!g.open); wrap.open = open;
      for (const d of items) { const r = el('div', 'row'), b = el('button', 'switch', `<i class="blaze"></i><span>${esc(d.name)}</span>`); b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', 'false'); b.title = d.about; b.onclick = () => L.toggle(d.id); r.append(b); list.append(r); rows.set(d.id, { r, b, wrap, d, head }); }
      wrap.append(head, list); box.append(wrap);
    }
    $('#find').oninput = e => { const q = e.target.value.trim().toLowerCase(); document.body.classList.toggle('finding', !!q); for (const { r, d, wrap } of rows.values()) { const hit = !q || (d.name + ' ' + d.about + ' ' + d.source[0]).toLowerCase().includes(q); r.hidden = !hit; } for (const w of document.querySelectorAll('.group')) { const any = [...w.querySelectorAll('.row')].some(r => !r.hidden); w.hidden = !any; w.classList.toggle('match', !!q && any); } };
    $('#alloff').onclick = () => { for (const id of [...L.running.keys()]) L.turnOff(id); };
  }
  function control(d, c) {
    if (c.type === 'button') { const b = el('button', 'act', esc(c.label)); b.type = 'button'; b.dataset.c = c.id; b.onclick = () => L.set(d.id, c.id, Date.now()); return b; }
    const w = el('label', 'ctl'); w.dataset.c = c.id;
    if (c.type === 'choice') { w.innerHTML = `<span>${esc(c.label)}</span>`; const s = el('select'); for (const [v, t] of c.options) { const o = el('option'); o.value = v; o.textContent = t; o.selected = String(v) === String(c.value); s.append(o); } s.onchange = () => L.set(d.id, c.id, s.value); w.append(s); return w; }
    const show = v => (c.show ? c.show(+v) : v); w.innerHTML = `<span>${esc(c.label)} <b>${esc(show(c.value))}</b></span>`; const i = el('input'); i.type = 'range'; i.min = c.min; i.max = c.max; i.step = c.step || 1; i.value = c.value; let t; i.oninput = () => { w.querySelector('b').textContent = show(i.value); clearTimeout(t); t = setTimeout(() => L.set(d.id, c.id, +i.value), c.lag ?? 120); }; w.append(i); return w;
  }
  UI.row = id => {
    const x = rows.get(id); if (!x) return; const { r, b, d, wrap, head } = x, on = L.running.has(id); b.setAttribute('aria-checked', on); r.classList.toggle('on', on); const old = r.querySelector('.more'); if (old) old.remove();
    if (on) {
      wrap.open(true); const m = el('div', 'more'); m.append(el('p', 'note', '')); m.append(el('p', 'about', esc(d.about))); for (const c of d.controls) m.append(control(d, c));
      if (d.go) { const gs = [].concat(d.go); for (const g of gs) m.append(sign({ why: '', ...g }, getComputedStyle(wrap).getPropertyValue('--c'))); }
      m.append(el('p', 'src', `<a href="${esc(d.source[1])}" target="_blank" rel="noopener">${esc(d.source[0])}</a>, ${esc(d.licence)}${d.personal ? '. <b>Personal use only</b>' : ''}`)); r.append(m); const run = L.running.get(id); if (run) UI.note(id, run.note, run.tone);
    }
    const n = [...wrap.querySelectorAll('.row.on')].length; head.querySelector('em').textContent = n ? n + ' on' : ''; const k = L.running.size; $('#alloff').hidden = !k; $('#count').textContent = k ? `${k} of ${L.list.length} on` : `${L.list.length} to try, all off`; UI.credits();
  };
  UI.setControl = (id, k, v) => { const x = rows.get(id), w = x && x.r.querySelector(`[data-c="${k}"]`), c = x && x.d.controls.find(q => q.id === k); if (!w) return; if (c.type === 'button') { w.textContent = v ? c.stop : c.label; return; } const i = w.querySelector('input,select'); i.value = v; const b = w.querySelector('b'); if (b) b.textContent = c.show ? c.show(+v) : v; };
  UI.note = (id, text, tone) => { const x = rows.get(id), p = x && x.r.querySelector('.note'); if (p) { p.textContent = text; p.dataset.tone = tone || ''; } };

  /* ---- places ---- */
  const KINDS = { administrative: 'municipality', city: 'city', town: 'town', village: 'village', district: 'district', locality: 'place', street: 'street', house: 'address', country: 'country', state: 'region', county: 'region', stop: 'stop', tram_stop: 'tram stop', bus_stop: 'bus stop', station: 'station' }; let hunt = 0;
  function buildPlaces() {
    const i = $('#goto'), box = $('#places'), close = () => { box.hidden = true; i.value = ''; i.blur(); OW.view.canvas.focus({ preventScroll: true }); };
    const suggest = () => { box.replaceChildren(...PLACES.map((p, k) => sign(p, ['#d4202a', '#0b5fa5', '#1c8a3c', '#f5c400'][k % 4], close))); box.hidden = false; };
    i.onfocus = () => { if (!i.value) suggest(); }; i.onkeydown = e => { if (e.key === 'Escape') close(); if (e.key === 'Enter') { const f = box.querySelector('.sign'); if (f && i.value) f.click(); } };
    i.oninput = () => { const q = i.value.trim(), n = ++hunt; if (!q) return suggest(); setTimeout(async () => { if (n !== hunt) return; const m = /^(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)$/.exec(q); if (m) { box.replaceChildren(sign({ name: q, lat: +m[1], lon: +m[2] }, '#d4202a', close)); return; }
      try { const j = await OW.net.json(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=12&lat=${cam.lat.toFixed(2)}&lon=${cam.lon.toFixed(2)}`, { keep: 3600 }); if (n !== hunt) return; const l = j.features.map(f => { const p = f.properties, e = p.extent, km = e ? G.distance(e[1], e[0], e[3], e[2]) / 1000 : 0.5; const kind = p.name ? KINDS[p.osm_value] || (/^(yes|residential|administrative|unclassified|tertiary|secondary|primary)$/.test(p.osm_value) ? KINDS[p.type] || '' : String(p.osm_value || '').replace(/_/g, ' ')) : ''; return { kind, name: p.name || [p.street, p.housenumber].filter(Boolean).join(' ') || p.city, why: [kind && kind[0].toUpperCase() + kind.slice(1), p.name && p.street, p.district || (p.city !== p.name && p.city), p.country].filter(Boolean).join(', '), lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], agl: Math.min(4e6, Math.max(140, km * 420)), pitch: km > 400 ? -70 : km > 30 ? -40 : -22 }; }).filter((a, i, all) => !all.slice(0, i).some(b => b.name === a.name && b.kind === a.kind && G.distance(a.lat, a.lon, b.lat, b.lon) < 5000)).slice(0, 7);
        box.replaceChildren(...(l.length ? l.map(p => { const back = p.agl * 1.7, q2 = p.pitch > -60 ? G.offset(p.lat, p.lon, 0, -back) : [p.lat, p.lon]; const s = sign(p, '#d4202a', close); s.onclick = () => { OW.go({ ...p, lat: q2[0], lon: q2[1], heading: 0 }); close(); }; return s; }) : [el('p', 'none', 'No place found with that name.')])); } catch (e) { box.replaceChildren(el('p', 'none', 'Search is not answering. Try coordinates such as 50.10, 14.39.')); } }, 320); };
    document.addEventListener('pointerdown', e => { if (!e.target.closest('#top')) box.hidden = true; });
  }
  let named = null, asking = 0;
  UI.place = async () => {
    const t = $('#name'), s = $('#where'); if (cam.agl > 2.5e6) { t.textContent = 'Earth'; s.textContent = metres(cam.agl) + ' up'; named = null; return; }
    const d = named ? G.distance(named.lat, named.lon, cam.lat, cam.lon) : 1e9; if (d < Math.max(280, cam.agl * 0.5) || cam.flight || Date.now() - asking < 5000) return; asking = Date.now(); const at = { lat: cam.lat, lon: cam.lon };
    try { const j = await OW.net.json(`https://photon.komoot.io/reverse?lat=${at.lat.toFixed(4)}&lon=${at.lon.toFixed(4)}&limit=1${cam.agl > 60000 ? '&layer=country&layer=state' : ''}`, { keep: 86400 }), p = (j.features[0] || {}).properties; named = at; if (!p) { t.textContent = 'Open water'; s.textContent = `${at.lat.toFixed(2)}, ${at.lon.toFixed(2)}`; return; } const a = cam.agl > 60000 ? p.country : cam.agl > 4000 ? p.city || p.county || p.state || p.name : p.district || p.locality || p.city || p.name || p.county; t.textContent = a || p.country || ''; s.textContent = [p.city, p.state && !p.city ? p.state : '', p.country].filter(v => v && v !== a).join(', '); } catch (e) { named = at; }
  };

  /* ---- height post ---- */
  const STOPS = [['Orbit', 11500000], ['Country', 130000], ['City', 1700], ['Rooftops', 75], ['Street', 1.7]], span = [Math.log(1.7), Math.log(16000000)], posOf = h => 100 - ((Math.log(Math.max(1.7, h)) - span[0]) / (span[1] - span[0])) * 100;
  function buildRail() { const r = $('#rail'); for (const [n, h] of STOPS) { const b = el('button', 'stop', `<span>${n}</span>`); b.type = 'button'; b.style.top = posOf(h) + '%'; b.title = h < 3 ? 'Walk here' : 'Rise to ' + metres(h); b.onclick = () => OW.controls.rise(h); r.append(b); } r.append(el('output', 'mark', '')); }

  /* ---- bottom bar ---- */
  UI.mode = () => { for (const b of document.querySelectorAll('#mode button')) b.setAttribute('aria-pressed', b.dataset.m === cam.mode); };
  function buildBar() {
    for (const b of document.querySelectorAll('#mode button')) b.onclick = () => { OW.controls.setMode(b.dataset.m); OW.view.canvas.focus({ preventScroll: true }); };
    const h = $('#hour'); h.oninput = () => { OW.time.set(+h.value); clockFace(); }; $('#live').onclick = () => { OW.time.goLive(); clockFace(); }; $('#help').onclick = () => $('#tips').toggleAttribute('hidden'); $('#sources').onclick = sources;
    const pad = $('#stick'), k = pad.firstElementChild; let id = null; const move = e => { const r = pad.getBoundingClientRect(), x = OW.sky.clamp((e.clientX - r.left - r.width / 2) / (r.width / 2), -1, 1), y = OW.sky.clamp((e.clientY - r.top - r.height / 2) / (r.height / 2), -1, 1); OW.controls.touch.x = x; OW.controls.touch.y = -y; k.style.transform = `translate(${x * 30}px,${y * 30}px)`; }, end = () => { id = null; OW.controls.touch.x = OW.controls.touch.y = 0; k.style.transform = ''; };
    pad.onpointerdown = e => { id = e.pointerId; pad.setPointerCapture(id); OW.controls.stop(); move(e); }; pad.onpointermove = e => { if (e.pointerId === id) move(e); }; pad.onpointerup = pad.onpointercancel = end;
    for (const b of document.querySelectorAll('#lift button')) { const v = +b.dataset.v; b.onpointerdown = e => { b.setPointerCapture(e.pointerId); OW.controls.stop(); OW.controls.touch.up = v; }; b.onpointerup = b.onpointercancel = () => (OW.controls.touch.up = 0); }
    $('#menu').onclick = () => document.body.classList.toggle('menu');
  }
  function clockFace() { const l = OW.time.local(), h = l.getUTCHours() + l.getUTCMinutes() / 60, t = `${String(l.getUTCHours()).padStart(2, '0')}:${String(l.getUTCMinutes()).padStart(2, '0')}`; if (document.activeElement !== $('#hour') || OW.time.live) $('#hour').value = h; $('#clock').textContent = t; $('#live').setAttribute('aria-pressed', OW.time.live); const w = OW.sky.now, d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][l.getUTCDay()]; const low = cam.agl < 60000; $('#sky').textContent = [`${d} ${t}`, !low || w.temp === null || w.temp === undefined ? '' : Math.round(w.temp) + ' °C', low && w.text].filter(Boolean).join(', '); document.documentElement.classList.toggle('night', OW.sky.sunEl < -5 && cam.agl < 1e6); }

  /* ---- cards ---- */
  UI.card = c => {
    const b = $('#card'); if (!c) { b.hidden = true; UI.open = null; return; } UI.open = c; const p = [];
    if (c.img) p.push(`<div class="pic"><img alt="" src="${esc(c.img)}"></div>`); p.push(`<h2>${esc(c.title)}</h2>`); if (c.sub) p.push(`<p class="sub">${esc(c.sub)}</p>`); if (c.text) p.push(`<p>${esc(c.text)}</p>`); if (c.rows) p.push(`<dl>${c.rows.filter(r => r && r[1] !== undefined && r[1] !== null && r[1] !== '').map(r => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>`);
    if (c.play) p.push('<button type="button" class="act" id="listen">Listen</button>'); if (c.link) p.push(`<p><a href="${esc(c.link)}" target="_blank" rel="noopener">${esc(c.linkText || 'Open the source page')}</a></p>`); if (c.credit) p.push(`<p class="credit">${esc(c.credit)}</p>`);
    $('#cardin').innerHTML = p.join(''); const im = b.querySelector('img'); if (im) im.onerror = () => im.parentNode.remove(); if (c.play) $('#listen').onclick = () => c.play(); b.hidden = false; b.scrollTop = 0;
  };
  UI.player = () => { const A = OW.sound, p = $('#player'); if (!A.el) { p.hidden = true; return; } p.hidden = false; $('#track').textContent = A.title; $('#playstate').textContent = { load: 'Tuning in', on: 'Playing', bad: 'This one is off the air', click: 'Click anywhere to hear it' }[A.state] || ''; };
  addEventListener('pointerdown', () => { const A = OW.sound; if (A.el && A.state === 'click') A.el.play().catch(() => {}); }, true);

  /* ---- credits ---- */
  const BASE = [['© OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright'], ['OpenMapTiles', 'https://openmaptiles.org/'], ['OpenFreeMap', 'https://openfreemap.org/'], ['terrain © Mapterhorn', 'https://mapterhorn.com/attribution'], OW.commercial ? ['weather MET Norway', 'https://www.met.no/'] : ['weather Open-Meteo', 'https://open-meteo.com/'], ['imagery NASA', 'https://earthdata.nasa.gov/gibs']];
  UI.credits = () => { const s = new Map(BASE); for (const on of L.running.values()) s.set(on.def.credit || on.def.source[0], on.def.source[1]); $('#credit').innerHTML = [...s].map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(', '); };
  function sources() { const d = $('#book'); $('#booklist').innerHTML = L.groups.map(g => { const l = L.list.filter(x => x.group === g.id); return l.length ? `<h3>${esc(g.name)}</h3><ul>${l.map(x => `<li><b>${esc(x.name)}</b> <a href="${esc(x.source[1])}" target="_blank" rel="noopener">${esc(x.source[0])}</a>, ${esc(x.licence)}${x.personal ? ' <mark>personal use only</mark>' : ''}</li>`).join('')}</ul>` : ''; }).join(''); d.showModal(); }

  UI.second = () => { clockFace(); UI.place(); if (OW.controls.used() && !UI.learned) { UI.learned = true; setTimeout(() => $('#tips').setAttribute('hidden', ''), 9000); } const f = $('#perf'); if (!f.hidden) f.textContent = `${OW.view.fps} fps, ${OW.view.calls} draw calls, ${(OW.view.triangles / 1e6).toFixed(2)} M triangles, ${OW.world.stats.buildings.toLocaleString('en')} buildings, ${OW.world.stats.waiting} waiting`; };
  UI.frame = () => { const m = $('#rail .mark'); if (m) { m.style.top = posOf(cam.agl) + '%'; const t = metres(cam.agl); if (m.textContent !== t) m.textContent = t; } };

  UI.init = () => {
    new ResizeObserver(() => document.documentElement.style.setProperty('--foot', $('#foot').offsetHeight + 'px')).observe($('#foot')); // long credits push the bottom bar up instead of running under it
    buildLayers(); buildPlaces(); buildRail(); buildBar(); UI.mode(); UI.credits(); clockFace(); $('#count').textContent = `${L.list.length} to try, all off`;
    OW.controls.onClick = (x, y) => { $('#places').hidden = true; const h = OW.pins.under(x, y); if (h) { const c = typeof h.item.card === 'function' ? h.item.card(h.item) : h.item.card; if (c && c.then) { UI.card({ title: h.item.title || 'Loading', text: 'Loading' }); const mine = UI.open; c.then(v => { if (UI.open === mine) UI.card(v); }).catch(() => UI.card({ title: h.item.title, text: 'The source did not answer.' })); } else if (c) UI.card(c); return; } for (const on of L.running.values()) if (on.tap && on.tap(x, y)) return; UI.card(null); };
    let last = 0; OW.controls.onMove = (x, y) => { const n = performance.now(); if (n - last < 60) return; last = n; const h = OW.pins.under(x, y), t = $('#tip'); OW.view.canvas.style.cursor = h ? 'pointer' : ''; if (!h || !h.item.title) { t.hidden = true; return; } t.innerHTML = `<b>${esc(h.item.title)}</b>${h.item.sub ? `<span>${esc(h.item.sub)}</span>` : ''}`; t.hidden = false; t.style.transform = `translate(${Math.min(innerWidth - 270, x + 14)}px,${Math.min(innerHeight - 70, y + 14)}px)`; };
    OW.view.canvas.addEventListener('pointerleave', () => { $('#tip').hidden = true; }); OW.view.canvas.addEventListener('wheel', () => { $('#tip').hidden = true; }, { passive: true });
    $('#close').onclick = () => UI.card(null); $('#hush').onclick = () => { const o = OW.sound.owner; OW.sound.stop(); if (o && o.hush) o.hush(); };
    addEventListener('keydown', e => { if (e.key === 'Escape') { UI.card(null); $('#tips').setAttribute('hidden', ''); } if (e.code === 'KeyP' && !/INPUT|SELECT/.test(document.activeElement.tagName)) $('#perf').toggleAttribute('hidden'); });
    (function loop() { UI.frame(); requestAnimationFrame(loop); })();
  };
})();
