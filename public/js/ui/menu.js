// Menu pauzy i ekran wygranej: lewa gałka wybiera, A zatwierdza, B cofa.
import { play } from '../audio.js';
import { starHtml } from './hud.js';
import { padItem } from './wirtualny.js';
const $ = (id) => document.getElementById(id);
const foot = (b) => `<div class="foot"><span>🕹️ wybierz</span><span><em>A</em> OK</span>${b ? '<span><em class="b">B</em> wstecz</span>' : ''}</div>`;
export class Menu {
  constructor(o) { this.o = o; this.mode = null; this.f = 0; for (const id of ['pause', 'end']) $(id).addEventListener('click', (e) => this.tap(e)); }
  // dotknięcie pozycji wybiera ją i zatwierdza; na pasku głośności ustawia poziom
  tap(e) {
    const el = e.target.closest('.it, .card'); if (!this.mode || !el) return; const i = [...e.currentTarget.querySelectorAll('.it, .card')].indexOf(el), cur = this.items()[i]; if (!cur) return; this.f = i;
    if (cur.vol) { const r = el.querySelector('.bar').getBoundingClientRect(); if (e.clientX > r.left - r.width * 0.15) { this.o.save[cur.vol] = Math.max(0, Math.min(10, Math.ceil((e.clientX - r.left) / r.width * 10))); this.o.volume(); play('coin'); } this.draw(); }
    else if (cur.lock) { this.draw(); play('knock'); } else { play('ok'); cur.act(); }
  }
  // o: {resume, world(n), version, exit, volume(), worlds, unlocked(), save, next, map}
  open() { this.mode = 'main'; this.f = 0; this.draw(); $('pause').classList.add('on'); }
  close() { this.mode = null; $('pause').classList.remove('on'); $('end').classList.remove('on'); }
  win(info) { this.mode = 'win'; this.f = 0; this.info = info; this.draw(); $('end').classList.add('on'); }
  items() {
    const s = this.o.save;
    if (this.mode === 'main') return [['▶️', 'Graj dalej', () => this.o.resume()], ['🗺️', 'Wybierz świat', () => { this.mode = 'worlds'; this.f = 0; this.draw(); }], ['🎵', 'Muzyka', null, 'music'], ['🔔', 'Dźwięki', null, 'sfx'], ...(this.o.gfx ? [['✨', 'Grafika', () => { this.mode = 'gfx'; this.f = 0; this.draw(); }]] : []), ['', '', null, 'pad'], ['🔀', 'Zmień wersję gry', () => this.o.version()], ...(this.o.exit ? [['🚪', 'Wyjście', () => this.o.exit()]] : [])].map(([icon, label, act, vol]) => { if (vol !== 'pad') return { icon, label, act, vol, val: vol && s[vol] }; const p = padItem(); return { ...p, act: () => { p.flip(); this.draw(); } }; });
    if (this.mode === 'gfx') return this.o.gfx().map((x) => ({ ...x, act: () => { x.flip(); this.draw(); } }));
    if (this.mode === 'worlds') return this.o.worlds.map((w) => ({ icon: w.icon, label: w.name + (w.sub ? `<br><small>${w.sub()}</small>` : ''), lock: w.n > this.o.unlocked(), act: () => this.o.world(w.n) }));
    return [...(this.info.next ? [{ icon: '▶️', label: 'Dalej', act: () => this.o.next() }] : []), { icon: '🗺️', label: 'Mapa', act: () => this.o.map() }];
  }
  draw() {
    const it = this.items(), sel = (i) => (i === this.f ? ' sel' : '');
    if (this.mode === 'main') $('pause').innerHTML = `<div class="${it.length > 6 ? "duzo" : ""}"><h2>Pauza</h2>${it.map((x, i) => `<div class="it${sel(i)}"><i>${x.icon}</i>${x.label}${x.vol ? `<span class="bar">${Array.from({ length: 10 }, (_, k) => `<u class="${k < x.val ? 'y' : ''}"></u>`).join('')}</span>` : ''}${x.flip ? `<b class="sw${x.on ? ' y' : ''}">${x.on ? 'WŁ.' : 'WYŁ.'}</b>` : ''}</div>`).join('')}${foot(1)}</div>`;
    else if (this.mode === 'gfx') $('pause').innerHTML = `<div><h2>✨ Grafika</h2>${it.map((x, i) => `<div class="it${sel(i)}"><i>${x.icon}</i><span>${x.label}<br><small>${x.note}</small></span><b class="sw${x.on ? ' y' : ''}">${x.text || (x.on ? 'WŁ.' : 'WYŁ.')}</b></div>`).join('')}${foot(1)}</div>`;
    else if (this.mode === 'worlds') $('pause').innerHTML = `<div><h2>🗺️ Wybierz świat</h2><div class="cards">${it.map((x, i) => `<div class="card${sel(i)}${x.lock ? ' lock' : ''}"><i>${x.lock ? '🔒' : x.icon}</i>${x.label}</div>`).join('')}</div>${foot(1)}</div>`;
    else $('end').innerHTML = `<div><h2>${this.info.title}</h2><div>${starHtml(this.info.stars, 'new')}</div><div class="row">${it.map((x, i) => `<div class="it${sel(i)}"><i>${x.icon}</i>${x.label}</div>`).join('')}</div></div>`;
  }
  input(inp) {
    const it = this.items(), cur = it[this.f], n = inp.nav; let f = this.f;
    if (n) {
      if (this.mode === 'gfx') { if (n.y) f = (f + n.y + it.length) % it.length; else { play('ok'); cur.act(); return; } }
      else if (this.mode === 'main') { if (n.y) f = (f + n.y + it.length) % it.length; else if (cur.flip) { play('ok'); cur.act(); return; } else if (cur.vol) { const s = this.o.save; s[cur.vol] = Math.max(0, Math.min(10, s[cur.vol] + n.x)); this.o.volume(); play('coin'); this.draw(); return; } }
      else if (this.mode === 'worlds') { const q = f + n.x + n.y * 3; if (q >= 0 && q < it.length) f = q; }
      else f = Math.max(0, Math.min(it.length - 1, f + (n.x || n.y)));
      if (f !== this.f) { this.f = f; play('nav'); this.draw(); }
    }
    if (inp.aHit) { if (cur.lock) play('knock'); else if (cur.act) { play('ok'); cur.act(); } }
    else if ((this.mode === 'worlds' || this.mode === 'gfx') && inp.bHit) { play('back'); if (this.mode === 'gfx') this.o.gfxDone?.(); this.f = this.mode === 'gfx' ? 4 : 1; this.mode = 'main'; this.draw(); }
    else if (this.mode !== 'win' && (inp.mHit || inp.bHit)) { play('back'); this.o.resume(); }
  }
}
