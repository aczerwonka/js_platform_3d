// Stałe fizyki. Z nich korzysta gracz ORAZ test przechodzalności poziomów (test/sim.js).
export const PH = {
  R: 0.42, H: 1.3,                       // promień i wysokość bohatera
  RUN: 7, ACC: 46, DEC: 42, AIR: 30,     // bieg, przyspieszenie i hamowanie, sterowność w locie
  ICE_ACC: 17, ICE_DEC: 9,               // lód: lekki, łagodny poślizg
  JUMP: 13.2, G_UP: 28, G_DN: 34, VMAX: 18, CUT: 0.5,
  COYOTE: 0.14, BUFFER: 0.16,            // wybaczające skoki
  STEP: 0.45, LEDGE: 0.6,                // wejście na schodek, podciągnięcie na krawędź
  GLIDE: 1.7, BOUNCE: 19,                // szybowanie, trampolina
  BIG: 1.4, BIG_JUMP: 1.12, FAST: 1.35,
};
export const JUMP_H = PH.JUMP ** 2 / (2 * PH.G_UP);      // ok. 3.1
export const BOUNCE_H = PH.BOUNCE ** 2 / (2 * PH.G_UP);  // ok. 6.4
// zasięg skoku w poziomie na platformę wyższą o dy (pełny bieg, przytrzymane A)
export function reach(dy, v = PH.JUMP) {
  const h = v * v / (2 * PH.G_UP); if (dy > h) return -1;
  return PH.RUN * (v / PH.G_UP + Math.sqrt(2 * (h - dy) / PH.G_DN));
}
export const SAFE = 0.72; // poziomy projektujemy na 72% możliwości skoku
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const BLOCK_SIZE = 1.2;
