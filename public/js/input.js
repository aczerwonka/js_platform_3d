// Wejście: wyłącznie lewa gałka, A, B i Menu. Klawiatura tylko do testów (strzałki/WASD, spacja=A, X=B, Esc=Menu).
const DEAD = 0.2, keys = new Set(), prev = { a: true, b: true, m: true };
let nx = 0, ny = 0, rep = 0, lastPad = false;
export const inp = { x: 0, y: 0, a: false, b: false, aHit: false, bHit: false, mHit: false, nav: null, pads: 0, any: false, lost: false };
// Edge na Xboksie: poproś o surowego pada zamiast kursora
try { if ('gamepadInputEmulation' in navigator) navigator.gamepadInputEmulation = 'gamepad'; } catch { /* nieobsługiwane */ }
const GAME = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Escape', 'Backspace'];
addEventListener('keydown', (e) => { if (GAME.includes(e.code)) e.preventDefault(); if (!e.ctrlKey && !e.metaKey) keys.add(e.code); });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
const K = (...c) => c.some((k) => keys.has(k)), down = (b) => !!b && (b.pressed || b.value > 0.5);

export function poll(dt) {
  let x = 0, y = 0, a = K('Space', 'Enter'), b = K('KeyX'), m = K('Escape'), n = 0, pads = [];
  try { pads = navigator.getGamepads?.() ?? []; } catch { /* brak dostępu */ }
  for (const p of pads) {
    if (!p || !p.connected) continue; n++;
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0; if (Math.hypot(ax, ay) > Math.hypot(x, y)) { x = ax; y = ay; }
    a ||= down(p.buttons[0]); b ||= down(p.buttons[1]); m ||= down(p.buttons[9]);
  }
  inp.lost = lastPad && n === 0; lastPad = n > 0; inp.pads = n;
  // okrągła martwa strefa, łagodny start, pełny bieg od ok. 85% wychylenia
  let l = Math.hypot(x, y); if (l < DEAD) x = y = l = 0; else { const k = Math.min(1, (l - DEAD) / 0.65), q = (0.22 + 0.78 * k) / l; x *= q; y *= q; }
  const kx = K('ArrowRight', 'KeyD') - K('ArrowLeft', 'KeyA'), ky = K('ArrowDown', 'KeyS') - K('ArrowUp', 'KeyW'); if (kx || ky) { const q = Math.hypot(kx, ky); x = kx / q; y = ky / q; }
  inp.x = x; inp.y = y; inp.a = a; inp.b = b; inp.aHit = a && !prev.a; inp.bHit = b && !prev.b; inp.mHit = m && !prev.m; prev.a = a; prev.b = b; prev.m = m;
  // gałka jako strzałki w menu: krok, potem powtarzanie
  const gx = Math.abs(x) > 0.55 && Math.abs(x) > Math.abs(y) ? Math.sign(x) : 0, gy = !gx && Math.abs(y) > 0.55 ? Math.sign(y) : 0; inp.nav = null;
  if (gx !== nx || gy !== ny) { nx = gx; ny = gy; rep = 0.42; if (gx || gy) inp.nav = { x: gx, y: gy }; } else if ((gx || gy) && (rep -= dt) <= 0) { rep = 0.16; inp.nav = { x: gx, y: gy }; }
  inp.any = a || b || m;
}
export function rumble(ms, s = 0.3) { try { for (const p of navigator.getGamepads()) if (p?.connected) p.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: s })?.catch?.(() => {}); } catch { /* bez wibracji */ } }
