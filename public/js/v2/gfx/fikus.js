// Model Fikusia w wersji 2: gładka rzeźba (głowa z pyszczkiem, uszy, ogon, ogrodniczki, trampki, czapka), oczy z tęczówką i powiekami.
import * as THREE from 'three';
import { ball, star, cyl, merge } from '../../geo.js';
import { smin, smax, step, ell, caps, rbox, sculpt } from './rzezba.js';
const C = (h) => new THREE.Color(h), OR = C(0xe86a14), OD = C(0xb8430a), CR = C(0xfdeed6), DK = C(0x3a2119), PK = C(0xe8a48e), RED = C(0xc9201c), WH = C(0xf3f0ea), { abs, max, min, hypot } = Math;
// ---- głowa: środek w zerze, przód +z ----
const ear = (x, y, z) => { const X = abs(x); let d = caps(X, y, z * 1.55, [0.245, 0.24, -0.05], [0.4, 0.76, -0.12], 0.205, 0.03); return smax(d, -ell(X - 0.325, y - 0.47, z - 0.115, 0.1, 0.24, 0.1), 0.05); };
const head = (x, y, z) => {
  const X = abs(x); let d = ell(x, y - 0.02, z + 0.01, 0.415, 0.365, 0.375); d = smin(d, ell(X - 0.19, y + 0.115, z - 0.12, 0.215, 0.175, 0.2), 0.14); d = smin(d, caps(X, y, z, [0.3, -0.09, 0.06], [0.5, -0.19, -0.03], 0.11, 0.012), 0.12);
  d = smin(d, caps(x, y, z, [0, -0.09, 0.25], [0, -0.095, 0.53], 0.17, 0.078), 0.13); d = smin(d, ell(X - 0.075, y + 0.145, z - 0.45, 0.085, 0.066, 0.1), 0.05); d = smin(d, ell(x, y + 0.21, z - 0.36, 0.085, 0.05, 0.1), 0.05);
  d = smax(d, -ell(X - 0.17, y - 0.04, z - 0.38, 0.112, 0.142, 0.09), 0.05); return smin(d, ear(x, y, z), 0.07);
};
const headTint = (x, y, z, c, n) => {
  const X = abs(x), e = ear(x, y, z) < 0.012 && y > 0.27; c.copy(OR).lerp(OD, step(0.1, -0.35, z) * 0.5 + step(0.25, 0.38, y) * 0.15);
  if (e) { c.lerp(PK, step(0.25, 0.7, n[2]) * step(0.09, 0.03, abs(X - 0.33)) * step(0.68, 0.6, y) * 0.9); c.lerp(DK, step(0.56, 0.62, y)); return; }
  const b = -0.035 - step(0.42, 0.2, z) * 0.03 + X * 0.12 - step(0.3, 0.45, X) * 0.06 - step(0.16, -0.16, z) * 0.5; c.lerp(CR, step(b + 0.02, b - 0.02, y)); c.lerp(CR, step(0.085, 0.05, hypot(X - 0.17, (y - 0.255) * 1.7)) * step(0.1, 0.25, z)); // białe policzki i łuki nad oczami
};
// ---- tułów ----
const body = (x, y, z) => { let d = ell(x, y - 0.46, z, 0.25, 0.31, 0.215); d = smin(d, ell(x, y - 0.35, z - 0.01, 0.265, 0.19, 0.235), 0.1); return smin(d, caps(x, y, z, [0, 0.66, 0], [0, 0.84, 0.01], 0.17, 0.14), 0.12); };
const overalls = (x, y, z) => { const X = abs(x), wz = max(-0.6 - z, z - 0.6); let r = y - 0.52 - x * x * 0.25; r = smin(r, max(rbox(x, y - 0.6, 0, 0.15, 0.13, 0.5, 0.05), -z), 0.05); r = smin(r, max(abs(X - 0.125 - max(0, y - 0.7) * 0.15) - 0.036, wz), 0.03); return smax(body(x, y, z) - 0.024 - 0.008 * step(0.03, 0.0, abs(r)), r, 0.022); };
// ---- ogon: łuk do tyłu i w górę, puszysta kita ----
const TL = Array.from({ length: 9 }, (_, i) => { const k = i / 8; return [Math.sin(k * 3) * 0.03, -0.02 + k * k * 0.62, -0.05 - Math.sin(k * 2.1) * 0.5, [0.055, 0.085, 0.13, 0.17, 0.195, 0.19, 0.155, 0.095, 0.018][i]]; });
const tail = (x, y, z) => { let d = 9; for (let i = 0; i < 8; i++) d = smin(d, caps(x, y, z, TL[i], TL[i + 1], TL[i][3], TL[i + 1][3]), 0.03); const a = Math.atan2(x, z + 0.4); return d - 0.007 * Math.sin(a * 7 + y * 9) * step(0.02, 0.2, y); };
// ---- kończyny ----
const arm = (x, y, z) => { let d = caps(x, y, z, [0, 0.02, 0], [0, -0.22, 0.01], 0.082, 0.066); d = smin(d, ell(x, y + 0.31, z - 0.015, 0.086, 0.1, 0.098), 0.05); for (const i of [-1, 0, 1]) d = smin(d, caps(x, y, z, [0, -0.35, 0.02 + i * 0.055], [0, -0.415 + abs(i) * 0.015, 0.03 + i * 0.06], 0.042, 0.034), 0.018); return smin(d, caps(x, y, z, [0, -0.29, 0.08], [0, -0.34, 0.135], 0.036, 0.03), 0.03); };
const shoe = (x, y, z) => { let d = ell(x, y + 0.165, z - 0.085, 0.122, 0.098, 0.205); d = smin(d, ell(x, y + 0.13, z + 0.02, 0.108, 0.13, 0.115), 0.06); d = smin(d, max(abs(y + 0.055) - 0.014, hypot(x, z + 0.015) - 0.112), 0.02); const o = max(ell(x, y + 0.2, z - 0.075, 0.138, 0.2, 0.228), abs(y + 0.215) - 0.034); return smax(smin(d, o, 0.012), -y - 0.25, 0.015); };
const shoeTint = (x, y, z, c) => { c.copy(RED); if (y < -0.178) c.copy(WH); else if (z > 0.2 && y < -0.02) c.copy(WH); else if (y > -0.075) c.copy(WH); if (y < -0.205 && y > -0.222) c.copy(RED); };
// ---- czapka ----
const cap = (x, y, z) => { y -= 0.05 + z * 0.1; const pl = 0.145 + z * 0.17 - y, X = abs(x); let d = ell(x, y - 0.1, z + 0.02, 0.462, 0.4, 0.435); d = smax(d, pl, 0.03); d = smax(d, -(ell(x, y - 0.09, z + 0.02, 0.41, 0.35, 0.385)), 0.02); d += 0.006 * step(0.02, 0.0, abs(pl + 0.055)); const a = Math.atan2(x, z + 0.02); d += 0.005 * step(0.03, 0.0, abs(Math.sin(a * 3)) * hypot(x, z)); const bx = max(rbox(x, y - 0.2 + x * x * 0.42 + (z - 0.4) * 0.28, z - 0.38, 0.33, 0.014, 0.27, 0.014), hypot(x * 0.88, z - 0.33) - 0.31); d = smin(d, max(bx, 0.3 - z), 0.02); d = smin(d, ell(x, y - 0.5, z + 0.02, 0.04, 0.022, 0.04), 0.01); return smax(d, -(ell(X - 0.32, y - 0.42, (z + 0.07) * 1.2, 0.16, 0.42, 0.16)), 0.02); };
const onFace = (x, y) => { let z = 0.8; for (let i = 0; i < 60; i++) { const d = head(x, y, z); if (d < 0.001) break; z -= d * 0.7; } return [x, y, z + 0.002]; }; // punkt na powierzchni pyszczka
function eyeball() { // biegun kuli patrzy do przodu: źrenica, tęczówka z promieniami, białko
  const g = new THREE.SphereGeometry(1, 48, 44).rotateX(Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 3), q = new THREE.Color(), A = C(0xa85c18), B = C(0xffc04a), K = C(0x080608), W = C(0xf6f4f0);
  for (let i = 0; i < p.count; i++) { const a = Math.acos(min(1, p.getZ(i))), t = Math.atan2(p.getY(i), p.getX(i)); q.copy(K); if (a > 0.4) { q.copy(B).lerp(A, step(0.0, 1, p.getY(i) * 1.1 + 0.4)).multiplyScalar(0.85 + 0.2 * Math.sin(t * 17) * Math.sin(t * 7)); } if (a > 0.76) q.copy(C(0x2a1206)); if (a > 0.84) q.copy(W).multiplyScalar(1 - 0.25 * step(1.2, 1.7, a)); c.set([q.r, q.g, q.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
export function buildFikus(h, MAT, extra) { // h: Hero z gotowymi grupami; stare siatki wypadają, szkielet i animacje zostają
  const wipe = (g) => { for (const m of g.children.filter((o) => o.isMesh)) { g.remove(m); m.geometry.dispose(); } }, add = (g, geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; }, solid = (c) => (x, y, z, o) => o.copy(c);
  const keep = [h.prop, h.crown]; for (const o of keep) h.head.remove(o); for (const g of [h.torso, h.head, h.tail, ...h.arms, ...h.legs, h.cap]) wipe(g); for (const o of keep) h.head.add(o);
  const { fur, cloth } = MAT, { skin, gloss, metal } = extra;
  add(h.head, sculpt([-0.58, -0.36, -0.42], [0.58, 0.84, 0.66], 0.021, head, headTint), fur);
  h.eyes = [1, -1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.165, 0.035, 0.29); g.rotation.set(0.0, s * 0.22, 0); g.scale.set(0.108, 0.142, 0.092); add(g, eyeball(), gloss).castShadow = false; add(g, ball(0.17, 0xffffff, { x: 0.27, y: 0.38, z: 0.9, sz: 0.35, seg: 12 }), extra.glint).castShadow = false; const lid = new THREE.Group(); add(lid, sculpt([-1.2, -0.1, -1.2], [1.2, 1.2, 1.2], 0.07, (x, y, z) => smax(abs(hypot(x, y, z) - 1.07) - 0.06, -y, 0.05), solid(OR)), fur).castShadow = false; g.add(lid); h.head.add(g); g.lid = lid; return g; });
  add(h.head, merge([ball(0.052, 0x140d0f, { y: -0.052, z: 0.592, sx: 1.25, sy: 0.85, sz: 0.8, seg: 20, seg2: 14 })]), gloss); // nos
  const SM = [[-0.165, -0.115], [-0.13, -0.158], [-0.075, -0.178], [-0.025, -0.165], [0, -0.135], [0.025, -0.165], [0.075, -0.178], [0.13, -0.158], [0.165, -0.115]].map(([x, y]) => onFace(x, y)), smile = new THREE.CatmullRomCurve3(SM.map((v) => new THREE.Vector3(...v))), tube = new THREE.TubeGeometry(smile, 48, 0.0085, 6); tube.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tube.attributes.position.count * 3).fill(0.02), 3)); add(h.head, tube, skin).castShadow = false;
  add(h.torso, sculpt([-0.36, 0.1, -0.34], [0.36, 1, 0.34], 0.024, body, (x, y, z, c) => c.copy(OR).lerp(CR, step(0.17, 0.13, abs(x) - (y - 0.6) * 0.1) * step(0.02, 0.08, z))), fur);
  add(h.torso, sculpt([-0.4, 0.08, -0.36], [0.4, 0.98, 0.38], 0.018, overalls, solid(WH)), cloth); add(h.torso, merge([1, -1].map((s) => cyl(0.026, 0.026, 0.02, 20, 0xffc840, { x: s * 0.112, y: 0.672, z: 0.222, rx: 1.3 }))), metal);
  add(h.tail, sculpt([-0.28, -0.16, -0.85], [0.28, 0.95, 0.1], 0.024, tail, (x, y, z, c) => c.copy(OD).lerp(OR, step(-0.05, 0.2, y)).lerp(CR, step(0.3, 0.36, y + Math.sin(Math.atan2(x, z + 0.45) * 6) * 0.022 + z * -0.1))), fur);
  const A = sculpt([-0.14, -0.5, -0.16], [0.14, 0.13, 0.2], 0.014, arm, (x, y, z, c) => c.copy(OR).lerp(DK, step(-0.13, -0.2, y + Math.sin(Math.atan2(x, z) * 5) * 0.012))), L = sculpt([-0.17, -0.12, -0.17], [0.17, 0.12, 0.17], 0.02, (x, y, z) => caps(x, y, z, [0, 0.02, 0], [0, -0.07, 0], 0.088, 0.076), solid(DK)), B = sculpt([-0.18, -0.28, -0.2], [0.18, 0.02, 0.34], 0.012, shoe, shoeTint);
  h.arms.forEach((a, i) => { a.position.set(i ? -0.255 : 0.255, 0.735, 0); add(a, A, fur); }); h.legs.forEach((l, i) => { l.position.x = i ? -0.15 : 0.15; add(l, L, fur); add(l, B, skin); });
  add(h.cap, sculpt([-0.5, -0.02, -0.5], [0.5, 0.56, 0.68], 0.018, cap, solid(WH)), cloth); add(h.cap, merge([star(0.095, 0xffc840, { y: 0.335, z: 0.375, rx: -0.42, d: 0.025 })]), metal);
  h.head.scale.setScalar(0.93);
}
