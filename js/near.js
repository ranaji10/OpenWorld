/* Open World: roughly where is this visitor? So that the world opens over their own town, and not always over Prague.

   Nobody is asked anything. In this order:
   1. the browser's own position, but only if this visitor has already allowed the page to know it (by pressing
      "Where I am now" on an earlier visit and letting the browser remember the answer);
   2. the town that their network address belongs to, asked of a free service (GeoJS, and BigDataCloud if that one is
      silent). Both answer with a town, never with a street;
   3. the city that the time zone of their clock is named after (data/zones.js), which needs no network at all and
      still works behind a blocker.
   The town is noted in this browser for half a day, so the services are asked once and not on every visit.

   OW.near is a promise of { lat, lon, name, by } or null. An address that names its spot (#lat,lon,...) is taken at
   its word: then nothing is asked at all. js/main.js decides what to do with the answer. */
(function () {
  'use strict';
  const OW = (window.OW = window.OW || {}), KEY = 'openworld.near', HALF_DAY = 43200000;
  const good = p => (p && isFinite(p.lat) && isFinite(p.lon) && p.lat !== null && Math.abs(p.lat) < 84 && Math.abs(p.lat) + Math.abs(p.lon) > 0.5 ? { lat: +p.lat, lon: +p.lon, name: String(p.name || '').slice(0, 60), by: p.by } : null);
  const within = (ms, p) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]).catch(() => null);
  const ask = async (u, pick) => { const r = await fetch(u, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }); return r.ok ? good(pick(await r.json())) : null; };
  const browser = async () => { if (!navigator.permissions || !navigator.geolocation) return null; const s = await navigator.permissions.query({ name: 'geolocation' }); if (s.state !== 'granted') return null; return new Promise(r => navigator.geolocation.getCurrentPosition(g => r(good({ lat: g.coords.latitude, lon: g.coords.longitude, by: 'browser' })), () => r(null), { maximumAge: 3600000, timeout: 2500 })); };
  const network = async () => (await within(1500, ask('https://get.geojs.io/v1/ip/geo.json', j => ({ lat: parseFloat(j.latitude), lon: parseFloat(j.longitude), name: j.city, by: 'network' })))) || within(1500, ask('https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=en', j => ({ lat: j.latitude, lon: j.longitude, name: j.city || j.locality, by: 'network' })));
  const clock = () => new Promise(done => { let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* an old browser: no zone, no guess */ } if (!zone.includes('/')) return done(null);
    const s = document.createElement('script'); s.src = 'data/zones.js'; s.onerror = () => done(null); s.onload = () => { const hit = (OW.ZONES || '').split(';').map(z => z.split(',')).find(z => z[0] === zone); done(hit ? good({ lat: +hit[1], lon: +hit[2], name: zone.split('/').pop().replace(/_/g, ' '), by: 'clock' }) : null); }; document.head.append(s); });
  OW.near = /^#-?\d/.test(location.hash) ? Promise.resolve(null) : (async () => {
    let kept = null; try { kept = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* nothing noted, or notes are not allowed */ }
    const exact = await within(2600, browser()); if (exact) return exact;
    if (kept && Date.now() - kept.t < HALF_DAY && good(kept)) return good(kept);
    const town = (await within(4500, network())) || (await within(2500, clock()));
    if (town) try { localStorage.setItem(KEY, JSON.stringify({ ...town, t: Date.now() })); } catch (e) { /* then it is asked again next time */ }
    return town;
  })().catch(() => null);
})();
