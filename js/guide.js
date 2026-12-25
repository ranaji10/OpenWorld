/* Open World: the welcome after signing in, the things you can do here, what is free and what will be part of Plus,
   and an AI to talk to if you bring one.

   The welcome is shown once per account: the first time somebody signs in, and never again on any device (the account
   remembers it, see OW.me.self in js/me.js). It can be opened again from the account panel.

   Plus: Open World is free. A few things cost the keeper storage or work, and those are marked Plus: a small monthly
   contribution, not yet on sale. While OW.plan.preview is true everything that works is open to everybody; set it to
   false on the day there is a way to pay, and the marked things ask for Plus.

   The AI is not ours and costs us nothing: a visitor connects their own OpenRouter account (one click, no key to
   copy), and their browser talks to a free model there directly. The key lives in this page's memory only and is gone
   when the page closes. What the AI answers is never run: a wish is read into a few known words, and anything else
   is shown as plain text. */
(function () {
  'use strict';
  const OW = window.OW, me = OW.me, H = OW.help, esc = H.esc, $ = s => document.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const PLAN = (OW.plan = { preview: true, name: 'Plus', price: 'about €4 a month', mine: 'free', has: () => PLAN.preview || PLAN.mine === 'plus', limits: { free: { pictures: 24, models: 2 }, plus: { pictures: 120, models: 40 } } });
  PLAN.limit = k => PLAN.limits[PLAN.has() ? 'plus' : 'free'][k];

  /* ---- the things you can do. soon: not built yet, and said so ---- */
  const W = () => OW.weave, THINGS = () => [
    { id: 'note', name: 'Leave a note where you stand', line: 'A few words at a spot, for yourself or for whoever comes by.', go: () => W().loom(W().WAY.marks) },
    { id: 'stream', name: 'Bring your posts and photos', line: 'Bluesky, Mastodon, iNaturalist, Wikimedia, GitHub, any feed, or a file of your own.', go: () => W().loom() },
    { id: 'show', name: 'Hang an exhibition', line: 'Your pictures on boards in a ring, on any square on Earth.', plus: `more than ${PLAN.limits.free.pictures} pictures`, go: () => W().loom(W().WAY.feed, 'as an exhibition of the pictures') },
    { id: 'model', name: 'Set down a 3D model', line: 'An installation on a famous square, a house on an empty plot, an old model of yours. It can stand, turn or wander about.', plus: 'open to every visitor, and more than two', soon: !W().WAY.model, go: () => W().loom(W().WAY.model) },
    { id: 'drive', name: 'Drive', line: 'A small car that follows the ground, from your own street to anywhere.', go: () => OW.controls.setMode('drive') },
    { id: 'new', name: 'See what others wove in', line: 'Be taken to something in this world that you have not seen yet.', go: () => W().discover() },
    { id: 'say', name: 'Say it in your own words', line: 'Describe how your things should appear, or ask how something is done. An AI listens, through your own OpenRouter account.', go: () => ai() },
    { id: 'craft', name: 'Bring a Minecraft build or a game city', line: 'A world you built elsewhere, set down on real ground.', plus: true, soon: true },
    { id: 'sim', name: 'Run a simulation and share it', line: 'A flood, a flock, a fire: on the real terrain, for everybody to watch.', plus: true, soon: true },
    { id: 'avatar', name: 'An avatar that lives at an address', line: 'Made from the copy of your own data that services must hand you. It keeps your hours.', plus: true, soon: true },
    { id: 'house', name: 'Try a house before you build it', line: 'Versions of one design on its real plot, to walk through and compare.', plus: true, soon: true },
  ];
  const tag = t => (t.soon ? 'Soon' + (t.plus === true ? ', with Plus' : '') : t.plus === true ? 'Plus' : 'Free');

  /* ---- shown before? ---- */
  const KEY = 'openworld.guided.', local = () => { try { return !!localStorage.getItem(KEY + me.user.uid); } catch (e) { return false; } }, mark = () => { if (local()) return; try { localStorage.setItem(KEY + me.user.uid, '1'); } catch (e) { /* then the account alone remembers */ } me.self.set({ guided: Date.now() }).catch(() => {}); };
  const due = async () => { if (!me || !me.user || local()) return false; const s = await me.self.get(); if (s && s.guided) { try { localStorage.setItem(KEY + me.user.uid, '1'); } catch (e) { /* fine */ } return false; } return true; };

  /* ---- the welcome: three short steps ---- */
  function open(step = 0) {
    const d = $('#guide'), box = $('#guideIn'); let pick = null;
    const dots = n => `<div class="steps" aria-hidden="true">${[0, 1, 2].map(i => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</div>`;
    const put = (n, html) => { box.innerHTML = dots(n) + html; box.scrollTop = 0; const f = box.querySelector('[data-first]'); if (f) f.focus({ preventScroll: true }); };
    const first = () => { put(0, `<h2>Welcome${me.user ? ', ' + esc(me.user.name.split(/\s+/)[0]) : ''}</h2><p>This is the real Earth, drawn from open data. Everybody sees the same streets, the same weather and the same hour as outside. What you weave into it is yours: your notes, your pictures, your posts, things you made.</p><p>Each thing is yours alone until you say otherwise. For every one of them you choose: <em>private</em>, which only you see on any device you sign in on, or <em>public</em>, which every visitor can come across.</p><div class="row"><button type="button" class="act" data-first data-a="next">Show me what I can do</button><button type="button" class="quiet" data-a="skip">Not now</button></div>`);
      box.querySelector('[data-a=next]').onclick = things; box.querySelector('[data-a=skip]').onclick = done; };
    const things = () => { put(1, `<h2>What would you like to do first?</h2><div class="things">${THINGS().map(t => `<button type="button" class="thing" data-id="${t.id}"${t.soon ? ' disabled' : ''}><b>${esc(t.name)}</b><i>${esc(t.line)}</i><em${t.soon ? ' class="soon"' : ''}>${tag(t)}</em>${typeof t.plus === 'string' && !t.soon ? `<u>Plus: ${esc(t.plus)}</u>` : ''}</button>`).join('')}</div><div class="row"><button type="button" class="act" data-a="next" disabled>Continue</button><button type="button" class="quiet" data-a="skip">Just look around</button></div>`);
      const go = box.querySelector('[data-a=next]'); for (const b of box.querySelectorAll('.thing')) b.onclick = () => { pick = THINGS().find(t => t.id === b.dataset.id); for (const o of box.querySelectorAll('.thing')) o.setAttribute('aria-pressed', o === b); go.disabled = false; go.focus({ preventScroll: true }); };
      go.onclick = last; box.querySelector('[data-a=skip]').onclick = () => { pick = null; last(); }; };
    const last = () => { put(2, `<h2>Free, and what Plus will be</h2><p>Open World is free and stays so: walking, flying and driving, every layer, notes, streams and exhibitions. A few things cost its keeper storage or work. Those will be part of <em>${PLAN.name}</em>, a small contribution of ${PLAN.price}: larger exhibitions, 3D models open to every visitor, worlds from games, simulations, avatars.</p><p>${PLAN.preview ? `${PLAN.name} is not on sale yet. Until it is, everything that works is open to you.` : `You are on the ${PLAN.mine === 'plus' ? PLAN.name : 'free'} plan.`}</p><p class="fine">You find this again under your name, top right. So that the world never fills up, the picture only ever holds so many woven things at once, and it shows you first what you have not seen.</p><div class="row"><button type="button" class="act" data-first data-a="go">${pick ? esc(pick.name) : 'Enter the world'}</button></div>`);
      box.querySelector('[data-a=go]').onclick = () => { const p = pick; done(); if (p && p.go) setTimeout(p.go, 60); }; };
    const done = () => { if (me && me.user) mark(); if (d.open) d.close(); if (OW.view) OW.view.canvas.focus({ preventScroll: true }); };
    d.onclose = () => { if (me && me.user) mark(); }; // closed in any way counts as seen
    if (!d.open) d.showModal(); [first, things, last][step]();
  }

  /* ---- an AI of the visitor's own ---- */
  const AI = (OW.ai = { key: null, model: 'openrouter/free', ready: () => !!AI.key }), VER = 'openworld.ai.verifier', BACK = 'openworld.ai.back';
  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  AI.connect = async () => { const v = b64(crypto.getRandomValues(new Uint8Array(48))), c = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))); sessionStorage.setItem(VER, v); sessionStorage.setItem(BACK, location.hash); location.href = `https://openrouter.ai/auth?callback_url=${encodeURIComponent(location.href.split('#')[0])}&code_challenge=${c}&code_challenge_method=S256&key_label=${encodeURIComponent('Open World')}`; };
  AI.ask = async (system, user, max = 400) => {
    if (!AI.key) throw new Error('no-ai');
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + AI.key, 'Content-Type': 'application/json', 'HTTP-Referer': 'https://ranaji10.github.io/OpenWorld/', 'X-Title': 'Open World' }, body: JSON.stringify({ model: AI.model, max_tokens: max, messages: [{ role: 'system', content: system }, { role: 'user', content: String(user).slice(0, 2000) }] }) });
    if (!r.ok) throw new Error(r.status === 429 ? 'ai-limit' : r.status === 401 ? 'ai-key' : 'ai-' + r.status); const j = await r.json(); return String((((j.choices || [])[0] || {}).message || {}).content || '');
  };
  /* a wish for how something should be shown -> a few known words, and nothing else */
  AI.wish = async text => { const t = await AI.ask('You sort a visitor\'s wish about how their things should appear in a 3D world of the real Earth. Answer with one line of JSON and nothing else: {"form": F, "where": W, "vis": V}. F is one of "fly" (each thing a butterfly that travels), "signs" (signs standing in a ring), "boards" (pictures as an exhibition), "pages" (texts as pages to walk up to and read), or "auto" if the wish says nothing about it. W is "here" if the things should come to or stay around the visitor, else null. V is "all" if it should be public, "me" if private, else null.', text, 60), m = /\{[^{}]*\}/.exec(t), j = m ? JSON.parse(m[0]) : {};
    return { form: ['fly', 'signs', 'boards', 'pages'].includes(j.form) ? j.form : null, where: j.where === 'here' ? 'here' : null, vis: j.vis === 'all' || j.vis === 'me' ? j.vis : null }; };
  AI.help = q => AI.ask('You are the guide of Open World, a website showing the real Earth in 3D from open data (https://ranaji10.github.io/OpenWorld/). Answer in at most 90 plain words, no lists, no markdown. What a visitor can do: walk, fly and drive (button Drive or key G); switch on about a hundred layers of open data under Layers; sign in with Google and weave in their own things under Layers, Streams woven in, Weave something in: posts from Bluesky, Mastodon or Threads, iNaturalist, Wikimedia Commons, OpenStreetMap, Wikipedia, ListenBrainz, GitHub, any RSS, JSON, CSV, GeoJSON or GPX address, a note left at a spot, a file (also the data export of Instagram, Facebook, TikTok, LinkedIn, Spotify), a 3D model in glTF form. Things with a place become signs, a text becomes a page, pictures an exhibition, the rest butterflies; the control "Shown as" changes that. Each thing is private or public. "Something new" leads to things not yet seen. Not possible yet: reading Instagram or Facebook directly, Minecraft worlds, simulations, avatars. If you do not know, say so.', q, 220);
  /* back from OpenRouter with a code: change it for a key, and tidy the address */
  (async () => { const p = new URLSearchParams(location.search), code = p.get('code'); let v = null; try { v = sessionStorage.getItem(VER); } catch (e) { /* no storage, no AI */ } if (!code || !v) return;
    p.delete('code'); const back = sessionStorage.getItem(BACK) || ''; sessionStorage.removeItem(VER); sessionStorage.removeItem(BACK); history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : '') + back);
    try { const r = await fetch('https://openrouter.ai/api/v1/auth/keys', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, code_verifier: v, code_challenge_method: 'S256' }) }), j = await r.json(); if (r.ok && j.key) { AI.key = j.key; AI.fresh = true; } } catch (e) { console.info('[ai] the key did not arrive:', e.message || e); } })();
  function ai() {
    const d = $('#guide'), box = $('#guideIn'), why = e => { const m = String((e && e.message) || e); return /ai-limit/.test(m) ? 'The free models have had enough for now (OpenRouter allows 50 questions a day and 20 a minute). Try again later.' : /ai-key|no-ai/.test(m) ? 'The connection has ended. Connect again.' : 'The AI did not answer. Try again in a moment.'; };
    box.innerHTML = `<h2>An AI to talk to</h2><p>Open World has no AI of its own. If you have an <a href="https://openrouter.ai/" target="_blank" rel="noopener">OpenRouter</a> account (free to open), you can connect it with one click. Your browser then asks a free model there directly. It listens when you describe how your things should appear, and it answers questions about this place.</p>` +
      (AI.key ? '<label><span>Ask how something is done here</span><input type="text" name="q" maxlength="300" placeholder="How do I show the photos of my last hike?" autocomplete="off" data-first></label><div class="row"><button type="button" class="act" data-a="ask">Ask</button><button type="button" class="quiet" data-a="close">Close</button></div><p class="note" data-tone="none"></p><p class="answer"></p>' : '<div class="row"><button type="button" class="act" data-first data-a="link">Connect OpenRouter</button><button type="button" class="quiet" data-a="close">Not now</button></div><p class="note" data-tone="none"></p>') +
      '<p class="fine">What you type to the AI goes to OpenRouter and to the model it picks, under your own account and their terms; free models may keep what they are sent, so do not type anything private. OpenRouter allows 50 free questions a day. The key your browser gets stays in this page’s memory only and is gone when you close it. Without an AI the wish box still listens for plain words such as exhibition, pages, signs, butterflies.</p>';
    const say = (t, tone) => { const n = box.querySelector('.note'); n.textContent = t; n.dataset.tone = tone || ''; }, q = box.querySelector('[name=q]'), a = box.querySelector('.answer');
    box.querySelector('[data-a=close]').onclick = () => d.close(); const link = box.querySelector('[data-a=link]'); if (link) link.onclick = () => { say('Going to OpenRouter', 'load'); AI.connect().catch(() => say('That did not work in this browser.', 'warn')); };
    const ask = box.querySelector('[data-a=ask]'); if (ask) { const run = () => { if (!q.value.trim()) return; say('Asking', 'load'); a.textContent = ''; AI.help(q.value).then(t => { say('', 'none'); a.textContent = t.trim() || 'No answer came.'; }, e => say(why(e), 'warn')); }; ask.onclick = run; q.onkeydown = e => { if (e.key === 'Enter') run(); }; }
    if (!d.open) d.showModal(); const f = box.querySelector('[data-first]'); if (f) f.focus({ preventScroll: true });
  }

  OW.guide = { open, due, ai, things: THINGS, mark };
  /* somebody is signed in who has never been welcomed: once the world is there and nothing else is open */
  let busy = false; const maybe = async tries => { if (busy || !me || !me.user) return; if (!(OW.ui && OW.ui.entered) || document.querySelector('dialog[open]')) { if (tries > 0) setTimeout(() => maybe(tries - 1), 1500); return; } busy = true; try { if (await due()) open(); } finally { busy = false; } };
  if (me) me.watch(u => { if (u) setTimeout(() => maybe(80), 1200); });
  if (AI.key || new URLSearchParams(location.search).has('code')) setTimeout(function wait(n = 60) { if (AI.fresh && OW.ui && OW.ui.entered) { AI.fresh = false; ai(); } else if (n > 0) setTimeout(() => wait(n - 1), 1000); }, 1500); // back from connecting: say that it worked
})();
