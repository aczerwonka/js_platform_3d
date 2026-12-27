// Palety, wzory podłoża i dekoracje światów
import { ball, box, cone, cyl, half, ring, rock, star, merge, canvasTex } from './geo.js';

export const THEMES = {
  laka: { top: 0x7ddc4e, side: 0xc98a4b, box: 0xffc65c, fog: 0xbfeaff, sky: [0x3fa4f5, 0xd5f4ff], sea: 0x9fdcff, spot: 0xffffff, tint: 0x58b83c, tex: 'grass', bridge: [0xd99a56, 0xc4813f] },
  plaza: { top: 0xffe291, side: 0xe3a65f, box: 0xff9d76, fog: 0xb5f1f5, sky: [0x2f9bf0, 0xcdf7ff], sea: 0x35cfe0, spot: 0xc9fbff, tint: 0xe8bd62, tex: 'sand', bridge: [0xc98d55, 0xb57a45] },
  lod: { top: 0xeefaff, side: 0x7fb6ec, box: 0x9ad7ff, fog: 0xd3e2ff, sky: [0x6f7fe8, 0xe9f0ff], sea: 0x6d9fe6, spot: 0xe6f3ff, tint: 0xb4d9f7, tex: 'ice', bridge: [0xb08a6b, 0xa07a5c] },
  cukier: { top: 0xffb4d8, side: 0xa9673f, box: 0xfff0b8, fog: 0xffe3f1, sky: [0xff9ecb, 0xfff3d9], sea: 0xffcfe4, spot: 0xffffff, tint: 0xff86bd, tex: 'candy', bridge: [0xfff1d6, 0xff8fa8] },
  chmury: { top: 0xfdfbff, side: 0xb6a6f2, box: 0xffd98a, fog: 0xffd3c4, sky: [0x6a6cf0, 0xffcdb0], sea: 0xf6a9b8, spot: 0xffe6dc, tint: 0xd5cbff, tex: 'cloud', bridge: [0xff8d8d, 0xffd66b] },
  wulkan: { top: 0xc99be0, side: 0x7e5199, box: 0xffbe5c, fog: 0xffcf9e, sky: [0x9a5be0, 0xffd09a], sea: 0xff8a3c, spot: 0xffdc6b, tint: 0x8d5f80, tex: 'rock', bridge: [0x9a6a58, 0x845545] },
};

// wzór podłoża: szachownica 2x2 m; lewa górna kratka musi mieć biały środek (patrz UV0 w geo.js)
const cache = {};
export function groundTex(kind) {
  return (cache[kind] ||= canvasTex(256, 256, (g, w) => {
    const h = w / 2; g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = { grass: '#e6f2dc', sand: '#f7ecd8', ice: '#e2eefa', candy: '#ffeaf4', cloud: '#e9e6fb', rock: '#eadfe8' }[kind]; g.fillRect(h, 0, h, h); g.fillRect(0, h, h, h);
    g.strokeStyle = g.fillStyle = { grass: '#cfe6bf', sand: '#ecdab8', ice: '#cfe2f5', candy: '#ffd3e6', cloud: '#dcd6f7', rock: '#d6c5d2' }[kind]; g.lineWidth = 5; g.lineCap = 'round';
    for (const [x, y] of [[22, 24], [100, 100], [150, 30], [220, 96], [30, 220], [104, 160], [170, 170], [232, 226]]) {
      g.beginPath();
      if (kind === 'grass') { g.moveTo(x - 6, y - 5); g.lineTo(x - 2, y + 5); g.moveTo(x + 6, y - 5); g.lineTo(x + 2, y + 5); g.stroke(); }
      else if (kind === 'sand') { g.arc(x, y, 9, 3.5, 5.9); g.stroke(); }
      else if (kind === 'ice') { g.moveTo(x - 9, y + 9); g.lineTo(x + 9, y - 9); g.stroke(); }
      else { g.arc(x, y, kind === 'cloud' ? 10 : 6, 0, 7); g.fill(); }
    }
  }, { repeat: true }));
}
export function seaTex() {
  return (cache.sea ||= canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.fillStyle = '#fff';
    for (const [x, y, r] of [[50, 60, 26], [78, 66, 20], [30, 70, 16], [170, 40, 18], [192, 44, 13], [120, 160, 30], [152, 168, 22], [94, 170, 18], [220, 190, 16], [204, 196, 11], [40, 214, 13]]) { g.beginPath(); g.ellipse(x, y, r, r * 0.55, 0, 0, 7); g.fill(); }
  }, { repeat: true }));
}

// dekoracje: wysokie (osobne siatki, mogą się robić przezroczyste) i niskie (scalone z ziemią)
const T = {
  tree: () => [cyl(0.2, 0.3, 1.5, 7, 0x9a6234, { y: 0.75 }), ball(0.95, 0x4fbf3f, { y: 2.1, c2: 0x2f9138 }), ball(0.7, 0x6fd64c, { x: 0.5, y: 2.6, z: 0.2, c2: 0x3fa53c }), ball(0.62, 0x5fca46, { x: -0.5, y: 2.5, z: 0.3, c2: 0x3fa53c })],
  apple: () => [...T.tree(), ball(0.15, 0xff4b3e, { x: 0.3, y: 2.2, z: 0.95, seg: 7 }), ball(0.15, 0xff4b3e, { x: -0.5, y: 2, z: 0.85, seg: 7 }), ball(0.15, 0xff4b3e, { x: 0.75, y: 2.65, z: 0.75, seg: 7 })],
  palm: () => [...[0, 1, 2, 3].map((i) => cyl(0.17, 0.22, 0.75, 7, i % 2 ? 0xc08a50 : 0xb07a44, { x: i * i * 0.07, y: 0.35 + i * 0.68, rz: -i * 0.09 })), ...[0, 1, 2, 3, 4, 5].map((i) => ball(0.9, i % 2 ? 0x3fb950 : 0x5fd05a, { x: 0.62 + Math.cos(i * 1.047) * 0.8, y: 2.75, z: Math.sin(i * 1.047) * 0.8, ry: -i * 1.047, rz: -0.35, sx: 1, sy: 0.12, sz: 0.36, seg: 8 })), ball(0.2, 0x8a5a30, { x: 0.8, y: 2.6, z: 0.25, seg: 7 }), ball(0.2, 0x8a5a30, { x: 0.45, y: 2.55, z: 0.25, seg: 7 })],
  parasol: () => [cyl(0.06, 0.06, 2.3, 6, 0xffffff, { y: 1.1, rz: 0.12 }), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => paintWedge(i))],
  pine: () => [cyl(0.2, 0.26, 0.8, 7, 0x8a5c3c, { y: 0.4 }), ...[0, 1, 2].flatMap((i) => [cone(1.1 - i * 0.27, 1.15, 9, 0x2f9a86, { y: 1.25 + i * 0.7, c2: 0x1f7570 }), cone(0.75 - i * 0.2, 0.62, 9, 0xffffff, { y: 1.56 + i * 0.72 })])],
  snowman: () => [ball(0.62, 0xffffff, { y: 0.55 }), ball(0.45, 0xffffff, { y: 1.35 }), ball(0.06, 0x222233, { x: -0.15, y: 1.45, z: 0.4, seg: 6 }), ball(0.06, 0x222233, { x: 0.15, y: 1.45, z: 0.4, seg: 6 }), cone(0.08, 0.35, 6, 0xff8a2a, { y: 1.33, z: 0.55, rx: 1.57 }), cyl(0.3, 0.3, 0.4, 10, 0xe0485a, { y: 1.9 }), cyl(0.46, 0.46, 0.06, 12, 0xe0485a, { y: 1.72 }), ring(0.38, 0.1, 0x3f8df0, { y: 1.02, rx: 1.57 })],
  lolly: () => [cyl(0.09, 0.09, 1.9, 7, 0xffffff, { y: 0.95 }), cyl(0.85, 0.85, 0.28, 20, 0xff5f9e, { y: 2.4, rx: 1.57 }), ring(0.55, 0.1, 0xffffff, { y: 2.4, z: 0.13 }), ring(0.25, 0.1, 0xffffff, { y: 2.4, z: 0.13 })],
  cane: () => [...[0, 1, 2, 3, 4].map((i) => cyl(0.18, 0.18, 0.42, 9, i % 2 ? 0xffffff : 0xff4f6d, { y: 0.2 + i * 0.42 })), ...[0, 1, 2, 3].map((i) => ring(0.42, 0.18, i % 2 ? 0xff4f6d : 0xffffff, { x: 0.42, y: 2.1, rz: i * 0.785, arc: 0.785 }))],
  puff: () => [cyl(0.14, 0.2, 1.4, 7, 0xffc979, { y: 0.7 }), ball(0.85, 0xffffff, { y: 2, c2: 0xffc4d6 }), ball(0.6, 0xffffff, { x: 0.6, y: 1.85, c2: 0xffc4d6 }), ball(0.6, 0xffffff, { x: -0.6, y: 1.9, c2: 0xffc4d6 })],
  balloon: () => [cyl(0.02, 0.02, 1.7, 4, 0xffffff, { y: 0.85 }), ball(0.6, 0xff6b7d, { y: 2.2, sy: 1.15, c2: 0xe03d63 }), cone(0.12, 0.16, 6, 0xe03d63, { y: 1.5 })],
  spike: () => [cone(0.75, 2.4, 6, 0x7b5273, { y: 1.1, c2: 0x55385a }), cone(0.45, 1.4, 6, 0x8d6084, { x: 0.65, y: 0.65, c2: 0x55385a }), cone(0.16, 0.5, 6, 0xffa13d, { y: 2.1 })],
  crystal: () => [0, 1, 2, 3].map((i) => cyl(0, 0.26 - i * 0.03, 1.7 - i * 0.28, 5, [0xff9d4a, 0xffd35c, 0xff6f8f, 0xffb45c][i], { x: [0, 0.4, -0.35, 0.1][i], y: 0.75 - i * 0.12, z: [0, 0.1, 0.15, 0.4][i], rz: [0, -0.35, 0.4, 0][i], rx: i === 3 ? 0.4 : 0, c2: 0xd8485f })),
};
const paintWedge = (i) => cone(1.2 - i * 0.13, 0.62 - i * 0.02, 12, i % 2 ? 0xffffff : 0xff5f6d, { x: 0.14, y: 2.3 + i * 0.045 });
const L = {
  flower: (r) => { const c = [0xff6f91, 0xffd23e, 0xffffff, 0xb07bff][Math.floor(r() * 4)]; return [cyl(0.03, 0.03, 0.4, 4, 0x3a9a35, { y: 0.2 }), ...[0, 1, 2, 3, 4].map((i) => ball(0.1, c, { x: Math.cos(i * 1.257) * 0.13, y: 0.42, z: Math.sin(i * 1.257) * 0.13, seg: 6, seg2: 4 })), ball(0.09, c === 0xffd23e ? 0xff8a3a : 0xffd23e, { y: 0.45, seg: 6, seg2: 4 })]; },
  tuft: () => [-0.5, 0, 0.5].map((a) => cone(0.09, 0.5, 4, 0x4fae35, { x: a * 0.25, y: 0.22, rz: -a * 0.8 })),
  bush: () => [ball(0.5, 0x58c843, { y: 0.25, c2: 0x35963a, seg: 9 }), ball(0.38, 0x6ed64c, { x: 0.45, y: 0.2, c2: 0x35963a, seg: 9 })],
  shell: () => [half(0.26, 0xff9fa8, { sz: 0.8, sy: 0.8 }), ball(0.07, 0xffffff, { z: 0.2, y: 0.05, seg: 6 })],
  starfish: () => [star(0.28, 0xff7a5c, { rx: -1.57, y: 0.05, d: 0.04 })],
  snowheap: () => [half(0.55, 0xffffff, { sy: 0.5 }), half(0.35, 0xffffff, { x: 0.5, sy: 0.5 })],
  ice: () => [rock(0.3, 0x9ee4ff, { y: 0.2 }), rock(0.18, 0xc9f2ff, { x: 0.3, y: 0.12 })],
  gum: (r) => [half(0.34, [0x7be07b, 0xffd23e, 0xb07bff, 0x5fd0f0][Math.floor(r() * 4)], { sy: 1.25 })],
  sprinkle: (r) => [0, 1, 2].map((i) => cyl(0.05, 0.05, 0.28, 5, [0xffffff, 0xffd23e, 0x5fd0f0][i], { x: r() - 0.5, y: 0.06, z: r() - 0.5, rz: 1.57, ry: r() * 3 })),
  puffy: () => [half(0.45, 0xffffff, { sy: 0.7 }), half(0.32, 0xffffff, { x: 0.45, sy: 0.7 })],
  goldstar: () => [star(0.2, 0xffd23e, { y: 0.35, d: 0.05 })],
  stone: () => [rock(0.32, 0x7b5273, { y: 0.12 }), rock(0.2, 0x95698b, { x: 0.35, y: 0.08 })],
  ember: () => [cone(0.12, 0.4, 5, 0xffb13d, { y: 0.2 }), cone(0.09, 0.28, 5, 0xff6b3a, { x: 0.18, y: 0.14 })],
};
export const DECOR = {
  laka: { tall: ['tree', 'apple', 'tree'], low: ['flower', 'tuft', 'flower', 'bush', 'tuft'] },
  plaza: { tall: ['palm', 'parasol', 'palm'], low: ['shell', 'starfish', 'shell'] },
  lod: { tall: ['pine', 'snowman', 'pine'], low: ['snowheap', 'ice', 'snowheap'] },
  cukier: { tall: ['lolly', 'cane'], low: ['gum', 'sprinkle', 'gum'] },
  chmury: { tall: ['puff', 'balloon'], low: ['puffy', 'goldstar', 'puffy'] },
  wulkan: { tall: ['spike', 'crystal'], low: ['stone', 'ember', 'stone'] },
};
const tallCache = {};
export const tallGeo = (k) => { if (!tallCache[k]) { tallCache[k] = merge(T[k](), true); tallCache[k].userData.shared = true; } return tallCache[k]; };
export const tallParts = (k) => T[k]();
export const lowParts = (k, r) => L[k](r);
