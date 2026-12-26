/* Open World: people talking about what was woven in.

   Whatever somebody has left in this world for all to see (a note, an exhibition, a stream, a model) can be answered.
   Whoever is signed in can
     say something beside it     words that stand with the thing, under their name, for every visitor to read
     write to who left it        a letter. Only the two of them can read it. The other finds it under their name, top
                                 right, the next time they are here, and can answer; and so on
     tell the keeper             if something is wrong with it. Only the keeper of Open World reads that
   Nobody is sent anything by post: there is no server here that could. A number beside your name says letters wait.

   All of it is kept in the same database as the streams (js/me.js), in two more collections, `words` and `reports`.
   The rules there (firestore.rules) see to it that a letter can be read by its two people alone, that words can only
   be written to the owner of a public thing, or in answer to somebody who wrote first, and that nobody writes more
   than four a minute. The keeper is one account, named in those rules and nowhere in this page. It can take a public
   thing off the shelf, remove words said in public and read what was reported to it. It cannot read anybody's letters
   or private streams.

   OW.talk.attach(box, ref)   fill the foot of a card: what was said beside the thing, and the ways to write
   OW.talk.write(ref, o)      the sheet for writing. ref: { weave, about, owner, by, title, lat, lon, mine }
   OW.talk.letters()          your letters      OW.talk.desk()   the keeper's desk     (both open in the profile, js/profile.js;
   OW.talk.lettersIn(box), OW.talk.deskIn(box) fill a part of it)
   OW.talk.unread             how many letters wait      OW.talk.keeper   is the keeper signed in                    */
(function () {
  'use strict';
  const OW = window.OW, me = OW.me, H = OW.help, esc = H.esc, G = OW.geo, cam = OW.cam, $ = s => document.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const btn = (text, fn, cls = 'act') => { const b = el('button', cls); b.type = 'button'; b.textContent = text; b.onclick = fn; return b; };
  const T = (OW.talk = { unread: 0, keeper: false }), can = () => !!(me && OW.firebase);
  const uid = () => (me && me.user ? me.user.uid : null), myName = () => (OW.weave && OW.weave.byName ? OW.weave.byName() : (me.user && me.user.name) || 'A visitor');
  const whenAgo = t => (Date.now() - t < 129600000 ? H.ago(t) : H.date(t));
  const why = e => { const m = String((e && e.message) || e); return /HTTP 409/.test(m) ? 'You have only just written. Wait a few seconds and send it again' : /signed-out/.test(m) ? 'You were signed out meanwhile. Sign in again and send it once more' : /HTTP 403/.test(m) ? 'That could not be sent. What it is about may have been taken out or made private meanwhile' : /HTTP 400/.test(m) ? 'That could not be sent as it is' : 'That did not go through. Try again in a moment'; };
  const sheet = () => $('#talk'), fill = node => { const b = $('#talkIn'); b.replaceChildren(node); b.scrollTop = 0; const d = sheet(); if (!d.open) d.showModal(); const f = node.querySelector('[data-first]'); if (f) f.focus({ preventScroll: true }); };
  const signedIn = fn => (uid() ? fn() : OW.weave.enter(fn)); // whoever wants to write signs in first, and is brought back here

  /* ---- reading and writing ---- */
  let mail = null, mailAt = 0;
  const KEY = () => 'openworld.read.' + uid(), readAt = () => { try { return +localStorage.getItem(KEY()) || 0; } catch (e) { return 0; } };
  T.beside = about => me.db.find('words', [['about', about], ['open', true]], false, 80);
  T.mail = async fresh => { if (!uid()) return []; if (mail && !fresh && Date.now() - mailAt < 45000) return mail; const [a, b] = await Promise.all([me.db.find('words', [['to', uid()]], true, 150), me.db.find('words', [['from', uid()]], true, 150)]), seen = new Set(); mail = [...a, ...b].filter(w => !seen.has(w.id) && seen.add(w.id)).sort((x, y) => x.at - y.at); mailAt = Date.now(); count(); return mail; };
  const count = () => { const u = uid(), since = readAt(); T.unread = u && mail ? mail.filter(w => w.to === u && w.from !== u && w.at > since).length : 0; if (OW.ui && OW.ui.who) OW.ui.who(); };
  const send = async (ref, text, mode, re) => {
    const at = Date.now(), u = uid(), base = { weave: ref.weave, about: ref.about, title: H.short(ref.title || '', 78), from: u, by: myName().slice(0, 40), at }; if (isFinite(ref.lat) && isFinite(ref.lon)) { base.lat = +(+ref.lat).toFixed(5); base.lon = +(+ref.lon).toFixed(5); }
    if (mode === 'keeper') return me.db.add('reports', u + '_' + Math.floor(at / 60000), { ...base, why: text.slice(0, 500) });
    const d = { ...base, owner: ref.owner, to: re ? re.from : ref.owner, text: text.slice(0, 1000), open: mode === 'open' }; if (re) d.re = re.id;
    await me.db.add('words', u + '_' + Math.floor(at / 15000), d); const w = { id: u + '_' + Math.floor(at / 15000), ...d }; if (mail) mail.push(w); return w;
  };
  T.remove = async w => { await me.db.del('words', w.id); if (mail) mail = mail.filter(x => x.id !== w.id); count(); };
  T.forgetMe = async () => { try { for (const w of await T.mail(true)) await me.db.del('words', w.id).catch(() => {}); } catch (e) { /* what cannot be reached stays; the account goes all the same */ } mail = null; }; // whoever leaves for good takes their words and their letters along

  /* ---- one thing somebody said ---- */
  function word(w, ref, again, both) {
    const u = uid(), a = el('article', 'word' + (w.open ? '' : ' letter')), mine = w.from === u, owner = ref ? ref.owner : w.owner;
    a.innerHTML = `<p class="who"><b>${esc(mine ? 'You' : w.by || 'A visitor')}</b>${w.from === owner && !mine ? ' <i>who left it</i>' : ''} <span>${esc(whenAgo(w.at))}${w.open ? (both ? ', beside it, for all to read' : '') : ', in a letter'}</span></p><p>${esc(w.text)}</p>`;
    const acts = el('p', 'does');
    if (u && owner === u && !mine && w.open && ref) acts.append(btn('Answer', () => T.write(ref, { mode: 'open', re: w, done: again }), 'quiet'));
    if (u && (mine || owner === u || (w.to === u && !w.open) || (T.keeper && w.open))) { const b = btn('Remove', async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Remove it for good'; return; } b.disabled = true; try { await T.remove(w); a.remove(); if (again) again(); } catch (e) { b.disabled = false; b.textContent = 'That did not work. Try again'; } }, 'quiet'); acts.append(b); }
    if (acts.childNodes.length) a.append(acts); return a;
  }

  /* ---- at the foot of a card: what was said beside the thing, and the ways to write ---- */
  T.attach = (box, ref) => {
    if (!can() || !ref || !ref.weave || !ref.owner) return; const u = uid(), mine = u === ref.owner, s = el('section', 'talk'), list = el('div', 'said'), acts = el('div', 'pair'); s.append(list, acts); box.append(s);
    const load = () => T.beside(ref.about).then(l => { list.replaceChildren(); if (!l.length) return; list.append(el('h3', '', l.length === 1 ? 'Said here' : `Said here, ${l.length} times`)); for (const w of l.sort((x, y) => x.at - y.at)) list.append(word(w, ref, load)); }, () => {});
    if (mine) acts.append(btn('Letters about what you left', () => T.letters()));
    else acts.append(btn('Say something here', () => T.write(ref, { mode: 'open', done: load })), btn('Write to ' + H.short(ref.by || 'who left it', 22), () => T.write(ref, { mode: 'letter' })));
    if (T.keeper && !mine) { const note = ref.about.includes('/'), b = btn(note ? 'Keeper: remove this note' : 'Keeper: take it off the public shelf', async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = note ? 'Yes, remove this note for everybody' : 'Yes, take it off for everybody'; return; } b.disabled = true; try { await (note ? T.unnote(ref.weave, ref.about.split('/').slice(1).join('/')) : T.unshelve(ref.weave)); if (OW.ui) OW.ui.card(null); } catch (e) { b.disabled = false; b.textContent = 'That did not work. Try again'; } }, 'quiet'); s.append(el('p', 'fine')); s.lastChild.append(b); }
    load();
  };

  /* ---- the sheet for writing ---- */
  T.write = (ref, o = {}) => signedIn(() => {
    if (!can() || !ref) return; const u = uid(), re = o.re || null, toName = re ? re.by || 'them' : ref.by || 'who left it', own = u === ref.owner;
    if (own && !re) return T.letters(); // nobody writes to themselves: the owner answers what others wrote
    const f = el('form', 'one'), about = ref.title ? `“${esc(H.short(ref.title, 60))}”` : 'what stands here';
    f.innerHTML = `<h2>${re ? 'Answer' : 'Write'}</h2><p class="lead">${re ? `${esc(toName)} wrote about ${about}: <q>${esc(H.short(re.text, 160))}</q>` : `About ${about}, left here by ${esc(toName)}.`}</p>
<label><span>Your words</span><textarea rows="5" maxlength="1000" required data-first></textarea></label>
<fieldset><legend>Who reads it?</legend>
<label><input type="radio" name="to" value="letter"><span><b>Only ${esc(H.short(toName, 30))}</b>A letter between the two of you. It waits under their name, at the top, until they are next here. They can answer you there.</span></label>
<label><input type="radio" name="to" value="open"><span><b>Everyone</b>Your words stand beside it, under your name, for every visitor to read.</span></label>
${re ? '' : '<label><input type="radio" name="to" value="keeper"><span><b>The keeper of Open World</b>If something is wrong with it. Nobody else reads this, and the keeper can take it out.</span></label>'}
</fieldset>
<label><span>Your name beside it</span><input type="text" name="by" maxlength="40" value="${esc(myName())}" autocomplete="off"></label>
<p class="note" data-tone="none"></p><div class="pair"><button type="submit" class="act">Send</button><button type="button" class="quiet" data-a="no">Not now</button></div>
<p class="fine">Nothing is sent by post. Letters wait here until the other is next signed in. You can remove what you wrote at any time.</p>`;
    const say = (t, tone) => { const n = f.querySelector('.note'); n.textContent = t; n.dataset.tone = tone || ''; }, pick = f.querySelector(`input[name=to][value=${o.mode === 'open' ? 'open' : o.mode === 'keeper' && !re ? 'keeper' : 'letter'}]`); pick.checked = true;
    f.querySelector('[data-a=no]').onclick = () => sheet().close();
    f.onsubmit = async e => { e.preventDefault(); const text = f.querySelector('textarea').value.trim(), mode = f.querySelector('input[name=to]:checked').value, by = f.querySelector('[name=by]').value.trim(); if (!text) return say('Write a few words first', 'warn'); if (by) try { localStorage.setItem('openworld.by', by); } catch (x) { /* then the name Google gave */ }
      say('Sending', 'load'); f.inert = true; try { await send(ref, text, mode, re); f.inert = false; sheet().close(); if (o.done) o.done(); if (OW.ui && OW.ui.note) toast(mode === 'keeper' ? 'The keeper will read it' : mode === 'open' ? 'Your words stand beside it now' : `Your letter waits for ${H.short(toName, 30)}`); } catch (x) { f.inert = false; say(why(x), 'warn'); } };
    fill(f);
  });
  /* a word of thanks that goes away by itself, where the card stands */
  let toastT = 0; const toast = t => { const p = $('#tip'); if (!p) return; p.innerHTML = `<b>${esc(t)}</b>`; p.hidden = false; p.style.transform = `translate(${Math.max(16, Math.round((innerWidth - p.offsetWidth) / 2))}px, 76px)`; /* top middle, clear of the card */ clearTimeout(toastT); toastT = setTimeout(() => { p.hidden = true; }, 4200); };

  /* ---- your letters: every thing people wrote to you about, and every thing you wrote about, one thread each ----
     They are read in the profile (js/profile.js), where there is room: the threads on one side, the one you are reading
     beside them. On a narrow screen the list gives way to the thread, and a line at its head leads back. */
  T.letters = () => OW.profile.open('letters');
  T.lettersIn = async host => {
    const u = uid(), head = el('div', 'one'), wrap = el('div', 'mail'), side = el('div', 'threads'), view = el('div', 'thread one'); head.innerHTML = '<h2>Letters</h2><p class="note" data-tone="load">Fetching</p>'; host.replaceChildren(head); if (!u) return;
    let l; try { l = await T.mail(true); } catch (e) { const n = head.querySelector('.note'); n.textContent = 'The letters did not arrive. Try again in a moment'; n.dataset.tone = 'warn'; return; }
    const since = readAt(), threads = new Map(); for (const w of l) { const other = w.from === u ? w.to : w.from, k = w.about + '|' + other; let t = threads.get(k); if (!t) threads.set(k, (t = { k, other, name: '', words: [], about: w.about, weave: w.weave, owner: w.owner, title: w.title, lat: w.lat, lon: w.lon, fresh: 0 })); t.words.push(w); if (w.from !== u) { t.name = w.by || t.name; if (w.at > since) t.fresh++; } }
    try { localStorage.setItem(KEY(), String(Date.now())); } catch (e) { /* then they stay new */ } count(); if (OW.profile.counts) OW.profile.counts();
    head.innerHTML = '<h2>Letters</h2>' + (threads.size ? '<p class="lead">What people wrote to you about the things you left, what you wrote to others, and the words said beside those things for all to read. A letter is read by the two of you alone.</p>' : '<p>Nothing yet. When somebody writes to you about a thing you left, or answers a letter of yours, you find it here.</p><p class="fine">To write to somebody, click a thing they left in the world and choose <em>Write to</em>.</p>'); if (!threads.size) return; wrap.append(side, view); host.append(wrap);
    let cur = null; const all = () => [...threads.values()].filter(t => t.words.length).sort((a, b) => b.words[b.words.length - 1].at - a.words[a.words.length - 1].at), whose = t => t.name || (t.owner === u ? 'A visitor' : ((OW.weave.doc(t.weave) || {}).by || 'Who left it')); /* who has not written yet is known by the name beside the thing */
    const list = () => { side.replaceChildren(...all().map(t => { const last = t.words[t.words.length - 1], b = el('button', 'way' + (t.fresh ? ' fresh' : '') + (t === cur ? ' cur' : ''), `<b>${esc(whose(t))}${t.fresh ? ` <u>${t.fresh} new</u>` : ''}</b><i>About “${esc(H.short(t.title || 'a thing in the world', 50))}”. ${esc(last.from === u ? 'You: ' : '')}${esc(H.short(last.text, 90))}</i><i>${esc(whenAgo(last.at))}</i>`); b.type = 'button'; b.onclick = () => one(t); return b; })); };
    const none = () => { cur = null; wrap.classList.remove('reading'); view.replaceChildren(el('p', 'lead', 'Choose a thread to read it.')); list(); };
    const one = t => { cur = t; t.fresh = 0; wrap.classList.add('reading'); list(); const ref = { weave: t.weave, about: t.about, owner: t.owner, title: t.title, lat: t.lat, lon: t.lon, by: t.name }, back = btn('All letters', none, 'quiet back');
      view.replaceChildren(back, el('h3', '', esc(whose(t))), el('p', 'lead', `About “${esc(H.short(t.title || 'a thing in the world', 90))}”`));
      if (isFinite(t.lat) && isFinite(t.lon)) view.append(btn('Take me there', () => { OW.profile.close(); OW.go({ lat: t.lat, lon: t.lon, agl: 60, pitch: -24 }); }, 'quiet'));
      const said = el('div', 'said'); view.append(said); const draw = () => { said.replaceChildren(); for (const w of t.words.sort((a, b) => a.at - b.at)) said.append(word(w, null, () => { t.words = t.words.filter(x => mail.includes(x)); if (!t.words.length) { threads.delete(t.k); return none(); } draw(); list(); }, true)); }; draw();
      const f = el('form', ''), lastIn = [...t.words].reverse().find(w => w.from === t.other && w.to === u); f.innerHTML = `<label><span>Answer ${esc(H.short(whose(t), 30))} in a letter</span><textarea rows="4" maxlength="1000" required></textarea></label><p class="note" data-tone="none"></p><div class="pair"><button type="submit" class="act">Send</button></div><p class="fine">Nothing is sent by post. Your letter waits here until the other is next signed in.</p>`;
      const say = (m, tone) => { const n = f.querySelector('.note'); n.textContent = m; n.dataset.tone = tone || ''; };
      if (t.owner === u && !lastIn) { f.hidden = true; view.append(el('p', 'fine', 'These are words you said yourself. When somebody answers, you can write back here.')); } /* the owner of a thing answers those who wrote; a visitor writes to the owner */
      f.onsubmit = async e => { e.preventDefault(); const text = f.querySelector('textarea').value.trim(); if (!text) return; say('Sending', 'load'); f.inert = true; try { const w = await send(ref, text, 'letter', t.owner === u ? lastIn : null); t.words.push(w); f.querySelector('textarea').value = ''; say('Sent. It waits for ' + H.short(whose(t), 30), ''); draw(); list(); } catch (x) { say(why(x), 'warn'); } f.inert = false; };
      view.append(f); view.scrollTop = 0; };
    if (matchMedia('(min-width: 900px)').matches) one(all()[0]); else none();
  };

  /* ---- the keeper ---- */
  T.unshelve = async id => { await me.db.fix('weaves', id, { public: false }); if (OW.weave.gone) OW.weave.gone(id); };
  T.unnote = async (id, item) => { const s = OW.weave.doc(id); if (!s) throw new Error('gone'); const items = (s.items || []).filter(i => i && i.id !== item); await me.db.fix('weaves', id, { items }); OW.weave.put({ ...s, items }); };
  T.desk = () => OW.profile.open('desk');
  T.deskIn = async host => {
    const box = el('div', 'one desk'); box.innerHTML = '<h2>The keeper’s desk</h2><p class="note" data-tone="load">Fetching</p>'; host.replaceChildren(box);
    let reps = [], said = []; try { [reps, said] = await Promise.all([me.db.find('reports', [], true, 100), me.db.find('words', [['open', true]], false, 80)]); } catch (e) { box.innerHTML = '<h2>The keeper’s desk</h2><p>This desk opens for the keeper of Open World only.</p>'; return; }
    box.innerHTML = '<h2>The keeper’s desk</h2><p class="lead">What visitors told you is wrong, what stands on the public shelf, and what was said in public. You can take a thing off the shelf (it stays its owner’s, but private), remove a note, and remove words. Letters and private things are not yours to read.</p>';
    const sure = (b, yes, fn) => async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = yes; return; } b.disabled = true; try { await fn(); } catch (e) { b.disabled = false; b.textContent = 'That did not work. Try again'; } };
    const offBtn = (weave, about, row) => { const note = String(about || '').includes('/'), b = btn(note ? 'Remove this note' : 'Take it off the shelf', null, 'quiet'); b.onclick = sure(b, note ? 'Yes, remove it for everybody' : 'Yes, take it off for everybody', async () => { await (note ? T.unnote(weave, about.split('/').slice(1).join('/')) : T.unshelve(weave)); b.textContent = 'Done'; if (row) row.classList.add('done'); }); return b; };
    box.append(el('h3', '', reps.length ? `Told to you (${reps.length})` : 'Nothing has been reported'));
    for (const r of reps.sort((a, b) => b.at - a.at)) { const a = el('article', 'word'); a.innerHTML = `<p class="who"><b>${esc(r.by || 'A visitor')}</b> <span>${esc(whenAgo(r.at))}, about “${esc(H.short(r.title || '', 60))}”</span></p><p>${esc(r.why || '')}</p>`; const acts = el('p', 'does'), done = btn('Done with this', null, 'quiet'); done.onclick = sure(done, 'Yes, clear this report', async () => { await me.db.del('reports', r.id); a.remove(); });
      if (isFinite(r.lat) && isFinite(r.lon)) acts.append(btn('Take me there', () => { OW.profile.close(); OW.go({ lat: r.lat, lon: r.lon, agl: 40, pitch: -22 }); }, 'quiet')); acts.append(offBtn(r.weave, r.about, a), done); a.append(acts); box.append(a); }
    const shelf = [...(OW.weave.docs ? OW.weave.docs.values() : [])].filter(s => s.public && s.owner !== uid()).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 60);
    box.append(el('h3', '', shelf.length ? `On the public shelf, by others (${shelf.length})` : 'Nobody else has anything on the public shelf'));
    for (const s of shelf) { const a = el('article', 'word'), notes = s.kind === 'marks' ? (s.items || []) : null; a.innerHTML = `<p class="who"><b>${esc(s.name || '')}</b> <span>by ${esc(s.by || 'a visitor')}, ${esc(H.date(s.at))}${notes ? `, ${notes.length} notes` : ', ' + esc(s.kind)}</span></p>${notes ? '' : `<p>${esc(H.short(s.ref || '', 140))}</p>`}`; const acts = el('p', 'does'); acts.append(offBtn(s.id, s.id, a)); a.append(acts);
      for (const i of notes || []) { const n = el('article', 'word letter'); n.innerHTML = `<p>${esc(H.short(i.text || '', 300))}</p>`; const d = el('p', 'does'); if (isFinite(i.lat)) d.append(btn('Take me there', () => { OW.profile.close(); OW.go({ lat: i.lat, lon: i.lon, agl: 40, pitch: -22 }); }, 'quiet')); d.append(offBtn(s.id, s.id + '/' + i.id, n)); n.append(d); a.append(n); }
      box.append(a); }
    box.append(el('h3', '', said.length ? `Said in public (${said.length})` : 'Nothing has been said in public yet'));
    for (const w of said.sort((a, b) => b.at - a.at)) box.append(word(w, null, null));
  };

  /* ---- who is here: letters are looked for now and then, and the keeper is known by what the database lets them read ---- */
  let timer = 0; const look = () => { if (uid() && !document.hidden) T.mail(true).catch(() => {}); };
  if (can()) me.watch(async u => { clearInterval(timer); mail = null; T.unread = 0; T.keeper = false; if (OW.ui && OW.ui.who) OW.ui.who(); if (!u) return;
    timer = setInterval(look, 300000); setTimeout(look, 2500);
    try { await me.db.find('reports', [], true, 1); T.keeper = true; if (OW.plan) OW.plan.mine = 'plus'; if (OW.ui && OW.ui.who) OW.ui.who(); } catch (e) { T.keeper = false; } });
})();
