// Postęp i ustawienia w ciasteczku (ważne 400 dni, odnawiane przy każdym zapisie, wysyłane tylko w katalogu gry).
// Kopia w localStorage: odczyt starszych zapisów i ratunek, gdy ciasteczko zniknie.
const KEY = 'platformowka3d.save', COOKIE = 'platformowka3d', PATH = location.pathname.replace(/[^/]*$/, '');
export const save = { done: {}, stars: {}, coins: 0, music: 7, sfx: 8, last: null, cp: null, crown: false, res: 1080, aa: true };
const fromCookie = () => { const c = document.cookie.split('; ').find((x) => x.startsWith(COOKIE + '=')); return c && JSON.parse(decodeURIComponent(c.slice(COOKIE.length + 1))); };
const fromLocal = () => JSON.parse(localStorage.getItem(KEY));
for (const read of [fromCookie, fromLocal]) {
  try { const s = read(); if (!s || typeof s !== 'object') continue; for (const k in save) if (typeof s[k] === typeof save[k] || save[k] === null) save[k] = s[k] ?? save[k]; break; } catch { /* uszkodzony lub brak: próbuj dalej */ }
}
export const store = () => {
  const s = JSON.stringify(save);
  try { document.cookie = `${COOKIE}=${encodeURIComponent(s)}; Max-Age=${400 * 86400}; Path=${PATH}; SameSite=Lax`; } catch { /* ciasteczka wyłączone */ }
  try { localStorage.setItem(KEY, s); } catch { /* tryb prywatny */ }
};
export const starsOf = (id) => save.stars[id] || [0, 0, 0];
export const worldDone = (w) => w.levels.every((l) => save.done[l.id]);
export function unlockedWorld(worlds) { let n = 1; for (const w of worlds) { if (!worldDone(w)) break; n = Math.min(worlds.length, w.n + 1); } return n; }
export const totalStars = () => Object.values(save.stars).reduce((a, s) => a + s.filter(Boolean).length, 0);
