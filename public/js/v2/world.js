// Stan i zasady wersji 2. Dziedziczy po klasycznej grze: monety, bloczki, moce, flagi, wrogowie i kule ognia działają tak samo.
import { Game } from '../sim.js';
import { stepEnemies, defeat, hurtBoss } from '../enemies.js';
import { stepPowers } from '../powerups.js';
import { buildWorld, VOID } from './build.js';
import { bounds, dist2, topAt } from './solids.js';
import { Boss, stepBoss, hurt } from './bossy.js';
import { stepHero, P2 } from './player.js';
export const FORMS = { zaba: { icon: '🐸', name: 'Jesteś żabką! Skacz wysoko!' }, pszczola: { icon: '🐝', name: 'Jesteś pszczółką! Trzymaj A!' } };

export class World extends Game {
  make(def) { const L = buildWorld(def); this.near = null; this.hat = null; this.haz = []; this.boss2 = L.szef ? new Boss(L) : null; for (const s of L.flips) s.on = s.flip === 0; return L; }
  each(x, z, f) { const a = this.L.hash.at(x, z); for (let i = 0; i < a.length; i++) f(a[i]); const b = this.L.go; for (let i = 0; i < b.length; i++) if (x > b[i].x0 - 1.6 && x < b[i].x1 + 1.6 && z > b[i].z0 - 1.6 && z < b[i].z1 + 1.6) f(b[i]); }
  flips() { const f = this.p?.fl || 0; for (const s of this.L.flips) s.on = s.flip === f; } // klocki, które zmieniają się przy każdym skoku
  pickups(dt) { const p = this.p, fly = p.mode === 'armata' && p.mt > 0.7; if (fly) p.mode = 'play'; super.pickups(dt); if (fly && p.mode === 'play') p.mode = 'armata'; }
  lavaRise(dt) { // lawa goni, ale nigdy nie jest szybsza od dziecka
    const R = this.L.rise, p = this.p; if (!R) return; if (Math.abs(p.x - R.x) > R.w || Math.abs(p.z - R.z) > R.w) { this.riseY = R.y0; return; } this.riseY ??= R.y0;
    if (p.mode !== 'play' || this.riseY >= R.y1) return; const d = p.y - this.riseY; this.riseY = Math.min(R.y1, this.riseY + (d > 14 ? 5 : d > 8 ? 1 : 0.5) * dt);
    if (p.y < this.riseY) { this.ev('hot', p.x, p.y, p.z); this.ev('fall', p.x, p.y, p.z); p.climb = p.pole = p.ground = null; p.mode = 'fall'; p.mt = 0; this.riseY = Math.min(this.riseY, p.safe.y - 9); }
  }
  // wysokość podłogi pod punktem, nie wyżej niż max
  floorY(x, z, max = 1e9) { let y = this.L.ground(x, z); if (y > max) y = VOID; this.each(x, z, (s) => { if (s.on && s.type !== 'pole' && dist2(s, x, z) === 0) { const t = topAt(s, x, z); if (t <= max && t > y) y = t; } }); return y; }
  groundAt(x, y, z) { const h = this.floorY(x, z, y + 0.5), w = this.L.waterY; return h < -100 && w === null ? null : { y1: w !== null && h < w && Math.abs(x) < this.L.S ? w : h }; }
  nearLava() { return null; }
  move(dt) {
    super.move(dt); // spadające i sprężyste
    for (const s of this.L.go) {
      const g = s.go, w = (this.t / g.per) * 6.2832 + g.ph; let x = s.X, y = 0, z = s.Z, yaw = s.YAW;
      if (g.k === 'lin') { const k = Math.sin(w); x += g.v[0] * k; y = g.v[1] * k; z += g.v[2] * k; }
      else if (g.k === 'wheel') { const u = g.yaw || 0; x += Math.cos(w) * g.R * Math.cos(u); z -= Math.cos(w) * g.R * Math.sin(u); y = Math.sin(w) * g.R; }
      else if (g.k === 'orbit') { x += Math.cos(w) * g.R; z += Math.sin(w) * g.R; }
      else yaw += w;
      s.dx = x - s.x; s.dz = z - s.z; s.dy = s.Y1 + y - s.y1; s.da = yaw - s.yaw; if (g.k === 'spin') { s.c = Math.cos(yaw); s.s = Math.sin(yaw); } s.yaw = yaw; s.x = x; s.z = z; s.y0 = s.Y0 + y; s.y1 = s.Y1 + y; bounds(s);
    }
  }
  tick(dt, inp) {
    this.t += dt; this.inp = inp; this.move(dt); const p = this.p;
    stepHero(this, dt, inp);
    for (const e of this.enemies) { // wrogowie chodzą po nierównym terenie
      if (e.back > 0 && !p.form && (e.back -= dt) <= 0) { e.on = true; e.how = null; }
      if (!e.on || e.kind === 'boss' || (e.x - p.x) ** 2 + (e.z - p.z) ** 2 > 3600) continue;
      const y = this.floorY(e.x, e.z, e.cy + 1.2); if (y > e.cy - 3) { e.cy = y; if (e.kind === 'grzyb' || e.kind === 'kulka') e.y = y; }
    }
    const inv = p.inv; if (p.form) p.inv = Math.max(p.inv, 0.02); stepEnemies(this, dt); if (p.form) p.inv = inv;
    stepPowers(this, dt);
    if (inp.shootHit && p.mode === 'play') { if (p.form) this.release(); else if (p.pow.fire > 0) this.shoot(); else this.throwHat(); }
    this.stepHat(dt); this.stepShots(dt); this.pickups(dt); this.extras(); this.lavaRise(dt); if (p.x > 1200) stepBoss(this, dt); else if (this.boss2?.seen && !this.boss2.done) stepBoss(this, 0);
  }
  stepShots(dt) { for (const b of this.shots) { const h = this.floorY(b.x, b.z, b.y + 1); if (b.fire && b.vy < 0 && b.y < h + 0.25) { b.y = h + 0.25; b.vy = 7.5; } } super.stepShots(dt); }

  // ---------- czapka ----------
  throwHat() {
    const p = this.p; if (this.hat || p.cool > 0 || p.climb || p.pole) return; p.cool = 0.25; let a = p.face, best = 9, ty = null;
    const aim = (x, y, z) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); let da = Math.abs(Math.atan2(dx, dz) - p.face) % 6.2832; if (da > Math.PI) da = 6.2832 - da; if (d < best && da < 0.7 && Math.abs(y - p.y) < 2.6) { best = d; a = Math.atan2(dx, dz); ty = y; } };
    for (const e of this.enemies) if (e.on) aim(e.x, e.y, e.z);
    this.hat = { x: p.x, y: p.y + 0.7, z: p.z, a, ty: ty === null ? null : ty + 0.5, t: 0, st: 'out' }; p.face = a; p.shootT = 0.25;
    if (!p.ground && !p.capHover && !p.swim) { p.vy = Math.max(p.vy, 4); p.capHover = true; } this.ev('czapka', p.x, p.y + 0.7, p.z);
  }
  stepHat(dt) {
    const h = this.hat, p = this.p; if (!h) return; h.t += dt;
    if (p.mode === 'pipe' || p.mode === 'bubble' || p.form) { this.hat = null; return; }
    if (h.st === 'out') { const v = 19 * dt; h.x += Math.sin(h.a) * v; h.z += Math.cos(h.a) * v; if (h.ty !== null) h.y += (h.ty - h.y) * Math.min(1, dt * 9); if (this.floorY(h.x, h.z, h.y + 3) > h.y - 0.1) h.y += v; if (h.t > 0.32) { h.st = 'stoi'; h.t = 0; } }
    else if (h.st === 'stoi') { if (h.t > 0.55) h.st = 'back'; }
    else { const dx = p.x - h.x, dy = p.y + 1 - h.y, dz = p.z - h.z, d = Math.hypot(dx, dy, dz), v = Math.min(1, 26 * dt / (d || 1)); h.x += dx * v; h.y += dy * v; h.z += dz * v; if (d < 0.9 || h.t > 3) { this.hat = null; this.ev('czapkaw', p.x, p.y, p.z); return; } }
    const B = this.boss2; if (B?.on && h.st !== 'back' && Math.hypot(B.x - h.x, B.z - h.z) < B.r + 0.5 && h.y > B.y - 0.3 && h.y < B.y + B.h + 0.6) { if (!hurt(this)) this.ev('bonk', h.x, h.y, h.z); h.st = 'back'; }
    if (h.st !== 'back') for (const e of this.enemies) {
      if (!e.on || Math.hypot(e.x - h.x, e.z - h.z) > e.r + 0.75 || h.y < e.y - 0.6 || h.y > e.y + e.h + 0.9) continue;
      if (FORMS[e.kind]) { this.capture(e); return; }
      if (e.kind === 'boss') hurtBoss(this, e); else defeat(this, e, 'fly'); h.st = 'back'; break;
    }
    this.each(h.x, h.z, (s) => { if (s.on && (s.type === 'q' || s.type === 'brick1') && h.st !== 'back' && dist2(s, h.x, h.z) < 0.3 && h.y > s.y0 - 0.5 && h.y < s.y1 + 0.4) { this.hitBlock(s, 'below'); h.st = 'back'; } });
    for (const c of this.L.coins) if (c.on && Math.abs(c.x - h.x) < 1.1 && Math.abs(c.z - h.z) < 1.1 && Math.abs(c.y - h.y) < 1.3) { c.on = false; this.addCoin(1); this.ev('coin', c.x, c.y, c.z); }
    if (h.st === 'stoi' && p.mode === 'play' && !p.ground && p.vy < 0 && !p.capB && Math.hypot(p.x - h.x, p.z - h.z) < 1.15 && p.y > h.y - 1 && p.y < h.y + 0.7) { p.vy = 14.5; p.cut = false; p.capB = true; h.st = 'back'; this.ev('boing', p.x, p.y, p.z); } // skok na czapce
  }
  capture(e) { const p = this.p; p.form = e.kind; p.formE = e; e.on = false; e.how = 'czapka'; this.hat = null; Object.assign(p, { x: e.x, y: e.y + 0.1, z: e.z, vx: 0, vy: 5, vz: 0, ground: null, climb: null, pole: null, inv: 1, beeY: e.cy }); this.ev('przejecie', p.x, p.y + 0.6, p.z, { kind: e.kind }); }
  release(quiet) { const p = this.p, e = p.formE; p.form = p.formE = null; p.gliding = false; if (e) e.back = 2.5; if (!quiet) { p.vy = 11; p.ground = null; p.cut = false; p.inv = 1; this.ev('puszczenie', p.x, p.y + 0.5, p.z); } }
  knock(dx, dz) { const p = this.p; if (p.inv > 0 || p.pow.star > 0) return; p.climb = p.pole = null; super.knock(dx, dz); }

  // ---------- gwiazdy: okruchy, bandy, przyciski, boss ----------
  reveal(s) { if (s.on || s.taken) return; s.on = true; s.hid = false; this.ev('odkrycie', s.x, s.y, s.z); }
  extras() {
    const p = this.p, py = p.y + 0.6 * p.size;
    for (const g of this.L.groups) {
      if (g.done) continue;
      if (g.shards) { for (const c of g.shards) if (c.on && p.mode === 'play' && Math.hypot(c.x - p.x, c.y - py, c.z - p.z) < 1.35) { c.on = false; g.got++; this.ev('okruch', c.x, c.y, c.z, { n: g.got, of: g.n }); } if (g.got === g.n) { g.done = true; this.reveal(g.star); } }
      else if (!g.live) g.live = g.gang.map((e) => this.enemies[this.L.enemies.indexOf(e)]); else if (g.live.every((e) => !e.on)) { g.done = true; this.reveal(g.star); }
    }
    for (const b of this.L.buttons) if (!b.on && ((p.ground && Math.hypot(b.x - p.x, b.z - p.z) < 1.2 && Math.abs(p.y - b.y) < 0.7) || (this.hat && Math.hypot(b.x - this.hat.x, b.z - this.hat.z) < 1.2 && Math.abs(b.y + 0.5 - this.hat.y) < 1.4))) { b.on = true; for (const s of b.solids || []) { s.on = true; s.hid = false; } this.ev('przycisk', b.x, b.y, b.z); if (b.star) this.reveal(b.star); }
    if (this.L.boss && this.bossDone && !this.bossStar) { this.bossStar = true; for (const s of this.L.stars) if (s.boss) this.reveal(s); }
    const b = this.L.balloon; this.near = b && p.mode === 'play' && !p.form && Math.hypot(b.x - p.x, b.z - p.z) < 2.9 && Math.abs(b.y - p.y) < 2 ? 'balon' : null;
    this.sign = this.near ? null : this.L.npcs.find((n) => Math.hypot(n.x - p.x, n.z - p.z) < 3.4 && Math.abs(n.y - p.y) < 2.5) || (this.sign && Math.abs(this.sign.y - p.y) < 3 ? this.sign : null);
  }
}
export { P2 };
