// Zatoka Piratów: laguna ze statkiem, latarnia morska, piramida, pomosty i palmy do wspinania.
const G = Math.PI / 2, PIA = { style: 'mur', c: [0xffe2a0, 0xeab96c] }, DR = { style: 'deska' };
export default { id: 'plaza', name: 'Zatoka Piratów', theme: 'plaza', size: 78, base: 2.2, water: 0, limit: 74, seed: 23, build(b) {
  b.noise(0.35).hill(-52, 20, 18, 5).hill(28, 40, 16, 2).flat(-42, -34, 17, 17, 2.4, 6).flat(46, -36, 8, 0, 5, 9).flat(0, 48, 12, 8, 2, 6).flat(48, 22, 9, 0, 2, 5).river([[0, -2], [0.1, -2]], 34, -3).river([[0, -30], [0, -80]], 15, -3).river([[30, 0], [80, -4]], 7, -2).land(66, -4, 10);
  b.road([[0, 60], [0, 36]], 2.2, 0xfff0c0).road([[0, 46], [-26, 34], [-38, 8], [-42, -12]], 1.8, 0xfff0c0).road([[0, 46], [28, 34], [44, 24]], 1.8, 0xfff0c0);
  // pomost, statek piratów, maszty
  b.slab(0, 24, 4, 20, 1.1, DR); for (const z of [16, 24, 32]) for (const s of [-1, 1]) b.pole(s * 2.2, z, 5, { y: -3.2, r: 0.28 });
  const D = 3.4; b.box(0, -4, 9, 20, 6.6, { y: D - 6.6, style: 'kadlub' }); b.ramp(0, 14.2, 1.1, 0, 5.8, D, 2.4, DR); b.box(0, -12, 9, 5, 2.4, { y: D, style: 'kadlub' }); b.ramp(3, -6, D, 3, -9.8, D + 2.4, 2, DR); b.ramp(0, -13.5, D + 2.4, 0, -19.5, D + 4, 1.4, { ...DR, t: 0.3 });
  b.pole(0, -3, 11, { y: D, r: 0.35 }); b.disc(0, -3, 1.9, D + 11, { style: 'deska', thin: true }); b.pole(0, -11, 7.5, { y: D + 2.4, r: 0.35 }); b.disc(0, -11, 1.6, D + 9.9, { style: 'deska', thin: true }); b.deco('zagiel', 0, -3, { y: D + 4.6 }).deco('zagiel', 0, -11, { y: D + 4.6, k: 0.75 });
  // tratwy po lagunie i słupy w wodzie prowadzące do skalnej bramy
  b.move(-15, 2, 4, 4, 0.7, { k: 'orbit', R: 5, per: 14 }, DR); b.move(16, 6, 4, 4, 0.7, { k: 'lin', v: [6, 0, 0], per: 9 }, DR);
  const A = [[13, -22], [8.5, -27], [3, -31], [-3, -34], [-8, -38.5]]; A.forEach(([x, z], i) => b.pole(x, z, 6.4 + i * 0.7, { y: -3.2, r: 0.5, style: 'slup' })); b.cyl(-9, -45, 3.6, 7, { y: -1, style: 'klif' }); b.cyl(9, -47, 3.2, 7, { y: -1, style: 'klif', }); b.slab(0, -46, 16, 5, 8, { style: 'klif', th: 2 }); b.cyl(-9, -45, 2, 2, { y: 8, style: 'klif' });
  // piramida schodkowa ze ścianami do wspinania
  let y = 0; for (const [i, r] of [15, 11.4, 7.8, 4.2].entries()) { const h = i ? 4 : 3; b.box(-42, -36, r * 2, r * 2, h, i ? { y, ...PIA, climb: [i % 2 ? 0 : 1], cw: 4 } : { ...PIA, climb: [0], cw: 5 }); y = b.top(-42, -36); }
  b.ramp(-24, -28, b.h(-24, -28), -28.4, -28, b.h(-42, -36) + 3, 4, { solid: true, c: PIA.c }); b.ramp(-29, -44, b.h(-42, -36) + 3, -32.4, -44, b.h(-42, -36) + 7, 3, { solid: true, c: PIA.c }); b.box(-42, -36, 3, 3, 1, { y, style: 'gladka', c: [0xffd23e, 0xf0a020] });
  // latarnia morska
  const L = b.cyl(46, -36, 3.4, 17, { style: 'pasy', c: [0xffffff, 0xe8524a] }), ly = L.y1, g0 = b.h(46, -36); b.spiral(46, -36, 4.9, g0 + 1, ly - 0.2, 0, 2, 3, { style: 'gladka', c: [0xfff0d0, 0xd9a066] }); b.disc(46, -36, 4, ly + 0.3, { style: 'gladka', c: [0xffffff, 0xe8524a], th: 0.5 }); b.deco('lampa', 46, -36);
  // skały nad zatoką
  b.box(-56, 10, 12, 10, 6, { style: 'klif', yaw: 0.3, climb: [1], cw: 4 }); b.box(-60, 0, 8, 9, 9.5, { style: 'klif', yaw: 0.3, climb: [0] }); b.arch(-54, 13, b.top(-56, 10), -40, 30, 4, 1.5, 2, 7, DR);
  // chmurka dla pszczółki
  b.disc(48, 22, 3.6, 13, { style: 'chmura', thin: true }); b.disc(56, 12, 2.6, 18, { style: 'chmura', thin: true });
  // chatki i palmy
  b.house(26, 46, -0.6, 6, 7, 3.4, 0x35b3a0); b.house(-24, 48, 0.7, 6, 7, 3.4, 0xff8a5a); b.house(36, 36, -1.2, 5, 6, 3.2, 0xffc928);
  const PM = [[-12, 44], [14, 38], [-22, 30], [40, 12], [-34, 20]]; for (const [x, z] of PM) b.tree(x, z, 'palm', 2.2);
  b.forest(-40, 40, 20, 12, ['palm', 'palm', 'parasol']).forest(46, 44, 18, 10, ['palm', 'parasol']).forest(58, -20, 14, 8, ['palm']).forest(-56, -14, 14, 6, ['palm']).forest(-24, -56, 10, 5, ['palm']);
  // pokój w rurze: tor przez wodospad skrzyń
  const B = 400, U = 40; b.box(B, 0, 10, 10, 3, { y: U - 3, style: 'ziemia' }); for (let i = 0; i < 4; i++) b.fall(B + (i % 2 ? 2.5 : -2.5), -9 - i * 4.6, 3.4, 3.4, U + i * 0.8); b.box(B, -29, 9, 6, 3, { y: U, style: 'ziemia' }); b.pole(B, -34.5, 9, { y: U - 2, r: 0.45 }); b.pole(B, -39, 11, { y: U - 2, r: 0.45 }); b.box(B, -45, 8, 7, 5, { y: U + 4, style: 'klif' });
  b.pipe(B, 3, 'A', Math.PI); b.pipe(-30, 2, 'A', G);
  // przycisk na statku otwiera kładkę do gwiazdy
  const K = [0, 1, 2, 3].map((i) => b.slab(8.5 + i * 4.2, -4 - i * 1.4, 2.6, 2.6, D + 0.6 + i * 0.9, { ...DR, hid: true })); b.button(-2.8, 3, K); b.disc(26, -10, 2.8, D + 4.6, { style: 'gladka', c: [0xffd23e, 0xf0a020] });
  b.star('Bocianie gniazdo', 0, -3); b.star('Szczyt piramidy', -42, -36); b.star('Światło latarni', 46, -36, ly + 4.2 - 1.6); b.star('Skalna brama', 9, -47, 9.3); b.star('Lot pszczółki', 56, 12, undefined, { need: 'pszczola' }); b.star('Tajna kładka', 26, -10); b.star('Skrzynie w chmurach', B, -45);
  b.shards('Wspinaczka po palmach', PM.map(([x, z]) => [x, z, b.top(x, z) + 1]), 0, 40);
  b.gang('Bąble z plaży', [b.enemy('kulka', 50, 28, 3), b.enemy('kulka', 40, 28, 2.5, 0), b.enemy('grzyb', 46, 14, 2)], 42, 18);
  b.line(0, 56, 0, 48, 4).line(0, 32, 0, 16, 7).line(0, 13, 0, 7, 4, [2.6, 4]).column(0.9, -3, 5.5, 13, 5).ring(0, -4, 14, 14, 0.7).line(-26, 34, -36, 14, 6).ring(-42, -36, 13, 12).ring(-42, -36, 9.6, 8).column(46.2, -31.1, 6.6, 6.6, 1).ring(-60, 0, 2.6, 6).line(B, -9, B, -23, 4, U + 2);
  A.forEach(([x, z], i) => b.coin(x, z, -3.2 + 6.4 + i * 0.7 + 1));
  b.block(-5, 50, 'coins').block(5, 50, 'grow').block(-40, 6, 'fire').block(36, 28, 'magnet').block(-2, -12.6, 'coins').block(-48, 24, 'coins').power(-60, 0, 'star').power(26, -30, 'boots');
  b.enemy('pszczola', 44, 20, 2); b.enemy('zaba', -34, 26, 2); b.enemy('grzyb', -30, -20, 2); b.enemy('zaba', 24, 34, 2); b.enemy('grzyb', 0, -1, 2.4, G); b.enemy('kulka', -26, 40, 3);
  for (const s of [0, 1, 2, 3]) { b.coin(48 + Math.cos(s * 1.57) * 2, 22 + Math.sin(s * 1.57) * 2); b.L.coins.at(-1).need = 'pszczola'; }
  b.sign(-5, 40, 'plywaj').sign(-9, 40, 'wspin').sign(52, 26, 'przejmij').sign(-34, -14, 'wspin');
  b.npc(4, 38, 'kotek', 'Po maszcie wejdziesz do bocianiego gniazda!').npc(-32, -16, 'mis', 'Piramida ma cztery piętra. Wspinaj się!', 0.5).npc(38, -28, 'krolik', 'Kręte schody prowadzą na latarnię.', -0.4);
  b.flag(3, 34).flag(-36, -14).flag(38, -24).flag(40, 26); b.balloon(-8, 52); b.start(0, 56); b.deco('beczki', 2.6, 4, { y: D }).deco('lodka', 14, 30, { yaw: 0.7, y: 0.1 }).deco('lodka', -18, 14, { yaw: -0.5, y: 0 }).deco('wozek', 20, 40, { yaw: 1 });
} };
