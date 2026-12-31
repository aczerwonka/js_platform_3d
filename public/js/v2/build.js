// Budowniczy krain (wersja 2). Kraina to jeden ciągły teren (mapa wysokości) i bryły ustawione na nim.
// x w prawo, z w stronę kamery, y w górę; obrót yaw: 0 patrzy na +z. Wysokość y domyślnie = to, na czym stoi przedmiot.
// Kolejność w pliku krainy: najpierw teren (hill, flat, road, river, land), potem bryły, na końcu przedmioty.
import { rng, clamp } from '../const.js';
import { arena } from './bossy.js';
import { Trasa } from './trasa.js';
import { WYPRAWY } from './krainy/wyprawy.js';
import { Hash, dist2, topAt, bounds } from './solids.js';
export const VOID = -500;
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const segDist = (x, z, pts) => { // odległość od łamanej i miejsce na niej
  let best = 1e9, at = 0; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(x - ax - dx * k, z - az - dz * k); if (d < best) { best = d; at = i + k; } } return [best, at];
};

export class Builder {
  constructor(def) {
    this.def = def; this.S = def.size || 70; this.base = def.base ?? 0; this.ops = []; this.R = rng(def.seed || 7); this.H = null;
    this.L = { id: def.id, name: def.name, theme: def.theme, v2: true, S: this.S, waterY: def.water ?? null, liquid: def.liquid || 'woda', limit: def.limit || this.S - 4, parts: [], solids: [], coins: [], stars: [], powers: [], enemies: [], flags: [], pipes: [], signs: [], lava: [], doors: [], goal: null, boss: null, climbs: [], buttons: [], npcs: [], deco: [], trees: [], paint: [], groups: [], slips: [], winds: [], guns: [], moons: [], rise: null, balloon: null };
  }
  // ---------- teren ----------
  op(f) { if (this.H) throw new Error('teren trzeba opisać przed bryłami'); this.ops.push(f); return this; }
  hill(x, z, r, h) { return this.op((X, Z, y) => { const d = Math.hypot(X - x, Z - z) / r; return d < 1 ? y + h * (Math.cos(Math.PI * d) + 1) / 2 : y; }); }
  // równy teren: prostokąt (albo koło, gdy rz pominięte) na wysokości y, e = szerokość łagodnego brzegu
  flat(x, z, rx, rz, y, e = 5) { return this.op((X, Z, h) => { const d = rz ? Math.hypot(Math.max(Math.abs(X - x) - rx, 0), Math.max(Math.abs(Z - z) - rz, 0)) : Math.max(Math.hypot(X - x, Z - z) - rx, 0); return h + (y - h) * smooth(1 - d / e); }); }
  river(pts, w, y) { return this.op((X, Z, h) => { const [d] = segDist(X, Z, pts); return h + (y - h) * smooth((w - d) / (w * 0.55)); }); }
  // brzeg lądu: poza promieniem (z falowaniem) teren opada do y; VOID = przepaść
  land(r, y, e = 9, w = 0.07) { return this.op((X, Z, h) => { const a = Math.atan2(Z, X), q = r * (1 + w * Math.sin(a * 3 + 1) + w * 0.6 * Math.sin(a * 5 + 2)), d = Math.hypot(X, Z) - q; return y === VOID ? (d > 0 ? VOID : h) : h + (y - h) * smooth(d / e); }); }
  rim(r, h, e = 9) { return this.op((X, Z, y) => { const a = Math.atan2(Z, X); return y + h * smooth((Math.hypot(X, Z) - r) / e) * (1 + 0.3 * Math.sin(a * 7) + 0.2 * Math.sin(a * 13 + 1)); }); }
  noise(k = 0.35) { return this.op((x, z, y) => y + k * (Math.sin(x * 0.21 + z * 0.13) + Math.sin(z * 0.27 - x * 0.09 + 2)) * 0.7); }
  road(pts, w, c) { this.L.paint.push({ pts, w, c }); return this; } // ścieżka: tylko kolor
  spot(x, z, r, c) { this.L.paint.push({ x, z, r, c }); return this; }
  h(x, z) { if (!this.H) this.bakeGround(); return this.L.ground(x, z); }
  bakeGround() {
    const S = this.S, n = 2 * S + 1, H = (this.H = new Float32Array(n * n));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let y = this.base; for (const f of this.ops) y = f(i - S, j - S, y); H[j * n + i] = y; }
    this.L.H = H; this.L.n = n;
    this.L.ground = (x, z) => { const u = x + S, v = z + S, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return VOID; const a = H[j * n + i], b = H[j * n + i + 1], c = H[(j + 1) * n + i], d = H[(j + 1) * n + i + 1]; if (Math.min(a, b, c, d) < -100) return VOID; const p = u - i, q = v - j; return (a * (1 - p) + b * p) * (1 - q) + (c * (1 - p) + d * p) * q; };
  }
  // ---------- bryły ----------
  // wierzch tego, co już stoi w punkcie (teren albo bryła), nie wyżej niż max
  top(x, z, max = 1e9) { let y = this.h(x, z); if (y > max) y = VOID; for (const s of this.L.solids) if (s.type !== 'pole' && !s.hid && dist2(s, x, z) === 0) { const q = topAt(s, x, z); if (q <= max && q > y) y = q; } return y; }
  add(s) { s.id = this.L.solids.length; s.on = true; s.bump = 0; s.dx = s.dy = s.dz = s.da = 0; s.type ||= 'g'; const yaw = s.yaw || 0; s.yaw = yaw; if (Array.isArray(s.c)) s.col = s.c; s.c = Math.cos(yaw); s.s = Math.sin(yaw); bounds(s); if (s.hid) s.on = false; this.L.solids.push(s); return s; }
  // o: y (spód; bez niego bryła stoi na terenie), yaw, style, c:[wierzch, bok], thin, type, climb:[ściany 0=+z 1=+x 2=-z 3=-x]
  box(x, z, w, l, h, o = {}) {
    const g = o.y ?? this.h(x, z), s = this.add({ x, z, hx: w / 2, hz: l / 2, y0: o.y === undefined ? g - 2 : g, y1: g + h, gy: g, style: 'ziemia', ...o });
    for (const k of o.climb || []) this.climb(s, k, o.cw, o.cx); return s;
  }
  cyl(x, z, r, h, o = {}) { const g = o.y ?? this.h(x, z); return this.add({ x, z, r, y0: o.y === undefined ? g - 2 : g, y1: g + h, gy: g, style: 'ziemia', ...o }); }
  // półka: bryła w powietrzu, y = wierzch
  slab(x, z, w, l, y, o = {}) { const t = o.th || 0.6; return this.box(x, z, w, l, t, { y: y - t, style: 'deska', ...o }); }
  disc(x, z, r, y, o = {}) { const t = o.th || 0.6; return this.cyl(x, z, r, t, { y: y - t, ...o }); }
  // pochylnia od (ax,az,ay) do (bx,bz,by); solid = pełna do ziemi, inaczej mostek o grubości t
  ramp(ax, az, ay, bx, bz, by, w, o = {}) {
    const l = Math.hypot(bx - ax, bz - az), t = o.solid ? 0 : o.t || 0.5, lo = Math.min(ay, by);
    return this.add({ x: (ax + bx) / 2, z: (az + bz) / 2, hx: w / 2, hz: l / 2, yaw: Math.atan2(bx - ax, bz - az), a: ay, b: by, t, y0: o.solid ? lo - (o.deep ?? 2) : lo - t, y1: Math.max(ay, by), style: o.solid ? 'schody' : 'deska', type: 'bridge', ...o });
  }
  // most łukowy z n odcinków, h = wysokość łuku
  arch(ax, az, ay, bx, bz, by, h, w, n = 8, o = {}) { const P = (i) => { const k = i / n; return [ax + (bx - ax) * k, az + (bz - az) * k, ay + (by - ay) * k + 4 * h * k * (1 - k)]; }; for (let i = 0; i < n; i++) this.ramp(...P(i), ...P(i + 1), w, { t: 0.5, ...o }); return P; }
  // schody kręte wokół słupa: półki co stopień
  spiral(x, z, r, y0, y1, a0, turns, w = 2.4, o = {}) { const n = Math.ceil(Math.abs(turns) * 6.283 * r / 1.9), out = []; for (let i = 0; i <= n; i++) { const a = a0 + turns * 6.283 * i / n, y = y0 + (y1 - y0) * i / n; out.push(this.box(x + Math.sin(a) * r, z + Math.cos(a) * r, w, 2.1, 0.35, { y: y - 0.35, yaw: a, style: 'gladka', type: 'bridge', ...o, hx: 1.05, hz: w / 2 })); } return out; }
  // ściana do wspinania na boku bryły: k 0..3, szerokość cw, przesunięcie cx
  climb(s, k, cw, cx = 0) { const yaw = s.yaw + k * Math.PI / 2, side = k % 2 ? s.hx : s.hz, wide = k % 2 ? s.hz : s.hx, nx = Math.sin(yaw), nz = Math.cos(yaw), w = Math.min(cw || 3, wide * 2 - 0.4); return this.vine(s.x + nx * side + nz * cx, s.z + nz * side - nx * cx, yaw, w, null, s.y1); }
  vine(x, z, yaw, w, y0, y1) { const nx = Math.sin(yaw), nz = Math.cos(yaw), v = { x, z, yaw, nx, nz, w, y0: y0 ?? this.top(x + nx * 0.6, z + nz * 0.6, y1 - 1), y1 }; this.L.climbs.push(v); return v; }
  pole(x, z, h, o = {}) { const g = o.y ?? this.top(x, z); return this.add({ x, z, r: 0.3, y0: g, y1: g + h, type: 'pole', style: 'slup', ...o }); }
  // drzewo: po pniu można się wspiąć, na koronie stanąć
  tree(x, z, kind, k = 1, o = {}) {
    const g = o.y ?? this.top(x, z), [h, r, th] = { tree: [2.75, 0.85, 1.2], apple: [2.75, 0.85, 1.2], palm: [2.9, 0.8, 0.3], pine: [3.1, 0.5, 1.6], lolly: [3.1, 0.4, 0.4], cane: [2.45, 0.35, 0.3], puff: [2.75, 0.8, 1.2], balloon: [2.9, 0.5, 1], spike: [2.3, 0.4, 0.4], crystal: [1.6, 0.4, 0.4], parasol: [2.5, 1, 0.3], snowman: [2, 0.4, 1.5] }[kind];
    this.L.trees.push({ x, y: g, z, k, kind, ry: this.R() * 6.283 });
    this.add({ x, z, r: 0.3 * k, y0: g - 1, y1: g + h * k, type: 'pole', style: 'niewidzialny', tree: true });
    this.add({ x, z, r: r * k, y0: g + (h - th) * k, y1: g + h * k, type: 'leaf', thin: true, style: 'niewidzialny' }); return g + h * k;
  }
  // las: n drzew w kole, omija bryły, ścieżki, wodę i strome miejsca
  forest(x, z, r, n, kinds, k0 = 1, k1 = 1.7) {
    for (let i = 0, t = 0; i < n && t < n * 12; t++) {
      const a = this.R() * 6.283, q = Math.sqrt(this.R()) * r, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, y = this.h(X, Z);
      if (y < -100 || Math.hypot(X, Z) > this.L.limit || (this.L.waterY !== null && y < this.L.waterY + 0.5) || Math.abs(this.h(X + 1, Z) - y) > 0.6 || Math.abs(this.h(X, Z + 1) - y) > 0.6) continue;
      if (this.L.solids.some((s) => dist2(s, X, Z) < 6) || this.onRoad(X, Z, 1.2) || this.L.climbs.some((c) => Math.hypot(c.x - X, c.z - Z) < 4)) continue;
      this.tree(X, Z, kinds[Math.floor(this.R() * kinds.length)], k0 + this.R() * (k1 - k0)); i++;
    } return this;
  }
  onRoad(x, z, m = 0) { return this.L.paint.some((p) => p.pts ? segDist(x, z, p.pts)[0] < p.w + m : Math.hypot(x - p.x, z - p.z) < p.r + m); }
  house(x, z, yaw, w, l, h, c, o = {}) { // dom z dachem, po którym można chodzić
    const g = o.y ?? this.h(x, z), s = this.box(x, z, w, l, h, { style: 'dom', ...o, yaw, y: undefined, c: o.wall || [0xfff1d8, 0xfff1d8] }), sx = Math.cos(yaw), sz = -Math.sin(yaw), e = w / 2 + 0.6, up = w * 0.32;
    for (const k of [-1, 1]) this.add({ x: x + sx * k * e / 2, z: z + sz * k * e / 2, hx: l / 2 + 0.6, hz: e / 2, yaw: Math.atan2(sx * k, sz * k), a: g + h + up, b: g + h, t: 0.45, y0: g + h - 0.4, y1: g + h + up, type: 'bridge', style: 'dach', c: [c, c] });
    const f = (lx, lz, y, kind, r = 0) => this.deco(kind, x + sx * lx + Math.sin(yaw) * lz, z + sz * lx + Math.cos(yaw) * lz, { y: g + y, yaw: yaw + r });
    f(0, l / 2, 0, 'drzwi'); for (const k of [-1, 1]) { if (w > 5) f(k * w * 0.33, l / 2, 1.7, 'okno'); f(k * w / 2, 0, 1.7, 'okno', k * Math.PI / 2); } this.last = g + h + up; return s;
  }
  tramp(x, z, o = {}) { const g = o.y ?? this.top(x, z), r = o.r || 1.2; return this.add({ x, z, hx: r, hz: r, y0: g - 0.1, y1: g + 0.6, type: 'jelly', small: true, ...o }); }
  fall(x, z, w, l, y, o = {}) { return this.box(x, z, w, l, 0.5, { y: y - 0.5, type: 'fall', ...o }); }
  // ruch: go = {k:'lin', v:[x,y,z]} tam i z powrotem | {k:'wheel', R, yaw} koło młyńskie | {k:'orbit', R} dookoła | {k:'spin'} obrót w miejscu; per sekund, ph faza
  move(x, z, w, l, y, go, o = {}) { const t = o.th || 0.6, b = { y: y - t, style: 'ruch', type: 'move', ...o, go: { per: 6, ph: 0, ...go } }; return o.r ? this.cyl(x, z, o.r, t, b) : this.box(x, z, w, l, t, b); }
  // ---------- żywioły krain ----------
  wind(x, z, r, y0, y1, o = {}) { this.L.winds.push({ x, z, r, y0, y1, v: 9, ...o }); return this; } // słup wiatru; per = gejzer, który tryska z przerwami
  gun(x, z, to, o = {}) { const y = o.y ?? this.top(x, z); this.cyl(x, z, 1.3, 0.25, { y, style: 'gladka', c: [0x5a4a44, 0x3a302c] }); this.L.guns.push({ x, z, y: y + 0.25, to, arc: 7, ...o }); return this; } // armata: wystrzeliwuje do punktu to
  moon(x0, x1) { this.L.moons.push({ x0, x1 }); return this; } // księżycowa grawitacja w pasie x
  // ---------- przedmioty ----------
  deco(kind, x, z, o = {}) { this.L.deco.push({ kind, x, z, y: o.y ?? this.top(x, z), yaw: 0, k: 1, ...o }); return this; }
  coin(x, z, y) { this.L.coins.push({ x, z, y: y ?? this.top(x, z) + 0.9, on: true }); return this; }
  line(ax, az, bx, bz, n, y) { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0; this.coin(ax + (bx - ax) * k, az + (bz - az) * k, Array.isArray(y) ? y[0] + (y[1] - y[0]) * k : y); } return this; }
  ring(x, z, r, n, y) { for (let i = 0; i < n; i++) this.coin(x + Math.cos(i / n * 6.283) * r, z + Math.sin(i / n * 6.283) * r, y); return this; }
  column(x, z, y0, y1, n) { return this.line(x, z, x, z, n, [y0, y1]); }
  // gwiazda: name, need = potrzebne przejęcie ('zaba' | 'pszczola'); hid = pojawia się później
  star(name, x, z, y, o = {}) { const s = { name, x, z, y: y ?? this.top(x, z) + 1.2, i: this.L.stars.length, on: true, ...o }; if (s.hid) s.on = false; this.L.stars.push(s); return s; }
  // okruchy: zbierz wszystkie, a gwiazda pojawi się w podanym miejscu
  shards(name, pts, x, z, y) { const s = this.star(name, x, z, y, { hid: true }), g = { star: s, n: pts.length, got: 0, shards: pts.map(([X, Z, Y]) => ({ x: X, z: Z, y: Y ?? this.top(X, Z) + 1, on: true })) }; this.L.groups.push(g); return g; }
  // banda: pokonaj wszystkich
  gang(name, list, x, z, y) { const s = this.star(name, x, z, y, { hid: true }); this.L.groups.push({ star: s, gang: list, n: list.length }); return s; }
  // przycisk: włącza bryły (utworzone z hid:true) i ewentualnie gwiazdę
  button(x, z, solids, star, y) { const b = { x, z, y: y ?? this.top(x, z), solids, star, on: false }; this.L.buttons.push(b); return b; }
  enemy(kind, x, z, R = 2, yaw = Math.PI / 2, y) { const e = { kind, x, z, y: y ?? this.top(x, z), vx: Math.sin(yaw) * R, vz: Math.cos(yaw) * R, R, part: null }; this.L.enemies.push(e); return e; }
  boss(x, z) { this.L.boss = { x, z, y: this.top(x, z) }; return this; }
  block(x, z, content = 'coin', y) { const g = this.top(x, z), b = 0.6, t = (y ?? g + 2.5); this.add({ x, z, hx: b, hz: b, y0: t, y1: t + 1.2, gy: g, type: content === 'cegla' ? 'brick1' : 'q', content, hits: content === 'coins' ? 5 : 1, thinTop: true }); return this; }
  power(x, z, kind, y) { this.L.powers.push({ x, z, y: y ?? this.top(x, z) + 0.9, kind, on: true, st: 'wait', t: 0 }); return this; }
  flag(x, z, y) { this.L.flags.push({ x, z, y: y ?? this.top(x, z), i: this.L.flags.length, on: false }); return this; }
  sign(x, z, kind) { this.L.signs.push({ x, z, y: this.top(x, z), kind }); return this; }
  npc(x, z, kind, text, yaw = 0) { this.L.npcs.push({ x, z, y: this.top(x, z), icon: { krolik: '🐰', mis: '🐻', kotek: '🐱' }[kind], kind, text, yaw }); return this; }
  pipe(x, z, id, yaw = 0, y) { const g = y ?? this.top(x, z), p = this.add({ x, z, r: 0.95, y0: g, y1: g + 1.3, type: 'pipe', link: id, fx: Math.sin(yaw), fz: Math.cos(yaw) }); this.L.pipes.push(p); return p; }
  start(x, z, yaw = 0) { this.L.spawn = { x, z, y: this.top(x, z) }; this.L.spawnYaw = yaw; return this; }
  balloon(x, z) { const y = this.top(x, z); this.L.balloon = { x, y, z }; this.box(x, z, 1.7, 1.7, 1, { style: 'niewidzialny' }); return this; }

  done() {
    const L = this.L; if (!this.H) this.bakeGround();
    for (const p of L.pipes) { p.to = L.pipes.find((q) => q !== p && q.link === p.link); if (!p.to) throw new Error(`${L.id}: rura ${p.link} bez pary`); }
    L.hash = new Hash(); L.go = []; for (const s of L.solids) { if (s.go) { Object.assign(s, { X: s.x, Z: s.z, Y0: s.y0, Y1: s.y1, YAW: s.yaw }); L.go.push(s); } else L.hash.add(s); }
    L.flips = L.solids.filter((s) => s.flip !== undefined); layers(L);
    if (!L.spawn) throw new Error(L.id + ': brak startu'); return L;
  }
}
// Dwie powierzchnie w tej samej płaszczyźnie migoczą. Obraz bryły (nie fizykę) przesuwamy więc o parę centymetrów w pionie: s.vy
export const visible = (s) => s.style !== 'niewidzialny' && !['pole', 'pipe', 'q', 'brick1', 'leaf'].includes(s.type) && !s.go;
export function samples(s) { const ex = s.r || s.hx, ez = s.r || s.hz, pts = []; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const lx = (i / 4 - 1) * ex * 0.98, lz = (j / 4 - 1) * ez * 0.98; if (s.r && Math.hypot(lx, lz) > s.r) continue; pts.push([s.x + lx * s.c + lz * s.s, s.z - lx * s.s + lz * s.c]); } return pts; }
export const touching = (s, q) => q.x0 < s.x1 && q.x1 > s.x0 && q.z0 < s.z1 && q.z1 > s.z0 && q.y0 < s.y1 + 0.3 && q.y1 > s.y0 - 0.3;
export const clash = (s, q, pts, v, e = 0.03) => { let n = 0; for (const [x, z] of pts) if (dist2(q, x, z) === 0 && Math.abs(topAt(q, x, z) + (q.vy || 0) - topAt(s, x, z) - v) < e) n++; return n > 1; };
export const clashGround = (L, s, pts, v, e = 0.03) => { let n = 0; for (const [x, z] of pts) if (Math.abs(L.ground(x, z) - topAt(s, x, z) - v) < e) n++; return n > 2; };
function layers(L) {
  const S = L.solids.filter(visible); S.forEach((s, i) => { const pts = samples(s), near = S.slice(0, i).filter((q) => touching(s, q)); s.vy = 0; for (const v of [0, 0.045, -0.045, 0.09, -0.09, 0.135, -0.135, 0.19, 0.25, 0.32]) if (!clashGround(L, s, pts, v, 0.036) && !near.some((q) => clash(s, q, pts, v, 0.036))) { s.vy = v; break; } });
}
// Krajobraz wypraw: filary z morza pod platformami, drzewa w rogach i góry obok trasy (góry i filary to tylko obraz)
const KINDS = { laka: ['tree', 'apple', 'pine'], plaza: ['palm', 'parasol'], lod: ['pine', 'crystal', 'snowman'], cukier: ['lolly', 'cane'], chmury: ['puff', 'balloon'], wulkan: ['spike', 'crystal'] };
function scenery(b) {
  const L = b.L, SEA = 18, K = KINDS[L.theme] || KINDS[L.id], big = L.solids.filter((s) => s.x > 480 && !s.go && !s.hid && s.flip === undefined && s.a === undefined && !['fall', 'pole', 'pipe', 'jelly', 'leaf'].includes(s.type) && Math.min(s.r || s.hx, s.r || s.hz) >= 2.4), all = L.solids.filter((s) => s.x > 480), hills = [];
  big.forEach((s, i) => {
    const r = Math.min(s.r || s.hx, s.r || s.hz), clear = !all.some((q) => q !== s && q.y1 < s.y0 + 0.5 && Math.hypot(q.x - s.x, q.z - s.z) < r * 1.4 + (q.r || Math.hypot(q.hx, q.hz)));
    if (clear) b.deco('filar', s.x, s.z, { y: s.y0 + 0.2, r: r * 0.92, h: s.y0 - SEA + 4, yaw: s.yaw });
    if (!s.r && s.hx >= 3.4 && s.hz >= 3.4) for (const k of [-1, 1]) { const lx = k * (s.hx - 0.9), lz = -s.hz + 0.9, x = s.x + lx * s.c + lz * s.s, z = s.z - lx * s.s + lz * s.c; if (![...L.coins, ...L.stars, ...L.flags, ...L.signs, ...L.guns, ...L.winds, ...L.climbs, ...L.pipes].some((o) => Math.hypot(o.x - x, o.z - z) < 2)) b.tree(x, z, K[(i + (k > 0 ? 1 : 0)) % K.length], 0.9 + (i % 3) * 0.15, { y: s.y1 }); }
    if (i % 2 === 0) for (const k of [1, -1, 1.5, -1.5]) { // góra z boku trasy
      const R = 9 + (i * 5 % 7), d = (R + 16) * Math.abs(k), x = s.x + Math.sign(k) * d * s.c, z = s.z - Math.sign(k) * d * s.s, y = s.y1 - 6 - (i * 3 % 5) * 2; if (y < SEA + 5 || all.some((q) => Math.hypot(q.x - x, q.z - z) < R + 9 + (q.r || Math.hypot(q.hx, q.hz))) || hills.some((q) => Math.hypot(q.x - x, q.z - z) < R + q.R)) continue;
      hills.push({ x, z, R }); b.deco('gora', x, z, { y, r: R, h: y - SEA + 5 }); for (let j = 0; j < 6; j++) { const a = j * 1.047 + i, q = R * (0.2 + (j % 3) * 0.16), t = q / (R * 0.74); L.trees.push({ x: x + Math.cos(a) * q, z: z + Math.sin(a) * q, y: y - 0.25 + R * 0.74 * 0.3 * Math.sqrt(1 - t * t), k: 1.6 + (j % 3) * 0.5, kind: K[j % K.length], ry: a }); } break;
    }
  });
}
export function buildWorld(def) { const b = new Builder(def); def.build(b); WYPRAWY[def.id]?.(b); new Trasa(b, 'BOSS', 1400, 40, {}, [{ laka: [-9, 47], plaza: [10, 36], lod: [12, 34], cukier: [10, 30], chmury: [-8, 20], wulkan: [10, 34] }[def.id][0], { laka: 47, plaza: 36, lod: 34, cukier: 30, chmury: 20, wulkan: 34 }[def.id], 'szef'], true); arena(b); scenery(b); return b.done(); }
