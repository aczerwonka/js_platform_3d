// Wrogowie: powolni, chodzą po stałych trasach (pozycja to funkcja czasu), nikogo nie gonią.
export const KIND = {
  grzyb: { r: 0.55, h: 0.95, v: 1.5 },
  zaba: { r: 0.55, h: 0.85, v: 1.3 },
  pszczola: { r: 0.5, h: 0.8, v: 2.2, fly: 1 },
  kulka: { r: 0.65, h: 1.3, v: 3 },
  boss: { r: 1.9, h: 2.7, v: 0 },
};
export function makeEnemies(L) {
  const list = L.enemies.map((e, i) => ({ ...e, ...KIND[e.kind], cx: e.x, cy: e.y, cz: e.z, t: i * 1.7, face: 0, on: true, stun: 0, hop: 0, mv: 0 }));
  if (L.boss) list.push({ kind: 'boss', ...KIND.boss, x: L.boss.x, y: L.boss.y, z: L.boss.z, cx: L.boss.x, cy: L.boss.y, cz: L.boss.z, t: 0, hp: 3, on: true, stun: 0, hit: 0, step: 0, fx: L.boss.x, fz: L.boss.z, tx: L.boss.x, tz: L.boss.z, face: 0, hop: 0, part: L.boss.part });
  return list;
}
const tri = (u) => { u = ((u % 4) + 4) % 4; return u < 2 ? u - 1 : 3 - u; };

export function stepEnemies(g, dt) {
  const p = g.p, starry = p.pow.star > 0;
  for (const e of g.enemies) {
    if (!e.on) continue;
    if (e.stun > 0) e.stun -= dt;
    else if (e.kind === 'boss') boss(g, e, dt);
    else {
      e.t += dt;
      const R = e.R || 0.001, u = (e.t * e.v) / R, s = e.R ? tri(u) : 0, d = ((u % 4) + 4) % 4 < 2 ? 1 : -1;
      if (e.kind === 'zaba') { // skacze: 0.8 s odpoczynku, 0.7 s skoku
        const c = e.t % 1.5, n = Math.floor(e.t / 1.5), k = c < 0.8 ? 0 : (c - 0.8) / 0.7, st = (i) => (e.R ? tri(i * 1.3 / R) : 0), q = st(n) + (st(n + 1) - st(n)) * k;
        e.x = e.cx + e.vx * q; e.z = e.cz + e.vz * q; e.hop = Math.sin(k * Math.PI); e.y = e.cy + e.hop * 1.5; e.dir = st(n + 1) >= st(n) ? 1 : -1;
      } else {
        e.x = e.cx + e.vx * s; e.z = e.cz + e.vz * s; e.dir = d;
        if (e.fly) e.y = e.cy + 1 + Math.sin(e.t * 2.2) * 0.25;
      }
      if (e.R) e.face = Math.atan2(e.vx * e.dir, e.vz * e.dir);
    }
    if (p.mode !== 'play') continue;
    const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz);
    if (d > e.r + p.r || p.y > e.y + e.h || p.y + p.h < e.y) continue;
    if (e.kind === 'boss') {
      if (p.vy < 0 && p.y > e.y + e.h * 0.5) { p.vy = 12; p.ground = null; p.cut = false; hurtBoss(g, e); const q = d || 1; p.vx = dx / q * 6; p.vz = (d ? dz / q : 1) * 6; p.lock = 0.35; }
      else if (starry) hurtBoss(g, e);
      else g.knock(dx, dz);
    } else if (starry) defeat(g, e, 'fly');
    else if (e.stun > 0) defeat(g, e, 'pop');
    else if (p.vy < 0.5 && !p.ground && p.y > e.y + e.h * 0.35) { p.vy = g.inp.jump ? 12.5 : 9; p.ground = null; p.cut = false; defeat(g, e, 'stomp'); }
    else g.knock(dx, dz);
  }
}
export function defeat(g, e, how) {
  e.on = false; e.how = how; e.dt = 0; g.ev('defeat', e.x, e.y + 0.5, e.z, { kind: e.kind, how }); g.addCoin(1);
}
export function hurtBoss(g, e) {
  if (e.hit > 0 || e.hp <= 0) return;
  e.hp--; e.hit = 2; g.ev('bosshit', e.x, e.y + 2, e.z, { hp: e.hp });
  if (e.hp <= 0) { e.on = false; g.bossDone = true; e.dt = 0; g.ev('bossdone', e.x, e.y + 1, e.z); g.addCoin(20); }
}
function boss(g, e, dt) { // wesoły wielkolud: odpoczywa 2 s i przeskakuje w kolejny punkt areny
  e.t += dt; e.hit = Math.max(0, e.hit - dt);
  if (Math.hypot(g.p.x - e.cx, g.p.z - e.cz) > 22) { e.t = Math.min(e.t, 1); return; }
  const c = e.t % 3.4;
  if (c < 2.2) {
    if (e.hop > 0) { e.hop = 0; e.y = e.cy; e.x = e.fx = e.tx; e.z = e.fz = e.tz; g.ev('quake', e.x, e.y, e.z); }
    e.face = Math.atan2(g.p.x - e.x, g.p.z - e.z); e.aim = false;
  } else {
    if (!e.aim) { e.aim = true; e.step++; const a = e.step * 2.4; e.tx = e.cx + Math.cos(a) * 4; e.tz = e.cz + Math.sin(a) * 3.2; e.face = Math.atan2(e.tx - e.x, e.tz - e.z); }
    const k = (c - 2.2) / 1.2; e.hop = Math.max(0.01, Math.sin(k * Math.PI)); e.x = e.fx + (e.tx - e.fx) * k; e.z = e.fz + (e.tz - e.fz) * k; e.y = e.cy + e.hop * 3;
  }
}
