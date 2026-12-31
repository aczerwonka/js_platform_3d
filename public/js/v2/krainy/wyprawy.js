// Dwie długie wyprawy w każdej krainie, każda zbudowana wokół żywiołu tej krainy. Wchodzi się rurą ze znakiem.
import { Trasa } from '../trasa.js';
const A = 650, B = 960, G = Math.PI / 2;
const gl = (a, b) => ({ style: 'gladka', c: [a, b] });
export const WYPRAWY = {
  // ---------- WIATR ----------
  laka(b) {
    const Z = { style: 'ziemia' }, M = { style: 'mur', c: [0xe9dfcf, 0xcdbfae] }, D = { style: 'deska', th: 0.5 };
    let t = new Trasa(b, 'W1', A, 40, Z, [8, 49, 'wiatr']); t.sign('wiatr');
    t.g(3).p(6, 5, { coins: 3 }).g(0.4).wind(2.2, 7).g(0.4).p(7, 7).flag().enemy('grzyb').g(3.4, 1, 45).p(4, 4, D).g(3.4, 1).p(4, 4, D).g(0.4).wind(2.2, 9).g(0.4, 0, 45).p(8, 8, { ...M, th: 9 }).coins(4, 4);
    t.wall(6, 7, 7, M).flag().star('Wietrzna baszta', 7.2, 0, 0); { const [x, z] = t.mid(); b.wind(x, z, 1.7, t.y - 1, t.y + 6.4); } // gwiazda wysoko nad basztą, w wietrze
    t.g(0.5).p(12, 2, D).coins(9, 5).g(0.4, 0, -45).wind(2.2, 6).g(0.3).wind(2.2, 6).g(0.4).p(6, 6).flag().g(3).p(3, 3, { ...D, type: 'fall' }).g(3, 0.8).p(3, 3, { ...D, type: 'fall' }).g(3, 0.8).p(3, 3, { ...D, type: 'fall' }).g(3).p(6, 6).enemy('grzyb');
    t.g(0.4, 0, -45).wind(2.4, 12).g(0.4).p(9, 9, { ...M, th: 6 }).flag(3).coins(5, 4).g(3.2, 1).p(5, 5, M).g(0.4).wind(2.2, 8).g(0.4).end('Na szczycie wichury');
    t = new Trasa(b, 'W2', B, 50, Z, [-34, 40, 'wiatr']); t.sign('wiatr');
    t.g(0.4).wind(2.4, 5).g(0.3, -3).wind(2.4, 4).g(0.3, -3).wind(2.4, 4).g(0.4).p(7, 7).flag().g(0.5).p(10, 2, D).coins(8, 4).g(0.4, 0, 45).wind(2.4, 5).g(0.3, -4).wind(2.4, 5).g(0.3, -4).wind(2.4, 5).g(0.3, -4).wind(2.4, 5).g(0.4).p(8, 8, { ...M, th: 5 }).flag(2.6).enemy('zaba');
    { const [x, z] = t.mid(0, 9), y = t.y; b.wind(x, z, 2.4, y - 7, y + 6); const [x2, z2] = t.mid(0, 14.5); b.disc(x2, z2, 3, y + 5, Z); b.star('Ukryta polana', x2, z2, y + 6.3); b.column(x, z, y + 1, y + 5, 3); }
    { const [x, z] = t.at(9.5); for (let i = 0; i < 4; i++) b.move(x, z, 3.4, 3.4, t.y + 5, { k: 'wheel', R: 6, yaw: t.yaw - G, per: 20, ph: i * G }, { style: 'gondola', th: 0.5 }); } t.g(18.5, 5).p(6, 6).flag().coins(3, 3);
    t.wall(7, 6, 6, M).g(3.4, 0, -45).p(3, 3, D).g(3.4, 1).p(3, 3, D).g(3.4, 1).p(3, 3, D).g(0.4).wind(2.4, 10).g(0.3, -5).wind(2.4, 6).g(0.4).p(7, 7).flag().enemy('kulka').g(0.4, 0, -45).wind(2.2, 14).g(0.4).end('Szybowcowy szlak');
    // wiatr także w samej krainie: z łąki na wzgórze wiatraka
    b.wind(30, 34, 2, b.h(30, 34) - 1, b.h(30, 34) + 9).column(30, 34, b.h(30, 34) + 2, b.h(30, 34) + 8.6, 4);
  },
  // ---------- ARMATY ----------
  plaza(b) {
    const P = { style: 'ziemia' }, K = { style: 'kadlub' }, D = { style: 'deska', th: 0.5 }, S = { style: 'mur', c: [0xffe2a0, 0xeab96c] };
    let t = new Trasa(b, 'W1', A, 40, P, [8, 50, 'armata']); t.sign('armata');
    t.g(3).d(3.4).gun(30, 2, 0, 8).flag(3).enemy('grzyb').g(2.6, 0.8).pole(8).g(3.6, 3).pole(9).g(3.4, 3).p(6, 6, K).coins(3, 3).g(3).d(3, D).gun(34, 4, 45, 11).flag(3);
    t.wall(7, 7, 7, S).coins(4, 3).g(3.4).p(3, 3, D).g(3.4, 1).p(3, 3, D).g(3).d(3.2, K); { const m = t.mid(0, 0), y = t.y; void m; void y; } t.gun(38, -6, 45, 14).flag(3).enemy('zaba');
    { const y = t.y, [x, z] = t.mid(0, 10); b.disc(x, z, 3, y, P); b.gun(x, z, [...(([u, v]) => [u, y + 14, v])(t.mid(0, 32))], { y, arc: 8 }); const q = t.mid(0, 32); b.disc(q[0], q[1], 3.4, y + 14, K); b.star('Skarb za chmurą', q[0], q[1], y + 15.3); b.gun(...t.mid(1.8, 33.4), [...(([u, v]) => [u, y, v])(t.mid(0, 0))], { y: y + 14, arc: 5 }); }
    { const [x, z] = t.at(6); b.move(x, z, 4, 4, t.y, { k: 'lin', v: [Math.sin(t.yaw) * 2.6, 0, Math.cos(t.yaw) * 2.6], per: 7 }, D); const [u, v] = t.at(16); b.move(u, v, 4, 4, t.y + 1, { k: 'lin', v: [Math.cos(t.yaw) * 3, 0, -Math.sin(t.yaw) * 3], per: 7 }, D); } t.g(21.5, 1).p(8, 7, K).flag(2.4).coins(5, 4);
    t.g(3).d(3, D).gun(26, 10, -45, 12, 4).g(3, 1).p(4, 4, D).g(3, 1).p(4, 4, D).g(3, 1).d(3, K).gun(40, 2, -45, 14).flag(3).star('Armatni slalom', 1.4, 0, -3).wall(9, 7, 7, S).g(3).d(3, D).gun(36, 0, 0, 10).g(2).end('Admirał armat');
    t = new Trasa(b, 'W2', B, 45, K, [-20, 44, 'armata']); t.p(12, 7).coins(9, 5).enemy('grzyb').g(0, 2.4).p(5, 7).flag();
    t.g(2.4, 1).pole(9).g(3.4, 3).pole(10).g(3.2, 3.4).d(2.4, D).coins(0, 1).g(3.4, -1, 45).p(10, 3, D).coins(7, 4).g(3).p(14, 8, K).flag(3).enemy('kulka').g(0, 2.4).p(5, 8, K).gun(32, -4, 45, 9, 4.4).flag(3);
    for (let i = 0; i < 4; i++) t.g(3.2, i % 2 ? -0.6 : 1.2, i % 2 ? 20 : -20).p(3, 3, { ...D, type: 'fall' }); t.g(3).p(7, 7, S).flag().wall(6, 6, 6, S).star('Kapitański mostek').g(3).d(3, D).gun(30, 6, -45, 10, 4.4).flag(3);
    { const q = t.mid(-9, 0), y = t.y; b.disc(q[0], q[1], 2.6, y - 0, D); b.star('Wrak we mgle', ...t.mid(-14.5, 0), y + 1.9); b.disc(...t.mid(-14.5, 0), 2.6, y + 0.6, K); }
    { const [x, z] = t.at(8); for (let i = 0; i < 3; i++) b.move(x, z, 0, 0, t.y + 0.4, { k: 'orbit', R: 5, per: 12, ph: i * 2.094 }, { r: 2, ...D }); } t.g(16).p(6, 6, K).flag().g(3).d(3, D).gun(42, 8, -45, 16).g(2.4).end('Król piratów');
    // armata z plaży prosto na piramidę
    b.gun(-22, 14, [-36, 9.6, -30], { arc: 12 });
  },
  // ---------- LÓD ----------
  lod(b) {
    const L = { ...gl(0xaeeaff, 0x5fb2ec), ice: true }, S = { style: 'ziemia' }, K = { ...L, type: 'fall', th: 0.5 };
    let t = new Trasa(b, 'W1', A, 40, S, [8, 48, 'slisko']); t.sign('slisko');
    t.g(1.5).p(12, 6, L).coins(9, 5).g(3).p(9, 5, L).g(2.6, 0, 45).p(9, 4.4, L).coins(6, 4).g(2.8).p(6, 6, S).flag().enemy('grzyb');
    for (let i = 0; i < 5; i++) t.g(2.6, 0.5, i % 2 ? 24 : -24).p(4, 4, K); t.g(2.6).p(7, 7, S).flag().wall(7, 8, 7, { ...L, ice: true }).coins(5, 4);
    { const [x, z] = t.mid(0, 7.4), y = t.y; b.box(x, z, 5, 5, 1.4, { y: y - 0.4, yaw: t.yaw, ...L }); b.star('Zamarznięta grota', x, z, y + 2.3); }
    t.g(2.8, -1).p(16, 3.6, L).coins(12, 6).g(2.6, 0, -45).p(5, 5, S).flag(); { const [x, z] = t.at(6); b.move(x, z, 0, 0, t.y, { k: 'spin', per: 14 }, { r: 5.2, ...L, type: 'move' }); } t.g(12.4).p(4, 4, S).g(2.6, 1).p(4, 4, K).g(2.6, 1).p(4, 4, K).g(2.6, 1, -45).p(4, 4, K).g(2.6, 1).p(7, 7, S).flag().enemy('zaba');
    t.star('Taniec na lodzie', 1.4, 0, -2.4).wall(8, 6, 6).g(2.6).p(14, 5, L).enemy('kulka', 2).g(3, 0.6).p(10, 4, L).coins(7, 4).g(3, 0.6).end('Lodowy labirynt');
    t = new Trasa(b, 'W2', B, 110, S, [-28, 40, 'zjezdzalnia']); t.sign('zjezdzalnia');
    t.slide(22, 7).turn(18).slide(20, 5).p(8, 9).flag(3).coins(5, 3).slide(18, 6).turn(-20).slide(18, 5).turn(-20).slide(18, 5).p(8, 9).flag(3); { const [x, z] = t.mid(0, 7.4); b.box(x, z, 4, 4, 1.4, { y: t.y, yaw: t.yaw, ...L }); b.star('Zimowy taras', x, z, t.y + 2.7); }
    t.slide(24, 8).g(3.2, -2).slide(20, 6).p(8, 9).flag(3).enemy('grzyb', 2.4).turn(45).slide(16, 4).turn(18).slide(16, 4).turn(18).slide(16, 4).p(9, 9).flag(3).star('Bobslejowy zakręt', 1.4, 0, -3);
    t.slide(20, 6).g(3.2, -2).slide(16, 4).g(3.2, -2).slide(16, 4).p(8, 9).flag(3).coins(5, 4).slide(30, 10).turn(-18).slide(22, 6).end('Mistrz bobsleja');
  },
  // ---------- ZAMIENIAJĄCE SIĘ KLOCKI ----------
  cukier(b) {
    const T = { style: 'tort', c: [0xffb4d8, 0xfff0d8] }, T2 = { style: 'tort', c: [0xc8f0a8, 0x8a5134] }, F = (flip) => ({ style: 'gladka', flip, th: 0.7 });
    const run = (t, n, f, dy, turn = () => 0, w = 3.6) => { for (let i = 0; i < n; i++) t.g(f, dy, turn(i)).p(w, w, F((i + 1) % 2)).coins(0, 1); return t; }; // pierwszy skok włącza kolor 1, następny 0...
    let t = new Trasa(b, 'W1', A, 40, T, [8, 49, 'klocki']); t.sign('klocki');
    // na platformie startowej można być w dowolnym kolorze, dlatego przy starcie leżą dwa klocki obok siebie
    const pair = (t, f, dy, s = 2.1) => { t.g(f, dy); for (const k of [0, 1]) { const [x, z] = t.at(2, k ? s : -s); b.box(x, z, 3.8, 4, 0.7, { y: t.y - 0.7, yaw: t.yaw, ...F(k) }); } [t.x, t.z] = t.at(4); return t; };
    const walk = (t, n, f, dy, turn = 0) => { for (let i = 0; i < n; i++) { pair(t, f, dy); t.turn(i % 2 ? turn : -turn); } return t; };
    walk(t, 2, 2.6, 0.3).g(2.4).p(6, 7, T2).flag().coins(3, 3); walk(t, 4, 2.6, 0.6).g(2.4, 0, 45).p(7, 7, T).flag().enemy('grzyb'); walk(t, 3, 2.6, 1).g(2.4).p(6, 6, T2).star('Różowe czy niebieskie', 1.4, 0, -2);
    t.wall(6, 7, 7, T2).flag(); walk(t, 5, 2.6, 0.4, 14).g(2.4, 0, 45).p(7, 7, T).flag().enemy('zaba'); { const [x, z] = t.mid(0, 8.2), y = t.y; b.tramp(x, z, { y: y - 0.6, r: 1.5 }); const [u, v] = t.mid(0, 13); b.disc(u, v, 3, y + 4.4, T2); b.star('Galaretkowy balkon', u, v, y + 5.7); }
    walk(t, 4, 2.6, 1.2).g(2.4).p(6, 6, T2).flag(); { const [x, z] = t.at(6); b.move(x, z, 0, 0, t.y, { k: 'spin', per: 16 }, { r: 5, style: 'karuzela', th: 0.8 }); } t.g(12.2).p(4, 4, T); walk(t, 5, 2.6, 0.8, 10).g(2.4).end('Mistrz klocków');
    t = new Trasa(b, 'W2', B, 40, T2, [-22, 34, 'klocki']);
    const hop = (t, f, dy, up) => { const [x, z] = t.at(f); b.tramp(x, z, { y: t.y + dy, r: 1.7 }); b.coin(x, z, t.y + dy + 4); t.g(f + 1.7, dy + up); return t; };
    hop(t, 3.6, -0.6, 4.4); t.g(2.4).p(6, 7, T).flag().coins(3, 3); hop(t, 3.6, -0.6, 4.4); t.g(2.4, 0, 45).p(6, 6, T2); walk(t, 3, 2.6, 0.5).g(2.4).p(7, 7, T).flag().enemy('kulka', 2); t.g(2.6, 1).pole(9, { style: 'laska' }).g(3.4, 3).pole(9, { style: 'laska' }).g(3.4, 3).p(6, 6, T2).flag();
    { const q = t.mid(0, 8), y = t.y; b.pole(q[0], q[1], 10, { y: y - 2, style: 'laska', r: 0.42 }); const e = t.mid(0, 12.4); b.disc(e[0], e[1], 2.8, y + 4.6, T); b.star('Laskowy las', e[0], e[1], y + 5.9); }
    for (let i = 0; i < 3; i++) { const [x, z] = t.at(5 + i * 7.4); b.move(x, z, 0, 0, t.y + i, { k: 'spin', per: 12 + i * 2 }, { r: 3, style: 'karuzela', th: 0.8 }); b.coin(x, z, t.y + i + 1); } t.g(24.8, 2).p(7, 7, T).flag().enemy('grzyb').star('Trzy karuzele', 1.4, 0, -2.4).wall(8, 6, 6, T2);
    walk(t, 4, 2.6, 0.6, 20).g(2.4, 0, -45).p(7, 7, T).flag(); hop(t, 3.6, -0.6, 4.4); hop(t, 3.6, 0, 4.4); t.g(2.4).p(6, 6, T2).g(2.6).end('Słodki szczyt');
  },
  // ---------- KSIĘŻYC ----------
  chmury(b) {
    const C = { style: 'chmura', th: 1.8 }, Y = gl(0xffe9a8, 0xf0b050), M = { style: 'mur', c: [0xffffff, 0xd5cbff] }; b.moon(480, 1700);
    let t = new Trasa(b, 'W1', A, 40, Y, [8, 26, 'ksiezyc']); t.sign('ksiezyc');
    t.g(8).d(4, C).coins(0, 1).g(9, 2, 30).d(3.6, C).over(2, 7, 3, 4, 5).g(9, 3, 30).d(4, C).flag(1.5).enemy('grzyb').g(9, 4).d(3, C).g(9, 4, -45).d(3, C).coins(0, 1).g(8, 4).p(8, 8, { ...M, th: 6 }).flag(3);
    { const [x, z] = t.mid(0, 14), y = t.y; b.disc(x, z, 3.4, y + 5, C); b.star('Gwiezdny balkon', x, z, y + 6.4); }
    { const [x, z] = t.at(9); b.move(x, z, 0, 0, t.y + 1, { k: 'lin', v: [Math.cos(t.yaw) * 6, 0, -Math.sin(t.yaw) * 6], per: 9 }, { r: 2.8, ...C }); } t.g(18, 3).d(4, C).flag(1.5).g(0).wall(12, 7, 7, M).coins(4, 3).g(10, -2, -45).d(3, C).g(10, -2).d(3, C).coins(0, 1).g(10, 3).d(3, C).g(9, 5).p(8, 8, Y).flag(3).enemy('zaba').star('Księżycowe kroki', 1.4, 0, -3);
    for (let i = 0; i < 3; i++) { const [x, z] = t.at(10); b.move(x, z, 3.6, 3.6, t.y + 5, { k: 'wheel', R: 5, yaw: t.yaw - G, per: 18, ph: i * 2.094 }, { style: 'gondola', th: 0.5 }); } t.g(20, 6).d(4, C).flag(1.5).g(9, 5, 45).d(3, C).g(9, 5).d(3, C).g(9, 5).end('Księżycowy spacer');
    t = new Trasa(b, 'W2', B, 30, Y, [-9, 10, 'ksiezyc']); // spiralna wieża w niebo
    let n = 0; const up = (k, f = 7, dy = 4.6, a = 50, r = 2.8, o = C) => { for (let i = 0; i < k; i++) { t.g(f, dy, a).d(r, o); if (++n % 2) t.coins(0, 1); } }; up(4); t.g(6, 3, 45).p(7, 7, { ...M, th: 3 }).flag().enemy('grzyb'); t.wall(14, 6, 6, M).flag(); up(3, 8, 5, -50); t.g(7, 4).p(7, 7, Y).flag().star('Pół drogi do gwiazd', 1.4, 0, -2.4);
    { const [x, z] = t.mid(0, 13), y = t.y; b.disc(x, z, 3, y + 4, C); const q = t.mid(0, 25); b.disc(q[0], q[1], 3, y + 8, C); b.star('Zagubiona kometa', q[0], q[1], y + 9.4); }
    t.g(8, 5, -50).d(2.6, { ...C, type: 'fall', th: 0.7 }).g(8, 5, -50).d(2.6, { ...C, type: 'fall', th: 0.7 }).g(8, 5, -50).d(2.6, { ...C, type: 'fall', th: 0.7 }).g(7, 4).p(7, 7, Y).flag().enemy('kulka'); up(4, 8, 5.4, 45, 2.6); t.g(8, 4).end('Gwiezdna wieża');
  },
  // ---------- LAWA I GEJZERY ----------
  wulkan(b) {
    const K = { style: 'klif' }, D = { style: 'deska', th: 0.5 }, X = gl(0xb889d0, 0x6b4a8c);
    let t = new Trasa(b, 'W1', A, 40, K, [8, 48, 'lawagora']); t.sign('lawagora'); b.L.rise = { x: A, z: -20, w: 90, y0: 27, y1: 200 };
    const floor = (a, w = 6) => { t.g(2.8, 1.6, a).p(4, 4, X).g(2.8, 1.6).p(w, w, K); return t; };
    t.g(2.8, 1).p(6, 6).coins(3, 3); floor(45).flag(); t.wall(6, 6, 6); floor(45).enemy('grzyb'); t.g(2.8, 1.4).p(3, 3, { ...D, type: 'fall' }).g(2.8, 1.4).p(3, 3, { ...D, type: 'fall' }); floor(45).flag(); t.g(2.6, 1).pole(9).g(3.2, 3.6).pole(9).g(3.2, 3.6).p(6, 6).flag().star('Szybszy niż lawa', 1.4, 0, -2);
    t.wall(8, 6, 6); floor(45).coins(3, 3); floor(45, 7).flag(); { const [x, z] = t.mid(0, 8), y = t.y; b.box(x, z, 4, 4, 1.4, { y: y + 0.4, yaw: t.yaw, ...X }); b.star('Skalna półka', x, z, y + 3.1); }
    { const [x, z] = t.at(5); b.move(x, z, 4, 4, t.y + 3, { k: 'lin', v: [0, 3, 0], per: 7 }, D); } t.g(9.6, 6).p(6, 6).flag(); t.wall(7, 6, 6); floor(45); t.g(2.6, 1).pole(10).g(3.2, 5).p(6, 6).flag(); floor(-45); t.g(2.8, 1.4).end('Ucieczka przed lawą'); b.L.rise.y1 = t.y - 6;
    t = new Trasa(b, 'W2', B, 45, K, [-26, 42, 'gejzer']); t.sign('gejzer'); const E = { per: 5, v: 12 };
    t.g(0.4).wind(2.3, 7, E).g(0.4).p(7, 7).flag().enemy('grzyb').g(3, 0.8, 45).p(4, 4, X).g(0.4).wind(2.3, 8, { ...E, ph: 0.3 }).g(0.4).p(7, 7).flag().g(3).p(3.4, 3.4, { ...D, type: 'fall' }).g(3, 1).p(3.4, 3.4, { ...D, type: 'fall' }).g(3, 1, 45).p(6, 6, X).flag().wall(7, 7, 7).coins(4, 3);
    { const [x, z] = t.mid(0, 6.4), y = t.y; b.wind(x, z, 2.2, y - 6, y + 9, { ...E, ph: 0.5 }); const q = t.mid(0, 12); b.disc(q[0], q[1], 3, y + 8, X); b.star('Na czubku gejzera', q[0], q[1], y + 9.3); }
    { const [x, z] = t.at(5.5); b.move(x, z, 4, 4, t.y, { k: 'lin', v: [Math.sin(t.yaw) * 2, 0, Math.cos(t.yaw) * 2], per: 6 }, D); } t.g(11, 0.6).p(6, 6).flag().enemy('zaba').star('Gorące źródła', 1.4, 0, -2).g(0.4, 0, -45).wind(2.3, 9, E).g(0.4).p(4, 4, X).g(0.4).wind(2.3, 9, { ...E, ph: 0.4 }).g(0.4).p(7, 7).flag().wall(8, 6, 6);
    t.g(2.8).p(3.4, 3.4, X).g(2.8, 1.2, -45).p(3.4, 3.4, X).g(2.8, 1.2).p(6, 6).flag().g(0.4).wind(2.4, 14, E).g(0.4).end('Serce wulkanu');
  },
};
