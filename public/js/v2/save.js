// Postęp wersji 2: bity zebranych gwiazd na krainę. Ustawienia (głośność itd.) są wspólne z wersją klasyczną.
import { makeStore } from '../store.js';
export const prog = { stars: {}, coins: 0, last: 'laka', crown: false, cp: {}, rt: true, pyl: true, smugi: true };
export const storeProg = makeStore('platformowka3d.v2', 'platformowka3d2', prog);
export const has = (id, i) => !!((prog.stars[id] || 0) >> i & 1);
export const count = (id) => { let n = 0; for (let b = prog.stars[id] || 0; b; b >>= 1) n += b & 1; return n; };
export const total = () => Object.keys(prog.stars).reduce((a, id) => a + count(id), 0);
