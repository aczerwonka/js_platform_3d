// Śnieżny Szczyt: piętrowa góra, lodowe ściany, kolejka linowa, zamarznięte jezioro i wielka zjeżdżalnia.
const G = Math.PI / 2, SN = { style: 'klif' }, LOD = { style: 'gladka', c: [0xc9f2ff, 0x7cc4f5] };
export default { id: 'lod', name: 'Śnieżny Szczyt', theme: 'lod', size: 78, base: 2, water: 0, limit: 66, seed: 37, build(b) {
  b.noise(0.45).hill(-46, 34, 18, 5).hill(50, -40, 20, 6).flat(0, -26, 25, 0, 2, 7).flat(40, 24, 13, 0, 1, 7).flat(0, 48, 12, 10, 2, 7).flat(-44, -6, 8, 0, 2, 6).river([[-60, -50], [-34, -40], [-32, 10], [-10, 22], [14, 20], [26, 4], [32, -40], [44, -60]], 6, -2).rim(62, 17, 11);
  b.road([[0, 58], [0, 28], [0, 10]], 2.2, 0xcfe0f5).road([[0, 40], [24, 34], [34, 28]], 1.6, 0xcfe0f5).road([[0, 40], [-24, 30], [-40, 8]], 1.6, 0xcfe0f5); b.L.slips.push({ x: 40, z: 24, r: 13 }); b.spot(40, 24, 12.6, 0xa9e2ff);
  b.arch(0, 28, 2, 0, 13, 2, 1.2, 4, 6); b.arch(-41, 4, 2, -20, -8, 2.2, 1.5, 3, 7); b.arch(37, 8, 1.4, 18, -6, 2.2, 1.6, 3, 7);
  // góra: cztery piętra. Każde da się zdobyć rampą albo ścianą
  const z0 = -28, R = [21, 15.5, 10, 5], Y = [7, 13, 19, 25]; R.forEach((r, i) => b.cyl(0, z0, r, Y[i] - (i ? Y[i - 1] : 2), i ? { y: Y[i - 1], ...SN } : { y: 0, h: 0, ...SN, y1: Y[0] }));
  const wall = (i, a, w = 4) => b.vine(Math.sin(a) * R[i], z0 + Math.cos(a) * R[i], a, w, (i ? Y[i - 1] : 2) + 0.02, Y[i]);
  wall(0, 0.75); wall(1, -0.5); wall(2, 0.6, 3); wall(3, -0.3, 2.4); wall(3, 2.6, 2.4);
  const by = (a, r) => [Math.sin(a) * r, z0 + Math.cos(a) * r]; const rampA = (i, a0, a1, w) => { const r = R[i] + w / 2 - 0.3, n = 7; for (let k = 0; k < n; k++) { const p = by(a0 + (a1 - a0) * k / n, r), q = by(a0 + (a1 - a0) * (k + 1) / n, r), lo = i ? Y[i - 1] : 2; b.ramp(...p, lo + (Y[i] - lo) * k / n, ...q, lo + (Y[i] - lo) * (k + 1) / n, w, { solid: true, style: 'rampa', deep: 3 }); } const e = by(a1 + Math.sign(a1 - a0) * 0.09, R[i] - 0.2); b.box(...e, 3.2, 3.2, 0.5, { y: Y[i] - 0.5, ...SN, yaw: a1 }); };
  rampA(0, -1.0, -2.0, 3); rampA(1, 1.4, 2.7, 2.8); rampA(2, -1.2, -3.2, 2.6);
  // zjeżdżalnia ze szczytu aż do wioski
  b.slab(4.6, z0 + 6.6, 4, 4, Y[2] + 0.4, LOD); b.ramp(7, z0 + 8, Y[2], 12, 2, 10.5, 3.6, { style: 'slizg', type: 'slide', t: 0.6 }); b.ramp(12, 2, 10.5, 9, 34, 3, 3.6, { style: 'slizg', type: 'slide', t: 0.6 });
  // kolejka linowa na drugie piętro
  b.move(-29, -9, 4, 4, 8.2, { k: 'lin', v: [12, 5.6, -7], per: 16, ph: -G }, { style: 'gondola' }); b.slab(-41.5, -1.2, 5, 5, 2.7, { style: 'deska' }); b.deco('slup', -45, 1, { k: 1.2 }); b.slab(-14.3, -18.6, 4, 4, 13, { style: 'deska' });
  // lodowe filary na rzece i jaskinia za wodospadem
  for (const [i, [x, z]] of [[-31, -14], [-33, -19.5], [-31.5, -25], [-33.5, -30.5]].entries()) b.fall(x, z, 3, 3, 1.4 + i * 0.7, { c: [0xa5e5ff, 0x5aa9e6] }); b.box(-34, -40, 9, 8, 6.4, { ...SN, climb: [0] });
  // wieża z sopli na jeziorze
  b.cyl(40, 24, 2.6, 8, { ...LOD }); b.vine(40, 26.6, 0, 2.6, null, b.top(40, 24)); for (const [a, h] of [[0.8, 2.2], [2.2, 4.4], [3.6, 6.4]]) b.cyl(40 + Math.sin(a) * 5.4, 24 + Math.cos(a) * 5.4, 1.5, h, LOD);
  // półka dla żabki i skały
  b.box(-50, 26, 7, 7, 7.2, { ...SN, yaw: 0.5 }); b.box(48, -30, 10, 9, 5.5, { ...SN, yaw: -0.4, climb: [0] }); b.box(52, -38, 7, 7, 10, { ...SN, yaw: -0.4, climb: [0] }); b.slab(44, -22, 3, 3, 4.4, LOD);
  b.house(-13, 48, 0.9, 6, 7, 3.4, 0xe0485a); b.house(14, 50, -0.9, 6, 7, 3.4, 0x3f8df0); b.house(-22, 38, 1.2, 5, 6, 3.2, 0x35b34a); b.deco('iglo', 20, 42, { yaw: -0.8 }).deco('iglo', 56, 14, { yaw: -1.2 });
  // pokój w rurze: lodowa karuzela
  const B = 400, U = 40; b.disc(B, 0, 5.5, U, { style: 'ziemia', th: 3 }); b.move(B, -13, 0, 0, U + 0.4, { k: 'spin', per: 12 }, { r: 5, style: 'karuzela' }); b.move(B, -25, 3.6, 3.6, U + 1, { k: 'orbit', R: 4, per: 7 }, LOD); b.box(B, -36, 8, 7, 10, { y: U - 4, ...SN, climb: [0], cw: 5 }); b.disc(B, -31.3, 2.6, U + 1.4, { ...LOD });
  b.pipe(B, 3.2, 'A', Math.PI); b.pipe(24, -48, 'A', 0);
  b.forest(-46, 30, 16, 14, ['pine', 'pine', 'snowman']).forest(20, 56, 12, 8, ['pine']).forest(-24, 54, 12, 8, ['pine', 'snowman']).forest(46, 44, 12, 8, ['pine']).forest(50, -14, 12, 9, ['pine']).forest(-50, -24, 12, 9, ['pine']).forest(0, -58, 12, 8, ['pine']);
  b.star('Najwyższy szczyt', 0, z0); b.star('Lodowa wieża na jeziorze', 40, 24); b.star('Pękające kry', -34, -40); b.star('Wysoka półka żabki', -50, 26, undefined, { need: 'zaba' }); b.star('Orle gniazdo', 52, -38); b.star('Lodowa karuzela', B, -36);
  b.shards('Szalony zjazd', [0.12, 0.45, 0.8].map((k) => [7 + 5 * k, z0 + 8 + 22 * k, Y[2] - 8.5 * k + 1]).concat([0.25, 0.6].map((k) => [12 - 3 * k, 2 + 32 * k, 10.5 - 7.5 * k + 1])), 9, 40);
  b.gang('Śnieżne kulki', [b.enemy('kulka', 34, 18, 3), b.enemy('kulka', 46, 30, 3), b.enemy('kulka', 40, 32, 3)], 33, 30);
  b.line(0, 56, 0, 32, 7).line(0, 27, 0, 14, 6).ring(0, z0, 18, 14).ring(0, z0, 12.6, 10).ring(0, z0, 7.5, 8).ring(40, 24, 9, 12).line(-41, 3, -22, -7, 6).line(-31, -14, -33, -30, 4, [3, 5]).ring(-44, -6, 3, 6);
  b.block(-4, 50, 'coins').block(4, 50, 'grow').block(-4, 8, 'fire').block(12, -38, 'coins', 9.8).block(0, -15, 'wings', 15.6).block(30, 34, 'coins').power(24, -26, 'magnet').power(-46, -10, 'star');
  b.enemy('zaba', -42, 22, 2); b.enemy('zaba', -34, 34, 2); b.enemy('grzyb', -4, 34, 2); b.enemy('grzyb', 6, 4, 2); b.enemy('kulka', 0, -10.5, 4); b.enemy('grzyb', -44, -10, 2); b.enemy('pszczola', 44, -4, 2);
  b.sign(8, 46, 'potrojny').sign(9, -4, 'wspin').sign(-36, 26, 'przejmij'); b.npc(-5, 36, 'mis', 'Ze szczytu góry prowadzi zjeżdżalnia!').npc(-40, 12, 'krolik', 'Kolejka zawiezie cię na górę.', 0.5).npc(28, 34, 'kotek', 'Uwaga, na jeziorze jest ślisko!', -0.5);
  b.flag(4, 11).flag(-38, 6).flag(30, 30).flag(0, -37, Y[2]); b.balloon(-8, 56); b.start(0, 55); b.deco('latarnia', 4, 30).deco('latarnia', -4, 11).deco('lawka', -6, 44);
} };
