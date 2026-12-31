// Proceduralne bryły z kolorem w wierzchołkach, scalane w jedną siatkę.
// bake(): światło (hemisfera + słońce) wypalone w kolorach, więc statyczny świat nie liczy oświetlenia w ogóle.
import * as THREE from 'three';
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), C2 = new THREE.Color();
const SUN = new THREE.Vector3(-0.45, 0.8, 0.5).normalize();
const UV0 = 0.25; // środek białego pola tekstury: bryły bez wzoru

export function paint(g, color, t = {}) {
  const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s, c2 } = t;
  const n = g.attributes.position.count, p = g.attributes.position;
  if (!g.attributes.normal) g.computeVertexNormals();
  const c = new Float32Array(n * 3); C.set(color);
  if (c2 !== undefined) { // pionowy gradient: c2 u dołu
    C2.set(c2); let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { const v = p.getY(i); lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let i = 0; i < n; i++) { const k = (p.getY(i) - lo) / (hi - lo || 1); c[i * 3] = C2.r + (C.r - C2.r) * k; c[i * 3 + 1] = C2.g + (C.g - C2.g) * k; c[i * 3 + 2] = C2.b + (C.b - C2.b) * k; }
  } else for (let i = 0; i < n * 3; i += 3) { c[i] = C.r; c[i + 1] = C.g; c[i + 2] = C.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (!t.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(UV0), 2));
  return g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz)), S.set(sx, sy, sz)));
}
export const DETAIL = { k: 1 }; // gęstość siatki kul i stożków; wersja 2 podnosi ją dla postaci
const sg = (n) => Math.round(n * DETAIL.k);
export const box = (w, h, d, c, t) => paint(new THREE.BoxGeometry(w, h, d), c, t);
export const cyl = (a, b, h, seg, c, t) => paint(new THREE.CylinderGeometry(a, b, h, seg), c, t);
export const ball = (r, c, t = {}) => paint(new THREE.SphereGeometry(r, sg(t.seg || 12), sg(t.seg2 || 9)), c, t);
export const half = (r, c, t) => paint(new THREE.SphereGeometry(r, sg(14), sg(6), 0, 6.2832, 0, Math.PI / 2), c, t);
export const cone = (r, h, seg, c, t) => paint(new THREE.ConeGeometry(r, h, seg), c, t);
export const ring = (r, w, c, t = {}) => paint(new THREE.TorusGeometry(r, w, sg(7), sg(18), t.arc || 6.2832), c, t);
export const rock = (r, c, t) => paint(new THREE.IcosahedronGeometry(r, 0), c, t);
export const disc = (r, c, t = {}) => paint(new THREE.CircleGeometry(r, 18), c, { rx: -Math.PI / 2, ...t });
export function star(r, c, t = {}) {
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 + Math.PI / 2, q = i % 2 ? r * 0.55 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath();
  const d = t.d ?? r * 0.28, g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: r * 0.12, bevelThickness: r * 0.14, bevelSegments: 2 }); g.translate(0, 0, -d / 2);
  return paint(g, c, t);
}
// zaokrąglona płyta: góra ze wzorem (uv w metrach świata), obła krawędź, ziemia pod spodem; y=0 to wierzch
export function slab(w, h, l, top, side, { r = 0.7, b = 0.16, lip = 0.5, x = 0, y = 0, z = 0, dark, pat = true } = {}) {
  r = Math.min(r, w / 2 - 0.05, l / 2 - 0.05); lip = Math.min(lip, h * 0.6);
  const pts = []; for (let q = 0; q < 4; q++) for (let i = 0; i <= 4; i++) { const a = (q + i / 4) * Math.PI / 2, sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1; pts.push([sx * (w / 2 - r), sz * (l / 2 - r), Math.cos(a), Math.sin(a)]); }
  const n = pts.length, P = [], N = [], K = [], U = [], I = [], ct = new THREE.Color(top), cl = ct.clone().multiplyScalar(0.86), cs = new THREE.Color(side), cd = dark !== undefined ? new THREE.Color(dark) : cs.clone().multiplyScalar(0.55);
  const row = (inset, yy, ny, c, uv) => { const o = P.length / 3; for (const [px, pz, nx, nz] of pts) { const X = px + nx * (r - inset), Z = pz + nz * (r - inset), k = Math.sqrt(1 - ny * ny); P.push(X + x, yy + y, Z + z); N.push(nx * k, ny, nz * k); K.push(c.r, c.g, c.b); uv ? U.push((X + x) / 4, (Z + z) / 4) : U.push(UV0, UV0); } return o; };
  const link = (a, c) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(a + i, a + j, c + i, c + i, a + j, c + j); } };
  const t0 = row(b, 0, 1, ct, pat); P.push(x, y, z); N.push(0, 1, 0); K.push(ct.r, ct.g, ct.b); pat ? U.push(x / 4, z / 4) : U.push(UV0, UV0); const mid = t0 + n;
  for (let i = 0; i < n; i++) I.push(mid, t0 + (i + 1) % n, t0 + i);
  const t1 = row(b, 0, 1, ct), t2 = row(0.04, -b * 0.35, 0.7, ct), t3 = row(0, -b, 0.1, cl), t4 = row(0, -lip, 0, cl), t5 = row(0.14, -lip - 0.02, -0.3, cs), t6 = row(0.2 + Math.min(h * 0.12, 0.4), -h, 0, cd);
  link(t1, t2); link(t2, t3); link(t3, t4); link(t4, t5); link(t5, t6);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return g;
}
export function merge(list, baked = false) {
  let n = 0, m = 0; for (const g of list) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
  const A = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3), uv: new Float32Array(n * 2) }, I = new (n > 65535 ? Uint32Array : Uint16Array)(m); let o = 0, q = 0;
  for (const g of list) {
    const c = g.attributes.position.count; for (const k in A) A[k].set(g.attributes[k].array, o * (k === 'uv' ? 2 : 3));
    if (g.index) for (let i = 0; i < g.index.count; i++) I[q++] = g.index.array[i] + o; else for (let i = 0; i < c; i++) I[q++] = i + o;
    o += c; g.dispose();
  }
  const r = new THREE.BufferGeometry(); for (const k in A) r.setAttribute(k, new THREE.BufferAttribute(A[k], k === 'uv' ? 2 : 3)); r.setIndex(new THREE.BufferAttribute(I, 1));
  return baked ? bake(r) : r;
}
export const BAKE = { on: true }; // wersja 2 liczy światło na żywo
export function bake(g) {
  if (!BAKE.on) return g;
  const n = g.attributes.normal.array, c = g.attributes.color.array;
  for (let i = 0; i < n.length; i += 3) {
    const d = Math.max(0, n[i] * SUN.x + n[i + 1] * SUN.y + n[i + 2] * SUN.z), h = n[i + 1] * 0.5 + 0.5, k = 0.42 + h * 0.2 + d * 0.48, w = 1 - d; // cień lekko niebieski
    c[i] = Math.min(1, c[i] * (k - 0.03 * w)); c[i + 1] = Math.min(1, c[i + 1] * k); c[i + 2] = Math.min(1, c[i + 2] * (k + 0.07 * w));
  }
  g.deleteAttribute('normal'); return g;
}
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
