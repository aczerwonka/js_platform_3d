// Test wersji 2: odkrywca przeszukuje krainę na prawdziwej fizyce (gałka i A, bez mocy i czapki) i sprawdza,
// czy da się dojść do każdej gwiazdy, okrucha, przycisku, rury, flagi i monety. Użycie: node test/v2.js [kraina]
import { World } from '../public/js/v2/world.js';
import { LANDS } from '../public/js/v2/krainy/index.js';
import { dist2 } from '../public/js/v2/solids.js';
import { rng } from '../public/js/const.js';
import { execFile } from 'node:child_process'; import os from 'node:os';
const only = process.argv[2], bad = [], DT = 1 / 40, PART = ['swiat', 'pokoj', 'w1', 'w2', 'szef'], part = Math.max(0, PART.indexOf(process.argv[3])), room = part > 0, region = (x) => (x > 1200 ? 4 : x > 750 ? 3 : x > 480 ? 2 : x > 200 ? 1 : 0), END = Date.now() + 170e3; // świat i pokój w rurze sprawdzamy osobno
if (!only) { // każda kraina w osobnym procesie, najwyżej tyle naraz, ile zmieści się w procesorze
  let sum = 0; for (const l of LANDS) { if (l.need > sum) bad.push(`${l.name}: potrzeba ${l.need} gwiazd, a dostępnych ${sum}`); sum += new World(l.def).L.stars.length; } console.log('Razem gwiazd', sum);
  const q = PART.flatMap((k) => LANDS.map((l) => [l, k])), one = () => { const [l, part] = q.shift() || []; return l && new Promise((ok) => execFile(process.execPath, [process.argv[1], l.def.id, part || 'swiat'], (e, out) => { console.log(out.trim()); if (e) bad.push(l.name); ok(one()); })); };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(6, os.cpus().length - 1)) }, one)); if (bad.length) { console.log('BŁĘDY: ' + bad.join(', ')); process.exit(1); } console.log('Wersja 2 OK'); process.exit(0);
}
const clone = (p) => { const q = Object.create(Object.getPrototypeOf(p)); Object.assign(q, p); q.pow = { ...p.pow }; q.safe = { ...p.safe }; return q; };

function explore(g, starts, targets, form = null) {
  const L = g.L, GO = L.go.slice(); let aim = []; const seen = new Set(), Q = [], left = new Set(targets.filter((t) => !t.ok)); let head = 0, runs = 0;
  const nearGo = (p, m) => L.winds.some((w) => w.per && Math.hypot(w.x - p.x, w.z - p.z) < w.r + m && Math.abs((w.y0 + w.y1) / 2 - p.y) < 12) || GO.some((s) => p.x > s.x0 - m && p.x < s.x1 + m && p.z > s.z0 - m && p.z < s.z1 + m && Math.abs(s.y1 - p.y) < 9);
  const push = (p, t, air) => { const bee = form === 'pszczola'; if (!(p.ground || p.climb || p.pole || p.swim || air || bee || windAt(g, p)) || p.mode !== 'play') return; if (form && !starts.some(([q]) => Math.hypot(q.x - p.x, q.z - p.z) < 34)) return; const ter = p.ground?.terrain || p.swim, c = p.swim ? 3 : ter || bee ? 2.4 : 1.3, mv = !bee && nearGo(p, ter ? 3 : 7), k = [air ? 'b' : !p.ground && !p.climb && !p.pole && windAt(g, p) ? 'w' : '', Math.round(p.x / c), Math.round(p.y / 1.1), Math.round(p.z / c), p.climb ? 1 : p.pole ? 2 : 0, mv ? Math.floor(t / 2) % 6 : '', L.flips.length && room ? p.fl || 0 : ''].join(); if (seen.has(k)) return; seen.add(k); Q.push([clone(p), t, mv]); };
  const check = () => { const p = g.p, py = p.y + 0.6; for (const t of aim) if (!t.ok && Math.abs(p.x - t.x) < t.r && Math.abs(p.z - t.z) < t.r && Math.abs((t.foot ? p.y : py) - t.y) < t.r && Math.hypot(p.x - t.x, p.z - t.z) < t.r) { t.ok = true; left.delete(t); if (t.on) t.on(); } };
  const run = ([p, t0], mx, mz, jump, T, side) => { g.p = clone(p); g.flips(); g.t = t0; g.move(0); g.p.lastFall = null; runs++; let first = true; for (let t = 0; t < T; t += DT) { if (!g.L.go.length) g.t += DT; else { g.t += DT; g.move(DT); } g.inp = { mx, mz, jump, jumpHit: jump && first, cx: side ? -mz : -mx || 0.01, cz: side ? mx : -mz }; stepHero(g, DT, g.inp); first = false; check(); if (g.events.some((e) => e.t === 'boing')) { g.events.length = 0; push(g.p, g.t, true); return; } if (g.p.mode === 'pipe' || g.p.mode === 'mantle' || g.p.mode === 'armata') T += DT; else if (g.p.mode !== 'play') break; else if (t > T - 2 * DT && T < 7 && !g.p.ground && !g.p.climb && !g.p.pole && !g.p.swim && !form && !(t > 0.2 && windAt(g, g.p))) T += DT; if (jump && t > 0.3 && (g.p.ground || g.p.climb || g.p.pole)) break; } g.events.length = 0; for (const s of g.fallers) { s.touched = false; s.ft = 0; } push(g.p, g.t); };
  for (const [p, t] of starts) push(p, t);
  while (head < Q.length && left.size && Date.now() < END) {
    const n = Q[head++], P = n[0]; aim = []; for (const t of left) if (Math.abs(t.x - P.x) < (part > 1 ? 60 : 26) && Math.abs(t.z - P.z) < (part > 1 ? 60 : 26) || P.ground?.type === 'pipe') aim.push(t);
    L.go = P.ground?.type === 'pipe' || part > 1 ? GO.filter((s) => region(s.X) === part || P.ground?.type === 'pipe') : GO.filter((s) => Math.abs(s.X - P.x) < 34 && Math.abs(s.Z - P.z) < 34); // dalekie platformy i cele nie mają znaczenia
    const plain = !form && !n[2] && (P.ground?.terrain || P.swim) && !L.hash.at(P.x, P.z).length && ![[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]].some(([x, z]) => L.hash.at(P.x + x, P.z + z).length || Math.abs(L.ground(P.x + x, P.z + z) - P.y) > 1.6); if (n[2]) run(n, 0, 0, false, 0.8);
    const N = part > 1 && !n[2] ? 16 : 8; for (let i = 0; i < N; i++) { const a = i * 2 * Math.PI / N, x = Math.sin(a), z = Math.cos(a); run(n, x, z, false, plain ? 0.36 : 0.24); if (windAt(g, P)) { if (i < 1) run(n, 0, 0, false, 0.4); continue; } if (P.pole) run(n, x, z, true, 2, true); if (plain) continue; if (P.vy > 9 && !P.ground) for (const k of [0.45, 0.7]) run(n, x * k, z * k, false, 0.24); run(n, x, z, true, form === 'pszczola' ? 1.6 : 2); if (form === 'pszczola') run(n, x, z, false, 1); }
    if (head % 3 === 0 && !plain) run(n, 0, 0, true, 2);
  }
  L.go = GO; return { nodes: seen.size, runs, Q };
}
import { stepHero, windAt } from '../public/js/v2/player.js';

for (const { def } of LANDS) {
  if (only && def.id !== only) continue; const T0 = Date.now(), g = new World(def), L = g.L, n = def.id, err = (m) => bad.push(`${n}: ${m}`); g.pickups = () => {}; for (let i = 0; i < 40; i++) stepHero(g, DT, {});
  if (room) { const q = L.pipes.find((s) => region(s.x) === part); Object.assign(g.p, { x: q.x + q.fx * 2.2, z: q.z + q.fz * 2.2, y: q.y1 - 1.3 }); g.p.safe = { x: g.p.x, y: g.p.y, z: g.p.z }; for (let i = 0; i < 9; i++) stepHero(g, DT, {}); } g.p.pipeLock = true; for (const q of L.pipes) q.type = 'g';
  const p0 = clone(g.p), targets = [], tg = (kind, o, r, x = {}) => region(o.x) === part && targets.push({ kind, x: o.x, y: o.y, z: o.z, r, need: o.need, name: o.name, ...x });
  for (const s of L.stars) tg('gwiazda', s, 1.3); for (const q of L.groups) for (const s of q.shards || []) tg('okruch', { ...s, name: q.star.name }, 1.3); for (const c of L.coins) tg('moneta', c, 1.1); for (const f of L.flags) tg('flaga', f, 2, { foot: 1 }); for (const f of L.pipes) tg('rura', { x: f.x, z: f.z, y: f.y1 }, 1.2, { foot: 1 }); for (const f of L.powers) tg('moc', { ...f, y: f.y }, 1.3);
  for (const e of L.enemies) if (e.kind !== 'kulka') tg('stworek ' + e.kind, e, 2.6, { foot: 1, e }); let more = [];
  for (const b of L.buttons) tg('przycisk', b, 1.1, { foot: 1, on: () => { more = b.solids || []; for (const s of more) s.on = true; } });
  for (const s of [...L.stars, ...L.coins, ...L.groups.flatMap((q) => q.shards || [])]) L.solids.forEach((q) => { if (q.type !== 'pole' && !q.thin && !q.go && q.a === undefined && q.y0 < s.y - 0.1 && q.y1 > s.y + 0.1 && dist2(q, s.x, s.z) === 0) err(`${s.name || 'moneta/okruch'} w środku bryły (${s.x.toFixed(1)}, ${s.y.toFixed(1)}, ${s.z.toFixed(1)}) ${q.style}`); });
  if (L.flags.some((f) => Math.abs(g.floorY(f.x, f.z, f.y + 0.5) - f.y) > 0.3)) err('flaga w powietrzu');
  const size = LANDS.find((l) => l.def === def).size; if (L.stars.length !== size) err(`gwiazd ${L.stars.length}, a w spisie ${size}`);
  for (const k of ['signs', 'npcs', 'deco', 'trees', 'enemies', 'coins', 'stars', 'powers', 'buttons']) for (const o of L[k]) if (o.y < -50) err(`${k} w przepaści (${o.x}, ${o.z})`);
  for (const e of L.enemies) for (const q of [-1, 0, 1]) if (Math.abs(g.floorY(e.x + e.vx * q, e.z + e.vz * q, e.y + 1.2) - e.y) > 1.6 || (L.waterY !== null && g.floorY(e.x + e.vx * q, e.z + e.vz * q, e.y + 1.2) < L.waterY)) err(`${e.kind} (${e.x},${e.z}) chodzi w powietrzu albo w wodzie`);
  const main = targets.filter((t) => !t.need); let r = explore(g, [[p0, 0]], main), again = main.filter((t) => !t.ok); if (more.length && again.length) { const r2 = explore(g, [[p0, 0]], main); r.runs += r2.runs; }
  for (const f of ['zaba', 'pszczola']) { const need = targets.filter((t) => t.need === f); if (!need.length) continue; const st = L.enemies.filter((e) => e.kind === f).map((e) => { const p = clone(p0); Object.assign(p, { x: e.x, y: g.floorY(e.x, e.z, e.y + 1), z: e.z, form: f, beeY: e.y, ground: { type: 'g', dx: 0, dy: 0, dz: 0 } }); return [p, 0]; }); if (!st.length) err('brak stworka ' + f); r.runs += explore(g, st, need, f).runs; }
  const miss = targets.filter((t) => !t.ok), lost = miss.filter((t) => t.kind === 'moneta');
  console.log((def.name + ` (${PART[part]})`).padEnd(28), Date.now() > END ? 'PRZERWANO' : '', `gwiazd ${L.stars.length}, monet ${L.coins.length}, brył ${L.solids.length}, ścian do wspinania ${L.climbs.length}, wrogów ${L.enemies.length}; miejsc ${r.nodes}, prób ${r.runs}, ${((Date.now() - T0) / 1000).toFixed(0)}s`, miss.length ? `NIEOSIĄGALNE ${miss.length}` : 'OK');
  for (const m of miss) err(`nieosiągalne: ${m.kind} ${m.name || ''} (${m.x.toFixed(1)}, ${m.y.toFixed(1)}, ${m.z.toFixed(1)})`); void lost;
  // losowe wciskanie wszystkiego nie psuje gry
  for (let seed = 1; seed <= 3 && !room; seed++) {
    const R = rng(seed), w = new World(def); let a = 0, c = 0, air = 0; for (let i = 0; i < 60 * 60; i++) { if (i % 25 === 0) a = R() * 6.28; w.step([1 / 60, 1 / 30, 1 / 144][seed - 1], { mx: Math.cos(a), mz: Math.sin(a) - 0.2, jump: R() < 0.8, jumpHit: R() < 0.06, shootHit: R() < 0.04, cx: 0, cz: 1 }); w.events.length = 0; const p = w.p; if (!Number.isFinite(p.x + p.y + p.z + p.vx + p.vy)) { err('NaN'); break; } if (w.coins < c) err('utrata monet'); c = w.coins; air = p.mode === 'play' && !p.ground && !p.climb && !p.pole && !p.swim && !p.form ? air + 1 : 0; if (air > 900) { err(`gracz zgubiony ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`); break; } }
  }
}
if (bad.length) { console.log('\nBŁĘDY:\n' + [...new Set(bad)].join('\n')); process.exit(1); }
