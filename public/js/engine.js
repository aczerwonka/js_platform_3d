// Renderer i dynamiczna rozdzielczość: start 1080p, w dół do 720p, w górę gdy jest zapas. devicePixelRatio tylko jako górna granica.
import * as THREE from 'three';
import { touch } from './input.js';
const LEVELS = [720, 810, 900, 1080, 1260, 1440, 1800, 2160];
export class Engine {
  constructor(canvas, startH = 1080, aa = true, context) {
    this.max = 2160; // najwyższa dozwolona rozdzielczość (poziom grafiki)
    this.r = new THREE.WebGLRenderer({ canvas, context, antialias: aa, powerPreference: 'high-performance', alpha: false, stencil: false }); this.canvas = canvas;
    this.i = LEVELS.indexOf(startH); if (this.i < 0) this.i = 3; this.skip = 2; this.n = this.bad = this.sum = 0; this.good = 0; this.wait = 6; this.before = 0; this.fps = 60; this.cap30 = false; this.cams = [];
    addEventListener('resize', () => this.resize()); this.resize();
  }
  get height() { return LEVELS[this.i]; }
  resize() {
    const w = innerWidth || 1280, h = innerHeight || 720, phys = h * (devicePixelRatio || 1), H = Math.min(this.height, Math.max(phys, 360)); this.phys = phys;
    this.r.setPixelRatio(1); this.r.setSize(Math.round(H * w / h), Math.round(H), false); for (const c of this.cams) { c.aspect = w / h; c.updateProjectionMatrix(); }
  }
  // ekrany 120 i 144 Hz: na telefonie co druga klatka to grzanie bez pożytku, więc rysujemy najwyżej ok. 60-90 na sekundę
  early(now) { if (!touch) return false; if (now - (this.t0 ?? -99) < 10) return true; this.t0 = now; return false; }
  limit(h) { this.max = h; if (this.height > h) this.set(this.i); }
  set(i) { i = Math.max(0, Math.min(LEVELS.length - 1, i)); while (i && LEVELS[i] > this.max) i--; if (i === this.i) return; this.i = i; this.resize(); this.onchange?.(this.height); }
  // próbki po 90 klatek; 'bad' = klatki dłuższe niż ok. 18.5 ms
  frame(raw) {
    if (document.hidden || raw > 0.25) { this.n = this.sum = this.bad = 0; return; }
    this.n++; this.sum += raw; if (raw > 0.0185) this.bad++;
    if (this.n < 90) return;
    const avg = this.sum / this.n, part = this.bad / this.n; this.fps = 1 / avg; this.n = this.sum = this.bad = 0;
    if (this.skip > 0) { this.skip--; return; } // pierwsza próbka po zmianie rozdzielczości się nie liczy
    if (this.cap30) return;
    if (avg > 0.0178 || part > 0.22) {
      this.good = 0;
      if (this.up) { this.up = false; this.wait = Math.min(240, this.wait * 3); this.step(-1); return; }
      if (this.i > 0) { if (!this.before) { this.before = avg; this.from = this.i; } this.step(avg > 0.024 ? -2 : -1); }
      else if (this.before && avg > this.before * 0.93 && avg > 0.03) { this.cap30 = true; this.set(this.from); } // ekran ograniczony do 30 Hz: obniżanie nic nie dało
      else this.onweak?.();
    } else {
      this.up = false; this.before = 0;
      if (++this.good >= this.wait && LEVELS[this.i + 1] <= Math.min(this.phys * 1.02, this.max) && this.i < LEVELS.length - 1) { this.good = 0; this.up = true; this.step(1); }
    }
  }
  step(d) { this.set(this.i + d); this.skip = 1; }
}
