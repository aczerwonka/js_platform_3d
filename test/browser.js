// Wersja klasyczna w prawdziwej przeglądarce (?wersja=1): wszystkie poziomy, wirtualny pad Xbox, menu, zapis, brak błędów w konsoli i żądań na zewnątrz.
// Wymaga: npm i, npx playwright install chromium. Zrzuty: test/shots/   Części do puszczenia równolegle: node test/browser.js podstawa | technika | 1/6 ... 6/6
import { chromium } from 'playwright'; import fs from 'node:fs'; import assert from 'node:assert'; import { server } from './serve.js';
const shots = new URL('./shots/', import.meta.url).pathname; fs.mkdirSync(shots, { recursive: true });
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const URL0 = `http://127.0.0.1:${server.address().port}/`;
const START = URL0 + '?wersja=1', part = process.argv[2] || '', only = part.includes('/') ? part.split('/').map(Number) : null;
const b = await chromium.launch({ headless: true, args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu'] : [] });
const page = await b.newPage({ viewport: { width: 640, height: 360 } }), errs = [];
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text())) errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(e.stack)); page.on('requestfailed', (r) => errs.push('żądanie: ' + r.url()));
page.on('response', (r) => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
page.on('request', (r) => { if (!r.url().startsWith(URL0) && !/^(data|blob):/.test(r.url())) errs.push('ŻĄDANIE NA ZEWNĄTRZ ' + r.url()); });
await page.addInitScript(() => { globalThis.FAKTURY = 64; let g; Object.defineProperty(window, "__game", { configurable: true, get: () => g, set: (v) => { g = v; if (v.v === 2) v.eng.r.render = () => {}; } }); window.PAD = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [window.PAD, null]; });
const G = (f, a) => page.evaluate(f, a), wait = (t) => page.waitForTimeout(t);
const tap = async (i) => { await G((i) => { PAD.buttons[i] = { pressed: true, value: 1 }; }, i); await wait(90); await G((i) => { PAD.buttons[i] = { pressed: false, value: 0 }; }, i); await wait(90); };
const stick = (x, y) => G(([x, y]) => { PAD.axes[0] = x; PAD.axes[1] = y; }, [x, y]), nudge = async (x, y) => { await stick(x, y); await wait(90); await stick(0, 0); await wait(90); };
// bez karty graficznej klatka trwa pół sekundy, więc rysujemy tylko do zrzutów
const draw = (on, f = page) => f.evaluate((on) => { const r = __game.eng.r; window.REAL ||= r.render; r.render = on ? REAL : () => {}; }, on), frames2 = () => G(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
const shot = async (n) => { await draw(true); await frames2(); await page.screenshot({ path: shots + n + '.png' }); await draw(false); }, mode = () => G(() => __game.mode), st = () => G(() => ({ x: __game.g.p.x, y: __game.g.p.y, z: __game.g.p.z, id: __game.def.id, paused: __game.mode }));

await page.goto(START); await page.waitForFunction(() => window.__game); await draw(false); await wait(600); await shot('00-tytul'); assert.equal(await mode(), 'title');
await tap(0); assert.equal(await mode(), 'play'); await wait(500); await shot('01-mapa');
if (!part || part === 'podstawa') {
const s0 = await st(); await stick(0, -1); await wait(500); await stick(0, 0); const s1 = await st(); assert(s1.z < s0.z - 1.5, 'gałka w przód'); await stick(0.12, 0.1); await wait(300); const s2 = await st(); await wait(300); assert(Math.abs((await st()).x - s2.x) < 0.05, 'martwa strefa'); await stick(0, 0);
await tap(0); assert(await G(() => __game.g.p.vy > 0 || !__game.g.p.ground), 'skok'); for (const i of [2, 3, 4, 5, 6, 7, 8, 12, 13]) await tap(i); assert.equal(await mode(), 'play');
console.log('tytuł, mapa, sterowanie OK');
// wejście bramą do 1-1
await G(() => { const d = __game.g.L.doors[0]; Object.assign(__game.g.p, { x: d.x, y: d.y, z: d.z + 1 }); }); await wait(300); await shot('02-brama'); await tap(0); await wait(900); assert.equal((await st()).id, '1-1');
// menu
await tap(9); assert.equal(await mode(), 'pause'); await shot('03-menu'); const z0 = (await st()).z; await stick(0, -1); await wait(200); assert.equal((await st()).z, z0, 'pauza zatrzymuje'); await stick(0, 0); await wait(100);
await G(() => { __game.menu.f = 0; __game.menu.draw(); }); await nudge(0, 1); await nudge(0, 1); const v = await G(() => __game.save.music); await nudge(-1, 0); await nudge(-1, 0); assert.equal(await G(() => __game.save.music), v - 2, 'głośność');
await nudge(0, -1); await tap(0); await shot('04-swiaty'); await nudge(1, 0); await tap(0); assert.equal(await mode(), 'pause', 'zamknięty świat'); await tap(1); await tap(9); assert.equal(await mode(), 'play');
// strzał, upadek, powrót
await tap(1); const c0 = await G(() => __game.save.coins); await G(() => { Object.assign(__game.g.p, { x: 30, y: 0 }); }); await wait(700); await shot('05-upadek'); await wait(1700); const back = await st(); assert(Math.abs(back.x) < 8 && back.y > -0.5, 'powrót po upadku'); assert((await G(() => __game.save.coins)) >= c0);
// meta
await G(() => { const l = __game.g.L.goal; Object.assign(__game.g.p, { x: l.x, y: l.y + 0.5, z: l.z + 3 }); __game.g.p.safe = { x: l.x, y: l.y, z: l.z + 3 }; }); await stick(0, -1); await wait(600); await stick(0, 0); await wait(1500); await shot('06-meta'); await wait(2200); assert.equal(await mode(), 'won'); await shot('07-wygrana'); await nudge(1, 0); await tap(0); await wait(900); assert.equal((await st()).id, 'hub'); assert.equal(await G(() => JSON.parse(localStorage['platformowka3d.save']).done['1-1']), 1); await shot('08-mapa-flaga');
console.log('menu, upadek, meta, zapis OK');
// zapis w ciasteczku: wraca po odświeżeniu, stary zapis z localStorage przechodzi, pełny zapis mieści się w limicie 4 KB
const cook = () => G(() => { const c = document.cookie.split('; ').find((x) => x.startsWith('platformowka3d=')); return c ? JSON.parse(decodeURIComponent(c.slice(15))) : null; }), reload = async (f) => { await page.goto(URL0 + 'game.json'); if (f) await G(f); await page.goto(START); await page.waitForFunction(() => window.__game); await draw(false); await wait(300); };
const C0 = (await cook()).coins; assert.equal((await cook()).done['1-1'], 1);
await reload(() => localStorage.clear()); assert.equal(await G(() => __game.save.done['1-1']), 1, 'odczyt z samego ciasteczka'); assert.equal(await G(() => __game.save.coins), C0);
await reload(() => { localStorage['platformowka3d.save'] = JSON.stringify({ ...JSON.parse(localStorage['platformowka3d.save']), coins: 321 }); document.cookie = 'platformowka3d=; Max-Age=0; Path=/'; }); assert.equal(await G(() => __game.save.coins), 321, 'migracja'); assert.equal(await G(() => __game.save.done['1-1']), 1); await tap(0); assert.equal((await cook()).coins, 321);
await reload(() => { document.cookie = 'platformowka3d=%7Bzepsute; Path=/'; }); assert.equal(await G(() => __game.save.coins), 321, 'uszkodzone ciasteczko'); await tap(0);
const size = await G(() => { const s = structuredClone(__game.save); for (const l of __game.LEVELS) { s.done[l.id] = 1; s.stars[l.id] = [1, 1, 1]; } return encodeURIComponent(JSON.stringify({ ...s, coins: 999999, cp: { id: '6-3', i: 2 } })).length; }); assert(size < 3500); console.log('ciasteczko OK, pełny zapis', size, 'B');
// odłączenie pada
await G(() => { window.P2 = PAD; navigator.getGamepads = () => [null]; }); await wait(200); assert.equal(await mode(), 'pause'); await shot('09-brak-pada'); await G(() => { navigator.getGamepads = () => [P2]; }); await wait(200); await tap(1); assert.equal(await mode(), 'play');
}
if (!part || only) {
// wszystkie poziomy: 2 s biegu i skoków, zrzut z początku i środka
const ids = (await G(() => __game.LEVELS.map((l) => l.id))).filter((_, i) => !only || i % only[1] === only[0] - 1); let maxC = 0, maxT = 0;
for (const id of ids) {
  await G((id) => __game.enter(id, true), id); await page.waitForFunction((id) => __game.def.id === id && !document.getElementById('fade').classList.contains('on'), id); await wait(500); await shot(id + 'a');
  await stick(0.3, -1); for (let i = 0; i < 3; i++) { await tap(0); await tap(1); await wait(300); } await stick(0, 0);
  const n = await G(() => __game.g.L.parts.filter((p) => p.main).length);
  for (const k of [0.35, 0.7]) {
    await G((k) => { const ps = __game.g.L.parts.filter((p) => p.main && p.t === 'g'), q = ps[Math.floor(ps.length * k)]; Object.assign(__game.g.p, { x: q.cx, y: q.top, z: q.cz + q.hz * 0.4, vx: 0, vy: 0, vz: 0, mode: 'play' }); __game.g.p.safe = { x: q.cx, y: q.top, z: q.cz, part: q }; __game.cam.snap(__game.g.p, q); }, k); await wait(450); await shot(id + (k < 0.5 ? 'b' : 'c'));
    const r = await G(() => ({ c: __game.eng.r.info.render.calls, t: __game.eng.r.info.render.triangles })); maxC = Math.max(maxC, r.c); maxT = Math.max(maxT, r.t);
  }
  assert(n > 8);
}
console.log(`${ids.length} poziomów OK, najwięcej wywołań rysowania ${maxC}, trójkątów ${(maxT / 1000).toFixed(0)}k`);
}
if (!part || part === 'technika') {
const mem = []; for (const id of ['1-1', '5-1', '1-1', '5-1', '1-1', '5-1']) { await G((id) => __game.enter(id, true), id); await wait(800); mem.push(await G(() => __game.eng.r.info.memory.geometries)); } assert(mem[5] <= mem[1] + 6, 'wyciek geometrii ' + mem); console.log('pamięć geometrii po przeładowaniach', mem.join(' '));
// dynamiczna rozdzielczość na ekranie 4K (sztuczne czasy klatek)
await G(() => document.exitFullscreen().catch(() => {})); await wait(300); await page.setViewportSize({ width: 3840, height: 2160 }); await wait(300);
const res = await G(() => { const e = __game.eng, out = [], run = (ms, n) => { for (let i = 0; i < n; i++) e.frame(ms / 1000); out.push(e.canvas.height); }; e.n = e.sum = e.bad = e.good = e.skip = e.before = 0; e.up = false; e.wait = 6; e.set(3); out.push(e.canvas.height); run(24, 90 * 12); run(16.6, 90 * 80); return out; });
const r30 = await G(() => { const e = __game.eng; e.n = e.sum = e.bad = e.good = e.skip = e.before = 0; e.up = false; e.set(3); for (let i = 0; i < 90 * 14; i++) e.frame(0.0333); const h = [e.canvas.height, e.cap30]; e.cap30 = false; e.set(3); return h; });
console.log('rozdzielczość: start, wolno, szybko', res.join(' '), '| ekran 30 Hz', r30.join(' ')); assert(res[0] === 1080 && res[1] === 720 && res[2] >= 1440 && r30[0] === 1080); await page.setViewportSize({ width: 640, height: 360 }); await wait(200);
await tap(9); await G(() => { __game.menu.f = 6; __game.menu.draw(); }); const nav = page.waitForNavigation(); await tap(0).catch(() => {}); await nav; assert(page.url().endsWith('/index.html'), 'wyjście ' + page.url()); console.log('wyjście OK ->', page.url()); await page.waitForFunction(() => window.__game); // w teście ../../index.html to znów gra: niech się doładuje
// tak otwiera gry strona główna: w ramce, wyjście przez postMessage
await page.goto(URL0 + 'game.json'); await G(() => { window.got = []; addEventListener('message', (e) => got.push([e.data, e.origin === location.origin])); const f = document.createElement('iframe'); f.allow = 'gamepad; fullscreen; autoplay'; f.src = '/index.html?wersja=1'; f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0'; document.body.append(f); });
const fr = page.frames()[1] || await page.waitForEvent('frameattached'); await fr.waitForFunction(() => window.__game); await draw(false, fr); await wait(400); const ft = async (i) => { for (const v of [true, false]) { await fr.evaluate(([i, v]) => { PAD.buttons[i] = { pressed: v, value: +v }; }, [i, v]); await wait(90); } };
await ft(0); await ft(9); assert.equal(await fr.evaluate(() => __game.mode), 'pause'); await fr.evaluate(() => { __game.menu.f = 6; __game.menu.draw(); }); await ft(0); await wait(500); assert.deepEqual(await G(() => got), [['wyjscie', true]]); console.log('wyjście z ramki OK');
}
await b.close(); server.close();
if (errs.length) { console.log('BŁĘDY:\n' + [...new Set(errs)].slice(0, 12).join('\n')); process.exit(1); }
console.log('Konsola czysta, zero żądań na zewnątrz');
