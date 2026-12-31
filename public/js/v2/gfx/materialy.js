// Materiały wersji 2: fizyczne oświetlenie, faktury nakładane z trzech stron (bez szwów), mokry brzeg, prześwit przed bohaterem, mgła zależna od wysokości.
import * as THREE from 'three';
import { getTextures, SCALE, DEEP } from './faktury.js';
export const SUN = new THREE.Vector3(-0.55, 0.66, 0.5).normalize();
export const see = { uV: { value: 0 }, uP: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector3() } }, wind = { value: 0 }, wet = { value: -999 }, puddle = { value: 0 };
// światło pośrednie policzone promieniami w poprzedniej klatce (rgb = odbite, a = ile nieba widać), głębia i cień stykowy
export const GI = { gL: { value: null }, gZ: { value: null }, gPV: { value: new THREE.Matrix4() }, gOn: { value: 0 }, gFr: { value: 0 }, gTm: wind, gCl: { value: 0 } };
THREE.MeshStandardMaterial.prototype.onBeforeCompile = function (s) { Object.assign(s.uniforms, GI); };
// Mgła: FogExp2 jest tylko w wersji 2, więc podmiana nie rusza klasycznej (tam jest liniowa)
const C = THREE.ShaderChunk, G = `vec3 fv=vFogW-cameraPosition; float fd=length(fv); vec3 fr=fv/max(fd,.001); float hh=.045, y0=cameraPosition.y, dy=fr.y*fd; float dens=fogDensity*exp(-max(0.,y0)*hh*.35)*(abs(dy)>.01?(1.-exp(-dy*hh))/(dy*hh):1.); float ff=1.-exp(-fd*max(dens,fogDensity*.25)); float sg=pow(max(dot(fr,vec3(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)})),0.),6.); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*(1.+sg*vec3(.9,.65,.35)),clamp(ff,0.,.97));`;
if (!C.fog_vertex.includes('vFogW')) {
  C.fog_pars_vertex = C.fog_pars_vertex.replace('#ifdef USE_FOG', '#ifdef USE_FOG\n#ifdef FOG_EXP2\nvarying vec3 vFogW;\n#endif'); C.fog_vertex = C.fog_vertex.replace('#ifdef USE_FOG', '#ifdef USE_FOG\n#ifdef FOG_EXP2\nvFogW=mvPosition.xyz*mat3(viewMatrix)+cameraPosition;\n#endif');
  C.fog_pars_fragment = C.fog_pars_fragment.replace('#ifdef USE_FOG', '#ifdef USE_FOG\n#ifdef FOG_EXP2\nvarying vec3 vFogW;\n#endif'); C.fog_fragment = `#ifdef USE_FOG\n#ifdef FOG_EXP2\n{ ${G} }\n#else\n${C.fog_fragment.replace('#ifdef USE_FOG', '').replace(/#endif\s*$/, '')}\n#endif\n#endif`;
}
// ---- wspólne światło wszystkich materiałów wersji 2 ----
C.fog_pars_fragment += `
#if defined(FOG_EXP2) && defined(STANDARD)
uniform sampler2D gL,gZ; uniform mat4 gPV; uniform float gOn,gFr,gTm,gCl; float giC=1.;
float gh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float gvn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y); }
float cloudSh(vec3 w){ if(gCl<=0.) return 1.; vec2 p=(w.xz-SUNV.xz/SUNV.y*w.y)*.021+gTm*vec2(.013,.006); return 1.-gCl*smoothstep(.46,.66,gvn(p)*.6+gvn(p*2.3+7.)*.28+gvn(p*5.1)*.12); }
vec4 giAt(vec3 w){ giC=1.; if(gOn<.5) return vec4(0.,0.,0.,1.); vec4 q=gPV*vec4(w,1.); vec2 u=q.xy/q.w*.5+.5; vec4 no=vec4(0.,0.,0.,.8); if(q.w<.1||u.x<0.||u.y<0.||u.x>1.||u.y>1.) return no; vec2 sz=vec2(textureSize(gL,0)), p=u*sz-.5, f=fract(p); ivec2 i=ivec2(floor(p)), mx=ivec2(sz)-1; vec4 s=vec4(0.); float W=0., c=0.;
  
#ifdef TANIO
  { ivec2 t=clamp(ivec2(u*sz),ivec2(0),mx); vec2 z=texelFetch(gZ,t,0).rg; if(abs(z.x-q.w)>.03*q.w+.15) return no; giC=z.y; return texelFetch(gL,t,0); }
#endif
  for(int k=0;k<4;k++){ ivec2 o=ivec2(k&1,k>>1), t=clamp(i+o,ivec2(0),mx); vec2 z=texelFetch(gZ,t,0).rg; float a=(o.x==0?1.-f.x:f.x)*(o.y==0?1.-f.y:f.y)+.02; a*=exp(-abs(z.x-q.w)/(.012*q.w+.04)); s+=texelFetch(gL,t,0)*a; c+=z.y*a; W+=a; } if(W<.004) return no; giC=c/W; return s/W; }
#endif`.replaceAll('SUNV', `vec3(${SUN.x.toFixed(5)},${SUN.y.toFixed(5)},${SUN.z.toFixed(5)})`);
const swap = (k, a, b) => { if (!C[k].includes(a)) throw new Error('three.js: brak miejsca w ' + k); C[k] = C[k].replace(a, b); };
swap('lights_fragment_begin', 'IncidentLight directLight;', 'IncidentLight directLight;\n#if defined(FOG_EXP2) && defined(STANDARD)\nvec4 giV=giAt(vFogW); float giS=giC*cloudSh(vFogW);\n#endif\n');
swap('lights_fragment_begin', 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', '#if defined(FOG_EXP2) && defined(STANDARD)\ndirectLight.color*=giS;\n#endif\ndirectLight.color *= ( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0. ) ? getShadow( directionalShadowMap');
C.lights_fragment_maps += `\n#if defined(FOG_EXP2) && defined(STANDARD) && defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
iblIrradiance=iblIrradiance*giV.a+giV.rgb*3.14159; { float so=clamp(pow(saturate(dot(geometryNormal,geometryViewDir))+giV.a,exp2(-16.*material.roughness-1.))-1.+giV.a,0.,1.); radiance=radiance*so+giV.rgb*material.roughness; }\n#endif`;
// miękkie cienie (PCSS): im dalej od rzucającego przedmiotu, tym łagodniejsza krawędź
swap('shadowmap_pars_fragment', `float depth = texture2D( shadowMap, shadowCoord.xy ).r;`, `#ifdef FOG_EXP2
  vec3 sx=dFdx(shadowCoord.xyz), sy=dFdy(shadowCoord.xyz); float dt=sx.x*sy.y-sx.y*sy.x; vec2 gz=abs(dt)>1e-12?vec2(sy.y*sx.z-sx.y*sy.z,sx.x*sy.z-sy.x*sx.z)/dt:vec2(0.); gz=clamp(gz,-1.6,1.6);
  float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy+gShF*5.588238,vec2(.06711056,.00583715))))*6.2832, tx=1./shadowMapSize.x, bs=0., bn=0.;
#ifdef TANIO
  shadow=0.; for(int i=0;i<4;i++){ float r=sqrt((float(i)+.5)/4.), t=float(i)*2.39996+ph; vec2 o=vec2(cos(t),sin(t))*r*tx*2.; shadow+=step(shadowCoord.z-.0004,textureLod(shadowMap,shadowCoord.xy+o,0.).r)*.25; } return mix(1.,shadow,shadowIntensity);
#endif
  for(int i=0;i<8;i++){ float r=sqrt((float(i)+.5)/8.), t=float(i)*2.39996+ph; vec2 o=vec2(cos(t),sin(t))*r*tx*7.; float d=textureLod(shadowMap,shadowCoord.xy+o,0.).r; if(d<shadowCoord.z+dot(o,gz)-.00012){ bs+=d; bn+=1.; } }
  if(bn>.5){ float pen=clamp((shadowCoord.z-bs/bn)*.075,tx*.9,tx*13.); shadow=0.; for(int i=0;i<12;i++){ float r=sqrt((float(i)+.5)/12.), t=float(i)*2.39996+ph; vec2 o=vec2(cos(t),sin(t))*r*pen; shadow+=step(shadowCoord.z+dot(o,gz)-.00012,textureLod(shadowMap,shadowCoord.xy+o,0.).r); } shadow/=12.; }
  return mix(1.,shadow,shadowIntensity);
#endif
  float depth = texture2D( shadowMap, shadowCoord.xy ).r;`);
C.shadowmap_pars_fragment = '#ifdef FOG_EXP2\nuniform float gShF;\n#endif\n' + C.shadowmap_pars_fragment; GI.gShF = GI.gFr;
// Prześwit wycina piksele, a samo 'discard' w shaderze odbiera karcie wczesny test głębi. Dlatego krainy włączają go (ZASLONA) tylko wtedy, gdy coś naprawdę zasłania bohatera.
const VEIL = `\n#ifdef ZASLONA\nif(uV>.03){ vec3 a=uP-uC; float L=length(a); a/=L; vec3 q=vWp-uC; float t=dot(q,a); if(vWp.y>uP.y-.5&&t<L-1.1){ float r=uV*min(2.3,.35+(L-t)*.42), k=smoothstep(r*.72,r,length(q-a*t)); vec2 f=mod(floor(gl_FragCoord.xy),4.); float b=mod(f.x*2.+f.y*3.+mod(f.x*f.y,2.)*5.,8.)/8.+.06; if(k<b) discard; } }\n#endif\n`;
export function veiled(m, on) { if (!!m.defines.ZASLONA === on) return; if (on) m.defines.ZASLONA = 1; else delete m.defines.ZASLONA; m.needsUpdate = true; }
// sama głębia: rysowana przed światem, dzięki niej każdy piksel świata jest cieniowany tylko raz
export function depthMaterial() { const m = new THREE.MeshBasicMaterial({ colorWrite: false, fog: false }); m.onBeforeCompile = (s) => { s.vertexShader = 'invariant gl_Position;\n' + s.vertexShader; }; m.customProgramCacheKey = () => 'glebia'; return m; }
export function worldMaterial(o = {}, one = null) { // one = { layer, scale }: jedna faktura w układzie modelu (postacie, przedmioty)
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, ...o }), arr = (v) => `float[13](${v.map((x) => x.toFixed(4)).join(',')})`;
  m.defines.ZASLONA = 1; m.onBeforeCompile = (s, r) => {
    const T = getTextures(); Object.assign(s.uniforms, see, GI, { uT: { value: T.a }, uN: { value: T.b }, uW: wet, uPud: puddle, uTi: wind }); s.vertexShader = 'invariant gl_Position;\nvarying vec2 vL;varying vec3 vWp,vTp,vTn,vTv;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wq=vec4(transformed,1.); mat3 mR=mat3(modelMatrix); ${one ? `vL=vec2(${one.layer}.,${one.layer}.); vTp=position*${one.scale.toFixed(2)};` : 'vL=uv; vTp=transformed;'} vTn=objectNormal;
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq; mR=mR*mat3(instanceMatrix);
      #endif
      vWp=(modelMatrix*wq).xyz; vTv=(vWp-cameraPosition)*mR;`);
    s.fragmentShader = `varying vec2 vL;varying vec3 vWp,vTp,vTn,vTv;uniform vec3 uP,uC;uniform float uV,uW,uPud,uTi;uniform highp sampler2DArray uT,uN;uniform mat3 normalMatrix;
      const float SC[13]=${arr(SCALE.map((v) => 1 / v))},DP[13]=${arr(DEEP)}; vec3 gD; float gR,gAO=1.,gSp=0.;
      vec4 one(float l,vec3 p,vec3 w,vec3 dx,vec3 dy,out vec3 d,out vec2 ra){ float s=SC[int(l)]; p*=s; dx*=s; dy*=s; vec4 c=vec4(0.),n; d=vec3(0.); ra=vec2(0.);
        if(w.y>.03){ c+=textureGrad(uT,vec3(p.xz,l),dx.xz,dy.xz)*w.y; n=textureGrad(uN,vec3(p.xz,l),dx.xz,dy.xz); d+=w.y*vec3(n.r-.5,0.,n.g-.5); ra+=n.ba*w.y; }
        if(w.x>.03){ c+=textureGrad(uT,vec3(p.zy,l),dx.zy,dy.zy)*w.x; n=textureGrad(uN,vec3(p.zy,l),dx.zy,dy.zy); d+=w.x*vec3(0.,n.g-.5,n.r-.5); ra+=n.ba*w.x; }
        if(w.z>.03){ c+=textureGrad(uT,vec3(p.xy,l),dx.xy,dy.xy)*w.z; n=textureGrad(uN,vec3(p.xy,l),dx.xy,dy.xy); d+=w.z*vec3(n.r-.5,n.g-.5,0.); ra+=n.ba*w.z; } c.rgb*=c.rgb*2.; return c; }
      ${one ? '' : `// relief z przesunięciem (parallax occlusion): wzrok zagłębia się między kamienie i cegły
      vec3 relief(float l,vec3 p,vec3 n,vec3 V,vec3 dx,vec3 dy,float k){ vec3 a=abs(n); int ax=a.y>a.x&&a.y>a.z?1:a.x>a.z?0:2; float s=SC[int(l)], nd=max(abs(V[ax]),.3); vec3 st=V/nd*DP[int(l)]*k; st[ax]=0.; float D=0.,H=1.,pd=0.,ph=1.; vec3 q=p; const float N=10.; dx*=s; dy*=s;
        for(float i=0.;i<=N;i++){ D=i/N; q=p+st*D; vec3 u=q*s; vec2 c=ax==1?u.xz:ax==0?u.zy:u.xy, gx=ax==1?dx.xz:ax==0?dx.zy:dx.xy, gy=ax==1?dy.xz:ax==0?dy.zy:dy.xy; H=1.-textureGrad(uT,vec3(c,l),gx,gy).a; if(D>=H) break; pd=D; ph=H; } float t=clamp((ph-pd)/max((ph-pd)+(D-H),1e-4),0.,1.); return p+st*mix(pd,D,t); }`}
      float caus(vec2 p){ float a=0.; for(int i=0;i<3;i++){ p=mat2(.8,-.6,.6,.8)*p*1.3; vec2 q=p+vec2(sin(p.y*1.7+uTi*1.3+float(i)),cos(p.x*1.6-uTi*1.1)); a+=abs(sin(q.x)+sin(q.y)); } return pow(clamp(1.-a/4.6,0.,1.),4.)*3.4; }
      ` + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + VEIL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 n=normalize(vTn), w=pow(abs(n),vec3(7.)); w/=w.x+w.y+w.z; vec3 tp=vTp, dx=dFdx(vTp), dy=dFdy(vTp), d1,d2,d3; vec2 r1,r2,r3; float dist=length(vWp-cameraPosition), g=floor(vL.x+.001), path=clamp((vL.x-g)*1.25,0.,1.), sd=floor(vL.y+.5); float up=smoothstep(.58,.8,n.y);
          ${one ? '' : 'float near=smoothstep(20.,8.,dist); if(near>.01) tp=relief(up>.5?(path>.45?12.:g):sd,tp,n,normalize(vTv),dx,dy,near);'}
          float mac=textureGrad(uT,vec3(vTp.xz*.017+vTp.y*.011,7.),dx.xz*.017,dy.xz*.017).a; bool top=up>.01&&(g!=sd||path>.02), full=top&&up>=1.; vec4 a=vec4(0.); if(!full||g==sd) a=one(sd,tp,w,dx,dy,d1,r1); if(top){ // full: płaski grunt w całości przykrywa fakturę boku
            float pk=path+(mac-.5)*.5, k=0.; vec4 b=vec4(0.),c=b; vec3 dc=vec3(0.); vec2 rc=vec2(0.); if(path>.02&&pk>.25){ c=one(12.,tp,w,dx,dy,dc,rc); k=smoothstep(.4,.56,path+(c.a-.5)*.3+(mac-.5)*.5); }
            if(k<1.){ if(g==sd){ b=a; d2=d1; r2=r1; } else b=one(g,tp,w,dx,dy,d2,r2);
            float far=smoothstep(14.,42.,dist)*.65; if(far>.01){ vec4 b2=one(g,tp*.27+3.7,w,dx*.27,dy*.27,d3,r3); b=mix(b,b2,far); d2=mix(d2,d3,far); r2=mix(r2,r3,far); } }
            if(k>=1.){ b=c; d2=dc; r2=rc; } else if(k>0.){ b=mix(b,c,k); d2=mix(d2,dc,k); r2=mix(r2,rc,k); } if(full){ a=b; d1=d2; r1=r2; } else { k=smoothstep(.25,.75,up+(a.a-.5)*.5); a=mix(a,b,k); d1=mix(d1,d2,k); r1=mix(r1,r2,k); } }
          ${one ? 'diffuseColor.rgb*=mix(vec3(1.),a.rgb,.8);' : `float mc=textureGrad(uT,vec3(vTp.zx*.0071+.3,7.),dx.zx*.0071,dy.zx*.0071).a; diffuseColor.rgb*=a.rgb*(.66+mac*.68)*mix(vec3(.94,1.,1.04),vec3(1.08,1.,.9),smoothstep(.35,.65,mc));`} gD=d1; gR=r1.x; gAO=r1.y;
          float wt=smoothstep(uW+.75,uW+.1,vWp.y+(a.a-.5)*.5)*step(uW-6.,vWp.y); ${one ? '' : `if(uPud>0.&&n.y>.97&&path>.25){ float pl=smoothstep(.53,.6,mac*.62+mc*.42-a.a*.16+(path-.6)*.05)*smoothstep(.25,.6,path)*uPud; wt=max(wt,smoothstep(0.,.5,pl)); gSp=smoothstep(.35,.85,pl); }
          if(g==3.&&up>.5&&dist<30.){ vec2 c=floor(vWp.xz*34.); float h=fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453); gAO+=0.; vec3 e=normalize(vWp-cameraPosition); gR=mix(gR,.0,0.); gSp=-smoothstep(.985,1.,fract(h*7.+dot(e,vec3(9.1,5.3,7.7))*1.5))*step(.6,h)*smoothstep(30.,12.,dist); }`}
          diffuseColor.rgb*=1.-wt*.42; gR=mix(gR,.16,wt*.75); if(gSp>0.){ gR=mix(gR,.035,gSp); gD*=1.-gSp; gAO=mix(gAO,1.,gSp); diffuseColor.rgb*=1.-gSp*.35; } diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*sqrt(gAO),.6); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness*gR,.03,1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=normalize(normal-normalMatrix*(gD*${one ? '1.6' : '2.8'}));`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=gAO; reflectedLight.indirectSpecular*=gAO; if(gSp<0.) reflectedLight.directSpecular+=reflectedLight.directDiffuse*-gSp*9.; if(vWp.y<uW){ float dp=uW-vWp.y; reflectedLight.directDiffuse*=1.+(caus(vWp.xz*1.5)-.55)*smoothstep(0.,.35,dp)*exp(-dp*.35); }`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=1.-max(smoothstep(.42,.05,roughnessFactor)*.66,metalness*.85);'); // kanał alfa: ile powierzchnia odbija (dla raytracingu)
  }; m.customProgramCacheKey = () => 'swiat3' + (one ? one.layer + '_' + one.scale : ''); return m;
}
// liście i trawa: kartki z wyciętą fakturą, kołyszą się na wietrze i lekko przepuszczają słońce
export function leafMaterial(map, sway = 0.05, o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map, alphaTest: 0.42, side: 2, roughness: 0.85, ...o }); m.defines.TANIO = m.defines.ZASLONA = 1;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, see, GI, { uTime: wind }); s.vertexShader = 'uniform float uTime;varying vec3 vWp;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 at=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
      #ifdef USE_INSTANCING
      at=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
      #endif
      float ph=at.x*.35+at.z*.27+position.x*.8+position.y*.5; transformed.xz+=vec2(sin(uTime*1.7+ph),cos(uTime*1.3+ph*1.3))*position.y*${sway.toFixed(3)}*(.6+.4*sin(uTime*.6+at.x*.05));`).replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq;
      #endif
      vWp=(modelMatrix*wq).xyz;`);
    s.fragmentShader = 'varying vec3 vWp;uniform vec3 uP,uC;uniform float uV;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + VEIL).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.16*pow(max(dot(normalize(vWp-cameraPosition),vec3(${SUN.x.toFixed(3)},${SUN.y.toFixed(3)},${SUN.z.toFixed(3)})),0.),3.)*4.;`); };
  m.customProgramCacheKey = () => 'liscie' + sway; return m;
}
