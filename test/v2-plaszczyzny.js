// Szuka migotania (z-fighting): dwie widoczne płaszczyzny w tym samym miejscu. Użycie: node test/v2-plaszczyzny.js [-v]
import { buildWorld, visible, samples, touching, clash, clashGround } from '../public/js/v2/build.js'; import { LANDS } from '../public/js/v2/krainy/index.js'; 
const V = process.argv.includes('-v'); let all = 0;
for (const { def } of LANDS) {
  const L = buildWorld(def), S = L.solids.filter(visible), out = { teren: [], wierzch: [], bok: [] };
  S.forEach((s, i) => {
    const pts = samples(s); if (clashGround(L, s, pts, s.vy)) out.teren.push([s]);
    for (const q of S.slice(0, i)) if (touching(s, q)) {
      if (clash(s, q, pts, s.vy)) out.wierzch.push([s, q]);
      if (!s.r && !q.r && s.a === undefined && q.a === undefined && Math.min(s.y1, q.y1) - Math.max(s.y0, q.y0) > 0.3) { // boki w jednej płaszczyźnie
        const fw = (a) => [[a.s, a.c, a.hz, a.hx], [-a.s, -a.c, a.hz, a.hx], [a.c, -a.s, a.hx, a.hz], [-a.c, a.s, a.hx, a.hz]]; for (const [nx, nz, d, w] of fw(s)) for (const [mx, mz, e, u] of fw(q)) if (nx * mx + nz * mz > 0.99 && Math.abs(nx * (s.x - q.x) + nz * (s.z - q.z) + d - e) < 0.03 && Math.abs(nz * (s.x - q.x) - nx * (s.z - q.z)) < w + u - 0.2) out.bok.push([s, q]);
      }
    }
  });
  const n = Object.values(out).reduce((a, b) => a + b.length, 0); all += n; console.log(def.id.padEnd(8), Object.entries(out).map(([k, a]) => `${k} ${a.length}`).join(', '));
  if (V) for (const [k, a] of Object.entries(out)) for (const o of a) console.log('  ', k, o.map((q) => `${q.style}(${q.x.toFixed(1)},${q.z.toFixed(1)}) y${q.y1.toFixed(2)}`).join(' + '));
}
if (all) { console.log('Nakładających się płaszczyzn:', all); process.exit(1); } console.log('Płaszczyzny OK');
