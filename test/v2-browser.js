// Wersja 2 w prawdziwej przeglądarce: wirtualny pad, wybór wersji, krainy, zrzuty w test/shots/. Użycie: node test/v2-browser.js [kraina...]
import { chromium } from 'playwright'; import fs from 'node:fs'; import assert from 'node:assert'; import { server } from './serve.js';
const shots = new URL('./shots/', import.meta.url).pathname; fs.mkdirSync(shots, { recursive: true });
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const URL0 = process.env.ADRES || `http://127.0.0.1:${server.address().port}/`;
const b = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] }), ctx = await b.newContext({ viewport: { width: 640, height: 360 }, ignoreHTTPSErrors: true }), page = await ctx.newPage(), errs = [];
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text())) errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(e.stack)); page.on('response', (r) => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); }); page.on('request', (r) => { if (!r.url().startsWith(new URL(URL0).origin) && !/^(data|blob):/.test(r.url())) errs.push('NA ZEWNĄTRZ ' + r.url()); });
await page.addInitScript(() => { globalThis.FAKTURY = 64; let g; Object.defineProperty(window, '__game', { configurable: true, get: () => g, set: (v) => { g = v; const r = v.eng.r; window.REAL ||= r.render; r.render = () => {}; } }); window.PAD = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [window.PAD, null]; });
const G = (f, a) => page.evaluate(f, a), wait = (t) => page.waitForTimeout(t), draw = (on) => G((on) => { const r = __game.eng.r; window.REAL ||= r.render; r.render = on ? REAL : () => {}; __game.eng.frame = () => {}; }, on); // rysujemy tylko do zrzutów: bez karty graficznej klatka trwa pół sekundy
const shot = async (n) => { await draw(true); await frames(1); await draw(false); await page.screenshot({ path: `${shots}v2-${n}.png`, timeout: 90000 }); };
const btn = (i, v) => G(([i, v]) => { PAD.buttons[i] = { pressed: v, value: +v }; }, [i, v]), frames = (n) => G((n) => new Promise((ok) => { const f = () => (n-- ? requestAnimationFrame(f) : ok()); f(); }), n), tap = async (i) => { await btn(i, true); await frames(3); await btn(i, false); await frames(3); }, stick = (x, y) => G(([x, y]) => { PAD.axes[0] = x; PAD.axes[1] = y; }, [x, y]);
const ready = async () => { await page.waitForFunction(() => window.__game && !document.getElementById('load'), null, { timeout: 100000 }); await draw(false); }, only = process.argv.slice(2);
const pos = () => G(() => { const p = __game.g.p; return { x: p.x, y: p.y, z: p.z, climb: !!p.climb, mode: p.mode }; });

if (!only.length) {
  await page.goto(URL0); await ready(); await frames(20); await shot('tytul'); assert.equal(await G(() => __game.mode), 'title');
  await tap(0); assert.equal(await G(() => __game.mode), 'play'); await frames(5); const a = await pos(); await stick(0, -1); await frames(30); await stick(0, 0); assert((await pos()).z < a.z - 1.5, 'gałka w przód');
  await frames(20); await btn(0, true); await frames(4); assert((await pos()).y > a.y + 0.2, 'skok A'); await btn(0, false); await frames(30); await tap(1); assert(await G(() => !!__game.g.hat), 'rzut czapką B'); await tap(9); assert.equal(await G(() => __game.mode), 'pause'); await shot('menu'); await tap(1); assert.equal(await G(() => __game.mode), 'play');
  // wspinaczka padem po ścianie zamkowej skały
  await G(() => { const c = __game.g.L.climbs[0], p = __game.g.p; Object.assign(p, { x: c.x, z: c.z + 1.2, y: c.y0, vx: 0, vz: 0, vy: 0 }); __game.cam.snap(p, 0); }); await stick(0, -1); await page.waitForFunction(() => __game.g.p.climb, null, { timeout: 15000 }); await frames(15); await shot('wspinaczka'); await page.waitForFunction(() => __game.g.p.ground && __game.g.p.y > 7.9, null, { timeout: 20000 }); await stick(0, 0);
  // menu grafiki: raytracing, smugi i cząsteczki wyłącza się padem i wybór zostaje w zapisie
  await frames(20); await tap(9); assert.equal(await G(() => __game.mode), 'pause'); await frames(20); await G(() => { __game.menu.f = 4; __game.menu.draw(); }); await tap(0); assert.equal(await G(() => __game.menu.mode), 'gfx'); await G(() => { __game.post.q = 2; }); const rt0 = await G(() => __game.post.rt); await tap(0); assert.equal(await G(() => __game.post.rt), !rt0); assert.equal(await G(() => __game.prog.rt), !rt0); await page.screenshot({ path: `${shots}z-menu.png`, timeout: 90000 }); await tap(0); await G(() => { __game.menu.f = 2; }); await tap(0); assert.equal(await G(() => __game.view.fx.on), false); await tap(0); await tap(1); assert.equal(await G(() => __game.menu.mode), 'main'); await tap(1); await frames(6); assert.equal(await G(() => __game.mode), 'play');
  // gwiazda i zapis
  await G(() => { const s = __game.g.L.stars[2]; Object.assign(__game.g.p, { x: s.x, y: s.y - 1, z: s.z, vy: 0, ground: null }); }); await page.waitForFunction(() => __game.prog.stars.laka === 4, null, { timeout: 9000 }); await frames(12); await shot('gwiazda');
  await page.reload(); await ready(); assert.equal(await G(() => __game.prog.stars.laka), 4, 'zapis po odświeżeniu');
  // stara wersja z tego samego ekranu
  await frames(30); await stick(1, 0); await frames(6); await stick(0, 0); await frames(6); assert.match(await G(() => document.querySelector('.card.sel').textContent), /Klasyczna/); await tap(0); await page.waitForFunction(() => !__game.v, null, { timeout: 100000 }); await draw(false); await frames(40); assert.equal(await G(() => __game.mode + __game.def.id), 'playhub'); await shot('klasyczna'); const h = await G(() => __game.g.p.z); await stick(0, -1); await frames(25); await stick(0, 0); assert(await G(() => __game.g.p.z) < h - 1, 'klasyczna: ruch');
  console.log('tytuł, wybór wersji, pad, czapka, menu, wspinaczka, gwiazda, zapis, wersja klasyczna OK');
}
for (const arg of only) { // kraina albo kraina@od: gwiazdy od podanego numeru
  const [id, from] = arg.split('@');
  await page.goto(`${URL0}?debug=1&kraina=${id}`); await ready(); await frames(50); await shot(id + '-start');
  const n = await G(() => { __game.eng.frame = () => {}; return __game.g.L.stars.length; });
  // widok z lotu ptaka
  if (!from) { await G(() => { const g = __game, c = g.cam.cam; g.over = new g.THREE.PerspectiveCamera(50, 16 / 9, 1, 500); g.over.position.set(0, 78, 100); g.over.lookAt(0, 0, 0); void c; });
  const png = await G(() => { const g = __game, f = g.view.scene.fog; g.view.scene.fog.far = 900; REAL.call(g.eng.r, g.view.scene, g.over); f.far = 230; return g.eng.canvas.toDataURL('image/jpeg', 0.8); }); fs.writeFileSync(`${shots}v2-${id}-mapa.jpg`, Buffer.from(png.split(',')[1], 'base64')); }
  let C = 0, T = 0; for (let i = +from || 0; i < n; i++) { await G((i) => { const g = __game.g, s = g.L.stars[i], y = g.floorY(s.x, s.z, s.y); for (const q of g.L.stars) q.hold = q.on; g.L.stars[i].on = false; Object.assign(g.p, { x: s.x, y: y < -100 ? s.y : y, z: s.z, vx: 0, vy: 0, vz: 0, ground: null, mode: 'play' }); __game.cam.snap(g.p, 0); __game.cam.d = 14; }, i); await frames(30); await shot(`${id}-${i + 1}`); const r = await G(() => [__game.eng.r.info.render.calls, __game.eng.r.info.render.triangles]); C = Math.max(C, r[0]); T = Math.max(T, r[1]); }
  console.log(id, 'rysowań', C, 'trójkątów', (T / 1000).toFixed(0) + 'k');
}
await b.close(); server.close(); if (errs.length) { console.log('BŁĘDY:\n' + [...new Set(errs)].slice(0, 10).join('\n')); process.exit(1); } console.log('Konsola czysta');
