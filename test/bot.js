// Bot przechodzi poziom na prawdziwej fizyce, tylko tym, co ma dziecko: gałka i A (bez power-upów).
import { Game } from '../public/js/sim.js';
import { reach, SAFE, clamp, PH } from '../public/js/const.js';
import { SLIP } from '../public/js/levels/index.js';

const gapOf = (a, b) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1));
// ruchome platformy liczymy w położeniu środkowym (przechodzą przez nie dwa razy na cykl)
const swept = (s) => s.mv ? { x0: s.hx0 - s.part.hx, x1: s.hx0 + s.part.hx, z0: s.hz0 - s.part.hz, z1: s.hz0 + s.part.hz, lo: s.hy0, hi: s.hy0 } : { x0: s.x0, x1: s.x1, z0: s.z0, z1: s.z1, lo: s.y1, hi: s.y1 };

// krawędzie grafu: z której platformy da się bezpiecznie doskoczyć na którą
export function graph(L) {
  const N = L.solids.filter((s) => !['q', 'brick1', 'gate'].includes(s.type)), B = new Map(N.map((s) => [s, swept(s)])), E = new Map();
  for (const a of N) {
    const out = [], A = B.get(a);
    for (const b of N) if (a !== b) {
      const q = B.get(b), dy = q.lo - A.hi, v = a.type === 'jelly' ? PH.BOUNCE : PH.JUMP, r = reach(Math.max(dy, -3), v), g = gapOf(A, q);
      const up = a.type === 'jelly' ? 5.4 : 2.45;
      if (dy <= up && r > 0 && g <= r * (a.type === 'jelly' ? 0.8 : SAFE)) out.push({ b, cost: 1 + g * 0.3 + Math.max(0, dy) * 0.3 + (b.float ? 0.6 : 0) + (b.type === 'jelly' && dy < 0.7 ? 0.3 : 0), g, dy, use: g / r });
    }
    if (a.type === 'pipe') out.push({ b: a.to, cost: 1, g: 0, dy: 0, use: 0, pipe: true });
    E.set(a, out);
  }
  return E;
}
export function path(E, from, to) {
  const D = new Map([[from, 0]]), P = new Map(), Q = new Set([from]);
  while (Q.size) {
    let a = null; for (const q of Q) if (!a || D.get(q) < D.get(a)) a = q; Q.delete(a);
    if (a === to) { const r = [to]; while (P.has(r[0])) r.unshift(P.get(r[0])); return r; }
    for (const { b, cost } of E.get(a) || []) { const d = D.get(a) + cost; if (d < (D.get(b) ?? 1e9)) { D.set(b, d); P.set(b, a); Q.add(b); } }
  }
  return null;
}
export const under = (L, o) => { let best = null; for (const s of L.solids) if (!['q', 'brick1', 'gate'].includes(s.type) && o.x > s.x0 - 0.1 && o.x < s.x1 + 0.1 && o.z > s.z0 - 0.1 && o.z < s.z1 + 0.1 && s.y1 <= o.y + 0.1 && (!best || s.y1 > best.y1)) best = s; return best; };

export function play(def, { log = false, limit = 420, dt = 1 / 60, frag = null } = {}) {
  const g = new Game(def, { slip: !!SLIP[def.theme] }), L = g.L, E = graph(L), p = g.p;
  const goals = [...L.stars.map((s) => ({ o: s, done: () => !s.on, n: 'gwiazda ' + (s.i + 1) })), { o: L.goal, done: () => g.done, n: 'meta', boss: true }];
  // kolejność: według odległości wzdłuż drogi (części)
  goals.sort((a, b) => (a.o === L.goal) - (b.o === L.goal));
  const ev = { fall: 0, knock: 0, defeat: 0 }; let leap = false, hold = 0, stuck = 0, lx = 0, lz = 0, stT = 0, dodge = 0, dodgeS = 1, t = 0, cur = null, route = [], gi = 0, tGoal = 0;
  const start = under(L, { ...p.safe, y: p.safe.y + 0.1 });
  cur = start;
  while (t < limit) {
    while (gi < goals.length && goals[gi].done()) { if (log) console.log('  ', goals[gi].n, t.toFixed(1) + 's', 'upadki', ev.fall); gi++; tGoal = t; route = []; }
    if (gi >= goals.length) break;
    const G = goals[gi]; let T = G.o, boss = g.enemies.find((e) => e.kind === 'boss' && e.on);
    const inp = { mx: 0, mz: 0, jump: false, jumpHit: false, shootHit: false };
    if (p.mode === 'pipe' && p.mt > 0.7) cur = p.pipe.to.part.solid;
    if (p.mode === 'play' && p.lock <= 0) {
      if (p.ground && p.ground.type !== 'brick1' && p.ground.type !== 'q') cur = p.ground; for (const e of L.solids) if (e.type === 'jelly' && e.bump > 0.9) cur = e;
      const bossHere = boss && G.boss && Math.hypot(p.x - boss.x, p.z - boss.z) < 14;
      const dst = under(L, { x: T.x, y: T.y, z: T.z });
      route = path(E, cur, dst); if (!route) throw new Error(`${def.id}: brak drogi do: ${G.n}`);
      const nx = route[1], s = cur; let tx, tz, far = false, want = false;
      if (bossHere) { tx = boss.x; tz = boss.z; inp.shootHit = Math.floor(t * 60) % 40 === 0; if (Math.hypot(tx - p.x, tz - p.z) < 5) { tx = p.x * 2 - tx; tz = p.z * 2 - tz; } tx = clamp(tx, s.x0 + 2, s.x1 - 2); tz = clamp(tz, s.z0 + 2, s.z1 - 2); }
      else if (!nx) { tx = T.x; tz = T.z; }
      else if (s.type === 'pipe' && nx === s.to) { tx = (s.x0 + s.x1) / 2; tz = (s.z0 + s.z1) / 2; }
      else {
        const m = Math.min(1, (nx.x1 - nx.x0) * 0.35), k = Math.min(1, (nx.z1 - nx.z0) * 0.35);
        tx = clamp(p.x, nx.x0 + m, nx.x1 - m); tz = clamp(p.z, nx.z0 + k, nx.z1 - k);
        const dx = clamp(p.x, nx.x0, nx.x1) - p.x, dz = clamp(p.z, nx.z0, nx.z1) - p.z, d = Math.hypot(dx, dz), dy = nx.y1 - p.y;
        const v = s.type === 'jelly' ? PH.BOUNCE : PH.JUMP, ok = d < reach(Math.max(dy, -3), v) * 0.86 && dy < (v === PH.JUMP ? 2.9 : 6) && nx.on;
        if (p.ground) {
          leap = false; // krawędź przed nami?
          const L2 = Math.hypot(tx - p.x, tz - p.z) || 1, ux = (tx - p.x) / L2, uz = (tz - p.z) / L2;
          const edge = !g.groundAt(p.x + ux * 0.75, p.y + 0.3, p.z + uz * 0.75, 0.1);
          const gap = !g.groundAt(p.x + ux * 1.2, p.y, p.z + uz * 1.2, 0.1) || dy > PH.STEP;
          if (edge && d > 0.6) { if (ok) want = leap = true; else far = true; }
          else if (d < 0.6 && dy < -PH.STEP) { // cel pod spodem: zejdź najbliższą krawędzią, która jest nad nim
            const c = [[s.x0 - 0.9, p.z], [s.x1 + 0.9, p.z], [p.x, s.z0 - 0.9], [p.x, s.z1 + 0.9]].filter(([x, z]) => x > nx.x0 && x < nx.x1 && z > nx.z0 && z < nx.z1).sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z))[0]; if (c) [tx, tz] = c;
          }
          else if (dy > PH.STEP && d < 2.2 && ok) want = leap = true;
          else if (d < 0.6 && dy > PH.STEP) want = leap = true;
          void gap;
          if (far && !s.mv && (Math.abs(clamp(tx, s.x0 + 0.35, s.x1 - 0.35) - p.x) > 0.15 || Math.abs(clamp(tz, s.z0 + 0.35, s.z1 - 0.35) - p.z) > 0.15)) { tx = clamp(tx, s.x0 + 0.35, s.x1 - 0.35); tz = clamp(tz, s.z0 + 0.35, s.z1 - 0.35); far = false; } // przejdź wzdłuż krawędzi
        } else if (!leap && s.type !== 'jelly' && g.groundAt(p.x, p.y, p.z, 0.1) && !g.groundAt(p.x + p.vx * 0.35, p.y, p.z + p.vz * 0.35, 0.1)) { tx = p.x - p.vx; tz = p.z - p.vz; // podskok na miejscu: nie wylatuj za krawędź
        } else { // w locie celuj w środek, hamuj nad platformą
          const cx = (nx.x0 + nx.x1) / 2, cz = (nx.z0 + nx.z1) / 2; tx = clamp(p.x, Math.min(cx, nx.x0 + 1.4), Math.max(cx, nx.x1 - 1.4)); tz = clamp(p.z, Math.min(cz, nx.z0 + 1.4), Math.max(cz, nx.z1 - 1.4));
        }
      }
      let dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), mag = clamp(d * (p.ground ? 1.2 : 0.9), 0, 1);
      if (d > 0.05) { dx /= d; dz /= d; } else dx = dz = 0;
      // zacięcie na przeszkodzie: obejdź bokiem i podskocz
      stT += dt; if (stT > 0.5) { if (Math.hypot(p.x - lx, p.z - lz) < 0.35 && !far && d > 0.5) stuck++; else stuck = 0; lx = p.x; lz = p.z; stT = 0; if (stuck > 0) { dodge = 0.7; dodgeS = stuck % 4 < 2 ? 1 : -1; want = want || stuck % 2 === 1; } }
      // gwiazda / cel nad głową
      if (!nx && T.y - p.y > 1.6 && d < 1) want = true;
      // omijanie lawy i wrogów: skok
      if (p.ground && !far && mag > 0.3) {
        if (g.nearLava(p.x + dx * 1, p.z + dz * 1, p.y, 0.1)) want = true;
        for (const e of g.enemies) if (e.on && e.kind !== 'boss' && Math.abs(e.y - p.y) < 1.5) { const ex = e.x - p.x, ez = e.z - p.z, q = Math.hypot(ex, ez); if (q < 2.4 && (ex * dx + ez * dz) > 0 && !nx?.mv) want = true; }
      }
      if (dodge > 0) { dodge -= dt; const a = dx; dx = dx * 0.3 - dz * dodgeS; dz = dz * 0.3 + a * dodgeS; }
      if (far) mag = 0;
      if (p.ground && want && hold <= 0) { inp.jumpHit = true; hold = 0.6; }
      hold -= dt; inp.jump = hold > 0; inp.mx = dx * mag; inp.mz = dz * mag;
    }
    g.step(dt, inp); t += dt;
    for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz']) if (!Number.isFinite(p[k])) throw new Error(def.id + ' NaN ' + k);
    for (const e of g.events) if (e.t in ev) { ev[e.t]++; if (log && e.t === 'fall') console.log('   upadek przy części', p.safe.part?.i, '->', route[1]?.part?.i, route[1]?.type); }
    g.events.length = 0;
    if (t - tGoal > 90) return { ok: false, t, ev, at: `${G.n}; część ${cur.part?.i} (${cur.type}) -> część ${route[1]?.part?.i} (${route[1]?.type}) pos ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)} cel ${JSON.stringify(route[1] && [route[1].x0, route[1].x1, route[1].y1, route[1].z0, route[1].z1])}` };
    void frag;
  }
  return { ok: gi >= goals.length, t, ev, coins: g.coins, g };
}
