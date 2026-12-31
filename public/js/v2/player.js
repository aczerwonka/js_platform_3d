// Fizyka bohatera w wersji 2: teren, bryły, wspinanie, słupy, krawędzie, odbicia od ścian, pływanie, zjeżdżalnie, przejęcia.
import { PH, clamp } from '../const.js';
import { special } from '../player.js';
import { dist2, hit, topAt, botAt, pushOut } from './solids.js';
export const P2 = {
  RUN: 7.8, JUMPS: [13.2, 14.4, 17], CHAIN: 0.22,       // bieg, trzy skoki w serii i czas na kolejny
  CLIMB: 4.6, SIDE: 3.4, MANTLE: 1.6,                   // wspinanie; jak wysoką krawędź chwyta w locie
  SLIDE: 3, WALL: 13, WALLV: 6.8, SWIM: 5, STEEP: 1.25, // ześlizg, odbicie od ściany, pływanie, najbardziej stromy teren do chodzenia
  FROG: 20, BEE: 5.5, BEE_UP: 9, BOUNCE: 20,
};
const TERR = { type: 'g', dx: 0, dy: 0, dz: 0, da: 0, terrain: true }, contact = { on: false, nx: 0, nz: 0, s: null };

export function stepHero(g, dt, inp) {
  const p = g.p;
  p.mt += dt; p.inv = Math.max(0, p.inv - dt); p.cool -= dt; p.regrab = Math.max(0, (p.regrab || 0) - dt); p.flip = Math.max(0, (p.flip || 0) - dt);
  const want = p.pow.grow > 0 ? PH.BIG : 1; p.size += clamp(want - p.size, -dt * 2, dt * 2);
  if (p.mode === 'mantle') return mantle(g, p);
  if (p.mode === 'armata') return flying(g, p);
  if (p.mode === 'star') { p.vx = p.vy = p.vz = 0; if (p.mt > 1.5) p.mode = 'play'; return; }
  if (p.mode !== 'play') { p.climb = p.pole = null; p.swim = false; return special(g, p, dt); }

  let mx = inp.mx || 0, mz = inp.mz || 0; p.lock -= dt; if (p.lock > 0) mx = mz = 0;
  p.buf = inp.jumpHit ? PH.BUFFER : p.buf - dt;
  if (p.climb) return climbing(g, p, dt, inp, mx, mz);
  if (p.pole) return onPole(g, p, dt, inp, mx, mz);

  for (const c of g.L.guns) if (p.ground && !p.form && Math.abs(p.y - c.y) < 0.6 && Math.hypot(p.x - c.x, p.z - c.z) < 1) { p.mode = 'armata'; p.mt = 0; p.gun = c; p.vx = p.vy = p.vz = 0; p.ground = null; p.face = Math.atan2(c.to[0] - c.x, c.to[2] - c.z); g.ev('chwyt', p.x, p.y, p.z); return; }
  const wind = p.form ? null : windAt(g, p); if (wind) { p.ground = null; p.chain = -1; p.wall = 0; }
  const low = g.L.moons.some((m) => p.x > m.x0 && p.x < m.x1) ? 0.42 : 1; // na księżycu wszystko waży mniej
  // platforma wiezie i obraca gracza
  const gr = p.ground;
  if (gr) { p.x += gr.dx; p.y += gr.dy; p.z += gr.dz; if (gr.da) { const c = Math.cos(gr.da), s = Math.sin(gr.da), dx = p.x - gr.x, dz = p.z - gr.z; p.x = gr.x + dx * c + dz * s; p.z = gr.z - dx * s + dz * c; p.face += gr.da; } }

  const L = g.L, wet = L.waterY !== null && L.liquid !== 'lawa' && Math.abs(p.x) < L.S && Math.abs(p.z) < L.S, W = L.waterY;
  p.swim = wet && p.y < W - 0.45 && !gr;
  const top = p.swim ? P2.SWIM : P2.RUN * (p.pow.boots > 0 ? PH.FAST : 1) * (p.pow.star > 0 ? 1.15 : 1);
  let tx = mx * top, tz = mz * top; const moving = mx * mx + mz * mz > 0.001, slide = gr?.type === 'slide'; p.sliding = slide;
  let a = !gr ? (p.lock > 0 ? 4 : p.swim ? 18 : PH.AIR) : p.ice ? (moving ? PH.ICE_ACC : PH.ICE_DEC) : moving ? PH.ACC : PH.DEC;
  if (slide) { const k = gr.b < gr.a ? 1 : -1, fx = gr.s * k, fz = gr.c * k, side = tx * fz - tz * fx; tx = fx * 13 + fz * side * 0.7; tz = fz * 13 - fx * side * 0.7; a = 22; p.face = Math.atan2(fx, fz); }
  else if (moving) p.face = Math.atan2(mx, mz);
  const ex = tx - p.vx, ez = tz - p.vz, el = Math.hypot(ex, ez), k = el > 1e-6 ? Math.min(1, a * dt / el) : 0; p.vx += ex * k; p.vz += ez * k;

  // skoki
  p.coy = gr ? PH.COYOTE : p.coy - dt; p.gt = gr ? (p.gt || 0) + dt : 0; p.wall = Math.max(0, (p.wall || 0) - dt);
  const big = p.size > 1.05 ? PH.BIG_JUMP : 1;
  if (p.buf > 0 && p.lock <= 0) {
    if (p.coy > 0) {
      p.chain = p.gt < P2.CHAIN && Math.hypot(p.vx, p.vz) > 3 ? ((p.chain ?? -1) + 1) % 3 : 0;
      jump(g, p, (p.form === 'zaba' ? P2.FROG : P2.JUMPS[p.chain]) * big); if (p.chain === 2) { p.flip = 0.6; g.ev('salto', p.x, p.y, p.z); }
    } else if (p.swim && p.y > W - 1.5) { jump(g, p, 12.5); g.ev('plusk', p.x, W, p.z); p.swim = false; }
    else if (p.wall > 0 && !p.form) { // odbicie od ściany; drugi raz od tej samej ściany słabsze
      const same = p.lwx * p.wnx + p.lwz * p.wnz > 0.7; jump(g, p, same ? 7 : P2.WALL); p.vx = p.wnx * P2.WALLV; p.vz = p.wnz * P2.WALLV; p.lock = 0.2; p.face = Math.atan2(p.wnx, p.wnz); p.lwx = p.wnx; p.lwz = p.wnz; p.wall = 0; p.chain = 0;
    }
  }
  if (p.cut && !inp.jump && p.vy > 0) { p.vy *= PH.CUT; p.cut = false; } if (p.vy <= 0) p.cut = false;
  const v0 = p.vy; p.gliding = false;
  if (p.swim) { p.vy += ((W - 0.7 - p.y) * 34 - p.vy * 7) * dt; p.capB = p.capHover = false; p.lwx = p.lwz = 0; }
  else if (!p.ground) {
    if (wind) { p.vy = v0 + (clamp((wind.y1 - p.y) * 1.8, -5, wind.v) - v0) * Math.min(1, 7 * dt); p.cut = false; p.gliding = true; p.coy = 0; }
    else p.vy = Math.max(-PH.VMAX * (low < 1 ? 0.55 : 1), p.vy - (p.vy > 0 ? PH.G_UP : PH.G_DN) * low * dt);
    if (p.form === 'pszczola') { // pszczółka: trzymaj A, żeby lecieć w górę
      const floor = Math.max(g.floorY(p.x, p.z, p.y), wet ? W : VOIDY, p.beeY ?? VOIDY); if (inp.jump && p.y < floor + P2.BEE_UP) p.vy = Math.min(P2.BEE, Math.max(v0, -2) + 26 * dt); else p.vy = Math.max(p.vy, -2.2); p.gliding = true;
    } else if (p.pow.wings > 0 && inp.jump && p.vy < -PH.GLIDE) { p.vy = Math.min(-PH.GLIDE, v0 + 40 * dt); p.gliding = true; }
    if (p.wall > 0 && p.vy < -P2.SLIDE) p.vy = -P2.SLIDE;
  } else p.vy = 0;

  // poziomo
  const ox = p.x, oz = p.z; p.x += p.vx * dt; p.z += p.vz * dt; collide(g, p, dt);
  const lim = L.limit, far = Math.hypot(p.x, p.z); if (far > lim && far < L.S + 6 && Math.hypot(ox, oz) < L.S + 6) { p.x *= lim / far; p.z *= lim / far; }
  if (contact.on && p.lock <= 0 && !p.form) {
    const { nx, nz, s } = contact, push = -(mx * nx + mz * nz);
    if (s.type === 'pole') { if (p.regrab <= 0 && push > (gr ? 0.75 : 0.1) && s.y1 - p.y > 0.6) { grabPole(g, p, s); return; } }
    else if (!gr && push > 0.25) {
      const T = topAt(s, hit.x, hit.z), up = T - p.y;
      if (up > 0.2 && up < P2.MANTLE && p.vy < 4 && startMantle(g, p, nx, nz, p.y + P2.MANTLE)) return;
      if (up > 1.2 && p.vy < 1 && push > 0.45 && !p.swim) { p.wall = 0.16; p.wnx = nx; p.wnz = nz; }
    }
  }
  if (!p.form && p.lock <= 0 && p.regrab <= 0 && moving) for (const c of L.climbs) {
    if (Math.abs(c.x - p.x) > 8 || Math.abs(c.z - p.z) > 8 || p.y > c.y1 - 0.5 || p.y < c.y0 - 0.6) continue;
    const dx = p.x - c.x, dz = p.z - c.z, n = dx * c.nx + dz * c.nz, t = dx * c.nz - dz * c.nx;
    if (n < -0.1 || n > p.r + 0.3 || Math.abs(t) > c.w / 2 + 0.1 || -(mx * c.nx + mz * c.nz) < 0.35) continue;
    p.climb = c; p.ground = null; p.vx = p.vy = p.vz = 0; p.wall = 0; p.chain = -1; p.lwx = p.lwz = 0; p.capB = p.capHover = false; g.ev('chwyt', p.x, p.y + 1, p.z); return;
  }
  vertical(g, p, dt, v0);
  p.air = p.ground ? 0 : p.air + dt;
  if (p.ground) { p.capB = p.capHover = false; p.lwx = p.lwz = 0; p.beeY = p.y; }

  // bezpieczne miejsce
  p.sc = (p.sc || 0) + 1; const q = p.ground;
  if (q && p.sc % 6 === 0 && !q.go && !q.hid && !['fall', 'jelly', 'pole', 'leaf', 'slide', 'pipe', 'q', 'brick1'].includes(q.type) && [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].every(([x, z]) => Math.abs(g.floorY(p.x + x, p.z + z, p.y + 1) - p.y) < 0.75)) p.safe = { x: p.x, y: p.y, z: p.z };

  if (q?.type === 'pipe') { if (!p.pipeLock && Math.hypot(p.x - q.x, p.z - q.z) < 0.8) { p.form && g.release(true); p.mode = 'pipe'; p.mt = 0; p.pipe = q; p.vx = p.vy = p.vz = 0; g.ev('pipe', p.x, p.y, p.z); } } else if (q) p.pipeLock = false;
  if (L.liquid === 'lawa' && W !== null && p.y < W + 0.1 && Math.abs(p.x) < L.S && Math.abs(p.z) < L.S) { // lawa parzy w pupę: wysoki podskok w stronę bezpiecznego miejsca
    if (p.form) g.release(true);
    if (p.hot > g.t - 2.5) { p.mode = 'fall'; p.mt = 0; g.ev('fall', p.x, p.y, p.z); return; }
    p.hot = g.t; p.y = W + 0.15; const dx = p.safe.x - p.x, dz = p.safe.z - p.z, d = Math.hypot(dx, dz) || 1, v = Math.min(d / 1.05, 9); p.vx = dx / d * v; p.vz = dz / d * v; p.vy = 16; p.ground = null; p.cut = false; p.lock = 0.6; p.inv = 1.5; g.ev('hot', p.x, p.y, p.z);
  }
  if (!p.ground && p.y < p.safe.y - 14 && g.floorY(p.x, p.z, p.y) < -100) { if (p.form) g.release(true); p.mode = 'fall'; p.mt = 0; g.ev('fall', p.x, p.y, p.z); }
}
const VOIDY = -400;
export const windOn = (w, t) => !w.per || ((t / w.per + (w.ph || 0)) % 1 + 1) % 1 < 0.6;
export function windAt(g, p) { for (const w of g.L.winds) if (p.y > w.y0 && p.y < w.y1 + 1.5 && (p.x - w.x) ** 2 + (p.z - w.z) ** 2 < w.r * w.r && windOn(w, g.t)) return w; return null; }
function flying(g, p) { // lot z armaty po łuku
  const c = p.gun, d = Math.hypot(c.to[0] - c.x, c.to[2] - c.z), T = 0.7 + d / 26, k = clamp((p.mt - 0.7) / T, 0, 1); p.inv = Math.max(p.inv, 0.3);
  if (k > 0 && !p.shot) { p.shot = true; g.ev('armata', c.x, c.y + 1, c.z); }
  p.x = c.x + (c.to[0] - c.x) * k; p.z = c.z + (c.to[2] - c.z) * k; p.y = c.y + 0.5 + (c.to[1] + 0.1 - c.y - 0.5) * k + 4 * c.arc * k * (1 - k);
  if (k >= 1) { p.shot = false; p.mode = 'play'; p.inv = 1.5; p.gun = p.ground = null; p.vy = -3; p.chain = -1; }
}
function jump(g, p, v) { if (g.L.flips.length) { p.fl = p.fl ? 0 : 1; g.flips(); g.ev('zamiana', p.x, p.y, p.z); } p.vy = v; p.buf = p.coy = 0; p.ground = null; p.cut = true; g.ev('jump', p.x, p.y, p.z); }

function collide(g, p, dt) {
  contact.on = false; const r = p.r, lift = p.ground ? PH.STEP : p.vy <= 0 ? PH.LEDGE : 0.05; let hx = 0, hz = 0;
  for (let pass = 0; pass < 2; pass++) g.each(p.x, p.z, (s) => {
    if (!s.on || s.thin) return; const d2 = dist2(s, p.x, p.z); if (d2 >= r * r) return;
    const qx = hit.x, qz = hit.z; if (p.y + lift >= topAt(s, qx, qz) || p.y + p.h <= botAt(s, qx, qz) + 0.02) return;
    let nx, nz;
    if (d2 > 1e-9) { const d = Math.sqrt(d2); nx = (p.x - qx) / d; nz = (p.z - qz) / d; p.x = qx + nx * r; p.z = qz + nz * r; }
    else { const [ax, az, e] = pushOut(s, p.x, p.z); if (e > 1.2 && s.a !== undefined) return; nx = ax; nz = az; p.x += nx * (e + r); p.z += nz * (e + r); }
    const vn = p.vx * nx + p.vz * nz; if (vn < 0) { p.vx -= vn * nx; p.vz -= vn * nz; }
    if (!contact.on || s.type === 'pole') { contact.on = true; contact.nx = nx; contact.nz = nz; contact.s = s; hx = qx; hz = qz; }
  });
  // zbyt stromy teren działa jak ściana
  const G = g.L.ground, y = G(p.x, p.z);
  if (y > p.y + 0.02 && y > -100) {
    const sx = (G(p.x + 0.4, p.z) - G(p.x - 0.4, p.z)) / 0.8, sz = (G(p.x, p.z + 0.4) - G(p.x, p.z - 0.4)) / 0.8, m = Math.hypot(sx, sz);
    if (m > P2.STEEP && m < 80) { const nx = -sx / m, nz = -sz / m, d = Math.min((y - p.y) / m, 0.3); p.x += nx * d; p.z += nz * d; const vn = p.vx * nx + p.vz * nz; if (vn < 0) { p.vx -= vn * nx; p.vz -= vn * nz; } }
  }
  hit.x = hx; hit.z = hz; void dt;
}

function vertical(g, p, dt, v0) {
  const y0 = p.y, was = p.ground, vfall = p.vy, G = g.L.ground; let ny = was ? y0 : y0 + (v0 + p.vy) / 2 * dt;
  if (p.vy <= 0) {
    let best = null, by = -1e9; const tol = was ? PH.STEP : PH.LEDGE, down = was ? 0.4 : 0;
    const t = G(p.x, p.z); if (t > -100 && t >= ny - down) { best = TERR; by = t; }
    g.each(p.x, p.z, (s) => { if (!s.on || dist2(s, p.x, p.z) >= 0.09) return; const T = topAt(s, hit.x, hit.z); if (T > y0 + (s.thin ? 0.2 : tol) || T < ny - down || T <= by) return; best = s; by = T; });
    if (best) {
      p.y = by; p.ground = best; p.vy = 0; p.ice = best.ice || (best === TERR && g.L.slips.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < q.r));
      if (!was) { land(g, p, best, -vfall); if (!p.ground) return; }
      best.touched = true;
      if (best === TERR) { // ze stromizny się zjeżdża
        const sx = (G(p.x + 0.4, p.z) - G(p.x - 0.4, p.z)) / 0.8, sz = (G(p.x, p.z + 0.4) - G(p.x, p.z - 0.4)) / 0.8, m = Math.hypot(sx, sz); if (m > P2.STEEP && m < 80) { p.vx -= sx / m * 60 * dt; p.vz -= sz / m * 60 * dt; p.coy = 0; }
      }
    } else { p.y = ny; p.ground = null; }
  } else {
    p.ground = null; let h = null, hd = 1e9;
    g.each(p.x, p.z, (s) => { if (!s.on || s.thin || s.type === 'pole' || dist2(s, p.x, p.z) >= (p.r * 0.8) ** 2) return; const b = botAt(s, hit.x, hit.z); if (b < y0 + p.h - 0.2 || b > ny + p.h) return; const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < hd) { hd = d; h = s; p.hb = b; } });
    if (h) { p.y = p.hb - p.h; p.vy = -1; g.hitBlock(h, 'below'); } else p.y = ny;
    const t = G(p.x, p.z); if (t > p.y && t > -100) { p.y = t; if (p.swim) return; p.vy = 0; p.ground = TERR; }
  }
}
function land(g, p, s, v) {
  if (s.type === 'jelly') { p.vy = s.boost || P2.BOUNCE; p.ground = null; p.cut = false; p.chain = -1; s.bump = 1; g.ev('boing', p.x, p.y, p.z); return; }
  if (s.type === 'q' && v > 5) g.hitBlock(s, 'top');
  if (v > 4) g.ev('land', p.x, p.y, p.z, { v });
}

// wejście na krawędź
function startMantle(g, p, nx, nz, max) {
  const x = p.x - nx * (p.r + 0.45), z = p.z - nz * (p.r + 0.45), y = g.floorY(x, z, max); if (y < p.y + 0.1) return false;
  let free = true; g.each(x, z, (s) => { if (s.on && !s.thin && s.type !== 'pole' && dist2(s, x, z) < 0.04 && topAt(s, x, z) > y + 0.1 && botAt(s, x, z) < y + p.h * 0.8) free = false; }); if (!free) return false;
  p.mode = 'mantle'; p.mt = 0; p.ma = { x0: p.x, y0: p.y, z0: p.z, x, y, z }; p.vx = p.vy = p.vz = 0; p.ground = null; p.climb = p.pole = null; p.face = Math.atan2(-nx, -nz); g.ev('chwyt', p.x, p.y + 1, p.z); return true;
}
function mantle(g, p) {
  const m = p.ma, k = clamp(p.mt / 0.3, 0, 1), up = clamp(k * 1.7, 0, 1), inn = clamp(k * 2 - 1, 0, 1);
  p.y = m.y0 + (m.y - m.y0) * up + Math.sin(k * Math.PI) * 0.1; p.x = m.x0 + (m.x - m.x0) * inn; p.z = m.z0 + (m.z - m.z0) * inn;
  if (k >= 1) { p.mode = 'play'; p.y = m.y; p.vy = 0; p.ground = null; p.coy = PH.COYOTE; p.regrab = 0.1; }
}
function climbing(g, p, dt, inp, mx, mz) {
  const c = p.climb, up = -(mx * c.nx + mz * c.nz), side = mx * c.nz - mz * c.nx; let t = (p.x - c.x) * c.nz - (p.z - c.z) * c.nx;
  t = clamp(t + side * P2.SIDE * dt, -c.w / 2, c.w / 2); const hop = p.hop > 0 ? 2.1 : 1; p.hop = (p.hop || 0) - dt; p.y += up * P2.CLIMB * hop * dt; p.cv = Math.abs(up) + Math.abs(side); p.vy = 0;
  p.x = c.x + c.nx * (p.r + 0.02) + c.nz * t; p.z = c.z + c.nz * (p.r + 0.02) - c.nx * t; p.face = Math.atan2(-c.nx, -c.nz); p.ground = null; p.coy = 0;
  if (p.buf > 0) {
    if (up > 0.35) { p.hop = 0.25; p.buf = 0; g.ev('chwyt', p.x, p.y + 1, p.z); } // A w górę: szybkie podciągnięcie
    else { p.climb = null; p.regrab = 0.3; jump(g, p, 11.5); p.vx = c.nx * 6.5 + c.nz * side * 4; p.vz = c.nz * 6.5 - c.nx * side * 4; p.lock = 0.15; p.face = Math.atan2(p.vx, p.vz); p.chain = 0; return; }
  }
  if (p.y > c.y1 - 1 && up > 0.1) { if (startMantle(g, p, c.nx, c.nz, c.y1 + 0.7)) return; }
  p.y = Math.min(p.y, c.y1 - 0.9); if (p.y <= c.y0) { p.y = c.y0; if (up < -0.2) { p.climb = null; p.regrab = 0.25; } }
}
function grabPole(g, p, s) { p.pole = s; p.ground = null; p.vx = p.vy = p.vz = 0; p.wall = 0; p.chain = -1; p.lwx = p.lwz = 0; p.capB = p.capHover = false; const d = Math.hypot(p.x - s.x, p.z - s.z) || 1; p.pnx = (p.x - s.x) / d; p.pnz = (p.z - s.z) / d; g.ev('chwyt', p.x, p.y + 1, p.z); }
function onPole(g, p, dt, inp, mx, mz) { // góra-dół gałką względem kamery, na boki dookoła
  const s = p.pole, fx = -(inp.cx ?? p.pnx), fz = -(inp.cz ?? p.pnz), up = mx * fx + mz * fz, side = mx * -fz + mz * fx, a = Math.atan2(p.pnx, p.pnz) + side * 2.6 * dt; p.pnx = Math.sin(a); p.pnz = Math.cos(a);
  p.y += up * P2.CLIMB * 1.15 * dt + s.dy; p.cv = Math.abs(up) + Math.abs(side); p.vy = 0; const q = s.r + p.r * 0.75; p.x = s.x + p.pnx * q; p.z = s.z + p.pnz * q; p.face = Math.atan2(-p.pnx, -p.pnz); p.coy = 0;
  if (p.buf > 0) { const l = Math.hypot(mx, mz), dx = l > 0.3 && up < 0.6 ? mx / l : p.pnx, dz = l > 0.3 && up < 0.6 ? mz / l : p.pnz; p.pole = null; p.regrab = 0.35; jump(g, p, 12.5); p.vx = dx * 6.8; p.vz = dz * 6.8; p.lock = 0.12; p.face = Math.atan2(dx, dz); return; }
  if (p.y > s.y1 - 0.5) { const y = g.floorY(s.x, s.z, s.y1 + 0.5); p.pole = null; p.regrab = 0.3; p.mode = 'mantle'; p.mt = 0; p.ma = { x0: p.x, y0: p.y, z0: p.z, x: s.x, y, z: s.z }; return; }
  const fl = g.floorY(p.x, p.z, p.y + 0.4); if (p.y <= fl) { p.y = fl; if (up < -0.2) { p.pole = null; p.regrab = 0.3; } }
}
