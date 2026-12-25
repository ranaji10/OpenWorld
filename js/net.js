/* Open World: polite networking. Few requests at once per server, retries, and a cache that
   survives reloads, so free public services are asked as rarely as possible. */
(function () {
  'use strict';
  const OW = (window.OW = window.OW || {}), mem = new Map(), hosts = new Map();
  const db = new Promise(res => { try { const r = indexedDB.open('openworld', 1); r.onupgradeneeded = () => r.result.createObjectStore('c'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); setTimeout(() => res(null), 2500); } catch (e) { res(null); } });
  const store = async (mode, fn) => { const d = await db; if (!d) return null; return new Promise(res => { try { const t = d.transaction('c', mode), r = fn(t.objectStore('c')); t.oncomplete = () => res(r && r.result); t.onerror = t.onabort = () => res(null); } catch (e) { res(null); } }); };
  const slot = async (url, max) => { const h = url.split('/')[2]; let q = hosts.get(h); if (!q) hosts.set(h, (q = { n: 0, w: [] })); if (q.n >= max) await new Promise(r => q.w.push(r)); else q.n++; return () => { const next = q.w.shift(); if (next) next(); else q.n--; }; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  class Busy extends Error { constructor(status) { super(status === 429 ? 'asked too often' : 'HTTP ' + status); this.status = status; } }

  async function load(url, o) {
    const free = await slot(url, o.parallel || 4);
    try {
      for (let a = 0; ; a++) {
        const ac = new AbortController(), to = setTimeout(() => ac.abort(), o.timeout || 25000), stop = () => ac.abort();
        if (o.signal) { if (o.signal.aborted) throw new DOMException('stopped', 'AbortError'); o.signal.addEventListener('abort', stop); }
        try {
          const r = await fetch(url, { signal: ac.signal, headers: o.headers }); if (!r.ok) throw new Busy(r.status);
          return o.as === 'text' ? await r.text() : o.as === 'blob' ? await r.blob() : o.as === 'buffer' ? await r.arrayBuffer() : await r.json();
        } catch (e) { if ((o.signal && o.signal.aborted) || a >= (o.tries ?? 2) - 1 || (e.status && e.status < 500 && e.status !== 429)) throw e; await wait(900 * (a + 1) ** 2); }
        finally { clearTimeout(to); if (o.signal) o.signal.removeEventListener('abort', stop); }
      }
    } finally { free(); }
  }
  /* keep: seconds an answer stays good */
  function get(url, o = {}) {
    const keep = (o.keep ?? 0) * 1000, k = (o.as || '') + url, hit = mem.get(k);
    if (hit && (hit.busy || Date.now() - hit.t < Math.max(keep, 0))) return hit.p;
    const e = { t: Date.now(), busy: true };
    e.p = (async () => {
      let old = null; if (keep >= 600000) { old = await store('readonly', s => s.get(k)); if (old && Date.now() - old.t < keep) { e.t = old.t; return old.v; } }
      let v; try { v = await load(url, o); } catch (x) { if (!old || (o.signal && o.signal.aborted)) throw x; e.t = Date.now() - keep + Math.min(keep, 600000); return old.v; /* an older answer beats none */ } e.t = Date.now(); if (keep >= 600000) store('readwrite', s => s.put({ t: e.t, v }, k)); return v;
    })();
    e.p.then(() => { e.busy = false; if (!keep) mem.delete(k); }, () => mem.delete(k)); mem.set(k, e); return e.p;
  }
  setTimeout(() => store('readwrite', s => { const c = s.openCursor(); c.onsuccess = () => { const q = c.result; if (q) { if (Date.now() - q.value.t > 9 * 86400000 && !String(q.key).startsWith('note:mine:')) q.delete(); /* what a visitor put here to keep (a model file) stays */ q.continue(); } }; return c; }), 8000);
  /* a notebook that survives reloads, for answers that are not tied to one address: recall gives null if nothing fresh enough is written there */
  const notes = new Map();
  async function recall(key, keep) { const m = notes.get(key); if (m && Date.now() - m.t < keep * 1000) return m.v; const old = await store('readonly', s => s.get('note:' + key)); if (old && Date.now() - old.t < keep * 1000) { notes.set(key, old); return old.v; } return null; }
  function remember(key, v) { const e = { t: Date.now(), v }; notes.set(key, e); if (notes.size > 400) notes.delete(notes.keys().next().value); store('readwrite', s => s.put(e, 'note:' + key)); }
  OW.net = { json: (u, o) => get(u, { ...o, as: 'json' }), text: (u, o) => get(u, { ...o, as: 'text' }), blob: (u, o) => get(u, { ...o, as: 'blob' }), buffer: (u, o) => get(u, { ...o, as: 'buffer' }), wait, recall, remember };
})();
