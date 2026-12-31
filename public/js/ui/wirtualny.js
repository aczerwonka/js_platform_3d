// Wirtualny pad na ekranie dotykowym: gałka, A, B, ☰ i przeciąganie po ekranie (kamera). Sam pokazuje się na telefonie; w menu można go włączyć i wyłączyć.
import { vpad, touch } from '../input.js';
import { save, store } from '../save.js';
const root = document.createElement('div'); root.id = 'vpad';
root.innerHTML = '<div class="vs"><u></u></div><b class="va" data-k="a">A</b><b class="vb" data-k="b">B</b><b class="vm" data-k="m">☰</b><b class="vo">🎮</b><p>📱 Obróć telefon</p>'; document.body.append(root);
const $ = (q) => root.querySelector(q), base = $('.vs'), knob = $('.vs u'), held = new Map(); let sid = null, look = null, lx = 0, ly = 0;
const drop = () => { sid = look = null; held.clear(); vpad.x = vpad.y = vpad.dx = vpad.dy = 0; vpad.a = vpad.b = vpad.m = false; knob.style.transform = ''; for (const e of root.querySelectorAll('.on')) e.classList.remove('on'); };
export function refresh(pads = vpad.real) { // save.vpad: null = automatycznie, true / false = wybór gracza
  const on = save.vpad ?? (touch && !pads); if (on !== vpad.on) { vpad.on = on; drop(); } document.body.classList.toggle('vpad', on); document.body.classList.toggle('vpad-off', touch && !on && !pads); // bez pada na telefonie zostaje mały przycisk, którym można go przywrócić
}
export const padItem = () => ({ icon: '📱', label: 'Pad na ekranie', on: vpad.on, flip: () => { save.vpad = !vpad.on; store(); refresh(); } });
vpad.changed = refresh;
const move = (e) => { const r = base.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * 0.8), y = (e.clientY - r.top - R) / (R * 0.8); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } vpad.x = x; vpad.y = y; knob.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`; };
base.addEventListener('pointerdown', (e) => { e.preventDefault(); if (sid !== null) return; sid = e.pointerId; base.classList.add('on'); move(e); });
for (const b of root.querySelectorAll('[data-k]')) b.addEventListener('pointerdown', (e) => { e.preventDefault(); const k = b.dataset.k; held.set(e.pointerId, b); vpad[k] = true; vpad.hit[k] = true; b.classList.add('on'); });
$('.vo').addEventListener('click', () => { save.vpad = true; store(); refresh(); });
addEventListener('pointerdown', (e) => { if (vpad.on && look === null && !root.contains(e.target) && !e.target.closest?.('.dlg, .card, a')) { look = e.pointerId; lx = e.clientX; ly = e.clientY; } });
addEventListener('pointermove', (e) => { if (e.pointerId === sid) move(e); else if (e.pointerId === look) { vpad.dx += e.clientX - lx; vpad.dy += e.clientY - ly; lx = e.clientX; ly = e.clientY; } });
const up = (e) => { if (e.pointerId === sid) { sid = null; vpad.x = vpad.y = 0; knob.style.transform = ''; base.classList.remove('on'); } if (e.pointerId === look) look = null; const b = held.get(e.pointerId); if (b) { held.delete(e.pointerId); if (![...held.values()].includes(b)) { vpad[b.dataset.k] = false; b.classList.remove('on'); } } };
addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', drop); document.addEventListener('visibilitychange', drop); addEventListener('contextmenu', (e) => { if (vpad.on) e.preventDefault(); });
refresh();
