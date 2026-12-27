// Power-upy: czas 0 = do końca poziomu
export const POWERS = {
  grow: { icon: '🍄', name: 'Duży Fikuś!', time: 0 },
  fire: { icon: '🔥', name: 'Ogniste kule!', time: 0 },
  wings: { icon: '🚁', name: 'Trzymaj A i szybuj!', time: 0 },
  star: { icon: '🌟', name: 'Tęczowa moc!', time: 10 },
  magnet: { icon: '🧲', name: 'Magnes!', time: 25 },
  boots: { icon: '👟', name: 'Szybkie buty!', time: 15 },
};
export function givePower(g, kind) {
  const p = g.p; p.pow[kind] = POWERS[kind].time || Infinity;
  g.ev('power', p.x, p.y + 1, p.z, { kind });
}
export function stepPowers(g, dt) {
  const p = g.p;
  for (const k in p.pow) if (p.pow[k] > 0 && p.pow[k] !== Infinity && (p.pow[k] -= dt) <= 0) { p.pow[k] = 0; g.ev('powerend', p.x, p.y, p.z, { kind: k }); }
  for (const o of g.L.powers) {
    if (!o.on) continue;
    o.t += dt;
    const dx = p.x - o.x, dy = p.y + 0.6 - o.y, dz = p.z - o.z, d = Math.hypot(dx, dy, dz);
    if (o.st === 'pop') { o.y += dt * 2.6 * Math.max(0, 1 - o.t); if (o.t > 0.7) o.st = 'seek'; } // wyskakuje z bloczka, potem sam leci do dziecka
    else if (o.st === 'seek' && d < 12 && d > 0.1) { const v = Math.min(8, 2 + o.t * 2) * dt / d; o.x += dx * v; o.y += dy * v; o.z += dz * v; }
    if (d < 1.15 * p.size && o.t > 0.35 && p.mode === 'play') { o.on = false; givePower(g, o.kind); }
  }
}
