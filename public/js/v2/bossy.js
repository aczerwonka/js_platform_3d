// Szefowie krain. Każdy ma własną arenę i kolejność ataków; po serii ataków jest zmęczony i wtedy można skoczyć mu na głowę albo trafić go czapką.
// Ataki zawsze mają zapowiedź. Gracz nigdy nie ginie: trafiony odskakuje.
export const BOSSES = {
  laka: { kind: 'rycerz', name: 'Rycerz Zakuta Pała', star: 'Pokonany rycerz', seq: ['szarza', 'szarza', 'fala'], hint: 'Uciekaj przed szarżą, a gdy się zmęczy: hop na głowę!' },
  plaza: { kind: 'krab', name: 'Kapitan Krab', star: 'Skarb kapitana Kraba', seq: ['kule', 'szarza', 'fala'], hint: 'Uważaj na czerwone kółka, tam spadną kule!' },
  lod: { kind: 'yeti', name: 'Yeti Mrozek', star: 'Przyjaciel yeti', seq: ['sniezki', 'skok', 'sniezki'], hint: 'Przeskakuj śnieżki!' },
  cukier: { kind: 'galareta', name: 'Król Galaret', star: 'Galaretkowa korona', seq: ['skok', 'skok', 'skok', 'kule'], hint: 'Kiedy tupnie, przeskocz falę!' },
  chmury: { kind: 'smok', name: 'Smok Gromek', star: 'Smocza gwiazda', seq: ['blyskawice', 'lot', 'blyskawice', 'lot'], hint: 'Uciekaj z kółek przed piorunem!' },
  wulkan: { kind: 'golem', name: 'Golem Żarek', star: 'Serce golema', seq: ['fala2', 'kule', 'skok', 'fala2'], hint: 'Dwie fale: skacz raz i drugi raz!' },
};
export const BX = 1400, BR = 15, HP = 4;
export function arena(b) { // okrągła arena wysoko nad morzem; wejście rurą z koroną na znaku
  const D = BOSSES[b.def.id], y = 40, th = { lod: { style: 'gladka', c: [0xbfeaff, 0x6fb0e0], ice: true }, chmury: { style: 'chmura' }, wulkan: { style: 'klif' }, cukier: { style: 'tort', c: [0xffb4d8, 0x8a5134] }, plaza: { style: 'deska' }, laka: { style: 'mur', c: [0xd8d0c0, 0xa89c8c] } }[b.def.id];
  b.disc(BX, 0, BR, y, { ...th, th: 4 }); for (let i = 0; i < 10; i++) { const a = (i + 0.5) * 0.6283; b.cyl(BX + Math.sin(a) * (BR + 1.6), Math.cos(a) * (BR + 1.6), 1.3, 3 + (i % 3) * 1.4, { y: y - 1, style: b.def.id === 'cukier' ? 'laska' : 'mur', c: b.def.id === 'cukier' ? undefined : [th.c?.[0] || 0x9a8f86, th.c?.[1] || 0x6d625c] }); }
  for (const k of [-1, 1]) if (b.def.id === 'laka') b.wind(BX + k * 9, -8, 1.8, y, y + 6); else if (b.def.id === 'cukier') b.tramp(BX + k * 9.5, -7, { y: y + 0.05, r: 1.2 });
  const s = b.star(D.star, BX, 0, y + 1.5, { hid: true, szef: true }); b.L.szef = { ...D, x: BX, y, z: -5, cx: BX, cz: 0, s };
}
const lerp = (a, b, k) => a + (b - a) * k;
export class Boss {
  constructor(L) { Object.assign(this, L.szef); this.y0 = this.y; this.x0 = this.x; this.z0 = this.z; this.r = 2; this.h = 2.9; this.reset(); }
  reset() { Object.assign(this, { x: this.x0, z: this.z0, y: this.y0, hp: HP, st: 'czeka', t: 0, i: 0, face: 0, done: false, on: true, vulnerable: false, seen: false }); }
  go(st) { this.st = st; this.t = 0; this.n = 0; }
}
export function stepBoss(g, dt) {
  const b = g.boss2, p = g.p, H = g.haz; if (!b) return; const near = Math.hypot(p.x - b.cx, p.z - b.cz) < BR + 12 && p.y > b.y0 - 25;
  if (!near) { if (b.seen && !b.done) { b.reset(); H.length = 0; } return; }
  hazards(g, dt); if (b.done) return; const s = 1 + (HP - b.hp) * 0.14; b.t += dt * s; const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 1, look = () => { b.face = Math.atan2(dx, dz); }, fly = b.kind === 'smok', rest = b.y0 + (fly ? 5 : 0), clampIn = () => { const q = Math.hypot(b.x - b.cx, b.z - b.cz), m = BR - 2.6; if (q > m) { b.x = b.cx + (b.x - b.cx) * m / q; b.z = b.cz + (b.z - b.cz) * m / q; return true; } return false; };
  b.vulnerable = b.st === 'zmeczony';
  const next = () => { b.i++; if (b.i >= b.seq.length) { b.i = 0; b.go('zmeczony'); g.ev('zmeczony', b.x, b.y + b.h, b.z); } else b.go('zapowiedz'); };
  switch (b.st) {
    case 'czeka': look(); if (!b.seen) { b.seen = true; g.ev('szefstart', b.x, b.y, b.z); } b.y = lerp(b.y, rest, Math.min(1, dt * 3)); if (b.t > 2.2) b.go('zapowiedz'); break;
    case 'zapowiedz': look(); b.y = lerp(b.y, rest, Math.min(1, dt * 4)); if (b.t > 0.95) { b.go(b.seq[b.i]); b.dx = Math.sin(b.face); b.dz = Math.cos(b.face); b.fx = b.x; b.fz = b.z; b.fy = b.y; const m = Math.min(1, (BR - 3) / Math.max(1, Math.hypot(p.x - b.cx, p.z - b.cz))); b.tx = b.cx + (p.x - b.cx) * m; b.tz = b.cz + (p.z - b.cz) * m; } break;
    case 'szarza': b.x += b.dx * 11.5 * s * dt; b.z += b.dz * 11.5 * s * dt; if (clampIn() || b.t > 2.4) { g.ev('lup', b.x, b.y, b.z); next(); } break;
    case 'lot': { const k = Math.min(1, b.t / 1.7), e = (BR - 4); if (!b.n) { b.n = 1; b.ex = b.cx + b.dx * e; b.ez = b.cz + b.dz * e; } b.x = lerp(b.fx, b.ex, k); b.z = lerp(b.fz, b.ez, k); b.y = b.y0 + 0.3 + Math.abs(k * 2 - 1) ** 2 * 5; if (k >= 1) next(); break; }
    case 'skok': { const k = Math.min(1, b.t / 1.15); b.x = lerp(b.fx, b.tx, k); b.z = lerp(b.fz, b.tz, k); b.y = b.y0 + Math.sin(k * Math.PI) * 6; if (k >= 1) { b.y = b.y0; ring(g, b); next(); } break; }
    case 'fala': case 'fala2': if (b.t > 0.35 && b.n < 1) { b.n = 1; ring(g, b); } if (b.st === 'fala2' && b.t > 1.5 && b.n < 2) { b.n = 2; ring(g, b); } if (b.t > (b.st === 'fala2' ? 2.6 : 1.4)) next(); break;
    case 'kule': look(); if (b.n < 5 && b.t > b.n * 0.55) { const q = b.n++, a = q * 2.4, w = q % 2 ? 0 : 2.6; H.push({ k: 'kula', x: b.x, y: b.y + b.h, z: b.z, fx: b.x, fy: b.y + b.h, fz: b.z, tx: p.x + Math.cos(a) * w, tz: p.z + Math.sin(a) * w, ty: b.y0, t: 0, T: 1.35, r: 1.5 }); g.ev('rzut', b.x, b.y + b.h, b.z); } if (b.t > 3.6) next(); break;
    case 'sniezki': look(); if (b.n < 4 && b.t > 0.2 + b.n * 0.75) { b.n++; H.push({ k: 'sniezka', x: b.x + dx / d * 2.4, y: b.y0, z: b.z + dz / d * 2.4, vx: dx / d * 9.5, vz: dz / d * 9.5, t: 0, r: 0.75 }); g.ev('rzut', b.x, b.y + 1.5, b.z); } if (b.t > 3.8) next(); break;
    case 'blyskawice': look(); if (b.n < 5 && b.t > b.n * 0.6) { b.n++; H.push({ k: 'piorun', x: p.x + p.vx * 0.25, y: b.y0, z: p.z + p.vz * 0.25, t: 0, T: 1.05, r: 1.7 }); } if (b.t > 4) next(); break;
    case 'zmeczony': b.y = lerp(b.y, b.y0, Math.min(1, dt * 6)); if (b.t > 4.2 * s) b.go('zapowiedz'); break;
    case 'bolesc': b.y = lerp(b.y, rest, Math.min(1, dt * 2)); if (b.t > 1.5) b.go('zapowiedz'); break;
  }
  clampIn(); if (p.mode !== 'play' || p.form) return; const hh = b.vulnerable ? b.h * 0.72 : b.h, D = Math.hypot(p.x - b.x, p.z - b.z) || 1; // zderzenie z graczem
  if (D > b.r + p.r || p.y > b.y + hh || p.y + p.h < b.y) return;
  if (p.vy < 0.5 && !p.ground && p.y > b.y + hh * 0.45) { p.vy = 12.5; p.ground = null; p.cut = false; if (b.vulnerable) hurt(g); else g.ev('bonk', p.x, p.y, p.z); const q = b.vulnerable ? 6.5 : 4; p.vx = (p.x - b.x) / D * q; p.vz = (p.z - b.z) / D * q; p.lock = 0.3; p.inv = Math.max(p.inv, 0.6); }
  else if (b.vulnerable || b.st === 'bolesc') { p.x = b.x + (p.x - b.x) / D * (b.r + p.r); p.z = b.z + (p.z - b.z) / D * (b.r + p.r); }
  else g.knock(p.x - b.x, p.z - b.z);
}
export function hurt(g) {
  const b = g.boss2; if (!b.vulnerable) return false; b.hp--; b.vulnerable = false; b.i = 0; g.ev('szefhit', b.x, b.y + b.h, b.z, { hp: b.hp }); g.haz.length = 0;
  if (b.hp <= 0) { b.done = true; b.on = false; b.go('koniec'); g.addCoin(30); g.ev('szefkoniec', b.x, b.y + 1, b.z); g.reveal(b.s); } else b.go('bolesc'); return true;
}
const ring = (g, b) => { g.haz.push({ k: 'fala', x: b.x, y: b.y0, z: b.z, r: 2, t: 0 }); g.ev('lup', b.x, b.y0, b.z); };
function hazards(g, dt) {
  const p = g.p, H = g.haz, hit = (h) => { if (p.mode === 'play') g.knock(p.x - h.x || 0.1, p.z - h.z); };
  for (let i = H.length - 1; i >= 0; i--) {
    const h = H[i]; h.t += dt; const d = Math.hypot(p.x - h.x, p.z - h.z); let dead = false;
    if (h.k === 'fala') { h.r += 8.5 * dt; if (Math.abs(d - h.r) < 0.5 && p.y < h.y + 0.6 && p.y > h.y - 1) hit(h); dead = h.r > BR * 2; }
    else if (h.k === 'kula') { const k = Math.min(1, h.t / h.T); h.x = lerp(h.fx, h.tx, k); h.z = lerp(h.fz, h.tz, k); h.y = lerp(h.fy, h.ty, k) + Math.sin(k * Math.PI) * 6; if (k >= 1) { dead = true; g.ev('plask', h.x, h.y, h.z); if (Math.hypot(p.x - h.x, p.z - h.z) < h.r + 0.2 && p.y < h.y + 1.6) hit(h); } }
    else if (h.k === 'sniezka') { h.x += h.vx * dt; h.z += h.vz * dt; if (d < h.r + p.r && p.y < h.y + 1.3) { hit(h); dead = true; g.ev('plask', h.x, h.y, h.z); } dead ||= h.t > 3.4; }
    else if (h.k === 'piorun') { if (h.t >= h.T && !h.bum) { h.bum = true; g.ev('piorun', h.x, h.y, h.z); if (d < h.r + 0.2 && p.y < h.y + 4) hit(h); } dead = h.t > h.T + 0.25; }
    if (dead) H.splice(i, 1);
  }
}
