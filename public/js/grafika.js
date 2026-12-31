// Autokonfiguracja grafiki. Gdy karta graficzna nie wytrzyma (utrata WebGL, brak pamięci, nagłe zamknięcie karty przy starcie),
// gra zapamiętuje to i następnym razem startuje lżej, aż do wersji klasycznej. Po awariach przeglądarka na jakiś czas blokuje 3D dla strony:
// wtedy spokojnie czekamy, zamiast w kółko przeładowywać.
import { makeStore } from './store.js';
import { touch } from './input.js';
// tex: rozmiar faktur, h: najwyższa rozdzielczość, q: tor obrazu (post.js), rt: raytracing od razu, aa: wygładzanie płótna
export const LEVELS = [
  { name: 'Niska', tex: 256, h: 720, q: 0, rt: false, aa: false },
  { name: 'Średnia', tex: 512, h: 900, q: 1, rt: false, aa: false },
  { name: 'Wysoka', tex: 512, h: 1080, q: 2, rt: false, aa: true },
  { name: 'Najwyższa', tex: 1024, h: 1440, q: 2, rt: true, aa: true },
];
const START = touch ? 1 : 2;
export const conf = { lvl: null, rt: false, boot: false, n: 0, at: 0 }; // rt: raytracing włączony ręcznie, boot: start w toku, n i at: ile awarii pod rząd i kiedy ostatnia
export const storeConf = makeStore('platformowka3d.gpu', 'platformowka3dgpu', conf);
if (!Number.isInteger(conf.lvl) || conf.lvl < -1 || conf.lvl >= LEVELS.length) conf.lvl = START;
const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (t) => { if (location.pathname.includes('/gry/')) fetch('/log?grafika-' + encodeURIComponent(t), { keepalive: true, cache: 'no-store' }).catch(() => {}); }; // ślad w dzienniku własnego serwera
function lower(why) { // najpierw sam raytracing, potem cały poziom; -1 = wersja klasyczna
  if (conf.rt) conf.rt = false; else if (conf.lvl > -1) conf.lvl--;
  conf.n = Date.now() - conf.at < 300000 ? conf.n + 1 : 1; conf.at = Date.now(); conf.boot = false; storeConf(); log(`awaria-${why}-teraz${conf.lvl}-nr${conf.n}`);
}
if (conf.boot) lower('start'); // poprzedni start urwał się bez słowa
export const level = () => LEVELS[Math.max(0, conf.lvl)];
export const classicOnly = () => conf.lvl < 0;

export function screen(text, small = '') { let e = $('load'); if (!e) { e = document.createElement('div'); e.id = 'load'; document.body.append(e); } e.innerHTML = `<div style="text-align:center">🦊 ${text}<br><small style="font-size:.55em">${small}</small></div>`; }
let dying = false; export const failed = () => dying;
export function fail(why) {
  if (dying || gone) return; dying = true; lower(why); screen('Dopasowuję grafikę…', 'Zaraz wracamy do gry');
  setTimeout(() => location.reload(), Math.min(30000, 1500 * 2 ** (conf.n - 1)));
}

// wszystko, co strona utworzyła w pamięci karty: oddajemy przy wyjściu, bo sama przeglądarka zwalnia to dopiero po czasie i kolejny start się nie mieści
let gone = false; const KIND = ['Texture', 'Buffer', 'Renderbuffer', 'Framebuffer'];
function track(gl, canvas) {
  const sets = KIND.map((k) => { const s = new Set(), mk = gl['create' + k].bind(gl), rm = gl['delete' + k].bind(gl); gl['create' + k] = () => { const o = mk(); if (o) s.add(o); return o; }; gl['delete' + k] = (o) => { s.delete(o); rm(o); }; return [s, rm]; });
  addEventListener('pagehide', () => { if (gone) return; gone = true; if (conf.boot && performance.now() < 20000) { conf.boot = false; storeConf(); } for (const [s, rm] of sets) { for (const o of s) rm(o); s.clear(); } canvas.width = canvas.height = 1; gl.flush(); });
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
}
export async function context(canvas, aa, leave) {
  const t0 = performance.now(); let gl = null, k = 0;
  for (;;) {
    const lite = k > 0; try { gl = canvas.getContext('webgl2', { antialias: aa && !lite, alpha: false, stencil: false, depth: true, powerPreference: lite ? 'default' : 'high-performance' }); } catch { gl = null; }
    if (gl && !gl.isContextLost()) break;
    if (!k++) log('brak3d-poziom' + conf.lvl); const s = (performance.now() - t0) / 1000;
    screen('Czekam na grafikę…', s < 150 ? 'Przeglądarka robi krótką przerwę. Gra ruszy sama, może to potrwać 2–3 minuty.' : 'To trwa za długo. Zamknij całkiem przeglądarkę Edge i otwórz ją jeszcze raz.');
    for (let i = 0; i < 40; i++) { await wait(100); try { if ([...navigator.getGamepads()].some((p) => p?.buttons[1]?.pressed)) { leave(); return new Promise(() => {}); } } catch { /* bez pada */ } }
  }
  if (k) { screen('Ładowanie…'); log('3d-wrocilo-po-' + Math.round((performance.now() - t0) / 1000) + 's'); }
  track(gl, canvas); conf.boot = true; storeConf();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('utrata'); });
  return gl;
}
export function watch(r) { // błędy shaderów też obniżają poziom
  const gl = r.getContext(), d = gl.getExtension('WEBGL_debug_renderer_info'); log(`start-poziom${conf.lvl}-${d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?'}`);
  r.debug.onShaderError = (g, p, vs, fs) => { if (g.isContextLost()) return; console.error('Shader:', g.getProgramInfoLog(p), g.getShaderInfoLog(vs), g.getShaderInfoLog(fs)); fail('shader'); };
}
// gra ruszyła: po 20 s widocznego działania start uznajemy za udany
export function started(r) {
  setTimeout(() => { if (!gone && !dying && r.getContext().getError() === 0x0505) fail('pamiec'); }, 1500);
  let left = 20; const t = setInterval(() => { if (gone || dying) return clearInterval(t); if (!document.hidden && --left <= 0) { clearInterval(t); conf.boot = false; storeConf(); } }, 1000);
}
// czeka, aż karta skończy zleconą pracę: długa kolejka przy starcie potrafi ją przewrócić
export async function drained(gl) { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (!s) return; for (let i = 0; i < 2000 && !gl.isContextLost(); i++) { const x = gl.clientWaitSync(s, 0, 0); if (x !== gl.TIMEOUT_EXPIRED) break; await wait(4); } gl.deleteSync(s); }
export function cycle() { conf.lvl = (Math.max(0, conf.lvl) + 1) % LEVELS.length; conf.rt = false; conf.n = 0; storeConf(); }
export function unclassic() { if (conf.lvl < 0) { conf.lvl = 0; storeConf(); } }
