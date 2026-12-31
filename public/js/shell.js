// Wspólna powłoka obu wersji: renderer, pełny ekran, wyjście ze strony, zmiana wersji.
import { Engine } from './engine.js';
import { save, store } from './save.js';
import { unlock } from './audio.js';
import { level, context, watch, unclassic } from './grafika.js';
const $ = (id) => document.getElementById(id);
export const shell = { started: false }; // true, gdy gracz wybrał już wersję na ekranie tytułowym
const here = () => location.href.split(/[?#]/)[0];
// czeka na kartę graficzną, także gdy przeglądarka chwilowo jej odmawia
const aa0 = save.aa && level().aa;
export const eng = new Engine($('c'), save.res, aa0, await context($('c'), aa0, () => leave())); watch(eng.r);
// zapamiętaj rozdzielczość; gdy sprzęt jest bardzo słaby, następnym razem wyłącz wygładzanie
eng.onchange = (h) => { save.res = Math.min(h, 1080); store(); }; eng.onweak = () => { if (save.aa) { save.aa = false; store(); } };
// Strona główna otwiera gry w ramce i czeka na 'wyjscie'; gra otwarta bezpośrednio wraca zwykłym linkiem do ../../index.html
// Na GitHub Pages nie ma listy gier: menu nie pokazuje wtedy wyjścia, chyba że grę osadziła w ramce inna strona
export const hasExit = window.parent !== window || !location.hostname.endsWith('.github.io');
export function leave() { if (!hasExit) location.reload(); else if (window.parent !== window) window.parent.postMessage('wyjscie', location.origin); else location.href = new URL('../../index.html', here()).href; }
export function chooseVersion() { unclassic(); $('fade').classList.add('on'); setTimeout(() => location.replace(here()), 250); }
const topDoc = () => { try { return window.top.document; } catch { return document; } }; // w ramce: pełny ekran całej strony
export async function fullscreen() { try { const d = topDoc(); if (!d.fullscreenElement) await d.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* przeglądarka nie pozwala: gramy w oknie */ } }
addEventListener('pointerup', () => { unlock(); fullscreen(); });
// B w Edge oznacza "wstecz": nie wychodź z gry
let armed = false; export function arm() { if (armed) return; armed = true; try { history.pushState(1, ''); } catch { /* nieważne */ } } // dopiero po naciśnięciu, inaczej przeglądarka pomija wpis
addEventListener('popstate', () => { armed = false; }); addEventListener('pointerup', arm); addEventListener('keydown', arm);
if (!window.isSecureContext && !navigator.getGamepads) { const h = $('https'); h.href = 'https://' + location.host + location.pathname; h.style.display = 'block'; }
