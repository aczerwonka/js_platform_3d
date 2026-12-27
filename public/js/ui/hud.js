// Nakładka w grze: monety, gwiazdy, moce, podpowiedzi. DOM zmieniamy tylko, gdy coś się zmieniło.
import { POWERS } from '../powerups.js';
import { signUrl } from '../models.js';
const $ = (id) => document.getElementById(id), last = {};
const HINTS = { ruch: 'Idź gałką!', skok: '<em>A</em> Skacz! Trzymaj dłużej = wyżej', strzal: '<em class="b">B</em> Strzelaj bąbelkami', wrog: 'Hop! Skocz na głowę', blok: 'Uderz bloczek od dołu', rura: 'Wskocz do rury', lec: 'Trzymaj <em>A</em> i szybuj', lawa: 'Ciepłe! Przeskocz' };
export const starHtml = (a, cls = '') => a.map((s) => `<span class="st ${s ? 'y' : ''} ${cls}"></span>`).join('');
let tT = 0;
export function toast(icon, text, t = 1.8) { $('toast').innerHTML = `<i>${icon}</i>${text}`; $('toast').className = 'on'; tT = t; }
export function show(id, on) { $(id).classList.toggle('on', on); }
export function hud(dt, g, coins, stars, door) {
  if (tT > 0 && (tT -= dt) <= 0) $('toast').className = '';
  if (last.c !== coins) { last.c = coins; $('coins').textContent = coins; const b = $('coins').parentNode; b.classList.remove('bump'); requestAnimationFrame(() => b.classList.add('bump')); }
  const s = stars ? stars.join('') : ''; if (last.s !== s) { last.s = s; $('stars').innerHTML = stars ? starHtml(stars) : ''; }
  let key = ''; for (const k in g.p.pow) if (g.p.pow[k] > 0) key += k + (g.p.pow[k] === Infinity ? '' : Math.ceil(g.p.pow[k] * 4)) + ',';
  if (last.p !== key) { last.p = key; $('pows').innerHTML = Object.keys(g.p.pow).filter((k) => g.p.pow[k] > 0).map((k) => `<div>${POWERS[k].icon}${g.p.pow[k] === Infinity ? '' : `<u style="transform:scaleX(${g.p.pow[k] / POWERS[k].time})"></u>`}</div>`).join(''); }
  const h = door ? 'd' + door.id : g.sign ? g.sign.kind : ''; if (last.h !== h) { last.h = h; if (h) $('hint').innerHTML = door ? `<em>A</em>${door.name}<span>${starHtml(door.stars)}</span>` : `<img src="${signUrl(h)}" alt=""><span>${HINTS[h]}</span>`; $('hint').classList.toggle('on', !!h); }
}
