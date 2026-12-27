// Kamera prowadzi się sama: strefy z danych poziomu, łagodne podążanie, żadnej prawej gałki.
import * as THREE from 'three';
import { damp, clamp } from './const.js';
export const CAM = { yaw: 0, pitch: 0.54, dist: 15.5 };
export class Follow {
  constructor() { this.cam = new THREE.PerspectiveCamera(42, 16 / 9, 1, 260); this.t = new THREE.Vector3(); Object.assign(this, CAM); this.ax = this.az = 0; this.shake = 0; this.up = 0; this.part = null; }
  zone(p) { if (p.ground?.part) this.part = p.ground.part; return { ...CAM, ...(this.part?.cam || {}) }; }
  snap(p, part) { this.part = part || p.safe.part || null; const z = this.zone(p); Object.assign(this, z); this.ax = this.az = this.up = 0; this.t.set(p.x, p.y, p.z); this.place(0); }
  update(p, dt, win = false) {
    const z = win ? { yaw: 0, pitch: 0.24, dist: 12.5 } : this.zone(p), k = 1.6; this.yaw = damp(this.yaw, z.yaw, k, dt); this.pitch = damp(this.pitch, z.pitch, k, dt); this.dist = damp(this.dist, z.dist + (p.size - 1) * 4, 2, dt);
    this.ax = damp(this.ax, clamp(p.vx * 0.22, -1.6, 1.6), 2.2, dt); this.az = damp(this.az, clamp(p.vz * 0.28, -2, 1.2), 2.2, dt);
    this.up = damp(this.up, win ? 1.5 : 0, 2, dt);
    if (p.mode !== 'fall') {
      this.t.x = damp(this.t.x, p.x + (win ? 3.6 : 0), win ? 2.5 : 9, dt); this.t.z = damp(this.t.z, p.z, 9, dt);
      const hi = p.y - this.t.y; // w pionie: spokojnie przy zwykłym skoku, szybko gdy gracz ucieka z kadru
      this.t.y = damp(this.t.y, p.y, p.ground || p.mode !== 'play' ? 5 : hi > 3 || hi < -0.5 ? 6 : 0.6, dt);
    }
    this.place(dt);
  }
  place(dt) {
    const c = this.cam, cp = Math.cos(this.pitch) * this.dist, x = this.t.x + this.ax, y = this.t.y + 1.3 + this.up, z = this.t.z + this.az; this.shake = Math.max(0, this.shake - dt * 1.6); const s = this.shake ** 2 * 0.8;
    c.position.set(x - Math.sin(this.yaw) * cp + (Math.random() - 0.5) * s, y + Math.sin(this.pitch) * this.dist + (Math.random() - 0.5) * s, z + Math.cos(this.yaw) * cp); c.lookAt(x + Math.sin(this.yaw) * 2.6, y, z - Math.cos(this.yaw) * 2.6);
  }
}
