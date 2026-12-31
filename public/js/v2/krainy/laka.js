// Zamkowe Wzgórza: wioska, rzeka z mostem, zamek na skale, wiatrak i drzewo-olbrzym.
const MUR = { style: 'mur', c: [0xe9dfcf, 0xcdbfae] }, G = Math.PI / 2;
export default { id: 'laka', name: 'Zamkowe Wzgórza', theme: 'laka', size: 76, base: 2, water: 0, limit: 72, seed: 11, build(b) {
  const riv = [[-80, 10], [-34, 3], [0, 0], [30, -5], [80, 2]];
  b.noise(0.3).hill(44, 24, 24, 8).flat(44, 24, 4, 0, 9.4, 5).hill(-48, 34, 17, 3).hill(-58, -46, 20, 6).hill(56, -44, 22, 7).hill(20, 58, 12, 2)
    .flat(0, 32, 13, 14, 2, 8).flat(0, -36, 24, 18, 2, 6).flat(-46, -22, 9, 0, 2, 6).flat(42, -26, 9, 0, 2.2, 6).flat(-44, 26, 7, 0, 1.2, 5)
    .river(riv, 7, -2.2).river([[-44, 26], [-44.1, 26]], 5, -0.9).land(66, -4, 9);
  const P = 0xf0cf94; b.road([[0, 60], [0, 12], [0, -14]], 2.2, P).road([[0, 32], [22, 30], [40, 32]], 1.6, P).road([[0, 32], [-20, 30], [-36, 27]], 1.6, P).road([[0, -14], [-22, -12], [-38, -18]], 1.6, P).road([[0, -14], [26, -14], [38, -22]], 1.6, P).spot(0, 32, 7, P);
  // wioska
  b.house(-13, 38, G, 7, 8, 4, 0xe8524a); b.house(13, 40, -G, 7, 8, 4, 0x3f8df0); b.house(-13, 22, G, 6, 7, 3.4, 0xffa63d); b.house(13, 23, -G, 6, 9, 5, 0x9b5de5);
  b.cyl(0, 32, 2.2, 0.8, { style: 'gladka', c: [0xe9dfcf, 0xcdbfae] }); b.deco('fontanna', 0, 32);
  // most przez rzekę i słupki w wodzie
  b.arch(0, 8, 2, 0, -8, 2, 1.4, 4, 6); for (const [i, x] of [[0, -14], [1, -19], [2, -24], [3, -29]]) b.pole(x, 2 + (i % 2) * 2 - 1, 5 + i * 0.6, { y: -3, r: 0.45 });
  // zamek: skała, mury, dziedziniec, wieże
  const Y = 8; b.box(0, -36, 40, 28, 6, { style: 'klif', climb: [0], cw: 5, cx: -12 }); b.ramp(0, -10, 2, 0, -22.2, Y, 6, { solid: true });
  for (const [x, z] of [[-17, -25], [17, -25], [-17, -47], [17, -47]]) { b.cyl(x, z, 3, 7, { y: Y, ...MUR }); b.deco('blanki', x, z, { k: 3 }); }
  for (const s of [-1, 1]) { b.box(s * 9.5, -25, 9, 1.8, 3.6, { y: Y, ...MUR }); b.box(s * 17, -36, 1.8, 16.4, 3.6, { y: Y, ...MUR }); } b.box(0, -47, 28, 1.8, 3.6, { y: Y, ...MUR });
  b.ramp(-13.7, -28, Y, -13.7, -34.5, Y + 3.6, 2.2, { solid: true, ...{ c: [0xe9dfcf, 0xcdbfae] } });
  const keep = b.box(0, -39, 11, 9, 9, { y: Y, ...MUR, climb: [1], cw: 3 }); b.deco('brama', 0, -34.5, { y: Y }); b.box(4.6, -35, 1, 1, 1, { y: Y + 9, ...MUR }); b.box(-4.6, -35, 1, 1, 1, { y: Y + 9, ...MUR }); b.box(-4.6, -43, 1, 1, 1, { y: Y + 9, ...MUR }); b.box(4.6, -43, 1, 1, 1, { y: Y + 9, ...MUR });
  const tw = b.cyl(-1, -40, 2.4, 6.5, { y: Y + 9, ...MUR }); b.vine(-1, -37.6, 0, 2, Y + 9, tw.y1); b.deco('choragiew', -1, -40.9);
  // przejście po murach na dach zamku
  b.slab(-9, -40, 3, 3, Y + 5.6, { style: 'deska' }); b.slab(-7.4, -44, 3, 2.4, Y + 7.6, { style: 'deska' });
  // wiatrak: skrzydła wożą na dach
  const w = b.cyl(44, 24, 3.2, 10, { style: 'gladka', c: [0xe8524a, 0xfff1d8] }), wy = w.y1; for (let i = 0; i < 4; i++) b.move(44, 29, 3, 2.4, wy - 1.5, { k: 'wheel', R: 6.6, per: 16, ph: i * G }, { style: 'deska' }); b.deco('os', 44, 27.5, { y: wy - 1.7 });
  // drzewo-olbrzym
  const T = b.cyl(-46, -22, 2.6, 17, { style: 'pien' }), ty = T.y1; b.spiral(-46, -22, 4.2, 3.4, 10.5, 0.6, 0.85, 2.8, { style: 'grzyb' }); b.vine(-46, -19.4, 0, 2.6, 9.5, ty + 0.1); b.disc(-46, -22, 7.5, ty, { thin: true, style: 'korona', th: 2.4 }); b.disc(-52, -27, 3.6, ty + 2.2, { thin: true, style: 'korona', th: 2 }); b.disc(-41, -27.5, 3.2, ty + 4, { thin: true, style: 'korona', th: 2 }); b.slab(-46, -16.4, 3.4, 3, 10.2, { style: 'grzyb', th: 0.35 });
  // skała dla żabki i schodki skalne za zamkiem
  b.cyl(-56, 34, 3.2, 7.2, { style: 'klif' }); b.box(42, -42, 10, 9, 5, { style: 'klif', climb: [0], yaw: 0.4 }); b.box(48, -48, 7, 7, 9.5, { style: 'klif', climb: [0], yaw: 0.4 });
  // pokój w rurze: skaczące grzyby w chmurach
  const B = 400, by = 40; b.disc(B, 0, 6, by, { style: 'ziemia', th: 3 }); b.tramp(B, -10, { y: by - 1 }); b.disc(B, -18, 3.4, by + 4, { th: 2 }); b.move(B - 5, -25, 4, 4, by + 5, { k: 'lin', v: [5, 0, 0], per: 6 }); b.box(B, -34, 9, 6, 9, { y: by - 1, style: 'klif', climb: [0], cw: 6 }); b.disc(B, -29.6, 3.6, by + 4, { th: 2 });
  b.pipe(B, 3.4, 'A', Math.PI); b.pipe(24, -46, 'A', 0);
  // las
  b.forest(-30, -50, 24, 22, ['tree', 'apple']).forest(36, 48, 20, 12, ['tree', 'apple']).forest(-50, 10, 18, 10, ['tree']).forest(58, -20, 18, 12, ['tree', 'apple']).forest(-30, 50, 18, 12, ['apple', 'tree']).forest(20, -58, 14, 8, ['tree']);
  // gwiazdy
  b.star('Najwyższa wieża zamku', -1, -40, tw.y1 + 1.3); b.star('Korona olbrzyma', -41, -27.5); b.star('Na dachu wiatraka', 44, 24); b.star('Żabi skok', -56, 34, undefined, { need: 'zaba' });
  b.shards('Pięć dachów wioski', [[-13, 38], [13, 40], [-13, 22], [13, 23], [0, 32, 5.6]], 0, 27);
  b.gang('Grzybki z polany', [b.enemy('grzyb', 38, -24, 2), b.enemy('grzyb', 46, -24, 2, 0), b.enemy('grzyb', 42, -31, 2.5), b.enemy('grzyb', 42, -21, 2)], 42, -26);
  b.star('Tajemnica rury', B, -34); b.star('Skalne schody', 48, -48);
  // monety, bloczki, stworki, pomoc
  b.line(0, 56, 0, 42, 6).ring(0, 32, 4.4, 10).line(0, 7, 0, -7, 6).line(0, -11, 0, -21, 5).ring(44, 24, 2.2, 6).line(-14, 1, -29, 1, 4, [3.4, 5]).column(-12, -21.3, 3, 7.4, 4).line(-17, -31, -17, -41, 5).ring(-46, -22, 6, 10).column(-46, -18.6, 11, 18, 4).line(B, -8, B, -13, 3, [by + 2, by + 6]).ring(-44, 26, 4, 8, 0.7).line(28, -14, 36, -21, 4).ring(0, -30, 3, 8);
  b.block(-4, 48, 'coins').block(4, 48, 'grow').block(-6, -30, 'magnet').block(24, 30, 'boots').block(-24, 30, 'coins').block(6, -30, 'coins').power(17, -47, 'wings').power(-17, -25, 'star');
  b.enemy('zaba', -40, 22, 2); b.enemy('zaba', -47, 31, 1.5); b.enemy('grzyb', 6, 14, 2); b.enemy('grzyb', -8, -16, 2.5); b.enemy('kulka', 0, -30, 5); b.enemy('grzyb', 24, 34, 2, 0); b.enemy('pszczola', -11, -34, 2);
  b.sign(-4, 53, 'ruch').sign(4, 44, 'potrojny').sign(-8, -19, 'wspin').sign(-34, 30, 'przejmij').sign(5, 13, 'czapka');
  b.npc(4, 35, 'krolik', 'Na zamkowej wieży świeci gwiazda!', 0.4).npc(-38, -14, 'mis', 'Wejdź po grzybach na drzewo-olbrzyma!').npc(38, 33, 'kotek', 'Skrzydła wiatraka zawiozą cię na dach!', 0.6);
  b.flag(5, 10).flag(-6, -28).flag(-40, -12).flag(38, 30); b.balloon(-9, 52); b.start(0, 56);
  b.deco('namiot', 34, -30).deco('beczki', 9, 32, { yaw: 1 }).deco('lawka', -5, 27).deco('latarnia', -4, 12).deco('latarnia', 4, -11).deco('latarnia', -4, 40).deco('wozek', 8, 28, { yaw: 0.6 }); void keep;
} };
