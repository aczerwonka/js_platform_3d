// Pogoda krain, niebo ze słońcem i chmurami, woda z odbiciami, lawa i morze chmur.
import * as THREE from 'three';
import { SUN, wind } from './materialy.js';
const c = (h) => new THREE.Color(h);
// barwy naturalne: top/side = grunt i skała, zen/hor = niebo, sun = [barwa, siła], fog = gęstość mgły, exp = ekspozycja, cl = zachmurzenie
export const LOOK = {
  laka: { top: 0x6f9a3c, side: 0x8a7258, box: 0xb9ab92, bridge: [0xa0764a, 0x8b6540], zen: 0x2a63b5, hor: 0xb4cfe4, sun: [0xffecc8, 4.1], fog: 0.003, exp: 1.22, cl: 0.46, water: [0x0d4a5c, 0x3f9a92], cs: 0.55, pud: 1, sat: 1.12, g: 1 },
  plaza: { top: 0xf0cf96, side: 0xb08d62, box: 0xc79c74, bridge: [0x9d7850, 0x876440], zen: 0x1a62b8, hor: 0xb9dcea, sun: [0xffebc8, 4.4], fog: 0.0036, exp: 1.0, cl: 0.36, water: [0x04506e, 0x35b8b4], cs: 0.3, sat: 1.2, g: 2 },
  lod: { top: 0xe9f0f7, side: 0x7d8ea3, box: 0xa9cfe6, bridge: [0x8a6d54, 0x755b45], zen: 0x5c82b8, hor: 0xd3deea, sun: [0xfff0dc, 3.6], fog: 0.0045, exp: 0.95, cl: 0.62, water: [0x0b3850, 0x5fa6b8], cs: 0.4, pud: 0.8, sat: 1.14, g: 3 },
  cukier: { top: 0xefa9c4, side: 0x7c4a30, box: 0xf3dfa8, bridge: [0xf0dcc4, 0xe58aa0], zen: 0x6c84cc, hor: 0xf3cfd2, sun: [0xffe6cc, 3.3], fog: 0.005, exp: 1.08, cl: 0.5, water: [0xc98a10, 0xffd24a], cs: 0.35, sat: 1.14, g: 7 },
  chmury: { top: 0xf2eef8, side: 0xa79fc6, box: 0xe2c79a, bridge: [0xd98080, 0xe0bd70], zen: 0x3f5cab, hor: 0xffc7a0, sun: [0xffd6a6, 3.4], fog: 0.005, exp: 1.0, cl: 0.55, water: [0xd9a8a8, 0xffe9dc], cs: 0.2, sat: 1.14, g: 7 },
  wulkan: { top: 0x6a6062, side: 0x4a4346, box: 0x8d7766, bridge: [0x6b4c3c, 0x5a3f32], zen: 0x3d4052, hor: 0xa87c66, sun: [0xffd9b8, 3.1], fog: 0.007, exp: 1.4, cl: 0.7, water: [0xff5a10, 0xffc040], cs: 0.5, heat: 1, sat: 1.14, g: 8 },
};
export const NOISE = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}`;
const DIR = `const vec3 SUN=vec3(${SUN.x.toFixed(5)},${SUN.y.toFixed(5)},${SUN.z.toFixed(5)});`;
export function skyMesh(K) {
  const m = new THREE.ShaderMaterial({ side: 1, depthWrite: false, depthTest: true, fog: false, uniforms: { zen: { value: c(K.zen) }, hor: { value: c(K.hor) }, sc: { value: c(K.sun[0]) }, cl: { value: K.cl }, t: wind, disc: { value: 1 } }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;gl_Position.z*=.99999;}', fragmentShader: `varying vec3 d;uniform vec3 zen,hor,sc;uniform float cl,t,disc;${DIR}${NOISE}
    void main(){ vec3 r=normalize(d); float y=max(r.y,0.), s=max(dot(r,SUN),0.); vec3 col=mix(hor,zen,1.-exp(-y*3.4)); col+=sc*(pow(s,6.)*.16+pow(s,60.)*.35);
      if(r.y>.015){ vec2 p=r.xz/(r.y+.12)*1.5+t*.006; float n=fb(p+fb(p*1.7)*.5), k=smoothstep(1.-cl,1.-cl+.32,n)*smoothstep(.015,.2,r.y), n2=fb(p+SUN.xz*.12); float lit=clamp(.62+(n-n2)*3.2,.25,1.3); vec3 cc=mix(hor*.75,sc*1.25,lit); col=mix(col,cc,k*.88); s*=1.-k*.8; }
      col+=sc*smoothstep(.99955,.9998,s)*28.*disc; gl_FragColor=vec4(col,1.); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 20), m); o.frustumCulled = false; o.renderOrder = 2; /* po świecie: liczy się tylko tam, gdzie naprawdę je widać */ return o;
}
export function environment(r, K) { const s = new THREE.Scene(), k = skyMesh(K), p = new THREE.PMREMGenerator(r); k.material.uniforms.disc.value = 0.1; s.add(k); const g = new THREE.Mesh(new THREE.CircleGeometry(190, 24).rotateX(-Math.PI / 2).translate(0, -30, 0), new THREE.MeshBasicMaterial({ color: c(K.top).multiplyScalar(0.35) })); s.add(g); const t = p.fromScene(s, 0.02, 0.5, 300); p.dispose(); k.geometry.dispose(); k.material.dispose(); g.geometry.dispose(); g.material.dispose(); return t; }
// woda: fale, głębokość z mapy terenu, piana przy brzegu, odbicie całej sceny; tryb 1 = lawa, 2 = morze chmur
export class Water {
  constructor(L, K, mode) {
    this.mode = mode; this.cam = new THREE.PerspectiveCamera(); this.rt = null; let map = null; const n = L.n;
    if (L.waterY !== null) { const d = new Float32Array(L.H.length); for (let i = 0; i < d.length; i++) d[i] = Math.max(-60, L.H[i]); const half = new Uint16Array(d.length); for (let i = 0; i < d.length; i++) half[i] = THREE.DataUtils.toHalfFloat(d[i]); map = this.map = new THREE.DataTexture(half, n, n, THREE.RedFormat, THREE.HalfFloatType); map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true; }
    const u = (this.u = { t: wind, tR: { value: null }, uM: { value: new THREE.Matrix4() }, refl: { value: 0 }, tH: { value: map }, S: { value: L.S }, wy: { value: L.waterY ?? -26 }, deep: { value: c(K.water[0]) }, shal: { value: c(K.water[1]) }, hor: { value: c(K.hor) }, zen: { value: c(K.zen) }, sc: { value: c(K.sun[0]).multiplyScalar(K.sun[1]) }, land: { value: map ? 1 : 0 }, fogColor: { value: c(K.hor) }, fogDensity: { value: K.fog } });
    const FOG = THREE.ShaderChunk.fog_fragment; void FOG;
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: true, defines: { MODE: mode }, vertexShader: 'varying vec3 w;varying vec4 q;uniform mat4 uM;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;q=uM*p;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `varying vec3 w;varying vec4 q;uniform float t,refl,S,wy,land,fogDensity;uniform sampler2D tR,tH;uniform vec3 deep,shal,hor,zen,sc,fogColor;${DIR}${NOISE}
      float wave(vec2 p){ float f=.42,a=1.,s=0.,W=0.,an=.6; p+=vn(p*.16)*2.4; for(int i=0;i<9;i++){ vec2 d=vec2(cos(an),sin(an)); float x=dot(d,p)*f+t*(.75+f*.42), e=exp(sin(x)-1.); p-=d*e*cos(x)*a*.24; s+=e*a; W+=a; f*=1.42; a*=.76; an+=2.13; } return s/W*2.1; }
      void main(){ vec3 V=w-cameraPosition; float D=length(V); V/=D; vec2 p=w.xz; float dep=30.; if(land>.5&&abs(p.x)<S-1.&&abs(p.y)<S-1.) dep=wy-texture2D(tH,(p+S+.5)/(2.*S+1.)).r; vec3 col; float al=1.;
      #if MODE==1
        vec2 f=p*.12; float a=fb(f+vec2(t*.05,t*.03)+fb(f*2.-t*.04)*1.2), k=smoothstep(.36,.62,a); float cr=fb(p*.55+a*3.), b2=fb(p*1.9-t*.03); k=smoothstep(.33,.5,a+(cr-.5)*.35); vec3 hot=mix(vec3(3.4,1.25,.16),vec3(1.7,.26,.02),smoothstep(.1,.45,a+(cr-.5)*.3)); float vein=smoothstep(.055,.0,abs(cr-.5)); vec3 crust=vec3(.045,.032,.03)*(.5+b2*1.4)+vec3(.9,.13,.01)*vein*(.5+.5*sin(t*.8+a*20.)); float gl=pow(max(dot(reflect(V,normalize(vec3((b2-.5)*1.6,1.,(cr-.5)*1.6))),SUN),0.),18.); crust+=sc*gl*.05; col=mix(hot*(.85+.15*sin(t*1.3+a*12.)),crust,k*.97); col+=vec3(1.5,.42,.05)*smoothstep(1.1,0.,dep)*.8;
      #elif MODE==2
        vec2 f=p*.018+t*.008; float a=fb(f+fb(f*2.+t*.01)), b=fb(f+SUN.xz*.06+fb(f*2.+t*.01)); col=mix(deep*.75,shal*1.15,clamp(.45+(a-b)*4.+(a-.45)*1.2,0.,1.));
      #else
        float e=.05+D*.003, h=wave(p); vec3 N=normalize(vec3((h-wave(p+vec2(e,0.)))/e,3.2+D*.05,(h-wave(p+vec2(0.,e)))/e)); float F=.03+.97*pow(1.-max(dot(-V,N),0.),5.); vec3 R=reflect(V,N); R.y=abs(R.y);
        vec3 sky=mix(hor,zen,1.-exp(-R.y*3.4)); if(refl>.5){ vec2 uv=q.xy/q.w*.5+.5+N.xz*vec2(.09,.12); vec4 r=texture2D(tR,clamp(uv,.002,.998)); sky=mix(sky,r.rgb,.92); }
        float dk=1.-exp(-max(dep,0.)*.55); vec3 body=mix(shal,deep,dk)*(.35+.65*max(SUN.y,0.)); body+=shal*.16*max(0.,h-.6); col=mix(body,sky,clamp(F*1.05,0.,.95)); float sp=pow(max(dot(R,SUN),0.),420.); col+=sc*sp*2.2;
        float fo=smoothstep(.55,.0,dep+sin(t*1.1+vn(p*.6)*6.)*.16)*smoothstep(.35,.62,vn(p*3.+t*.5)+vn(p*7.-t*.3)*.4); col=mix(col,vec3(.92,.96,1.)*.95,clamp(fo,0.,.85)); al=clamp(smoothstep(-.02,.12,dep)*(.42+dk*.6+F),0.,1.);
      #endif
        float fd=D; float ff=1.-exp(-fd*fogDensity*.8); float sg=pow(max(dot(V,SUN),0.),6.); col=mix(col,fogColor*(1.+sg*vec3(.9,.65,.35)),clamp(ff,0.,.97)); gl_FragColor=vec4(col,al); }` });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), m); this.mesh.renderOrder = 3; this.mesh.frustumCulled = false;
  }
  // druga kamera pod lustrem wody rysuje scenę do tekstury
  reflect(r, scene, cam, w, h, hide) {
    if (this.mode) return; const y = this.mesh.position.y; if (cam.position.y < y + 0.1) return; if (!this.rt || this.rt.width !== w || this.rt.height !== h) { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); this.u.tR.value = this.rt.texture; }
    const v = this.cam; v.fov = cam.fov; v.aspect = cam.aspect; v.near = cam.near; v.far = cam.far; const f = new THREE.Vector3(); cam.getWorldDirection(f); v.position.set(cam.position.x, 2 * y - cam.position.y, cam.position.z); v.up.set(0, 1, 0); v.lookAt(v.position.x + f.x, v.position.y - f.y, v.position.z + f.z); v.updateMatrixWorld(); v.updateProjectionMatrix();
    this.u.uM.value.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse);
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y - 0.02).applyMatrix4(v.matrixWorldInverse), P = v.projectionMatrix.elements, q = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), c4 = new THREE.Vector4((Math.sign(q.x) + P[8]) / P[0], (Math.sign(q.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); q.multiplyScalar(2 / q.dot(c4)); P[2] = q.x; P[6] = q.y; P[10] = q.z + 1; P[14] = q.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    const vis = hide.map((o) => o.visible); this.mesh.visible = false; hide.forEach((o) => { o.visible = false; }); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; this.u.refl.value = 0; r.setRenderTarget(this.rt); r.clear(); r.render(scene, v); r.setRenderTarget(null); r.shadowMap.autoUpdate = sh; hide.forEach((o, i) => { o.visible = vis[i]; }); this.mesh.visible = true; this.u.refl.value = 1;
  }
  dispose() { this.rt?.dispose(); this.map?.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
