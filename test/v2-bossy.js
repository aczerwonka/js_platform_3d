// Prosty bot (biega, skacze, omija kółka) musi pokonać każdego szefa. Sprawdza też, że bez skoków na głowę szef nie przegrywa, a wyjście z areny go resetuje.
import assert from 'node:assert'; import { World } from '../public/js/v2/world.js'; import { LANDS } from '../public/js/v2/krainy/index.js'; import { BX, HP } from '../public/js/v2/bossy.js';
for (const { def } of LANDS) {
  const g = new World(def), p = g.p, b = g.boss2; Object.assign(p, { x: BX, y: 40, z: 9, ground: null, mode: 'play' }); p.safe = { x: BX, y: 40, z: 9 }; let t = 0, knocks = 0, was = false, hits = 0; const seen = new Set();
  while (!b.done && t < 240) {
    let mx = 0, mz = 0, j = false; const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1; seen.add(b.st);
    if (b.vulnerable) { mx = dx / d; mz = dz / d; j = d < 4.6; } else { // krąż z dala od szefa
      const a = Math.atan2(p.z, p.x - BX) + 0.5, q = d < 7 ? 1 : 0; mx = (BX + Math.cos(a) * 10 - p.x) / 6 * (1 - q) - dx / d * q; mz = (Math.sin(a) * 10 - p.z) / 6 * (1 - q) - dz / d * q; if (b.st === 'szarza') { mx = -b.dz; mz = b.dx; if (Math.hypot(p.x + mx * 3 - BX, p.z + mz * 3) > 13) { mx *= -1; mz *= -1; } } }
    for (const h of g.haz) { const e = Math.hypot(p.x - h.x, p.z - h.z) || 1; if (h.k === 'fala' && e - h.r < 2.4 && e - h.r > -0.5) j = true; if (h.k === 'sniezka' && e < 3.4) j = true; if ((h.k === 'piorun' || h.k === 'kula') && !b.vulnerable) { const X = h.tx ?? h.x, Z = h.tz ?? h.z, f = Math.hypot(p.x - X, p.z - Z) || 1; if (f < 2.6) { mx = (p.x - X) / f; mz = (p.z - Z) / f; } } }
    const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } g.step(1 / 60, { mx, mz, jump: j, jumpHit: j && !was, cx: 0, cz: 1 }); was = j && !p.ground; for (const e of g.events) { if (e.t === 'knock') knocks++; if (e.t === 'szefhit') hits++; } g.events.length = 0; t += 1 / 60;
  }
  assert(b.done, `${def.id}: bot nie pokonał szefa (zostało ${b.hp})`); assert.equal(hits, HP); assert(b.s.on, 'gwiazda się pojawia'); console.log(`${b.name.padEnd(22)} pokonany w ${t.toFixed(0)} s, bot oberwał ${knocks} razy, ataki: ${[...seen].filter((s) => b.seq.includes(s)).join(', ')}`);
  const w = new World(def); Object.assign(w.p, { x: BX, y: 40, z: 9, ground: null }); for (let i = 0; i < 60 * 25; i++) { w.step(1 / 60, { mx: 0, mz: 0, cx: 0, cz: 1 }); w.events.length = 0; } assert.equal(w.boss2.hp, HP); assert(w.p.mode !== 'play' || w.p.y > 30); Object.assign(w.p, { x: 0, y: 30, z: 40, mode: 'play', mt: 0 }); w.p.safe = { x: 0, y: 30, z: 40 }; for (let i = 0; i < 60; i++) w.step(1 / 60, { mx: 0, mz: 0, cx: 0, cz: 1 }); assert(!w.boss2.seen, 'reset po wyjściu');
}
console.log('szefowie OK');
