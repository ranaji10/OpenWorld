/* Layers: the world through time.
   Old maps and photographs come from every archive that has opened its doors (Prague, Vienna, Switzerland,
   France, Japan, North Rhine-Westphalia), and from Wikimedia Commons everywhere else. House dates come from
   city registers where they are open, and otherwise from what volunteers wrote into OpenStreetMap. */
(function () {
  'use strict';
  const OW = window.OW, G = OW.geo, H = OW.help, cam = OW.cam, U = OW.U, W = OW.world;
  OW.group({ id: 'time', name: 'Through time', color: '#b9a5ee', mark: 'local' });
  const inside = (la, lo, b) => lo > b[0] && lo < b[2] && la > b[1] && la < b[3], PRAGUE = [14.22, 49.94, 14.71, 50.18], CZ = [12.09, 48.55, 18.86, 51.06];
  const IPR = { source: ['IPR Praha', 'https://geoportalpraha.cz/en'], licence: 'CC BY 4.0', credit: '© IPR Praha' };
  const FS = n => `https://mp.iprpraha.cz/arcgis/rest/services/Hosted/${n}/FeatureServer/0`;
  const xyz = (url, o) => ({ url, solid: true, glow: 0.34, ...o });
  const praha = (svc, o = {}) => xyz(`https://gs-pub.praha.eu/imgs/rest/services/${svc}/ImageServer/exportImage?bbox={bbox}&bboxSR=3857&imageSR=3857&size=1024,1024&format=jpgpng&f=image`, { size: 1024, min: 12, max: 18, from: 12, area: PRAGUE, parallel: 3, timeout: 60000, ...o });
  const wms = (base, layer, o) => xyz(`${base}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=${layer}&STYLES=&SRS=EPSG:3857&BBOX={bbox}&WIDTH=512&HEIGHT=512&FORMAT=image/png&TRANSPARENT=true`, { size: 512, parallel: 4, timeout: 45000, ...o });
  Object.assign(OW.kit, { inside, PRAGUE, IPR, FS, xyz, praha, wms });

  /* ---- the archive: who has opened which old sheets. pick(year) answers with what to lay on the ground. ---- */
  const ign = (layer, fmt, o) => xyz(`https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${layer}&STYLE=normal&FORMAT=image/${fmt}&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}`, { min: 7, from: 7, ...o });
  const gsi = (id, ext) => xyz(`https://cyberjapandata.gsi.go.jp/xyz/${id}/{z}/{x}/{y}.${ext}`, { min: 10, max: 17, from: 10 });
  const wien = id => xyz(`https://mapsneu.wien.gv.at/wmts/${id}/grau/google3857/{z}/{y}/{x}.jpeg`, { min: 11, max: 19, from: 11 });
  const nrw = (svc, layer) => wms('https://www.wms.nrw.de/geobasis/' + svc, layer, { min: 9, max: 17, from: 9 });
  const steps = list => y => { const s = list.filter(a => a[0] <= y && y < a[1]).pop(); return s ? [{ key: s[2], name: s[2], tiles: s[3] }] : []; }; // rows of [from year, until year, name, tiles]
  const PLANS = [[1791, 'arch/plan_herget_1791', 'Herget’s plan of Prague, 1791', 0], [1816, 'arch/plan_juttner_1816', 'Jüttner’s plan of Prague, 1816', 0], [1842, 'arch/stabilni_katastr_cisarske_otisky_2880', 'Imperial land register, 1840s', 1], [1869, 'arch/plan_mayr_1869', 'Mayr’s plan of Prague, 1869', 0], [1889, 'arch/plan_pav_1889', 'Plan of Prague, 1889', 1], [1891, 'arch/plan_poloh_1891', 'Survey of Prague, 1891', 0], [1909, 'arch/plan_orient_1909', 'Prague city plan, 1909', 1], [1920, 'arch/plan_vysko_1920', 'Survey of Prague, 1920s', 1], [1938, 'arch/plan_orient_1938', 'Prague city plan, 1938', 1], [1944, 'arch/plan_prahy_1944', 'Prague city plan, 1944', 1]];
  const ARCHIVE = [
    { id: 'prague', from: 1791, until: 1955, area: PRAGUE, at: (la, lo) => inside(la, lo, PRAGUE), ...IPR,
      pick: y => { if (y >= 1955) return []; const p = PLANS.filter(q => q[0] <= Math.max(y, 1791)), full = p.filter(q => q[3]).pop(), more = p.filter(q => !q[3] && (!full || q[0] > full[0])).slice(-1); return [full, ...more].filter(Boolean).map((q, i) => ({ key: q[1], name: q[2], tiles: praha(q[1], { order: 14 + i }) })); } },
    { id: 'vienna', from: 1938, until: 1976, area: [16.18, 48.11, 16.58, 48.33], at: (la, lo) => inside(la, lo, [16.18, 48.11, 16.58, 48.33]), source: ['Stadt Wien', 'https://data.wien.gv.at'], credit: 'Stadt Wien, data.wien.gv.at',
      pick: steps([[1938, 1956, 'Vienna from the air, 1938', wien('lb1938')], [1956, 1976, 'Vienna from the air, 1956', wien('lb1956')]]) },
    { id: 'ch', from: 1844, until: 2019, area: [5.9, 45.8, 10.5, 47.85], at: (la, lo, h) => h.cc === 'CH' || h.cc === 'LI', source: ['swisstopo', 'https://www.swisstopo.admin.ch/en/timetravel'], credit: '© swisstopo',
      pick: y => (y < 1844 || y > 2018 ? [] : [{ key: 'ch' + y, name: 'Swiss national map of ' + y, tiles: xyz(`https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.zeitreihen/default/${y}1231/3857/{z}/{x}/{y}.png`, { min: 8, max: 18, from: 8 }) }]) },
    { id: 'nrw', from: 1836, until: 1960, area: [5.85, 50.3, 9.5, 52.55], at: (la, lo, h) => h.cc === 'DE' && /Rhine-Westphalia|Nordrhein/.test(h.state), source: ['Geobasis NRW', 'https://www.bezreg-koeln.nrw.de/geobasis-nrw'], credit: 'Geobasis NRW',
      pick: steps([[1836, 1891, 'Prussian first survey, 1836 to 1850', nrw('wms_nw_uraufnahme', 'nw_uraufnahme_rw')], [1891, 1936, 'Prussian new survey, 1891 to 1912', nrw('wms_nw_neuaufnahme', 'nw_neuaufnahme')], [1936, 1960, 'Map sheets of 1936 to 1945', nrw('wms_nw_tk25_1936-1945', 'nw_tk25_1936-1945')]]) },
    { id: 'fr', from: 1756, until: 1966, area: [-5.3, 41.3, 9.7, 51.2], at: (la, lo, h) => h.cc === 'FR' && inside(la, lo, [-5.3, 41.3, 9.7, 51.2]), source: ['IGN and BnF', 'https://geoservices.ign.fr'], credit: 'IGN-F / Géoplateforme, BnF',
      pick: steps([[1756, 1820, 'Cassini’s map of France, 1750s to 1780s', ign('BNF-IGNF_GEOGRAPHICALGRIDSYSTEMS.CASSINI', 'png', { max: 14 })], [1820, 1950, 'French staff map, 1820 to 1866', ign('GEOGRAPHICALGRIDSYSTEMS.ETATMAJOR40', 'jpeg', { max: 15 })], [1950, 1966, 'France from the air, 1950 to 1965', ign('ORTHOIMAGERY.ORTHOPHOTOS.1950-1965', 'png', { max: 18 })]]) },
    { id: 'jp', from: 1945, until: 1995, area: [122.9, 24, 146, 45.6], at: (la, lo, h) => h.cc === 'JP', source: ['GSI Japan', 'https://maps.gsi.go.jp/development/ichiran.html'], credit: 'Geospatial Information Authority of Japan',
      pick: steps([[1945, 1961, 'Japan from the air, 1945 to 1950', gsi('ort_USA10', 'png')], [1961, 1974, 'Japan from the air, 1961 to 1969', gsi('ort_old10', 'png')], [1974, 1979, 'Japan from the air, 1974 to 1978', gsi('gazo1', 'jpg')], [1979, 1984, 'Japan from the air, 1979 to 1983', gsi('gazo2', 'jpg')], [1984, 1987, 'Japan from the air, 1984 to 1986', gsi('gazo3', 'jpg')], [1987, 1995, 'Japan from the air, 1987 to 1990', gsi('gazo4', 'jpg')]]) },
  ];
  /* everywhere else: old maps from Wikimedia Commons that volunteers have pinned to the ground */
  const COMMONS = { id: 'commons', from: 0, source: ['Wikimaps Warper', 'https://warper.wmflabs.org'], credit: 'maps from Wikimedia Commons' };
  async function pinned(on, lat, lon) {
    const b = H.box(lat, lon, 5), j = await on.json(`https://warper.wmflabs.org/api/v1/maps?bbox=${b.w.toFixed(3)},${b.s.toFixed(3)},${b.e.toFixed(3)},${b.n.toFixed(3)}&format=json&per_page=100`, { keep: 86400, timeout: 40000 });
    return (j.data || []).map(m => { const a = m.attributes || {}, bb = String(a.bbox || '').split(',').map(Number), yr = +(/\b(1[0-9]{3}|20[0-2][0-9])\b/.exec(`${a.date_depicted || ''} ${a.title || ''}`) || [])[1]; return { id: m.id, bb, yr, ok: /warped|published/.test(a.status), span: bb.length === 4 ? G.distance(bb[1], bb[0], bb[3], bb[2]) : 1e9, title: H.short(String(a.title || 'Old map').replace(/^File:/, '').replace(/\.\w{3,4}$/, '').replace(/_/g, ' '), 70) }; }).filter(m => m.ok && m.yr && m.span < 400000 && m.bb.every(isFinite));
  }

  /* ---- when did each house go up? ---- */
  const PERIOD = { 0: [2011, 2020], 1: [2002, 2010], 2: [1990, 2001], 3: [1976, 1989], 4: [1954, 1975], 5: [1939, 1953], 6: [1925, 1938], 7: [1915, 1924], 8: [1890, 1914], 9: [1876, 1889], 10: [1843, 1875], 11: [0, 1842], '9+': [0, 1889], '8+': [0, 1914], '7+': [0, 1924], '6+': [0, 1938], '5+': [0, 1953] };
  const yearOf = s => { const m = /(\d{4})/.exec(s); if (m) return +m[1] + (/\d{3}0s/.test(s) ? 5 : 0); const c = /C(\d\d)/i.exec(s); return c ? (c[1] - 1) * 100 + 50 : 0; }, NOW = new Date().getUTCFullYear();
  /* a register that draws its own outlines: date each of our houses by the outline its middle falls in */
  function fromShapes(c, f, range) {
    const cells = new Map(); for (const q of f) { const g = q.geometry, d = g && range(q.properties || {}); if (!d) continue; for (const part of g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates]) { const r = part[0].map(([lo, la]) => { const w = c.frame.toWorld(la, lo, 0, [0, 0, 0]); return [w[0], w[2]]; }), xs = r.map(v => v[0]), zs = r.map(v => v[1]), o = { r, range: d, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; for (let j = Math.floor(o.z0 / 40); j <= Math.floor(o.z1 / 40); j++) for (let i = Math.floor(o.x0 / 40); i <= Math.floor(o.x1 / 40); i++) { const k = j * 4096 + i; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(o); } } }
    const at = (x, z) => { for (const o of cells.get(Math.floor(z / 40) * 4096 + Math.floor(x / 40)) || []) { if (x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1) continue; let hit = false; for (let i = 0, j = o.r.length - 1; i < o.r.length; j = i++) { const [xi, zi] = o.r[i], [xj, zj] = o.r[j]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit; } if (hit) return o; } return null; };
    const years = new Uint16Array(c.count), ranges = []; let known = 0; const O = c.o; for (let i = 0; i < c.count; i++) { let m = at(O.info[i * 8 + 4], O.info[i * 8 + 5]); for (let e = O.start[i], n = O.start[i + 1], t = 0; !m && t < 6 && e + 1 < n; e += Math.max(1, Math.floor((n - O.start[i]) / 6)), t++) { const x0 = O.ring[e * 2], z0 = O.ring[e * 2 + 1], x1 = O.ring[e * 2 + 2], z1 = O.ring[e * 2 + 3], l = Math.hypot(x1 - x0, z1 - z0) || 1; m = at((x0 + x1) / 2 - ((z1 - z0) / l) * 1.6, (z0 + z1) / 2 + ((x1 - x0) / l) * 1.6); } if (m) { years[i] = m.range[1]; ranges[i] = m.range; known++; } }
    return { years, ranges, known };
  }
  /* a list of dated points: each one dates the house it stands in */
  function fromPoints(c, pts) {
    const years = new Uint16Array(c.count), ranges = [], a = [0, 0, 0]; let known = 0;
    for (const [la, lo, y] of pts) { c.frame.toWorld(la, lo, 0, a); const b = W.houseAt(c, a[0], a[2]); if (b >= 0 && !years[b]) { years[b] = y; ranges[b] = [y, y]; known++; } }
    return { years, ranges, known };
  }
  const users = new Set();
  async function findYears(on, c) {
    if (c.ages) return c.ages; const b = H.box(c.lat, c.lon, c.S / 2000 + 0.03), prague = inside(c.lat, c.lon, PRAGUE); let a = null;
    if (prague) a = { ...fromShapes(c, await H.arcgis(on, FS('URK_CUR_URK_STARIZASTAVBY_P'), b, 'obdobi,rok', '', 604800), p => (p.rok ? [p.rok, p.rok] : PERIOD[p.obdobi])), source: 'IPR Praha, CC BY 4.0' };
    else if (inside(c.lat, c.lon, CZ)) { try { a = { ...fromShapes(c, await H.arcgis(on, 'https://ags.cuzk.gov.cz/arcgis/rest/services/RUIAN/MapServer/3', b, 'dokonceni', '', 604800), p => { const y = p.dokonceni && new Date(p.dokonceni).getUTCFullYear(); return y ? [y, y] : null; }), source: 'RÚIAN, ČÚZK, CC BY 4.0' }; } catch (e) { if (on.signal.aborted) throw e; } }
    if (!a || !a.known) { // the rest of the world: whatever year volunteers have written on a building
      const rows = await H.osm(on, `nwr[building][start_date](${b.s.toFixed(4)},${b.w.toFixed(4)},${b.n.toFixed(4)},${b.e.toFixed(4)});out center 30000;`, '::lat,::lon,start_date');
      a = { ...fromPoints(c, rows.map(r => [+r[0], +r[1], yearOf(r[2] || '')]).filter(r => r[0] && r[2] > 800 && r[2] <= NOW)), source: 'OpenStreetMap contributors, ODbL' };
    }
    return (c.ages = a);
  }
  /* In the time machine a house without a date waits until today, but only where most houses are dated. Elsewhere it simply stays. */
  const paint = c => { if (!c.ages) return; const u = users.has('timemachine') && c.ages.known > c.count * 0.5 ? 2100 : 0; W.setYears(c, Uint16Array.from(c.ages.years, v => v || u)); };
  function withAges(on, id, done) {
    users.add(id); const work = async c => { try { const a = await findYears(on, c); if (on.live && a) paint(c); } catch (e) { if (on.live) { c.tries = (c.tries || 0) + 1; if (c.tries < 4) setTimeout(() => on.live && work(c), 5000 * c.tries); } } if (on.live) done(); };
    W.onCity.add(work); for (const c of W.cities.values()) if (c.ready) { paint(c); work(c); } on.off(() => { users.delete(id); W.onCity.delete(work); for (const c of W.cities.values()) if (c.ready) paint(c); });
  }
  const span = r => (r[0] === r[1] ? 'in ' + r[1] : r[0] ? `between ${r[0]} and ${r[1]}` : 'by ' + r[1]);
  const askHouse = (x, y) => { const p = OW.view.pick(x, y), b = p && W.buildingAt(p.lat, p.lon); if (!b || !b.city.ages) return false; const r = b.city.ages.ranges[b.b]; OW.ui.card({ title: r ? 'Built ' + span(r) : 'No date on record', rows: [['Height on the map', Math.round(b.height) + ' m']], credit: b.city.ages.source }); return true; };
  const tally = y => { let n = 0, k = 0, all = 0; for (const c of W.cities.values()) if (c.ready) { all += c.count; if (c.ages) for (const v of c.ages.years) if (v) { n++; if (v <= y) k++; } } return [k, n, all]; };
  const whose = () => { const s = new Set(); for (const c of W.cities.values()) if (c.ready && c.ages && c.ages.known) s.add(c.ages.source.split(',')[0]); return [...s].join(' and '); };

  /* ================================================================== */
  OW.layer({
    id: 'timemachine', group: 'time', name: 'Time machine', about: 'Slide to a year: an old map or photograph covers the ground, and where houses have dates only those already built stand up. Richest in Prague, Switzerland, France, Japan, Vienna and western Germany.',
    source: ['National and city archives, Wikimedia Commons', 'https://github.com/ranaji10/OpenWorld/blob/main/SOURCES.md'], licence: 'open, credited for each place',
    go: [{ name: 'Dejvice in 1938', lat: 50.0968, lon: 14.3868, agl: 620, heading: 45, pitch: -33 }, { name: 'Paris, back to 1756', lat: 48.848, lon: 2.335, agl: 1500, heading: 20, pitch: -40 }, { name: 'Bern, every year since 1844', lat: 46.94, lon: 7.44, agl: 1500, heading: 30, pitch: -42 }, { name: 'Tokyo, back to 1945', lat: 35.672, lon: 139.75, agl: 1300, heading: 20, pitch: -42 }],
    controls: [{ id: 'year', type: 'range', label: 'Year', min: 1750, max: 2025, step: 1, value: 1938, lag: 0 }, { id: 'play', type: 'button', label: 'Watch the place grow', stop: 'Stop' }],
    start(on) {
      let want = on.get('year'), sheets = [], key = '', playing = false, warp = null, src = null, use = []; U.uYear.value = want;
      const choose = () => { const y = on.get('year'), a = ARCHIVE.find(q => q.at(cam.lat, cam.lon, OW.here)); if (a) return [a, a.pick(y)]; if (!warp) return [null, []];
        const m = warp.filter(q => q.yr <= y && y - q.yr < 90 && inside(cam.lat, cam.lon, q.bb)).sort((p, q) => q.yr - p.yr || p.span - q.span)[0]; return [COMMONS, m ? [{ key: 'w' + m.id, name: `${m.title} (${m.yr})`, tiles: xyz(`https://warper.wmflabs.org/maps/tile/${m.id}/{z}/{x}/{y}.png`, { min: 5, max: 18, from: 5, area: m.bb, parallel: 4 }) }] : []]; };
      const tell = () => { const y = on.get('year'), [k, n] = tally(y), houses = n ? `. ${k.toLocaleString('en')} of ${n.toLocaleString('en')} dated houses nearby were standing` : '';
        if (use.length) return on.say(`${use[use.length - 1].name}${src.credit ? ', ' + src.credit : ''}${houses}`);
        on.say((src && src !== COMMONS ? (y < src.from ? `The sheets here begin in ${src.from}` : 'From here on the ground is as it is today') : warp && warp.length ? `No old map pinned here for ${y}. Volunteers have placed ${warp.length} from other years` : 'No archive has opened old maps of this spot yet') + houses, n || (src && src !== COMMONS) ? '' : 'none'); };
      const lay = () => { const [a, u] = choose(), k = u.map(q => q.key).join(); src = a; use = u; if (k !== key) { key = k; const old = sheets; sheets = u.map((q, i) => W.drape({ order: 14 + i, area: a.area, ...q.tiles })); old.forEach(s => s.off()); on.draped = sheets.length; /* tells the photographed city to step aside for the old map (js/mesh.js) */ } on.by(u.length ? a.credit : '', a && a.source[1]); tell(); };
      on.onChange((k, v) => { if (k === 'year') { want = v; lay(); } if (k === 'play') { playing = !playing; if (playing && on.get('year') > 2000) OW.layers.set('timemachine', 'year', Math.max(1750, (src && src.from) || 1840)); OW.ui.setControl('timemachine', 'play', playing); } });
      let t = 0, slow = 0;
      on.frame(dt => { if (playing) { t += dt * 9; if (t >= 1) { const y = Math.min(2025, on.get('year') + Math.floor(t)); t %= 1; OW.layers.set('timemachine', 'year', y); OW.ui.setControl('timemachine', 'year', y); if (y >= 2025) { playing = false; OW.ui.setControl('timemachine', 'play', false); } } } const d = want - U.uYear.value; U.uYear.value = Math.abs(d) < 0.02 ? want : U.uYear.value + d * Math.min(1, dt * 5); slow += dt; if (slow > 1.5 && !cam.flight) { slow = 0; lay(); } });
      on.near(8, async (lat, lon) => { warp = ARCHIVE.some(q => q.at(lat, lon, OW.here)) ? null : await pinned(on, lat, lon); lay(); }, { top: 120000, far: 'Come below 120 km to travel in time' });
      on.where(lay); on.off(() => { U.uYear.value = 99999; sheets.forEach(s => s.off()); }); withAges(on, 'timemachine', tell); on.tap = askHouse;
    },
  });

  OW.layer({
    id: 'ages', group: 'time', name: 'How old is each house?', about: 'Deep red before 1850, orange around 1900, yellow 1930, green 1960s, blue today. Grey has no date. From registers in Czechia, and wherever volunteers have noted a year, as in all of the Netherlands. Click a house to ask.',
    source: ['IPR Praha, ČÚZK, OpenStreetMap', 'https://www.openstreetmap.org/copyright'], licence: 'CC BY 4.0 and ODbL', go: [{ name: 'Dejvice from above', lat: 50.0962, lon: 14.3858, agl: 480, heading: 45, pitch: -30 }, { name: 'Amsterdam canal ring', lat: 52.366, lon: 4.886, agl: 520, heading: 40, pitch: -34 }],
    start(on) { U.uAge.value = 1; on.off(() => (U.uAge.value = 0)); withAges(on, 'ages', () => { const [, n, all] = tally(9999); on.say(n ? `${n.toLocaleString('en')} of ${all.toLocaleString('en')} houses nearby have a date, from ${whose()}` : all ? 'Nobody has recorded house dates here yet' : 'Come close to a town to see its houses', n ? '' : 'none'); }); on.tap = askHouse; },
  });

  /* ================================================================== */
  OW.layer({
    id: 'growth', group: 'time', name: 'Rings of growth', about: 'Where towns spread and when, like tree rings. Everywhere on Earth from 1985 to 2015, seen by satellite. In Prague from 1840, from the city’s own records.',
    source: ['DLR World Settlement Footprint, IPR Praha', 'https://geoservice.dlr.de/web/datasets/wsf_evo'], licence: 'CC BY 4.0', credit: 'WSF Evolution © DLR', quiet: true,
    go: [{ name: 'All of Prague', lat: 49.955, lon: 14.43, agl: 17000, heading: 0, pitch: -58 }, { name: 'Dubai', lat: 24.95, lon: 55.2, agl: 42000, heading: 20, pitch: -55 }, { name: 'Shenzhen', lat: 22.42, lon: 114.05, agl: 45000, heading: 0, pitch: -58 }],
    start(on) {
      on.drape(wms('https://geoservice.dlr.de/eoc/land/wms', 'WSF_Evolution', { solid: false, min: 4, max: 13, from: 5, order: 16, alpha: 0.85, glow: 0.3 })); let rings = null, busy = false;
      const local = async () => { const inP = inside(cam.lat, cam.lon, PRAGUE) && cam.agl < 60000; if (!inP) return on.say('Red was built by 1985. Newer ground runs through yellow (1992) and green (2000) to blue (2010) and violet (2015)'); if (rings || busy) return; busy = true;
        try { const f = await H.arcgis(on, FS('URK_CUR_URK_VYVOJZASTAVBY_P'), { w: 14.2, s: 49.93, e: 14.72, n: 50.19 }, 'rok', '&maxAllowableOffset=0.00006', 604800), ys = [...new Set(f.map(q => q.properties.rok))].sort((a, b) => a - b), C = ['#7a0f1c', '#a3241b', '#c8431a', '#e2701c', '#eea02a', '#efc94a', '#b9c45c', '#7fb06a', '#4f9a83', '#3f83a8', '#4a6cc0', '#6a5ac8'], col = y => C[Math.round((ys.indexOf(y) / Math.max(1, ys.length - 1)) * (C.length - 1))]; rings = on.drape({ kind: 'shapes', order: 17, alpha: 0.78, glow: 0.3, area: PRAGUE }); rings.shapes(H.shapes(f.sort((a, b) => b.properties.rok - a.properties.rok), p => ({ fill: col(p.rok), alpha: 1 }))); on.by('© IPR Praha', IPR.source[1]); on.say(`Prague, from the city’s records: ${ys.join(', ')}`); } finally { busy = false; } };
      on.every(4, local);
    },
  });

  /* ================================================================== */
  const GSW = 'https://storage.googleapis.com/global-surface-water/tiles2021/', FLOOD = { p2013: ['TIV_CUR_TIV_VDS_ZAPLAVA_2013_P', 'Prague in June 2013'], pq100: ['TIV_CUR_TIV_VDS_ZAPL_VLT_Q100_P', 'Prague, once in a hundred years on average'] };
  OW.layer({
    id: 'floods', group: 'time', name: 'Where the water has been', about: 'Every place a satellite has seen under water since 1984: pink where it came now and then, blue where it always is. Or floods of the last days, or Prague’s great flood of 2013.',
    source: ['EC JRC and Google, NASA, IPR Praha', 'https://global-surface-water.appspot.com'], licence: 'free with credit', credit: 'Global Surface Water: EC JRC/Google', quiet: true,
    go: [{ name: 'Above the Vltava', lat: 50.0935, lon: 14.4085, agl: 1500, heading: 20, pitch: -38 }, { name: 'The wandering Brahmaputra', lat: 25.3, lon: 89.7, agl: 90000, heading: 0, pitch: -62 }, { name: 'The shrunken Aral Sea', lat: 44.6, lon: 59.6, agl: 420000, heading: 0, pitch: -70 }],
    controls: [{ id: 'kind', type: 'choice', label: 'Show', value: 'ever', options: [['ever', 'where water has been since 1984'], ['now', 'floods seen from space this week'], ['p2013', 'Prague: the flood of 2013'], ['pq100', 'Prague: a hundred-year flood']] }],
    start(on) {
      let d = null; const load = async () => { const k = on.get('kind'); if (d) d.off(); d = null; on.by('', '');
        if (k === 'ever') { d = on.drape({ url: GSW + 'occurrence/{z}/{x}/{y}.png', max: 13, from: 3, alpha: 0.9, order: 30, glow: 0.22 }); return on.say('Pink: under water now and then. Blue: always'); }
        if (k === 'now') { d = on.drape({ url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Combined_Flood_2-Day/default/default/GoogleMapsCompatible_Level9/{z}/{y}/{x}.png', max: 9, to: 13, alpha: 0.9, order: 30, glow: 0.3 }); on.by('NASA GIBS', 'https://earthdata.nasa.gov/gibs'); return on.say('Red marks flood water seen in the last two days. Grey had clouds in the way'); }
        d = on.drape({ kind: 'shapes', order: 30, glow: 0.18, area: PRAGUE }); const f = await H.arcgis(on, FS(FLOOD[k][0]), { w: 14.2, s: 49.9, e: 14.75, n: 50.2 }, 'objectid', '&maxAllowableOffset=0.00004', 604800); d.shapes(H.shapes(f, () => ({ fill: '#2f8fe0', alpha: 0.55, line: '#bfe3ff', px: 1.4 }))); on.by('© IPR Praha', IPR.source[1]); on.say(FLOOD[k][1] + (inside(cam.lat, cam.lon, PRAGUE) ? '' : '. Follow the sign to see it')); };
      on.every(0, load); on.onChange(() => load().catch(() => on.say('The source did not answer. Trying again soon.', 'warn')));
    },
  });

  /* ================================================================== */
  OW.layer({
    id: 'oldroads', group: 'time', name: 'Roads of the ancestors', about: 'Roman roads, pilgrim ways and old trade routes that people have traced on the map, laid over today’s land. In Prague, the royal and trade roads from the 10th century on.',
    source: ['OpenStreetMap, IPR Praha', 'https://www.openstreetmap.org/copyright'], licence: 'ODbL and CC BY 4.0', quiet: true,
    go: [{ name: 'Above Prague', lat: 50.02, lon: 14.4, agl: 7000, heading: 5, pitch: -48 }, { name: 'Via Appia, Rome', lat: 41.78, lon: 12.56, agl: 9000, heading: 320, pitch: -45 }, { name: 'Roman roads of Kent', lat: 51.2, lon: 0.9, agl: 60000, heading: 0, pitch: -60 }],
    start(on) {
      const wiki = s => { const m = /^([a-z-]{2,10}):(.+)$/.exec(s || ''); return m ? `https://${m[1]}.wikipedia.org/wiki/${encodeURIComponent(m[2].replace(/ /g, '_'))}` : ''; };
      const d = on.drape({ kind: 'shapes', order: 44, glow: 0.12 }), pins = on.pins({ icon: 'street', alt: 30, labelRange: 14000 }), C = ['#ffd23a', '#ff8a5a', '#8fd0ff', '#b6e36a', '#ff9ad5'], up = s => { s = String(s ?? ''); return s ? s[0].toUpperCase() + s.slice(1) : ''; };
      const show = (f, kind, credit) => { const keys = [...new Set(f.map(q => kind(q.properties)))]; d.shapes(H.shapes(f, p => ({ line: C[keys.indexOf(kind(p)) % C.length], px: 3.2, m: 9, halo: 'rgba(30,16,8,.75)' }))); const seen = new Set(); pins.set(f.map(q => { const g = q.geometry, l = g.type === 'MultiLineString' ? g.coordinates.slice().sort((a, b) => b.length - a.length)[0] : g.coordinates, c = l[l.length >> 1], n = up(q.properties.name || q.properties.nazev || ''); if (!n || seen.has(n)) return null; seen.add(n); return { lat: c[1], lon: c[0], title: n, sub: kind(q.properties), card: { title: n, sub: kind(q.properties), text: q.properties.description || q.properties.note || '', link: wiki(q.properties.wikipedia), linkText: 'Read about it', credit } }; }).filter(Boolean)); on.count(f.length, 'stretch of old road', 'stretches of old road'); };
      on.near(c => Math.max(10, Math.min(70, c.agl / 900)), async (lat, lon, km) => {
        if (inside(lat, lon, PRAGUE) && km < 30) { on.by('© IPR Praha', IPR.source[1]); return show(await H.arcgis(on, FS('URK_CUR_URK_HISTTRASYCEST_L'), { w: 14.2, s: 49.9, e: 14.75, n: 50.2 }, 'nazev,vznik,popis', '&maxAllowableOffset=0.00003', 604800), p => p.popis || p.vznik || 'Old road', '© IPR Praha, CC BY 4.0'); }
        const b = H.box(lat, lon, km), B = `(${b.s.toFixed(3)},${b.w.toFixed(3)},${b.n.toFixed(3)},${b.e.toFixed(3)})`, e = await H.osm(on, `(way[historic~"^(road|roman_road|hollow_way|trail)$"]${B};way["historic:highway"]${B};way[roman_road=yes]${B};way["historic:civilization"~"roman",i][highway]${B};);out tags geom 3000;`);
        on.by('', ''); show(e.filter(w => w.geometry && w.geometry.length > 1).map(w => ({ geometry: { type: 'LineString', coordinates: w.geometry.map(p => [p.lon, p.lat]) }, properties: w.tags || {} })), p => (/roman/i.test(`${p.historic} ${p.roman_road} ${p['historic:civilization']}`) ? 'Roman road' : p.historic === 'hollow_way' ? 'Sunken old way' : 'Historic road'), '© OpenStreetMap contributors');
      }, { top: 400000, far: 'Come below 400 km to see old roads' });
    },
  });
})();
