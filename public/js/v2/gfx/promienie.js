// Programowy raytracing. Świat wokół bohatera (bryły, teren, drzewa, lawa) zamieniany jest na trójwymiarową siatkę kostek,
// a shader śledzi w niej promienie: światło odbite od otoczenia, zasłonięcie nieba, blask lawy i odbicia rzeczy spoza kadru.
import * as THREE from 'three';
import { SUN } from './materialy.js';
import { dist2, topAt, botAt } from '../solids.js';
export const NX = 144, NY = 64, NZ = 144, C = 0.75;
const HIDE = new Set(['q', 'brick1', 'leaf', 'pole', 'jelly', 'fall', 'pipe']);
export class Voxels {
  constructor(g, look, ground, liquid) {
    this.g = g; this.look = look; this.gc = ground; this.liquid = liquid; this.back = new Uint8Array(NX * NY * NZ * 4); this.org = new THREE.Vector3(); this.job = null; this.cx = 1e9; this.cy = this.cz = 0;
    const t = (this.tex = new THREE.Data3DTexture(new Uint8Array(NX * NY * NZ * 4), NX, NY, NZ)); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.NearestFilter; t.unpackAlignment = 4; t.needsUpdate = true;
  }
  dispose() { this.tex.dispose(); }
  // przebudowa po trochu (kilka ms na klatkę), gdy bohater oddali się od środka siatki
  update(p, sync = false) {
    if (!this.job && (Math.hypot(p.x - this.cx, p.z - this.cz) > 16 || Math.abs(p.y - this.cy) > 9)) { this.cx = p.x; this.cy = p.y; this.cz = p.z; this.job = this.build(); }
    if (!this.job) return; const t = performance.now(); do { if (this.job.next().done) { this.job = null; break; } } while (sync || performance.now() - t < 1.5);
  }
  *build() {
    const D = this.back, L = this.g.L, ox = Math.floor(this.cx / C - NX / 2) * C, oy = Math.floor(this.cy / C - NY * 0.42) * C, oz = Math.floor(this.cz / C - NZ / 2) * C, K = this.look, c = new THREE.Color(); D.fill(0); yield;
    const put = (i, j, k, r, g, b, a) => { const o = (k * NX * NY + j * NX + i) * 4; D[o] = Math.min(255, Math.sqrt(r) * 255); D[o + 1] = Math.min(255, Math.sqrt(g) * 255); D[o + 2] = Math.min(255, Math.sqrt(b) * 255); D[o + 3] = a; };
    const sea = L.waterY, lava = L.liquid === 'lawa', wc = c.set(K.water[1]).multiplyScalar(lava ? 1 : 0.35).clone(), G = this.gc;
    for (let k = 0; k < NZ; k++) { // teren i tafla
      const z = oz + (k + 0.5) * C; for (let i = 0; i < NX; i++) {
        const x = ox + (i + 0.5) * C, y = L.ground(x, z); if (y < -100) continue; const q = (Math.round(z + G.S) * G.n + Math.round(x + G.S)) * 3, j1 = Math.floor((y - oy) / C - 0.25); for (let j = Math.max(0, j1 - 4); j <= Math.min(NY - 1, j1); j++) put(i, j, k, G.col[q] || 0, G.col[q + 1] || 0, G.col[q + 2] || 0, 128);
        if (sea !== null && y < sea) { const j = Math.floor((sea - oy) / C - 0.25); if (j >= 0 && j < NY) put(i, j, k, wc.r, wc.g, wc.b, lava ? 255 : 128); }
      } if (k % 6 === 5) yield;
    }
    let n = 0; const A = new THREE.Color(), B = new THREE.Color();
    for (const s of L.solids) {
      if (HIDE.has(s.type) || s.style === 'niewidzialny' || s.go || s.hid || !s.on) continue; const b = [s.x0, s.x1, s.z0, s.z1], i0 = Math.max(0, Math.floor((b[0] - ox) / C)), i1 = Math.min(NX - 1, Math.floor((b[1] - ox) / C)), k0 = Math.max(0, Math.floor((b[2] - oz) / C)), k1 = Math.min(NZ - 1, Math.floor((b[3] - oz) / C)); if (i0 > i1 || k0 > k1) continue;
      const v = s.vox || [K.box, K.side]; A.set(v[0]); B.set(v[1]); for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const x = ox + (i + 0.5) * C, z = oz + (k + 0.5) * C; if (dist2(s, x, z) > 0.04) continue; const t = Math.floor((topAt(s, x, z) - oy) / C - 0.25), u = Math.max(0, Math.floor((botAt(s, x, z) - oy) / C + 0.25)); for (let j = Math.min(u, Math.max(0, t)); j <= Math.min(NY - 1, t); j++) { const w = j === t ? A : B; put(i, j, k, w.r, w.g, w.b, 128); } }
      if (++n % 12 === 0) yield;
    }
    for (const t of L.trees) { const x = (t.x - ox) / C, y = (t.y + 2.2 * t.k - oy) / C, z = (t.z - oz) / C, r = 0.95 * t.k / C; if (x < 2 || z < 2 || x > NX - 3 || z > NZ - 3) continue; c.set({ palm: 0x6f9038, pine: 0x4c6e48, puff: 0xe0a8c0 }[t.kind] || 0x5f8434); for (let k = Math.floor(z - r); k <= z + r; k++) for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(NY - 1, y + r); j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (Math.hypot(i + 0.5 - x, j + 0.5 - y, k + 0.5 - z) < r && i >= 0 && k >= 0 && i < NX && k < NZ) put(i, j, k, c.r, c.g, c.b, 128); }
    yield; const at = (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ ? 0 : D[(k * NX * NY + j * NX + i) * 4 + 3]), S = Math.max(Math.abs(SUN.x), SUN.y, Math.abs(SUN.z)), dx = SUN.x / S, dy = SUN.y / S, dz = SUN.z / S;
    for (let k = 0; k < NZ; k++) { // które kostki widzą słońce
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const o = (k * NX * NY + j * NX + i) * 4 + 3; if (D[o] !== 128) continue; if (at(i, j + 1, k) && at(i - 1, j, k) && at(i, j, k + 1)) { D[o] = 64; continue; } let lit = true; for (let q = 1.6; q < 60; q++) { const y = j + 0.5 + dy * q; if (y >= NY) break; if (at(Math.floor(i + 0.5 + dx * q), Math.floor(y), Math.floor(k + 0.5 + dz * q))) { lit = false; break; } } D[o] = lit ? 160 : 64; }
      if (k % 5 === 4) yield;
    }
    this.tex.image.data.set(D); this.tex.needsUpdate = true; this.org.set(ox, oy, oz);
  }
}
const V3 = (v) => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`, NAR = `
uniform highp sampler3D vox; uniform sampler2D d; uniform vec3 org,cp,hor,zen,sc,seaC; uniform mat4 I,W; uniform vec2 px; uniform float fr;
const vec3 SUN=${V3(SUN)}; const ivec3 DIM=ivec3(${NX},${NY},${NZ}); const float C=${C};
vec3 at(vec2 u){ vec4 p=I*vec4(vec3(u,texture(d,u).r)*2.-1.,1.); return p.xyz/p.w; }
vec3 nrm(vec2 u,vec3 p){ vec3 a=at(u+vec2(px.x,0.))-p,b=p-at(u-vec2(px.x,0.)),e=at(u+vec2(0.,px.y))-p,f=p-at(u-vec2(0.,px.y)); return normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(e.z)<abs(f.z)?e:f)); }
vec3 sky(vec3 r){ return mix(hor,zen,1.-exp(-max(r.y,0.)*3.4))+sc*pow(max(dot(r,SUN),0.),6.)*.05; }
// promień przez siatkę kostek (DDA); zwraca barwę trafienia, a = odległość albo -1
vec4 trace(vec3 o,vec3 r,int n){ vec3 p=(o-org)/C, ir=1./(abs(r)+1e-5); ivec3 c=ivec3(floor(p)), s=ivec3(sign(r)); vec3 t=(mix(fract(p),1.-fract(p),step(0.,r)))*ir; float l=0.;
  for(int i=0;i<n;i++){ if(any(lessThan(c,ivec3(0)))||any(greaterThanEqual(c,DIM))) break; if(l>1.1){ vec4 h=texelFetch(vox,c,0); if(h.a>.1){ vec3 a=h.rgb*h.rgb; vec3 q=h.a>.9?a*.95:a*(h.a>.5?sc*.24+zen*.3+hor*.25:zen*.22+hor*.16); return vec4(q,l*C); } }
    if(t.x<t.y&&t.x<t.z){ l=t.x; t.x+=ir.x; c.x+=s.x; } else if(t.y<t.z){ l=t.y; t.y+=ir.y; c.y+=s.y; } else { l=t.z; t.z+=ir.z; c.z+=s.z; } } return vec4(0.,0.,0.,-1.); }
float h12(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
`;
const VS = 'out vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const mk3 = (u, f) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: Object.fromEntries(Object.entries(u).map(([k, x]) => [k, { value: x }])), vertexShader: VS, fragmentShader: 'in vec2 v;\n' + f, depthTest: false, depthWrite: false, toneMapped: false });
const M = () => new THREE.Matrix4(), base = () => ({ vox: null, d: null, org: new THREE.Vector3(), cp: new THREE.Vector3(), hor: new THREE.Color(), zen: new THREE.Color(), sc: new THREE.Color(), seaC: new THREE.Color(), I: M(), W: M(), px: new THREE.Vector2(), fr: 0 });
export class Rays {
  constructor() {
    this.gi = mk3({ ...base(), h0: null, h1: null, PV: M() }, `layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; ${NAR} uniform sampler2D h0,h1; uniform mat4 PV;
      void main(){ vec3 p=at(v); float D=-p.z; if(D>110.){ o0=vec4(0.,0.,0.,1.); o1=vec4(D,0.,0.,0.); return; } vec3 vn=nrm(v,p), n=normalize(mat3(W)*vn), w=(W*vec4(p,1.)).xyz, o=w+n*C*.85; vec4 cur=vec4(0.);
        vec3 tx=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))), ty=cross(n,tx); float a0=h12(gl_FragCoord.xy+fr*5.588), b0=h12(gl_FragCoord.yx+vec2(37.,17.)+fr*3.13);
        for(int i=0;i<2;i++){ float a=fract(a0+float(i)*.5+fr*.618)*6.2832, b=fract(b0+float(i)*.5+fr*.7549), q=sqrt(b); vec3 r=normalize((tx*cos(a)+ty*sin(a))*q+n*sqrt(1.-b)); vec4 h=trace(o,r,44); if(h.a>0.){ cur.rgb+=min(h.rgb,vec3(4.)); cur.a+=smoothstep(6.,30.,h.a); } else { cur.a+=1.; if(r.y<-.05) cur.rgb+=seaC; } } cur*=.5;
        vec4 q=PV*vec4(w,1.); vec2 u=q.xy/q.w*.5+.5; float len=0.; if(q.w>0.&&u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.){ vec4 m=texture(h1,u); if(abs(m.r-q.w)<.05*q.w+.1&&dot(m.zw,vn.xy)>length(m.zw)*length(vn.xy)*.5-.2){ len=min(m.g,40.); cur=mix(texture(h0,u),cur,1./(len+1.)); } } o0=cur; o1=vec4(D,len+1.,vn.xy); }`);
    // odszumianie: trzy coraz szersze filtry, które nie przechodzą przez krawędzie brył
    this.blur = mk3({ t: null, z: null, s: new THREE.Vector2() }, `out vec4 o; uniform sampler2D t,z; uniform vec2 s; void main(){ vec4 c0=texture(z,v); float D=c0.r, W=0.; vec4 c=vec4(0.); vec3 n0=vec3(c0.zw,sqrt(max(0.,1.-dot(c0.zw,c0.zw)))); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 u=v+vec2(x,y)*s; vec4 q=texture(z,u); vec3 n=vec3(q.zw,sqrt(max(0.,1.-dot(q.zw,q.zw)))); float k=exp(-abs(q.r-D)/(.03*D+.05))*pow(max(dot(n,n0),0.),8.)*(x==0?1.:.7)*(y==0?1.:.7)+(x==0&&y==0?.01:0.); c+=texture(t,u)*k; W+=k; } o=c/W; }`);
    // złożenie światła pośredniego: promienie x zacienienie z bliska; obok głębia i cień stykowy
    this.mixL = mk3({ g: null, a: null, on: 0, px: new THREE.Vector2() }, `layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; uniform sampler2D g,a; uniform float on; uniform vec2 px; void main(){ vec4 c=texture(a,v); float D=c.z, W=0., ao=0., cs=0.; for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){ vec4 q=texture(a,v+(vec2(x,y)-.5)*px); float k=exp(-abs(q.z-D)/(.02*D+.03)); ao+=q.x*k; cs+=q.y*k; W+=k; } ao/=max(W,1e-4); cs/=max(W,1e-4); if(W<.01){ ao=c.x; cs=c.y; } vec4 L=on>.5?texture(g,v):vec4(0.,0.,0.,1.); o0=vec4(L.rgb*ao,L.a*ao); o1=vec4(D,cs,0.,1.); }`);
    // odbicia: najpierw po tym, co widać w kadrze, potem w siatce świata, na końcu niebo; chropowate powierzchnie rozmywają odbicie
    this.re = mk3({ ...base(), c: null, P: M() }, `out vec4 o; ${NAR} uniform sampler2D c; uniform mat4 P;
      void main(){ float k=1.-texture(c,v).a; vec3 p=at(v); if(k<.04||-p.z>110.){ o=vec4(0.); return; } vec3 n=nrm(v,p), e=normalize(p); vec3 wn=normalize(mat3(W)*n), w=(W*vec4(p,1.)).xyz; float ro=k>.68?.16:mix(.34,.0,clamp(k/.66,0.,1.)); float ra=h12(gl_FragCoord.xy+fr*5.588)*6.2832, rb=sqrt(h12(gl_FragCoord.yx+vec2(11.,47.)+fr*3.13)); vec3 r0=reflect(e,n), tx=normalize(abs(r0.y)<.9?cross(r0,vec3(0.,1.,0.)):cross(r0,vec3(1.,0.,0.))), ty=cross(r0,tx); vec3 r=normalize(r0+(tx*cos(ra)+ty*sin(ra))*rb*ro*ro*3.2); if(dot(r,n)<.01) r=r0; float fz=pow(1.-max(dot(-e,n),0.),5.), F=k>.68?k*.7:clamp(k/.66,0.,1.)*(.1+1.4*fz+.55*pow(1.-max(dot(-e,n),0.),2.)); vec3 col=vec3(0.); float got=0.;
        float st=.16, j=h12(gl_FragCoord.xy+fr*7.1); vec3 q=p+n*.04; vec3 a=q; for(int i=0;i<30;i++){ vec3 b=a+r*st*(i==0?j+.3:1.); vec4 s=P*vec4(b,1.); vec2 u=s.xy/s.w*.5+.5; if(b.z>-.3||u.x<0.||u.y<0.||u.x>1.||u.y>1.) break; float z=at(u).z, f=z-b.z; if(f>0.&&f<st*2.2+.25){ for(int m=0;m<5;m++){ vec3 h=(a+b)*.5; vec4 g=P*vec4(h,1.); vec2 y=g.xy/g.w*.5+.5; if(at(y).z>h.z) b=h; else a=h; } s=P*vec4(b,1.); u=s.xy/s.w*.5+.5; vec2 m=abs(u-.5)*2.; got=smoothstep(1.,.8,max(m.x,m.y)); col=min(texture(c,u).rgb,vec3(6.)); break; } a=b; st*=1.18; }
        if(got<.99){ vec3 R=normalize(mat3(W)*r); vec4 h=trace(w+wn*C*.8,R,90); vec3 y=h.a>0.?h.rgb*1.2:(R.y<-.03?seaC+hor*.3:sky(R)); if(h.a>0.) y=mix(y,hor,1.-exp(-h.a*.012)); col=mix(y,col,got); } o=vec4(col,clamp(F,0.,.92)); }`);
    this.pv = M(); this.k = 0; this.n = 0;
  }
  size(w, h) { this.free(); const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, T = (n = 1) => new THREE.WebGLRenderTarget(w, h, { ...o, count: n }); this.H = [T(2), T(2)]; this.a = T(); this.b = T(); this.R = T(); this.w = w; this.h = h; }
  free() { for (const t of [...(this.H || []), this.a, this.b, this.R]) t?.dispose(); this.H = null; }
  render(post, view, cam, main, seed) {
    const V = view.vox, K = view.rays, w = main.width, h = main.height; if (!this.H || this.w !== w >> 1 || this.h !== h >> 1) this.size(w >> 1, h >> 1); const old = this.H[this.k], now = this.H[(this.k ^= 1)]; this.n = (this.n + 1) % 64;
    const u = { vox: V.tex, d: main.depthTexture, org: V.org, cp: cam.position, hor: K.hor, zen: K.zen, sc: K.sc, seaC: K.sea, I: cam.projectionMatrixInverse, W: cam.matrixWorld, px: [2 / w, 2 / h], fr: this.n };
    post.pass(this.gi, now, { ...u, h0: old.textures[0], h1: old.textures[1], PV: this.pv }); if (seed) this.pv2 = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (seed) for (let i = 0; i < seed; i++) { const a = this.H[this.k], b = this.H[(this.k ^= 1)]; this.n = (this.n + 1) % 64; post.pass(this.gi, b, { ...u, fr: this.n, h0: a.textures[0], h1: a.textures[1], PV: this.pv2 }); }
    this.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const cur = this.H[this.k], z = cur.textures[1], s = [1 / this.w, 1 / this.h], B = (t, to, k) => post.pass(this.blur, to, { t, z, s: [s[0] * k, s[1] * k] });
    B(cur.textures[0], this.a, 1.3); B(this.a.texture, this.b, 2.7); B(this.b.texture, this.a, 5.3); this.out = this.a.texture;
    post.pass(this.re, this.R, { ...u, c: main.texture, P: cam.projectionMatrix });
  }
}
