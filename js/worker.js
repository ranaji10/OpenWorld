/* Open World: tile worker. Runs off the main thread, started from its own source text so
   that the page also works when opened straight from disk.
   Jobs in:  ground (texture + terrain mesh), city (buildings + trees), pois
   Everything visual on the ground, however many layers are on, ends up in ONE texture per tile. */
window.OW = window.OW || {};
OW.workerMain = function () {
  'use strict';
  const R = 6371008.8, D2R = Math.PI / 180, PI = Math.PI;
  /* earcut 3.3, ISC licence, https://github.com/mapbox/earcut */
  var __ec=(()=>{var W=Object.defineProperty;var at=Object.getOwnPropertyDescriptor;var Ft=Object.getOwnPropertyNames;var Zt=Object.prototype.hasOwnProperty;var kt=(t,n)=>{for(var e in n)W(t,e,{get:n[e],enumerable:!0})},bt=(t,n,e,r)=>{if(n&&typeof n=="object"||typeof n=="function")for(let x of Ft(n))!Zt.call(t,x)&&x!==e&&W(t,x,{get:()=>n[x],enumerable:!(r=at(n,x))||r.enumerable});return t};var zt=t=>bt(W({},"__esModule",{value:!0}),t);var $t={};kt($t,{default:()=>vt,deviation:()=>Vt,flatten:()=>Jt,lastDeviation:()=>Gt,refine:()=>Qt});var P=new Set,$=[],q=!1,E=0,X=0;function vt(t,n,e=2){let r=n&&n.length,x=r?n[0]*e:t.length;P.size&&P.clear(),E=X=0;let o=gt(t,0,x,e,!0),l=[];if(!o||o.next===o.prev)return l;let i=0,f=0,c=0;if(r&&(o=Yt(t,n,o,e)),t.length>80*e){i=t[0],f=t[1];let s=i,h=f;for(let u=e;u<x;u+=e){let y=t[u],p=t[u+1];y<i&&(i=y),p<f&&(f=p),y>s&&(s=y),p>h&&(h=p)}c=Math.max(s-i,h-f),c=c!==0?32767/c:0}for(st(o,l,i,f,c);$.length;)st($.pop(),l,i,f,c);return l}function gt(t,n,e,r,x){let o=null,l=it(t,n,e,r);if(E+=x?Math.abs(l):-Math.abs(l),x===l>0)for(let i=n;i<e;i+=r)o=ht(i/r|0,t[i],t[i+1],o);else for(let i=e-r;i>=n;i-=r)o=ht(i/r|0,t[i],t[i+1],o);return o&&C(o,o.next)&&(j(o),o=o.next),o}function B(t,n=t){let e=n===t,r=t,x;do x=!1,r!==r.next&&(P.size===0||!P.has(r))&&(C(r,r.next)||g(r.prev,r,r.next)===0)?((e||r===n)&&(n=r.prev),q=!0,j(r),r=r.prev,x=!0):(e||r!==n)&&(r=r.next,x=!e);while(x||r!==n);return n}function st(t,n,e,r,x){x&&Dt(t,e,r,x);let o=t,l=!1,i=x?Bt(t):!1,f=0;for(;t.prev!==t.next;){let c=t.prev,s=t.next,h=g(c,t,s);if(h<0&&(i||(x?Lt(t,e,r,x):Ht(t)))){n.push(c.i,t.i,s.i),f-=h,j(t),t=s,o=s;continue}if(i=!1,t=s,t===o){if(q=!1,t=B(t),q){o=t;continue}if(!l){t=St(t,n),o=t,l=!0;continue}Ut(t);break}}X+=f}function Bt(t){let n=t;do{if(g(n.prev,n,n.next)>=0)return!1;n=n.next}while(n!==t);return!0}function Ht(t){let n=t.prev,e=t,r=t.next,x=n.x,o=e.x,l=r.x,i=n.y,f=e.y,c=r.y,s=Math.min(x,o,l),h=Math.min(i,f,c),u=Math.max(x,o,l),y=Math.max(i,f,c),p=r.next;for(;p!==n;){if(p.x>=s&&p.x<=u&&p.y>=h&&p.y<=y&&!(x===p.x&&i===p.y)&&G(x,i,o,f,l,c,p.x,p.y)&&g(p.prev,p,p.next)>=0)return!1;p=p.next}return!0}function Lt(t,n,e,r){let x=t.prev,o=t,l=t.next,i=x.x,f=o.x,c=l.x,s=x.y,h=o.y,u=l.y,y=Math.min(i,f,c),p=Math.min(s,h,u),v=Math.max(i,f,c),Z=Math.max(s,h,u),b=et(y,p,n,e,r),S=et(v,Z,n,e,r),M=t.prevZ;for(;M&&M.z>=b;){if(M.x>=y&&M.x<=v&&M.y>=p&&M.y<=Z&&M!==l&&!(i===M.x&&s===M.y)&&G(i,s,f,h,c,u,M.x,M.y)&&g(M.prev,M,M.next)>=0)return!1;M=M.prevZ}let A=t.nextZ;for(;A&&A.z<=S;){if(A.x>=y&&A.x<=v&&A.y>=p&&A.y<=Z&&A!==l&&!(i===A.x&&s===A.y)&&G(i,s,f,h,c,u,A.x,A.y)&&g(A.prev,A,A.next)>=0)return!1;A=A.nextZ}return!0}function St(t,n){let e=t,r=!1;do{let x=e.prev,o=e.next.next;At(x,e,e.next,o,!1)&&O(x,o)&&O(o,x)&&(n.push(x.i,e.i,o.i),X+=Math.abs(g(x,e,o)),j(e),j(e.next),e=t=o,r=!0),e=e.next}while(e!==t);return r?B(e):e}function Ut(t){let n=t;do{let e=n.next.next;for(;e!==n.prev;){if(n.i!==e.i&&It(n,e)){let r=mt(n,e);n=B(n,n.next),r=B(r,r.next),$.push(r,n);return}e=e.next}n=n.next}while(n!==t)}var d=!1;function Yt(t,n,e,r){let x=[];for(let o=0,l=n.length;o<l;o++){let i=n[o]*r,f=o<l-1?n[o+1]*r:t.length,c=gt(t,i,f,r,!1);c===c.next&&P.add(c),x.push(Tt(c))}x.sort(Et),Xt(t.length/r,n.length),Mt(e,e),d=!0;for(let o=0;o<x.length;o++)e=Pt(x[o],e);return d=!1,B(e)}function Et(t,n){return t.x-n.x||t.y-n.y||(t.next.y-t.y)/(t.next.x-t.x)-(n.next.y-n.y)/(n.next.x-n.x)}function Pt(t,n){let e=Ot(t,n);if(!e)return n;let r=mt(e,t),x=r.next;Mt(e,x.next),B(r.prev,r);let o=e.prev;return g(o,e,t)===0&&(o.x-e.x)*(t.x-e.x)+(o.y-e.y)*(t.y-e.y)<0?e:B(e,e.next)}var wt=16,w=new Float64Array(0),V=0,tt=[],nt=[];function Xt(t,n){let e=Math.ceil((t+2*n)/wt)+n+2;w.length<e*4&&(w=new Float64Array(e*4)),V=0}function Mt(t,n){let e=t;do{let r=V++;tt[r]=e;let x=e.x,o=e.y,l=e.x,i=e.y,f=0;do{let s=e.next;e.z=r,s.x<x&&(x=s.x),s.x>l&&(l=s.x),s.y<o&&(o=s.y),s.y>i&&(i=s.y),e=s}while(++f<wt&&e!==n);nt[r]=e;let c=r*4;w[c]=x,w[c+1]=o,w[c+2]=l,w[c+3]=i}while(e!==n)}function Ct(t,n){let e=t.z*4;n.x<w[e]&&(w[e]=n.x),n.y<w[e+1]&&(w[e+1]=n.y),n.x>w[e+2]&&(w[e+2]=n.x),n.y>w[e+3]&&(w[e+3]=n.y)}function ut(t){let n=nt[t];for(;n.prev.next!==n;)n=n.next;return nt[t]=n,n}function yt(t){let n=tt[t];for(;n.prev.next!==n;)n=n.next;return tt[t]=n,n}function Ot(t,n){let e=n,r=t.x,x=t.y,o=-1/0,l;if(C(t,e))return e;for(let u=0,y=0;u<V;u++,y+=4){if(x<w[y+1]||x>w[y+3]||w[y]>r||w[y+2]<=o)continue;let p=ut(u);e=yt(u);do{if(C(t,e.next))return e.next;if(x<=e.y&&x>=e.next.y&&e.next.y!==e.y){let v=e.x+(x-e.y)*(e.next.x-e.x)/(e.next.y-e.y);if(v<=r&&v>o&&(o=v,l=e.x<e.next.x?e:e.next,v===r))return l}e=e.next}while(e!==p)}if(!l)return null;let i=l.x,f=l.y,c=Math.min(x,f),s=Math.max(x,f),h=1/0;for(let u=0,y=0;u<V;u++,y+=4){if(w[y+2]<i||w[y]>r||w[y+3]<c||w[y+1]>s)continue;let p=ut(u);e=yt(u);do{if(r>=e.x&&e.x>=i&&r!==e.x&&G(x<f?r:o,x,i,f,x<f?o:r,x,e.x,e.y)){let v=Math.abs(x-e.y)/(r-e.x);(O(e,t)||e.y===x&&e.next.y===x&&e.next.x>r)&&(v<h||v===h&&(e.x>l.x||e.x===l.x&&jt(l,e)))&&(l=e,h=v)}e=e.next}while(e!==p)}return l}function jt(t,n){return g(t.prev,t,n.prev)<0&&g(n.next,t,t.next)<0}var a=[],H=[],z=new Uint32Array(0),U=new Uint32Array(0),Y=new Uint32Array(256);function Dt(t,n,e,r){let x=t,o=0;do x.z=et(x.x,x.y,n,e,r),a[o++]=x,x=x.next;while(x!==t);Nt(o);let l=null;for(let i=0;i<o;i++){let f=a[i];f.prevZ=l,l&&(l.nextZ=f),l=f}l.nextZ=null,a.fill(null,0,o),H.fill(null,0,o)}function Nt(t){if(t<=32){for(let n=1;n<t;n++){let e=a[n],r=e.z,x=n-1;for(;x>=0&&a[x].z>r;)a[x+1]=a[x],x--;a[x+1]=e}return}z.length<t&&(z=new Uint32Array(t),U=new Uint32Array(t),H=new Array(t));for(let n=0;n<t;n++)z[n]=a[n].z;T(t,a,z,H,U,0),T(t,H,U,a,z,8),T(t,a,z,H,U,16),T(t,H,U,a,z,24)}function T(t,n,e,r,x,o){Y.fill(0);for(let i=0;i<t;i++)Y[e[i]>>>o&255]++;let l=0;for(let i=0;i<256;i++){let f=Y[i];Y[i]=l,l+=f}for(let i=0;i<t;i++){let f=e[i],c=Y[f>>>o&255]++;r[c]=n[i],x[c]=f}}function et(t,n,e,r,x){return t=(t-e)*x|0,n=(n-r)*x|0,t=(t|t<<8)&16711935,t=(t|t<<4)&252645135,t=(t|t<<2)&858993459,t=(t|t<<1)&1431655765,n=(n|n<<8)&16711935,n=(n|n<<4)&252645135,n=(n|n<<2)&858993459,n=(n|n<<1)&1431655765,t|n<<1}function Tt(t){let n=t,e=t;do(n.x<e.x||n.x===e.x&&n.y<e.y)&&(e=n),n=n.next;while(n!==t);return e}function G(t,n,e,r,x,o,l,i){return(x-l)*(n-i)>=(t-l)*(o-i)&&(t-l)*(r-i)>=(e-l)*(n-i)&&(e-l)*(o-i)>=(x-l)*(r-i)}function It(t,n){let e=C(t,n)&&g(t.prev,t,t.next)>0&&g(n.prev,n,n.next)>0;return t.next.i!==n.i&&(e||O(t,n)&&O(n,t)&&(g(t.prev,t,n.prev)!==0||g(t,n.prev,n)!==0))&&!Kt(t,n)&&(e||Rt(t,n))}function g(t,n,e){return(n.y-t.y)*(e.x-n.x)-(n.x-t.x)*(e.y-n.y)}function C(t,n){return t.x===n.x&&t.y===n.y}function At(t,n,e,r,x=!0){let o=g(t,n,e),l=g(t,n,r),i=g(e,r,t),f=g(e,r,n);return(o>0&&l<0||o<0&&l>0)&&(i>0&&f<0||i<0&&f>0)?!0:x?!!(o===0&&I(t,e,n)||l===0&&I(t,r,n)||i===0&&I(e,t,r)||f===0&&I(e,n,r)):!1}function I(t,n,e){return n.x<=Math.max(t.x,e.x)&&n.x>=Math.min(t.x,e.x)&&n.y<=Math.max(t.y,e.y)&&n.y>=Math.min(t.y,e.y)}function Kt(t,n){let e=Math.min(t.x,n.x),r=Math.max(t.x,n.x),x=Math.min(t.y,n.y),o=Math.max(t.y,n.y),l=t;do{let i=l.next;if(l.x>r&&i.x>r||l.x<e&&i.x<e||l.y>o&&i.y>o||l.y<x&&i.y<x){l=i;continue}if(l.i!==t.i&&i.i!==t.i&&l.i!==n.i&&i.i!==n.i&&At(l,i,t,n))return!0;l=i}while(l!==t);return!1}function O(t,n){return g(t.prev,t,t.next)<0?g(t,n,t.next)>=0&&g(t,t.prev,n)>=0:g(t,n,t.prev)<0||g(t,t.next,n)<0}function Rt(t,n){let e=t,r=!1,x=(t.x+n.x)/2,o=(t.y+n.y)/2;do{let l=e.next;e.y>o!=l.y>o&&x<(l.x-e.x)*(o-e.y)/(l.y-e.y)+e.x&&(r=!r),e=l}while(e!==t);return r}function mt(t,n){let e=rt(t.i,t.x,t.y),r=rt(n.i,n.x,n.y),x=t.next,o=n.prev;return t.next=n,n.prev=t,e.next=x,x.prev=e,r.next=e,e.prev=r,o.next=r,r.prev=o,r}function ht(t,n,e,r){let x=rt(t,n,e);return r?(x.next=r.next,x.prev=r,r.next.prev=x,r.next=x):(x.prev=x,x.next=x),x}function j(t){t.next.prev=t.prev,t.prev.next=t.next,t.prevZ&&(t.prevZ.nextZ=t.nextZ),t.nextZ&&(t.nextZ.prevZ=t.prevZ),d&&Ct(t.prev,t.next)}function rt(t,n,e){return{i:t,x:n,y:e,prev:null,next:null,z:0,prevZ:null,nextZ:null}}function Vt(t,n,e,r){let x=n&&n.length,o=x?n[0]*e:t.length,l=Math.abs(it(t,0,o,e));if(x)for(let f=0,c=n.length;f<c;f++){let s=n[f]*e,h=f<c-1?n[f+1]*e:t.length;l-=Math.abs(it(t,s,h,e))}let i=0;for(let f=0;f<r.length;f+=3){let c=r[f]*e,s=r[f+1]*e,h=r[f+2]*e;i+=Math.abs((t[c]-t[h])*(t[s+1]-t[c+1])-(t[c]-t[s])*(t[h+1]-t[c+1]))}if(i===0){let f=0;for(let c=0;c<t.length;c+=e)f=Math.max(f,Math.abs(t[c]),Math.abs(t[c+1]));return Math.abs(l)<=t.length*f*f*Number.EPSILON?0:1}return Math.abs((i-l)/l)}function Gt(){return X===E?0:Math.abs((X-E)/E)}function it(t,n,e,r){let x=t[n+1],o=0;for(let l=n,i=e-r;l<e;l+=r)o+=(t[i]-t[l])*(t[l+1]-x+(t[i+1]-x)),i=l;return o}function Jt(t){let n=[],e=[],r=t[0][0].length,x=0;for(let o of t){for(let l of o)for(let i=0;i<r;i++)n.push(l[i]);x&&o.length&&e.push(x),x+=o.length}return{vertices:n,holes:e,dimensions:r}}var k,m,L,R,F,xt=0,K=0;function Qt(t,n,e=2){let r=t,x=r.length;if(x<6)return;let o=!1;for(let i=0,f=0;f===0&&i<x;i+=3){let c=r[i]*e,s=r[i+1]*e,h=r[i+2]*e;f=_(n[c],n[c+1],n[s],n[s+1],n[h],n[h+1]),o=f<0}_t(x),K++,m.fill(-1,0,x);let l=0;for(let i=0;i<x;i++){let f=r[i],c=r[pt(i)],s=f<c?f:c,h=f<c?c:f,u=(Math.imul(s,2654435761)^Math.imul(h,2246822507))&xt;for(;R[u]===K;){let y=L[u];if(y!==-1){let p=r[y],v=r[pt(y)];if(p===s&&v===h||p===h&&v===s){m[i]=y,m[y]=i,L[u]=-1,F[y]=1,k[l++]=y;break}}u=u+1&xt}R[u]!==K&&(L[u]=i,R[u]=K)}for(;l>0;){let i=k[--l];F[i]=0;let f=m[i];if(f===-1)continue;let c=i-i%3,s=f-f%3,h=c+(i+2)%3,u=c+(i+1)%3,y=s+(f+2)%3,p=s+(f+1)%3,v=r[h],Z=r[o?u:i],b=r[o?i:u],S=r[y],M=n[v*e],A=n[v*e+1],ot=n[Z*e],lt=n[Z*e+1],ft=n[b*e],ct=n[b*e+1],J=n[S*e],Q=n[S*e+1];if(!Wt(M,A,ot,lt,ft,ct,J,Q)&&_(M,A,ot,lt,J,Q)>0&&_(M,A,J,Q,ft,ct)>0){r[i]=S,r[f]=v;let D=m[y],N=m[h];m[i]=D,D!==-1&&(m[D]=i),m[f]=N,N!==-1&&(m[N]=f),m[h]=y,m[y]=h,D!==-1&&F[i]===0&&(F[i]=1,k[l++]=i),N!==-1&&F[f]===0&&(F[f]=1,k[l++]=f),m[u]!==-1&&F[u]===0&&(F[u]=1,k[l++]=u),m[p]!==-1&&F[p]===0&&(F[p]=1,k[l++]=p)}}}function _(t,n,e,r,x,o){return(e-t)*(o-n)-(r-n)*(x-t)}function Wt(t,n,e,r,x,o,l,i){let f=t-l,c=n-i,s=e-l,h=r-i,u=x-l,y=o-i,p=f*f+c*c,v=s*s+h*h,Z=u*u+y*y,b=p+v+Z;return f*(h*Z-v*y)-c*(s*Z-v*u)+p*(s*y-h*u)<=1e-13*b*b}function pt(t){return t-t%3+(t+1)%3}function _t(t){(!k||k.length<t)&&(k=new Int32Array(t)),(!m||m.length<t)&&(m=new Int32Array(t)),(!F||F.length<t)&&(F=new Uint8Array(t));let n=1;for(;n<t*4;)n<<=1;(!L||L.length<n)&&(L=new Int32Array(n),R=new Uint32Array(n)),xt=n-1}return zt($t);})();
  const triangulate = (flat, holes) => (__ec.default || __ec)(flat, holes && holes.length ? holes : null, 2);

  let cfg = { vector: null, winter: 0 };
  let overlays = [], overlayData = new Map();
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const CPU = { willReadFrequently: true }; // paint here, not on the graphics card, which is busy with the 3D view

  class LRU {
    constructor(n) { this.n = n; this.m = new Map(); }
    get(k) { const v = this.m.get(k); if (v !== undefined) { this.m.delete(k); this.m.set(k, v); } return v; }
    set(k, v) { this.m.set(k, v); while (this.m.size > this.n) this.m.delete(this.m.keys().next().value); return v; }
    del(k) { this.m.delete(k); }
  }
  const memo = (cache, key, make) => {
    let p = cache.get(key);
    if (p === undefined) { p = make(); cache.set(key, p); p.catch(() => cache.del(key)); }
    return p;
  };

  async function get(url, tries = 3, ms = 25000) {
    for (let a = 0; ; a++) {
      const ac = new AbortController(), to = setTimeout(() => ac.abort(), ms);
      try {
        const r = await fetch(url, cfg.page ? { signal: ac.signal, referrer: cfg.page } : { signal: ac.signal });
        if (r.ok) return r;
        if (r.status !== 429 && r.status < 500) return null;
        throw new Error('HTTP ' + r.status);
      } catch (e) {
        if (a >= tries - 1) throw e;
        await sleep(500 * (a + 1) * (a + 1));
      } finally { clearTimeout(to); }
    }
  }

  /* ------------------------------------------------------------------ vector tiles */
  const td = new TextDecoder();
  function readTile(ab) {
    const b = new Uint8Array(ab), dv = new DataView(ab);
    let p = 0;
    const vi = () => {
      let r = 0, s = 0, c;
      do { c = b[p++]; r |= (c & 127) << s; s += 7; } while (c & 128 && s < 28);
      if (c & 128) { r >>>= 0; let m = 268435456; do { c = b[p++]; r += (c & 127) * m; m *= 128; } while (c & 128); return r; }
      return r;
    };
    const skip = w => { if (w === 0) vi(); else if (w === 1) p += 8; else if (w === 2) { const n = vi(); p += n; } else if (w === 5) p += 4; };
    const str = () => { const n = vi(), s = td.decode(b.subarray(p, p + n)); p += n; return s; };
    const value = end => {
      let v = null;
      while (p < end) {
        const k = vi(), f = k >> 3;
        if (f === 1) v = str(); else if (f === 2) { v = dv.getFloat32(p, true); p += 4; } else if (f === 3) { v = dv.getFloat64(p, true); p += 8; }
        else if (f === 4 || f === 5) v = vi(); else if (f === 6) { const z = vi(); v = z % 2 ? -(z + 1) / 2 : z / 2; } else if (f === 7) v = !!vi(); else skip(k & 7);
      }
      return v;
    };
    const geom = f => {
      if (f.g) return f.g;
      p = f.s;
      let x = 0, y = 0, cmd = 0, n = 0, r = null;
      const rings = [];
      while (p < f.e) {
        if (n === 0) { const c = vi(); cmd = c & 7; n = c >> 3; if (n === 0) continue; }
        n--;
        if (cmd === 7) { if (r) r.push(r[0], r[1]); continue; }
        let v = vi(); x += (v >> 1) ^ -(v & 1);
        v = vi(); y += (v >> 1) ^ -(v & 1);
        if (cmd === 1) { r = []; rings.push(r); }
        r.push(x, y);
      }
      // map tiles merge many shapes into one feature: split them, each with its own box, so far ones are skipped cheaply
      const parts = f.type === 3 ? polygons(rings) : f.type === 2 ? rings.map(q => [q]) : [rings];
      for (const q of parts) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const a of f.type === 3 ? [q[0]] : q) for (let i = 0; i < a.length; i += 2) { const u = a[i], v = a[i + 1]; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; } q.box = [x0, y0, x1, y1]; }
      return (f.g = parts);
    };
    const layers = {};
    while (p < b.length) {
      const t = vi();
      if (t >> 3 !== 3) { skip(t & 7); continue; }
      const end = vi() + p, keys = [], vals = [], raw = [];
      let name = '', extent = 4096;
      while (p < end) {
        const k = vi(), f = k >> 3;
        if (f === 1) name = str(); else if (f === 2) { const n = vi(); raw.push(p, p + n); p += n; } else if (f === 3) keys.push(str());
        else if (f === 4) { const n = vi(); vals.push(value(p + n)); } else if (f === 5) extent = vi(); else skip(k & 7);
      }
      const feats = [];
      for (let i = 0; i < raw.length; i += 2) {
        p = raw[i];
        const f = { type: 0, p: {}, s: 0, e: 0, g: null };
        while (p < raw[i + 1]) {
          const k = vi(), n = k >> 3;
          if (n === 2) { const e = vi() + p; while (p < e) { const a = vi(), c = vi(); f.p[keys[a]] = vals[c]; } }
          else if (n === 3) f.type = vi(); else if (n === 4) { const m = vi(); f.s = p; f.e = p + m; p += m; } else skip(k & 7);
        }
        feats.push(f);
      }
      layers[name] = { extent, feats };
      p = end;
    }
    return { layers, geom };
  }
  const EMPTY = { layers: {}, geom: () => [] }, SEA = { layers: {}, geom: () => [], sea: true };

  const vecCache = new LRU(36), xvecCache = new LRU(30);
  const vector = (z, x, y) => memo(vecCache, z + '/' + x + '/' + y, async () => {
    const r = await get(cfg.vector.replace('{z}', z).replace('{x}', x).replace('{y}', y));
    return r ? readTile(await r.arrayBuffer()) : SEA; // no tile at all means open water
  });

  /* ------------------------------------------------------------------ terrain heights
     Heights are packed in image colours. Some browsers (Brave, Firefox) add noise when a page
     reads pixels back from a canvas, which turns into 256 m spikes, so read the decoded frame
     directly, and if that is missing, unpack PNG files by hand. Never trust a canvas here. */
  async function pixels(bmp) {
    const f = new VideoFrame(bmp, { timestamp: 0 });
    try {
      const fmt = f.format;
      if (!/^(RGB|BGR)/.test(fmt || '')) throw new Error('format');
      const out = new Uint8Array(f.allocationSize()), lay = await f.copyTo(out);
      return { d: out, stride: lay[0].stride, off: lay[0].offset, r: fmt[0] === 'R' ? 0 : 2, w: f.codedWidth, h: f.codedHeight };
    } finally { f.close(); }
  }
  async function unpackPng(ab) {
    const b = new Uint8Array(ab), dv = new DataView(ab);
    let p = 8, w = 0, h = 0, ct = 2; const parts = [];
    while (p < b.length) {
      const n = dv.getUint32(p), t = td.decode(b.subarray(p + 4, p + 8));
      if (t === 'IHDR') { w = dv.getUint32(p + 8); h = dv.getUint32(p + 12); ct = b[p + 17]; } else if (t === 'IDAT') parts.push(b.subarray(p + 8, p + 8 + n)); else if (t === 'IEND') break;
      p += 12 + n;
    }
    const raw = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    const bpp = ct === 6 ? 4 : 3, st = w * bpp, out = new Uint8Array(st * h);
    for (let y = 0, i = 0; y < h; y++) {
      const ft = raw[i++], o = y * st;
      for (let x = 0; x < st; x++, i++) {
        const a = x >= bpp ? out[o + x - bpp] : 0, u = y ? out[o + x - st] : 0, c = x >= bpp && y ? out[o + x - st - bpp] : 0;
        let v = raw[i];
        if (ft === 1) v += a; else if (ft === 2) v += u; else if (ft === 3) v += (a + u) >> 1;
        else if (ft === 4) { const q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? u : c; }
        out[o + x] = v;
      }
    }
    return { d: out, stride: st, off: 0, r: 0, w, h, bpp };
  }
  const demCache = new LRU(48);
  const canFrame = typeof VideoFrame === 'function';
  const demTile = (z, x, y) => memo(demCache, z + '/' + x + '/' + y, async () => {
    let px = null;
    if (canFrame) {
      const r = await get(`https://tiles.mapterhorn.com/${z}/${x}/${y}.webp`).catch(() => null);
      if (r) { try { px = await pixels(await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })); } catch (e) { px = null; } }
      else if (z > 12) return null; // finer heights exist only for some countries
    }
    if (!px) {
      const r = await get(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`).catch(() => null);
      if (!r) return null;
      px = await unpackPng(await r.arrayBuffer());
    }
    const n = px.w, h = new Float32Array(n * n), bpp = px.bpp || 4, ri = px.r, bi = 2 - px.r;
    for (let j = 0, k = 0; j < n; j++) for (let i = 0, q = px.off + j * px.stride; i < n; i++, q += bpp, k++) h[k] = Math.max(-430, px.d[q + ri] * 256 + px.d[q + 1] + px.d[q + bi] / 256 - 32768);
    return { z, x, y, n, h };
  });
  const FLAT = { z: 0, x: 0, y: 0, n: 2, h: new Float32Array(4) };
  async function dem(z, x, y) {
    let dz = Math.min(14, Math.max(0, z - 1));
    for (; dz >= 0; dz = dz > 12 ? dz - 1 : dz - 2) {
      const k = 2 ** (z - dz), t = await demTile(dz, Math.floor(x / k), Math.floor(y / k));
      if (t) return t;
    }
    return FLAT;
  }
  /* bilinear height at fractional tile position (in units of whole tiles at the height tile's zoom) */
  function hAt(D, mx, my) {
    const n = D.n, s = 2 ** D.z;
    let fx = (mx * s - D.x) * n - 0.5, fy = (my * s - D.y) * n - 0.5;
    fx = fx < 0 ? 0 : fx > n - 1.001 ? n - 1.001 : fx; fy = fy < 0 ? 0 : fy > n - 1.001 ? n - 1.001 : fy;
    const x = fx | 0, y = fy | 0, u = fx - x, v = fy - y, i = y * n + x, h = D.h;
    return (h[i] * (1 - u) + h[i + 1] * u) * (1 - v) + (h[i + n] * (1 - u) + h[i + n + 1] * u) * v;
  }

  /* ------------------------------------------------------------------ small geometry helpers */
  const latOf = my => Math.atan(Math.sinh(PI * (1 - 2 * my)));
  /* local metres (x east, y up, z south) around a tile centre, from mercator position + height */
  function local(z, x, y) {
    const s = 2 ** z, lon0 = ((x + 0.5) / s) * 2 * PI, lat0 = latOf((y + 0.5) / s), s0 = Math.sin(lat0), c0 = Math.cos(lat0);
    return (mx, my, h, out, o) => {
      const la = latOf(my), dl = mx * 2 * PI - lon0, sl = Math.sin(la), cl = Math.cos(la), cd = Math.cos(dl), r = R + h;
      out[o] = r * cl * Math.sin(dl);
      out[o + 1] = r * (sl * s0 + cl * c0 * cd) - R;
      out[o + 2] = -r * (sl * c0 - cl * s0 * cd);
    };
  }
  const area2 = r => { let a = 0; for (let i = 0, n = r.length - 2; i < n; i += 2) a += r[i] * r[i + 3] - r[i + 2] * r[i + 1]; return a; };
  /* group rings into [outer, hole, hole...] */
  function polygons(rings) {
    const out = [];
    for (const r of rings) { if (r.length < 8) continue; const a = area2(r); if (a > 0) out.push([r]); else if (a < 0 && out.length) out[out.length - 1].push(r); }
    return out;
  }
  const hash = (a, b) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }

  /* ------------------------------------------------------------------ painting the ground */
  const mix = (a, b, t) => { const p = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const season = (summer, winter) => mix(summer, winter, cfg.winter);
  const COVER = () => ({
    land: season('#8f9566', '#8d8a6c'), urban: season('#98967f', '#959082'), grass: season('#6f8f45', '#84894f'), wood: season('#47663a', '#5d5a43'), farmland: season('#a5a462', '#918661'),
    wetland: '#6f8560', sand: '#d3c18f', ice: '#e9f1f3', rock: '#948b80', scrub: season('#68824a', '#7a7752'), garden: season('#76934d', '#858a56'),
  });
  const LANDUSE = {
    residential: '#99957f', commercial: '#a19c90', retail: '#a39c8f', industrial: '#97938a', railway: '#8b8276', school: '#a9a184', kindergarten: '#aba285', university: '#a49d86', college: '#a49d86', hospital: '#aba394',
    cemetery: '#74875a', military: '#8c8b6a', pitch: '#6d9650', track: '#b0664a', playground: '#b9a476', stadium: '#8fa06b', quarry: '#a3968a', garages: '#96928a', dam: '#a5a29b', theme_park: '#93a067', zoo: '#7f9658', library: '#a49d86', bus_station: '#8f8d88',
  };
  /* class: [width in metres, colour, painted centre line, lit at night 0-1, first zoom] */
  const ROAD = {
    motorway: [12, '#7d7c7b', 1, 0.45, 5], trunk: [10.5, '#7f7e7c', 1, 0.8, 7], primary: [10, '#817f7d', 1, 1, 8], secondary: [8.8, '#83817e', 1, 0.95, 9], tertiary: [7.6, '#858380', 1, 0.85, 11],
    minor: [6.4, '#888681', 0, 0.62, 12], busway: [6.5, '#827f7c', 0, 0.8, 13], service: [3.8, '#918e87', 0, 0.22, 13], raceway: [9, '#7d7c7b', 0, 0, 13], track: [2.4, '#a8966f', 0, 0, 13], path: [1.7, '#beb092', 0, 0.1, 13],
  };

  const pathOf = (ctx, rings, close) => {
    for (const r of rings) { ctx.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) ctx.lineTo(r[i], r[i + 1]); if (close) ctx.closePath(); }
  };
  /* map one parent vector tile onto a canvas showing tile z/x/y */
  function aim(ctx, C, z, x, y, sz, extent) {
    const k = 2 ** (z - sz), px = Math.floor(x / k), py = Math.floor(y / k), s = (C * k) / extent;
    ctx.setTransform(s, 0, 0, s, -(x - px * k) * C, -(y - py * k) * C);
    const u = extent / k, x0 = (x - px * k) * u, y0 = (y - py * k) * u;
    return { view: [x0 - u * 0.06, y0 - u * 0.06, x0 + u * 1.06, y0 + u * 1.06], px: 1 / s, m: extent / ((2 * PI * R * Math.cos(latOf((py + 0.5) / 2 ** sz))) / 2 ** sz) };
  }
  const hit = (a, b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];

  /* which 1/32ths of a z14 tile are built up: decides pavements and street lighting */
  function urbanGrid(T) {
    if (T.urban) return T.urban;
    const g = new Float32Array(1024), L = T.layers.building;
    if (L) for (const f of L.feats) for (const [r] of T.geom(f)) { const i = Math.floor((r[0] / L.extent) * 32), j = Math.floor((r[1] / L.extent) * 32); if (i >= 0 && j >= 0 && i < 32 && j < 32) g[j * 32 + i]++; }
    const s = new Float32Array(1024);
    for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { let t = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const q = i + a, w = j + b; if (q >= 0 && w >= 0 && q < 32 && w < 32) t += g[w * 32 + q]; } s[j * 32 + i] = Math.min(1, t / 7); }
    return (T.urban = s);
  }
  function urbanWash(T, hex) { // soft version of the same grid, for the ground colour
    if (T.wash) return T.wash;
    const g = urbanGrid(T), c = new OffscreenCanvas(32, 32), x = c.getContext('2d', CPU), d = x.createImageData(32, 32), v = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16));
    for (let i = 0; i < 1024; i++) { d.data[i * 4] = v[0]; d.data[i * 4 + 1] = v[1]; d.data[i * 4 + 2] = v[2]; d.data[i * 4 + 3] = g[i] * 195; }
    x.putImageData(d, 0, 0); return (T.wash = c);
  }
  const urbanAt = (T, r, ext) => { if (!T.layers.building) return 0.6; const g = urbanGrid(T), m = (r.length >> 2) * 2; const i = Math.min(31, Math.max(0, Math.floor((r[m] / ext) * 32))), j = Math.min(31, Math.max(0, Math.floor((r[m + 1] / ext) * 32))); return g[j * 32 + i]; };

  function paintGround(ctx, C, z, x, y, sz, T, under) {
    const c = COVER(), L = T.layers;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = T.sea ? '#27434e' : c.land; ctx.fillRect(0, 0, C, C);
    if (under && !T.sea) { ctx.globalAlpha = under.a; ctx.drawImage(under.c, 0, 0, C, C); ctx.globalAlpha = 1; } // bare land takes the colours a satellite saw: sand, rock, red earth. Whatever the map knows of is drawn over it
    ctx.lineJoin = ctx.lineCap = 'round';
    const each = (name, fn) => { const l = L[name]; if (!l) return; const a = aim(ctx, C, z, x, y, sz, l.extent); for (const f of l.feats) for (const g of T.geom(f)) if (hit(g.box, a.view)) fn(f, g, a, l); };
    const fill = (g, col) => { ctx.fillStyle = col; ctx.beginPath(); pathOf(ctx, g, true); ctx.fill(); };

    if (sz === 14 && L.building) { // warmer ground between houses
      aim(ctx, C, z, x, y, sz, 32); ctx.imageSmoothingEnabled = true; ctx.drawImage(urbanWash(T, c.urban), 0, 0, 32, 32);
    }
    each('landcover', (f, g) => { const k = f.p.class, s = f.p.subclass; if (under && (k === 'rock' || k === 'sand')) ctx.globalAlpha = 0.3; // the map only knows that it is rock or sand; the satellite knows which colour
      fill(g, s === 'garden' || s === 'park' || s === 'village_green' || s === 'flowerbed' ? c.garden : s === 'scrub' || s === 'heath' || s === 'shrubbery' ? c.scrub : c[k] || c.grass); ctx.globalAlpha = 1; });
    each('landuse', (f, g) => { const col = LANDUSE[f.p.class]; if (col && f.type === 3) { ctx.globalAlpha = /residential|commercial|retail|industrial|military|railway/.test(f.p.class) ? 0.55 : 0.92; fill(g, col); ctx.globalAlpha = 1; } });
    if (z >= 15) { // soft contact shadow under buildings
      const s = C / (((2 * PI * R * Math.cos(latOf((y + 0.5) / 2 ** z))) / 2 ** z));
      ctx.beginPath(); each('building', (f, g) => { if (!f.p.hide_3d) pathOf(ctx, g, true); });
      ctx.shadowColor = 'rgba(20,18,14,.6)'; ctx.shadowBlur = 5 * s; ctx.fillStyle = '#6b665d'; ctx.fill(); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    } else if (z >= 13) each('building', (f, g) => { ctx.globalAlpha = 0.8; fill(g, '#a08f7f'); ctx.globalAlpha = 1; });
    each('water', (f, g) => { if (f.p.brunnel !== 'tunnel') fill(g, '#27434e'); });
    each('waterway', (f, g, a) => { if (f.p.brunnel === 'tunnel') return; ctx.strokeStyle = '#2f4f59'; ctx.lineWidth = Math.max(({ river: 14, canal: 8, stream: 2.2, drain: 1.5, ditch: 1.2 }[f.p.class] || 2) * a.m, 0.9 * a.px); ctx.beginPath(); pathOf(ctx, g); ctx.stroke(); });
    each('aeroway', (f, g, a) => { if (f.type === 3) fill(g, '#8b8a86'); else if (f.type === 2) { ctx.strokeStyle = '#6f6e6c'; ctx.lineWidth = (f.p.class === 'runway' ? 45 : 18) * a.m; ctx.lineCap = 'butt'; ctx.beginPath(); pathOf(ctx, g); ctx.stroke(); ctx.lineCap = 'round'; } });

    const roads = [];
    each('transportation', (f, g, a, l) => {
      if (f.p.brunnel === 'tunnel') return;
      const k = String(f.p.class).replace('_construction', '');
      if (f.type === 3) { if (/pedestrian|path|platform|pier/.test(k + f.p.subclass)) fill(g, '#ada596'); return; }
      if (f.type !== 2) return;
      if (/rail|transit/.test(k)) { roads.push([90 + (f.p.brunnel === 'bridge' ? 20 : 0), f, g, a, k, null, l]); return; }
      const r = ROAD[k]; if (!r || z < r[4]) return;
      roads.push([(f.p.brunnel === 'bridge' ? 50 : 0) + (f.p.layer || 0) * 12 + 14 + r[0] / 2, f, g, a, k, r, l]);
    });
    roads.sort((p, q) => p[0] - q[0]);
    const line = (g, w, col, a, dash) => { ctx.strokeStyle = col; ctx.lineWidth = w; if (dash) ctx.setLineDash(dash); ctx.beginPath(); pathOf(ctx, g); ctx.stroke(); if (dash) ctx.setLineDash([]); };
    const wide = (k, sub, r) => k === 'path' ? (sub === 'pedestrian' ? 4.6 : sub === 'cycleway' ? 2.4 : sub === 'platform' ? 3 : r[0]) : r[0];
    if (z >= 14) for (const [, f, g, a, k, r, l] of roads) { // pavements
      if (!r || r[0] < 5) continue;
      const u = urbanAt(T, g[0] || [0, 0], l.extent), bridge = f.p.brunnel === 'bridge';
      if (u > 0.25 || bridge) line(g, (r[0] * (f.p.ramp ? 0.6 : 1) + 4.2) * a.m, bridge ? '#aaa296' : '#a9a296', a);
    }
    for (const [, f, g, a, k, r] of roads) {
      if (!r) {
        if (k === 'rail') { line(g, Math.max(3.4 * a.m, 0.9 * a.px), '#7c7368', a); if (z >= 16) { ctx.lineCap = 'butt'; line(g, 2.5 * a.m, '#564e45', a, [0.28 * a.m, 0.42 * a.m]); line(g, 1.62 * a.m, '#a7a49d', a); line(g, 1.44 * a.m, '#6b6257', a); ctx.lineCap = 'round'; } }
        else if (z >= 15 && f.p.subclass !== 'subway') { line(g, 1.62 * a.m, '#4f4c49', a); line(g, 1.4 * a.m, '#85827d', a); }
        continue;
      }
      const w = wide(k, f.p.subclass, r) * (f.p.ramp ? 0.62 : 1);
      if (f.p.subclass === 'steps' && z >= 16) { ctx.lineCap = 'butt'; line(g, 2.4 * a.m, '#a49c8d', a); line(g, 2.4 * a.m, '#77716a', a, [0.12 * a.m, 0.34 * a.m]); ctx.lineCap = 'round'; continue; }
      const col = k === 'path' && /pedestrian|footway|steps|platform/.test(f.p.subclass) ? '#b0a897' : f.p.subclass === 'cycleway' ? '#a3705c' : r[1];
      line(g, Math.max(w * a.m, (r[0] > 7 ? 1.3 : 0.8) * a.px), col, a);
    }
    if (z >= 16) { ctx.lineCap = 'butt'; for (const [, f, g, a, , r] of roads) if (r && r[2] && !f.p.oneway && !f.p.ramp) line(g, 0.22 * a.m, 'rgba(236,233,224,.8)', a, [3 * a.m, 5.5 * a.m]); }
  }

  function paintNames(ctx, C, z, x, y, sz, T) {
    const l = T.layers.transportation_name; if (!l) return;
    const a = aim(ctx, C, z, x, y, sz, l.extent);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const f of l.feats) {
      const n = f.p.name; if (!n || f.type !== 2) continue;
      const g = T.geom(f), big = /primary|secondary|trunk|tertiary/.test(f.p.class), size = (big ? 5.2 : 3.9) * a.m, v = a.view, pad = 90 * a.m;
      ctx.font = `600 ${size}px "Sofia Sans", "Segoe UI", sans-serif`;
      const tw = ctx.measureText(n).width, step = Math.max(tw * 2.2, 170 * a.m);
      for (const part of g) {
        if (!hit(part.box, [v[0] - pad, v[1] - pad, v[2] + pad, v[3] + pad])) continue;
        const r = part[0]; let len = 0; for (let i = 2; i < r.length; i += 2) len += Math.hypot(r[i] - r[i - 2], r[i + 1] - r[i - 1]);
        if (len < tw * 1.05) continue;
        const count = Math.max(1, Math.floor(len / step)); let want = len / count / 2, acc = 0;
        for (let i = 2; i < r.length; i += 2) {
          const dx = r[i] - r[i - 2], dy = r[i + 1] - r[i - 1], d = Math.hypot(dx, dy); if (!d) continue;
          while (want <= acc + d) {
            const t = (want - acc) / d; let an = Math.atan2(dy, dx); if (an > PI / 2) an -= PI; if (an < -PI / 2) an += PI;
            ctx.save(); ctx.translate(r[i - 2] + dx * t, r[i - 1] + dy * t); ctx.rotate(an);
            ctx.lineWidth = size * 0.2; ctx.strokeStyle = 'rgba(30,28,26,.55)'; ctx.strokeText(n, 0, 0); ctx.fillStyle = '#fffdf4'; ctx.fillText(n, 0, 0);
            ctx.restore(); want += len / count;
          }
          acc += d;
        }
      }
    }
  }

  /* red: light spilling from streets after dark, green: water */
  function paintMask(ctx, C, z, x, y, sz, T) {
    const L = T.layers;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = T.sea ? '#0f0' : '#000'; ctx.fillRect(0, 0, C, C);
    ctx.lineJoin = ctx.lineCap = 'round';
    const each = (name, fn) => { const l = L[name]; if (!l) return; const a = aim(ctx, C, z, x, y, sz, l.extent); for (const f of l.feats) for (const g of T.geom(f)) if (hit(g.box, a.view)) fn(f, g, a, l); };
    ctx.globalCompositeOperation = 'lighter';
    if (z < 13) each('landuse', (f, g) => { if (f.p.class === 'residential') { ctx.fillStyle = z < 11 ? 'rgb(80,0,0)' : 'rgb(46,0,0)'; ctx.beginPath(); pathOf(ctx, g, true); ctx.fill(); } });
    each('transportation', (f, g, a, l) => {
      if (f.type !== 2 || f.p.brunnel === 'tunnel') return;
      const r = ROAD[f.p.class]; if (!r || !r[3] || z < r[4]) return;
      const u = sz === 14 ? urbanAt(T, g[0] || [0, 0], l.extent) : 0.7, v = r[3] * Math.min(1, u * 1.5 + (r[0] > 10 ? 0.12 : 0)); if (v < 0.06) return;
      for (const [w, k] of z >= 14 ? [[3.6, 0.16], [2, 0.26], [1, 0.42]] : [[2.4, 0.3], [1, 0.6]]) {
        ctx.strokeStyle = `rgb(${Math.round(255 * v * k)},0,0)`; ctx.lineWidth = Math.max(r[0] * w * a.m, w * 0.55 * a.px); ctx.beginPath(); pathOf(ctx, g); ctx.stroke();
      }
    });
    ctx.globalCompositeOperation = 'source-over';
    each('water', (f, g) => { if (f.p.brunnel === 'tunnel' || f.p.class === 'swimming_pool') return; ctx.fillStyle = '#0f0'; ctx.beginPath(); pathOf(ctx, g, true); ctx.fill(); });
    each('waterway', (f, g, a) => { if (f.p.brunnel === 'tunnel' || !/river|canal/.test(f.p.class)) return; ctx.strokeStyle = '#0f0'; ctx.lineWidth = (f.p.class === 'river' ? 12 : 7) * a.m; ctx.beginPath(); pathOf(ctx, g); ctx.stroke(); });
    if (z >= 14) each('transportation', (f, g, a) => { if (f.type !== 2 || f.p.brunnel !== 'bridge') return; const r = ROAD[f.p.class]; if (r) { ctx.strokeStyle = `rgb(${Math.round(190 * r[3])},0,0)`; ctx.lineWidth = (r[0] + 4) * a.m; ctx.beginPath(); pathOf(ctx, g); ctx.stroke(); } });
  }

  /* ------------------------------------------------------------------ layers draped on the ground */
  const imgCache = new LRU(170), HALF = 20037508.342789244;
  const inflight = new Map(); // per host, so slow public servers are not flooded
  async function gate(url, max, fn) {
    const h = url.split('/')[2]; let q = inflight.get(h); if (!q) inflight.set(h, (q = { n: 0, w: [] }));
    if (q.n >= max) await new Promise(r => q.w.push(r)); else q.n++;
    try { return await fn(); } finally { const nx = q.w.shift(); if (nx) nx(); else q.n--; }
  }
  function urlFor(o, z, x, y) {
    const s = (2 * HALF) / 2 ** z, x0 = -HALF + x * s, y1 = HALF - y * s;
    return o.url.replace('{z}', z).replace('{x}', x).replace('{y}', y).replace('{-y}', 2 ** z - 1 - y).replace('{s}', o.subs ? o.subs[(x + y) % o.subs.length] : '').replace('{bbox}', [x0, y1 - s, x0 + s, y1].join(','));
  }
  const image = (o, z, x, y) => {
    const u = urlFor(o, z, x, y);
    return memo(imgCache, u, () => gate(u, o.parallel || 6, async () => {
      const r = await get(u, 2, o.timeout || 25000); if (!r) return null;
      const b = await r.blob(); if (b.size < 60 || !/image/.test(b.type || 'image')) return null;
      return createImageBitmap(b).catch(() => null);
    })).catch(() => null);
  };
  async function drawRaster(ctx, C, o, z, x, y) {
    const s = o.size || 256, want = z + Math.round(Math.log2(512 / s)), oz = Math.min(o.max, Math.max(o.min || 0, want));
    if (oz - z > 2 || z < (o.from || 0)) return 0;
    if (oz <= z) {
      const k = 2 ** (z - oz), px = Math.floor(x / k), py = Math.floor(y / k), im = await image(o, oz, px, py); if (!im) return 0;
      const w = im.width / k; ctx.drawImage(im, (x - px * k) * w, (y - py * k) * w, w, w, 0, 0, C, C); return 1;
    }
    const k = 2 ** (oz - z), d = C / k, jobs = [];
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) jobs.push(image(o, oz, x * k + i, y * k + j).then(im => { if (im) ctx.drawImage(im, i * d, j * d, d, d); return !!im; }));
    return (await Promise.all(jobs)).some(Boolean) ? 1 : 0;
  }
  const passes = (p, w) => !w || w.every(([k, op, v]) => { const a = p[k]; return op === '=' ? a === v : op === '!=' ? a !== v : op === 'in' ? v.includes(a) : op === '>=' ? a >= v : op === '<' ? a < v : op === 'has' ? a !== undefined : op === 'from<=' ? a === undefined || a <= v : op === 'to>' ? a === undefined || a > v : true; });
  async function drawVector(ctx, C, o, z, x, y) {
    const sz = Math.min(o.max, z), k = 2 ** (z - sz); if (z < (o.from || 0)) return 0;
    const u = urlFor(o, sz, Math.floor(x / k), Math.floor(y / k));
    const T = await memo(xvecCache, u, () => gate(u, 6, async () => { const r = await get(u, 2).catch(() => null); return r ? readTile(await r.arrayBuffer()) : EMPTY; }));
    for (const s of o.style) {
      const l = T.layers[s.layer]; if (!l || z < (s.from || 0)) continue;
      const a = aim(ctx, C, z, x, y, sz, l.extent);
      for (const f of l.feats) {
        if (!passes(f.p, s.when)) continue;
        for (const g of T.geom(f)) {
        if (!hit(g.box, a.view)) continue;
        ctx.beginPath(); ctx.globalAlpha = s.alpha || 1;
        if (s.dot) { ctx.fillStyle = s.fill; for (const r of g) for (let i = 0; i < r.length; i += 2) { ctx.moveTo(r[i] + s.dot * a.px, r[i + 1]); ctx.arc(r[i], r[i + 1], s.dot * a.px, 0, 7); } ctx.fill(); continue; }
        pathOf(ctx, g, s.fill);
        if (s.fill) { ctx.fillStyle = s.fill; ctx.fill(); }
        if (s.line) { ctx.setLineDash(s.dash ? s.dash.map(d => d * a.px) : []); if (s.halo) { ctx.strokeStyle = s.halo; ctx.lineWidth = Math.max((s.m || 0) * a.m, (s.px || 1.5) * a.px) + 2.4 * a.px; ctx.stroke(); } ctx.strokeStyle = s.line; ctx.lineWidth = Math.max((s.m || 0) * a.m, (s.px || 1.5) * a.px); ctx.stroke(); }
        }
      }
    }
    ctx.setLineDash([]); ctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0);
    return 1;
  }
  /* shapes sent from the page: rings and lines in whole-world mercator units (0..1) */
  function drawShapes(ctx, C, o, z, x, y) {
    const D = overlayData.get(o.id); if (!D) return 0;
    const s = 2 ** z, v = [(x - 0.05) / s, (y - 0.05) / s, (x + 1.05) / s, (y + 1.05) / s], k = C * s, m = 1 / (2 * PI * R * Math.cos(latOf((y + 0.5) / s)));
    ctx.setTransform(k, 0, 0, k, -x * C, -y * C); ctx.lineJoin = ctx.lineCap = 'round'; let any = 0;
    for (const f of D) {
      if (!hit(f.box, v)) continue; any = 1;
      ctx.beginPath(); pathOf(ctx, f.rings, !!f.fill);
      if (f.fill) { ctx.globalAlpha = f.alpha ?? 0.6; ctx.fillStyle = f.fill; ctx.fill('evenodd'); }
      if (f.line) { ctx.globalAlpha = f.lineAlpha ?? 1; if (f.dash) ctx.setLineDash(f.dash.map(d => d / k)); const w = Math.max((f.m || 0) * m, (f.px || 1.5) / k); if (f.halo) { ctx.strokeStyle = f.halo; ctx.lineWidth = w + 2.6 / k; ctx.stroke(); } ctx.strokeStyle = f.line; ctx.lineWidth = w; ctx.stroke(); ctx.setLineDash([]); }
    }
    ctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0); return any;
  }

  /* shaded relief straight from the height data, so it works anywhere on Earth: light from the north-west, flat land pale */
  function drawRelief(ctx, C, o, z, x, y, D) {
    const n = 256, s = 2 ** z, im = new ImageData(n, n), d = im.data, mpp = (2 * PI * R * Math.cos(latOf((y + 0.5) / s))) / s / n;
    const st = Math.max(1, (n * 2 ** (z - D.z)) / D.n), q = 1 / (n * s), inv = (z < 10 ? 1 + (10 - z) * 0.9 : 1) / (2 * st * mpp); // seen from far away the land is exaggerated a little
    for (let b = 0, i = 0; b < n; b++) {
      const my = (y + (b + 0.5) / n) / s;
      for (let a = 0; a < n; a++, i += 4) {
        const mx = (x + (a + 0.5) / n) / s, h = hAt(D, mx, my), dx = (hAt(D, mx + st * q, my) - hAt(D, mx - st * q, my)) * inv, dy = (hAt(D, mx, my + st * q) - hAt(D, mx, my - st * q)) * inv;
        const l = 1 / Math.sqrt(1 + dx * dx + dy * dy), v = Math.min(1.12, Math.max(0.16, (0.5 * (dx + dy) + 0.7071) * l * 1.2)) * (0.72 + 0.28 * l), sea = h <= 0.05 && Math.abs(dx) + Math.abs(dy) < 1e-4;
        d[i] = (sea ? 196 : 240) * v; d[i + 1] = (sea ? 208 : 236) * v; d[i + 2] = (sea ? 218 : 226) * v; d[i + 3] = 255;
      }
    }
    const c = canvas(n, 'rel'); c.x.putImageData(im, 0, 0); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c.c, 0, 0, C, C); return 1;
  }

  const canvas = (() => { const pool = {}; return (n, tag) => (pool[tag + n] ||= (() => { const c = new OffscreenCanvas(n, n); return { c, x: c.getContext('2d', { ...CPU, alpha: tag !== 'col' }) }; })()); })();
  const BLUE = { url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg', max: 8, min: 0, size: 256 };

  /* ------------------------------------------------------------------ job: ground */
  const N = 32; // terrain squares per tile side
  /* Street names are painted here, and a worker does not get the fonts of the page: it has to fetch its own copy.
     The first street names wait a moment for it; if it does not come (a page opened from disk), they are set in a font of the computer. */
  let lettered = Promise.resolve();
  function letters(list) {
    if (!list || !self.FontFace || !self.fonts) return;
    lettered = Promise.race([Promise.all(list.map(([u, range]) => new FontFace('Sofia Sans', `url(${u}) format("woff2")`, { weight: '300 800', unicodeRange: range }).load().then(f => self.fonts.add(f)))).catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
  }
  /* a layer may fade out towards the ground (fade: [last level in full, first level without]): a satellite picture is fine from high up and a blur at your feet */
  const part = (o, z) => (!o.fade ? 1 : z <= o.fade[0] ? 1 : z >= o.fade[1] ? 0 : (o.fade[1] - z) / (o.fade[1] - o.fade[0]));
  async function ground(j) {
    if (j.z >= 15) await lettered;
    const { z, x, y, paintOnly } = j, C = j.size || 512, sz = Math.min(z, 14), k = 2 ** (z - sz);
    const s1 = 2 ** z, active = overlays.filter(o => z >= (o.from || 0) && z <= (o.to ?? 99) && (part(o, z) > 0 || o.tint) && (!o.box || hit(o.box, [x / s1, y / s1, (x + 1) / s1, (y + 1) / s1])));
    const [T, D] = await Promise.all([vector(sz, Math.floor(x / k), Math.floor(y / k)).catch(() => EMPTY), dem(z, x, y)]);
    // layers that need the network load into their own canvases first, so painting itself never waits
    const sheets = await Promise.all(active.map(async o => {
      if (o.kind === 'names') return null;
      const c = new OffscreenCanvas(C, C), g = c.getContext('2d', CPU); g.imageSmoothingQuality = 'high';
      const ok = o.kind === 'vector' ? await drawVector(g, C, o, z, x, y) : o.kind === 'shapes' ? drawShapes(g, C, o, z, x, y) : o.kind === 'relief' ? drawRelief(g, C, o, z, x, y, D) : await drawRaster(g, C, o, z, x, y);
      return ok ? c : null;
    }));
    let blue = null;
    if (z <= 11) { const c = new OffscreenCanvas(C, C), g = c.getContext('2d', CPU); g.imageSmoothingQuality = 'high'; if (await drawRaster(g, C, BLUE, z, x, y)) blue = c; }

    const clock = performance.now(), col = canvas(C, 'col'), aux = canvas(256, 'aux'), g = col.x;
    const ti = active.findIndex(o => o.tint), tk = ti < 0 ? 1 : part(active[ti], z), under = ti >= 0 && sheets[ti] && tk < 1 ? { c: sheets[ti], a: active[ti].tint * (1 - tk) } : null; // a picture too coarse to stand on (see part) still knows the colours of the land
    if (z >= 8 || !blue) paintGround(g, C, z, x, y, sz, T, under);
    if (blue) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = z <= 7 ? 1 : [0.8, 0.55, 0.3, 0.14][z - 8]; g.drawImage(blue, 0, 0); g.globalAlpha = 1; }
    paintMask(aux.x, 256, z, x, y, sz, T);
    g.setTransform(1, 0, 0, 1, 0, 0); aux.x.setTransform(1, 0, 0, 1, 0, 0);
    active.forEach((o, i) => {
      const s = sheets[i]; if (!s) return;
      if (o.emit) { // adds light after dark instead of paint
        const e = canvas(256, 'emit'); e.x.globalCompositeOperation = 'source-over'; e.x.fillStyle = '#000'; e.x.fillRect(0, 0, 256, 256); e.x.drawImage(s, 0, 0, 256, 256); e.x.globalCompositeOperation = 'multiply'; e.x.fillStyle = '#f00'; e.x.fillRect(0, 0, 256, 256);
        aux.x.globalCompositeOperation = 'lighter'; aux.x.drawImage(e.c, 0, 0); aux.x.globalCompositeOperation = 'source-over'; return;
      }
      const k = part(o, z);
      g.globalAlpha = (o.alpha ?? 1) * k; g.globalCompositeOperation = o.blend || 'source-over'; if (k > 0) g.drawImage(s, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      if (o.solid) { const e = canvas(256, 'cut'); e.x.globalCompositeOperation = 'source-over'; e.x.clearRect(0, 0, 256, 256); e.x.drawImage(s, 0, 0, 256, 256); e.x.globalCompositeOperation = 'source-in'; e.x.fillStyle = '#000'; e.x.fillRect(0, 0, 256, 256); aux.x.globalAlpha = k; aux.x.drawImage(e.c, 0, 0); aux.x.globalAlpha = 1; }
    });

    if (z >= 15 && active.some(o => o.kind === 'names')) { paintNames(g, C, z, x, y, sz, T); g.setTransform(1, 0, 0, 1, 0, 0); } // street names go on last, so they can be read on a photo or an old map as well
    // slope of the ground, for sunlight on hills
    const s = 2 ** z, M = aux.x.getImageData(0, 0, 256, 256).data, mpp = (2 * PI * R * Math.cos(latOf((y + 0.5) / s))) / s / 256;
    const demPx = 256 * 2 ** (z - D.z) / D.n, st = Math.max(1, demPx), q = 1 / (256 * s), inv = 1 / (2 * st * mpp);
    const mask = new Uint8Array(256 * 256 * 4);
    for (let b = 0, i = 0; b < 256; b++) {
      const my = (y + (b + 0.5) / 256) / s, level = (y === s - 1 && b > 252) || (y === 0 && b < 3); /* the rows next to where the map ends: the last one is stretched all the way to the pole, and whatever slope it had would light that whole wedge. They are taken as level ground */
      for (let a = 0; a < 256; a++, i += 4) {
        const mx = (x + (a + 0.5) / 256) / s;
        const dx = level ? 0 : (hAt(D, mx - st * q, my) - hAt(D, mx + st * q, my)) * inv, dz = level ? 0 : (hAt(D, mx, my - st * q) - hAt(D, mx, my + st * q)) * inv, l = 1 / Math.sqrt(1 + dx * dx + dz * dz);
        mask[i] = M[i]; mask[i + 1] = M[i + 1]; mask[i + 2] = 127.5 + 127 * dx * l; mask[i + 3] = 127.5 + 127 * dz * l;
      }
    }
    const out = { sheets: active.map((o, i) => [o.id, o.kind === 'names' || sheets[i] ? 1 : 0]), image: col.c.transferToImageBitmap(), mask, ms: performance.now() - clock };
    const move = [out.image, mask.buffer];
    if (!paintOnly) {
      const V = N + 1, n = V * V + V * 4, pos = new Float32Array(n * 3), hgt = new Float32Array(n), put = local(z, x, y);
      let lo = 1e9, hi = -1e9; const S = (2 * PI * R * Math.cos(latOf((y + 0.5) / s))) / s, skirt = S * 0.05 + 3;
      /* Web maps stop at 85 degrees: from the last row of the map a wedge is stretched to the pole, which stands at sea level
         in the north and 2,835 m up on the ice in the south. The row the wedge starts from is set at that same height on
         every tile, coarse or fine, so that neighbouring wedges meet without a gap (a tile's own heights differ with its
         fineness, and nothing hides a gap there). Stretched down to the sea, the ice cap showed as a pinwheel. */
      const cap = y === 0 ? 0 : y === s - 1 ? 1 : -1, la0 = latOf((y + 0.5) / s), sg = cap ? -1 : 1, hp = cap === 1 ? 2835 : 0;
      for (let b = 0, i = 0; b < V; b++) for (let a = 0; a < V; a++, i++) { const mx = (x + a / N) / s, my = (y + b / N) / s, h = (cap === 0 && b === 0) || (cap === 1 && b === N) ? hp : hAt(D, mx, my); hgt[i] = h; if (h < lo) lo = h; if (h > hi) hi = h; put(mx, my, h, pos, i * 3); }
      const edge = (e, i) => (e === 0 ? i : e === 1 ? N * V + i : e === 2 ? i * V : i * V + N);
      for (let e = 0, i = V * V; e < 4; e++) for (let a = 0; a < V; a++, i++) { const f = edge(e, a); if (e === cap) { pos[i * 3] = 0; pos[i * 3 + 1] = sg * (R + hp) * Math.sin(la0) - R; pos[i * 3 + 2] = -sg * (R + hp) * Math.cos(la0); hgt[i] = hp; continue; } pos[i * 3] = pos[f * 3]; pos[i * 3 + 1] = pos[f * 3 + 1] - skirt; pos[i * 3 + 2] = pos[f * 3 + 2]; hgt[i] = hgt[f]; }
      Object.assign(out, { pos, hgt, lo, hi }); move.push(pos.buffer, hgt.buffer);
    }
    return [out, move];
  }

  /* ------------------------------------------------------------------ job: city
     Outlines, heights, building parts and wall colours come from the map tile. Roof shapes, roof heights and materials
     come from OpenStreetMap wherever somebody has written them down (the page fetches those and hands them in as `tags`).
     Where nobody has, the roof is a guess that fits the outline and the part of the world. */
  class Grow { // typed array that grows
    constructor(T, n) { this.T = T; this.a = new T(n); this.n = 0; }
    need(k) { if (this.n + k > this.a.length) { const b = new this.T(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } }
    done() { return this.a.slice(0, this.n); }
  }
  const FACADE = [[222, 205, 170], [214, 190, 150], [226, 214, 190], [205, 196, 178], [196, 180, 160], [219, 199, 176], [186, 178, 164], [208, 184, 160], [231, 222, 203], [200, 205, 186], [214, 176, 142], [190, 168, 150], [224, 196, 188]];
  const MODERN = [[188, 188, 184], [203, 201, 195], [170, 173, 174], [214, 211, 204], [178, 170, 158], [156, 160, 163]];
  const TILE = [[150, 78, 54], [138, 70, 50], [160, 90, 62], [128, 66, 50], [143, 84, 64]], DARK = [[104, 98, 92], [118, 112, 105], [92, 88, 84], [128, 121, 112]];
  const NAMED = { white: [235, 233, 228], black: [52, 50, 48], grey: [150, 149, 146], gray: [150, 149, 146], red: [160, 78, 62], brown: [128, 96, 72], beige: [214, 200, 170], yellow: [222, 196, 128], tan: [205, 176, 136], sand: [214, 194, 150], blue: [104, 128, 160], green: [120, 146, 110], orange: [204, 136, 84], cream: [230, 218, 190], pink: [214, 170, 164], silver: [180, 182, 184], maroon: [120, 62, 56], darkgrey: [98, 98, 98], darkgray: [98, 98, 98], lightgrey: [196, 196, 194], lightgray: [196, 196, 194], darkred: [128, 56, 48], darkbrown: [92, 68, 52], lightbrown: [176, 140, 108], darkgreen: [72, 100, 76], lightblue: [164, 190, 208], darkblue: [58, 74, 110], gold: [198, 164, 84], ivory: [236, 230, 212], khaki: [190, 178, 132], olive: [128, 128, 84], salmon: [222, 150, 128], turquoise: [96, 170, 168], purple: [124, 96, 140], violet: [140, 110, 160] };
  const colour = c => { if (!c) return null; c = String(c).toLowerCase().replace(/[\s_-]/g, ''); if (NAMED[c]) return NAMED[c]; if (/^#[0-9a-f]{6}$/.test(c)) return [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)); if (/^#[0-9a-f]{3}$/.test(c)) return [1, 2, 3].map(i => parseInt(c[i] + c[i], 16)); return null; };
  /* what roofs and walls are made of, as a colour */
  const ROOFMAT = { roof_tiles: [150, 82, 58], tile: [150, 82, 58], tiles: [150, 82, 58], clay: [156, 90, 62], slate: [78, 82, 90], metal: [150, 154, 158], metal_sheet: [150, 154, 158], zinc: [158, 163, 168], tin: [160, 162, 165], copper: [102, 150, 128], concrete: [158, 156, 150], tar_paper: [70, 68, 66], bitumen: [70, 68, 66], asphalt: [84, 82, 80], asphalt_shingle: [92, 86, 80], gravel: [150, 146, 138], eternit: [124, 126, 128], fibre_cement: [124, 126, 128], thatch: [176, 150, 98], reed: [176, 150, 98], glass: [150, 176, 190], acrylic_glass: [150, 176, 190], grass: [112, 140, 84], wood: [128, 100, 72], shingle: [110, 96, 80], shingles: [110, 96, 80], stone: [140, 136, 128], plastic: [200, 200, 196], solar_panels: [40, 48, 70] };
  const WALLMAT = { brick: [158, 96, 76], bricks: [158, 96, 76], concrete: [172, 170, 164], glass: [140, 168, 184], mirror: [140, 168, 184], wood: [150, 118, 86], timber_framing: [222, 210, 186], stone: [176, 168, 152], masonry: [176, 168, 152], sandstone: [204, 180, 136], limestone: [214, 204, 180], cement_block: [168, 166, 160], metal: [168, 172, 176], steel: [160, 164, 168], marble: [226, 222, 214], clay: [190, 150, 110], adobe: [190, 150, 110], mud: [178, 140, 104], reed: [180, 154, 104], plastic: [210, 210, 206], vinyl: [214, 212, 204] };
  /* How roofs usually look in a part of the world: the share of small houses with a pitched roof, how steep it is, and
     the colours of roofs and walls. This is invented, and only used where nobody has mapped the roof. */
  function region(lat, lon) {
    const WARM = [[226, 214, 190], [214, 200, 172], [236, 228, 210], [200, 186, 160], [222, 206, 176]], PALE = [[190, 180, 164], [176, 168, 154], [150, 144, 134], [206, 198, 182]];
    if (lat > 34 && lat < 72 && lon > -12 && lon < 45) {
      if ((lat > 50.5 && lon < 8) || lat > 54.5) return { pitch: 0.9, steep: 0.84, roof: [[92, 90, 94], [110, 104, 100], [128, 84, 66], [84, 86, 92], [140, 86, 62]], flat: DARK, wall: FACADE.concat([[158, 100, 80], [170, 112, 88], [146, 92, 76]]) }; // the north-west and north: slate, dark tile, brick
      if (lat < 44.5) return { pitch: 0.84, steep: 0.46, roof: [[186, 116, 80], [176, 104, 72], [196, 128, 92], [168, 98, 70]], flat: PALE, wall: FACADE.concat(WARM) }; // the south: pale terracotta at a low pitch
      return { pitch: 0.93, steep: 0.8, roof: TILE, flat: DARK, wall: FACADE }; // the middle: red and brown tile
    }
    if (lat > 24 && lat < 72 && lon > -170 && lon < -50) return { pitch: 0.9, steep: 0.56, roof: [[88, 84, 80], [104, 96, 88], [74, 74, 76], [120, 104, 90], [96, 84, 76]], flat: [[120, 118, 114], [150, 146, 140], [92, 90, 88], [180, 178, 172]], wall: [[214, 208, 196], [186, 176, 160], [160, 104, 84], [200, 200, 196], [176, 170, 158], [150, 150, 146], [222, 214, 196], [146, 96, 80]] }; // North America: shingles, siding and brick
    if (lat > 30 && lat < 46 && lon > 124 && lon < 146) return { pitch: 0.86, steep: 0.56, roof: [[84, 90, 100], [70, 74, 82], [104, 108, 114], [120, 92, 76], [60, 76, 96]], flat: [[150, 150, 148], [126, 126, 124], [176, 176, 172]], wall: [[214, 210, 200], [196, 190, 178], [180, 176, 168], [226, 222, 212], [168, 158, 142]] }; // Japan and Korea: grey and blue tile
    if (lat > 10 && lat < 40 && lon > -18 && lon < 78) return { pitch: 0.06, steep: 0.4, roof: [[176, 110, 80], [150, 146, 138]], flat: [[214, 204, 184], [200, 190, 170], [224, 216, 198], [186, 178, 162]], wall: WARM }; // from Morocco to Pakistan: flat and pale
    if (Math.abs(lat) < 24) return { pitch: 0.72, steep: 0.38, roof: [[150, 96, 76], [132, 134, 136], [164, 120, 92], [110, 112, 116], [170, 166, 158]], flat: PALE, wall: WARM.concat([[236, 234, 226], [206, 220, 214], [230, 206, 190]]) }; // the tropics: sheet metal and tile at a low pitch
    if (lat < -24) return { pitch: 0.88, steep: 0.48, roof: [[150, 92, 70], [110, 110, 112], [132, 132, 130], [96, 92, 90], [170, 100, 76]], flat: DARK, wall: FACADE.concat([[158, 100, 80]]) }; // the far south
    return { pitch: 0.6, steep: 0.6, roof: [[120, 110, 100], [96, 98, 102], [140, 96, 76], [108, 120, 104], [130, 60, 52]], flat: DARK, wall: FACADE };
  }
  /* the many ways people write a roof shape, and what is drawn for each */
  const SHAPE = { flat: 'flat', gabled: 'gabled', pitched: 'gabled', gable: 'gabled', double_gabled: 'gabled', gabled_row: 'gabled', hipped: 'hipped', hip: 'hipped', side_hipped: 'hipped', crosspitched: 'hipped', quadruple_saltbox: 'hipped', 'half-hipped': 'halfhip', half_hipped: 'halfhip', side_half_hipped: 'halfhip', 'hipped-and-gabled': 'halfhip', pyramidal: 'pyramidal', pyramid: 'pyramidal', cone: 'pyramidal', conical: 'pyramidal', skillion: 'skillion', lean_to: 'skillion', 'lean-to': 'skillion', monopitch: 'skillion', gambrel: 'gambrel', mansard: 'mansard', dome: 'dome', onion: 'onion', round: 'round', barrel: 'round', saltbox: 'saltbox', double_saltbox: 'gabled', sawtooth: 'flat', many: 'inset', complex: 'inset' };
  const COMPASS = { n: 0, nne: 22.5, ne: 45, ene: 67.5, e: 90, ese: 112.5, se: 135, sse: 157.5, s: 180, ssw: 202.5, sw: 225, wsw: 247.5, w: 270, wnw: 292.5, nw: 315, nnw: 337.5 };
  const num = s => { const v = parseFloat(String(s || '').replace(',', '.')); return isFinite(v) ? v : 0; };
  /* the answer of OpenStreetMap, one building per line: lat|lon|building|building:part|roof:shape|roof:height|roof:levels|roof:orientation|roof:direction|roof:colour|roof:material|building:material|building:levels|height|min_height */
  function readTags(text, x, y, s, ext) {
    const rows = [];
    for (const line of String(text).split('\n')) {
      const f = line.split('|'); if (f.length < 5) continue; const lat = +f[0], lon = +f[1]; if (!isFinite(lat) || !isFinite(lon) || (!lat && !lon)) continue;
      const sn = Math.sin((Math.max(-85, Math.min(85, lat)) * PI) / 180), tx = ((lon / 360 + 0.5) * s - x) * ext, ty = ((0.5 - Math.log((1 + sn) / (1 - sn)) / (4 * PI)) * s - y) * ext; if (tx < -ext * 0.1 || ty < -ext * 0.1 || tx > ext * 1.1 || ty > ext * 1.1) continue;
      const d = String(f[8] || '').trim().toLowerCase();
      rows.push({ tx, ty, b: (f[2] || '').trim(), shape: SHAPE[String(f[4] || '').trim().toLowerCase()], rh: num(f[5]), rl: num(f[6]), across: /across/.test(f[7] || ''), dir: d === '' ? null : COMPASS[d] !== undefined ? COMPASS[d] : isFinite(parseFloat(d)) ? parseFloat(d) : null, rcol: colour(f[9]) || ROOFMAT[String(f[10] || '').trim().toLowerCase()] || null, glassy: /glass/.test(f[10] || ''), bmat: String(f[11] || '').trim().toLowerCase(), levels: num(f[12]), h: num(f[13]), minh: num(f[14]) });
    }
    return rows;
  }
  const ringHas = (r, x, y) => { let hit = false; for (let i = 0, n = r.length - 2, j = n - 2; i < n; j = i, i += 2) { const xi = r[i], yi = r[i + 1], xj = r[j], yj = r[j + 1]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit; } return hit; };

  /* move every corner inwards by d; null if the shape would fold over */
  function inset(X, Z, n, d, sign) {
    const ox = new Float64Array(n), oz = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const p = (i + n - 1) % n, q = (i + 1) % n;
      let ax = X[i] - X[p], az = Z[i] - Z[p], bx = X[q] - X[i], bz = Z[q] - Z[i]; const al = Math.hypot(ax, az) || 1, bl = Math.hypot(bx, bz) || 1; ax /= al; az /= al; bx /= bl; bz /= bl;
      // inward normals of the two edges
      const nx = -az * sign, nz = ax * sign, mx = -bz * sign, mz = bx * sign, k = 1 + nx * mx + nz * mz; if (k < 0.15) return null;
      ox[i] = X[i] + ((nx + mx) / k) * d; oz[i] = Z[i] + ((nz + mz) / k) * d;
    }
    for (let i = 0; i < n; i++) { const q = (i + 1) % n; if ((ox[q] - ox[i]) * (X[q] - X[i]) + (oz[q] - oz[i]) * (Z[q] - Z[i]) <= 0) return null; }
    return [ox, oz];
  }
  /* the tightest upright box round an outline: its middle, its long direction (u), half its length (L) and half its width (Wd) */
  function boxOf(X, Z) {
    const n = X.length, E = []; let best = null;
    for (let i = 0; i < n; i++) { const e = (i + 1) % n, dx = X[e] - X[i], dz = Z[e] - Z[i], l = Math.hypot(dx, dz); if (l > 0.3) E.push([l, dx / l, dz / l]); }
    E.sort((p, q) => q[0] - p[0]); if (!E.length) E.push([1, 1, 0]);
    for (const [, ux, uz] of E.slice(0, 10)) { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let i = 0; i < n; i++) { const a = X[i] * ux + Z[i] * uz, b = Z[i] * ux - X[i] * uz; if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b; } const ar = (a1 - a0) * (b1 - b0); if (!best || ar < best.ar - 1e-6) best = { ar, ux, uz, a0, a1, b0, b1 }; }
    let { ux, uz, a0, a1, b0, b1 } = best, L = (a1 - a0) / 2, Wd = (b1 - b0) / 2, vx = -uz, vz = ux; const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2, cx = ca * ux + cb * vx, cz = ca * uz + cb * vz;
    if (Wd > L) { const t = [ux, uz]; ux = vx; uz = vz; vx = -t[0]; vz = -t[1]; const q = L; L = Wd; Wd = q; }
    return { cx, cz, ux, uz, vx, vz, L: Math.max(L, 0.2), Wd: Math.max(Wd, 0.2), ar: Math.max(best.ar, 0.01) };
  }
  /* a roof face as height = a*x + b*z + c, written along (su) and across (sv) the box: h0 over the middle */
  const face = (B, su, sv, h0) => { const a = su * B.ux + sv * B.vx, b = su * B.uz + sv * B.vz; return [a, b, h0 - a * B.cx - b * B.cz]; };
  /* The faces of a roof of flat planes over a box. The roof is everywhere the lowest of them. e: height of the eaves, r: rise. */
  function facesOf(shape, B, e, r, seed) {
    const { L, Wd } = B, s = r / Wd;
    if (shape === 'gabled') return [face(B, 0, s, e + r), face(B, 0, -s, e + r)];
    if (shape === 'hipped') { const s2 = Math.max(s, r / L); return [face(B, 0, s, e + r), face(B, 0, -s, e + r), face(B, s2, 0, e + s2 * L), face(B, -s2, 0, e + s2 * L)]; }
    if (shape === 'halfhip') return [face(B, 0, s, e + r), face(B, 0, -s, e + r), face(B, s, 0, e + r * 0.5 + s * L), face(B, -s, 0, e + r * 0.5 + s * L)];
    if (shape === 'gambrel') { const b = Wd * 0.3, s2 = r / (Wd + 1.5 * b), s1 = 2.5 * s2, top = e + s1 * b + s2 * (Wd - b); return [face(B, 0, s1, e + s1 * Wd), face(B, 0, -s1, e + s1 * Wd), face(B, 0, s2, top), face(B, 0, -s2, top)]; }
    if (shape === 'saltbox') { const o = Wd * 0.33 * (seed < 0.5 ? 1 : -1), sa = r / (Wd + o), sb = r / (Wd - o); return [face(B, 0, sa, e + sa * Wd), face(B, 0, -sb, e + sb * Wd)]; }
    if (shape === 'round') { const out = []; for (let k = 0; k < 6; k++) { const f = (PI * (k + 0.5)) / 6, c = Math.cos(f), sn = Math.sin(f); out.push(face(B, 0, (-r * c) / (Wd * sn), e + r / sn)); } return out; }
    return null;
  }
  /* cut an outline along a line, keeping the side where a*x + b*z + c >= 0. Each point is [x, z, flag]; the flag says
     whether the edge that starts there runs along the house's own outline (and so needs a piece of wall under it) */
  function cut(P, a, b, c) {
    const n = P.length, out = [];
    for (let i = 0; i < n; i++) {
      const A = P[i], B = P[(i + 1) % n], da = a * A[0] + b * A[1] + c, db = a * B[0] + b * B[1] + c;
      if (da >= -1e-9) { out.push(A); if (db < -1e-9) { const t = da / (da - db); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, 0]); } }
      else if (db >= -1e-9) { const t = da / (da - db); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2]]); }
    }
    return out;
  }
  const tidy = P => { const out = []; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; if (Math.hypot(P[i][0] - q[0], P[i][1] - q[1]) > 1e-4) out.push(P[i]); } return out.length >= 3 ? out : null; }; // drops corners that fell onto the next one

  async function city({ x, y, tags }) {
    const z = 14, [T, D] = await Promise.all([vector(z, x, y), dem(15, x * 2, y * 2)]);
    const s = 2 ** z, put = local(z, x, y), L = T.layers.building, ext = L ? L.extent : 4096, mpu = (2 * PI * R * Math.cos(latOf((y + 0.5) / s))) / s / ext;
    const lat = (latOf((y + 0.5) / s) * 180) / PI, lon = ((x + 0.5) / s) * 360 - 180, RG = region(lat, lon);
    const high = (mx, my) => hAt(D, mx, my);
    let y0 = 1e9; for (let j = 0; j <= 16; j++) for (let i = 0; i <= 16; i++) y0 = Math.min(y0, high((x + i / 16) / s, (y + j / 16) / s)); y0 = Math.floor(y0) - 12;

    const U = 20; // stored as steps of 5 cm
    const pos = new Grow(Int16Array, 400000), nrm = new Grow(Int8Array, 400000), uvs = new Grow(Int16Array, 200000), col = new Grow(Uint8Array, 400000), idx = new Grow(Uint32Array, 300000);
    const ring = new Grow(Float32Array, 60000), info = new Grow(Float32Array, 24000), start = [0];
    const hole = new Grow(Float32Array, 8000), hstart = [0], hown = [0], solid = new Grow(Float32Array, 16000), roofp = new Grow(Float32Array, 8000);
    let vtx = 0; const tmp = [0, 0, 0];
    const V = (px, py, pz, base, nx, ny, nz, st, u, v, c, seed) => {
      pos.need(4); nrm.need(4); uvs.need(2); col.need(4);
      let a = pos.a, i = pos.n; a[i] = px * U; a[i + 1] = py * U; a[i + 2] = pz * U; a[i + 3] = base * U; pos.n += 4;
      a = nrm.a; i = nrm.n; a[i] = nx * 127; a[i + 1] = ny * 127; a[i + 2] = nz * 127; a[i + 3] = st; nrm.n += 4;
      a = uvs.a; i = uvs.n; a[i] = u * 64; a[i + 1] = v * 64; uvs.n += 2;
      a = col.a; i = col.n; a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; a[i + 3] = seed * 255; col.n += 4;
      return vtx++;
    };
    const tri = (a, b, c) => { idx.need(3); const i = idx.n; idx.a[i] = a; idx.a[i + 1] = b; idx.a[i + 2] = c; idx.n += 3; };

    const jobs = [];
    if (L) for (const f of L.feats) {
      if (f.p.hide_3d) continue;
      const tag = colour(f.p.colour), H = f.p.render_height > 0 ? f.p.render_height : 5, lift = f.p.render_min_height > 0 ? f.p.render_min_height : 0;
      if (lift < H) for (const poly of T.geom(f)) { const o = poly[0], cell = (v => (v < 0 ? 0 : v > 3 ? 3 : v)), ar = Math.abs(area2(o) / 2) * mpu * mpu; jobs.push([ar * H, poly, tag, H, lift, cell(Math.floor((o[0] / ext) * 4)) + 4 * cell(Math.floor((o[1] / ext) * 4)), null, ar, !(f.p.render_height > 0) || f.p.render_height === 5]); } // the last: nobody has mapped how high it is (the tiles then say 5 m)
    }
    // what OpenStreetMap says about roofs: each line goes to the outline its point falls in, and of stacked parts to the one whose height fits
    if (tags && jobs.length) {
      const rows = readTags(tags, x, y, s, ext), G = 48, cells = new Map(), key = (i, j) => j * G + i;
      jobs.forEach((j, n) => { const b = j[1].box; for (let q = Math.max(0, Math.floor((b[1] / ext) * G)); q <= Math.min(G - 1, Math.floor((b[3] / ext) * G)); q++) for (let p = Math.max(0, Math.floor((b[0] / ext) * G)); p <= Math.min(G - 1, Math.floor((b[2] / ext) * G)); p++) { const k = key(p, q); let l = cells.get(k); if (!l) cells.set(k, (l = [])); l.push(n); } });
      for (const r of rows) {
        const l = cells.get(key(Math.floor((r.tx / ext) * G), Math.floor((r.ty / ext) * G))); if (!l) continue; let best = -1, bs = 1e9;
        for (const n of l) { const j = jobs[n], poly = j[1], b = poly.box; if (r.tx < b[0] || r.tx > b[2] || r.ty < b[1] || r.ty > b[3] || !ringHas(poly[0], r.tx, r.ty)) continue; let inHole = false; for (let q = 1; q < poly.length; q++) if (ringHas(poly[q], r.tx, r.ty)) inHole = true; if (inHole) continue; const sc = (r.h ? Math.abs(j[3] - r.h) : 0) + (r.minh ? Math.abs(j[4] - r.minh) : j[4] ? 4 : 0) + Math.abs(area2(poly[0])) * 1e-9; if (sc < bs) { bs = sc; best = n; } }
        if (best >= 0 && (!jobs[best][6] || (r.shape && !jobs[best][6].shape))) jobs[best][6] = r;
      }
    }
    /* Heights nobody has mapped. Left at 5 m, a block of flats would stand as low as a garage. What OpenStreetMap itself says
       comes first (a height, or a number of storeys). Otherwise a house takes the usual height of the mapped houses round it
       (in its sixteenth of the tile, else in the whole tile), a little less if it is small; and where nothing at all is mapped,
       closely built streets are taken to be town houses. The order of the houses does not depend on any of this. */
    if (jobs.length) {
      const plot = ((2 * PI * R * Math.cos((lat * PI) / 180)) / s / 4) ** 2, first = jobs.map(j => j[3]);
      const settle = told => {
        const seen = Array.from({ length: 17 }, () => []), cover = new Float32Array(16);
        for (const j of jobs) { const r = told ? j[6] : null; if (j[8] && r && (r.h > 0 || r.levels > 0)) { j[3] = Math.max(j[4] + 2.5, r.h > 0 ? r.h : r.levels * 3.1 + 1.2); j[8] = false; } if (!j[4]) cover[j[5]] += j[7]; if (!j[8] && !j[4] && j[7] > 60) { seen[j[5]].push(j[3]); seen[16].push(j[3]); } }
        const usual = seen.map((a, i) => (a.length >= (i < 16 ? 5 : 12) ? a.sort((p, q) => p - q)[a.length >> 1] : 0));
        for (const j of jobs) {
          if (!j[8] || j[4] || j[7] < 45 || (j[6] && /^(garage|garages|carport|shed|hut|roof|greenhouse|kiosk|cabin|hangar|stadium)$/.test(j[6].b))) continue;
          const o = j[1][0], k = cover[j[5]] / plot, near = usual[j[5]] || usual[16] || (k > 0.3 ? 13.5 : k > 0.17 ? 8.5 : 0); if (!near) continue;
          j[3] = Math.min(42, Math.max(4.2, near * (j[7] < 90 ? 0.62 : j[7] < 200 ? 0.86 : 1) * (0.86 + 0.28 * hash(Math.round(x * 4096 + o[0]), Math.round(y * 4096 + o[1])))));
        }
      };
      settle(false); for (const j of jobs) j[0] = j[7] * j[3]; // the order of the houses, and which are left out first in the distance, go by what the tiles alone say, so neither changes when the roofs arrive
      if (tags) { jobs.forEach((j, i) => { j[3] = first[i]; }); settle(true); }
    }
    jobs.sort((a, b) => a[5] - b[5] || b[0] - a[0]);
    // per cell: where its triangles start, and where the big, the middle and all buildings end; then its box
    const cells = new Uint32Array(64), boxes = new Float32Array(96); for (let i = 0; i < 16; i++) { boxes.set([1e9, 1e9, 1e9, -1e9, -1e9, -1e9], i * 6); }
    let at = -1;
    {
      for (const [size, poly, tag, H, lift, cell, row] of jobs) {
        while (at < cell) { at++; cells.fill(idx.n, at * 4, at * 4 + 4); }
        const o = poly[0]; let cx = 0, cy = 0, per = 0; const cnt = o.length / 2 - 1;
        for (let i = 0; i < cnt; i++) { cx += o[i * 2]; cy += o[i * 2 + 1]; }
        cx /= cnt; cy /= cnt; if (cx < 0 || cy < 0 || cx >= ext || cy >= ext) continue;
        let ar = 0; for (const r of poly) { ar += area2(r) / 2; for (let i = 2; i < r.length; i += 2) per += Math.hypot(r[i] - r[i - 2], r[i + 1] - r[i - 1]); }
        ar *= mpu * mpu; per *= mpu; if (ar < 6) continue;
        const gx = Math.round((x + cx / ext) * 65536), gy = Math.round((y + cy / ext) * 65536), seed = hash(gx, gy), seed2 = hash(gy, gx + 7), seed3 = hash(gx + 3, gy + 11);
        // corners in metres, and the ground under them
        const RX = [], RZ = []; let lo = 1e9, sum = 0, m = 0;
        for (const r of poly) {
          const n = r.length / 2 - 1, X = new Float64Array(n), Z = new Float64Array(n);
          for (let i = 0; i < n; i++) { const mx = (x + r[i * 2] / ext) / s, my = (y + r[i * 2 + 1] / ext) / s, h = high(mx, my); put(mx, my, 0, tmp, 0); X[i] = tmp[0]; Z[i] = tmp[2]; if (h < lo) lo = h; sum += h; m++; }
          RX.push(X); RZ.push(Z);
        }
        const mean = sum / m, drop = (RX[0][0] ** 2 + RZ[0][0] ** 2) / (2 * R), base = lo - drop - y0, top = mean - drop - y0 + H, foot = lift ? mean - drop - y0 + lift : base - 1.5;
        const small = H < 27 && ar < 3200, tower = H >= 30, hall = ar > 2600 && H < 13, bmat = row ? row.bmat : '';
        const kind = tower || /glass|mirror/.test(bmat) ? 2 : hall ? 3 : H <= 9 && ar < 320 ? 0 : 1;
        const wall = tag || WALLMAT[bmat] || (kind >= 2 || (!small && seed2 > 0.4) ? MODERN[(seed * MODERN.length) | 0] : RG.wall[(seed * RG.wall.length) | 0]);

        /* ---- which roof ---- */
        const B = boxOf(RX[0], RZ[0]), fill = ar / (B.ar || 1), kindOf = row ? row.b : '', room = Math.max(0.4, top - foot - 1.2); // room: the most a roof may take of the height
        let shape = row && row.shape, rise = 0, known = !!shape, rcol = row && row.rcol, box = B;
        if (!shape) { // nobody has written it down: guess from what kind of building it is, its outline and where it stands
          if (/^(church|cathedral|chapel)$/.test(kindOf) && !lift) { shape = fill > 0.6 ? 'gabled' : 'inset'; rise = Math.min(B.Wd * 1.05, room * 0.45); }
          else if (kindOf === 'greenhouse') { shape = 'gabled'; rise = Math.min(B.Wd * 0.4, room * 0.5); rcol = rcol || ROOFMAT.glass; }
          else if (kindOf === 'hangar') { shape = 'round'; rise = Math.min(B.Wd * 0.5, room * 0.6); rcol = rcol || ROOFMAT.metal; }
          else if (/^(garage|garages|carport|shed|hut|roof|industrial|warehouse|stadium|train_station|mosque|synagogue|temple|shrine)$/.test(kindOf) || lift || !small || ar < 25 || H <= 3.2 || seed2 >= RG.pitch) shape = 'flat';
          else if (fill > 0.8 && RX.length === 1 && RX[0].length <= 8 && B.Wd < 8.5) { shape = B.L > B.Wd * 1.25 && seed3 < 0.72 ? 'gabled' : 'hipped'; rise = Math.min(B.Wd * RG.steep, 6.5, room); }
          else shape = 'inset';
        } else {
          if (row.across) box = { ...B, ux: B.vx, uz: B.vz, vx: -B.ux, vz: -B.uz, L: B.Wd, Wd: B.L };
          if ((shape === 'hipped' || shape === 'gabled' || shape === 'halfhip') && (fill < 0.62 || RX.length > 1)) shape = 'inset'; // an L or a ring: the roof follows the outline
          const w = box.Wd, guess = shape === 'pyramidal' ? Math.min(Math.max(w, 1.5), H * 0.6) : shape === 'dome' ? Math.min(w, H * 0.7) : shape === 'onion' ? Math.min(w * 2.2, H * 0.75) : shape === 'skillion' ? Math.min(w * 0.45, 3.2, H * 0.4) : shape === 'round' ? Math.min(w * 0.6, H * 0.45) : shape === 'mansard' ? Math.min(3.4, H * 0.4) : shape === 'flat' ? 0 : Math.min(w * 0.78, H * 0.45 + 0.8, 9);
          rise = Math.min(row.rh > 0 ? row.rh : row.rl > 0 ? row.rl * 2.9 : guess, room);
        }
        const pitched = shape !== 'flat', roof = rcol || (pitched ? RG.roof[(seed2 * RG.roof.length * 0.999) | 0] : RG.flat[(seed2 * RG.flat.length * 0.999) | 0]);
        // roof that slopes in from the eaves all round (the old way, and still the best for outlines that are not boxes)
        let din = 0, tops = null, eave = top, ridge = top, planes = null, rad = null;
        if (shape === 'inset' || shape === 'mansard') {
          let d = shape === 'mansard' ? Math.min(1.6, B.Wd * 0.35) : Math.min(0.46 * ((2 * ar) / per), 6.2);
          for (let t = 0; t < 3 && !tops; t++, d *= 0.55) { const rs = []; let ok = true; for (let q = 0; q < RX.length && ok; q++) { const r = inset(RX[q], RZ[q], RX[q].length, d, 1); if (r) rs.push(r); else ok = false; } if (ok) { tops = rs; din = d; } }
          if (tops) { if (!rise) rise = Math.min(din * (0.36 + 0.58 * RG.steep), room); if (known) { eave = Math.max(foot + 1.2, top - rise); ridge = eave + rise; } else { eave = Math.max(foot + 2.4, top - rise * 0.55); ridge = eave + rise; } } else shape = 'flat';
        } else if (pitched) {
          if (known) { eave = Math.max(foot + 0.6, top - rise); ridge = eave + rise; } else { eave = Math.max(foot + 2.4, top - rise * 0.55); ridge = eave + rise; }
          if (shape === 'pyramidal' || shape === 'dome' || shape === 'onion') { let ax = 0, az = 0, aa = 0; const X = RX[0], Z = RZ[0], n = X.length; for (let i = 0; i < n; i++) { const e = (i + 1) % n, w = X[i] * Z[e] - X[e] * Z[i]; aa += w; ax += (X[i] + X[e]) * w; az += (Z[i] + Z[e]) * w; } rad = Math.abs(aa) > 1e-6 ? [ax / (3 * aa), az / (3 * aa)] : [B.cx, B.cz]; }
          else if (shape === 'skillion') { let qx = box.vx * (seed3 < 0.5 ? 1 : -1), qz = box.vz * (seed3 < 0.5 ? 1 : -1); if (row && row.dir !== null) { qx = Math.sin((row.dir * PI) / 180); qz = -Math.cos((row.dir * PI) / 180); } let q0 = 1e9, q1 = -1e9; for (let i = 0; i < RX[0].length; i++) { const v = RX[0][i] * qx + RZ[0][i] * qz; if (v < q0) q0 = v; if (v > q1) q1 = v; } const k = rise / Math.max(0.5, q1 - q0); planes = [[-k * qx, -k * qz, eave + rise + k * q0]]; }
          else planes = facesOf(shape, box, eave, rise, seed3);
        }
        if (!tops && !planes && !rad) eave = ridge = top; // no roof came of it: a flat top at the full height
        const floors = Math.max(1, row && row.levels > 0 && row.levels < 200 ? Math.round(row.levels) : Math.round((eave - base) / (kind === 3 ? 5 : 3.15))), first = vtx, bx = cell * 6;
        for (let i = 0; i < RX[0].length; i++) { const px = RX[0][i], pz = RZ[0][i]; if (px < boxes[bx]) boxes[bx] = px; if (px > boxes[bx + 3]) boxes[bx + 3] = px; if (pz < boxes[bx + 2]) boxes[bx + 2] = pz; if (pz > boxes[bx + 5]) boxes[bx + 5] = pz; } if (foot < boxes[bx + 1]) boxes[bx + 1] = foot; if (ridge > boxes[bx + 4]) boxes[bx + 4] = ridge;

        /* ---- walls, up to the eaves ---- */
        const vFoot = -((base - foot) / ((eave - base) / floors));
        for (let q = 0; q < RX.length; q++) {
          const X = RX[q], Z = RZ[q], n = X.length;
          for (let i = 0; i < n; i++) {
            const e = (i + 1) % n, dx = X[e] - X[i], dz = Z[e] - Z[i], l = Math.hypot(dx, dz); if (l < 0.05) continue;
            const nx = dz / l, nz = -dx / l, cols = l < 1.6 ? 0 : Math.max(1, Math.round(l / (kind === 3 ? 5.5 : kind === 2 ? 3 : 2.75)));
            const a = V(X[i], foot, Z[i], base, nx, 0, nz, kind, 0, vFoot, wall, seed), b = V(X[e], foot, Z[e], base, nx, 0, nz, kind, cols, vFoot, wall, seed), c = V(X[e], eave, Z[e], base, nx, 0, nz, kind, cols, floors, wall, seed), d = V(X[i], eave, Z[i], base, nx, 0, nz, kind, 0, floors, wall, seed);
            tri(a, c, b); tri(a, d, c);
            if (tops) {
              const [tx, tz] = tops[q], sl = Math.hypot(ridge - eave, din), ny = din / sl, nh = (ridge - eave) / sl;
              const g = V(X[i], eave, Z[i], base, nx * nh, ny, nz * nh, 8, 0, 0, roof, seed), h = V(X[e], eave, Z[e], base, nx * nh, ny, nz * nh, 8, 0, 0, roof, seed), k = V(tx[e], ridge, tz[e], base, nx * nh, ny, nz * nh, 8, 0, 0, roof, seed), w = V(tx[i], ridge, tz[i], base, nx * nh, ny, nz * nh, 8, 0, 0, roof, seed);
              tri(g, k, h); tri(g, w, k);
            }
          }
        }
        /* a flat piece of roof: an outline with holes, every corner lifted to yOf(x, z) */
        const lid = (rings, yOf, nx, ny, nz, st) => {
          const flat = [], holes = [], vs = []; rings.forEach((P, q) => { if (q) holes.push(flat.length / 2); for (const p of P) { flat.push(p[0], p[1]); vs.push(V(p[0], yOf(p[0], p[1]), p[1], base, nx, ny, nz, st, 0, 0, roof, seed)); } });
          const t = triangulate(flat, holes); for (let i = 0; i < t.length; i += 3) { const a = t[i], b = t[i + 1], c = t[i + 2], up = (flat[b * 2] - flat[a * 2]) * (flat[c * 2 + 1] - flat[a * 2 + 1]) - (flat[c * 2] - flat[a * 2]) * (flat[b * 2 + 1] - flat[a * 2 + 1]); if (up < 0) tri(vs[a], vs[b], vs[c]); else tri(vs[a], vs[c], vs[b]); }
        };
        if (planes) { // each face is the part of the outline where it is the lowest; under its outer edges the wall goes up to meet it
          for (let i = 0; i < planes.length; i++) {
            const [a, b, c] = planes[i], rings = [];
            for (let q = 0; q < RX.length; q++) { let P = []; for (let k = 0; k < RX[q].length; k++) P.push([RX[q][k], RZ[q][k], 1]); for (let j = 0; j < planes.length && P.length; j++) if (j !== i) P = cut(P, planes[j][0] - a, planes[j][1] - b, planes[j][2] - c); P = tidy(P); if (!P) { if (!q) break; continue; } rings.push(P); }
            if (!rings.length) continue; const l = Math.hypot(a, b, 1), yOf = (px, pz) => Math.max(eave, a * px + b * pz + c);
            lid(rings, yOf, -a / l, 1 / l, -b / l, Math.abs(a) + Math.abs(b) > 0.03 ? 8 : 9);
            for (const P of rings) for (let k = 0; k < P.length; k++) { if (!P[k][2]) continue; const A = P[k], E = P[(k + 1) % P.length], ha = yOf(A[0], A[1]), he = yOf(E[0], E[1]); if (Math.max(ha, he) < eave + 0.04) continue; const dx = E[0] - A[0], dz = E[1] - A[1], l2 = Math.hypot(dx, dz); if (l2 < 0.02) continue; const nx = dz / l2, nz = -dx / l2;
              const p = V(A[0], eave, A[1], base, nx, 0, nz, 7, 0, 0, wall, seed), q2 = V(E[0], eave, E[1], base, nx, 0, nz, 7, 0, 0, wall, seed), r2 = V(E[0], he, E[1], base, nx, 0, nz, 7, 0, 0, wall, seed), s2 = V(A[0], ha, A[1], base, nx, 0, nz, 7, 0, 0, wall, seed); tri(p, r2, q2); tri(p, s2, r2); }
          }
        } else if (rad) { // rings of the outline, shrinking towards the middle as they rise: a point, a dome, an onion
          const prof = shape === 'dome' ? [0, 1, 2, 3, 4, 5].map(k => [Math.cos((k / 5) * PI * 0.5), Math.sin((k / 5) * PI * 0.5)]) : shape === 'onion' ? [[1, 0], [1.16, 0.1], [1.24, 0.24], [1.12, 0.42], [0.72, 0.6], [0.34, 0.74], [0.12, 0.86], [0, 1]] : [[1, 0], [0, 1]];
          const X = RX[0], Z = RZ[0], n = X.length, at2 = (i, k) => [rad[0] + (X[i] - rad[0]) * prof[k][0], eave + rise * prof[k][1], rad[1] + (Z[i] - rad[1]) * prof[k][0]];
          for (let k = 0; k + 1 < prof.length; k++) for (let i = 0; i < n; i++) {
            const e = (i + 1) % n, A = at2(i, k), E = at2(e, k), F = at2(e, k + 1), Dn = at2(i, k + 1), ux = Dn[0] - A[0], uy = Dn[1] - A[1], uz = Dn[2] - A[2], wx = E[0] - A[0], wy = E[1] - A[1], wz = E[2] - A[2]; let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz); if (l < 1e-6) continue; nx /= l; ny /= l; nz /= l;
            const p = V(A[0], A[1], A[2], base, nx, ny, nz, 8, 0, 0, roof, seed), q2 = V(E[0], E[1], E[2], base, nx, ny, nz, 8, 0, 0, roof, seed), s2 = V(Dn[0], Dn[1], Dn[2], base, nx, ny, nz, 8, 0, 0, roof, seed);
            if (prof[k + 1][0] > 0.001) { const r2 = V(F[0], F[1], F[2], base, nx, ny, nz, 8, 0, 0, roof, seed); tri(p, r2, q2); tri(p, s2, r2); } else tri(p, s2, q2);
          }
        } else { // the flat part: the whole top, or what is left in the middle of a roof that slopes in
          const rings = []; for (let q = 0; q < RX.length; q++) { const X = tops ? tops[q][0] : RX[q], Z = tops ? tops[q][1] : RZ[q], P = []; for (let i = 0; i < X.length; i++) P.push([X[i], Z[i]]); rings.push(P); }
          lid(rings, () => ridge, 0, 1, 0, tops ? 8 : 9);
        }
        // outline kept for walking into walls, clicking and matching with other data; courtyards too
        const X = RX[0], Z = RZ[0]; ring.need(X.length * 2); for (let i = 0; i < X.length; i++) { ring.a[ring.n++] = X[i]; ring.a[ring.n++] = Z[i]; } start.push(ring.n / 2);
        for (let q = 1; q < RX.length; q++) { hole.need(RX[q].length * 2); for (let i = 0; i < RX[q].length; i++) { hole.a[hole.n++] = RX[q][i]; hole.a[hole.n++] = RZ[q][i]; } hstart.push(hole.n / 2); } hown.push(hstart.length - 1);
        // how solid it is: underside, eaves, top, and the shape of the roof, for standing on it
        solid.need(5); const sk = solid.n; solid.a[sk] = foot + y0; solid.a[sk + 1] = eave + y0; solid.a[sk + 2] = ridge + y0; solid.a[sk + 3] = 0; solid.a[sk + 4] = roofp.n; solid.n += 5;
        if (tops) { solid.a[sk + 3] = 1; roofp.need(1); roofp.a[roofp.n++] = din; }
        else if (planes) { solid.a[sk + 3] = 2; roofp.need(1 + planes.length * 3); roofp.a[roofp.n++] = planes.length; for (const f of planes) { roofp.a[roofp.n++] = f[0]; roofp.a[roofp.n++] = f[1]; roofp.a[roofp.n++] = f[2] + y0; } }
        else if (rad) { solid.a[sk + 3] = 3; let rm = 0; for (let i = 0; i < X.length; i++) rm = Math.max(rm, Math.hypot(X[i] - rad[0], Z[i] - rad[1])); roofp.need(4); roofp.a[roofp.n++] = rad[0]; roofp.a[roofp.n++] = rad[1]; roofp.a[roofp.n++] = rm; roofp.a[roofp.n++] = shape === 'pyramidal' ? 0 : 1; }
        info.need(8); const k = info.n; info.a[k] = base + y0; info.a[k + 1] = ridge + y0; info.a[k + 2] = first; info.a[k + 3] = vtx - first; put((x + cx / ext) / s, (y + cy / ext) / s, 0, tmp, 0); info.a[k + 4] = tmp[0]; info.a[k + 5] = tmp[2]; info.a[k + 6] = ar; info.a[k + 7] = H; info.n += 8;
        const e = cell * 4; if (size > 3400) cells[e + 1] = idx.n; if (size > 1100) cells[e + 2] = idx.n; cells[e + 3] = idx.n;
      }
    }
    while (at < 15) { at++; cells.fill(idx.n, at * 4, at * 4 + 4); }
    const out = { y0, cells, boxes, pos: pos.done(), nrm: nrm.done(), uvs: uvs.done(), col: col.done(), idx: idx.done(), ring: ring.done(), start: new Uint32Array(start), hole: hole.done(), hstart: new Uint32Array(hstart), hown: new Uint32Array(hown), solid: solid.done(), roofp: roofp.done(), info: info.done(), trees: plant(T, x, y, z, high, put, y0, lat) };
    return [out, [out.pos.buffer, out.nrm.buffer, out.uvs.buffer, out.col.buffer, out.idx.buffer, out.ring.buffer, out.start.buffer, out.hole.buffer, out.hstart.buffer, out.hown.buffer, out.solid.buffer, out.roofp.buffer, out.info.buffer, out.trees.at.buffer, out.trees.look.buffer, cells.buffer, boxes.buffer]];
  }
  /* flat shapes cut into triangles for the page: [{ ring: [x, z, ...], holes: [[x, z, ...]] }] */
  function tri(j) { const out = j.polys.map(p => { const flat = Array.from(p.ring), holes = []; for (const h of p.holes || []) { holes.push(flat.length / 2); for (const v of h) flat.push(v); } return new Uint32Array(triangulate(flat, holes)); }); return [out, out.map(a => a.buffer)]; }

  /* Trees stand where the map says there is wood, park or garden, never on roads or roofs. */
  function plant(T, x, y, z, high, put, y0, lat) {
    const n = 512, { x: g } = canvas(n, 'tree'), L = T.layers, s = 2 ** z;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, n, n);
    const each = (name, fn) => { const l = L[name]; if (!l) return; const a = aim(g, n, z, x, y, z, l.extent); for (const f of l.feats) for (const r of T.geom(f)) fn(f, r, a); };
    const fill = (r, v) => { g.fillStyle = `rgb(${v},0,0)`; g.beginPath(); pathOf(g, r, true); g.fill(); };
    each('landcover', (f, r) => { const c = f.p.class, u = f.p.subclass; const v = c === 'wood' ? 235 : u === 'park' || u === 'garden' ? 46 : u === 'scrub' ? 60 : u === 'village_green' || u === 'grass' ? 20 : c === 'wetland' ? 30 : u === 'orchard' ? 90 : 0; if (v) fill(r, v); });
    each('landuse', (f, r) => { const v = { cemetery: 95, zoo: 80, pitch: 0, track: 0, playground: 25, railway: 0, industrial: 0 }[f.p.class]; if (v !== undefined && f.type === 3) fill(r, v); });
    g.strokeStyle = g.fillStyle = '#000'; g.lineCap = 'round';
    each('water', (f, r) => fill(r, 0));
    each('transportation', (f, r, a) => { if (f.p.brunnel === 'tunnel' || f.type !== 2) return; g.lineWidth = ((ROAD[f.p.class] || [4])[0] + 4.5) * a.m; g.beginPath(); pathOf(g, r); g.stroke(); });
    each('building', (f, r, a) => { g.lineWidth = 5 * a.m; g.beginPath(); pathOf(g, r, true); g.fill(); g.stroke(); });
    const M = g.getImageData(0, 0, n, n).data, S = (2 * PI * R * Math.cos(latOf((y + 0.5) / s))) / s, cell = 8.5, k = Math.floor(S / cell), rnd = rng(x * 73856093 ^ y * 19349663);
    const cold = Math.min(1, Math.max(0, (Math.abs(lat) - 38) / 26)), warm = Math.abs(lat) < 25;
    const bins = Array.from({ length: 16 }, () => []), t = [0, 0, 0];
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
      const a = (i + rnd()) / k, b = (j + rnd()) / k, r1 = rnd(), r2 = rnd(), r3 = rnd(), d = M[(Math.floor(b * n) * n + Math.floor(a * n)) * 4];
      if (d < 6 || r1 * 255 > d) continue;
      const mx = (x + a) / s, my = (y + b) / s, h = high(mx, my), wood = d > 180, kind = warm ? 2 : r2 < cold * (wood ? 0.6 : 0.2) + (h > 900 ? 0.4 : 0) ? 1 : 0;
      put(mx, my, h, t, 0);
      bins[Math.min(3, (b * 4) | 0) * 4 + Math.min(3, (a * 4) | 0)].push([t[0], t[1] - y0, t[2], (wood ? 11 : 8) * (0.62 + r3 * 0.75), kind, r3, r2, rnd()]);
    }
    let total = 0; for (const b of bins) { b.sort((p, q) => p[7] - q[7]); total += b.length; }
    const at = new Float32Array(total * 4), look = new Uint8Array(total * 4), from = [0]; let o = 0;
    for (const b of bins) { for (const q of b) { at.set(q.slice(0, 4), o * 4); look[o * 4] = q[4]; look[o * 4 + 1] = q[5] * 255; look[o * 4 + 2] = q[6] * 255; look[o * 4 + 3] = q[7] * 255; o++; } from.push(o); }
    return { at, look, from };
  }

  /* ------------------------------------------------------------------ job: points of interest already in the map tiles */
  async function pois({ x, y }) {
    const T = await vector(14, x, y), l = T.layers.poi, out = [], s = 2 ** 14;
    if (l) for (const f of l.feats) { const g = T.geom(f)[0] || []; for (const r of g) { const a = r[0] / l.extent, b = r[1] / l.extent; if (a < 0 || b < 0 || a >= 1 || b >= 1) continue; out.push({ c: f.p.class, s: f.p.subclass, n: f.p.name || f.p['name:latin'] || '', lat: (latOf((y + b) / s) * 180) / PI, lon: ((x + a) / s) * 360 - 180 }); } }
    return [out, []];
  }

  /* named points out of any vector tile */
  async function features(j) {
    const T = await memo(xvecCache, j.url, () => gate(j.url, 4, async () => { const r = await get(j.url, 2, 60000); return r ? readTile(await r.arrayBuffer()) : EMPTY; })), l = T.layers[j.layer], out = [], s = 2 ** j.z;
    if (l) for (const f of l.feats) { if (!passes(f.p, j.when)) continue; const g = (T.geom(f)[0] || [])[0]; if (!g) continue; const a = g[0] / l.extent, b = g[1] / l.extent; if (a < 0 || b < 0 || a >= 1 || b >= 1) continue; out.push({ lat: (latOf((j.y + b) / s) * 180) / PI, lon: ((j.x + a) / s) * 360 - 180, p: f.p }); }
    return [out, []];
  }

  const JOBS = { ground, city, pois, features, tri };
  self.onmessage = async e => {
    const m = e.data;
    if (m.type === 'config') { Object.assign(cfg, m.cfg); letters(m.cfg.fonts); return; }
    if (m.type === 'overlays') { overlays = m.list; return; }
    if (m.type === 'shapes') { if (m.data) overlayData.set(m.id, m.data); else overlayData.delete(m.id); return; }
    try { const [out, move] = await JOBS[m.type](m); self.postMessage({ id: m.id, ok: true, out }, move); }
    catch (err) { self.postMessage({ id: m.id, ok: false, error: String((err && err.message) || err) }); }
  };
};
