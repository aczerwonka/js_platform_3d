// Fizyka bohatera: okrągła podstawa kontra prostopadłościany, wybaczające skoki, powrót w bańce.
import { PH, clamp } from './const.js';

export class Player {
  constructor(s) {
    Object.assign(this, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, face: Math.PI, ground: null, coy: 0, buf: 0, cut: false, inv: 0, lock: 0, size: 1, mode: 'play', mt: 0, cool: 0, pipeLock: false, gliding: false, air: 0, falls: 0, ice: false });
    this.pow = { grow: 0, fire: 0, wings: 0, star: 0, magnet: 0, boots: 0 };
    this.safe = { x: s.x, y: s.y, z: s.z };
  }
  get r() { return PH.R * (this.size > 1.05 ? 1.2 : 1); }
  get h() { return PH.H * this.size; }
}

// odległość punktu od prostokąta < r
const over = (s, x, z, r) => { const dx = x - clamp(x, s.x0, s.x1), dz = z - clamp(z, s.z0, s.z1); return dx * dx + dz * dz < r * r; };
export { over };

export function stepPlayer(g, dt, inp) {
  const p = g.p, S = g.L.solids;
  p.mt += dt; p.inv = Math.max(0, p.inv - dt); p.cool -= dt;
  const want = p.pow.grow > 0 ? PH.BIG : 1; p.size += clamp(want - p.size, -dt * 2, dt * 2);

  if (p.mode !== 'play') return special(g, p, dt);

  // platforma wiezie gracza
  const gr = p.ground;
  if (gr) { p.x += gr.dx; p.y += gr.dy; p.z += gr.dz; }

  // ruch poziomy
  let mx = inp.mx || 0, mz = inp.mz || 0; p.lock -= dt; if (p.lock > 0) mx = mz = 0;
  const top = PH.RUN * (p.pow.boots > 0 ? PH.FAST : 1) * (p.pow.star > 0 ? 1.15 : 1);
  const tx = mx * top, tz = mz * top, moving = mx * mx + mz * mz > 0.001, ice = gr && p.ice;
  const a = !gr ? (p.lock > 0 ? 4 : PH.AIR) : ice ? (moving ? PH.ICE_ACC : PH.ICE_DEC) : moving ? PH.ACC : PH.DEC;
  const ex = tx - p.vx, ez = tz - p.vz, el = Math.hypot(ex, ez), k = el > 1e-6 ? Math.min(1, a * dt / el) : 0;
  p.vx += ex * k; p.vz += ez * k;
  if (moving) p.face = Math.atan2(mx, mz);

  // skok
  p.buf = inp.jumpHit ? PH.BUFFER : p.buf - dt; p.coy = gr ? PH.COYOTE : p.coy - dt;
  if (p.buf > 0 && p.coy > 0 && p.lock <= 0) {
    p.vy = PH.JUMP * (p.size > 1.05 ? PH.BIG_JUMP : 1); p.buf = p.coy = 0; p.ground = null; p.cut = true; g.ev('jump', p.x, p.y, p.z);
  }
  if (p.cut && !inp.jump && p.vy > 0) { p.vy *= PH.CUT; p.cut = false; }
  if (p.vy <= 0) p.cut = false;
  const v0 = p.vy; p.gliding = false;
  if (!p.ground) {
    p.vy = Math.max(-PH.VMAX, p.vy - (p.vy > 0 ? PH.G_UP : PH.G_DN) * dt);
    if (p.pow.wings > 0 && inp.jump && p.vy < -PH.GLIDE) { p.vy = Math.min(-PH.GLIDE, v0 + 40 * dt); p.gliding = true; }
  } else p.vy = 0;

  // poziomo: przesuń i wypchnij ze ścian
  p.x += p.vx * dt; p.z += p.vz * dt;
  const r = p.r, lift = p.ground ? PH.STEP : p.vy <= 0 ? PH.LEDGE : 0.05;
  for (const s of S) {
    if (!s.on || s.thin || p.y + lift >= s.y1 || p.y + p.h <= s.y0 + 0.02) continue;
    const qx = clamp(p.x, s.x0, s.x1), qz = clamp(p.z, s.z0, s.z1); let dx = p.x - qx, dz = p.z - qz; const d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 > 1e-9) { const d = Math.sqrt(d2); dx /= d; dz /= d; p.x = qx + dx * r; p.z = qz + dz * r; }
    else { // środek wewnątrz: najbliższa ściana
      const e = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z], i = e.indexOf(Math.min(...e)); dx = [-1, 1, 0, 0][i]; dz = [0, 0, -1, 1][i];
      p.x += dx * (e[i] + r); p.z += dz * (e[i] + r);
    }
    const vn = p.vx * dx + p.vz * dz; if (vn < 0) { p.vx -= vn * dx; p.vz -= vn * dz; }
  }

  // pionowo
  const y0 = p.y, was = p.ground, vfall = p.vy; let ny = y0 + (v0 + p.vy) / 2 * dt; if (p.ground) ny = y0;
  if (p.vy <= 0) {
    let best = null; const tol = was ? PH.STEP : PH.LEDGE, down = was ? 0.35 : 0;
    for (const s of S) {
      if (!s.on || s.y1 > y0 + (s.thin ? 0.16 : tol) || s.y1 < ny - down || !over(s, p.x, p.z, 0.3)) continue;
      if (!best || s.y1 > best.y1) best = s;
    }
    if (best) {
      p.y = best.y1; p.ground = best; p.vy = 0; p.ice = !!(g.slip && (best.type === 'g' || best.type === 'box'));
      if (!was) land(g, p, best, -vfall, inp);
      best.touched = true;
    } else { p.y = ny; p.ground = null; }
  } else {
    p.ground = null; let hit = null, hd = 1e9; const h1 = ny + p.h;
    for (const s of S) {
      if (!s.on || s.thin || s.y0 < y0 + p.h - 0.15 || s.y0 > h1 || !over(s, p.x, p.z, r * 0.8)) continue;
      const d = Math.hypot(p.x - (s.x0 + s.x1) / 2, p.z - (s.z0 + s.z1) / 2); if (d < hd) { hd = d; hit = s; }
    }
    if (hit) { p.y = hit.y0 - p.h; p.vy = -1; g.hitBlock(hit, 'below'); } else p.y = ny;
  }
  p.air = p.ground ? 0 : p.air + dt;

  // bezpieczne miejsce: stabilna ziemia, z dala od krawędzi i lawy
  const q = p.ground;
  if (q && (q.type === 'g' || q.type === 'bridge') && !g.nearLava(p.x, p.z, p.y, 1.2)) {
    const ix = Math.min(1.2, (q.x1 - q.x0) * 0.4), iz = Math.min(1.2, (q.z1 - q.z0) * 0.4);
    const sx = clamp(p.x, q.x0 + ix, q.x1 - ix), sz = clamp(p.z, q.z0 + iz, q.z1 - iz);
    if (!S.some((s) => s !== q && s.on && s.y1 > p.y + 0.1 && s.y0 < p.y + 2 && over(s, sx, sz, 0.6))) { p.safe.x = sx; p.safe.y = p.y; p.safe.z = sz; p.safe.part = q.part; }
  }
  // rury-teleporty: wystarczy stanąć na środku
  if (q?.type === 'pipe') {
    if (!p.pipeLock && Math.hypot(p.x - (q.x0 + q.x1) / 2, p.z - (q.z0 + q.z1) / 2) < 0.8) { p.mode = 'pipe'; p.mt = 0; p.pipe = q; p.vx = p.vy = p.vz = 0; g.ev('pipe', p.x, p.y, p.z); }
  } else if (q) p.pipeLock = false;

  if (!p.ground && p.y < g.killY(p.x, p.z)) { p.mode = 'fall'; p.mt = 0; g.ev('fall', p.x, p.y, p.z); }
}

function land(g, p, s, v, inp) {
  if (s.type === 'jelly') { p.vy = PH.BOUNCE; p.ground = null; p.cut = false; s.bump = 1; g.ev('boing', p.x, p.y, p.z); return; }
  if (s.type === 'q' && v > 5) g.hitBlock(s, 'top');
  if (v > 4) g.ev('land', p.x, p.y, p.z, { v });
  void inp;
}

// upadek -> bańka -> gra; rura; taniec na mecie
export function special(g, p, dt) {
  if (p.mode === 'fall') {
    p.y -= 14 * dt;
    if (p.mt > 0.45) {
      const s = p.safe; p.falls = p.lastFall && Math.hypot(s.x - p.lastFall.x, s.z - p.lastFall.z) < 6 ? p.falls + 1 : 1; p.lastFall = { x: s.x, z: s.z };
      Object.assign(p, { x: s.x, y: s.y + 2.6, z: s.z, vx: 0, vy: 0, vz: 0, ground: null, mode: 'bubble', mt: 0 }); g.ev('bubble', p.x, p.y, p.z);
    }
  } else if (p.mode === 'bubble') {
    p.y = p.safe.y + 2.6 * Math.max(0, 1 - p.mt / 0.8) ** 1.5;
    if (p.mt > 0.8) {
      p.y = p.safe.y; p.mode = 'play'; p.inv = 1.5; g.ev('pop', p.x, p.y + 0.7, p.z);
      if (p.falls >= 3 && !(p.pow.wings > 0)) { p.falls = 0; g.gift('wings'); } // trudne miejsce? dostaje czapkę-śmigło
    }
  } else if (p.mode === 'pipe') {
    const a = p.pipe, b = a.to, c = p.mt < 0.6 ? a : b, k = p.mt < 0.6 ? p.mt / 0.6 : 1 - (p.mt - 0.6) / 0.5;
    p.x = (c.x0 + c.x1) / 2; p.z = (c.z0 + c.z1) / 2; p.y = c.y1 - 1.5 * clamp(k, 0, 1);
    if (p.mt > 0.6 && !p.tele) { p.tele = true; p.safe = { x: p.x + b.fx * 2.2, y: b.y1 - 1.3, z: p.z + b.fz * 2.2, part: b.part }; g.ev('pipeout', p.x, p.y, p.z); }
    if (p.mt > 1.1) { p.tele = false; p.mode = 'play'; p.pipeLock = true; p.y = b.y1 + 0.05; p.vy = 8; p.vx = b.fx * 4.5; p.vz = b.fz * 4.5; p.lock = 0.5; p.ground = null; p.face = Math.atan2(b.fx, b.fz); }
  } else if (p.mode === 'win') {
    if (p.mt < dt * 1.5) { p.wy = p.y; p.wx = p.x; p.wz = p.z; }
    const G = g.L.goal, k = clamp(p.mt / 0.7, 0, 1), e = k * k * (3 - 2 * k);
    p.x = p.wx + (G.x + 0.2 - p.wx) * e; p.z = p.wz + (G.z + 1.5 - p.wz) * e; p.y = p.wy + (G.y - p.wy) * e + Math.sin(k * Math.PI) * 1.8;
    p.vx = p.vz = 0; p.ground = k >= 1 ? g.L.solids[0] : null; p.vy = 0;
  }
}
