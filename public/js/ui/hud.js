// Nakładka w grze: monety, gwiazdy, moce, podpowiedzi. DOM zmieniamy tylko, gdy coś się zmieniło.
import { POWERS } from '../powerups.js';
import { signUrl } from '../models.js';
const $ = (id) => document.getElementById(id), last = {};
const HINTS = { szef: 'Arena szefa krainy! Odważysz się?', wiatr: 'Wejdź w wiatr, uniesie cię!', armata: 'Wskocz do armaty. Bum!', slisko: 'Ślisko! Hamuj wcześniej', klocki: 'Skok <em>A</em> zamienia klocki', ksiezyc: 'Tu jesteś lekki! Skacz daleko', lawagora: 'Lawa rośnie. W górę!', gejzer: 'Poczekaj na gejzer', ruch: 'Idź gałką!', skok: '<em>A</em> Skacz! Trzymaj dłużej = wyżej', strzal: '<em class="b">B</em> Strzelaj bąbelkami', wrog: 'Hop! Skocz na głowę', blok: 'Uderz bloczek od dołu', rura: 'Wskocz do rury', lec: 'Trzymaj <em>A</em> i szybuj', lawa: 'Ciepłe! Przeskocz',
  wspin: 'Podejdź do ściany i wspinaj się gałką w górę!', czapka: '<em class="b">B</em> Rzuć czapką!', potrojny: 'Biegnij i skacz: <em>A</em> <em>A</em> <em>A</em> = salto!', plywaj: 'Plum! Pływaj śmiało', przejmij: '<em class="b">B</em> Rzuć czapką w żabkę i zostań żabką!', zjezdzalnia: 'Wskakuj na zjeżdżalnię!' };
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
  const h = door ? 'd' + door.id : g.sign ? g.sign.text || g.sign.kind : ''; if (last.h !== h) { last.h = h; if (h) $('hint').innerHTML = door ? `<em>A</em>${door.name}<span>${starHtml(door.stars)}</span>` : g.sign.text ? `<i class="who">${g.sign.icon}</i><span>${g.sign.text}</span>` : `<img src="${signUrl(h)}" alt=""><span>${HINTS[h]}</span>`; $('hint').classList.toggle('on', !!h); }
}
