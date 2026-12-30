// 露米的 3D 引擎（小尺寸版）：只建露米一隻，用一張小畫布，省電省效能
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js';

export const LOOKS = ['海流', '星雲', '果凍', '珍珠'];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- 材質：每一種外觀都在著色器裡即時流動 ---------- */
const NOISE = `
uniform float uT,uFront,uMatte,uAlpha; uniform int uA,uB; uniform highp sampler3D uN; uniform vec3 uO; varying vec3 vP;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){return texture(uN,x*.125).r;}
float fb(vec3 p){return ns(p)*.6+ns(p*2.1+3.)*.28+ns(p*4.3+7.)*.12;}
float stars(vec3 p,float s,float th){vec3 q=p*s,i=floor(q);float r=h3(i+.5);if(r<th)return 0.;
 vec3 o=vec3(h3(i+1.7),h3(i+4.1),h3(i+8.3))*.5+.25;float d=length(fract(q)-o);
 return smoothstep(.17,.0,d)*(.55+.45*sin(uT*2.5+r*400.));}
struct Lk{vec3 c;vec3 e;float r;float i;};
Lk look(int k,vec3 p){Lk o;vec3 w=vec3(fb(p*.9+uT*.10),fb(p*.9+5.-uT*.08),fb(p*.9+9.));float n=fb(p*.8+w*1.7);float y=clamp(p.y*.42+.5,0.,1.);
 if(k==0){float d=fb(p*vec3(.8,1.5,.8)+w*1.3+vec3(0.,-uT*.12,0.));
  o.c=mix(vec3(.004,.07,.52),vec3(.0,.42,.72),smoothstep(.25,.62,d+y*.18-.05));o.c=mix(o.c,vec3(.10,.86,.80),smoothstep(.50,.78,d+y*.16));
  float l=abs(fract(d*5.)-.5);float fo=smoothstep(.07,.0,l)*smoothstep(.40,.62,d);o.c=mix(o.c,vec3(.86,1.,.97),fo*.75);o.e=o.c*.10+fo*.12;o.r=.16;o.i=.15;}
 else if(k==1){o.c=mix(vec3(.030,.012,.20),vec3(.20,.05,.62),smoothstep(.25,.6,n));o.c=mix(o.c,vec3(.85,.10,.52),smoothstep(.52,.76,w.x*.5+n*.55)*.9);
  o.c=mix(o.c,vec3(.05,.55,1.),smoothstep(.50,.72,w.y*.6+n*.45)*.85);float s=stars(p,5.,.70)+stars(p+3.,9.,.80)*.8;o.e=o.c*.32+s*vec3(1.,.95,.85)*1.5;o.r=.14;o.i=.3;}
 else if(k==2){float g=y+ (n-.5)*.9;o.c=mix(vec3(1.,.30,.27),vec3(1.,.55,.30),smoothstep(.05,.40,g));o.c=mix(o.c,vec3(1.,.56,.74),smoothstep(.36,.60,g));
  o.c=mix(o.c,vec3(.56,.50,1.),smoothstep(.62,.95,g));o.e=o.c*.13;o.r=.22;o.i=.12;}
 else if(k==4){float d=fb(p*vec3(.9,1.4,.9)+w*1.5+vec3(0.,-uT*.16,0.));o.c=mix(vec3(.80,.30,.02),vec3(1.,.60,.06),smoothstep(.25,.55,d+y*.15));o.c=mix(o.c,vec3(1.,.88,.42),smoothstep(.52,.74,d+y*.12));float s=stars(p,5.,.62)+stars(p+3.,9.,.74)*.8;o.e=o.c*.30+s*vec3(1.,.93,.62)*1.8;o.r=.13;o.i=.12;}
 else{float a=n*1.6+y*.7+uT*.03;vec3 q=.5+.5*cos(6.283*(a+vec3(0.,.33,.67)));o.c=mix(vec3(.93,.91,.94),q,.20);o.e=o.c*.05;o.r=.17;o.i=1.;}
 return o;}
Lk mixLook(vec3 p){Lk b=look(uB,p);if(uFront>=1.)return b;Lk a=look(uA,p);float d=distance(p,uO)/3.4+(ns(p*3.)-.5)*.16;float f=uFront*1.25-.1;
 float m=smoothstep(f+.03,f-.03,d),g=smoothstep(.09,.0,abs(d-f));a.c=mix(a.c,b.c,m);a.e=mix(a.e,b.e,m)+g*vec3(1.,.74,.22)*1.3;a.r=mix(a.r,b.r,m);a.i=mix(a.i,b.i,m);return a;}`;

// 花紋用的 3D 雜訊貼圖：開場做一次，之後每一格只要查表
let nT; function noiseTex() { if (nT) return nT; const N = 32, L = 8, C = N / L, g = [], d = new Uint8Array(N * N * N); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 * 2 - 1; for (let i = 0; i < L * L * L; i++) g.push(rnd(), rnd(), rnd());
  const fd = t => t * t * t * (t * (t * 6 - 15) + 10), mx = (a, b, t) => a + (b - a) * t; let q = 0;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / C, Y = y / C, Z = z / C, i = X | 0, j = Y | 0, k = Z | 0, a = X - i, b = Y - j, c = Z - k, D = (e, f, h) => { const n = (((k + h) % L) * L * L + ((j + f) % L) * L + (i + e) % L) * 3; return g[n] * (a - e) + g[n + 1] * (b - f) + g[n + 2] * (c - h); }, u = fd(a), v = fd(b), w = fd(c);
    const r = mx(mx(mx(D(0, 0, 0), D(1, 0, 0), u), mx(D(0, 1, 0), D(1, 1, 0), u), v), mx(mx(D(0, 0, 1), D(1, 0, 1), u), mx(D(0, 1, 1), D(1, 1, 1), u), v), w); d[q++] = Math.max(0, Math.min(255, (.5 + .78 * r) * 255)); }
  nT = new THREE.Data3DTexture(d, N, N, N); nT.format = THREE.RedFormat; nT.type = THREE.UnsignedByteType; nT.minFilter = nT.magFilter = THREE.LinearFilter; nT.wrapS = nT.wrapT = nT.wrapR = THREE.RepeatWrapping; nT.unpackAlignment = 1; nT.needsUpdate = true; return nT; }

function skin(u, opt = {}) {
  const m = new THREE.MeshStandardMaterial({ transparent: !!opt.glass, side: opt.side ?? THREE.FrontSide, depthWrite: opt.dw ?? true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;uniform float uT,uWob;attribute float aS;attribute float aH;`)
      .replace('#include <begin_vertex>', `vec3 transformed=position;vP=position;
      transformed+=normal*uWob*(sin(position.y*4.+uT*2.2)+sin(position.x*3.5-uT*1.7))*.5;
      transformed.x+=sin(uT*1.9-aS*4.2+aH)*aS*aS*.24;transformed.z+=cos(uT*1.5-aS*3.6+aH*1.7)*aS*aS*.18;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE)
      .replace('#include <color_fragment>', `Lk L=mixLook(vP);diffuseColor.rgb=L.c;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(L.r,.78,uMatte);`)
      .replace('#include <emissivemap_fragment>', `float fr=pow(clamp(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),0.,1.),2.4);
        totalEmissiveRadiance+=L.e+mix(L.c,vec3(1.),.45)*fr*(.35+uMatte*.45);diffuseColor.a=mix(1.,mix(uAlpha,1.,fr),step(uAlpha,.999));`)
      // 邊緣取樣可能算出無效值，換回本色，輪廓才會平滑
      .replace('#include <opaque_fragment>', `vec3 safe=L.c*.8+L.e+fr*.25;if(any(isnan(outgoingLight))||any(isinf(outgoingLight)))outgoingLight=safe;outgoingLight=clamp(outgoingLight,vec3(0.),vec3(14.));
        float gz=abs(dot(normalize(vNormal),normalize(vViewPosition)));outgoingLight=mix(max(outgoingLight,safe*.9),outgoingLight,smoothstep(.0,.22,gz));\n#include <opaque_fragment>`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>`);
  };
  m.customProgramCacheKey = () => 'skin' + (opt.matte ? 1 : 0) + (opt.glass ? 1 : 0);
  return m;
}

/* ---------- 造型 ---------- */
function blob(detail, fn) { // 沒有接縫的球，逐點塑形
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, map = new Map(), pos = [], idx = [], v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const k = Math.round(v.x * 1e4) + ',' + Math.round(v.y * 1e4) + ',' + Math.round(v.z * 1e4);
    let j = map.get(k); if (j === undefined) { j = pos.length / 3; map.set(k, j); const q = fn(v.clone()); pos.push(q.x, q.y, q.z); } idx.push(j);
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fill(o); o.setIndex(idx); o.computeVertexNormals(); return o;
}
function fill(o) { const n = o.attributes.position.count; for (const a of ['aS', 'aH']) if (!o.attributes[a]) o.setAttribute(a, new THREE.Float32BufferAttribute(new Float32Array(n), 1)); return o; }

const dropShape = d => { const t = Math.acos(clamp(d.y, -1, 1)), ph = Math.atan2(d.z, d.x), r = 1.2 * Math.pow(Math.sin(t), .96) * Math.pow(Math.sin(t / 2), 1.02);
  const y = Math.cos(t) * 1.12 - .12 + .16 * Math.pow(Math.max(0, Math.cos(t)), 3), b = Math.max(0, y - .2); return V(Math.cos(ph) * r + b * b * .22, y, Math.sin(ph) * r * .96); };
const bellShape = d => { const c = clamp(d.y, -1, 1), ph = Math.atan2(d.z, d.x), s = Math.pow(Math.sqrt(1 - c * c), .82), m = Math.exp(-Math.pow((c + .22) * 3.4, 2));
  const r = s * (1.1 + m * (.10 + .055 * Math.cos(ph * 9))), y = c * .98 + sstep(-.15, -1, c) * 1.12 + .3 + m * .035 * Math.cos(ph * 9 + 1.5); return V(Math.cos(ph) * r, y, Math.sin(ph) * r); };
const LOBES = [[0, -.04, .06, .9], ...[[90, .5], [48, .46], [132, .46], [8, .47], [172, .47], [-32, .45], [212, .45], [-68, .42], [248, .42]].map(([a, r]) => [Math.cos(a * Math.PI / 180) * .74, Math.sin(a * Math.PI / 180) * .66 - .04, .0, r]), [.4, .3, -.6, .5], [-.4, .3, -.6, .5], [0, -.3, -.65, .52]];
const cloudShape = d => { let s = 0; for (const [x, y, z, r] of LOBES) { const b = d.x * x + d.y * y + d.z * z, q = b * b - (x * x + y * y + z * z - r * r); if (q > 0) s += Math.exp(26 * (b + Math.sqrt(q))); } return d.multiplyScalar(Math.log(s) / 26); };

function tentacles() { // 觸手：一次建好，擺動交給著色器
  const pos = [], idx = [], S = [], H = [], N = 26, M = 9;
  const add = (cx, cz, len, rad, hh, frill) => { const b = pos.length / 3;
    for (let i = 0; i <= N; i++) { const s = i / N, r = rad * (1 - s * .82) * (1 + frill * Math.sin(s * 34 + hh)) + .004;
      for (let j = 0; j < M; j++) { const a = j / M * 6.2832; pos.push(cx * (1 - s * .25) + Math.cos(a) * r, .28 - s * len, cz * (1 - s * .25) + Math.sin(a) * r); S.push(s); H.push(hh);
        if (i < N) { const n = (j + 1) % M; idx.push(b + i * M + j, b + i * M + n, b + (i + 1) * M + j, b + i * M + n, b + (i + 1) * M + n, b + (i + 1) * M + j); } } } };
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .35; add(Math.cos(a) * .82, Math.sin(a) * .82, 1.35 + (i * 37 % 5) * .1, .06, i * 1.3, 0); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .8; add(Math.cos(a) * .3, Math.sin(a) * .3, 1.55, .14, i * 2.1, .28); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setAttribute('aH', new THREE.Float32BufferAttribute(H, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function leaf() { const g = new THREE.PlaneGeometry(1, 1, 14, 20), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, t = p.getY(i) + .5, w = .24 * Math.pow(Math.sin(Math.PI * Math.pow(t, .8)), .8); p.setXYZ(i, u * w, t * .72, -t * t * .26 + u * u * .07 * Math.sin(t * 3.14)); }
  g.computeVertexNormals(); return g; }

const MAKE = { drop: () => blob(14, dropShape), leaf, ball: () => fill(new THREE.SphereGeometry(1, 16, 12)), smile: () => new THREE.TorusGeometry(.085, .017, 8, 18, Math.PI), happy: () => new THREE.TorusGeometry(.085, .026, 8, 18, Math.PI) };
const G = {}, geo = () => { for (const k in MAKE) G[k] ||= MAKE[k](); return G; };
export async function prepare(pause) { noiseTex(); await pause(); for (const k in MAKE) { G[k] ||= MAKE[k](); await pause(); } }
const ink = new THREE.MeshStandardMaterial({ color: 0x120d1c, roughness: .12 }), white = new THREE.MeshBasicMaterial({ color: 0xffffff }), blushM = new THREE.MeshBasicMaterial({ color: 0xff6f8d, transparent: true, opacity: .5, depthWrite: false });
const green = new THREE.MeshStandardMaterial({ color: 0x4fbf3a, roughness: .3, side: THREE.DoubleSide });
let shTex; function shadowTex() { if (shTex) return shTex; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(20,10,40,.5)'); g.addColorStop(.5, 'rgba(20,10,40,.18)'); g.addColorStop(1, 'rgba(20,10,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return shTex = new THREE.CanvasTexture(c); }

function tagTex(name) { const c = document.createElement('canvas'); c.width = 496; c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#ffd45e'; x.beginPath(); x.roundRect(4, 4, 488, 152, 76); x.fill(); x.strokeStyle = '#fff3c4'; x.lineWidth = 9; x.beginPath(); x.roundRect(14, 14, 468, 132, 66); x.stroke(); x.fillStyle = '#4a2600'; x.font = '900 92px "Chiron GoRound TC","Arial Rounded MT Bold",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, 248, 86); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
let glT; function glowTex() { if (glT) return glT; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,245,1)'); g.addColorStop(.35, 'rgba(255,140,225,.5)'); g.addColorStop(1, 'rgba(255,110,220,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return glT = new THREE.CanvasTexture(c); }

const KINDS = {
  drop: { geo: 'drop', look: 2, face: [.0, -.3, .3], eye: 1, sy: -1.42 },
  jelly: { geo: 'bell', look: 1, face: [0, .42, .3], eye: 1, sy: -1.62 },
  cloud: { geo: 'cloud', look: 2, face: [0, -.02, .28], eye: 1, sy: -1.36 },
};

export class Pet {
  constructor(kind, seed = 0) {
    const g = geo(), K = this.K = KINDS[kind]; this.kind = kind; this.t = seed * 3.1; this.scene = new THREE.Scene();
    this.u = { uT: { value: 0 }, uFront: { value: 1 }, uA: { value: K.look }, uB: { value: K.look }, uO: { value: V(0, 0, 1) }, uMatte: { value: kind === 'cloud' ? 1 : 0 }, uAlpha: { value: 1 }, uWob: { value: kind === 'cloud' ? .012 : .022 }, uN: { value: noiseTex() } };
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.scene.add(this.root); if (kind === 'drop') this.root.scale.setScalar(.84);
    const M = opt => skin(this.u, { matte: kind === 'cloud', ...opt }), put = (ge, m, s, p, par = this.body) => { const o = new THREE.Mesh(ge, m); if (s) o.scale.set(...s); if (p) o.position.set(...p); par.add(o); return o; };
    let main;
    if (kind === 'jelly') {
      const ua = { ...this.u, uAlpha: { value: .62 } }, back = skin(ua, { glass: 1, side: THREE.BackSide, dw: false }), front = skin(ua, { glass: 1 }), tm = skin({ ...this.u, uAlpha: { value: .72 }, uWob: { value: 0 } }, { glass: 1 });
      put(g.bell, back).renderOrder = 1; put(g.ten, tm).renderOrder = 2; main = put(g.bell, front); main.renderOrder = 3;
      this.core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.core.scale.set(1.3, 1.1, 1); this.core.position.set(0, .72, -.1); this.body.add(this.core); this.core.renderOrder = 2;
    } else {
      const m = M(); main = put(g[K.geo], m);
      if (kind === 'drop') {
        this.feet = [put(g.ball, m, [.25, .15, .3], [-.36, -1.24, .22]), put(g.ball, m, [.25, .15, .3], [.36, -1.24, .22])];
        this.arms = [put(g.ball, m, [.13, .27, .15], [-.99, -.52, .22]), put(g.ball, m, [.13, .27, .15], [.99, -.52, .22])];
        this.sprout = new THREE.Group(); this.sprout.position.set(.19, 1.1, 0); this.body.add(this.sprout);
        put(new THREE.CylinderGeometry(.03, .045, .26, 10), green, 0, [0, .1, 0], this.sprout);
        this.lv = [-1, 1].map(s => { const l = put(g.leaf, green, [1.15, 1.1, 1.15], [0, .2, 0], this.sprout); l.rotation.set(.35, s * .5, -s * .95); return l; });
        // 露米的名牌
        const tag = new THREE.Mesh(new THREE.PlaneGeometry(.62, .2, 20, 1), new THREE.MeshBasicMaterial({ map: tagTex('Lumi'), transparent: true })), tp = tag.geometry.attributes.position; for (let i = 0; i < tp.count; i++) tp.setZ(i, -Math.pow(tp.getX(i), 2) * .5); tag.geometry.computeVertexNormals(); this.tag = tag;
        this.orb = [0, 1, 2].map(i => put(g.ball, m, [.085 - i * .018, .1 - i * .02, .085 - i * .018], 0, this.root));
      } else {
        this.feet = [put(g.ball, m, [.27, .19, .3], [-.4, -1.05, .3]), put(g.ball, m, [.27, .19, .3], [.4, -1.05, .3])];
        this.ears = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(s * .62, .86, .1); this.body.add(e); put(g.ball, m, [.27, .33, .2], [0, .14, 0], e); put(g.ball, new THREE.MeshPhysicalMaterial({ color: 0xff9fb6, roughness: .8, sheen: 1 }), [.15, .2, .1], [0, .14, .13], e); return e; });
        this.arms = [put(g.ball, m, [.17, .24, .2], [-.86, -.42, .55]), put(g.ball, m, [.17, .24, .2], [.86, -.42, .55])];
        this.puff = put(g.cloud, m, [.2, .15, .15], 0, this.root);
      }
    }
    // 五官貼在表面上
    this.face = new THREE.Group(); this.face.renderOrder = 5; this.body.add(this.face); this.scene.updateMatrixWorld(true);
    const probe = new THREE.Mesh(main.geometry, new THREE.MeshBasicMaterial()), rc = new THREE.Raycaster();
    const on = (x, y, lift, o) => { rc.set(V(x, y, 5), V(0, 0, -1)); const h = rc.intersectObject(probe)[0]; if (h) { o.position.copy(h.point).addScaledVector(h.face.normal, lift); o.lookAt(o.position.clone().add(h.face.normal.clone().add(V(0, 0, .8)))); } this.face.add(o); return o; };
    const [, fy, ex] = K.face; this.eyes = []; this.hap = [];
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); put(g.ball, ink, [.105, .145, .05], 0, e); put(g.ball, white, [.036, .042, .014], [.032, .055, .044], e); put(g.ball, white, [.017, .019, .01], [-.035, -.05, .045], e); this.eyes.push(on(s * ex, fy, .012, e));
      const h = new THREE.Group(); put(g.happy, ink, 0, 0, h); h.visible = false; this.hap.push(on(s * ex, fy - .03, .02, h));
      const b = on(s * (ex + .2), fy - .2, .012, new THREE.Group()); put(g.ball, blushM, [.105, .06, .012], 0, b);
    }
    const mo = on(0, fy - .13, .016, new THREE.Group()); this.smile = put(g.smile, ink, 0, [0, 0, 0], mo); this.smile.rotation.z = Math.PI; this.open = put(g.ball, ink, [.075, .07, .03], [0, -.05, 0], mo); this.open.visible = false; put(g.ball, new THREE.MeshBasicMaterial({ color: 0xff7a90 }), [.6, .42, .5], [0, -.45, .75], this.open);
    if (this.tag) on(0, -.76, .035, this.tag);
    this.face.traverse(o => o.renderOrder = 5);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.5), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false })); this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.y = K.sy - .12; this.shadow.renderOrder = -1; this.scene.add(this.shadow);
    // 光點
    const n = this.n = 44, pg = new THREE.BufferGeometry(); this.pp = new Float32Array(n * 3); this.pv = new Float32Array(n * 3); this.pl = new Float32Array(n); pg.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); pg.setAttribute('life', new THREE.BufferAttribute(this.pl, 1));
    this.pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 10 } }, vertexShader: `attribute float life;uniform float px;varying float l;varying float k;void main(){l=life;k=fract(position.x*7.+life*0.);vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=px*(.4+life);}`,
      fragmentShader: `varying float l;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float s=pow(p.x,.55)+pow(p.y,.55);float a=smoothstep(1.,.7,s)*min(1.,l*2.);if(a<.01)discard;vec3 au=mix(vec3(.98,.66,.08),vec3(1.,.95,.70),smoothstep(.75,.15,s));gl_FragColor=vec4(au,a);}` });
    this.pts = new THREE.Points(pg, this.pm); this.pts.frustumCulled = false; this.pts.renderOrder = 6; this.scene.add(this.pts);
    this.sq = 0; this.sv = 0; this.hop = 0; this.hv = 0; this.spin = 0; this.yaw = 0; this.pit = 0; this.lx = 0; this.ly = 0; this.blink = 2 + seed; this.mood = 'idle'; this.until = 0; this.pn = 0;
  }
  get look() { return this.u.uB.value; }
  setLook(i, at) { if (i === this.look && this.u.uFront.value >= 1) return; this.u.uA.value = this.look; this.u.uB.value = i; this.u.uFront.value = 0; this.u.uO.value.copy(at || V((Math.random() - .5), -1.1, .9)); this.sv -= 1.5; }
  tap() { this.sv = -7; this.hv = 3.4; this.burst(22); this.feel('happy', 1.1); }
  feel(m, sec = 1e9) { this.mood = m; this.until = this.t + sec; if (m === 'happy' && sec > 1.2) { this.hv = 4.2; this.spin = Math.PI * 2; this.burst(30); } if (m === 'sad') this.sv = -4; }
  burst(k) { for (let i = 0; i < k; i++) { const j = this.pn++ % this.n, a = Math.random() * 6.28, r = 1.05; this.pp.set([Math.cos(a) * r, Math.random() * 1.6 - .8, Math.sin(a) * r * .6 + .3], j * 3); this.pv.set([Math.cos(a) * (.7 + Math.random()), .6 + Math.random() * 1.6, .2], j * 3); this.pl[j] = .7 + Math.random() * .6; } }
  update(dt, look, amp = 1) {
    this.t += dt; const t = this.t, A = calm ? .15 : amp; this.u.uT.value = t; if (this.t > this.until && this.mood !== 'idle') this.mood = this.next || 'idle';
    const f = this.u.uFront; if (f.value < 1) f.value = Math.min(1, f.value + dt / 1.25);
    this.sv += (-this.sq * 170 - this.sv * 9) * dt; this.sq += this.sv * dt; this.hv -= 13 * dt; this.hop += this.hv * dt; if (this.hop < 0) { if (this.hv < -2) this.sv = this.hv * .9; this.hop = 0; this.hv = 0; }
    if (this.spin > .001) this.spin *= Math.exp(-dt * 4.2); const e = 1 - Math.exp(-dt * 7); this.lx += (look.x - this.lx) * e; this.ly += (look.y - this.ly) * e;
    const M = this.mood, think = M === 'think', sleep = M === 'sleep', talk = M === 'talk', purr = M === 'purr', sad = M === 'sad', jelly = this.kind === 'jelly';
    this.pit += ((think ? -.26 : sleep ? .22 : sad ? .24 : -this.ly * .3) - this.pit) * e; this.yaw += ((think ? Math.sin(t * 1.6) * .5 : this.lx * .55) - this.yaw) * e;
    const pulse = jelly ? Math.sin(t * 2.4) * .045 * A : 0, br = Math.sin(t * (sleep ? 1.1 : 2)) * .014 * A, s = clamp(this.sq * .9, -.4, .4) + br + pulse;
    this.root.position.y = (this.kind === 'drop' ? -.24 : 0) + this.hop * .4 + Math.sin(t * 1.35) * .07 * A; this.root.rotation.set(this.pit, this.yaw + this.spin, Math.sin(t * .95) * .045 * A + (talk ? Math.sin(t * 5) * .03 : 0) + (jelly ? .1 : 0)); this.body.scale.set(1 - s * .6, 1 + s, 1 - s * .6);
    this.face.position.set(this.lx * .05, this.ly * .035 + (think ? .04 : 0), 0);
    this.blink -= dt; if (this.blink < -.13) this.blink = 1.8 + Math.random() * 3.2; const cl = this.blink < 0 ? Math.max(.08, Math.abs(this.blink + .065) / .065) : 1, happy = M === 'happy';
    this.eyes.forEach((o, i) => { o.visible = !happy && !sleep && !purr; o.scale.y = cl * (sad ? .72 : 1); this.hap[i].visible = happy || sleep || purr; this.hap[i].rotation.z = sleep ? Math.PI : 0; });
    this.open.visible = talk || happy; this.smile.visible = !this.open.visible; this.smile.rotation.z = sad ? 0 : Math.PI; this.smile.position.y = sad ? -.09 : 0; const mt = talk ? .25 + .75 * Math.abs(Math.sin(t * 9) * Math.sin(t * 5.3)) : 1; this.open.scale.set(.075, .07 * mt, .03);
    if (this.arms) this.arms.forEach((a, i) => { const k = i ? 1 : -1; a.rotation.z = k * (.45 + (happy ? 1.5 : 0) + Math.sin(t * (talk || happy ? 7 : 1.8) + i) * (talk || happy ? .3 : .09)); });
    if (this.sprout) { this.sprout.rotation.z = -.12 + Math.sin(t * 1.9) * .1 * A - this.sq * .7; this.lv.forEach((l, i) => l.rotation.x = .35 + Math.sin(t * 2.3 + i) * .13 * A + (sad ? .5 : 0)); this.orb.forEach((o, i) => { const a = t * .7 + i * .62; o.position.set(Math.cos(a) * 1.38, .12 + Math.sin(a * 1.3) * .2, Math.sin(a) * 1.05); }); }
    if (this.ears) this.ears.forEach((o, i) => { const k = i ? 1 : -1; o.rotation.z = -k * (.28 + (sad ? .7 : 0) + Math.sin(t * 2 + i) * .05 * A) - this.sq * k * .8; });
    if (this.puff) { const a = t * .55; this.puff.position.set(Math.cos(a) * 1.5, .75 + Math.sin(t) * .08, Math.sin(a) * 1.0); }
    if (this.core) { const p = .5 + Math.sin(t * 2.4) * .12 + (think ? .25 * Math.sin(t * 8) : 0); this.core.material.opacity = p; }
    const sh = 1 - this.hop * .3; this.shadow.scale.setScalar(Math.max(.3, sh) * (jelly ? .8 : 1)); this.shadow.material.opacity = clamp(sh, .2, 1);
    if (think && Math.random() < dt * 9) this.burst(1);
    for (let i = 0; i < this.n; i++) if (this.pl[i] > 0) { this.pl[i] -= dt * 1.1; this.pv[i * 3 + 1] -= dt * 1.2; for (let c = 0; c < 3; c++) this.pp[i * 3 + c] += this.pv[i * 3 + c] * dt; } this.pts.geometry.attributes.position.needsUpdate = this.pts.geometry.attributes.life.needsUpdate = true;
  }
}

/* ---------- 攝影棚：柔光箱環境，給出高級玩具的反光 ---------- */
export class Stage {
  constructor(canvas, size) { this.size = size; this.k = 1;
    const r = this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); r.setClearColor(0, 0); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05; r.autoClear = false;
    this.max = Math.min(devicePixelRatio || 1, 2); this.dpr = this.max; this.cam = new THREE.PerspectiveCamera(27, 1, .1, 30); this.cam.position.set(0, .3, 7.6); this.cam.lookAt(0, .02, 0);
    this.resize();
  }
  light() { const r = this.r;
    const e = new THREE.Scene(); e.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 c=mix(vec3(.42,.34,.46),vec3(.72,.76,.92),smoothstep(-.7,.7,p.y));gl_FragColor=vec4(c,1.);}' })));
    const box = (x, y, z, w, h, i, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    box(-4, 6, 5, 4, 3, 9, '#fff6ea'); box(7, 2, 2, 1.4, 6, 5, '#dfe9ff'); box(-7, 0, -2, 2, 6, 3, '#ffd2e6'); box(0, -7, 3, 8, 3, .9, '#ffe2cf');
    const pm = new THREE.PMREMGenerator(r); this.env = pm.fromScene(e, .02, .1, 100, { size: 64 }).texture; pm.dispose();
  }
  // 暖身：著色器先在背景編譯，再一種材質一種材質試畫，不會一次全部擠在同一格
  // 等顯示晶片做完手上的事，期間頁面照常可以滑
  async idle() { const c = this.r.getContext(), f = c.fenceSync?.(c.SYNC_GPU_COMMANDS_COMPLETE, 0); c.flush(); if (!f) return; const t = performance.now(); while (performance.now() - t < 6000) { await new Promise(r => setTimeout(r, 40)); const s = c.clientWaitSync(f, 0, 0); if (s !== c.TIMEOUT_EXPIRED) break; } c.deleteSync(f); }
  async warm(p, pause) { const seen = new Map(), all = []; p.scene.traverse(o => { if (o.material) { all.push([o, o.visible]); const k = o.material.type + (o.material.map ? 1 : 0) + o.material.side + o.material.transparent + (o.isSprite ? 's' : o.isPoints ? 'p' : ''); if (!seen.has(k)) seen.set(k, o); } });
    try { await Promise.race([this.r.compileAsync(p.scene, this.cam), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
    for (const [o] of all) o.visible = false; const chain = []; for (const o of seen.values()) { const up = []; for (let q = o; q; q = q.parent) { up.push([q, q.visible]); q.visible = true; } this.begin(); this.draw(p, this.size / 2, this.size / 2, this.size); up.forEach(([q, v]) => q.visible = v); o.visible = false; await this.idle(); await pause(); }
    for (const [o, v] of all) o.visible = v; }
  add(p) { p.scene.environment = this.env; p.scene.environmentIntensity = p.kind === 'cloud' ? .8 : .92; const k = new THREE.DirectionalLight(0xfff1e0, 1.7); k.position.set(-3, 5, 5); const b = new THREE.DirectionalLight(0xc6b8ff, 1.3); b.position.set(4, 1, -4); p.scene.add(k, b); return p; }
  resize() { this.w = this.h = this.size || 120; this.r.setPixelRatio(this.dpr); this.r.setSize(this.w, this.h, false); }
  // 驚喜出現時把畫布放大，露米本身維持一樣大
  zoom(k) { if (k === (this.k || 1)) return; this.k = k; this.size0 ||= this.size; this.size = this.size0 * k; this.cam.fov = 2 * Math.atan(Math.tan(13.5 * Math.PI / 180) * k) * 180 / Math.PI; this.cam.updateProjectionMatrix(); this.resize(); }
  begin() { this.r.setScissorTest(false); this.r.clear(); this.r.setScissorTest(true); }
  draw(p, x, y, s) { // 以畫面座標畫一隻：中心 x,y，邊長 s
    if (s < 4 || x + s / 2 < 0 || x - s / 2 > this.w || y + s / 2 < 0 || y - s / 2 > this.h) return;
    p.pm.uniforms.px.value = s * this.dpr * .055 / (this.k || 1); const L = x - s / 2, B = this.h - y - s / 2; this.r.setViewport(L, B, s, s); this.r.setScissor(Math.max(0, L), Math.max(0, B), s, s); this.r.clearDepth(); this.r.render(p.scene, this.cam);
  }
}

/* ---------- 露米：摸摸、抱著走、五種驚喜 ---------- */
const basic = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o }), pop = t => t < 0 ? 0 : t > 1 ? 1 : 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
export class Lumi extends Pet {
  constructor() { super('drop'); this.press = 0; this.hold = false; this.swing = 0; this.sw = 0; this.fx = null; this.ft = 0; this.bloom = 0; this.bloomTo = 0;
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 14, 64, 64, 64); g.addColorStop(0, 'rgba(255,196,40,.85)'); g.addColorStop(.55, 'rgba(255,190,40,.32)'); g.addColorStop(1, 'rgba(255,190,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 })); this.halo.position.set(0, -.2, -1.6); this.halo.renderOrder = -2; this.scene.add(this.halo); this.hg = 0; }
  flower(now) { if (!this.fl) { const f = this.fl = new THREE.Group(), pm = new THREE.MeshStandardMaterial({ color: 0xfff3f8, roughness: .4 }), cm = new THREE.MeshStandardMaterial({ color: 0xffc53a, roughness: .4 }), b = geo().ball;
      for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(b, pm), a = i / 6 * 6.283; m.scale.set(.15, .105, .05); m.position.set(Math.cos(a) * .17, Math.sin(a) * .17, 0); m.rotation.z = a; f.add(m); } const c = new THREE.Mesh(b, cm); c.scale.set(.105, .105, .08); c.position.z = .03; f.add(c); f.position.set(0, .34, .16); f.rotation.x = -.12; this.sprout.add(f); f.scale.setScalar(.001); } this.bloomTo = 1; if (now) this.bloom = 1; }
  start(n, at) { this.fx = n; this.ft = 0;
    if (n === 'star') { this.home = this.look; this.setLook(4, at); this.burst(26); }
    if (n === 'flower') { this.flower(); }
    if (n === 'twins' && !this.tw) this.tw = [0, 1, 2].map(i => { const k = new Pet('drop', i + 1), g = new THREE.Group(); k.setLook(i === 1 ? 0 : i === 2 ? 3 : 2); k.u.uFront.value = 1; g.add(k.root); g.visible = false; this.scene.add(g); return { k, g }; });
    if (n === 'rain' && !this.cl) { const g = this.cl = new THREE.Group(), b = geo().ball, wm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8 }); [[0, 0, .42], [-.42, -.06, .3], [.44, -.05, .32], [-.2, .18, .3], [.22, .2, .32]].forEach(([x, y, r]) => { const m = new THREE.Mesh(b, wm); m.position.set(x, y, 0); m.scale.set(r, r * .85, r * .8); g.add(m); }); this.scene.add(g);
      this.dr = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(b, basic(0x4aa8ff)); m.scale.set(.03, .075, .03); this.scene.add(m); return m; });
      this.rb = new THREE.Group(); [0xff6b6b, 0xffa94d, 0xffe066, 0x69db7c, 0x4dabf7, 0xb197fc].forEach((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.95 - i * .1, .052, 8, 60, Math.PI), basic(c, .95)); this.rb.add(m); }); this.rb.position.set(0, -1.1, -1.4); this.scene.add(this.rb); }
    if (n === 'nap') { this.next = 'sleep'; this.feel('sleep'); if (!this.zs) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.font = '900 54px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.strokeStyle = '#fff'; x.strokeText('z', 32, 28); x.fillStyle = '#6b5bd6'; x.fillText('z', 32, 28); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.zs = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); this.scene.add(s); return s; }); } } }
  stop() { if (this.fx === 'nap') { this.next = 'idle'; this.feel('happy', .9); } if (this.fx === 'star') this.setLook(this.home); this.fx = null; for (const o of [...(this.tw || []).map(t => t.g), this.cl, ...(this.dr || []), this.rb, ...(this.zs || [])]) if (o) o.visible = false; }
  update(dt, look, amp) {
    super.update(dt, look, amp); const t = this.t; this.press += ((this.hold ? 1 : 0) - this.press) * (1 - Math.exp(-dt * (this.hold ? 10 : 16)));
    const hw = this.fx === 'star' ? 1 : this.press; this.hg += (hw - this.hg) * (1 - Math.exp(-dt * 5)); this.halo.visible = this.hg > .01; this.halo.material.opacity = this.hg * (.85 + Math.sin(t * 4) * .12); this.halo.scale.setScalar(3.7 + this.hg * .5);
    const q = this.press; this.body.scale.x *= 1 + q * .24; this.body.scale.z *= 1 + q * .16; this.body.scale.y *= 1 - q * .3; this.root.position.y -= q * .3; this.sprout.rotation.z += Math.sin(t * 11) * .16 * q; this.root.rotation.z += Math.sin(t * 6) * .05 * q;
    this.sw += (-this.swing * 90 - this.sw * 7) * dt; this.swing += this.sw * dt; this.root.rotation.z += clamp(this.swing, -.7, .7);
    this.bloom += (this.bloomTo - this.bloom) * (1 - Math.exp(-dt * 3.2)); if (this.fl) { this.fl.scale.setScalar(Math.max(.001, pop(this.bloom) * 1.15)); this.fl.rotation.z = (1 - this.bloom) * 3 + Math.sin(t * 1.4) * .12; }
    if (!this.fx) return; const T = this.ft += dt, n = this.fx;
    if (n === 'star' && T > 7) return this.stop();
    if (n === 'flower' && T > 4) return this.stop();
    if (n === 'nap') this.zs.forEach((s, i) => { const u = (T * .42 + i / 3) % 1; s.visible = T > .3; s.position.set(.75 + u * .75 + Math.sin(u * 7) * .1, .5 + u * 1.5, .6); s.scale.setScalar(.22 + u * .3); s.material.opacity = Math.sin(u * Math.PI); }), T > 25 && this.stop();
    if (n === 'twins') { const E = 6.4, o = pop(T / .6) * (1 - sstep(E - .7, E, T)); this.tw.forEach(({ k, g }, i) => { g.visible = o > .02; k.mood = 'happy'; k.until = 1e9; k.update(dt, { x: Math.cos(t + i), y: 0 }, 1); const a = T * 1.7 + i * 2.094, h = Math.abs(Math.sin(T * 6 + i)) * .28; g.position.set(Math.cos(a) * 1.62 * o, -1 + h + (1 - o) * .5, Math.sin(a) * 1.25 * o + .1); g.scale.setScalar(.36 * Math.max(.01, o)); g.rotation.y = -a * .15; }); if (T > E) { this.stop(); this.tap(); } }
    if (n === 'rain') { const E = 8.5, c = pop(T / .7) * (1 - sstep(4.6, 5.4, T)), r = sstep(4.4, 5.8, T) * (1 - sstep(E - .8, E, T)); this.cl.visible = c > .01; this.cl.scale.setScalar(Math.max(.01, c)); this.cl.position.set(Math.sin(T * .9) * .15, 2.3, .1);
      this.dr.forEach((d, i) => { const u = (T * 1.5 + i * .137) % 1; d.visible = c > .6 && T > .7; d.position.set((i % 6 - 2.5) * .2 + (i > 5 ? .1 : 0), 2 - u * 1.9, .75 + (i % 3) * .1); }); this.rb.visible = r > .01; this.rb.scale.setScalar(.6 + r * .4); this.rb.children.forEach(m => { m.material.transparent = true; m.material.opacity = r * .92; }); if (T > E) this.stop(); }
  }
}
