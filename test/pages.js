// Gra pod adresem GitHub Pages: obie wersje startują, wszystkie pliki są, a menu nie ma wyjścia do listy gier.
// Bez ADRES pliki idą z dysku (pod tym samym adresem); ADRES=https://aczerwonka.github.io/js_platform_3d/ sprawdza prawdziwą stronę.
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert';
const URL0 = process.env.ADRES || 'https://aczerwonka.github.io/js_platform_3d/', root = path.resolve(import.meta.dirname, '../public'), errs = [];
const b = await chromium.launch(), one = async (q) => {
  const page = await b.newPage({ viewport: { width: 640, height: 360 } }); page.on('pageerror', (e) => errs.push(e.stack));
  page.on('response', (r) => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
  await page.addInitScript(() => { globalThis.FAKTURY = 64; let g; Object.defineProperty(window, '__game', { configurable: true, get: () => g, set: (v) => { g = v; v.eng.r.render = () => {}; v.eng.frame = () => {}; } }); }); // bez rysowania: test nie ma karty graficznej
  if (!process.env.ADRES) await page.route('**/*', (r) => { const u = r.request().url().split(/[?#]/)[0]; if (/^(data|blob):/.test(u)) return r.continue(); const f = path.join(root, u.slice(URL0.length) || 'index.html'); return u.startsWith(URL0) && fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404 }); });
  await page.goto(URL0 + q); await page.waitForFunction(() => window.__game && !document.getElementById('load'), null, { timeout: 90000 });
  const frames = (n) => page.evaluate((n) => new Promise((ok) => { const f = () => (n-- ? requestAnimationFrame(f) : ok()); f(); }), n), mode = () => page.evaluate(() => __game.mode), key = async (k) => { await page.keyboard.down(k); await frames(4); await page.keyboard.up(k); await frames(4); };
  await frames(20); if (await mode() === 'title') await key('Space'); await page.waitForFunction(() => __game.mode === 'play', null, { timeout: 30000 }); await frames(20); await key('Escape'); assert.equal(await mode(), 'pause');
  const t = await page.locator('#pause').innerText(); assert.match(t, /Zmień wersję gry/); assert.doesNotMatch(t, /Wyjście/); console.log('OK', q); await page.close();
};
await Promise.all(['?debug=1&kraina=plaza', '?wersja=1&debug=1&level=1-1'].map(one));
await b.close(); if (errs.length) { console.log('BŁĘDY:\n' + [...new Set(errs)].slice(0, 8).join('\n')); process.exit(1); } console.log('GitHub Pages OK', URL0);
