// Stan i zasady gry dla jednego poziomu. Czysty JS: ten sam kod gra w przeglądarce i w testach.
import { PH, clamp } from './const.js';
import { build } from './level.js';
import { Player, stepPlayer, over } from './player.js';
import { makeEnemies, stepEnemies, defeat, hurtBoss } from './enemies.js';
import { stepPowers, givePower } from './powerups.js';

export class Game {
  constructor(def, { slip = false, flag = -1, unlocked = 9, spawn = null } = {}) {
    this.def = def; this.L = this.make(def); this.slip = slip; this.t = 0; this.events = []; this.coins = 0; this.shots = []; this.done = false; this.bossDone = !this.L.boss; this.inp = {};
    for (const s of this.L.solids) if (s.type === 'gate' && s.world <= unlocked) s.on = false;
    this.flag = flag; this.L.flags.forEach((f) => { if (f.i <= flag) f.on = true; });
    const f = this.L.flags[flag]; this.p = new Player(spawn || (f ? { x: f.x + 1, y: f.y, z: f.z + 0.5 } : this.L.spawn));
    this.enemies = makeEnemies(this.L);
    this.movers = this.L.solids.filter((s) => s.mv); this.fallers = this.L.solids.filter((s) => s.type === 'fall'); this.bumpers = this.L.solids.filter((s) => ['q', 'brick1', 'jelly'].includes(s.type));
    for (const s of this.fallers) { s.y1h = s.y1; s.y0h = s.y0; s.ft = 0; s.fv = 0; }
    this.move(0);
  }
  make(def) { return build(def); } // wersja 2 podstawia tu własny świat
  ev(t, x, y, z, o) { this.events.push({ t, x, y, z, ...o }); }
  addCoin(n) { this.coins += n; this.ev('count', 0, 0, 0, { n }); }
  gift(kind) { if (!(this.p.pow[kind] > 0)) givePower(this, kind); }

  step(dt, inp) {
    const n = Math.max(1, Math.ceil(dt / 0.0175)), h = dt / n;
    for (let i = 0; i < n; i++) this.tick(h, i ? { ...inp, jumpHit: false, shootHit: false } : inp);
  }
  tick(dt, inp) {
    this.t += dt; this.inp = inp; this.move(dt);
    stepPlayer(this, dt, inp); stepEnemies(this, dt); stepPowers(this, dt);
    if (inp.shootHit && this.p.mode === 'play') this.shoot();
    this.stepShots(dt); this.pickups(dt);
  }
  move(dt) {
    for (const s of this.movers) {
      const k = Math.sin((this.t / s.per) * 6.2832 + s.ph), ox = s.mv[0] * k, oy = s.mv[1] * k, oz = s.mv[2] * k;
      s.dx = ox - s.ox; s.dy = oy - s.oy; s.dz = oz - s.oz; s.ox = ox; s.oy = oy; s.oz = oz;
      s.x0 += s.dx; s.x1 += s.dx; s.y0 += s.dy; s.y1 += s.dy; s.z0 += s.dz; s.z1 += s.dz;
    }
    for (const s of this.fallers) { // trzęsie się 0.9 s, spada, wraca po chwili
      if (!s.touched) continue;
      s.ft += dt;
      if (s.ft > 0.9 && s.ft < 2.6) { s.fv += 22 * dt; s.y1 -= s.fv * dt; s.y0 -= s.fv * dt; s.dy = -s.fv * dt; if (s.ft > 1.15) s.on = false; }
      else s.dy = 0;
      if (s.ft > 3.4) { s.y1 = s.y1h; s.y0 = s.y0h; s.fv = s.ft = s.dy = 0; s.on = true; s.touched = false; s.back = 1; }
    }
    for (const s of this.bumpers) if (s.bump > 0) s.bump = Math.max(0, s.bump - dt * 4);
  }
  killY(x, z) { // próg upadku liczony od najniższej platformy w pobliżu
    let y = 1e9;
    for (const s of this.L.solids) if (s.part && s === s.part.solid && x > s.x0 - 14 && x < s.x1 + 14 && z > s.z0 - 14 && z < s.z1 + 14) y = Math.min(y, s.y1h ?? s.y1);
    return (y === 1e9 ? this.p.safe.y : Math.min(y, this.p.safe.y)) - 4;
  }
  groundAt(x, y, z, r = 0.2) { let best = null; for (const s of this.L.solids) if (s.on && s.y1 <= y + 0.5 && s.type !== 'gate' && over(s, x, z, r) && (!best || s.y1 > best.y1)) best = s; return best; }
  nearLava(x, z, y, m) { for (const l of this.L.lava) if (Math.abs(y - l.y) < 0.4 && x > l.x0 - m && x < l.x1 + m && z > l.z0 - m && z < l.z1 + m) return l; return null; }

  knock(dx, dz) {
    const p = this.p; if (p.inv > 0 || p.pow.star > 0) return;
    const d = Math.hypot(dx, dz) || 1; p.vx = dx / d * 6.5; p.vz = (d === 1 && !dx && !dz ? 1 : dz / d) * 6.5; p.vy = 6.5; p.ground = null; p.cut = false; p.lock = 0.3; p.inv = 1.5;
    this.ev('knock', p.x, p.y + 0.7, p.z);
  }
  hitBlock(s, from) {
    const x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2;
    if (s.type === 'brick1') {
      if (from === 'top') return;
      s.on = false; this.ev('brick', x, s.y0 + 0.6, z); if (s.id % 3 === 0) { this.addCoin(1); this.ev('blockcoin', x, s.y1 + 0.3, z); } return;
    }
    if (s.type !== 'q' || s.used || s.bump > 0.5) return;
    s.bump = 1; s.dir = from === 'top' ? -1 : 1; const c = s.content;
    if (--s.hits <= 0) s.used = true;
    if (c === 'coin' || c === 'coins') { const n = c === 'coins' ? 2 : 1; this.addCoin(n); this.ev('blockcoin', x, s.y1 + 0.3, z); }
    else { this.L.powers.push({ x, y: s.y1 + 0.1, z, kind: c, on: true, st: 'pop', t: 0, born: true }); this.ev('sprout', x, s.y1 + 0.3, z); }
  }
  shoot() {
    const p = this.p; if (p.cool > 0) return;
    const fire = p.pow.fire > 0; p.cool = 0.28;
    let a = p.face, best = 13; // podpowiedź celowania: najbliższy wróg mniej więcej z przodu
    for (const e of this.enemies) {
      if (!e.on) continue; const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz), q = Math.atan2(dx, dz); let da = Math.abs(q - p.face) % 6.2832; if (da > Math.PI) da = 6.2832 - da;
      if (d < best && da < 0.75 && Math.abs(e.y - p.y) < 3) { best = d; a = q; }
    }
    const v = fire ? 12 : 13; this.shots.push({ x: p.x + Math.sin(a) * 0.6, y: p.y + 0.7, z: p.z + Math.cos(a) * 0.6, vx: Math.sin(a) * v, vy: fire ? 1 : 0, vz: Math.cos(a) * v, t: 0, fire });
    p.shootT = 0.25; p.face = a; this.ev('shoot', p.x, p.y + 0.7, p.z, { fire });
  }
  stepShots(dt) {
    if (this.p.shootT > 0) this.p.shootT -= dt;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const b = this.shots[i]; b.t += dt; b.x += b.vx * dt; b.z += b.vz * dt; let dead = b.t > (b.fire ? 2.2 : 0.95);
      if (b.fire) { b.vy -= 26 * dt; b.y += b.vy * dt; }
      for (const e of this.enemies) if (e.on && !dead && Math.hypot(e.x - b.x, e.z - b.z) < e.r + 0.45 && b.y > e.y - 0.5 && b.y < e.y + e.h + 0.6) {
        dead = true;
        if (e.kind === 'boss') hurtBoss(this, e);
        else if (b.fire || e.stun > 0) defeat(this, e, 'pop');
        else { e.stun = 5; e.y = e.fly ? e.y : e.cy; this.ev('stun', e.x, e.y + 1, e.z); }
      }
      if (!dead) for (const s of this.L.solids) {
        if (!s.on || b.y < s.y0 - 0.1 || b.y > s.y1 + 0.2 || !over(s, b.x, b.z, 0.15)) continue;
        if (b.fire && b.vy < 0 && b.y > s.y1 - 0.5) { b.y = s.y1 + 0.2; b.vy = 7.5; continue; }
        if (b.y > s.y1) continue;
        dead = true; if (s.type === 'q') this.hitBlock(s, 'below'); break;
      }
      if (dead) { this.ev('shotend', b.x, b.y, b.z, { fire: b.fire }); this.shots.splice(i, 1); }
    }
  }
  pickups(dt) {
    const p = this.p; if (p.mode !== 'play') return;
    const py = p.y + 0.6 * p.size, rr = (0.85 + (p.size - 1)) ** 2, mag = p.pow.magnet > 0;
    for (const c of this.L.coins) {
      if (!c.on) continue; const dx = p.x - c.x, dy = py - c.y, dz = p.z - c.z, d = dx * dx + dy * dy * 0.6 + dz * dz;
      if (d < rr) { c.on = false; this.addCoin(1); this.ev('coin', c.x, c.y, c.z); }
      else if (mag && d < 60) { const v = 13 * dt / Math.sqrt(d); c.x += dx * v; c.y += dy * v; c.z += dz * v; c.moved = true; }
    }
    for (const s of this.L.stars) if (s.on && Math.hypot(p.x - s.x, py - s.y, p.z - s.z) < 1.35) { s.on = false; this.ev('star', s.x, s.y, s.z, { i: s.i }); }
    for (const f of this.L.flags) if (!f.on && Math.hypot(p.x - f.x, p.z - f.z) < 2.4 && Math.abs(p.y - f.y) < 3) { f.on = true; this.flag = Math.max(this.flag, f.i); this.ev('flag', f.x, f.y + 2, f.z, { i: f.i }); }
    if (p.ground && !(p.pow.star > 0)) { const l = this.nearLava(p.x, p.z, p.y, 0.05); if (l) { p.inv = 0; this.knock(p.safe.x - p.x, p.safe.z - p.z); p.vy = 9; this.ev('hot', p.x, p.y, p.z); } }
    const G = this.L.goal;
    if (G && this.bossDone && !this.done && Math.hypot(p.x - G.x, p.z - G.z) < 1.5 && p.y > G.y - 1 && p.y < G.y + 8) { this.done = true; p.mode = 'win'; p.mt = 0; this.ev('win', G.x, G.y + 4, G.z); }
    this.door = this.L.doors.find((d) => Math.hypot(p.x - d.x, p.z - d.z) < 1.9) || null;
    this.sign = this.L.signs.find((d) => Math.hypot(p.x - d.x, p.z - d.z) < 4.2) || null;
  }
}
export { clamp, PH };
