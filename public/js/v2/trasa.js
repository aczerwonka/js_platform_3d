// Pióro do rysowania długich wypraw. Stoi na krawędzi ostatniej platformy i patrzy przed siebie; t.p() stawia platformę, t.g() zostawia przerwę.
// f = do przodu, s = w bok (dodatnie w lewo od kierunku marszu), dy = w górę, obroty w stopniach.
import { dist2 } from './solids.js';
export class Trasa {
  constructor(b, id, x, y, style, hub, bare) { Object.assign(this, { b, id, x, y, z: 0, yaw: Math.PI, st: style }); this.portal(hub); if (bare) { b.pipe(x, 12.6, id, Math.PI, y); return; } this.p(9, 9, { th: 3 }); const q = this.at(-6.8); b.pipe(q[0], q[1], id, this.yaw, this.y); }
  at(f, s = 0) { const a = Math.sin(this.yaw), c = Math.cos(this.yaw); return [this.x + a * f + c * s, this.z + c * f - a * s]; }
  portal([hx, hz, sign]) { // wolne miejsce w krainie najbliżej podanego: rura i znak
    const b = this.b, L = b.L, ok = (x, z) => { const y = b.h(x, z); if (y < -50 || (L.waterY !== null && y < L.waterY + 0.8) || Math.hypot(x, z) > Math.min(L.limit, L.S) - 8) return false; for (const [i, j] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (Math.abs(b.h(x + i, z + j) - y) > 0.7) return false; return !L.solids.some((s) => s.y0 < y + 5 && s.y1 > y - 0.5 && dist2(s, x, z) < 4.4) && ![...L.coins, ...L.signs, ...L.npcs, ...L.deco, ...L.flags, ...L.enemies, ...L.stars, ...L.powers].some((o) => Math.hypot(o.x - x, o.z - z) < 3); };
    for (let r = 0; r < 40; r += 1) for (let i = 0; i < 16; i++) { const x = hx + Math.cos(i * 0.3927) * r, z = hz + Math.sin(i * 0.3927) * r; if (ok(x, z) && ok(x + 2.6, z)) { b.pipe(x, z, this.id, 0); b.sign(x + 2.6, z + 0.6, sign); this.hub = [x, z]; return; } } throw new Error('brak miejsca na rurę ' + this.id);
  }
  p(l, w, o = {}) { const [x, z] = this.at(l / 2), s = this.b.box(x, z, w, l, o.th || 1.4, { y: this.y - (o.th || 1.4), yaw: this.yaw, ...this.st, ...o }); this.last = { x, z, y: this.y, s }; if (o.coins) this.coins(l * 0.7, o.coins, 0, -0); [this.x, this.z] = this.at(l); return this; }
  d(r, o = {}) { const [x, z] = this.at(r), s = this.b.disc(x, z, r, this.y, { ...this.st, th: 1.6, ...o }); this.last = { x, z, y: this.y, s }; [this.x, this.z] = this.at(r * 2); return this; } // okrągła
  g(f, dy = 0, turn = 0) { this.down = dy < 0; [this.x, this.z] = this.at(f); this.y += dy; this.yaw += turn * Math.PI / 180; return this; }
  turn(a) { this.yaw += a * Math.PI / 180; return this; }
  mid(f = 0, s = 0) { const a = Math.sin(this.yaw), c = Math.cos(this.yaw), q = this.last; return [q.x + a * f + c * s, q.z + c * f - a * s]; } // punkt względem środka ostatniej platformy
  coins(l, n, s = 0, y = 0) { const m = this.last; for (let i = 0; i < n; i++) { const [x, z] = this.mid(n > 1 ? (i / (n - 1) - 0.5) * l : 0, s); this.b.coin(x, z, m.y + 0.9 + y); } return this; }
  over(f0, f1, n, y0, y1 = y0) { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0, [x, z] = this.at(f0 + (f1 - f0) * k); this.b.coin(x, z, this.y + y0 + (y1 - y0) * k); } return this; } // monety nad przerwą
  flag(s = 1.8) { const [x, z] = this.mid(0, s); this.b.flag(x, z, this.last.y); return this; }
  star(name, y = 1.3, f = 0, s = 0) { const [x, z] = this.mid(f, s); this.b.star(name, x, z, this.last.y + y); return this; }
  sign(kind, s = 2.6) { const [x, z] = this.mid(0, s); this.b.sign(x, z, kind); return this; }
  enemy(kind, R = 1.6) { const [x, z] = this.mid(); this.b.enemy(kind, x, z, R, this.yaw + Math.PI / 2, this.last.y); return this; }
  wall(h, l = 6, w = 6, o = {}) { // urwisko ze ścianą do wspinania zwróconą do gracza
    const [x, z] = this.at(0); this.y += h; this.p(l, w, { th: h + 1.4, ...o }); this.b.vine(x, z, this.yaw + Math.PI, o.cw || 3.4, this.y - h, this.y); for (let i = 1; i < h - 0.5; i += 1.8) { const a = this.yaw + Math.PI; this.b.coin(x + Math.sin(a) * 0.7, z + Math.cos(a) * 0.7, this.y - h + i + 0.6); } return this; }
  wind(r, h, o = {}) { const [x, z] = this.at(r); this.b.wind(x, z, r, this.y - 7, this.y + h, o); if (this.down) this.b.coin(x, z, this.y + h + 0.4); else this.b.column(x, z, this.y + 1.2, this.y + h - 0.4, Math.max(2, Math.round(h / 2.5))); [this.x, this.z] = this.at(r * 2); this.y += h - 1; return this; } // słup wiatru; dalej idziemy wyżej
  pole(h, o = {}) { const [x, z] = this.at(0); this.b.pole(x, z, h, { y: this.y - 2, r: 0.42, ...o }); return this; }
  gun(f, dy, turn = 0, arc = 8, r = 5, o = {}) { // armata na ostatniej platformie i wyspa f metrów dalej
    const [gx, gz] = this.mid(0, o.s || 0); this.yaw += turn * Math.PI / 180; [this.x, this.z] = [gx, gz]; const [tx, tz] = this.at(f); this.b.gun(gx, gz, [tx, this.y + dy, tz], { y: this.last.y, arc });
    for (let i = 1; i < 6; i++) { const k = i / 6; this.b.coin(gx + (tx - gx) * k, gz + (tz - gz) * k, this.last.y + 0.75 + (dy - 0.4) * k + 4 * arc * k * (1 - k) + 0.6); } [this.x, this.z] = this.at(f - r); this.y += dy; this.d(r, { th: 3, ...o }); return this; }
  slide(l, drop, o = {}) { const y = this.y, [x, z] = this.at(l); this.b.ramp(this.x, this.z, y, x, z, y - drop, 6, { style: 'slizg', type: 'slide', t: 0.6, ...o }); this.over(2, l - 2, 4, 0.9 - drop * 2 / l, 0.9 - drop * (l - 2) / l); this.x = x; this.z = z; this.y -= drop; return this; }
  end(name) { this.p(10, 10, { th: 3 }); this.star(name, 1.4, -1); const [x, z] = this.mid(3.2); this.b.pipe(x, z, this.id, this.yaw + Math.PI, this.y); return this; }
}
