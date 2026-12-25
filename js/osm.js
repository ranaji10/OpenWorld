/* Open World: the questions the world asks OpenStreetMap by itself, without a layer being switched on:
   which roofs have a mapped shape, and which houses have a mapped interior.

   The servers that answer are run by volunteers, so the world asks sparingly: one question at a time, none while you
   rush past or look down from high up, a pause between two, a longer pause after a refusal, and every answer is kept
   in this browser for eight days. If no server answers, nothing breaks: roofs stay guessed and houses stay shut. */
(function () {
  'use strict';
  const OW = window.OW, { merc } = OW.geo;
  const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.openstreetmap.fr/api/interpreter'];
  const KEEP = 8 * 86400; let rest = 0, last = -1e9, fails = 0, turn = 0, open = 0;
  const R = (OW.osm = { asked: 0, answered: 0 });
  /* csv: a list of columns gives lines of plain text, much lighter than full tags; without it the answer is a list of elements */
  async function ask(q, csv) {
    const key = (csv ? 'csv:' : 'json:') + q, old = await OW.net.recall(key, KEEP); if (old !== null) return old;
    let err; open++; R.asked++;
    try {
      for (let i = 0; i < SERVERS.length; i++) {
        const u = SERVERS[(i + turn) % SERVERS.length] + '?data=' + encodeURIComponent(`[out:${csv ? `csv(${csv};false;"|")` : 'json'}][timeout:25];` + q);
        try {
          let v = await (csv ? OW.net.text : OW.net.json)(u, { tries: 1, timeout: 32000, parallel: 1 });
          if (csv) { if (/^\s*</.test(v)) throw new Error('too-busy'); } else { if (!v || !Array.isArray(v.elements) || /error/i.test(v.remark || '')) throw new Error('too-busy'); v = v.elements; }
          OW.net.remember(key, v); fails = 0; R.answered++; return v;
        } catch (e) { err = e; turn++; }
      }
      fails++; rest = performance.now() + Math.min(600000, 45000 * 2 ** (fails - 1)); throw err;
    } finally { open--; last = performance.now(); }
  }
  /* may the world ask something now? */
  R.free = now => open === 0 && now > rest && now - last > 1500;

  /* ---- roofs: one question per block of houses (a map tile of level 14) ---- */
  const COLS = '::lat,::lon,building,"building:part","roof:shape","roof:height","roof:levels","roof:orientation","roof:direction","roof:colour","roof:material","building:material","building:levels",height,min_height';
  const box = (x, y) => { const s = 2 ** 14; return [merc.lat((y + 1) / s), merc.lon(x / s), merc.lat(y / s), merc.lon((x + 1) / s)].map(v => v.toFixed(5)).join(','); };
  const roofQ = (x, y) => { const b = box(x, y); return `(wr[building]["roof:shape"](${b});wr["building:part"]["roof:shape"](${b});wr[building]["building:material"](${b});wr["building:part"]["building:material"](${b});wr[building~"^(church|cathedral|chapel|mosque|synagogue|temple|shrine|greenhouse|hangar|garage|garages|carport|shed|hut|roof|stadium|train_station|industrial|warehouse)$"](${b}););out center 20000;`; };
  R.roofs = (x, y) => ask(roofQ(x, y), COLS);
  /* what this browser already knows about a block, without asking anybody: the lines, or null */
  R.known = (x, y) => OW.net.recall('csv:' + roofQ(x, y), KEEP);

  /* ---- interiors: rooms, corridors, walls and doors with a floor number, in a box of ground; and what the houses there are called.
     The name of a house is as often on the library, station or museum in it as on its outline, so those are asked for too ---- */
  const NAMED = 'wr[building][name](B);nwr[amenity~"^(library|university|college|school|hospital|townhall|theatre|cinema|arts_centre|community_centre|marketplace|courthouse)$"][name](B);nwr[shop~"^(mall|department_store)$"][name](B);nwr[railway=station][name](B);nwr[aeroway=terminal][name](B);nwr[tourism~"^(museum|gallery)$"][name](B);';
  const indoorQ = b => `(way[indoor~"^(room|area|corridor|wall|column)$"](${b});relation[indoor~"^(room|area|corridor)$"](${b});node[door](${b});node[entrance](${b}););out body geom 6000;(${NAMED.replace(/B/g, b)});out tags bb 400;`;
  R.indoor = b => ask(indoorQ(b));
  R.indoorKnown = b => OW.net.recall('json:' + indoorQ(b), KEEP);
})();
