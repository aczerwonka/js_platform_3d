// Bohater (lisek Fikuś), wrogowie i przedmioty. Przód modelu patrzy na +z.
import * as THREE from 'three';
import { DETAIL, ball, box, cone, cyl, half, ring, star, merge, disc, canvasTex, slab } from './geo.js';
import { clamp, damp } from './const.js';

const ramp = new THREE.DataTexture(new Uint8Array([150, 215, 255]), 3, 1, THREE.RedFormat); ramp.needsUpdate = true;
export const LOOKS = { make: null }; // wersja 2 podstawia tu materiały fizyczne
export const toon = (o = {}) => LOOKS.make ? LOOKS.make(o) : new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...o });
export const MAT = { fur: toon(), cloth: toon(), thing: toon(), enemy: toon(), dizzy: toon({ color: 0xb9c4ff }), boss: toon(), pstar: toon() };
for (const k in MAT) MAT[k].userData.shared = true;
const mesh = (parts, mat = MAT.thing) => new THREE.Mesh(merge(Array.isArray(parts) ? parts : [parts]), mat);
const eye = (x, y, z, s = 1) => [ball(0.085 * s, 0x1b1b2b, { x, y, z, sy: 1.5, sz: 0.5, seg: 8 }), ball(0.03 * s, 0xffffff, { x: x + 0.02 * s, y: y + 0.05 * s, z: z + 0.04 * s, seg: 6 })];
const OR = 0xff8a2b, CR = 0xfff0d8, DK = 0x5b3423;

export class Hero {
  constructor() {
    const g = (this.root = new THREE.Group()), b = (this.body = new THREE.Group()); g.add(b);
    const torso = (this.torso = new THREE.Group()), head = (this.head = new THREE.Group()); b.add(torso, head); head.position.y = 0.92;
    torso.add(mesh([ball(0.33, OR, { y: 0.52, sy: 1.1, sz: 0.92 }), ball(0.22, CR, { y: 0.62, z: 0.15, sz: 0.8 })], MAT.fur));
    torso.add(mesh([ball(0.35, 0xffffff, { y: 0.42, sy: 0.82, sz: 0.96 }), box(0.09, 0.34, 0.05, 0xffffff, { x: 0.16, y: 0.68, z: 0.29, rx: -0.25 }), box(0.09, 0.34, 0.05, 0xffffff, { x: -0.16, y: 0.68, z: 0.29, rx: -0.25 })], MAT.cloth));
    head.add(mesh([ball(0.44, OR, { sx: 1.1, sy: 0.95, seg: 16, seg2: 12 }), ball(0.2, CR, { x: 0.2, y: -0.12, z: 0.27 }), ball(0.2, CR, { x: -0.2, y: -0.12, z: 0.27 }), ball(0.16, CR, { y: -0.1, z: 0.42, sy: 0.8 }), ball(0.07, 0x22181c, { y: -0.05, z: 0.58, seg: 8 }), ring(0.08, 0.018, 0x5b3423, { y: -0.13, z: 0.565, rz: Math.PI, arc: Math.PI }),
      ball(0.06, 0xff9c8a, { x: 0.34, y: -0.08, z: 0.31, seg: 7 }), ball(0.06, 0xff9c8a, { x: -0.34, y: -0.08, z: 0.31, seg: 7 }), ...[1, -1].flatMap((s) => [ball(0.135, 0xffffff, { x: s * 0.175, y: 0.05, z: 0.385, sy: 1.3, sz: 0.5 }), ball(0.08, 0x1b1b2b, { x: s * 0.16, y: 0.045, z: 0.44, sy: 1.4, sz: 0.5 }), ball(0.032, 0xffffff, { x: s * 0.16 + 0.025, y: 0.095, z: 0.478, seg: 6 })]),
      ...[1, -1].flatMap((s) => [cone(0.19, 0.5, 8, OR, { x: s * 0.37, y: 0.5, rz: -s * 0.4, sz: 0.6 }), cone(0.12, 0.34, 7, CR, { x: s * 0.37, y: 0.47, z: 0.07, rz: -s * 0.4, sz: 0.5 }), cone(0.08, 0.17, 7, DK, { x: s * 0.445, y: 0.685, rz: -s * 0.4, sz: 0.65 })])], MAT.fur));
    const cap = (this.cap = new THREE.Group()); cap.add(mesh([half(0.47, 0xffffff, { y: 0.17, z: -0.06, sy: 0.72, rx: -0.22, sx: 1.04 }), cyl(0.475, 0.475, 0.08, 18, 0xe8eeff, { y: 0.18, z: -0.06, rx: -0.22, sx: 1.04 }), ball(0.32, 0xffffff, { y: 0.31, z: 0.4, sy: 0.15, sz: 0.75, rx: -0.45 })], MAT.cloth), mesh([star(0.13, 0xffe14d, { y: 0.42, z: 0.33, rx: -0.75, d: 0.03 })], MAT.thing)); head.add(cap);
    this.prop = mesh([cyl(0.03, 0.03, 0.2, 6, 0x8892a8), ball(0.5, 0xffe14d, { x: 0.36, y: 0.1, sx: 0.8, sy: 0.07, sz: 0.2 }), ball(0.5, 0xff5f6d, { x: -0.36, y: 0.1, sx: 0.8, sy: 0.07, sz: 0.2 }), ball(0.07, 0xffffff, { y: 0.12 })]); this.prop.position.y = 0.55; head.add(this.prop);
    this.crown = mesh([cyl(0.2, 0.17, 0.12, 10, 0xffc928), ...[0, 1, 2, 3, 4].map((i) => cone(0.06, 0.16, 5, 0xffd84d, { x: Math.cos(i * 1.257) * 0.17, y: 0.12, z: Math.sin(i * 1.257) * 0.17 }))]); this.crown.position.y = 0.54; head.add(this.crown); this.crown.visible = false;
    this.tail = new THREE.Group(); this.tail.position.set(0, 0.42, -0.26); this.tail.add(mesh([ball(0.21, OR, { y: 0.16, z: -0.26, sy: 1, sz: 1.5, rx: 0.5 }), ball(0.17, CR, { y: 0.32, z: -0.52, sz: 1.3, rx: 0.6 })], MAT.fur)); b.add(this.tail);
    const limb = (parts, x, y, m) => { const q = new THREE.Group(); q.position.set(x, y, 0); q.add(mesh(parts, m)); b.add(q); return q; };
    this.arms = [1, -1].map((s) => limb([ball(0.11, OR, { y: -0.12, sy: 1.6 }), ball(0.12, CR, { y: -0.3 })], s * 0.34, 0.72, MAT.fur));
    this.legs = [1, -1].map((s) => limb([cyl(0.1, 0.1, 0.16, 7, OR, { y: -0.06 }), ball(0.16, 0xe8413c, { y: -0.16, z: 0.05, sy: 0.75, sz: 1.4 }), ball(0.16, 0xffffff, { y: -0.23, z: 0.05, sy: 0.3, sz: 1.42 })], s * 0.17, 0.26, MAT.fur));
    const bm = new THREE.MeshBasicMaterial({ color: 0xbff4ff, transparent: true, opacity: 0.35, depthWrite: false }); this.bubble = new THREE.Mesh(new THREE.SphereGeometry(1.05, 18, 12), bm); this.bubble.position.y = 0.75; g.add(this.bubble);
    this.sq = 1; this.sv = 0; this.ph = 0; this.ang = Math.PI; this.idle = 0; this.yy = 0; this.lean = 0;
  }
  squash(v) { this.sv += v; }
  update(p, t, dt, { win = false, cam = 0 } = {}) {
    const sp = Math.hypot(p.vx, p.vz), gr = !!p.ground, b = this.body;
    // sprężynka squash & stretch
    this.sv += ((1 - this.sq) * 260 - this.sv * 17) * dt; this.sq = clamp(this.sq + this.sv * dt, 0.55, 1.5);
    const air = gr || p.mode !== 'play' ? 0 : clamp(Math.abs(p.vy) * 0.012, 0, 0.16), sy = this.sq + air, sx = 1 / Math.sqrt(sy);
    b.scale.set(sx, sy, sx); this.root.scale.setScalar(p.size);
    this.root.position.set(p.x, p.y, p.z);
    this.idle = sp < 0.4 && gr && !win ? this.idle + dt : 0;
    let want = p.face; if (win && p.mt > 0.7) want = cam + (p.mt < 1.5 ? (p.mt - 0.7) * 15.7 : 0); else if (this.idle > 4) want = cam;
    let da = (want - this.ang) % 6.2832; if (da > Math.PI) da -= 6.2832; if (da < -Math.PI) da += 6.2832; this.ang += da * (1 - Math.exp(-14 * dt)); this.root.rotation.y = this.ang;
    this.ph += sp * dt * 2.1 / p.size; const k = clamp(sp / 6, 0, 1), s = Math.sin(this.ph * 1.6), wave = (this.idle > 4 && this.idle % 6 < 5) || win;
    this.lean = damp(this.lean, gr ? k * 0.16 : p.gliding ? 0.35 : 0, 10, dt); b.rotation.x = this.lean + (p.lock > 0 && p.inv > 1 ? -p.lock * 3 : 0); b.position.y = gr ? Math.abs(Math.cos(this.ph * 1.6)) * 0.07 * k : 0;
    if (gr || p.mode !== 'play') { this.legs[0].rotation.x = s * 1.1 * k; this.legs[1].rotation.x = -s * 1.1 * k; } else { const u = p.vy > 0 ? 0.9 : 0.3; this.legs[0].rotation.x = -u; this.legs[1].rotation.x = u; }
    const [a0, a1] = this.arms; a0.rotation.set(0, 0, 0); a1.rotation.set(0, 0, 0);
    if (p.shootT > 0) { a0.rotation.x = -1.6; a0.rotation.z = 0.2; a1.rotation.z = -0.5; }
    else if (win && p.mt > 0.7) { const q = 2.6 + Math.sin(t * 14) * 0.25; a0.rotation.z = q; a1.rotation.z = -q; b.position.y = Math.abs(Math.sin(t * 7)) * 0.35; }
    else if (!gr) { const q = p.gliding ? 1.5 + Math.sin(t * 20) * 0.1 : p.vy > 0 ? 2.5 : 1.7; a0.rotation.z = q; a1.rotation.z = -q * (p.vy > 0 && !p.gliding ? 0.35 : 1); }
    else { a0.rotation.x = -s * k; a1.rotation.x = s * k; a0.rotation.z = 0.25 + k * 0.15; a1.rotation.z = -0.25 - k * 0.15; if (wave) { a0.rotation.z = 2.5 + Math.sin(t * 9) * 0.35; } }
    this.torso.scale.y = 1 + Math.sin(t * 2.6) * 0.012 * (1 - k); this.head.rotation.z = Math.sin(t * 1.7) * 0.04 * (1 - k) + s * 0.05 * k; this.head.position.y = 0.92 + Math.sin(t * 2.6) * 0.012;
    this.tail.rotation.y = Math.sin(t * 3 + this.ph) * (0.25 + k * 0.3); this.tail.rotation.x = k * 0.35 + (gr ? 0 : -clamp(p.vy * 0.05, -0.8, 0.6));
    this.prop.visible = p.pow.wings > 0; this.prop.rotation.y += dt * (p.gliding ? 30 : gr ? 2 : 10);
    const bub = p.mode === 'bubble'; this.bubble.visible = bub; if (bub) this.bubble.scale.setScalar(1 + Math.sin(t * 9) * 0.05);
    this.root.visible = !(p.inv > 0 && p.mode === 'play' && Math.sin(p.inv * 30) > 0.25);
    const fire = p.pow.fire > 0; MAT.cloth.color.set(fire ? 0xff5a36 : 0x2f6fe8);
    if (p.pow.star > 0 && (p.pow.star > 2 || Math.sin(p.pow.star * 14) > 0)) { const h = (t * 1.3) % 1; MAT.fur.emissive.setHSL(h, 1, 0.32); MAT.cloth.color.setHSL((h + 0.5) % 1, 1, 0.55); } else MAT.fur.emissive.setHex(0);
  }
}

// ---------- wrogowie ----------
const geos = {}; const once = (k, f) => { if (!geos[k]) { DETAIL.k = LOOKS.make ? 2.2 : 1; geos[k] = merge(f()); DETAIL.k = 1; geos[k].userData.shared = true; } return geos[k]; };
const face = (y, z, s = 1) => [ball(0.15 * s, 0xffffff, { x: 0.17 * s, y, z, sy: 1.25, sz: 0.5 }), ball(0.15 * s, 0xffffff, { x: -0.17 * s, y, z, sy: 1.25, sz: 0.5 }), ball(0.075 * s, 0x1b1b2b, { x: 0.15 * s, y, z: z + 0.07 * s, sy: 1.3, sz: 0.5, seg: 8 }), ball(0.075 * s, 0x1b1b2b, { x: -0.15 * s, y, z: z + 0.07 * s, sy: 1.3, sz: 0.5, seg: 8 })];
const EN = {
  grzyb: () => [cyl(0.34, 0.4, 0.5, 12, 0xffe8cf, { y: 0.42 }), half(0.66, 0x9b5de5, { y: 0.55, sy: 0.85, c2: 0x7a3fc4 }), cyl(0.64, 0.5, 0.1, 14, 0x6a35ad, { y: 0.52 }), ...[[0, 0.98, 0.32], [0.42, 0.8, 0.2], [-0.42, 0.8, 0.2], [0.2, 0.95, -0.35], [-0.25, 0.95, -0.3]].map(([x, y, z]) => ball(0.12, 0xffd7f2, { x, y, z, seg: 7 })), ...face(0.42, 0.33, 0.85), ball(0.05, 0xd8506a, { y: 0.26, z: 0.39, sx: 1.8, seg: 7 })],
  zaba: () => [ball(0.5, 0x2f9df5, { y: 0.38, sy: 0.75, c2: 0x1c6fd0 }), ball(0.36, 0xd9f4ff, { y: 0.3, z: 0.2, sy: 0.7 }), ball(0.18, 0x2f9df5, { x: 0.24, y: 0.75, z: 0.12 }), ball(0.18, 0x2f9df5, { x: -0.24, y: 0.75, z: 0.12 }), ...[1, -1].flatMap((s) => [ball(0.14, 0xffffff, { x: s * 0.24, y: 0.78, z: 0.22, sz: 0.6 }), ball(0.07, 0x1b1b2b, { x: s * 0.23, y: 0.78, z: 0.3, sz: 0.5, seg: 7 }), ball(0.2, 0x1c6fd0, { x: s * 0.42, y: 0.14, z: 0.1, sy: 0.6, sz: 1.4 })]), box(0.36, 0.04, 0.04, 0x174f96, { y: 0.42, z: 0.5 })],
  pszczola: () => [ball(0.42, 0xffcf2e, { y: 0.4, sz: 1.2 }), ring(0.37, 0.07, 0x3a2a22, { y: 0.4, z: -0.12 }), ring(0.29, 0.07, 0x3a2a22, { y: 0.4, z: -0.34 }), cone(0.08, 0.2, 6, 0x3a2a22, { y: 0.4, z: -0.56, rx: -1.57 }), ...face(0.5, 0.42, 0.8), ball(0.05, 0x3a2a22, { x: 0.18, y: 0.9, z: 0.3, seg: 6 }), ball(0.05, 0x3a2a22, { x: -0.18, y: 0.9, z: 0.3, seg: 6 }), cyl(0.02, 0.02, 0.3, 4, 0x3a2a22, { x: 0.14, y: 0.77, z: 0.27, rz: -0.25 }), cyl(0.02, 0.02, 0.3, 4, 0x3a2a22, { x: -0.14, y: 0.77, z: 0.27, rz: 0.25 })],
  kulka: () => [ball(0.65, 0xff6b4a, { seg: 16, seg2: 12 }), ring(0.6, 0.1, 0xfff2d8, { ry: 1.57 }), ...face(0.1, 0.56, 1.1), box(0.24, 0.05, 0.05, 0x7a2418, { y: -0.2, z: 0.6 })],
  boss: () => [ball(1.95, 0x5fcf7a, { y: 1.35, sy: 0.78, seg: 22, seg2: 16, c2: 0x2d9a6c }), ...[[1.2, 2.1, 0.5], [-1.1, 2.2, 0.3], [0.3, 2.5, -0.9], [-0.5, 1.6, -1.7], [1.4, 1.3, -0.9]].map(([x, y, z]) => ball(0.28, 0xa6f0a0, { x, y, z, sy: 0.7 })), ...[1, -1].flatMap((s) => [ball(0.46, 0xffffff, { x: s * 0.6, y: 1.85, z: 1.66, sz: 0.5, sy: 1.15 }), ball(0.23, 0x1b1b2b, { x: s * 0.52, y: 1.85, z: 1.88, sz: 0.4, sy: 1.2 }), ball(0.08, 0xffffff, { x: s * 0.52 + 0.07, y: 1.98, z: 1.97 }), ball(0.24, 0xff9fb0, { x: s * 1.2, y: 1.25, z: 1.52, sz: 0.4 })]), ring(0.5, 0.08, 0x1b4d3a, { y: 1.3, z: 1.9, rz: Math.PI, arc: Math.PI }), cyl(0.6, 0.52, 0.35, 10, 0xffc928, { y: 2.95 }), ...[0, 1, 2, 3, 4].map((i) => cone(0.17, 0.45, 5, 0xffd84d, { x: Math.cos(i * 1.257) * 0.5, y: 3.3, z: Math.sin(i * 1.257) * 0.5 }))],
};
const FOOT = () => [ball(0.17, 0x7a4a2c, { sy: 0.7, sz: 1.4 })], WING = () => [ball(0.34, 0xe8fbff, { x: 0.3, sy: 0.12, sz: 0.65 })], DIZZY = () => [0, 1, 2].map((i) => star(0.14, 0xffe14d, { x: Math.cos(i * 2.09) * 0.5, z: Math.sin(i * 2.09) * 0.5, d: 0.03 }));
export class EnemyView {
  constructor(e) {
    this.e = e; const g = (this.root = new THREE.Group()), k = e.kind; this.main = new THREE.Mesh(once(k, EN[k]), k === 'boss' ? MAT.boss : MAT.enemy); g.add(this.main);
    const ex = (key, f, x, y, z) => { const m = new THREE.Mesh(once(key, f), MAT.enemy); m.position.set(x, y, z); g.add(m); return m; };
    if (k === 'grzyb') this.feet = [ex('foot', FOOT, 0.2, 0.12, 0.05), ex('foot', FOOT, -0.2, 0.12, 0.05)];
    if (k === 'pszczola') { this.wings = [ex('wing', WING, 0.1, 0.75, -0.05), ex('wing', WING, -0.1, 0.75, -0.05)]; this.wings[1].scale.x = -1; }
    if (k !== 'boss') { this.diz = ex('dizzy', DIZZY, 0, e.h + 0.35, 0); this.diz.visible = false; }
    this.sq = 1; g.position.set(e.x, e.y, e.z);
  }
  update(t, dt) {
    const e = this.e, r = this.root, m = this.main;
    if (!e.on) { // zabawny koniec: zgniecenie albo odlot
      e.dt = (e.dt || 0) + dt; const k = e.dt; if (k > 0.7 && e.how !== 'fly') return (r.visible = false);
      if (e.how === 'fly') { r.position.y += (9 - k * 14) * dt; r.position.x += dt * 6; r.rotation.z += dt * 16; if (k > 1.5) r.visible = false; }
      else { const q = e.kind === 'boss' ? Math.max(0.01, 1 - k * 1.4) : 1; r.scale.set((1 + k * 0.7) * q, Math.max(0.08, 1 - k * 5) * q, (1 + k * 0.7) * q); }
      return r.visible;
    }
    r.position.set(e.x, e.y, e.z); let da = (e.face - r.rotation.y) % 6.2832; if (da > Math.PI) da -= 6.2832; if (da < -Math.PI) da += 6.2832; r.rotation.y += da * Math.min(1, dt * 8);
    const st = e.stun > 0; if (this.diz) { this.diz.visible = st; this.diz.rotation.y = t * 5; m.material = st ? MAT.dizzy : MAT.enemy; }
    if (st) { m.rotation.z = Math.sin(t * 6) * 0.15; return true; } m.rotation.z = 0;
    if (e.kind === 'grzyb') { const s = Math.sin(e.t * 9); m.rotation.z = s * 0.1; m.position.y = Math.abs(s) * 0.05; this.feet[0].position.z = 0.05 + s * 0.16; this.feet[1].position.z = 0.05 - s * 0.16; }
    else if (e.kind === 'zaba') { const q = 1 + (e.hop > 0 ? e.hop * 0.18 : Math.sin(e.t * 7) * 0.05); m.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); }
    else if (e.kind === 'pszczola') { const a = Math.sin(t * 45) * 0.7; this.wings[0].rotation.z = 0.3 + a; this.wings[1].rotation.z = -0.3 - a; m.rotation.x = 0.12; }
    else if (e.kind === 'kulka') { m.position.y = 0.65; m.rotation.x = (e.t * e.v) / 0.65 * 1; }
    else if (e.kind === 'boss') {
      const c = e.t % 3.4, sq = e.hop > 0 ? 1 + e.hop * 0.15 : c < 0.35 && e.step ? 0.72 + c * 0.8 : c > 1.8 ? 1 - (c - 1.8) * 0.6 : 1 + Math.sin(t * 3) * 0.03, z = 1 - (3 - e.hp) * 0.12; this.sq += (sq - this.sq) * Math.min(1, dt * 18);
      m.scale.set(z / Math.sqrt(this.sq), z * this.sq, z / Math.sqrt(this.sq)); MAT.boss.emissive.setHex(e.hit > 0 && Math.sin(t * 25) > 0 ? 0x884444 : 0); m.rotation.y = e.hit > 1 ? (e.hit - 1) * 12.57 : 0;
    }
    return true;
  }
}

// ---------- przedmioty ----------
export const coinGeo = () => merge([cyl(0.42, 0.42, 0.13, 18, 0xffc928, { rx: 1.5708 }), cyl(0.3, 0.3, 0.17, 14, 0xffe57a, { rx: 1.5708 }), box(0.1, 0.32, 0.2, 0xf2a516)]);
export const starGeo = () => merge([star(0.62, 0xffdf3a), ...eye(0.14, 0.06, 0.2, 0.9), ...eye(-0.14, 0.06, 0.2, 0.9), ...eye(0.14, 0.06, -0.2, 0.9), ...eye(-0.14, 0.06, -0.2, 0.9)]);
const POW = {
  grow: () => [cyl(0.17, 0.22, 0.36, 10, 0xfff4df, { y: -0.2 }), half(0.45, 0x19b6b0, { y: -0.06, sy: 0.9 }), cyl(0.44, 0.34, 0.07, 14, 0x0f8d8c, { y: -0.08 }), ...[0, 1, 2, 3].map((i) => ball(0.1, 0xffe14d, { x: Math.cos(i * 1.57) * 0.33, y: 0.12, z: Math.sin(i * 1.57) * 0.33, seg: 7 })), ball(0.11, 0xffe14d, { y: 0.33, seg: 7 })],
  fire: () => [cyl(0.05, 0.05, 0.5, 6, 0x3fb84a, { y: -0.25 }), ...[0, 1, 2, 3, 4, 5].map((i) => ball(0.17, i % 2 ? 0xff5a2a : 0xffa02a, { x: Math.cos(i * 1.047) * 0.25, y: 0.15 + Math.sin(i * 1.047) * 0.25, sz: 0.6 })), ball(0.18, 0xfff0a0, { y: 0.15, z: 0.04, sz: 0.8 }), ball(0.04, 0x1b1b2b, { x: 0.06, y: 0.17, z: 0.18, sy: 1.6, seg: 6 }), ball(0.04, 0x1b1b2b, { x: -0.06, y: 0.17, z: 0.18, sy: 1.6, seg: 6 })],
  star: () => [star(0.45, 0xffffff), ...eye(0.11, 0.04, 0.16, 0.8), ...eye(-0.11, 0.04, 0.16, 0.8)],
  wings: () => [half(0.36, 0xff5f6d, { y: -0.2 }), ball(0.26, 0x2f6fe8, { y: -0.17, z: 0.28, sy: 0.16 }), cyl(0.03, 0.03, 0.25, 5, 0x8892a8, { y: 0.22 }), ball(0.5, 0xffe14d, { x: 0.3, y: 0.34, sx: 0.7, sy: 0.07, sz: 0.2 }), ball(0.5, 0xffe14d, { x: -0.3, y: 0.34, sx: 0.7, sy: 0.07, sz: 0.2 })],
  magnet: () => [ring(0.3, 0.12, 0xe8413c, { y: -0.02, rz: Math.PI, arc: Math.PI }), ...[1, -1].flatMap((s) => [cyl(0.12, 0.12, 0.2, 9, 0xe8413c, { x: s * 0.3, y: 0.08 }), cyl(0.125, 0.125, 0.15, 9, 0xf4f6ff, { x: s * 0.3, y: 0.25 })])],
  boots: () => [1, -1].flatMap((s) => [ball(0.19, 0x35c24a, { x: s * 0.2, y: -0.15, z: 0.06, sz: 1.5, sy: 0.8 }), cyl(0.13, 0.15, 0.3, 9, 0x35c24a, { x: s * 0.2, y: 0.05, z: -0.06 }), ball(0.2, 0xffffff, { x: s * 0.2, y: -0.26, z: 0.06, sz: 1.5, sy: 0.3 }), ball(0.2, 0xffe14d, { x: s * 0.36, y: 0.06, z: -0.14, sx: 0.25, sy: 0.7 })]),
};
export const powerMesh = (k) => { const m = new THREE.Mesh(once('p' + k, POW[k]), k === 'star' ? MAT.pstar : MAT.thing); return m; };
export const flagMesh = (goal) => {
  const g = new THREE.Group(), H = goal ? 5.4 : 2.6;
  g.add(new THREE.Mesh(once('pole' + H, () => [cyl(goal ? 0.1 : 0.07, goal ? 0.12 : 0.08, H, 9, 0xffffff, { y: H / 2 }), ball(goal ? 0.3 : 0.16, 0xffd23e, { y: H + 0.1 }), ...(goal ? [cyl(0.9, 1.1, 0.35, 20, 0xffd23e, { y: 0.17 }), cyl(0.55, 0.7, 0.3, 18, 0xff5f6d, { y: 0.45 })] : [cyl(0.35, 0.45, 0.18, 14, 0xffd23e, { y: 0.09 })])]), MAT.thing));
  const c = new THREE.Mesh(new THREE.PlaneGeometry(goal ? 2 : 1.1, goal ? 1.3 : 0.7, 8, 1).translate(goal ? 1.05 : 0.58, 0, 0), new THREE.MeshBasicMaterial({ side: 2, map: flagTex(goal) })); g.add(c);
  return { g, c, H, on: 0 };
};
const texs = {};
const flagTex = (goal) => (texs['f' + goal] ||= canvasTex(128, 84, (c, w, h) => { c.fillStyle = goal ? '#35b34a' : '#ffb52e'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; starPath(c, w / 2, h / 2 + 2, 30); c.fill(); }));
export function starPath(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 - 1.5708, q = i % 2 ? r * 0.5 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
const font = '"Baloo 2","Segoe UI","Trebuchet MS",system-ui,sans-serif';
const button = (c, l, col, x, y, r) => { c.fillStyle = '#0003'; c.beginPath(); c.arc(x, y + 5, r, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = `bold ${r * 1.3}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(l, x, y + r * 0.08); };
const arrow = (c, x, y, a, s, col = '#ff7a2e') => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, -s); c.lineTo(s * 0.8, 0); c.lineTo(s * 0.3, 0); c.lineTo(s * 0.3, s * 0.8); c.lineTo(-s * 0.3, s * 0.8); c.lineTo(-s * 0.3, 0); c.lineTo(-s * 0.8, 0); c.closePath(); c.fill(); c.restore(); };
const PIC = {
  ruch: (c) => { c.fillStyle = '#3b4563'; c.beginPath(); c.arc(128, 96, 46, 0, 7); c.fill(); c.fillStyle = '#8792b5'; c.beginPath(); c.arc(128, 88, 28, 0, 7); c.fill(); arrow(c, 128, 28, 0, 22); arrow(c, 128, 166, Math.PI, 22); arrow(c, 56, 96, -1.57, 22); arrow(c, 200, 96, 1.57, 22); },
  skok: (c) => { button(c, 'A', '#35b34a', 80, 100, 46); arrow(c, 178, 90, 0, 56); },
  strzal: (c) => { button(c, 'B', '#e8413c', 72, 96, 44); for (let i = 0; i < 3; i++) { c.fillStyle = ['#5fd0f0', '#7be0ff', '#b8f2ff'][i]; starPath(c, 140 + i * 38, 96, 22 - i * 3); c.fill(); } },
  wrog: (c) => { c.fillStyle = '#9b5de5'; c.beginPath(); c.arc(128, 140, 52, Math.PI, 0); c.fill(); c.fillStyle = '#ffe8cf'; c.fillRect(100, 140, 56, 30); c.fillStyle = '#222'; c.fillRect(112, 146, 8, 14); c.fillRect(136, 146, 8, 14); arrow(c, 128, 44, Math.PI, 36); },
  blok: (c) => { c.fillStyle = '#ffb52e'; c.fillRect(88, 18, 80, 80); c.fillStyle = '#fff'; c.font = `bold 70px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 128, 62); arrow(c, 128, 142, 0, 34); },
  rura: (c) => { c.fillStyle = '#7a4fd8'; c.fillRect(90, 110, 76, 66); c.fillStyle = '#ffd23e'; c.fillRect(80, 92, 96, 26); arrow(c, 128, 46, Math.PI, 34); },
  lec: (c) => { button(c, 'A', '#35b34a', 72, 110, 42); c.fillStyle = '#ff5f6d'; c.beginPath(); c.arc(180, 130, 36, Math.PI, 0); c.fill(); c.fillStyle = '#ffd23e'; c.beginPath(); c.ellipse(180, 78, 54, 9, 0, 0, 7); c.fill(); c.fillStyle = '#3b4563'; c.fillRect(40, 166, 64, 8); },
  lawa: (c) => { c.fillStyle = '#ff7a36'; c.fillRect(50, 130, 156, 40); c.fillStyle = '#ffd35c'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(80 + i * 48, 138, 12, 0, 7); c.fill(); } arrow(c, 128, 70, 0, 48); },
};
const emoji = (e, b) => (c) => { c.font = `96px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(e, b ? 176 : 128, 100); if (b) button(c, b, b === 'A' ? '#35b34a' : '#e8413c', 70, 100, 42); };
Object.assign(PIC, { wspin: (c) => { c.fillStyle = '#58b83c'; c.fillRect(128, 18, 84, 156); c.fillStyle = '#ffe14d'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(148 + (i % 2) * 42, 36 + i * 18, 9, 0, 7); c.fill(); } arrow(c, 76, 96, 0, 56); }, czapka: emoji('🧢', 'B'), potrojny: emoji('🤸', 'A'), plywaj: emoji('🏊'), przejmij: emoji('🐸', 'B'), zjezdzalnia: emoji('🛷'), wiatr: emoji('🌬️'), armata: emoji('💣'), slisko: emoji('🧊'), klocki: emoji('🔀', 'A'), ksiezyc: emoji('🌙', 'A'), lawagora: emoji('🌋'), gejzer: emoji('⛲'), szef: emoji('👑') });
export const signTex = (k) => (texs['s' + k] ||= canvasTex(256, 192, (c, w, h) => { c.fillStyle = '#b5793f'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff6df'; c.beginPath(); c.roundRect(10, 10, w - 20, h - 20, 18); c.fill(); PIC[k](c); }));
export const signUrl = (k) => signTex(k).image.toDataURL();
export function signMesh(k) { const g = new THREE.Group(); g.add(new THREE.Mesh(once('signp', () => [cyl(0.09, 0.11, 1.1, 7, 0x9a6234, { y: 0.5 }), box(2.2, 1.66, 0.12, 0x9a6234, { y: 1.75, z: -0.05 })]), MAT.thing)); const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.57), new THREE.MeshBasicMaterial({ map: signTex(k) })); m.position.set(0, 1.75, 0.03); g.add(m); g.rotation.x = -0.12; return g; }
export const blockTex = (k) => (texs['b' + k] ||= canvasTex(128, 128, (c, w) => {
  if (k === 'brick1') { c.fillStyle = '#b85f35'; c.fillRect(0, 0, w, w); for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { c.fillStyle = (x + y) % 2 ? '#f09a5c' : '#e88a4c'; c.beginPath(); c.roundRect(x * 64 + (y % 2) * 32 + 3, y * 32 + 3, 58, 26, 6); c.fill(); } return; }
  const u = k === 'used'; c.fillStyle = u ? '#9a7352' : '#e8930f'; c.fillRect(0, 0, w, w); c.fillStyle = u ? '#b58b66' : '#ffc02e'; c.beginPath(); c.roundRect(7, 7, w - 14, w - 14, 16); c.fill();
  c.fillStyle = u ? '#9a7352' : '#fff3c4'; for (const [x, y] of [[22, 22], [106, 22], [22, 106], [106, 106]]) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); }
  if (!u) { c.font = `bold 92px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#c46d00'; c.fillText('?', 64, 76); c.fillStyle = '#fff'; c.fillText('?', 64, 70); }
}));
export const pipeGeo = () => [cyl(0.78, 0.78, 1.1, 18, 0x8d62ea, { y: 0.5, c2: 0x6a3fd0 }), cyl(0.95, 0.95, 0.4, 20, 0xffd23e, { y: 1.1 }), cyl(0.79, 0.79, 0.14, 18, 0xffffff, { y: 0.45 }), disc(0.74, 0x2b1a55, { y: 1.305 }), disc(0.42, 0x5a3aa8, { y: 1.31 })];
export function doorMesh(id, col, st) { // st: {done, stars, locked}
  const g = new THREE.Group();
  g.add(new THREE.Mesh(merge([ring(1.25, 0.26, col, { y: 1.5, arc: Math.PI }), cyl(0.26, 0.3, 1.5, 10, col, { x: 1.25, y: 0.75 }), cyl(0.26, 0.3, 1.5, 10, col, { x: -1.25, y: 0.75 }), ball(0.34, 0xffd23e, { x: 1.25, y: 1.5 }), ball(0.34, 0xffd23e, { x: -1.25, y: 1.5 }), star(0.36, 0xffe14d, { y: 2.95 })]), MAT.thing));
  const t = canvasTex(256, 300, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#fff'); q.addColorStop(1, '#' + new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.35).getHexString()); c.fillStyle = q; c.beginPath(); c.arc(128, 128, 128, Math.PI, 0); c.lineTo(256, 300); c.lineTo(0, 300); c.fill(); c.font = `bold 150px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#24406b'; c.fillText(id[2], 128, 130); for (let i = 0; i < 3; i++) { c.fillStyle = st.stars[i] ? '#ffc21a' : '#24406b33'; starPath(c, 60 + i * 68, 248, 32); c.fill(); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.7), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.5 })); m.position.y = 1.35; g.add(m); g.userData.tex = t;
  return g;
}
export { mesh, once, slab };
