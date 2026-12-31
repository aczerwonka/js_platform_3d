// Kamera wersji 2: sama ustawia się za bohaterem, prawa gałka (LB/RB, Q/E) pozwala się rozejrzeć.
import * as THREE from 'three';
import { damp, clamp } from '../const.js';
import { dist2, topAt, botAt } from './solids.js';
const wrap = (a) => { a %= 6.28318; return a > Math.PI ? a - 6.28318 : a < -Math.PI ? a + 6.28318 : a; };
export class Orbit {
  constructor() { this.cam = new THREE.PerspectiveCamera(46, 16 / 9, 0.6, 420); this.t = new THREE.Vector3(); this.yaw = 0; this.pitch = 0.42; this.dist = this.d = 12.5; this.manual = 0; this.shake = 0; }
  snap(p, yaw) { if (yaw !== undefined) this.yaw = yaw; this.pitch = 0.42; this.d = this.dist; this.manual = 0; this.t.set(p.x, p.y, p.z); }
  update(g, dt, inp, close = false) {
    const p = g.p, rx = inp?.rx || 0, ry = inp?.ry || 0, B = g.boss2?.seen && !g.boss2.done && p.x > 1200 ? g.boss2 : null, bd = B ? Math.hypot(B.x - p.x, B.z - p.z) : 0; // walka z szefem: kamera trzyma go w kadrze
    if (rx || ry) { this.yaw += rx * 2.7 * dt; this.pitch = clamp(this.pitch + ry * 1.5 * dt, 0.08, 1.25); this.manual = 2.2; } else this.manual -= dt;
    if (this.manual <= 0) {
      const sp = Math.hypot(p.vx, p.vz);
      if (B) { if (bd > 3.5) this.yaw += wrap(Math.atan2(B.x - p.x, -(B.z - p.z)) - this.yaw) * (1 - Math.exp(-1.6 * dt)); }
      else if (p.climb) this.yaw += wrap(Math.atan2(Math.sin(p.face), -Math.cos(p.face)) - this.yaw) * (1 - Math.exp(-2.5 * dt));
      else if (p.sliding) this.yaw += wrap(Math.atan2(p.vx, -p.vz) - this.yaw) * (1 - Math.exp(-2.5 * dt));
      else if (sp > 2) this.yaw += clamp((p.vx * Math.cos(this.yaw) + p.vz * Math.sin(this.yaw)) / 7.8, -1, 1) * 0.95 * dt;
      this.pitch = damp(this.pitch, p.climb || p.pole ? 0.3 : close ? 0.2 : B ? 0.36 : 0.42, 1.2, dt);
    }
    const want = close ? 7.5 : (p.form === 'pszczola' ? 15 : p.climb ? 11 : B ? 15.5 : this.dist) + (p.size - 1) * 4;
    if (p.mode !== 'fall') { this.t.x = damp(this.t.x, p.x, 11, dt); this.t.z = damp(this.t.z, p.z, 11, dt); const hi = p.y - this.t.y; this.t.y = damp(this.t.y, p.y, p.ground || p.climb || p.pole || p.swim || p.mode !== 'play' ? 6 : hi > 2.6 || hi < -0.4 ? 7 : 0.8, dt); }
    // przeszkoda między kamerą a bohaterem: podjedź bliżej, resztę załatwia prześwit w materiale
    const cp = Math.cos(this.pitch), sx = -Math.sin(this.yaw) * cp, sz = Math.cos(this.yaw) * cp, sy = Math.sin(this.pitch); let free = want;
    for (let k = 2; k < want; k += 0.8) {
      const x = this.t.x + sx * k, y = this.t.y + 1.3 + sy * k, z = this.t.z + sz * k; let hit = g.L.ground(x, z) > y - 0.5;
      if (!hit) g.each(x, z, (s) => { if (s.on && !s.thin && !s.go && s.type !== 'pole' && (s.r || Math.min(s.hx, s.hz)) > 1.2 && dist2(s, x, z) < 0.1 && y < topAt(s, x, z) + 0.3 && y > botAt(s, x, z) - 0.3) hit = true; });
      if (hit) { free = Math.max(5, k - 0.8); break; }
    }
    let veil = false; if (!close) for (let k = 1.6; k < this.d - 0.5 && !veil; k += 0.7) { const x = this.t.x + sx * k, y = this.t.y + 1 + sy * k, z = this.t.z + sz * k; if (g.L.ground(x, z) > y) veil = true; else g.each(x, z, (s) => { if (s.on && s.type !== 'pole' && dist2(s, x, z) < (s.type === 'leaf' ? 0.8 : 0.1) && y < topAt(s, x, z) + 0.2 && y > botAt(s, x, z) - (s.type === 'leaf' ? 1.2 : 0.2)) veil = true; }); }
    this.veil = damp(this.veil || 0, veil ? 1 : 0, veil ? 9 : 5, dt);
    this.d = damp(this.d, free, free < this.d ? 9 : 1.8, dt);
    this.shake = Math.max(0, this.shake - dt * 1.6); const s = this.shake ** 2 * 0.8, j = () => (Math.random() - 0.5) * s, c = this.cam, x = this.t.x, y = this.t.y + 1.3, z = this.t.z;
    c.position.set(x + sx * this.d + j(), Math.max(y + sy * this.d, g.L.ground(x + sx * this.d, z + sz * this.d) + 0.8) + j(), z + sz * this.d); this.up = damp(this.up || 0, B ? 1.6 : 0, 2, dt); c.lookAt(x, y + 0.5 + this.up, z);
  }
}
