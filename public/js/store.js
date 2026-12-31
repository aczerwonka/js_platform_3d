// Zapis w ciasteczku (ważne 400 dni, odnawiane przy każdym zapisie, wysyłane tylko w katalogu gry).
// Kopia w localStorage: odczyt starszych zapisów i ratunek, gdy ciasteczko zniknie.
const PATH = location.pathname.replace(/[^/]*$/, '');
export function makeStore(KEY, COOKIE, data) {
  const fromCookie = () => { const c = document.cookie.split('; ').find((x) => x.startsWith(COOKIE + '=')); return c && JSON.parse(decodeURIComponent(c.slice(COOKIE.length + 1))); };
  const fromLocal = () => JSON.parse(localStorage.getItem(KEY));
  for (const read of [fromCookie, fromLocal]) {
    try { const s = read(); if (!s || typeof s !== 'object') continue; for (const k in data) if (typeof s[k] === typeof data[k] || data[k] === null) data[k] = s[k] ?? data[k]; break; } catch { /* uszkodzony lub brak: próbuj dalej */ }
  }
  return () => {
    const s = JSON.stringify(data);
    try { document.cookie = `${COOKIE}=${encodeURIComponent(s)}; Max-Age=${400 * 86400}; Path=${PATH}; SameSite=Lax`; } catch { /* ciasteczka wyłączone */ }
    try { localStorage.setItem(KEY, s); } catch { /* tryb prywatny */ }
  };
}
