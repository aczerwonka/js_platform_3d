// Postęp klasycznej wersji oraz ustawienia wspólne dla obu wersji (głośność, rozdzielczość, ostatnio wybrana wersja).
import { makeStore } from './store.js';
export const save = { done: {}, stars: {}, coins: 0, music: 7, sfx: 8, last: null, cp: null, crown: false, res: 1080, aa: true, ver: 2, vpad: null };
export const store = makeStore('platformowka3d.save', 'platformowka3d', save);
export const starsOf = (id) => save.stars[id] || [0, 0, 0];
export const worldDone = (w) => w.levels.every((l) => save.done[l.id]);
export function unlockedWorld(worlds) { let n = 1; for (const w of worlds) { if (!worldDone(w)) break; n = Math.min(worlds.length, w.n + 1); } return n; }
export const totalStars = () => Object.values(save.stars).reduce((a, s) => a + s.filter(Boolean).length, 0);
