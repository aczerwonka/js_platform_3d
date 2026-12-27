// Obraz poziomu: statyczny świat scalony w kilka siatek z wypalonym światłem, reszta instancjonowana.
import * as THREE from 'three';
import { THEMES, DECOR, groundTex, seaTex, tallGeo, tallParts, lowParts } from './themes.js';
import { ball, box, cone, cyl, disc, ring, slab, merge, paint, canvasTex } from './geo.js';
import { Hero, EnemyView, MAT, coinGeo, starGeo, powerMesh, flagMesh, signMesh, blockTex, pipeGeo, doorMesh, toon } from './models.js';
import { Fx } from './fx.js';
import { rng, clamp, BLOCK_SIZE } from './const.js';

const O = new THREE.Object3D(), V = new THREE.Vector3(), D = new THREE.Vector3(), RAY = new THREE.Ray(), HIT = new THREE.Vector3();
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k);
let blobTex;

export class LevelView {
  constructor(game, { hero, gfx = 1, doorState = null } = {}) {
    this.g = game; const L = game.L, TH = (this.theme = THEMES[L.theme]), sc = (this.scene = new THREE.Scene()); this.own = []; this.t = 0;
    sc.background = new THREE.Color(TH.fog); sc.fog = new THREE.Fog(TH.fog, 42, 115);
    const sun = new THREE.DirectionalLight(0xfff4e0, 1.9); sun.position.set(-4.5, 8, 5); sc.add(new THREE.HemisphereLight(0xffffff, TH.top, 1.75), sun);
    this.world = this.keep(new THREE.MeshBasicMaterial({ vertexColors: true, map: groundTex(TH.tex) }));
    this.fx = new Fx(sc); this.hero = hero || new Hero(); sc.add(this.hero.root);
    this.statics(L, gfx); this.sky(TH); this.dynamics(L, doorState);
    blobTex ||= canvasTex(64, 64, (c) => { const q = c.createRadialGradient(32, 32, 4, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.65, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); });
    this.blobN = 8 + game.enemies.length; this.blobs = new THREE.InstancedMesh(this.keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), this.keep(new THREE.MeshBasicMaterial({ color: 0x14203c, map: blobTex, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), this.blobN); this.blobs.frustumCulled = false; sc.add(this.blobs);
  }
  keep(x) { this.own.push(x); return x; }
  dispose() { // zwalnia wszystko poza współdzielonymi bryłami i materiałami (userData.shared)
    this.scene.remove(this.hero.root);
    this.scene.traverse((o) => { if (!o.isMesh) return; if (o.isInstancedMesh) o.dispose(); if (!o.geometry.userData.shared) o.geometry.dispose(); if (!o.material.userData.shared) o.material.dispose(); o.userData.tex?.dispose(); if (o.parent?.userData.tex) o.parent.userData.tex.dispose(); });
    for (const o of this.own) o.dispose();
  }

  statics(L, gfx) {
    const R = rng(L.id.charCodeAt(0) * 91 + L.id.charCodeAt(2) * 7 + 5), clusters = new Map(), add = (i, ...gs) => { const k = Math.floor(i / 4); if (!clusters.has(k)) clusters.set(k, []); clusters.get(k).push(...gs); };
    this.tall = []; this.dyn = [];
    for (const s of L.solids) {
      const P = s.part, th = THEMES[P.theme], w = s.x1 - s.x0, h = s.y1 - s.y0, l = s.z1 - s.z0, x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2, at = { x, y: s.y1, z };
      const ew = P.h !== 'N';
      if (s.type === 'g') add(P.i, slab(w, h, l, th.top, th.side, { ...at, r: 0.8, lip: 0.55 }), ...this.under(th, w, l, x, s.y0, z));
      else if (s.type === 'box') { this.addSolidTall([slab(w, h + 0.05, l, th.box, shade(th.box, 0.8), { ...at, r: 0.4, lip: 0.3 })], s); add(P.i, disc(1, shade(th.top, 0.72), { x, y: s.y0 + 0.02, z, sx: w * 0.56, sy: l * 0.56 })); }
      else if (s.type === 'brick') { this.addSolidTall([slab(w, h, l, 0xffc98f, 0xd9854a, { ...at, r: 0.3, lip: 0.2 })], s); add(P.i, disc(1, shade(th.top, 0.72), { x, y: P.top + 0.025, z, sx: w * 0.45, sy: l * 0.45 })); }
      else if (s.type === 'bridge') { const n = Math.round((ew ? w : l) / 0.8), st = (ew ? w : l) / n; for (let i = 0; i < n; i++) { const q = -((ew ? w : l) / 2) + (i + 0.5) * st; add(P.i, box(ew ? st * 0.92 : w, 0.28, ew ? l : st * 0.92, th.bridge[i % 2], { x: x + (ew ? q : 0), y: s.y1 - 0.14, z: z + (ew ? 0 : q) })); } for (const e of [-1, 1]) for (let i = 0; i <= 3; i++) { const q = (i / 3 - 0.5) * ((ew ? w : l) - 0.5), o = e * ((ew ? l : w) / 2 - 0.12); add(P.i, cyl(0.12, 0.12, 0.7, 7, 0xffffff, { x: x + (ew ? q : o), y: s.y1 + 0.1, z: z + (ew ? o : q) })); } }
      else if (s.type === 'cloud') { const gs = []; gs.push(slab(w, h, l, 0xffffff, 0xd9e2ff, { ...at, r: 1.2, b: 0.3, lip: 0.3, pat: false })); const n = Math.round((w + l) * 0.9); for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = 0.7 + R() * 0.35; gs.push(ball(q, 0xffffff, { x: x + Math.cos(a) * w * 0.47, y: s.y1 - 0.55, z: z + Math.sin(a) * l * 0.47, sy: 0.62, seg: 9, seg2: 6, c2: 0xc9d4ff })); } if (!s.float) add(P.i, ...gs); else this.addSolidTall(gs, s); if (s.float) add(P.i, disc(1, shade(th.top, 0.76), { x, y: P.top + 0.025, z, sx: w * 0.45, sy: l * 0.45 })); }
      else if (s.type === 'pipe') { this.addTall(merge(pipeGeo(), true), x, s.y0, z, 1, 1.4); add(P.i, disc(1.25, shade(th.top, 0.7), { x, y: s.y0 + 0.02, z })); }
      else if (['move', 'fall', 'jelly', 'gate'].includes(s.type)) this.dyn.push(this.dynSolid(s, th, w, h, l));
    }
    for (const s of L.solids) if (s.type === 'q' || s.type === 'brick1') add(s.part.i, disc(0.62, shade(THEMES[s.part.theme].top, 0.72), { x: (s.x0 + s.x1) / 2, y: s.gy + 0.022, z: (s.z0 + s.z1) / 2 }));
    for (const l of L.lava) { const x = (l.x0 + l.x1) / 2, z = (l.z0 + l.z1) / 2, w = l.x1 - l.x0, d = l.z1 - l.z0; add(l.part.i, slab(w, 0.3, d, 0x5a3550, 0x5a3550, { x, y: l.y + 0.05, z, r: 0.6, pat: false })); const m = new THREE.Mesh(this.keep(merge([slab(w - 0.5, 0.2, d - 0.5, 0xff6a20, 0xff6a20, { r: 0.5, pat: false }), ...Array.from({ length: Math.ceil(w * d / 3) }, () => disc(0.16 + R() * 0.22, 0xffd35c, { x: (R() - 0.5) * (w - 1.2), y: 0.03, z: (R() - 0.5) * (d - 1) }))], true)), this.world); m.position.set(x, l.y + 0.08, z); this.scene.add(m); (this.lavas ||= []).push(m); }

    // dekoracje przy krawędziach (wysokie nigdy od strony kamery)
    for (const P of L.parts) {
      if (P.t !== 'g') continue; const d = DECOR[P.theme], busy = (x, z, r) => L.solids.some((s) => s.part === P && s !== P.solid && x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r) || ['stars', 'flags', 'signs', 'doors', 'pipes', 'coins', 'powers'].some((k) => L[k].some((o) => Math.hypot((o.x ?? 1e9) - x, (o.z ?? 1e9) - z) < r + 0.5)) || L.lava.some((o) => x > o.x0 - r && x < o.x1 + r && z > o.z0 - r && z < o.z1 + r) || (L.goal && Math.hypot(L.goal.x - x, L.goal.z - z) < 3);
      const joins = (x, z) => L.parts.some((q) => q !== P && x > q.cx - q.hx - 2.2 && x < q.cx + q.hx + 2.2 && z > q.cz - q.hz - 3 && z < q.cz + q.hz + 3); // nie zasłaniaj przejść
      const nT = P.hx * P.hz > 24 ? Math.round(2 + R() * 2) : 0, nL = Math.round(P.hx * P.hz * 4 / 14 * gfx); const placed = [];
      for (let i = 0, k = 0; i < nT && k < 14; k++) { const e = Math.floor(R() * 3), x = P.cx + (e === 0 ? -1 : e === 1 ? 1 : R() * 1.7 - 0.85) * (P.hx - 0.75), z = P.cz + (e === 2 ? -1 : R() * 1.5 - 0.95) * (P.hz - 0.75); if (busy(x, z, 1.1) || joins(x, z) || L.signs.some((o) => Math.abs(o.x - x) < 2.4 && z > o.z - 1 && z < o.z + 5) || placed.some((q) => Math.hypot(q[0] - x, q[1] - z) < 2.2)) continue; placed.push([x, z]); const s = 0.85 + R() * 0.35; this.addTall(tallGeo(d.tall[Math.floor(R() * d.tall.length)]), x, P.top, z, s, 3.2 * s, R() * 1.2 - 0.6); add(P.i, disc(0.9 * s, shade(THEMES[P.theme].top, 0.74), { x: x + 0.15, y: P.top + 0.02, z })); i++; }
      for (let i = 0; i < nL; i++) { const x = P.cx + (R() * 2 - 1) * (P.hx - 0.6), z = P.cz + (R() * 2 - 1) * (P.hz - 0.6); if (busy(x, z, 0.5)) continue; const g = merge(lowParts(d.low[Math.floor(R() * d.low.length)], R)); g.applyMatrix4(O.matrix.makeRotationY(R() * 1.6 - 0.8).setPosition(x, P.top, z)); add(P.i, g); }
    }
    // dalekie wysepki po bokach: świat wygląda na duży
    const main = L.parts.filter((p) => p.main); let k = 0;
    for (const P of main) for (const e of [-1, 1]) { if (R() < 0.25 || gfx < 1 && k % 2) { k++; continue; } const th = THEMES[P.theme], x = P.cx + e * (19 + R() * 16), z = P.cz + (R() - 0.5) * 12 - (P.h === 'N' ? 0 : 22), y = P.top - 3 - R() * 4, r = 3 + R() * 3.5; if (L.parts.some((q) => Math.abs(q.cx - x) < q.hx + r + 6 && Math.abs(q.cz - z) < q.hz + r + 5)) continue; const d = DECOR[P.theme], g = [slab(r * 2, 2.2, r * 1.8, th.top, th.side, { r: r * 0.8, b: 0.4, lip: 0.6 }), cone(r * 0.85, 4, 9, th.side, { y: -3.6, rx: Math.PI, c2: shade(th.side, 0.6) })]; for (let i = 0; i < 2; i++) { const m = merge(tallParts(d.tall[Math.floor(R() * d.tall.length)])); m.applyMatrix4(O.matrix.makeScale(1.3, 1.3, 1.3).setPosition((i - 0.5) * r * (0.7 + R() * 0.5), 0, (R() - 0.5) * r)); g.push(m); } const q = merge(g); q.translate(x, y, z); add(P.i + 1000, q); k++; }
    for (const gs of clusters.values()) { const m = new THREE.Mesh(this.keep(merge(gs, true)), this.world); m.matrixAutoUpdate = false; this.scene.add(m); }
  }
  under(th, w, l, x, y, z) { // spód wyspy: kilka zwisających brył
    const n = clamp(Math.round(w * l / 40), 1, 4), out = []; for (let i = 0; i < n; i++) out.push(cone(Math.min(w, l) * 0.3, 2.6, 7, shade(th.side, 0.62), { x: x + (i - (n - 1) / 2) * w / n * 0.6, y: y - 1.2, z: z + (i % 2 - 0.5) * l * 0.2, rx: Math.PI, c2: shade(th.side, 0.4) })); return out;
  }
  addTall(geo, x, y, z, s, h, ry = 0) { const m = new THREE.Mesh(geo, this.world); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = ry; m.updateMatrix(); m.matrixAutoUpdate = false; this.scene.add(m); this.tall.push({ m, b: new THREE.Box3(new THREE.Vector3(x - 0.95 * s, y, z - 0.95 * s), new THREE.Vector3(x + 0.95 * s, y + h, z + 0.95 * s)), a: 1 }); }

  addSolidTall(gs, s) { const m = new THREE.Mesh(this.keep(merge(gs, true)), this.world); m.matrixAutoUpdate = false; this.scene.add(m); this.tall.push({ m, b: new THREE.Box3(new THREE.Vector3(s.x0, s.y0, s.z0), new THREE.Vector3(s.x1, s.y1 - 0.05, s.z1)), a: 1 }); }

  dynSolid(s, th, w, h, l) {
    let gs;
    if (s.type === 'move') gs = [slab(w, h, l, 0x58b6ff, 0x2f7de0, { r: 0.5, lip: 0.35, pat: false }), slab(w - 1, 0.1, l - 1, 0x8fd2ff, 0x8fd2ff, { y: 0.05, r: 0.4, b: 0.04, pat: false }), ...[-1, 1].map((e) => cone(0.5, 0.8, 3, 0xffffff, s.mv[1] ? { x: e * 0.8, y: 0.1, rx: e > 0 ? -1.57 : 1.57, sz: 0.08 } : { y: 0.1, x: Math.abs(s.mv[0]) > 0.1 ? e * (w / 2 - 1.1) : 0, z: Math.abs(s.mv[0]) > 0.1 ? 0 : e * (l / 2 - 1.1), rx: Math.abs(s.mv[0]) > 0.1 ? -1.57 : e * 1.57, rz: Math.abs(s.mv[0]) > 0.1 ? -e * 1.57 : 0, sz: 0.1 }))];
    else if (s.type === 'fall') gs = th === THEMES.cukier ? [slab(w, h, l, 0xdba05a, 0xb5763a, { r: 1.6, b: 0.22, pat: false }), ...[[-1.2, -0.8], [0.9, -1.3], [0.2, 0.4], [-0.9, 1.2], [1.4, 0.9]].map(([x, z]) => ball(0.24, 0x6a3a22, { x, z, sy: 0.5, seg: 7 }))] : [slab(w, h, l, th === THEMES.lod ? 0xa5e5ff : 0xffb65c, th === THEMES.lod ? 0x5aa9e6 : 0xd9803a, { r: 0.6, pat: false }), ...[-0.25, 0.25].map((e) => box(0.1, 0.03, l * 0.5, 0xffffff, { x: e * w, y: 0.015, ry: 0.6 }))];
    else if (s.type === 'jelly') gs = [slab(w, h, l, 0xff5fa8, 0xe23c8a, { r: s.small ? 0.9 : 1.2, b: 0.25, lip: 0.3, pat: false }), slab(w * 0.72, 0.1, l * 0.72, 0xffa6d2, 0xffa6d2, { y: 0.04, r: s.small ? 0.65 : 0.9, b: 0.04, pat: false }), ...[-1, 1].map((e) => ball(0.1 * Math.min(w, 3), 0xffffff, { x: e * w * 0.3, y: 0.02, z: -l * 0.3, sy: 0.2, seg: 8 }))];
    else { // brama do zamkniętego świata: kraty z kłódką
      const horiz = w > l, W = Math.max(w, l) - 4, n = Math.ceil(W / 0.9); gs = [box(W + 0.6, 0.3, 0.3, 0xffd23e, { y: 2.6 }), box(W + 0.6, 0.3, 0.3, 0xffd23e, { y: 0.7 }), ...Array.from({ length: n + 1 }, (_, i) => cyl(0.13, 0.13, 3.2, 7, 0xff8f3a, { x: (i / n - 0.5) * W, y: 1.6 })), box(1.3, 1.1, 0.4, 0xffc928, { y: 1.6, z: 0.3 }), ring(0.42, 0.12, 0xc9d1e6, { y: 2.2, z: 0.3, arc: Math.PI }), ball(0.16, 0x5a3a1a, { y: 1.65, z: 0.52 }), box(0.1, 0.32, 0.1, 0x5a3a1a, { y: 1.45, z: 0.5 })]; if (!horiz) gs = [merge(gs).rotateY(Math.PI / 2)];
    }
    const m = new THREE.Mesh(this.keep(merge(gs, true)), this.world); if (s.type === 'gate') m.position.set((s.x0 + s.x1) / 2, s.y0, (s.z0 + s.z1) / 2); this.scene.add(m); return { s, m };
  }

  sky(TH) {
    const g = new THREE.SphereGeometry(230, 16, 12), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color(TH.sky[0]), b = new THREE.Color(TH.sky[1]), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { q.copy(b).lerp(a, clamp(p.getY(i) / 150, 0, 1)); c.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.dome = new THREE.Mesh(this.keep(g), this.keep(new THREE.MeshBasicMaterial({ vertexColors: true, side: 1, fog: false, depthWrite: false }))); this.dome.renderOrder = 5; this.scene.add(this.dome);
    // morze / chmury w dole: jeden czworokąt z przewijanym wzorem
    const m = this.keep(new THREE.MeshBasicMaterial({ color: TH.sea })), tex = seaTex(); this.seaU = { map2: { value: tex }, off: { value: new THREE.Vector2() }, spot: { value: new THREE.Color(TH.spot) } };
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.seaU); s.vertexShader = 'varying vec2 vW;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;'); s.fragmentShader = 'varying vec2 vW;uniform sampler2D map2;uniform vec2 off;uniform vec3 spot;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb=mix(diffuseColor.rgb,spot,texture2D(map2,vW*.028+off).r*.75);'); };
    m.customProgramCacheKey = () => 'sea'; this.sea = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2)), m); this.sea.renderOrder = 4; this.scene.add(this.sea); this.seaY = 1e9;
  }

  dynamics(L, doorState) {
    const sc = this.scene, inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.frustumCulled = false; m.count = n; sc.add(m); return m; };
    this.coins = inst(this.keep(coinGeo()), this.keep(toon({ emissive: 0x7a4a00, emissiveIntensity: 0.55 })), L.coins.length);
    const bg = this.keep(merge([this.cube()], false)); this.q = L.solids.filter((s) => s.type === 'q'); this.b = L.solids.filter((s) => s.type === 'brick1');
    const bm = (k) => this.keep(new THREE.MeshLambertMaterial({ map: blockTex(k), emissive: 0xffffff, emissiveMap: blockTex(k), emissiveIntensity: 0.22 }));
    this.qm = inst(bg, bm('q'), this.q.length); this.um = inst(bg, bm('used'), this.q.length); this.bm = inst(bg, bm('brick1'), this.b.length);
    this.stars = L.stars.map((s) => { const m = new THREE.Mesh((this.sg ||= this.keep(starGeo())), s.got ? (this.ghost ||= this.keep(toon({ transparent: true, opacity: 0.35 }))) : (this.sm ||= this.keep(toon({ emissive: 0xb07800, emissiveIntensity: 0.5 })))); m.position.set(s.x, s.y, s.z); sc.add(m); return { s, m }; });
    this.en = this.g.enemies.map((e) => { const v = new EnemyView(e); sc.add(v.root); return v; });
    this.flags = L.flags.map((f) => { const v = flagMesh(false); v.g.position.set(f.x, f.y, f.z); v.on = f.on ? 1 : 0; sc.add(v.g); return { f, v }; });
    if (L.goal) { this.goal = flagMesh(true); this.goal.g.position.set(L.goal.x, L.goal.y, L.goal.z); sc.add(this.goal.g); }
    for (const s of L.signs) { const m = signMesh(s.kind); m.position.set(s.x, s.y, s.z); sc.add(m); }
    for (const d of L.doors) { const st = doorState?.(d.id) || { stars: [], done: false }, m = doorMesh(d.id, [0x4fc04a, 0xffa63d, 0x5aa9f0, 0xff6fae, 0x9c86f5, 0xf0603a][d.world - 1], st); m.position.set(d.x, d.y, d.z); sc.add(m); if (st.done) { const f = flagMesh(false); f.g.position.set(d.x + 2.1, d.y, d.z + 0.3); f.on = 1; sc.add(f.g); this.flags.push({ f: { on: true }, v: f }); } }
    this.shots = [0x9fe8ff, 0xff7a2a].map((c, i) => inst(this.keep(new THREE.IcosahedronGeometry(i ? 0.3 : 0.28, 1)), this.keep(new THREE.MeshBasicMaterial({ color: c })), 8)); this.pow = new Map(); this.pops = [];
  }
  cube() { return paint(new THREE.BoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE), 0xffffff, { uv: true }); }
  popCoin(x, y, z) { const m = new THREE.Mesh(this.coins.geometry, this.coins.material); m.position.set(x, y, z); this.scene.add(m); this.pops.push({ m, t: 0, y }); }

  update(dt, cam, { win = false } = {}) {
    const g = this.g, L = g.L, p = g.p, t = (this.t += dt), px = cam.position.x, pz = cam.position.z, far = (x, z) => (x - px) ** 2 + (z - pz) ** 2 > 8100;
    this.hero.update(p, t, dt, { win, cam: Math.atan2(cam.position.x - p.x, cam.position.z - p.z) });
    const put = (m, i) => { O.updateMatrix(); m.setMatrixAt(i, O.matrix); };
    // monety: wspólny obrót, zebrane znikają z bufora
    O.rotation.set(0, t * 2.6, 0); O.scale.setScalar(1); let n = 0; for (const c of L.coins) if (c.on && !far(c.x, c.z)) { O.position.set(c.x, c.y + Math.sin(t * 2.5 + c.x + c.z) * 0.07, c.z); put(this.coins, n++); } this.coins.count = n; this.coins.instanceMatrix.needsUpdate = true;
    // bloczki
    O.rotation.set(0, 0, 0); let a = 0, u = 0; for (const s of this.q) { const b = Math.sin(clamp(s.bump, 0, 1) * Math.PI) * 0.4 * (s.dir || 1); O.position.set((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2 + b, (s.z0 + s.z1) / 2); O.scale.setScalar(1 + Math.abs(b) * 0.25); s.used ? put(this.um, u++) : put(this.qm, a++); } this.qm.count = a; this.um.count = u; this.qm.instanceMatrix.needsUpdate = this.um.instanceMatrix.needsUpdate = true;
    a = 0; O.scale.setScalar(1); for (const s of this.b) if (s.on) { O.position.set((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, (s.z0 + s.z1) / 2); put(this.bm, a++); } this.bm.count = a; this.bm.instanceMatrix.needsUpdate = true;
    for (const { s, m } of this.dyn) {
      if (s.type === 'gate') { m.visible = s.on; continue; }
      m.position.set((s.x0 + s.x1) / 2, s.y1, (s.z0 + s.z1) / 2);
      if (s.type === 'fall') { m.visible = s.y1 > s.y1h - 14; if (s.touched && s.ft < 0.9) { m.position.x += Math.sin(t * 55) * 0.06; m.position.z += Math.cos(t * 47) * 0.05; } if (s.back > 0) { s.back -= dt * 3; m.scale.setScalar(1 - Math.max(0, s.back)); } }
      if (s.type === 'jelly') { const k = 1 - Math.sin(clamp(s.bump, 0, 1) * Math.PI * 1.5) * 0.35 + Math.sin(t * 3 + m.position.x) * 0.02; m.position.y = s.y0 + (s.y1 - s.y0) * k; m.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); }
    }
    for (const { s, m } of this.stars) { m.visible = s.on; m.rotation.y = t * 1.8; m.position.y = s.y + Math.sin(t * 2 + s.i) * 0.12; }
    for (const e of this.en) if (e.root.visible && !far(e.e.x, e.e.z)) e.update(t, dt);
    for (const { f, v } of this.flags) { v.on += ((f.on ? 1 : 0) - v.on) * Math.min(1, dt * 5); v.c.visible = v.on > 0.05; v.c.position.y = 0.5 + v.on * (v.H - 0.95); this.wave(v.c, t, 0.55); }
    if (this.goal) { const G = this.goal, k = g.done ? clamp((p.mt - 0.4) / 1.2, 0, 1) : 0; G.c.position.y = 1.5 + k * 3.3; G.g.visible = g.bossDone; this.wave(G.c, t, 1); }
    // power-upy
    for (const o of L.powers) { let m = this.pow.get(o); if (!o.on) { if (m) { this.scene.remove(m); this.pow.delete(o); } continue; } if (!m) { m = powerMesh(o.kind); this.scene.add(m); this.pow.set(o, m); } m.position.set(o.x, o.y + Math.sin(t * 3) * 0.08, o.z); m.rotation.y = Math.sin(t * 1.5) * 0.6; m.scale.setScalar(1.45 * Math.min(1, 0.3 + o.t * 2)); if (o.kind === 'star') MAT.pstar.color.setHSL((t * 0.8) % 1, 0.9, 0.65); }
    for (let i = this.pops.length - 1; i >= 0; i--) { const c = this.pops[i]; c.t += dt; c.m.position.y = c.y + Math.sin(Math.min(1, c.t / 0.5) * Math.PI) * 1.5; c.m.rotation.y = c.t * 16; if (c.t > 0.5) { this.scene.remove(c.m); this.pops.splice(i, 1); } }
    let s0 = 0, s1 = 0; for (const b of g.shots) { O.position.set(b.x, b.y, b.z); O.rotation.set(t * 8, t * 11, 0); O.scale.setScalar(Math.min(1, 0.4 + b.t * 5)); if (b.fire ? s1 < 8 : s0 < 8) b.fire ? put(this.shots[1], s1++) : put(this.shots[0], s0++); } this.shots[0].count = s0; this.shots[1].count = s1; this.shots[0].instanceMatrix.needsUpdate = this.shots[1].instanceMatrix.needsUpdate = true;
    // cienie-bloby: gracz zawsze wie, gdzie wyląduje
    O.rotation.set(0, 0, 0); let k = 0; const blob = (x, y, z, r) => { if (k < this.blobN) { O.position.set(x, y + 0.04, z); O.scale.set(r, 1, r); put(this.blobs, k++); } };
    const gs = p.mode === 'fall' ? null : g.groundAt(p.x, p.y, p.z, 0.15); if (gs) blob(p.x, gs.y1, p.z, (1.25 - clamp((p.y - gs.y1) * 0.07, 0, 0.5)) * p.size);
    for (const e of g.enemies) if (e.on && !far(e.x, e.z)) blob(e.x, e.cy, e.z, e.r * 2.4); for (const s of L.stars) if (s.on && k < this.blobN && !far(s.x, s.z)) blob(s.x, s.y - 1.1, s.z, 1.1); this.blobs.count = k; this.blobs.instanceMatrix.needsUpdate = true;
    // zasłaniające obiekty robią się przezroczyste
    V.set(p.x, p.y + 0.8, p.z); D.copy(cam.position).sub(V); const dist = D.length(); RAY.set(V, D.normalize());
    for (const o of this.tall) { const hit = !far(o.b.min.x, o.b.min.z) && RAY.intersectBox(o.b, HIT) && HIT.distanceTo(V) < dist, w = hit ? 0.28 : 1; if (o.a === w) continue; o.a = Math.abs(o.a - w) < 0.04 ? w : o.a + (w - o.a) * Math.min(1, dt * 9); if (o.a < 1) { o.mat ||= this.keep(new THREE.MeshBasicMaterial({ vertexColors: true, map: this.world.map, transparent: true })); o.mat.opacity = o.a; o.m.material = o.mat; } else o.m.material = this.world; }
    if (this.lavas) for (const m of this.lavas) m.scale.y = 1 + Math.sin(t * 2 + m.position.x) * 0.4;
    const low = p.safe.y - 11; this.seaY = this.seaY > 1e8 ? low : this.seaY + (low - this.seaY) * Math.min(1, dt * 0.6); this.sea.position.set(px, this.seaY, pz); this.seaU.off.value.set(t * 0.006, t * 0.004); this.dome.position.copy(cam.position);
    this.fx.update(dt);
  }
  wave(m, t, s) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 3.2 - t * 6) * 0.13 * x * s); } p.needsUpdate = true; }
}

