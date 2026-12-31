// Bryły wersji 2: obrócone prostopadłościany, walce i pochylnie. Czysty JS.
// Bryła: x,z środek; c,s obrót (cos, sin); hx,hz pół-wymiary albo r promień; y0..y1 wysokość;
//   a,b wysokość wierzchu na końcu -z i +z (pochylnia); t grubość (gdy pod spodem jest pusto).
import { clamp } from '../const.js';
export const hit = { x: 0, z: 0 }; // najbliższy punkt podstawy z ostatniego dist2()
export function dist2(s, x, z) {
  const dx = x - s.x, dz = z - s.z;
  if (s.r) {
    const d = Math.hypot(dx, dz); if (d <= s.r) { hit.x = x; hit.z = z; return 0; }
    const k = s.r / d; hit.x = s.x + dx * k; hit.z = s.z + dz * k; return (d - s.r) ** 2;
  }
  const lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c, qx = clamp(lx, -s.hx, s.hx), qz = clamp(lz, -s.hz, s.hz);
  hit.x = s.x + qx * s.c + qz * s.s; hit.z = s.z - qx * s.s + qz * s.c; return (lx - qx) ** 2 + (lz - qz) ** 2;
}
export function topAt(s, x, z) {
  if (s.a === undefined) return s.y1;
  const lz = (x - s.x) * s.s + (z - s.z) * s.c; return s.a + (s.b - s.a) * (clamp(lz / s.hz, -1, 1) * 0.5 + 0.5);
}
export const botAt = (s, x, z) => (s.a !== undefined && s.t ? topAt(s, x, z) - s.t : s.y0);
// ze środka bryły do najbliższej ściany: [normalna x, normalna z, odległość]
export function pushOut(s, x, z) {
  const dx = x - s.x, dz = z - s.z;
  if (s.r) { const d = Math.hypot(dx, dz) || 1e-6; return [dx / d, dz / d, s.r - d]; }
  const lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c, e = [s.hx + lx, s.hx - lx, s.hz + lz, s.hz - lz], i = e.indexOf(Math.min(...e));
  const nx = [-1, 1, 0, 0][i], nz = [0, 0, -1, 1][i]; return [nx * s.c + nz * s.s, -nx * s.s + nz * s.c, e[i]];
}
export function bounds(s) {
  const ex = s.r || Math.abs(s.c) * s.hx + Math.abs(s.s) * s.hz, ez = s.r || Math.abs(s.s) * s.hx + Math.abs(s.c) * s.hz;
  s.x0 = s.x - ex; s.x1 = s.x + ex; s.z0 = s.z - ez; s.z1 = s.z + ez; return s;
}
// siatka pól 8 m: pytamy tylko o bryły w pobliżu
const C = 8, key = (i, j) => i * 4096 + j;
export class Hash {
  constructor() { this.m = new Map(); this.none = []; }
  add(s, m = 1.6) { for (let i = Math.floor((s.x0 - m) / C); i <= Math.floor((s.x1 + m) / C); i++) for (let j = Math.floor((s.z0 - m) / C); j <= Math.floor((s.z1 + m) / C); j++) { const k = key(i, j); if (!this.m.has(k)) this.m.set(k, []); this.m.get(k).push(s); } }
  at(x, z) { return this.m.get(key(Math.floor(x / C), Math.floor(z / C))) || this.none; }
}
