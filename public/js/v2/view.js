// Obraz krainy: teren z wypalonym światłem i cieniami, scalone bryły, drzewa instancjami.
// Rzeczy ruchome, monety, wrogów i efekty rysuje klasyczny LevelView.
import * as THREE from 'three';
import { LevelView } from '../view.js';
import { THEMES, DECOR, lowParts } from '../themes.js';
import { ball, cyl, disc, star, merge } from '../geo.js';
import { windOn } from './player.js';
import { EnemyView, MAT, starGeo, toon, mesh } from '../models.js';
import { rng, clamp } from '../const.js';
import { dist2, topAt, botAt } from './solids.js';
import { segDist } from './build.js';
import { STYLE, RAMP, FLIP, FAK, lay, wedge, place, dark, vine } from './styles.js';
import { F } from './gfx/faktury.js';
import { SUN as SUNV, GI, see, wind, wet, puddle, worldMaterial, leafMaterial, depthMaterial, veiled } from './gfx/materialy.js';
import { LOOK, skyMesh, environment, Water } from './gfx/niebo.js';
import { plant, tuft, TEX } from './gfx/rosliny.js';
import { gold } from './gfx/postacie.js';
import { Voxels } from './gfx/promienie.js';
import { Particles, emit } from './gfx/czasteczki.js';
import { Lawn } from './gfx/trawnik.js';
import { BossView } from './bossview.js';
import { DECO, npcGeo, balloonGeo, gunGeo } from './props.js';

const O = new THREE.Object3D();
export class WorldView extends LevelView {
  dynamics(L, d) {
    super.dynamics(L, d); this.coins.material = this.keep(gold({ roughness: 0.3, emissive: 0xc88600, emissiveIntensity: 0.55 })); const sm = this.keep(gold({ roughness: 0.3, emissive: 0xc07a00, emissiveIntensity: 0.55 })); for (const { s, m } of this.stars) { m.scale.setScalar(1.15); if (!s.got) m.material = sm; }
    if (this.g.boss2) this.szef = new BossView(this.g.boss2, this.scene);
    this.scene.traverse((o) => { if (o.isMesh && !o.material.transparent && !o.material.isShaderMaterial && !o.material.isMeshBasicMaterial) { o.castShadow = !o.userData.flat; o.receiveShadow = true; } });
  }
  // światło: niebo jako otoczenie (odbicia, światło rozproszone) i słońce z cieniem idącym za bohaterem
  light(K) {
    const sc = this.scene, sk = new THREE.Color(K.sun[0]).multiplyScalar(K.sun[1]); sc.remove(this.fx.m); this.fx.m.geometry.dispose(); this.fx.m.material.dispose(); this.fx.m.dispose(); this.fxScene = new THREE.Scene(); this.fx = new Particles(this.fxScene, this.g.L.theme); GI.gCl.value = K.cs || 0; puddle.value = K.pud || 0; this.shaft = sk.clone().multiplyScalar(0.05); const lava = this.g.L.liquid === 'lawa'; this.rays = { hor: new THREE.Color(K.hor), zen: new THREE.Color(K.zen), sc: sk, sea: new THREE.Color(K.water[0]).multiplyScalar(lava ? 0.5 : 0.12) }; sc.background = null; sc.fog = new THREE.FogExp2(K.hor, K.fog); for (const o of sc.children.filter((q) => q.isLight)) sc.remove(o); const env = environment(WorldView.r, K); this.keep(env); sc.environment = env.texture; sc.environmentIntensity = K.env ?? 0.95;
    const s = (this.sun = new THREE.DirectionalLight(K.sun[0], K.sun[1])); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0001; s.shadow.normalBias = 0.035; s.shadow.radius = 2.2; const c = s.shadow.camera; c.left = c.bottom = -52; c.right = c.top = 52; c.near = 1; c.far = 190; sc.add(s, s.target); this.keep({ dispose: () => s.shadow.map?.dispose() }); s.shadow.autoUpdate = true;
  }
  quality(q) { const n = q > 0 ? 2048 : 1024, s = this.sun.shadow; if (s.mapSize.x !== n) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; } s.autoUpdate = q > 1 || (this.fr = (this.fr || 0) + 1) % 2 === 0; if (this.lawn) this.lawn.on = q > 0; }
  noMirror() { return [this.blobs, this.lawn?.mesh, ...(this.seeOn ? [] : this.pre), ...this.beams.map((b) => b.m)].filter(Boolean); }
  dispose() { this.szef?.dispose(); this.water.dispose(); this.fx.dispose(); this.vox?.dispose(); this.lawn?.dispose(); super.dispose(); }
  statics(L, gfx) {
    this.world.dispose(); this.world = this.keep(worldMaterial()); this.worldI = this.keep(worldMaterial()); this.vm = [this.world, this.worldI]; const K = (this.look = LOOK[L.theme]); this.light(K); const R = rng(L.id.length * 77 + 5), th = { ...THEMES[L.theme], ...K }, fak = (g, s) => { const [a, b] = s.ice ? [F.lod, F.lod] : FAK[s.style] || FAK.gladka; return lay(g, a === 'g' ? K.g : a, b); }, G = new Map(), add = (x, z, ...g) => { const k = Math.floor(x / 28) + ',' + Math.floor(z / 28); if (!G.has(k)) G.set(k, []); G.get(k).push(...g); }; this.tall = []; this.dyn = []; this.mine = [];
    this.terrain(L, th, add);
    for (const s0 of L.solids) {
      let s = s0; if (s.vy) { s = { ...s0, y0: s0.y0 + s0.vy, y1: s0.y1 + s0.vy }; if (s.a !== undefined) { s.a += s0.vy; s.b += s0.vy; } if (s.go || s.hid || s.type === 'jelly' || s.type === 'fall') s = s0; } const flip = s.flip !== undefined;
      if (['q', 'brick1', 'leaf'].includes(s.type) || s.style === 'niewidzialny') continue;
      const w = s.r ? s.r * 2 : s.hx * 2, l = s.r ? s.r * 2 : s.hz * 2, h = s.y1 - s.y0;
      if (s.type === 'jelly' || s.type === 'fall') { this.dyn.push(this.dynSolid(s, THEMES[L.theme], w, h, l)); continue; }
      if (s.type === 'pipe') { add(s.x, s.z, place(merge([cyl(0.78, 0.78, 1.1, 18, 0x8d62ea, { y: 0.5, c2: 0x6a3fd0 }), cyl(0.95, 0.95, 0.4, 20, 0xffd23e, { y: 1.1 }), disc(0.74, 0x2b1a55, { y: 1.31 })]), s.x, s.y0, s.z)); continue; }
      const C = flip ? FLIP[s.flip] : s.col || { deska: th.bridge, dach: [0xe8524a, 0xc93f3a] }[s.style] || (['schody', 'rampa', 'klif', 'ziemia'].includes(s.style) ? [th.top, th.side] : [th.box, dark(th.box, 0.75)]);
      s0.vox = C; if (s.a !== undefined && !s.hid) { add(s.x, s.z, ...(RAMP[s.style] ? RAMP[s.style](s, C) : [wedge(s, ...C)]).map((g) => fak(g, s))); continue; }
      const geo = fak(merge((STYLE[s.style] || STYLE.gladka)(s, w, h, l, C, R)), s);
      if (s.go || s.hid || flip) { const m = new THREE.Mesh(this.keep(geo), this.world); m.position.set(s.x, s.y1, s.z); m.rotation.y = s.yaw; this.scene.add(m); this.mine.push({ s, m }); } else add(s.x, s.z, place(geo, s.x, s.y1, s.z, s.yaw));
    }
    for (const c of L.climbs) add(c.x, c.z, place(lay(merge(vine(c, L.theme, R)), F.drewno), c.x, 0, c.z, c.yaw));
    for (const d of L.deco) add(d.x, d.z, place(merge(DECO[d.kind]({ ...d, ...(d.r ? { top: th.top, c: th.side, c2: dark(th.side, 0.7) } : {}) })), d.x, d.y, d.z, d.yaw, ['blanki', 'kolo', 'dach4'].includes(d.kind) ? 1 : d.k)); // te trzy same używają k jako wymiaru
    this.plants(L, R, gfx);
    for (let i = 0; i < 16; i++) { // dalekie góry na horyzoncie
      const a = i / 16 * 6.283 + R() * 0.3, r = L.S + 70 + R() * 50, h = 14 + R() * 26, x = Math.cos(a) * r, z = Math.sin(a) * r;
      add(1000 + (i % 2) * 30, 0, L.theme === 'chmury' ? ball(16 + R() * 10, 0xffffff, { x, y: -6 + R() * 20, z, sy: 0.5, c2: 0xd9cfff }) : this.mountain(R, 26 + R() * 20, h * 1.7, x, z, th, K));
    }
    for (const gs of G.values()) { const m = new THREE.Mesh(this.keep(merge(gs, true)), this.world); m.matrixAutoUpdate = false; this.scene.add(m); }
    const dm = this.keep(depthMaterial()); this.pre = []; for (const o of [...this.scene.children]) { if (o.material !== this.world || o.isInstancedMesh || o.matrixAutoUpdate) continue; const m = new THREE.Mesh(o.geometry, dm); m.matrixAutoUpdate = false; m.renderOrder = -5; m.userData.flat = true; this.pre.push(m); this.scene.add(m); }
    this.extra(L); this.see(false);
  }
  leafy(m) { this.vm.push(m); return this.keep(m); }
  see(on) { if (this.seeOn === on) return; this.seeOn = on; for (const m of this.vm) veiled(m, on); for (const m of this.pre) m.visible = !on; } // prześwit przed bohaterem
  mountain(R, r, h, x, z, th, K) { // poszarpany stożek: skała, wyżej śnieg albo zieleń
    const g = new THREE.ConeGeometry(r, h, 40, 14), p = g.attributes.position, c = new Float32Array(p.count * 3), A = new THREE.Color(th.top), B = new THREE.Color(th.side), q = new THREE.Color(), s = R() * 9; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = Math.atan2(X, Z), k = Math.sin(a * 5 + s) * 0.13 + Math.sin(a * 11 + s * 3 + Y * 0.25) * 0.08 + Math.sin(a * 3 + Y * 0.12) * 0.12, t = Y / h + 0.5; p.setXYZ(i, X * (1 + k), Y + Math.sin(a * 7 + s) * h * 0.05 * (1 - t), Z * (1 + k)); q.copy(B).lerp(A, K.g === F.snieg ? clamp(t * 2 - 0.3, 0, 1) : clamp(0.8 - t * 1.3 + k, 0, 1)); c.set([q.r, q.g, q.b], i * 3); }
    g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.translate(x, h / 2 - 6, z); return lay(g, K.g, F.skala);
  }
  plants(L, R, gfx) {
    const K = this.look, leaf = {}, inst = (geo, list, mat = this.worldI) => { if (!list.length) return; const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((q, i) => m.setMatrixAt(i, q)); m.computeBoundingSphere(); this.scene.add(m); return m; };
    const parts = (geo, list, mat, D = 64) => { const M = new Map(); for (const q of list) { const k = Math.floor(q.elements[12] / D) + ',' + Math.floor(q.elements[14] / D); if (!M.has(k)) M.set(k, []); M.get(k).push(q); } for (const l of M.values()) inst(geo, l, mat); }; // w kawałkach: to, co poza kadrem, nie kosztuje nic
    const low = DECOR[L.theme].low, S = L.S - 3, bank = low.flatMap((k) => [0, 1].map(() => ({ geo: this.keep(lay(merge(lowParts(k, R)), F.krem)), at: [] })));
    for (let i = 0; i < 620 * gfx; i++) {
      const x = (R() * 2 - 1) * S, z = (R() * 2 - 1) * S, y = L.ground(x, z); if (y < -100 || Math.hypot(x, z) > L.limit + 1 || (L.waterY !== null && y < L.waterY + 0.35) || Math.abs(L.ground(x + 1, z) - y) > 0.7) continue;
      if (L.paint.some((p) => (p.pts ? segDist(x, z, p.pts)[0] < p.w + 0.3 : Math.hypot(x - p.x, z - p.z) < p.r)) || L.hash.at(x, z).some((s) => s.type !== 'leaf' && dist2(s, x, z) < 0.5 && s.y0 < y + 1)) continue;
      O.position.set(x, y, z); O.rotation.set(0, R() * 6.283, 0); O.scale.setScalar(0.9 + R() * 0.7); O.updateMatrix(); bank[Math.floor(R() * bank.length)].at.push(O.matrix.clone());
    }
    for (const b of bank) parts(b.geo, b.at);
    const kinds = {}; for (const t of L.trees) { O.position.set(t.x, t.y, t.z); O.rotation.set(0, t.kind === 'palm' ? 0 : t.ry, 0); O.scale.setScalar(t.k); O.updateMatrix(); (kinds[t.kind] ||= []).push(O.matrix.clone()); } for (const k in kinds) { const [pn, lf, tx] = plant(k); parts(this.keep(lay(pn, F.kora)), kinds[k]); if (lf) parts(this.keep(lf), kinds[k], (leaf[tx] ||= this.leafy(leafMaterial(TEX[tx](), tx === 'palma' ? 0.03 : 0.018)))); }
    const free = (x, z, y, k) => Math.hypot(x, z) < L.limit + 4 && (L.waterY === null || y > L.waterY + 0.7) && Math.abs(L.ground(x + 0.8, z) - y) < 0.8 && Math.abs(L.ground(x, z + 0.8) - y) < 0.8 && !L.paint.some((p) => (p.pts ? segDist(x, z, p.pts)[0] < p.w + k : Math.hypot(x - p.x, z - p.z) < p.r + k)) && !L.hash.at(x, z).some((s) => s.type !== 'leaf' && dist2(s, x, z) < 0.35 && s.y0 < y + 1), lw = { laka: [15000, 0.36, [1.5, 1.42, 0.8]], cukier: [5000, 0.24, [1.25, 1.1, 1.15]] }[L.theme];
    if (lw) this.lawn = new Lawn(this.scene, L, this.vox.gc.col, (x, z, y) => (free(x, z, y, 0.15) ? (L.theme === 'laka' ? 1 : 0.45) * clamp(0.75 + Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * 0.35, 0.3, 1) : 0), { n: lw[0] * gfx, h: lw[1], tip: lw[2] });
    const gr = { laka: [2600, 0xc4dc7a, 0xa5c65c], plaza: [500, 0xdcd592, 0xc3c87e], lod: [500, 0xe6e2c8, 0xcfcfb8], wulkan: [500, 0x8a6a4c, 0x6d5040], cukier: [500, 0xf3a8c8, 0xd982ac] }[L.theme]; if (!gr) return; const cells = new Map(), tg = this.keep(tuft(gr[1], gr[2])), tm = this.leafy(leafMaterial(TEX.trawa(), 0.16)); // trawa w kawałkach 32 m, żeby znikała poza kadrem
    for (let i = 0; i < gr[0] * gfx; i++) { const x = (R() * 2 - 1) * S, z = (R() * 2 - 1) * S, y = L.ground(x, z); if (y < -100 || Math.hypot(x, z) > L.limit + 4 || (L.waterY !== null && y < L.waterY + 0.7) || Math.abs(L.ground(x + 0.8, z) - y) > 0.7 || Math.abs(L.ground(x, z + 0.8) - y) > 0.7 || L.paint.some((p) => (p.pts ? segDist(x, z, p.pts)[0] < p.w + 0.1 : Math.hypot(x - p.x, z - p.z) < p.r)) || L.hash.at(x, z).some((s) => s.type !== 'leaf' && dist2(s, x, z) < 0.25 && s.y0 < y + 1)) continue; O.position.set(x, y - 0.04, z); O.rotation.set(0, R() * 6.283, 0); O.scale.set(0.8 + R() * 0.7, 0.55 + R() * 0.75, 0.8 + R() * 0.7); O.updateMatrix(); const k = Math.floor(x / 32) + ',' + Math.floor(z / 32); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(O.matrix.clone()); }
    this.grass = [...cells.values()].map((l) => { const m = inst(tg, l, tm); m.userData.flat = true; return m; }); O.scale.setScalar(1);
  }
  terrain(L, th, add) { // siatka 1 m; kolor z motywu, ścieżek i stromości; cień rzucany przez bryły i korony drzew
    const n = L.n, S = L.S, H = L.H, step = 28, A = new THREE.Color(th.top), B = new THREE.Color(th.side), W = new THREE.Color(L.liquid === 'lawa' ? 0x3a2a28 : L.theme === 'lod' ? 0xb9c4cc : 0xdcc795), c = new THREE.Color(), ok = (i, j) => i >= 0 && j >= 0 && i < n && j < n && H[j * n + i] > -100, hh = (i, j, y) => (ok(i, j) ? H[j * n + i] : y), col = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), pth = new Float32Array(n * n), gk = this.look.g;
    const paint = L.paint.map((p) => ({ p, c: new THREE.Color(p.c), x0: p.pts ? Math.min(...p.pts.map((v) => v[0])) - p.w - 1 : p.x - p.r - 1, x1: p.pts ? Math.max(...p.pts.map((v) => v[0])) + p.w + 1 : p.x + p.r + 1 }));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      if (!ok(i, j)) continue; const k = j * n + i, x = i - S, z = j - S, y = H[k], gx = (hh(i + 1, j, y) - hh(i - 1, j, y)) / 2, gz = (hh(i, j + 1, y) - hh(i, j - 1, y)) / 2, m = Math.hypot(gx, gz), l = Math.hypot(m, 1);
      nor.set([-gx / l, 1 / l, -gz / l], k * 3); c.copy(A).multiplyScalar(0.96 + 0.05 * Math.sin(x * 0.35 + Math.sin(z * 0.3) * 2)).lerp(B, clamp((m - 0.75) * 2.2, 0, 1)); if (L.waterY !== null) c.lerp(W, clamp((L.waterY + 1 - y) * 1.1, 0, 0.9));
      for (const v of paint) { if (x < v.x0 || x > v.x1) continue; const p = v.p, d = p.pts ? segDist(x, z, p.pts)[0] - p.w : Math.hypot(x - p.x, z - p.z) - p.r; if (d < 0.6) { const q = clamp(0.6 - d, 0, 0.85) * clamp(1.6 - m, 0, 1); c.lerp(v.c, q * 0.8); pth[k] = Math.max(pth[k], q); } }
      col.set([c.r, c.g, c.b], k * 3);
    }
    this.vox = new Voxels(this.g, this.look, { col, n, S });
    const deep = (...ks) => L.waterY !== null && Math.max(...ks.map((k) => H[k])) < L.waterY - 9;
    for (let J = 0; J < n - 1; J += step) for (let I = 0; I < n - 1; I += step) {
      const map = new Map(), P = [], N = [], K = [], U = [], X = [], v = (i, j) => { const k = j * n + i; if (!map.has(k)) { map.set(k, P.length / 3); P.push(i - S, H[k], j - S); N.push(nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2]); K.push(col[k * 3], col[k * 3 + 1], col[k * 3 + 2]); U.push(gk + pth[k] * 0.8, F.skala); } return map.get(k); };
      for (let j = J; j < Math.min(J + step, n - 1); j++) for (let i = I; i < Math.min(I + step, n - 1); i++) { const k = j * n + i; if (!ok(i, j) || !ok(i + 1, j) || !ok(i, j + 1) || !ok(i + 1, j + 1) || deep(k, k + 1, k + n, k + n + 1)) continue; const a = v(i, j), b = v(i + 1, j), d = v(i, j + 1), e = v(i + 1, j + 1); X.push(a, d, b, b, d, e); }
      if (!X.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(X);
      add(I - S + step / 2, J - S + step / 2, g); // razem z tym, co na nim stoi: jedno rysowanie zamiast dwóch
    }
    if (L.waterY !== null) return; const gs = []; // brzeg wielkiej chmury: puchate kłęby
    for (let j = 1; j < n - 1; j += 2) for (let i = 1; i < n - 1; i += 2) if (ok(i, j) && !(ok(i + 2, j) && ok(i - 2, j) && ok(i, j + 2) && ok(i, j - 2))) { const r = 2 + (i * 7 + j * 3) % 5 * 0.35; gs.push(ball(r, 0xffffff, { x: i - S, y: H[j * n + i] - r * 0.78, z: j - S, sy: 0.72, c2: 0xb9b4f0, seg: 14, seg2: 10 })); }
    if (gs.length) { const m = new THREE.Mesh(this.keep(lay(merge(gs), F.snieg)), this.world); m.matrixAutoUpdate = false; this.scene.add(m); }
  }
  extra(L) {
    this.elementsInit(L);
    const sc = this.scene;
    // słup światła nad każdą niezebraną gwiazdą: widać go z daleka
    const bg = this.keep(new THREE.CylinderGeometry(0.5, 0.5, 26, 10, 1, true).translate(0, 13, 0)), y = bg.attributes.position, c = new Float32Array(y.count * 3); for (let i = 0; i < y.count; i++) { const k = y.getY(i) > 13 ? 0 : 1; c.set([k, k * 0.85, k * 0.35], i * 3); } bg.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const bm = this.keep(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: 2, fog: false })); this.beams = L.stars.map((s) => { const m = new THREE.Mesh(bg, bm); m.position.set(s.x, s.y, s.z); m.renderOrder = 6; sc.add(m); return { s, m }; });
    const sg = this.keep(starGeo()), sm = this.keep(toon({ color: 0x9fe8ff, emissive: 0x2f7dc0, emissiveIntensity: 0.6 })); this.shards = L.groups.flatMap((g) => (g.shards || []).map((s) => { const m = new THREE.Mesh(sg, sm); m.scale.setScalar(0.6); m.position.set(s.x, s.y, s.z); sc.add(m); return { s, m }; }));
    this.btns = L.buttons.map((b) => { const m = mesh([cyl(1, 1.15, 0.25, 18, 0xffffff, { y: 0.12 })]), t = mesh([cyl(0.8, 0.8, 0.3, 18, 0xff4f5e, { y: 0.35 }), star(0.35, 0xffe14d, { y: 0.52, rx: -1.571, d: 0.04 })]); m.position.set(b.x, b.y, b.z); m.add(t); sc.add(m); return { b, t }; });
    this.npcs = L.npcs.map((n) => { const m = new THREE.Mesh(npcGeo(n.kind), MAT.thing); m.position.set(n.x, n.y, n.z); m.rotation.y = n.yaw; m.scale.setScalar(1.25); sc.add(m); return { n, m }; });
    if (L.balloon) { this.bal = new THREE.Mesh(balloonGeo(), MAT.thing); this.bal.position.set(L.balloon.x, L.balloon.y, L.balloon.z); sc.add(this.bal); }
    this.hat = this.hero.hatMesh(); this.hat.visible = false; sc.add(this.hat); this.forms = {};
    for (const [k, e] of Object.entries({ zaba: { r: 0.55, h: 0.85 }, pszczola: { r: 0.5, h: 0.8, fly: 1 } })) { const v = new EnemyView({ kind: k, x: 0, y: -99, z: 0, face: 0, stun: 0, t: 0, hop: 0, on: true, ...e }), h = this.hero.hatMesh(); h.position.y = 0.75; v.root.add(h); v.root.visible = false; sc.add(v.root); this.forms[k] = v; }
  }
  // żywioły: wiatr, gejzery, armaty, podnosząca się lawa
  elements(t) {
    for (const { w, m, u } of this.wv) { const on = windOn(w, this.g.t); u.t.value = t; u.a.value += ((on ? 1 : 0.12) - u.a.value) * 0.15; m.visible = Math.abs(w.x - this.g.p.x) < 150; }
    const g = this.g, R = g.L.rise; if (R) { this.lava.visible = Math.abs(g.p.x - R.x) < R.w + 50; this.lava.position.set(R.x, (g.riseY ?? R.y0) + Math.sin(t * 2) * 0.06, R.z); }
    for (const { c, m } of this.guns) { const hot = g.p.gun === c, k = hot && g.p.mt < 0.7 ? 1 + Math.sin(g.p.mt * 40) * 0.05 : 1; m.scale.set(k, 1, k); }
  }
  elementsInit(L) {
    this.wv = L.winds.map((w) => {
      const u = { t: { value: 0 }, a: { value: 1 }, c: { value: new THREE.Color(w.per ? 0xffa040 : 0xffffff) } }, h = w.y1 - w.y0, geo = this.keep(new THREE.CylinderGeometry(w.r, w.r * 0.86, h, 24, 1, true).translate(0, h / 2, 0));
      const mat = this.keep(new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: 2, vertexShader: 'varying vec2 q;varying float h;void main(){q=uv;h=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t,a;uniform vec3 c;varying vec2 q;varying float h;void main(){float s=fract(q.x*5.+h*.09-t*.35),w=smoothstep(.0,.12,s)*smoothstep(.34,.16,s);float d=step(.45,fract(h*.16-t*1.3+floor(q.x*5.+h*.09-t*.35)*.37));gl_FragColor=vec4(c,a*(.10+.6*w*d)*smoothstep(1.,.86,q.y)*smoothstep(0.,.06,q.y));}' }));
      const m = new THREE.Mesh(geo, mat); m.position.set(w.x, w.y0, w.z); m.renderOrder = 5; this.scene.add(m); return { w, m, u };
    });
    this.guns = L.guns.map((c) => { const m = new THREE.Mesh(gunGeo(), MAT.thing); m.position.set(c.x, c.y, c.z); m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(c.to[0] - c.x, c.to[2] - c.z); m.rotation.x = 0.4; this.scene.add(m); return { c, m }; });
    if (L.rise) { this.lava = new THREE.Mesh(this.keep(new THREE.CircleGeometry(L.rise.w * 1.5, 40).rotateX(-Math.PI / 2)), new Water({ waterY: null }, LOOK.wulkan, 1).mesh.material); this.scene.add(this.lava); }
  }
  sky(TH) {
    const L = this.g.L, K = LOOK[L.theme]; this.dome = skyMesh(K); this.scene.add(this.dome); this.water = new Water(L, K, L.waterY === null ? 2 : L.liquid === 'lawa' ? 1 : 0); this.sea = this.water.mesh; this.seaU = { off: { value: new THREE.Vector2() } }; this.seaY = 1e9; this.scene.add(this.sea);
  }
  update(dt, cam) {
    const g = this.g, p = g.p, L = g.L;
    for (const v of this.en) { const e = v.e; if (e.on && e.how === null) { v.root.visible = true; v.root.scale.set(1, 1, 1); v.root.rotation.z = 0; e.dt = 0; e.how = undefined; } if (!e.on && e.how === 'czapka') v.root.visible = false; }
    emit(this.fx, g, dt, this.look); const fx = this.fx; this.fx = { update: () => {} }; super.update(dt, cam); this.fx = fx; fx.update(dt, cam, this.px); const t = this.t; wind.value = t; this.lawn?.update(p, cam); fx.u.gy.value = p.y + (p.ground ? 0 : -0.5); if (this.szef && p.x > 1200) this.szef.update(t, dt, g.haz); { const u = 104 / 2048, q = this.sun; q.target.position.set(Math.round(p.x / u) * u, Math.round(p.y / u) * u, Math.round(p.z / u) * u); q.position.copy(q.target.position).addScaledVector(SUNV, 95); }
    this.sea.position.y = p.x > 200 ? 18 : L.waterY === null ? -26 : L.waterY + Math.sin(t * 0.9) * 0.05; wet.value = L.waterY === null || L.liquid === 'lawa' ? -999 : this.sea.position.y; this.water.u.land.value = L.waterY !== null && p.x < 200 ? 1 : 0;
    see.uV.value = this.veil || 0; this.see(see.uV.value > 0.03); this.elements(t, dt); see.uP.value.set(p.x, p.y + 0.8, p.z); see.uC.value.copy(cam.position);
    for (const { s, m } of this.mine) { if (s.flip !== undefined) { const k = m.scale.x + ((s.on ? 1 : 0.22) - m.scale.x) * Math.min(1, dt * 16); m.scale.set(k, k, k); continue; } m.visible = s.on; if (s.go) { m.position.set(s.x, s.y1, s.z); m.rotation.y = s.yaw; } }
    for (const { s, m } of this.beams) { m.visible = s.on && !s.got; m.rotation.y = t; const k = 0.8 + Math.sin(t * 2 + s.i) * 0.15; m.scale.set(k, 1, k); }
    for (const { s, m } of this.shards) { m.visible = s.on; m.rotation.y = t * 2.5; m.position.y = s.y + Math.sin(t * 2.4 + s.x) * 0.12; }
    for (const { b, t: q } of this.btns) q.position.y += ((b.on ? -0.25 : 0) - q.position.y) * Math.min(1, dt * 10);
    for (const { n, m } of this.npcs) { const near = g.sign === n; m.position.y = n.y + (near ? Math.abs(Math.sin(t * 6)) * 0.35 : 0); m.scale.y = 1.25 * (1 + Math.sin(t * 2.4 + n.x) * 0.025); if (near) { let d = (Math.atan2(p.x - n.x, p.z - n.z) - m.rotation.y) % 6.283; if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; m.rotation.y += d * Math.min(1, dt * 6); } }
    if (this.bal) { this.bal.rotation.z = Math.sin(t * 0.8) * 0.02; this.bal.scale.y = 1 + Math.sin(t * 1.4) * 0.008; }
    const h = g.hat; this.hat.visible = !!h; this.hero.cap.visible = !h; if (h) { this.hat.position.set(h.x, h.y - 0.2, h.z); this.hat.rotation.y = t * 22; }
    for (const k in this.forms) { const v = this.forms[k], on = p.form === k; v.root.visible = on; if (on) { Object.assign(v.e, { x: p.x, y: p.y, z: p.z, face: p.face, t, hop: p.ground ? 0 : 1 }); v.update(t, dt); } }
  }
}
