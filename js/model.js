/* Open World: things people made, set down in the world.

   A 3D model in the open glTF form (one .glb file, which Blender and nearly every other tool can write) is read here by
   the page itself and stood on the real ground where its owner was looking: an installation on a square, a house on an
   empty plot, an old model from a drawer. It is lit by the same sun and veiled by the same air as everything else.

   It can be given a little life: stand still, turn slowly, float, or wander about its spot by day and come home to
   rest when the sun is down. Its size, the way it faces, its height above the ground and that life are set where the
   stream is switched on and off, and are kept with it.

   Read: meshes with their places in the scene, colours, one picture per material (holes in it stay holes), colours per
   corner. Not read yet: moving skeletons, and files packed with Draco or Meshopt. Whatever this page cannot read, the
   workshop in the folder workshop/ turns into a file it can, with Blender: other formats, heavy or packed models. */
(function () {
  'use strict';
  const OW = window.OW, T = THREE, G = OW.geo, H = OW.help, L = OW.layers, cam = OW.cam;
  const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, SCALE = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
  const say = m => { throw new Error('say:' + m); };

  /* the two parts of a .glb: what is in it, written out, and the numbers */
  function open(buf) {
    const dv = new DataView(buf); if (buf.byteLength < 20 || dv.getUint32(0, true) !== 0x46546c67) say('That is not a .glb file. Blender writes one under File, Export, glTF 2.0, with the format set to glTF Binary'); if (dv.getUint32(4, true) !== 2) say('That file is in an old glTF form. Export it again as glTF 2.0');
    let o = 12, json = null, bin = null; while (o + 8 <= buf.byteLength) { const n = dv.getUint32(o, true), t = dv.getUint32(o + 4, true); if (t === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, o + 8, n))); else if (t === 0x004e4942) bin = buf.slice(o + 8, o + 8 + n); o += 8 + n + ((4 - (n % 4)) % 4); }
    if (!json || !json.meshes) say('There is no shape in that file'); const used = [...(json.extensionsRequired || [])]; if (used.some(e => /draco|meshopt/i.test(e))) say('That file is packed (Draco or Meshopt), which this page cannot unpack yet. Export it again without compression');
    return { json, bin };
  }
  /* one list of numbers out of the file, as plain floats or whole numbers */
  function numbers(g, i, floats) {
    const a = g.json.accessors[i], v = g.json.bufferViews[a.bufferView], A = TYPES[a.componentType], w = WIDTH[a.type], size = A.BYTES_PER_ELEMENT * w, stride = v.byteStride || size, base = (v.byteOffset || 0) + (a.byteOffset || 0), n = a.count;
    let out; if (stride === size) out = new A(g.bin.slice(base, base + n * size)); else { out = new A(n * w); const dv = new DataView(g.bin), get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType]; for (let k = 0; k < n; k++) for (let c = 0; c < w; c++) out[k * w + c] = dv[get](base + k * stride + c * A.BYTES_PER_ELEMENT, true); }
    if (floats && !(out instanceof Float32Array)) { const f = new Float32Array(out.length), s = a.normalized ? 1 / SCALE[a.componentType] : 1; for (let k = 0; k < f.length; k++) f[k] = out[k] * s; out = f; }
    return { a: out, w };
  }
  /* Reading the shapes. A model often comes in hundreds of parts, and each part drawn by itself would cost the graphics
     card a call of its own. So the parts are gathered as they are read: every material with a picture keeps one mesh, and
     all the plain ones share: their colour is written into the corners, and a model of three hundred plain colours is
     drawn in one go. A part that was mirrored into place is turned the right way out. */
  async function build(buf) {
    const g = open(buf), j = g.json, group = new T.Group(), texs = new Map(), mats = new Map(), bins = new Map(), M = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(); let tris = 0, parts = 0;
    const picture = async i => { if (texs.has(i)) return texs.get(i); let t = null; try { const src = j.images[(j.textures[i] || {}).source], v = src && src.bufferView !== undefined ? j.bufferViews[src.bufferView] : null, blob = v ? new Blob([g.bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)], { type: src.mimeType || 'image/png' }) : src && /^data:image\//.test(src.uri || '') ? await (await fetch(src.uri)).blob() : null;
      if (blob) { let bm = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if (Math.max(bm.width, bm.height) > 2048) { const k = 2048 / Math.max(bm.width, bm.height), s2 = await createImageBitmap(bm, { resizeWidth: Math.round(bm.width * k), resizeHeight: Math.round(bm.height * k), resizeQuality: 'medium' }); bm.close(); bm = s2; } t = new T.Texture(bm); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; } } catch (e) { t = null; } texs.set(i, t); return t; };
    /* which mesh a part goes into: one for each material with a picture; the plain ones together, apart only by what a colour cannot say (two-sided, glossy, glowing) */
    const binOf = (i, uv) => { const m = (j.materials || [])[i] || {}, p = m.pbrMetallicRoughness || {}, tex = uv && p.baseColorTexture ? p.baseColorTexture.index : -1, e = m.emissiveTexture ? [0, 0, 0] : m.emissiveFactor || [0, 0, 0] /* a picture of what glows is not read, so nothing glows by it */, shine = Math.round((0.25 + 0.5 * (1 - (p.roughnessFactor ?? 1))) * 4) / 4, self = Math.round(Math.max(e[0], e[1], e[2]) * 4) / 2, f = p.baseColorFactor || [1, 1, 1, 1];
      const key = (tex >= 0 ? 't' + i : 'p') + '|' + (m.doubleSided ? 2 : 1) + '|' + shine + '|' + self; let b = bins.get(key); if (!b) bins.set(key, (b = { tex, f, shine, self, double: !!m.doubleSided, pos: [], nor: [], uv: [], col: [], ix: [], n: 0 })); return [b, f]; }; /* the mesh, and this material's own colour */
    const walk = (ni, parent) => {
      const n = j.nodes[ni], m = new T.Matrix4(); if (n.matrix) m.fromArray(n.matrix); else m.compose(P.fromArray(n.translation || [0, 0, 0]), Q.fromArray(n.rotation || [0, 0, 0, 1]), S.fromArray(n.scale || [1, 1, 1])); m.premultiply(parent); const flip = m.determinant() < 0;
      if (n.mesh !== undefined) for (const pr of j.meshes[n.mesh].primitives) { if ((pr.mode ?? 4) !== 4 || pr.attributes.POSITION === undefined || parts > 60000) continue; const A = pr.attributes, geo = new T.BufferGeometry(), pos = numbers(g, A.POSITION, true), count = pos.a.length / 3;
        geo.setAttribute('position', new T.BufferAttribute(pos.a, 3)); if (A.NORMAL !== undefined) geo.setAttribute('normal', new T.BufferAttribute(numbers(g, A.NORMAL, true).a, 3));
        let ix = pr.indices !== undefined ? numbers(g, pr.indices).a : null; if (ix) geo.setIndex(new T.BufferAttribute(ix instanceof Uint8Array ? Uint16Array.from(ix) : ix, 1)); if (A.NORMAL === undefined) geo.computeVertexNormals(); geo.applyMatrix4(m);
        const [b, f] = binOf(pr.material ?? -1, A.TEXCOORD_0 !== undefined), plain = b.tex < 0, col = new Float32Array(count * 3), k = plain ? f : [1, 1, 1];
        if (A.COLOR_0 !== undefined) { const c = numbers(g, A.COLOR_0, true), w = c.w; for (let v = 0; v < count; v++) { col[v * 3] = c.a[v * w] * k[0]; col[v * 3 + 1] = c.a[v * w + 1] * k[1]; col[v * 3 + 2] = c.a[v * w + 2] * k[2]; } } else for (let v = 0; v < count; v++) { col[v * 3] = k[0]; col[v * 3 + 1] = k[1]; col[v * 3 + 2] = k[2]; }
        const out = new Uint32Array(ix ? ix.length : count), at = b.n; if (ix) for (let q = 0; q < ix.length; q++) out[q] = ix[q] + at; else for (let q = 0; q < count; q++) out[q] = q + at; if (flip) for (let q = 0; q + 2 < out.length; q += 3) { const t = out[q + 1]; out[q + 1] = out[q + 2]; out[q + 2] = t; }
        b.pos.push(geo.attributes.position.array); b.nor.push(geo.attributes.normal.array); b.col.push(col); if (!plain) b.uv.push(numbers(g, A.TEXCOORD_0, true).a); b.ix.push(out); b.n += count; geo.dispose();
        tris += out.length / 3; parts++; if (tris > 1500000) say('That model has more than a million and a half triangles. Thin it out first: the workshop that comes with Open World does it with Blender, or in Blender itself the Decimate modifier'); }
      for (const c of n.children || []) walk(c, m);
    };
    for (const r of (j.scenes && j.scenes[j.scene || 0] ? j.scenes[j.scene || 0].nodes : j.nodes.map((_, i) => i)) || []) walk(r, M.identity());
    const cat = (l, A = Float32Array) => { let n = 0; for (const a of l) n += a.length; const o = new A(n); n = 0; for (const a of l) { o.set(a, n); n += a.length; } return o; };
    for (const [key, b] of bins) { if (!b.n) continue; const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(cat(b.pos), 3)); geo.setAttribute('normal', new T.BufferAttribute(cat(b.nor), 3)); geo.setAttribute('color', new T.BufferAttribute(cat(b.col), 3)); if (b.tex >= 0) geo.setAttribute('uv', new T.BufferAttribute(cat(b.uv), 2)); const ix = cat(b.ix, Uint32Array); geo.setIndex(new T.BufferAttribute(b.n < 65536 ? Uint16Array.from(ix) : ix, 1));
      const map = b.tex >= 0 ? await picture(b.tex) : null, mat = OW.gfx.solid({ shine: b.shine, self: b.self, double: b.double, map, vcol: true }); if (b.tex >= 0) mat.uniforms.uColor.value.setRGB(b.f[0], b.f[1], b.f[2]); mats.set(key, mat); group.add(new T.Mesh(geo, mat)); }
    if (!group.children.length) say('There is no shape in that file that this page can draw');
    /* stand it on its base, centred, and say how large it is */
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (const m of group.children) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; x0 = Math.min(x0, b.min.x); y0 = Math.min(y0, b.min.y); z0 = Math.min(z0, b.min.z); x1 = Math.max(x1, b.max.x); y1 = Math.max(y1, b.max.y); z1 = Math.max(z1, b.max.z); }
    for (const m of group.children) { m.geometry.translate(-(x0 + x1) / 2, -y0, -(z0 + z1) / 2); m.geometry.computeBoundingSphere(); m.frustumCulled = false; }
    const span = Math.max(x1 - x0, y1 - y0, z1 - z0, 1e-6); return { group, tris: Math.round(tris), parts, span, tall: y1 - y0, fit: span > 300 || span < 0.05 ? 4 / span : 1, texs, mats };
  }
  const check = buf => { open(buf); return true; };

  /* ---- one model as a stream: where it stands, how it lives ---- */
  const LIVES = [['still', 'stands still'], ['turn', 'turns slowly'], ['float', 'floats and turns'], ['wander', 'wanders about, and rests at night']];
  const hash = s => OW.weave.hash(s), ROT = new T.Matrix4(), SC = new T.Vector3(), E = new T.Euler(0, 0, 0, 'YXZ');
  /* A model may come in versions: one design drawn several ways (a house as it stands, with the extension, with the other
     roof). They share one spot, one size and one facing, and stand there one at a time. Whoever looks at the model can
     switch between them, walk round each and through it; the owner's choice is the one a visitor meets first. */
  function stream(o) { // o: { id, name, own, who, by, home, bytes: (on, k) => ArrayBuffer of version k, versions: [names], save: patch => ..., about, source, tag, shared, yours, extra: [controls] }
    const h = o.home || {}, vers = o.versions && o.versions.length > 1 ? o.versions : null, d = { id: o.id, group: 'streams', quiet: true, name: o.name, own: o.own, kind: 'model', ref: o.ref || '', talk: o.talk, about: o.about + (vers ? ` It comes in ${vers.length} versions.` : ''), source: o.source, licence: o.own ? 'yours' : 'theirs', tag: o.tag, shared: o.shared,
      go: { name: 'Where it stands', lat: +h.lat, lon: +h.lon, agl: 30, pitch: -20 },
      controls: [...(vers ? [{ id: 'ver', type: 'choice', label: 'Version', value: Math.max(0, Math.min(vers.length - 1, h.shown | 0)), options: vers.map((n, k) => [k, n]) }] : []), ...(o.own ? [{ id: 'size', type: 'range', label: 'Size', min: -30, max: 30, step: 1, value: Math.round(Math.log2(h.size || 1) * 6), show: v => '× ' + (2 ** (v / 6)).toFixed(v < -6 ? 2 : 1), lag: 60 }, { id: 'turn', type: 'range', label: 'Facing', min: 0, max: 355, step: 5, value: Math.round((h.turn || 0) / 5) * 5, show: v => v + '°', lag: 60 }, { id: 'lift', type: 'range', label: 'Above the ground', min: -5, max: 60, step: 0.5, value: h.lift || 0, show: v => v + ' m', lag: 60 }, { id: 'life', type: 'choice', label: 'It', value: LIVES.some(l => l[0] === h.life) ? h.life : 'still', options: LIVES }, { id: 'move', type: 'button', label: 'Move it to where I am looking', stop: 'Move it to where I am looking' }] : []), ...(o.extra || [])],
      async start(on) {
        on.say('Fetching', 'load'); const fail = e => { const m = String((e && e.message) || e); if (on.live) on.say(m.startsWith('say:') ? m.slice(4) : /HTTP|fetch|abort/i.test(m) ? 'The file did not arrive. Is its address open to other pages?' : 'That model could not be read', 'warn'); }, which = () => (vers ? Math.max(0, Math.min(vers.length - 1, +on.get('ver') || 0)) : 0);
        let made; try { made = await build(await o.bytes(on, which())); } catch (e) { return fail(e); } if (!on.live) return; const g = new T.Group(), key = o.id + '|model', drop = m => { g.remove(m.group); for (const c of m.group.children) c.geometry.dispose(); for (const t of m.texs.values()) if (t) t.dispose(); for (const x of m.mats.values()) x.dispose(); };
        g.matrixAutoUpdate = false; g.add(made.group); OW.view.scene.add(g); on.off(() => { OW.view.scene.remove(g); drop(made); });
        const val = k => (o.own ? on.get(k) : undefined), st = { lat: +h.lat, lon: +h.lon, at: [0, 0], to: null, rest: 0, head: 0, t: hash(o.id) * 100 };
        const pins = OW.crowd.join(on.pins({ icon: 'star', alt: 8, labelRange: 1500, pulse: true }), { by: o.who || o.id, own: o.own, pulse: 10 }), card = () => { const ref = o.talk && OW.talk ? o.talk(null) : null; return { title: o.name, sub: o.by ? 'Set down by ' + o.by : 'Set down here', text: `A 3D model of ${made.tris.toLocaleString('en')} triangles.` + (vers ? ` This is “${vers[which()]}”, one of ${vers.length} versions.` : ''), build: ref || o.own || vers ? box => { if (OW.ui && OW.ui.controls) OW.ui.controls(box, o.id, o.own ? null : ['ver']); /* its versions for everybody; its size, the way it faces and its life for whoever set it down */ if (o.own && o.yours) o.yours(box); if (ref) OW.talk.attach(box, ref); } : undefined }; };
        const mark = () => pins.set([{ lat: st.lat, lon: st.lon, alt: Math.min(60, made.tall * size() + (lift() > 0 ? lift() : 0) + 2.5), title: o.name, sub: o.by ? 'by ' + o.by : '', key, at: o.at || 0, card }]);
        const size = () => made.fit * (o.own ? 2 ** (val('size') / 6) : h.size || 1), lift = () => +(o.own ? val('lift') : h.lift) || 0, life = () => (o.own ? val('life') : h.life) || 'still', turn = () => +(o.own ? val('turn') : h.turn) || 0;
        const tell = () => on.say(`Standing in the world: ${vers ? '“' + vers[which()] + '”, ' : ''}${made.tris.toLocaleString('en')} triangles, ${(made.span * size()).toFixed(made.span * size() < 10 ? 1 : 0)} m across`);
        on.things = () => [{ lat: st.lat, lon: st.lon, key, title: o.name, card }]; mark(); tell();
        let ground = null, pend = 0, swap = 0;
        on.frame(dt => {
          st.t += dt; const lf = life(), night = OW.sky.sunEl < -4; let lat = st.lat, lon = st.lon, head = turn(), up = lift();
          if (lf === 'turn' || lf === 'float') head += st.t * 9; if (lf === 'float') up += 0.6 + 0.45 * Math.sin(st.t * 0.9);
          if (lf === 'wander') { /* a few steps to somewhere near home, a pause, and on; home to rest when the sun is down */
            const reach = Math.max(8, Math.min(60, made.span * size() * 6)), pace = Math.max(0.5, Math.min(3, made.tall * size() * 0.6));
            if (!st.to && (st.rest -= dt) < 0) { const a = Math.random() * 6.283, r = night ? 0 : reach * Math.sqrt(Math.random()); st.to = [Math.sin(a) * r, Math.cos(a) * r]; }
            if (st.to) { const dx = st.to[0] - st.at[0], dz = st.to[1] - st.at[1], dist = Math.hypot(dx, dz); if (dist < 0.3) { st.to = null; st.rest = night ? 20 : 2 + Math.random() * 7; } else { const k = Math.min(1, (pace * dt) / dist); st.at[0] += dx * k; st.at[1] += dz * k; const want = Math.atan2(dx, dz) * G.R2D; st.head += ((((want - st.head) % 360) + 540) % 360 - 180) * Math.min(1, dt * 3); up += Math.abs(Math.sin(st.t * 5)) * 0.06 * made.tall * size(); } }
            const p = G.offset(st.lat, st.lon, st.at[0], st.at[1]); lat = p[0]; lon = p[1]; head = st.head + turn();
          }
          const far = Math.abs(lat - cam.lat) > 0.3 || Math.abs(G.wrapLon(lon - cam.lon)) > 0.5; g.visible = !far; if (far) return;
          const gh = OW.world.heightAt(lat, lon); if (gh !== null) ground = ground === null ? gh : ground + (gh - ground) * Math.min(1, dt * 8);
          g.matrix.set(...OW.frame.placing(lat, lon, (ground ?? 0) + up)); E.set(0, -head * G.D2R, 0); g.matrix.multiply(ROT.makeRotationFromEuler(E)); const s = size(); g.matrix.scale(SC.set(s, s, s)); g.matrixWorldNeedsUpdate = true;
          if (pend && (pend -= dt) <= 0) { pend = 0; if (o.save) o.save({ size: +(2 ** (val('size') / 6)).toFixed(3), turn: val('turn'), lift: val('lift'), life: val('life'), lat: st.lat, lon: st.lon, ...(vers ? { shown: which() } : {}) }); }
        });
        on.onChange(async k => {
          if (k === 'ver') { const n = ++swap, want = which(); on.say('Fetching “' + vers[want] + '”', 'load'); let next; try { next = await build(await o.bytes(on, want)); } catch (e) { if (n === swap) fail(e); return; } if (!on.live || n !== swap) { for (const c of next.group.children) c.geometry.dispose(); return; } drop(made); made = next; g.add(made.group); mark(); tell(); if (o.own) pend = 0.9; if (OW.ui && OW.ui.open && OW.ui.open.title === o.name && !OW.ui.panelId) OW.ui.card(card(), OW.ui.at); return; }
          if (k === 'move') { const p = OW.view.pick(innerWidth / 2, innerHeight / 2), at = p && p.dist < 2000 ? p : cam; st.lat = +at.lat.toFixed(6); st.lon = +at.lon.toFixed(6); st.at = [0, 0]; st.to = null; ground = null; } mark(); pend = 0.9; tell(); });
      } };
    OW.layer(d); return d;
  }
  OW.model = { build, check, stream, LIVES };
})();
