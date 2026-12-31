// Kraina Wulkanu: rzeki lawy, kuźnia z kołami, ściany skalne i krater z Gluciakiem.
const G = Math.PI / 2, SK = { style: 'klif' }, ZE = { style: 'gladka', c: [0xffc46b, 0xa8623a] }, CE = { style: 'mur', c: [0xe8a878, 0xa8623a] };
export default { id: 'wulkan', name: 'Kraina Wulkanu', theme: 'wulkan', size: 78, base: 3, water: 0, liquid: 'lawa', limit: 68, seed: 67, build(b) {
  b.noise(0.4).hill(-48, 36, 16, 5).flat(0, 46, 14, 10, 3, 6).flat(0, -30, 24, 0, 3, 5).flat(44, -4, 13, 0, 3, 6).flat(-44, -6, 11, 0, 3, 6).river([[-80, 22], [-30, 20], [-6, 14], [16, 16], [40, 24], [80, 22]], 8, -2.5).river([[-24, 18], [-26, -20], [-34, -44], [-40, -80]], 6, -2.5).river([[24, 16], [26, -18], [32, -44], [38, -80]], 6, -2.5).rim(64, 18, 11);
  const P = 0xe8b48a; b.road([[0, 58], [0, 28]], 2.2, P).road([[0, 6], [0, -8]], 2.2, P).road([[0, 40], [-26, 38], [-40, 34]], 1.6, P).road([[0, 40], [26, 40], [44, 36]], 1.6, P).spot(44, -4, 9, P);
  // mosty nad lawą
  b.arch(0, 25, 3, 0, 5, 3, 1.4, 4, 7); b.arch(-18, -4, 3, -34, -4, 3, 1.2, 3, 6); b.arch(18, -4, 3, 34, -4, 3, 1.2, 3, 6);
  // wulkan: ścieżka dookoła, ściany do wspinania, krater z areną
  const z0 = -30, R = [23, 18.5, 14.5], Y = [8, 13, 18]; R.forEach((r, i) => b.cyl(0, z0, r, Y[i], { ...SK, y: i ? Y[i - 1] : 0, y1: Y[i] }));
  const wall = (i, a, w = 4) => b.vine(Math.sin(a) * R[i], z0 + Math.cos(a) * R[i], a, w, (i ? Y[i - 1] : 3) + 0.02, Y[i]); wall(0, -0.35, 5); wall(1, 0.5); wall(2, -0.4); wall(1, -1.7); wall(2, 1.6);
  b.ramp(12, 2, 3, 8, z0 + 21.6, Y[0], 4, { solid: true, style: 'rampa' }); const at = (a, r) => [Math.sin(a) * r, z0 + Math.cos(a) * r];
  for (const [i, a0, a1] of [[1, 0.9, 2.0], [2, 2.3, 3.6]]) { const n = 7, r = R[i] + 1; for (let k = 0; k < n; k++) b.ramp(...at(a0 + (a1 - a0) * k / n, r), Y[i - 1] + 5 * k / n, ...at(a0 + (a1 - a0) * (k + 1) / n, r), Y[i - 1] + 5 * (k + 1) / n, 2.6, { solid: true, style: 'rampa', deep: 3 }); b.box(...at(a1 + 0.1, R[i] - 0.4), 3, 3, 0.5, { y: Y[i] - 0.5, ...SK, yaw: a1 }); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.31; b.cyl(...at(a, 13.6), 1.1, 1.6 + (i % 3) * 0.7, { ...SK, y: Y[2] }); } b.boss(0, z0);
  // kuźnia: koła z platformami i kominy
  b.box(46, -6, 14, 12, 6, { ...CE, climb: [0], cw: 4 }); for (const x of [42, 50]) { b.cyl(x, -9, 1.6, 7, { y: 9, ...CE }); b.deco('dym', x, -9); } for (let i = 0; i < 4; i++) b.move(36, -10, 3, 3, 7, { k: 'wheel', R: 4.6, yaw: G, per: 13, ph: i * G }, { ...ZE, style: 'gondola', th: 0.5 }); b.slab(46, -9, 4, 3, 13.4, { style: 'deska' });
  // skaczące kamienie nad lawą i słupy
  for (const [i, [x, z]] of [[-10, 22], [-15.5, 18], [-21, 20], [-26.5, 16.5]].entries()) b.fall(x, z, 3.2, 3.2, 2.6 + i * 0.5); b.box(-33, 20, 6, 6, 8, { y: -2.5, ...SK });
  for (const [i, [x, z]] of [[26, -14], [27.5, -19], [28.5, -24], [30, -29]].entries()) b.pole(x, z, 8 + i, { y: -2.6, r: 0.5, style: 'slup' }); b.box(37, -36, 9, 8, 7, { ...SK });
  // zachodnie skały i półka żabki
  b.box(-46, -10, 14, 12, 5.5, { ...SK, yaw: 0.25, climb: [1], cw: 4 }); b.box(-50, -15, 8, 8, 11, { ...SK, yaw: 0.25, climb: [0], cw: 4 }); b.cyl(-44, 44, 3, 7.2, SK); b.move(-39, -20, 0, 0, 5, { k: 'lin', v: [0, 4, 0], per: 7 }, { r: 2, ...ZE });
  // most z przycisku do wyspy na lawie
  const K = [0, 1, 2, 3].map((i) => b.slab(12 + i * 4.4, 21 - i * 0.9, 3, 3, 3 + i * 0.6, { style: 'deska', hid: true })); b.button(8, 31, K); b.cyl(30.5, 17.5, 2.8, 7.6, { y: -2.5, ...ZE });
  b.house(-14, 48, G, 6, 7, 3.6, 0xe8524a, { wall: [0xffd9b0, 0xffd9b0] }); b.house(14, 48, -G, 6, 7, 3.6, 0x9b5de5, { wall: [0xffd9b0, 0xffd9b0] }); b.house(26, 46, -0.8, 6, 6, 3.4, 0xffa63d, { wall: [0xffd9b0, 0xffd9b0] });
  const B = 400, U = 40; b.disc(B, 0, 5.5, U, { style: 'ziemia', th: 3 }); b.box(B - 3, -12, 2, 9, 9, { y: U - 2, ...CE }); b.box(B + 3, -12, 2, 9, 9, { y: U - 2, ...CE }); b.slab(B, -11, 4, 11, U - 0.4, ZE); b.vine(B, -17, 0, 3.6, U - 0.4, U + 7); b.box(B, -19.5, 8, 5, 9, { y: U - 2, ...CE }); b.move(B, -27, 4, 4, U + 7, { k: 'lin', v: [4, 0, 0], per: 6 }, ZE); b.pole(B, -34, 9, { y: U + 4, r: 0.45 }); b.disc(B, -40.5, 4, U + 10, { style: 'ziemia', th: 2 });
  b.pipe(B, 3.2, 'A', Math.PI); b.pipe(-20, -46, 'A', 0.5, b.h(-20, -46));
  b.forest(34, 48, 12, 7, ['crystal', 'spike']).forest(-30, 48, 14, 10, ['spike', 'crystal']).forest(50, 14, 10, 6, ['spike']).forest(-50, 12, 10, 6, ['crystal']).forest(0, -58, 9, 5, ['spike']).forest(56, -24, 10, 6, ['crystal', 'spike']);
  b.star('Gluciak w kraterze', 0, z0, Y[2] + 1.4, { hid: true, boss: true }); b.star('Komin kuźni', 46, -9); b.star('Gorące kamienie', -33, 20); b.star('Słupy nad lawą', 37, -36); b.star('Skalna iglica', -50, -15); b.star('Lawowa żabka', -44, 44, undefined, { need: 'zaba' }); b.star('Wyspa z przycisku', 30.5, 17.5); b.star('Wąski kanion', B, -40.5);
  b.shards('Kryształy wulkanu', [0.2, 1.5, 2.8, 4.1, 5.3].map((a, i) => { const [x, z] = at(a, i % 2 ? 16.4 : 20.7); return [x, z, (i % 2 ? Y[1] : Y[0]) + 1.1]; }), 0, z0 + 20.6);
  b.line(0, 56, 0, 34, 7).line(0, 24, 0, 6, 6).ring(0, z0, 20.8, 16, Y[0] + 0.9).ring(0, z0, 16.6, 12, Y[1] + 0.9).ring(46, -4, 4, 8).ring(-46, -9, 3, 6).ring(37, -36, 2.6, 6).line(-19, -4, -33, -4, 5).line(19, -4, 33, -4, 5).line(-10, 22, -26.5, 16.5, 4, [4, 5.6]).column(B, -16, U + 1, U + 6, 4);
  b.block(-4, 48, 'coins').block(4, 48, 'grow').block(-4, 0, 'fire').block(4, 0, 'coins').block(38, 4, 'magnet').block(-38, 0, 'coins').power(-8, z0 + 20.6, 'fire').power(40, 40, 'wings').power(12, z0 + 12, 'star');
  b.enemy('zaba', -36, 40, 2); b.enemy('zaba', -30, 34, 2); b.enemy('grzyb', 6, 42, 2); b.enemy('kulka', 0, -1, 4); b.enemy('grzyb', 42, 6, 2); b.enemy('kulka', -44, 2, 3); b.enemy('grzyb', 44, -2, 2); b.enemy('pszczola', 54, 8, 2);
  b.sign(-5, 34, 'lawa').sign(-4, -3, 'wspin').sign(-28, 42, 'przejmij'); b.npc(5, 34, 'mis', 'W kraterze mieszka Gluciak. Skacz mu na głowę!').npc(36, 0, 'krolik', 'Na kominie kuźni świeci gwiazda.', -0.4).npc(12, 34, 'kotek', 'Ciekawe, co robi ten przycisk?', 0.3);
  b.flag(4, 2).flag(-37, -1).flag(37, 2).flag(5, z0 + 16.4, Y[1]); b.balloon(-8, 54); b.start(0, 55); b.deco('latarnia', -4, 28).deco('latarnia', 4, 28).deco('beczki', 38, -2);
} };
