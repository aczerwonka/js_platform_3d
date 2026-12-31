// Miasto w Chmurach: wielka chmura, magiczna fasola, tęczowe mosty, podniebne ogrody i lot pszczółki.
const G = Math.PI / 2, CH = { style: 'chmura' }, ZL = { style: 'gladka', c: [0xffe9a8, 0xf0b050] }, MA = { style: 'mur', c: [0xffffff, 0xd5cbff] }, TE = { style: 'tecza', t: 0.45 };
export default { id: 'chmury', name: 'Miasto w Chmurach', theme: 'chmury', size: 80, base: 10, limit: 200, seed: 53, build(b) {
  b.noise(0.4).hill(-20, -6, 14, 3).hill(22, 18, 12, 2).flat(0, 30, 10, 10, 10, 6).flat(0, -22, 12, 0, 10, 6).land(42, -500, 1, 0.1);
  b.road([[0, 40], [0, -12]], 2.2, 0xffe9c0).road([[0, 6], [26, 4], [36, 0]], 1.7, 0xffe9c0).road([[0, 6], [-26, 8], [-36, 8]], 1.7, 0xffe9c0).spot(0, -22, 7, 0xffe9c0);
  // fasola: liście do skakania, łodyga do wspinania, na górze podniebny pałac
  const U = 32; b.cyl(0, -22, 1.6, 21.5, { style: 'lodyga' }); b.vine(0, -20.4, 0, 2, 10, U + 0.2); b.spiral(0, -22, 4, 12, U - 7, 1, 2.1, 3.2, { style: 'lisc' });
  for (const [x, z, r] of [[0, -34, 11], [-9, -40, 7], [9, -40, 7]]) b.disc(x, z, r, U, { ...CH, th: 2.4 }); b.slab(0, -23.6, 6, 6, U, { ...CH, thin: true, th: 1.2 });
  b.box(0, -39, 12, 8, 6, { y: U, ...MA, climb: [1], cw: 3 }); b.deco('brama', 0, -35, { y: U }); for (const s of [-1, 1]) { b.cyl(s * 6, -35, 1.8, 9, { y: U, ...MA }); b.deco('stozek', s * 6, -35, { c: 0x9c86f5 }); } const K = b.cyl(0, -40, 2.6, 6, { y: U + 6, ...MA }); b.vine(0, -37.4, 0, 2.2, U + 6, K.y1);
  // tęczowe mosty na dalekie chmury
  const isle = (x, z, y, r = 8) => { b.disc(x, z, r, y, { ...CH, th: 3 }); return y; }; isle(64, -4, 13, 10); isle(-66, 8, 14, 10); isle(-40, -52, 20, 8); isle(48, -52, 24, 8); isle(46, 48, 8, 9);
  b.arch(37, 0, b.h(37, 0), 55, -3, 13, 3, 3, 10, TE); b.arch(-37, 7, b.h(-37, 7), -57, 8, 14, 3, 3, 10, TE); b.arch(-62, -1, 14, -44, -45, 20, 5, 2.6, 16, TE); b.arch(10, -45, U, 41, -51, 24, 4, 2.6, 14, TE);
  // wschód: wiatraki-karuzele i dzwonnica
  b.box(66, -8, 5, 5, 11, { y: 13, ...MA, climb: [3], cw: 3 }); b.deco('dach4', 66, -8, { k: 5, c: 0xff8d8d }); b.slab(61.3, -8, 4, 3, 19, ZL); b.move(60, 14, 0, 0, 13.4, { k: 'orbit', R: 5, per: 9 }, { r: 2, ...CH }); b.move(58, 26, 0, 0, 12, { k: 'lin', v: [0, 0, 5], per: 7 }, { r: 2.2, ...CH }); b.move(53, 37, 0, 0, 10, { k: 'lin', v: [3, 1.5, 0], per: 6 }, { r: 2.2, ...CH });
  // zachód: skaczące chmurki do góry
  b.tramp(-70, 12, { r: 1.5 }); b.disc(-72, 6, 3, 20.5, CH); b.tramp(-73, 5, { r: 1 }); b.disc(-66, 0, 3, 27, CH); b.pole(-62, 4, 8, { y: 25, r: 0.45, style: 'slup' }); b.disc(-56, 8, 3, 32, CH);
  // ruchome chmurki między chmurą a niską wyspą
  for (const [x, z, y] of [[33, 32, 10.4], [38, 38, 9.6]]) b.disc(x, z, 2.4, y, { ...CH, thin: true, th: 1 }); b.house(46, 50, 3.6, 6, 6, 3.4, 0xff8d8d, { y: 8 });
  // chmurka tylko dla pszczółki
  b.disc(-26, 34, 3, 19, { ...CH, th: 1.2 }); b.disc(-34, 24, 3, 25.5, { ...CH, th: 1.2 });
  b.house(-14, 28, G, 6, 7, 3.6, 0x9c86f5); b.house(14, 28, -G, 6, 7, 3.6, 0xffb14d); b.house(-14, 16, G, 6, 6, 3.4, 0xff8fb8); b.cyl(0, 22, 2, 0.8, ZL); b.deco('fontanna', 0, 22);
  // pokój w rurze: podniebne huśtawki
  const B = 400, V = 40; b.disc(B, 0, 5.5, V, { ...CH, th: 3 }); b.move(B, -10, 4, 4, V, { k: 'lin', v: [4, 0, 0], per: 6 }, ZL); b.move(B, -18, 4, 4, V + 2, { k: 'lin', v: [0, 2.4, 0], per: 5 }, ZL); for (let i = 0; i < 4; i++) b.move(B, -29, 3.2, 3, V + 7, { k: 'wheel', R: 5, yaw: G, per: 14, ph: i * G }, { style: 'gondola', th: 0.5 }); b.disc(B, -39, 4, V + 9, { ...CH, th: 2 });
  b.pipe(B, 3.2, 'A', Math.PI); b.pipe(24, -12, 'A', 0);
  b.forest(-16, -4, 14, 9, ['puff']).forest(24, 18, 12, 7, ['puff', 'balloon']).forest(-26, 20, 9, 4, ['puff']).forest(20, -20, 10, 4, ['puff']);
  b.star('Podniebny pałac', 0, -40); b.star('Dzwonnica za tęczą', 66, -8, 27); b.star('Skaczące chmurki', -56, 8); b.star('Ogród w dole', 46, 48, 14.6); b.star('Koniec tęczy', 48, -52); b.star('Lot pszczółki', -34, 24, undefined, { need: 'pszczola' }); b.star('Podniebne huśtawki', B, -39);
  b.shards('Kolory tęczy', [[46, -1.5, 17.2], [-47, 7.5, 16.2], [-53, -23, 23.6], [26, -48, 33.4], [0, 22, 14.4]], 0, 12);
  b.gang('Burzowe grzybki', [b.enemy('grzyb', -42, -50, 2), b.enemy('grzyb', -38, -55, 2), b.enemy('kulka', -40, -49, 3)], -40, -52);
  b.line(0, 30, 0, 26, 3).line(0, 18, 0, -12, 9).line(38, 0, 54, -3, 6, [13.5, 14.6]).line(-39, 7, -56, 8, 6, [14, 15.6]).ring(64, -4, 7, 10).ring(-66, 8, 6, 8).ring(0, -29.4, 3, 8, U + 0.9).column(0, -19.6, 13, 30, 7).ring(48, -52, 5, 8).ring(46, 48, 7, 10);
  b.block(-4, 34, 'coins').block(4, 34, 'wings').block(-5, 4, 'coins').block(60, -1, 'coins').block(-64, 13, 'magnet').block(-5, -31, 'coins').power(48, -48, 'star').power(-46, -54, 'boots');
  b.enemy('pszczola', -24, 28, 2); b.enemy('pszczola', 28, 10, 2); b.enemy('zaba', 10, 8, 2); b.enemy('grzyb', -6, 0, 2); b.enemy('kulka', 0, -14, 4); b.enemy('zaba', -30, 2, 2); b.enemy('grzyb', 66, 1, 2);
  for (const s of [0, 1, 2, 3]) { b.coin(-26 + Math.cos(s * 1.57) * 1.8, 34 + Math.sin(s * 1.57) * 1.8); b.L.coins.at(-1).need = 'pszczola'; }
  b.sign(5, 17, 'lec').sign(-5, -15, 'wspin').sign(-19, 34, 'przejmij'); b.npc(5, 24, 'mis', 'Wejdź po fasoli do podniebnego pałacu!').npc(30, 8, 'krolik', 'Tęcza to też most!', 0.5).npc(-32, 10, 'kotek', 'Pszczółka doleci tam, gdzie nie doskoczysz.', -0.4);
  b.flag(4, -8).flag(58, 0).flag(-60, 12).flag(6, -30, U); b.balloon(-6, 33); b.start(0, 33); b.deco('latarnia', -4, 12).deco('latarnia', 4, 0).deco('lawka', 5, 30);
} };
