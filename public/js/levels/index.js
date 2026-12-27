// Spis światów. Nowy poziom: dopisz go do tablicy w w<N>.js, a bramę dodaj w hub.js.
import w1 from './w1.js'; import w2 from './w2.js'; import w3 from './w3.js'; import w4 from './w4.js'; import w5 from './w5.js'; import w6 from './w6.js';
export { default as HUB } from './hub.js';
export const WORLDS = [
  { n: 1, name: 'Zielone Łąki', icon: '🌳', theme: 'laka', levels: w1 },
  { n: 2, name: 'Piaskowa Plaża', icon: '🏖️', theme: 'plaza', levels: w2 },
  { n: 3, name: 'Lodowa Kraina', icon: '⛄', theme: 'lod', levels: w3 },
  { n: 4, name: 'Cukierkowy Świat', icon: '🍭', theme: 'cukier', levels: w4 },
  { n: 5, name: 'Podniebne Chmury', icon: '☁️', theme: 'chmury', levels: w5 },
  { n: 6, name: 'Przyjazny Wulkan', icon: '🌋', theme: 'wulkan', levels: w6 },
];
export const LEVELS = WORLDS.flatMap((w) => w.levels);
export const levelById = (id) => LEVELS.find((l) => l.id === id);
export const SLIP = { lod: true };
