// Zamienia opis poziomu (levels/*.js) na konkretne bryły i przedmioty. Czysty JS, bez Three.js.
//
// Poziom to lista części: [szerokość, długość, {opcje}, ...przedmioty]. Każda część dokleja się do poprzedniej.
// Opcje: g odstęp, x przesunięcie w bok, y zmiana wysokości, h kierunek 'N' (w głąb) / 'E' (w prawo) / 'W' (w lewo),
//   t typ: g (ziemia) | bridge | cloud | move | fall | jelly | brick,  br:1 odnoga (następna część wraca na główną drogę), br:2 ciąg dalszy odnogi,
//   at:[x,y,z] wyspa bonusowa względem ostatniej głównej części, cam:{yaw,pitch,dist} strefa kamery (trzyma się do następnej zmiany),
//   ax,amp,per,ph ruch platformy (ax: 'x' w bok, 'z' wzdłuż, 'y' góra-dół), th motyw, gate:n brama do świata n
// Przedmioty (x w prawo od środka, z od początku części w głąb):
//   coin x z y | line x z n krok oś y | arc x z n długość wys | ring x z n r | ? x z zawartość y | brick x z ile y
//   grzyb/zaba/pszczola/kulka x z zasięg oś | star x z y | moc x z rodzaj y | flaga x z | rura x z id | znak x z rodzaj
//   lawa x z w l | box x z w l h | plat x z w l y typ | tramp x z | drzwi x z id | boss x z | meta x z
const DIR = { N: [0, -1, 1, 0], E: [1, 0, 0, 1], W: [-1, 0, 0, -1] };
const YAW = { N: 0, E: 0.42, W: -0.42 };
export const THICK = { g: 2.4, bridge: 0.4, cloud: 0.7, move: 0.6, fall: 0.5, jelly: 0.9, brick: 0.8 };
export const BLOCK = 1.2, BLOCK_Y = 2.5;
export const ENEMIES = ['grzyb', 'zaba', 'pszczola', 'kulka'];

export function build(def) {
  const L = { id: def.id, name: def.name, theme: def.theme, parts: [], solids: [], coins: [], stars: [], powers: [], enemies: [], flags: [], pipes: [], signs: [], lava: [], doors: [], goal: null, boss: null };
  let main = null, branch = null, head = 'N', cam = {};
  const solid = (o) => { o.on = true; o.bump ??= 0; o.dx = o.dy = o.dz = 0; o.id = L.solids.length; L.solids.push(o); return o; };
  const rect = (cx, cz, hx, hz, top, th) => ({ x0: cx - hx, x1: cx + hx, z0: cz - hz, z1: cz + hz, y0: top - th, y1: top });

  const out = (x, z) => (Math.abs(x) > Math.abs(z) ? { fx: Math.sign(x), fz: 0 } : { fx: 0, fz: Math.sign(z) || 1 }); // z rury wyskakujemy w stronę środka wyspy
  for (const [w, l, o = {}, ...items] of def.parts) {
    const prev = o.br === 2 ? branch : main, h = o.h || (o.br ? 'N' : head);
    if (!o.br && !o.at) head = h;
    const [fx, fz, rx, rz] = DIR[h], hx = h === 'N' ? w / 2 : l / 2, hz = h === 'N' ? l / 2 : w / 2, g = o.g || 0, sx = o.x || 0;
    let cx = 0, cz = -l / 2, top = 0;
    if (o.at) { cx = main.cx + o.at[0]; top = main.top + o.at[1]; cz = main.cz + o.at[2]; }
    else if (prev) {
      cx = prev.cx + fx * (prev.hx + g + l / 2) + rx * sx; cz = prev.cz + fz * (prev.hz + g + l / 2) + rz * sx; top = prev.top + (o.y || 0);
    }
    const t = o.t || 'g';
    if (!o.br && !o.at) cam = o.cam ? { yaw: YAW[h], ...o.cam } : o.h ? { yaw: YAW[h] } : cam;
    const P = { i: L.parts.length, w, l, t, h, cx, cz, hx, hz, top, g, main: !o.br && !o.at, theme: o.th || def.theme, cam: { yaw: YAW[h], ...cam, ...(o.br || o.at ? o.cam : null) }, at: !!o.at };
    L.parts.push(P); if (P.main) main = P; else branch = P;
    const at = (x, z) => [cx + rx * x + fx * (z - l / 2), cz + rz * x + fz * (z - l / 2)];
    const s = solid({ ...rect(cx, cz, hx, hz, top, o.th_ || THICK[t]), type: t, part: P }); P.solid = s;
    if (t === 'cloud') s.thin = true;
    if (t === 'move') {
      const ax = o.ax || 'x', v = ax === 'y' ? [0, 1, 0] : ax === 'z' ? [fx, 0, fz] : [rx, 0, rz];
      Object.assign(s, { mv: v.map((k) => k * (o.amp ?? 3)), per: o.per || 5, ph: o.ph || 0, hx0: cx, hy0: top, hz0: cz, ox: 0, oy: 0, oz: 0 });
    }
    if (o.gate) P.gate = solid({ ...rect(...at(0, 0.5), h === 'N' ? w / 2 + 2 : 0.4, h === 'N' ? 0.4 : w / 2 + 2, top + 9, 9), type: 'gate', world: o.gate, part: P });
    const block = (x, z, y, kind, content) => { const [X, Z] = at(x, z), b = BLOCK / 2; return solid({ ...rect(X, Z, b, b, top + y + BLOCK, BLOCK), type: kind, content, hits: content === 'coins' ? 5 : 1, part: P, bump: 0, gy: top }); };
    const coin = (x, z, y) => { const [X, Z] = at(x, z); L.coins.push({ x: X, y: top + y, z: Z, on: true }); };

    for (const [k, a = 0, b = l / 2, c, d, e, f] of items) {
      const [X, Z] = at(a, b);
      if (k === 'coin') coin(a, b, c ?? 0.8);
      else if (k === 'line') { const st = d ?? 1.5; for (let i = 0; i < c; i++) e === 'x' ? coin(a + i * st, b, f ?? 0.8) : coin(a, b + i * st, f ?? 0.8); }
      else if (k === 'arc') for (let i = 0; i < c; i++) { const q = c > 1 ? i / (c - 1) : 0.5; coin(a, b + q * d, 1 + (e ?? 2) * 4 * q * (1 - q)); }
      else if (k === 'ring') for (let i = 0; i < c; i++) coin(a + Math.cos(i / c * 6.283) * d, b + Math.sin(i / c * 6.283) * d, 0.8);
      else if (k === '?') block(a, b, d ?? BLOCK_Y, 'q', c || 'coin');
      else if (k === 'brick') for (let i = 0; i < (c || 1); i++) block(a + i * BLOCK, b, d ?? BLOCK_Y, 'brick1', 'brick');
      else if (ENEMIES.includes(k)) {
        const ax = d || 'x', R = c ?? 2, v = ax === 'x' ? [rx, rz] : [fx, fz];
        L.enemies.push({ kind: k, x: X, y: top, z: Z, vx: v[0] * R, vz: v[1] * R, R, part: P });
      }
      else if (k === 'star') L.stars.push({ x: X, y: top + (c ?? 1.1), z: Z, i: L.stars.length, on: true, part: P });
      else if (k === 'moc') L.powers.push({ x: X, y: top + (d ?? 0.9), z: Z, kind: c, on: true, st: 'wait', t: 0 });
      else if (k === 'flaga') L.flags.push({ x: X, y: top, z: Z, i: L.flags.length, on: false, part: P });
      else if (k === 'rura') { const p = solid({ ...rect(X, Z, 0.95, 0.95, top + 1.3, 1.3), type: 'pipe', link: c, part: P, ...out(cx - X, cz - Z) }); L.pipes.push(p); }
      else if (k === 'znak') L.signs.push({ x: X, y: top, z: Z, kind: c });
      else if (k === 'lawa') { const W = h === 'N' ? c / 2 : d / 2, D = h === 'N' ? d / 2 : c / 2; L.lava.push({ x0: X - W, x1: X + W, z0: Z - D, z1: Z + D, y: top, part: P }); }
      else if (k === 'box') solid({ ...rect(X, Z, h === 'N' ? c / 2 : d / 2, h === 'N' ? d / 2 : c / 2, top + e, e), type: 'box', part: P });
      else if (k === 'plat') solid({ ...rect(X, Z, h === 'N' ? c / 2 : d / 2, h === 'N' ? d / 2 : c / 2, top + e, THICK[f || 'brick']), type: f || 'brick', thin: f === 'cloud', part: P, float: true });
      else if (k === 'tramp') solid({ ...rect(X, Z, 1, 1, top + 0.6, 0.6), type: 'jelly', part: P, float: true, small: true });
      else if (k === 'drzwi') L.doors.push({ x: X, y: top, z: Z, id: c, world: +c[0] });
      else if (k === 'boss') L.boss = { x: X, y: top, z: Z, part: P };
      else if (k === 'meta') L.goal = { x: X, y: top, z: Z };
      else throw new Error(`Poziom ${def.id}: nieznany przedmiot ${k}`);
    }
  }
  for (const p of L.pipes) { p.to = L.pipes.find((q) => q !== p && q.link === p.link); if (!p.to) throw new Error(`${def.id}: rura ${p.link} bez pary`); }
  const s0 = L.parts[0]; L.spawn = { x: s0.cx, y: s0.top, z: s0.cz + s0.hz - Math.min(3, s0.l / 2) };
  return L;
}
