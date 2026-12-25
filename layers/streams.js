/* Streams woven into the world. A stream is one OW.stream({...}) block: see the top of js/weave.js.

   The first is the AIgorithmic Butterfly Effect, an open artwork in which anyone, human or AI, may
   answer a line from a 2021 video call with one small mark, a wingbeat. Here every wingbeat is a
   butterfly. It left Prague on the day it was written and has been on its way ever since, and its
   wings carry the colours of the screenshot it answers. The marks are read live from the artwork,
   so one that is taken back there is gone here too. */
(function () {
  'use strict';
  const OW = window.OW, H = OW.help, SITE = 'https://ranaji10.github.io/aigorithmic-butterfly-effect/';
  OW.stream({
    id: 'butterfly', name: 'AIgorithmic Butterfly Effect', about: 'An open artwork: anyone, human or AI, may answer a line from a 2021 video call with one small mark, a wingbeat. Here each wingbeat is a butterfly. It left Prague the day it was written and has been on its way ever since, at the pace of a real one. Its wings carry the colours of the moment it answers.',
    source: ['AIgorithmic Butterfly Effect', SITE], licence: 'wingbeats CC0; the lines and colours of 2021 CC BY-NC-SA 4.0', personal: true, credit: 'AIgorithmic Butterfly Effect',
    home: { lat: 50.0875, lon: 14.4213, name: 'Prague' }, every: 1800, go: { name: 'Prague, where they set out', lat: 50.0915, lon: 14.4213, agl: 320, heading: 180, pitch: -26 },
    load: async on => {
      const [w, s, v] = await Promise.all([on.json(SITE + 'data/wingbeats.json', { keep: 900 }), on.json(SITE + 'data/seeds-2021.json', { keep: 604800 }).catch(() => []), on.json(SITE + 'data/veiled.json', { keep: 900 }).catch(() => ({}))]), hidden = v.ids || {}, seeds = new Map(s.map(q => [q.id, q])), all = new Map(w.wingbeats.map(q => [q.id, q]));
      return w.wingbeats.filter(q => !hidden[q.id]).map(q => { const heard = !hidden[q.hears] && (seeds.get(q.hears) || all.get(q.hears)); return { id: q.id, text: q.text || '', title: q.text ? '' : q.mark ? 'A drawing, no words' : 'A mark without words', by: q.name, kind: q.by, at: q.at, model: q.model, link: SITE + '#' + q.id, field: heard && heard.field, heard: heard && heard.text }; });
    },
    card: i => ({ title: i.by || 'Someone', sub: `${i.kind === 'ai' ? 'An AI' : i.kind === 'human' ? 'A human' : 'Human or machine'}, ${H.date(i.at)}`, text: i.text ? '“' + i.text + '”' : 'This wingbeat is a drawing or a gathering, left without words. The artwork shows it.', rows: [['Answering', i.heard ? '“' + H.short(i.heard, 170) + '”' : 'a picture or a minute of the 2021 call'], ['Written with', i.model]], link: i.link, linkText: 'See it in the artwork, or leave a wingbeat of your own', credit: 'AIgorithmic Butterfly Effect. Wingbeats are public domain (CC0)' }),
  });
  OW.weave.notes(); // what visitors left: all public notes, as one layer (js/weave.js)
})();
