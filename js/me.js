/* Open World: who you are here, and the shelf where your streams are kept.

   Signing in is with a Google account, through a Firebase project on its no-cost plan (named in index.html). Google
   tells this page a name and a picture; nothing else is asked for and nothing is ever posted anywhere. What somebody
   weaves in while signed in is kept in that project's database, in the EU, so it follows them to any device. Each
   stream there is private (its owner alone can read it) or public (every visitor finds it in the list). The rules
   that enforce this live in the Firebase console, under Firestore, Rules; they are copied in README.md.

   Google's own code is fetched only when somebody opens the sign-in, or was signed in the last time. Everybody else
   gets the list of public streams with one plain question to the database and never loads it.

   OW.me.user       null, or { uid, name, pic }
   OW.me.ready      a promise: it is now known whether somebody is signed in
   OW.me.load()     fetch Google's part ahead of the click, so that the window it opens is not held back as a pop-up
   OW.me.signIn()   opens Google's own window. Call it straight from a click, after load() has finished
   OW.me.signOut(), OW.me.remove() (deletes the account here), OW.me.watch(fn) (told of every change)
   OW.me.db         public(), mine(), put(id, stream), drop(id); and for what people say to each other (js/talk.js):
                    find(collection, [[field, value]...], signed), add(collection, id, entry), fix(...), del(collection, id)
   OW.me.self       get(), set({ ... }): a few settings that follow you, such as whether the welcome has been shown       */
(function () {
  'use strict';
  const OW = window.OW, cfg = OW.firebase, VERSION = '13.5.1', CDN = `https://www.gstatic.com/firebasejs/${VERSION}/`, KEY = 'openworld.me';
  const subs = new Set(), me = (OW.me = { user: null, can: !!cfg && location.protocol === 'https:', watch: fn => { subs.add(fn); return () => subs.delete(fn); } }); // can: not from a page opened from disk, which Google will not sign anybody in to
  let sdk = null, got = null, known; me.ready = new Promise(r => (known = r));
  const tell = u => { me.user = u ? { uid: u.uid, name: (u.displayName || '').trim() || 'A weaver', pic: u.photoURL || '' } : null; try { if (u) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) { /* private windows may refuse */ } known(); for (const f of [...subs]) { try { f(me.user); } catch (e) { console.warn(e); } } };
  me.load = () => sdk || (sdk = (async () => {
    const [{ initializeApp }, A] = await Promise.all([import(CDN + 'firebase-app.js'), import(CDN + 'firebase-auth.js')]), auth = A.getAuth(initializeApp(cfg));
    await new Promise(r => { let first = true; A.onAuthStateChanged(auth, u => { tell(u); if (first) { first = false; r(); } }); });
    return (got = { A, auth });
  })().catch(e => { sdk = null; throw e; }));
  me.signIn = () => { if (!got) return Promise.reject(new Error('not-ready')); const p = new got.A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return got.A.signInWithPopup(got.auth, p).then(() => me.user); };
  me.signOut = async () => { const { A, auth } = await me.load(); await A.signOut(auth); };
  me.token = async () => { const { auth } = await me.load(); return auth.currentUser ? auth.currentUser.getIdToken() : null; };
  /* Deleting an account asks Google once more who you are if the last sign-in is not fresh: that is Firebase's rule */
  me.remove = async () => { const { A, auth } = await me.load(), u = auth.currentUser; if (!u) return; try { await A.deleteUser(u); } catch (e) { if (e.code !== 'auth/requires-recent-login') throw e; await A.reauthenticateWithPopup(u, new A.GoogleAuthProvider()); await A.deleteUser(u); } };
  me.why = e => { const c = String((e && (e.code || e.message)) || e); return /popup-closed|cancelled-popup/.test(c) ? 'The Google window was closed before it finished' : /popup-blocked/.test(c) ? 'Your browser held back the Google window. Allow pop-ups for this page and try again' : /unauthorized-domain/.test(c) ? 'Signing in works on the website only, not from a copy of the page' : /network/.test(c) ? 'Google did not answer. Check your connection and try again' : /not-ready/.test(c) ? 'One moment: Google’s part is still on its way' : 'Signing in did not work. Try again in a moment'; };

  /* ---- the shelf: one collection, weaves, read and written with plain questions (Firestore's REST door) ---- */
  const DB = cfg ? `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents` : '';
  const enc = v => (v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, enc(x)])) } });
  const dec = v => ('stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue : 'integerValue' in v ? +v.integerValue : 'doubleValue' in v ? v.doubleValue : 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, dec(x)])) : 'timestampValue' in v ? v.timestampValue : null);
  const ask = async (path, { method = 'GET', body, signed = true, more = '' } = {}) => { const t = signed ? await me.token() : null; if (signed && !t) throw new Error('signed-out'); const r = await fetch(`${DB}${path}?key=${cfg.apiKey}${more ? '&' + more : ''}`, { method, headers: { ...(t ? { Authorization: 'Bearer ' + t } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
  const find = async (field, value, signed) => (await ask(':runQuery', { method: 'POST', signed, body: { structuredQuery: { from: [{ collectionId: 'weaves' }], where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: enc(value) } }, limit: 300 } } })).filter(x => x.document).map(x => ({ id: x.document.name.split('/').pop(), ...dec({ mapValue: { fields: x.document.fields } }) }));
  /* the same door for the other collections (js/talk.js): every entry of one that matches all of a few values; a new entry
     that must not exist yet; a few fields of an entry that must exist; and taking one out */
  const where = fs => { const l = fs.map(([f, v]) => ({ fieldFilter: { field: { fieldPath: f }, op: 'EQUAL', value: enc(v) } })); return l.length > 1 ? { compositeFilter: { op: 'AND', filters: l } } : l[0]; };
  const all = async (coll, filters, signed, limit = 300) => (await ask(':runQuery', { method: 'POST', signed, body: { structuredQuery: { from: [{ collectionId: coll }], ...(filters.length ? { where: where(filters) } : {}), limit } } })).filter(x => x.document).map(x => ({ id: x.document.name.split('/').pop(), ...dec({ mapValue: { fields: x.document.fields } }) }));
  me.db = { public: () => find('public', true, false), mine: () => find('owner', me.user.uid, true), put: (id, d) => ask('/weaves/' + id, { method: 'PATCH', body: { fields: enc(d).mapValue.fields } }), drop: id => ask('/weaves/' + id, { method: 'DELETE' }),
    find: all, add: (coll, id, d) => ask(`/${coll}/${id}`, { method: 'PATCH', body: { fields: enc(d).mapValue.fields }, more: 'currentDocument.exists=false' }), del: (coll, id) => ask(`/${coll}/${id}`, { method: 'DELETE' }),
    fix: (coll, id, d) => ask(`/${coll}/${id}`, { method: 'PATCH', body: { fields: enc(d).mapValue.fields }, more: Object.keys(d).map(k => 'updateMask.fieldPaths=' + k).join('&') + '&currentDocument.exists=true' }) };
  /* A few settings of your own (has the welcome been shown), kept as one private entry on your shelf under a name only you
     have. The weaver passes it over: it is no stream. get gives null when there is none yet or it cannot be read. */
  const selfId = () => me.user.uid + '-self';
  me.self = { get: async () => { try { const d = await ask('/weaves/' + selfId()); return JSON.parse(dec({ mapValue: { fields: d.fields || {} } }).ref || '{}'); } catch (e) { return null; } },
    set: async o => { const was = (await me.self.get()) || {}; return ask('/weaves/' + selfId(), { method: 'PATCH', body: { fields: enc({ owner: me.user.uid, by: '', kind: 'self', ref: JSON.stringify({ ...was, ...o }).slice(0, 600), name: 'me', public: false, home: {}, at: Date.now() }).mapValue.fields } }); },
    drop: () => ask('/weaves/' + selfId(), { method: 'DELETE' }).catch(() => {}) };
  me.newId = () => { const a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', r = crypto.getRandomValues(new Uint8Array(20)); return [...r].map(b => a[b % 62]).join(''); };

  let was = false; try { was = !!localStorage.getItem(KEY); } catch (e) { /* then nobody is remembered */ }
  if (me.can && was) me.load().catch(() => tell(null)); else known();
})();
