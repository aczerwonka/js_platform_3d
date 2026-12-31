// Ile kosztuje klatka na telefonie: czas karty graficznej i procesora, rysowania i trójkąty w stałych miejscach krain.
// Z WZOR=katalog innej wersji gry (np. git worktree add ../stara main; WZOR=../stara/public) obie działają obok siebie: klatki mierzone są na przemian
// (karta zmienia taktowanie, więc liczy się stosunek), a obrazy porównywane piksel w piksel, bo czas i losowość są ustalone.
// node test/wydajnosc.js [kraina...]   POZIOM=0..3 (domyślnie 1, jak na telefonie)   ZRZUTY=katalog na obrazy   Potrzebna prawdziwa karta graficzna.
import { chromium } from 'playwright'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const mime = { html: 'text/html', js: 'application/javascript', css: 'text/css', json: 'application/json' }, out = process.env.ZRZUTY, lvl = +(process.env.POZIOM ?? 1), errs = [];
// identyfikatory three.js mają własną losowość, żeby liczba utworzonych obiektów nie przestawiała świata
const serve = async (root) => { const s = http.createServer((q, r) => { const f = path.join(root, path.normalize(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': mime[f.split('.').pop()] || 'text/plain' }); r.end(!e && f.includes('three.core') ? d.toString().replaceAll('Math.random()', '__los()') : d); }); }); await new Promise((r) => s.listen(0, '127.0.0.1', r)); return s; };
const dirs = [path.join(import.meta.dirname, '../public'), ...(process.env.WZOR ? [process.env.WZOR] : [])], srv = await Promise.all(dirs.map((d) => serve(path.resolve(d))));
const b = await chromium.launch({ channel: 'chromium', args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'] });
const open = async (s, id) => {
  const ctx = await b.newContext({ viewport: { width: 892, height: 412 }, deviceScaleFactor: 2.625, hasTouch: true, isMobile: true }), page = await ctx.newPage(); page.on('pageerror', (e) => errs.push(e.stack)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.addInitScript((lvl) => { const gen = (s) => [() => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, (v) => { s = v; }]; [Math.random, window.reseed] = gen(12345); [window.__los] = gen(99); localStorage.setItem('platformowka3d.gpu', JSON.stringify({ lvl, rt: lvl > 2, boot: false, n: 0, at: 0 })); }, lvl);
  await page.goto(`http://127.0.0.1:${s.address().port}/?debug=1&kraina=${id}`); await page.waitForFunction(() => window.__game && !document.getElementById('load'), null, { timeout: 40000 }).catch((e) => { console.log([...errs].join('\n').slice(0, 3000)); throw e; });
  await page.evaluate((lvl) => {
    const G = __game, e = G.eng, r = e.r, gl = r.getContext(), T = gl.getExtension('EXT_disjoint_timer_query_webgl2'), v = G.view, g = G.g, p = g.p; e.frame = () => {}; e.onchange = null; e.set([0, 2, 3, 5][lvl]); G.post.q = Math.min(lvl, 2); window.requestAnimationFrame = () => 0; r.info.autoReset = false;
    window.place = (at) => {
      reseed(777); G.post.frame = 0; G.post.fresh = true; v.fr = 0; v.t = 5; v.fx.u.t.value = 5; v.fx.i = 0; for (const q of v.fx.q) q.l = 0;
      if (at !== 'start') { const s = g.L.stars[at], y = g.floorY(s.x, s.z, s.y); Object.assign(p, { x: s.x + 1, y: y < -100 ? s.y : y, z: s.z + 1, vx: 0, vy: 0, vz: 0, ground: null }); } G.cam.shake = 0; G.cam.veil = 0; G.cam.snap(p, 0.6);
      for (let i = 0; i < 24; i++) { G.cam.update(g, 1 / 60); v.veil = G.cam.veil; v.update(1 / 60, G.cam.cam); if (i > 15) G.post.render(v, G.cam.cam); }
    };
    window.sample = async (k) => { // dwie klatki, bo cień odświeża się co drugą
      gl.finish(); r.info.reset(); const q = T && gl.createQuery(); if (q) gl.beginQuery(T.TIME_ELAPSED_EXT, q); const t = performance.now(); for (let i = 0; i < k; i++) { v.update(1e-6, G.cam.cam); G.post.render(v, G.cam.cam); } const js = (performance.now() - t) / k; let gpu = 0;
      if (q) { gl.endQuery(T.TIME_ELAPSED_EXT); gl.flush(); while (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) await new Promise((ok) => setTimeout(ok, 2)); gpu = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6 / k; gl.deleteQuery(q); } return { gpu, js, calls: r.info.render.calls / k, tri: r.info.render.triangles / k / 1000 };
    };
    window.picture = () => { G.post.render(v, G.cam.cam); return e.canvas.toDataURL('image/png'); };
  }, lvl); return page;
};
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], lands = process.argv.slice(2), all = []; if (out) fs.mkdirSync(out, { recursive: true });
for (const id of lands.length ? lands : ['laka', 'plaza', 'lod', 'cukier', 'chmury', 'wulkan']) {
  const pages = []; for (const s of srv) pages.push(await open(s, id)); const n = await pages[0].evaluate(() => __game.g.L.stars.length);
  for (const at of ['start', 1, Math.floor(n / 2), n - 2]) {
    const R = pages.map(() => []); for (const p of pages) await p.evaluate((at) => place(at), at); for (let i = 0; i < 7; i++) for (const [k, p] of pages.entries()) R[k].push(await p.evaluate(() => sample(2)));
    const M = R.map((l) => Object.fromEntries(['gpu', 'js', 'calls', 'tri'].map((k) => [k, med(l.map((x) => x[k]))]))), f = (k, d = 1) => M.map((m) => m[k].toFixed(d)).reverse().join(' -> '); let s = `${id}-${at}`.padEnd(13) + `GPU ${f('gpu')} ms  JS ${f('js')} ms  rysowań ${f('calls', 0)}  trójk. ${f('tri', 0)}k`;
    const img = []; for (const p of pages) img.push(await p.evaluate(() => picture())); if (out) img.forEach((x, k) => fs.writeFileSync(path.join(out, `${id}-${at}${k ? '-wzor' : ''}.png`), Buffer.from(x.split(',')[1], 'base64')));
    if (pages[1]) { M[0].rg = med(R[0].map((x, i) => x.gpu / R[1][i].gpu)); M[0].rj = med(R[0].map((x, i) => x.js / R[1][i].js)); const d = await pages[0].evaluate(async ([a, b]) => { const px = async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; }, A = await px(a), B = await px(b); let s = 0, big = 0; for (let i = 0; i < A.length; i += 4) { const e = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); s += e; if (e > 12) big++; } return [s / (A.length / 4), big / (A.length / 4) * 100]; }, img); s += `  | GPU ${(M[0].rg * 100).toFixed(0)}% JS ${(M[0].rj * 100).toFixed(0)}% | obraz: różnica śr. ${d[0].toFixed(3)}/255, innych pikseli ${d[1].toFixed(3)}%`; }
    all.push(M[0]); console.log(s);
  }
  for (const p of pages) await p.context().close();
}
const avg = (k) => all.reduce((a, m) => a + m[k], 0) / all.length; console.log(`ŚREDNIO GPU ${avg('gpu').toFixed(1)} ms  JS ${avg('js').toFixed(1)} ms` + (srv[1] ? `  wobec wzoru: GPU ${(avg('rg') * 100).toFixed(0)}%  JS ${(avg('rj') * 100).toFixed(0)}%` : ''));
await b.close(); srv.forEach((s) => s.close()); if (errs.length) { console.log('BŁĘDY:\n' + [...new Set(errs)].slice(0, 6).join('\n')); process.exit(1); }
