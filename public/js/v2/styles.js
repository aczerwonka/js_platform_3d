// Wygląd brył wersji 2. Style zwracają części z wierzchem w y=0, przed obrotem i ustawieniem na miejscu.
import * as THREE from 'three';
import { F } from './gfx/faktury.js';
import { ball, box, cone, cyl, ring, rock, disc, slab } from '../geo.js';
export const dark = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
const M4 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
export const place = (g, x, y, z, ry = 0, s = 1) => g.applyMatrix4(M4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), new THREE.Vector3(s, s, s)));
const fill = (n, c) => { const C = new THREE.Color(c), a = new Float32Array(n * 3); for (let k = 0; k < n; k++) a.set([C.r, C.g, C.b], k * 3); return new THREE.BufferAttribute(a, 3); };
// graniastosłup o pochylonym wierzchu (pochylnie, dachy, zjeżdżalnie)
export function wedge(s, top, side) {
  const l = s.hz * 2, g = new THREE.BoxGeometry(s.hx * 2, 1, l, 1, 1, Math.max(1, Math.round(l / 3))).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), A = new THREE.Color(top), B = new THREE.Color(side), D = B.clone().multiplyScalar(0.6);
  for (let i = 0; i < p.count; i++) { const up = p.getY(i) > 0, t = s.a + (s.b - s.a) * (p.getZ(i) / l + 0.5), q = n.getY(i) > 0.5 ? A : up ? B : D; p.setY(i, up ? t : s.t ? t - s.t : s.y0); c.set([q.r, q.g, q.b], i * 3); }
  g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return place(g, s.x, 0, s.z, s.yaw);
}
const drum = (r, h, top, side, lip = 0.35) => { const seg = Math.max(14, Math.round(r * 5)), k = Math.min(lip, h * 0.6); return [cyl(r, r, k, seg, top, { y: -k / 2 }), cyl(r - 0.12, r - Math.min(0.4, h * 0.08), h - k, seg, side, { y: -k - (h - k) / 2, c2: dark(side, 0.7) })]; };
export const FLIP = [[0xff6fa8, 0xd43f80], [0x4fb4ff, 0x2a78d8]];
const slice = (r, i, c) => { const q = new THREE.CircleGeometry(r, 6, i * Math.PI / 4, Math.PI / 4); q.setAttribute('color', fill(q.attributes.position.count, c)); q.attributes.uv.array.fill(0.25); return q.rotateX(-Math.PI / 2).translate(0, 0.03, 0); };
const flat = (o) => ({ pat: false, ...o });
export const STYLE = {
  ziemia: (s, w, h, l, C) => (s.r ? drum(s.r, h, ...C, 0.55) : [slab(w, h, l, ...C, flat({ r: 0.8, lip: 0.55 }))]),
  klif: (s, w, h, l, C, R) => {
    const a = STYLE.ziemia(s, w, h, l, C), n = Math.min(26, Math.round((s.r ? s.r * 6 : w + l) * h / 16));
    for (let i = 0; i < n; i++) { const q = R() * 6.283, y = -0.9 - R() * Math.max(0.1, h - 1.6), e = R() < 0.5 ? -1 : 1; let x, z; if (s.r) { x = Math.sin(q) * (s.r - 0.25); z = Math.cos(q) * (s.r - 0.25); } else if (R() < 0.5) { x = e * (w / 2 - 0.25); z = (R() - 0.5) * (l - 1); } else { x = (R() - 0.5) * (w - 1); z = e * (l / 2 - 0.25); } a.push(rock(0.35 + R() * 0.5, dark(C[1], 0.8 + R() * 0.35), { x, y, z, sy: 0.6 })); } return a;
  },
  mur: (s, w, h, l, C) => (s.r ? drum(s.r, h, ...C) : [slab(w, h, l, ...C, flat({ r: 0.12, b: 0.06, lip: 0.4 }))]), // cegły robi faktura
  gladka: (s, w, h, l, C) => (s.r ? drum(s.r, h, ...C) : [slab(w, h, l, ...C, flat({ r: 0.3, b: 0.1, lip: 0.25 }))]),
  deska: (s, w, h, l) => { if (s.r) return [...drum(s.r, h, 0xd99a56, 0x9a6234), ring(s.r, 0.1, 0x8a5530, { rx: 1.571 })]; const n = Math.max(1, Math.round(l / 0.8)), a = [box(w * 0.9, h * 0.5, l * 0.96, 0x8a5530, { y: -h * 0.7 })]; for (let i = 0; i < n; i++) a.push(box(w, h * 0.5, l / n * 0.9, [0xd99a56, 0xc88a48][i % 2], { y: -h * 0.25, z: (i + 0.5) * l / n - l / 2 })); return a; },
  kadlub: (s, w, h, l) => [slab(w, h, l, 0xd99a56, 0x9a5a30, flat({ r: Math.min(w, l) * 0.3, b: 0.12, lip: 0.4 })), slab(w + 0.3, 0.5, l + 0.3, 0xffd23e, 0xe0a020, flat({ y: -0.75, r: Math.min(w, l) * 0.32, b: 0.1 }))],
  tort: (s, w, h, l, C) => { // polewa ścieka po bokach
    const a = s.r ? drum(s.r, h, ...C, 0.7) : [slab(w, h, l, ...C, flat({ r: 0.6, lip: 0.7 }))], n = Math.round(s.r ? s.r * 5 : (w + l) * 1.3);
    for (let i = 0; i < n; i++) { let x, z; const u = i / n * 2 * (w + l); if (s.r) { const q = i / n * 6.283; x = Math.sin(q) * (s.r - 0.12); z = Math.cos(q) * (s.r - 0.12); } else if (u < w) { x = u - w / 2; z = l / 2 - 0.1; } else if (u < w + l) { x = w / 2 - 0.1; z = l / 2 - (u - w); } else if (u < 2 * w + l) { x = w / 2 - (u - w - l); z = -l / 2 + 0.1; } else { x = -w / 2 + 0.1; z = u - 2 * w - l - l / 2; } a.push(ball(0.34, C[0], { x, y: -0.65, z, sy: 1 + (i * 7 % 5) * 0.4, seg: 7, seg2: 5 })); } return a;
  },
  pien: (s, w, h) => [cyl(s.r * 0.9, s.r, h, 12, 0xa87444, { y: -h / 2, c2: 0x7a4e2c }), ...[0, 1, 2, 3, 4].map((i) => cone(1.3, 4, 6, 0x8a5a34, { x: Math.sin(i * 1.257) * s.r, y: -h + 3, z: Math.cos(i * 1.257) * s.r }))],
  lodyga: (s, w, h) => [cyl(s.r * 0.8, s.r, h, 12, 0x6fd64c, { y: -h / 2, c2: 0x2f9138 }), ...Array.from({ length: 14 }, (_, i) => ball(0.5, 0x4fbf3f, { x: Math.sin(i * 2.1) * s.r, y: -h * i / 14 - 0.5, z: Math.cos(i * 2.1) * s.r, sy: 0.6, seg: 7, seg2: 5 }))],
  lisc: (s, w, h, l) => [ball(0.62, 0x6fdc50, { sx: w * 0.95, sz: l * 0.9, sy: 0.35, y: -0.18, c2: 0x2f9138 }), box(0.12, 0.05, l * 0.9, 0xc9f5a0, { y: 0.03 })],
  grzyb: (s, w, h, l) => [ball(0.62, 0xff6b5a, { sx: w, sz: l, sy: 0.6, y: -0.34, c2: 0xc93f3a }), ...[[0.25, 0.2], [-0.25, -0.1], [0.05, -0.3]].map(([x, z]) => disc(0.24, 0xffffff, { x: x * w, y: 0.035, z: z * l })), cyl(0.3, 0.4, 0.8, 8, 0xfff0d8, { y: -0.9 })],
  korona: (s, w, h) => { const a = [cyl(s.r, s.r * 0.86, 0.5, 26, 0x6fd64c, { y: -0.25 }), ball(s.r * 0.95, 0x4fbf3f, { y: -h * 0.6, sy: h / s.r * 0.6, c2: 0x2f8a34, seg: 18 })], n = Math.round(s.r * 2.4); for (let i = 0; i < n; i++) { const q = i / n * 6.283; a.push(ball(1.5, 0x5fca46, { x: Math.sin(q) * s.r * 0.88, y: -1.45, z: Math.cos(q) * s.r * 0.88, sy: 0.85, c2: 0x2f9138, seg: 9, seg2: 6 })); } return a; },
  chmura: (s, w, h, l) => { const r = s.r || Math.min(w, l) / 2, a = s.r ? [cyl(r, r * 0.8, h, 26, 0xffffff, { y: -h / 2, c2: 0xc9d4ff })] : [slab(w, h, l, 0xffffff, 0xd9e2ff, flat({ r: 1 }))], n = Math.round((s.r ? r * 6.28 : w + l) / 1.5); for (let i = 0; i < n; i++) { const q = i / n * 6.283, k = 0.9 + (i * 7 % 4) * 0.2; a.push(ball(k, 0xffffff, { x: Math.sin(q) * (s.r ? r * 0.96 : w * 0.47), y: -k * 0.75, z: Math.cos(q) * (s.r ? r * 0.96 : l * 0.47), sy: 0.72, c2: 0xc9d4ff, seg: 9, seg2: 6 })); } return a; },
  dom: (s, w, h, l, C) => [slab(w, h, l, ...C, flat({ r: 0.15, b: 0.05, lip: 0.2 })), box(w + 0.25, 2.9, l + 0.25, 0xb99a7c, { y: -h + 1.45 }), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.3, h, 0.3, 0x9a6234, { x: x * w / 2, y: -h / 2, z: z * l / 2 })))],
  slup: (s, w, h) => { const n = Math.ceil(h / 0.9); return [...Array.from({ length: n }, (_, i) => cyl(s.r, s.r, h / n, 9, i % 2 ? 0xd99a56 : 0xffe14d, { y: -(i + 0.5) * h / n })), ball(s.r * 1.25, 0xffd23e, { y: -0.1, sy: 0.4 })]; },
  laska: (s, w, h) => { const n = Math.ceil(h / 0.6); return Array.from({ length: n }, (_, i) => cyl(s.r, s.r, h / n, 10, i % 2 ? 0xffffff : 0xff4f6d, { y: -(i + 0.5) * h / n })); },
  pasy: (s, w, h, l, C) => Array.from({ length: 6 }, (_, i) => cyl(s.r * (0.86 + i * 0.024), s.r * (0.884 + i * 0.024), h / 6, 20, C[i % 2], { y: -(i + 0.5) * h / 6 })),
  ruch: (s, w, h, l) => STYLE.gladka(s, w, h, l, [0x58b6ff, 0x2f7de0]),
  gondola: (s, w, h, l) => [slab(w, h, l, 0xffd23e, 0xe8524a, flat({ r: 0.5, b: 0.12, lip: 0.2 })), slab(w - 0.8, 0.06, l - 0.8, 0xfff3c4, 0xfff3c4, flat({ y: 0.04, r: 0.3, b: 0.03 }))],
  karuzela: (s, w, h) => [...drum(s.r, h, 0xffffff, 0xff8fb8), ...Array.from({ length: 8 }, (_, i) => slice(s.r - 0.2, i, [0xff6f9e, 0xffe14d, 0x5fd0f0, 0x7be07b][i % 4]))],
};
const along = (s, g) => place(g, s.x, 0, s.z, s.yaw);
export const RAMP = {
  schody: (s, C) => { const n = Math.max(2, Math.round(Math.abs(s.b - s.a) / 0.4)), l = s.hz * 2, out = [wedge({ ...s, a: s.a - 0.3, b: s.b - 0.3 }, C[1], C[1])]; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; out.push(along(s, box(s.hx * 2, 0.45, l / n + 0.04, C[0], { y: s.a + (s.b - s.a) * k - 0.22, z: -l / 2 + l * k }))); } return out; },
  deska: (s, C) => { const l = Math.hypot(s.hz * 2, s.b - s.a), n = Math.max(2, Math.round(l / 0.75)), out = [], q = Math.atan2(s.a - s.b, s.hz * 2); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; out.push(along(s, box(s.hx * 2, 0.26, l / n * 0.9, C[i % 2], { y: s.a + (s.b - s.a) * k - 0.14, z: -s.hz + s.hz * 2 * k, rx: q }))); } for (const e of [-1, 1]) for (const k of [0.02, 0.98]) out.push(along(s, cyl(0.1, 0.1, 0.9, 6, 0xffffff, { x: e * (s.hx - 0.1), y: s.a + (s.b - s.a) * k + 0.2, z: -s.hz + s.hz * 2 * k }))); return out; },
  tecza: (s) => [0xff5f6d, 0xffa63d, 0xffe14d, 0x6fd64c, 0x5fb8ff, 0xa78bfa].map((c, i) => { const w = s.hx / 6, o = (i - 2.5) * w * 2; return wedge({ ...s, hx: w, x: s.x + s.c * o, z: s.z - s.s * o }, c, dark(c, 0.85)); }),
  slizg: (s) => [wedge(s, 0x8fe4ff, 0x4aa8ee), ...[-1, 1].map((e) => wedge({ ...s, hx: 0.16, x: s.x + s.c * e * s.hx, z: s.z - s.s * e * s.hx, a: s.a + 0.35, b: s.b + 0.35, t: s.t + 0.35 }, 0xffffff, 0xd3ecff))],
};
// ściana do wspinania: zawsze z żółtą obwódką i kolorowymi uchwytami albo liśćmi, żeby dziecko od razu ją poznało
export function vine(c, theme, R) {
  const h = c.y1 - c.y0, leafy = ['laka', 'plaza', 'chmury'].includes(theme), my = c.y0 + h / 2, g = [box(c.w, h, 0.1, leafy ? 0x3f9f3a : { cukier: 0xff8fb8, lod: 0x9fe0ff }[theme] || 0xa8623a, { y: my, z: 0.02 })];
  for (const e of [-1, 1]) g.push(box(0.16, h, 0.18, 0xffe14d, { x: e * c.w / 2, y: my, z: 0.05 })); g.push(box(c.w + 0.16, 0.18, 0.2, 0xffe14d, { y: c.y1 - 0.05, z: 0.05 }));
  const n = Math.round(c.w * h * 0.9); for (let i = 0; i < n; i++) { const x = (R() - 0.5) * (c.w - 0.4), y = c.y0 + 0.3 + R() * (h - 0.6); g.push(leafy ? ball(0.3, [0x6fdc50, 0x58c843, 0x8fe86a][i % 3], { x, y, z: 0.1, sz: 0.4, sy: 0.75, seg: 6, seg2: 4 }) : ball(0.17, [0xffe14d, 0x5fd0f0, 0xff6f91, 0x7be07b][i % 4], { x, y, z: 0.12, seg: 7, seg2: 5 })); } return g;
}

// faktury stylów: [wierzch, boki]; 'g' = grunt krainy. Części z drewna, metalu itp. mogą mieć własną (g.fak)
export const FAK = { ziemia: ['g', F.ziemia], klif: ['g', F.skala], mur: [F.skala, F.cegla], gladka: [F.tynk, F.tynk], deska: [F.drewno, F.drewno], kadlub: [F.drewno, F.drewno], tort: [F.krem, F.ziemia], pien: [F.drewno, F.kora], lodyga: [F.kora, F.kora], lisc: [F.krem, F.krem], grzyb: [F.krem, F.krem], korona: [F.trawa, F.trawa], chmura: [F.snieg, F.snieg], dom: [F.tynk, F.tynk], slup: [F.drewno, F.drewno], laska: [F.krem, F.krem], pasy: [F.tynk, F.tynk], ruch: [F.drewno, F.drewno], gondola: [F.drewno, F.drewno], karuzela: [F.tynk, F.tynk], schody: [F.skala, F.cegla], rampa: ['g', F.ziemia], dach: [F.dachowka, F.dachowka], tecza: [F.krem, F.krem], slizg: [F.lod, F.lod] };
export const lay = (g, a, b = a) => { const u = g.attributes.uv.array; for (let i = 0; i < u.length; i += 2) { u[i] = a; u[i + 1] = b; } return g; };
