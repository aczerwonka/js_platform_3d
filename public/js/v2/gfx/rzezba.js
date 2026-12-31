// Rzeźbienie: kształty opisane odległością (SDF), łączone na miękko jak glina i zamieniane na gładką siatkę (surface nets).
import * as THREE from 'three';
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }, smax = (a, b, k) => -smin(-a, -b, k);
export const step = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const ell = (x, y, z, a, b, c) => { const k = Math.hypot(x / a, y / b, z / c), q = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return q < 1e-6 ? -Math.min(a, b, c) : k * (k - 1) / q; };
export const caps = (x, y, z, p, q, r0, r1) => { const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], X = x - p[0], Y = y - p[1], Z = z - p[2], h = Math.max(0, Math.min(1, (X * dx + Y * dy + Z * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(X - dx * h, Y - dy * h, Z - dz * h) - (r0 + (r1 - r0) * h); };
export const rbox = (x, y, z, a, b, c, r) => { const X = Math.abs(x) - a + r, Y = Math.abs(y) - b + r, Z = Math.abs(z) - c + r; return Math.hypot(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r; };
// lo, hi: ramka; s: oczko siatki [m]; f(x,y,z): odległość; tint(x,y,z,c): ustawia barwę c
export function sculpt(lo, hi, s, f, tint) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / s) + 1), [X, Y, Z] = n, D = new Float32Array(X * Y * Z), id = new Int32Array(X * Y * Z).fill(-1), at = (i, j, k) => (k * Y + j) * X + i, P = [], N = [], C = [], I = [], c = new THREE.Color();
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) D[at(i, j, k)] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  const E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
  const e = s * 0.5, grad = (x, y, z) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), d = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, d) || 1; return [a / l, b / l, d / l]; };
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let m = 0; const d = []; for (let a = 0; a < 8; a++) { d[a] = D[at(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))]; if (d[a] < 0) m |= 1 << a; } if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, q = 0; for (const [a, b] of E) if ((d[a] < 0) !== (d[b] < 0)) { const t = d[a] / (d[a] - d[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; q++; }
    x = lo[0] + (i + x / q) * s; y = lo[1] + (j + y / q) * s; z = lo[2] + (k + z / q) * s; let g = grad(x, y, z); const h = Math.max(-s, Math.min(s, f(x, y, z))) * 0.8; x -= g[0] * h; y -= g[1] * h; z -= g[2] * h; g = grad(x, y, z); id[at(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(...g); tint(x, y, z, c, g); C.push(c.r, c.g, c.b);
  }
  const face = (a, b, d, g, flip) => { if (a < 0 || b < 0 || d < 0 || g < 0) return; flip ? I.push(a, d, b, a, g, d) : I.push(a, b, d, a, d, g); };
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) {
    const a = D[at(i, j, k)] < 0; if (a !== D[at(i + 1, j, k)] < 0) face(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !a);
    if (a !== D[at(i, j + 1, k)] < 0) face(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !a); if (a !== D[at(i, j, k + 1)] < 0) face(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !a);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); return g;
}
