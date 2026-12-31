// Rekwizyty i mieszkańcy krain wersji 2 (proceduralne bryły jak w models.js). Przód patrzy na +z, y=0 to podłoże.
import { ball, box, cone, cyl, half, ring, star } from '../geo.js';
import { once } from '../models.js';
const WO = 0x9a6234, YE = 0xffd23e, R4 = [0, 1, 2, 3];
export const DECO = {
  drzwi: () => [box(1.5, 2.2, 0.24, WO, { y: 1.1, z: 0.07 }), cyl(0.75, 0.75, 0.22, 16, WO, { y: 2.2, z: 0.07, rx: 1.571 }), box(1.15, 2, 0.1, 0xc98d55, { y: 1.05, z: 0.19 }), ball(0.09, YE, { x: 0.38, y: 1.1, z: 0.28 })],
  okno: () => [box(1.2, 1.2, 0.14, 0xffffff, { y: 0.4, z: 0.04 }), box(0.95, 0.95, 0.1, 0x8fdcff, { y: 0.4, z: 0.09 }), box(0.09, 0.95, 0.12, 0xffffff, { y: 0.4, z: 0.1 }), box(0.95, 0.09, 0.12, 0xffffff, { y: 0.4, z: 0.1 }), box(1.3, 0.25, 0.35, WO, { y: -0.3, z: 0.2 }), ...[-0.4, 0, 0.4].map((x, i) => ball(0.16, [0xff6f91, YE, 0xb07bff][i], { x, y: -0.08, z: 0.22, seg: 7, seg2: 5 }))],
  fontanna: () => [cyl(2, 2, 0.1, 22, 0x5fc8f5, { y: 0.05 }), ring(2, 0.2, 0xe9dfcf, { y: 0.08, rx: 1.571 }), cyl(0.25, 0.35, 1.6, 10, 0xe9dfcf, { y: 0.7 }), cyl(0.9, 0.4, 0.3, 14, 0xe9dfcf, { y: 1.6 }), ball(0.4, 0x9fe4ff, { y: 1.9 }), star(0.35, YE, { y: 2.6, d: 0.08 })],
  blanki: (d) => Array.from({ length: 8 }, (_, i) => box(0.9, 0.8, 0.5, 0xe9dfcf, { x: Math.sin(i * 0.785) * (d.k - 0.3), y: 0.4, z: Math.cos(i * 0.785) * (d.k - 0.3), ry: i * 0.785 })),
  brama: () => [box(3.4, 3.4, 0.3, 0x8a7a6c, { y: 1.7, z: 0.05 }), cyl(1.7, 1.7, 0.3, 20, 0x8a7a6c, { y: 3.4, z: 0.05, rx: 1.571 }), box(2.6, 3.3, 0.2, 0x7a4a2c, { y: 1.65, z: 0.16 }), cyl(1.3, 1.3, 0.2, 18, 0x7a4a2c, { y: 3.3, z: 0.16, rx: 1.571 }), box(2.6, 0.18, 0.1, YE, { y: 1.1, z: 0.28 }), box(2.6, 0.18, 0.1, YE, { y: 2.7, z: 0.28 }), star(0.5, 0xffe14d, { y: 5.6, z: 0.1, d: 0.1 })],
  choragiew: () => [cyl(0.08, 0.1, 4.5, 7, 0xffffff, { y: 2.2 }), box(1.7, 1, 0.06, 0xe8524a, { x: 0.9, y: 3.8 }), ball(0.18, YE, { y: 4.5 })],
  os: () => [cyl(0.4, 0.4, 2.6, 10, 0x7a4a2c, { rx: 1.571, z: 0.4 }), ball(0.7, YE, { z: 1.7 }), ...R4.map((i) => box(0.3, 13, 0.16, 0xb5793f, { z: 0.2, rz: i * 0.785 }))],
  namiot: () => [cone(2.4, 2.8, 5, 0xffa63d, { y: 1.4 }), cone(0.9, 1.7, 3, 0x5a3a2a, { y: 0.8, z: 1.35 }), ball(0.2, YE, { y: 2.9 })],
  beczki: () => [[0, 0, 0], [1.1, 0, 0.3], [0.5, 1, 0.1]].flatMap(([x, y, z]) => [cyl(0.48, 0.48, 1, 12, 0xb5793f, { x, y: y + 0.5, z }), ring(0.49, 0.05, 0x5a4a44, { x, y: y + 0.25, z, rx: 1.571 }), ring(0.49, 0.05, 0x5a4a44, { x, y: y + 0.75, z, rx: 1.571 })]),
  lawka: () => [box(2, 0.14, 0.6, 0xc98d55, { y: 0.55 }), box(2, 0.6, 0.12, 0xc98d55, { y: 1, z: -0.3, rx: -0.15 }), box(0.14, 0.55, 0.5, WO, { x: -0.8, y: 0.27 }), box(0.14, 0.55, 0.5, WO, { x: 0.8, y: 0.27 })],
  latarnia: () => [cyl(0.09, 0.14, 3, 8, 0x46506e, { y: 1.5 }), cyl(0.3, 0.2, 0.6, 8, 0xfff0a0, { y: 3.2 }), cone(0.42, 0.35, 8, 0x46506e, { y: 3.65 })],
  wozek: () => [box(1.8, 0.7, 1.2, 0xb5793f, { y: 0.9 }), ...[-1, 1].map((x) => cyl(0.5, 0.5, 0.14, 14, WO, { x: x * 0.98, y: 0.5, rz: 1.571 })), ...[[0.4, 0.2], [-0.4, 0], [0, -0.3], [0.1, 0.35]].map(([x, z], i) => ball(0.32, [0xff5f5f, 0xffa63d, 0x7be07b, YE][i], { x, y: 1.35, z })), ...[-0.6, 0.6].map((x) => box(0.1, 0.1, 1.4, WO, { x, y: 0.9, z: 1.1 }))],
  zagiel: () => [cyl(0.12, 0.12, 6.4, 7, WO, { y: 2.6, rz: 1.571, z: 0.45 }), box(5.6, 4.2, 0.1, 0xfff6e0, { y: 0.4, z: 0.55, rx: 0.06 }), box(5.6, 0.7, 0.12, 0xe8524a, { y: 0.9, z: 0.59, rx: 0.06 }), box(5.6, 0.7, 0.12, 0xe8524a, { y: -0.6, z: 0.5, rx: 0.06 })],
  lampa: () => [cyl(1.5, 1.5, 2.2, 12, 0xfff3a0, { y: 1.1 }), cone(2.2, 1.6, 14, 0xe8524a, { y: 3 }), ball(0.3, YE, { y: 3.9 })],
  lodka: () => [ball(1, 0xe8524a, { sx: 0.9, sy: 0.5, sz: 2, y: 0.1 }), ball(0.86, 0xc98d55, { sx: 0.9, sy: 0.3, sz: 2, y: 0.42 }), box(1.5, 0.1, 0.4, WO, { y: 0.65 })],
  iglo: () => [half(2.4, 0xffffff, { c2: 0xb9dcf7 }), cyl(1, 1, 1.4, 14, 0xe6f4ff, { y: 0.4, z: 2.3, rx: 1.571 }), cyl(0.72, 0.72, 0.1, 14, 0x3a5a8a, { y: 0.4, z: 3.02, rx: 1.571 })],
  slup: () => [cyl(0.25, 0.35, 9, 8, WO, { y: 4.5 }), box(2.4, 0.3, 0.3, WO, { y: 8.6 })],
  kolo: (d) => [ring(d.k, 0.22, 0xff6f9e), ring(d.k * 0.55, 0.14, YE), ...R4.map((i) => box(0.2, d.k * 2, 0.2, 0xffffff, { rz: i * 0.785 })), cyl(0.8, 0.8, 0.8, 14, YE, { rx: 1.571 }), ...[-1, 1].map((s) => box(0.5, d.y, 0.5, 0x8fb8ff, { x: s * 1.6, y: -d.y / 2, z: -0.7, rz: s * 0.25 }))],
  stozek: (d) => [cone(2.3, 3.4, 14, d.c, { y: 1.7 }), ball(0.25, YE, { y: 3.5 })],
  dach4: (d) => [box(d.k + 0.4, 0.2, d.k + 0.4, d.c, { y: 0.02 }), ring(d.k * 0.3, 0.1, YE, { y: 0.16, rx: 1.571 })],
  // skalny filar pod platformą wyprawy (r promień, h wysokość do morza) i góra w tle
  filar: (d) => { const n = Math.max(2, Math.round(d.h / 7)), a = []; for (let i = 0; i < n; i++) { const k0 = i / n, k1 = (i + 1) / n, w = (k) => d.r * (0.62 + 0.75 * k * k); a.push(cyl(w(k0), w(k1), d.h / n + 0.3, 9, d.c, { y: -d.h * (k0 + k1) / 2, ry: i * 0.5, c2: d.c2 })); if (i) a.push(cyl(w(k0) * 1.16, w(k0) * 0.95, 0.9, 9, d.top, { y: -d.h * k0, ry: i * 0.7, c2: d.c })); } return a; },
  gora: (d) => [cyl(d.r * 0.72, d.r, d.h, 12, d.c, { y: -d.h / 2, c2: d.c2 }), ball(d.r * 0.74, d.top, { y: -0.2, sy: 0.3, seg: 16 }), ...Array.from({ length: 7 }, (_, i) => cyl(d.r * 0.2, d.r * 0.34, d.h * (0.45 + (i * 3 % 4) * 0.12), 7, d.c, { x: Math.sin(i * 0.9) * d.r * 0.85, y: -d.h * 0.72, z: Math.cos(i * 0.9) * d.r * 0.85, c2: d.c2 }))],
  dym: () => [0, 1, 2].map((i) => ball(0.7 + i * 0.3, 0xf0e4ea, { x: i * 0.5, y: 0.6 + i * 1.3, z: -0.2 * i, seg: 9 })),
};
const PM = [1, -1];
export const gunGeo = () => once('armata', () => [cyl(1.0, 1.15, 2.6, 18, 0x46506e, { y: 1 }), ring(1.02, 0.16, YE, { y: 2.3, rx: 1.571 }), ring(1.1, 0.14, YE, { y: 0.6, rx: 1.571 }), cyl(0.82, 0.82, 0.05, 18, 0x1a1c2a, { y: 2.32 }), star(0.45, YE, { y: 1.4, z: 1.08, d: 0.1 })]);
const body = (c, belly, shirt) => [ball(0.4, c, { y: 0.45, sy: 1.1 }), ball(0.42, shirt, { y: 0.4, sy: 0.7 }), ball(0.42, c, { y: 1.15, sx: 1.08 }), ball(0.18, belly, { y: 1.05, z: 0.33, sy: 0.75 }), ball(0.055, 0x3a2222, { y: 1.12, z: 0.5, seg: 7 }), ...PM.flatMap((s) => [ball(0.075, 0x1b1b2b, { x: s * 0.17, y: 1.24, z: 0.37, sy: 1.4, sz: 0.5, seg: 8 }), ball(0.028, 0xffffff, { x: s * 0.17 + 0.02, y: 1.29, z: 0.405, seg: 6 }), ball(0.13, c, { x: s * 0.42, y: 0.62, sy: 1.5 }), ball(0.17, c, { x: s * 0.18, y: 0.08, z: 0.08, sy: 0.6, sz: 1.4 })])];
const NPC = {
  krolik: () => [...body(0xf4ecf5, 0xffffff, 0x5fb8ff), ...PM.flatMap((s) => [ball(0.13, 0xf4ecf5, { x: s * 0.18, y: 1.75, sy: 3 }), ball(0.08, 0xffb0c4, { x: s * 0.18, y: 1.75, z: 0.07, sy: 3 })])],
  mis: () => [...body(0xb5793f, 0xf3d6ae, 0xff8a5a), ...PM.flatMap((s) => [ball(0.16, 0xb5793f, { x: s * 0.33, y: 1.5 }), ball(0.09, 0xf3d6ae, { x: s * 0.33, y: 1.5, z: 0.1 })])],
  kotek: () => [...body(0x9aa6c4, 0xffffff, 0xffd23e), ...PM.map((s) => cone(0.16, 0.34, 6, 0x9aa6c4, { x: s * 0.26, y: 1.6, rz: -s * 0.25 })), cyl(0.06, 0.08, 0.8, 7, 0x9aa6c4, { y: 0.6, z: -0.5, rx: -0.6 })],
};
export const npcGeo = (k) => once('npc' + k, NPC[k]);
export const balloonGeo = () => once('balon', () => [box(1.7, 1, 1.7, 0xc98d55, { y: 0.5 }), box(1.9, 0.2, 1.9, WO, { y: 1 }), ...PM.flatMap((x) => PM.map((z) => cyl(0.04, 0.04, 2.6, 5, 0xffffff, { x: x * 0.85, y: 2.2, z: z * 0.85 }))), ball(3, 0xff5f6d, { y: 6, sy: 1.12, seg: 20, seg2: 14 }), ...R4.map((i) => ring(3.02, 0.22, 0xffe14d, { y: 6, sy: 1.12, ry: i * 0.785 })), cone(1.5, 1.4, 14, 0xe8413c, { y: 3.4, rx: Math.PI }), star(0.9, 0xffffff, { y: 6, z: 3.05, d: 0.1 })]);
