// Każdy poziom: poprawne dane, zapas skoku, brak zasłaniania, bot zbiera 3 gwiazdy i dochodzi do mety.
import assert from 'node:assert';
import { LEVELS, HUB, WORLDS } from '../public/js/levels/index.js';
import { build } from '../public/js/level.js';
import { Game } from '../public/js/sim.js';
import { JUMP_H, BOUNCE_H, reach, rng, PH } from '../public/js/const.js';
import { graph, path, under, play } from './bot.js';

console.log(`Skok: wysokość ${JUMP_H.toFixed(2)}, zasięg ${reach(0).toFixed(2)}, trampolina ${BOUNCE_H.toFixed(2)}`);
const only = process.argv[2], bad = [];
const check = (c, m) => { if (!c) bad.push(m); };

const doors = build(HUB).doors.map((d) => d.id); assert.deepEqual([...doors].sort(), LEVELS.map((l) => l.id).sort());
assert(WORLDS.length >= 5 && WORLDS.every((w) => w.levels.length >= 3));

for (const def of [HUB, ...LEVELS]) {
  if (only && def.id !== only) continue;
  const L = build(def), E = graph(L), main = L.parts.filter((p) => p.main), n = def.id;
  // dane w granicach, brak nachodzących na siebie części
  for (const k of ['enemies', 'flags', 'signs', 'doors']) for (const o of L[k]) { const s = under(L, { ...o, y: o.y + 0.1 }); check(s && Math.abs(s.y1 - o.y) < 0.1, `${n}: ${k} poza platformą (część ${o.part?.i}, ${o.kind || ''})`); }
  for (const e of L.enemies) for (const q of [-1, 1]) { const x = e.x + e.vx * q, z = e.z + e.vz * q, s = e.part.solid; check(x > s.x0 + 0.3 && x < s.x1 - 0.3 && z > s.z0 + 0.3 && z < s.z1 - 0.3, `${n}: ${e.kind} wychodzi poza część ${e.part.i}`); }
  for (const a of L.parts) for (const b of L.parts) if (a.i < b.i) { const s = a.solid, q = b.solid, e = 0.02; check(!(s.x0 < q.x1 - e && q.x0 < s.x1 - e && s.z0 < q.z1 - e && q.z0 < s.z1 - e && Math.abs(a.top - b.top) < 6), `${n}: części ${a.i} i ${b.i} nachodzą`); }
  // zapas skoku na głównej drodze
  let worst = 0, len = 0; for (let i = 1; i < main.length; i++) { const e = E.get(main[i - 1].solid).find((q) => q.b === main[i].solid); check(e || path(E, main[i - 1].solid, main[i].solid), `${n}: za daleko z części ${main[i - 1].i} na ${main[i].i}`); worst = Math.max(worst, e?.use || 0); len += main[i].l + main[i].g; }
  // kamera nie wchodzi za wyższe platformy
  for (const p of L.parts) {
    const { yaw = 0, pitch = 0.6, dist = 15 } = p.cam, cx = p.cx - Math.sin(yaw) * Math.cos(pitch) * dist, cz = p.cz + Math.cos(yaw) * Math.cos(pitch) * dist, cy = p.top + 1 + Math.sin(pitch) * dist;
    for (const s of L.solids) if (s !== p.solid && s.part !== p && s.type !== 'gate') for (let k = 0.08; k < 1; k += 0.04) { const x = p.cx + (cx - p.cx) * k, y = p.top + 1 + (cy - p.top - 1) * k, z = p.cz + (cz - p.cz) * k; if (x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1 && z > s.z0 && z < s.z1) { check(false, `${n}: część ${p.i} zasłonięta przez ${s.type} z części ${s.part?.i}`); break; } }
  }
  if (def === HUB) { for (const d of L.doors) check(path(E, L.parts[0].solid, under(L, { ...d, y: d.y + 0.1 })), 'mapa: brak drogi do ' + d.id); continue; }
  check(L.stars.length === 3, `${n}: gwiazd ${L.stars.length}`); check(L.goal && L.flags.length >= 1, `${n}: meta/flagi`);
  let r; try { r = play(def, { log: !!only }); } catch (e) { bad.push(e.message); continue; }
  console.log(n, def.name.padEnd(24), r.ok ? 'OK ' : 'ŹLE', `${r.t.toFixed(0)}s`.padStart(5), 'droga', len.toFixed(0), 'największy odstęp', (worst * 100).toFixed(0) + '% zasięgu', 'monet', L.coins.length, 'wrogów', L.enemies.length, 'upadki', r.ev.fall, 'odbicia', r.ev.knock, r.ok ? '' : r.at);
  check(r.ok, `${n}: bot utknął: ${r.at}`);
}

// Nie da się przegrać: losowe wciskanie wszystkiego nigdy nie psuje gry ani nie zabiera monet
if (!only) for (const def of LEVELS) for (let seed = 1; seed <= 3; seed++) {
  const R = rng(seed), g = new Game(def, { slip: def.theme === 'lod', flag: seed === 3 ? 0 : -1 }); let c = 0, a = 0, gone = 0;
  for (let i = 0; i < 60 * 90; i++) {
    if (i % 20 === 0) a = R() * 6.28; const j = R() < 0.05;
    g.step([1 / 60, 1 / 30, 1 / 144][seed - 1], { mx: Math.cos(a), mz: Math.sin(a) - 0.3, jump: R() < 0.8, jumpHit: j, shootHit: R() < 0.05 }); g.events.length = 0;
    assert(g.coins >= c, 'utrata monet'); c = g.coins; assert(Number.isFinite(g.p.x + g.p.y + g.p.z), 'NaN');
    gone = g.p.mode === 'play' && !g.p.ground ? gone + 1 : 0; assert(gone < 1200, def.id + ' gracz zgubiony w powietrzu');
  }
}
void PH;
if (bad.length) { console.log('\nBŁĘDY:\n' + [...new Set(bad)].join('\n')); process.exit(1); }
console.log('Wszystko OK');
