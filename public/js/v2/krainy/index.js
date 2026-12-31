// Spis krain wersji 2. need = ile gwiazd łącznie potrzeba, żeby balon doleciał do krainy, size = liczba gwiazd.
import laka from './laka.js'; import plaza from './plaza.js'; import lod from './lod.js'; import cukier from './cukier.js'; import chmury from './chmury.js'; import wulkan from './wulkan.js';
export const LANDS = [
  { n: 1, icon: '🏰', need: 0, size: 13, def: laka }, { n: 2, icon: '🏴‍☠️', need: 3, size: 16, def: plaza }, { n: 3, icon: '🏔️', need: 7, size: 15, def: lod },
  { n: 4, icon: '🎡', need: 11, size: 17, def: cukier }, { n: 5, icon: '🌈', need: 16, size: 16, def: chmury }, { n: 6, icon: '🌋', need: 21, size: 16, def: wulkan },
];
for (const l of LANDS) l.name = l.def.name;
export const landById = (id) => LANDS.find((l) => l.def.id === id);
