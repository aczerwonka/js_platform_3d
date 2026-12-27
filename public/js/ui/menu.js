// Menu pauzy i ekran wygranej: lewa gałka wybiera, A zatwierdza, B cofa.
import { play } from '../audio.js';
import { starHtml } from './hud.js';
const $ = (id) => document.getElementById(id);
const foot = (b) => `<div class="foot"><span>🕹️ wybierz</span><span><em>A</em> OK</span>${b ? '<span><em class="b">B</em> wstecz</span>' : ''}</div>`;
export class Menu {
  constructor(o) { this.o = o; this.mode = null; this.f = 0; }
  // o: {resume, world(n), exit, volume(), worlds, unlocked(), save, next, map}
  open() { this.mode = 'main'; this.f = 0; this.draw(); $('pause').classList.add('on'); }
  close() { this.mode = null; $('pause').classList.remove('on'); $('end').classList.remove('on'); }
  win(info) { this.mode = 'win'; this.f = 0; this.info = info; this.draw(); $('end').classList.add('on'); }
  items() {
    const s = this.o.save;
    if (this.mode === 'main') return [['▶️', 'Graj dalej', () => this.o.resume()], ['🗺️', 'Wybierz świat', () => { this.mode = 'worlds'; this.f = 0; this.draw(); }], ['🎵', 'Muzyka', null, 'music'], ['🔔', 'Dźwięki', null, 'sfx'], ['🚪', 'Wyjście', () => this.o.exit()]].map(([icon, label, act, vol]) => ({ icon, label, act, vol, val: vol && s[vol] }));
    if (this.mode === 'worlds') return this.o.worlds.map((w) => ({ icon: w.icon, label: w.name, lock: w.n > this.o.unlocked(), act: () => this.o.world(w.n) }));
    return [...(this.info.next ? [{ icon: '▶️', label: 'Dalej', act: () => this.o.next() }] : []), { icon: '🗺️', label: 'Mapa', act: () => this.o.map() }];
  }
  draw() {
    const it = this.items(), sel = (i) => (i === this.f ? ' sel' : '');
    if (this.mode === 'main') $('pause').innerHTML = `<div><h2>Pauza</h2>${it.map((x, i) => `<div class="it${sel(i)}"><i>${x.icon}</i>${x.label}${x.vol ? `<span class="bar">${Array.from({ length: 10 }, (_, k) => `<u class="${k < x.val ? 'y' : ''}"></u>`).join('')}</span>` : ''}</div>`).join('')}${foot(1)}</div>`;
    else if (this.mode === 'worlds') $('pause').innerHTML = `<div><h2>🗺️ Wybierz świat</h2><div class="cards">${it.map((x, i) => `<div class="card${sel(i)}${x.lock ? ' lock' : ''}"><i>${x.lock ? '🔒' : x.icon}</i>${x.label}</div>`).join('')}</div>${foot(1)}</div>`;
    else $('end').innerHTML = `<div><h2>${this.info.title}</h2><div>${starHtml(this.info.stars, 'new')}</div><div class="row">${it.map((x, i) => `<div class="it${sel(i)}"><i>${x.icon}</i>${x.label}</div>`).join('')}</div></div>`;
  }
  input(inp) {
    const it = this.items(), cur = it[this.f], n = inp.nav; let f = this.f;
    if (n) {
      if (this.mode === 'main') { if (n.y) f = (f + n.y + it.length) % it.length; else if (cur.vol) { const s = this.o.save; s[cur.vol] = Math.max(0, Math.min(10, s[cur.vol] + n.x)); this.o.volume(); play('coin'); this.draw(); return; } }
      else if (this.mode === 'worlds') { const q = f + n.x + n.y * 3; if (q >= 0 && q < it.length) f = q; }
      else f = Math.max(0, Math.min(it.length - 1, f + (n.x || n.y)));
      if (f !== this.f) { this.f = f; play('nav'); this.draw(); }
    }
    if (inp.aHit) { if (cur.lock) play('knock'); else if (cur.act) { play('ok'); cur.act(); } }
    else if (this.mode === 'worlds' && (inp.bHit)) { play('back'); this.mode = 'main'; this.f = 1; this.draw(); }
    else if (this.mode !== 'win' && (inp.mHit || inp.bHit)) { play('back'); this.o.resume(); }
  }
}
