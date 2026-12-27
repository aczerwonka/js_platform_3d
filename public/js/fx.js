// Cząsteczki: jedna pula, jedno wywołanie rysowania
import * as THREE from 'three';
const N = 220, O = new THREE.Object3D(), COL = [0xffd23e, 0xff7bb0, 0x5fd0f0, 0x7be07b, 0xffffff, 0xff9d2e].map((c) => new THREE.Color(c)), K = new THREE.Color();
export class Fx {
  constructor(scene) {
    this.m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.15, 0), new THREE.MeshBasicMaterial(), N); this.m.frustumCulled = false; scene.add(this.m);
    this.q = Array.from({ length: N }, () => ({ l: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, g: 12, m: 1 })); this.i = 0; O.scale.setScalar(0); O.updateMatrix(); for (let i = 0; i < N; i++) { this.m.setMatrixAt(i, O.matrix); this.m.setColorAt(i, COL[0]); }
  }
  burst(x, y, z, n, pow, { color, up = 1, g = 12, size = 1, life = 0.8, flat = false } = {}) {
    for (let k = 0; k < n; k++) {
      const i = (this.i = (this.i + 1) % N), p = this.q[i], a = Math.random() * 6.283, v = pow * (0.35 + Math.random() * 0.65);
      Object.assign(p, { x, y, z, vx: Math.cos(a) * v * (flat ? 1 : 0.7), vy: flat ? Math.random() * 1.5 : v * up * (0.4 + Math.random() * 0.8), vz: Math.sin(a) * v * (flat ? 1 : 0.7), g, s: size * (0.7 + Math.random() * 0.7), l: life * (0.6 + Math.random() * 0.6) }); p.m = p.l;
      this.m.setColorAt(i, color !== undefined ? K.set(color) : COL[Math.floor(Math.random() * COL.length)]);
    }
    this.m.instanceColor.needsUpdate = true;
  }
  update(dt) {
    let any = false;
    for (let i = 0; i < N; i++) {
      const p = this.q[i]; if (p.l <= 0) continue; any = true; p.l -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      O.position.set(p.x, p.y, p.z); O.rotation.set(p.l * 7, p.l * 9, 0); O.scale.setScalar(p.l <= 0 ? 0 : p.s * Math.min(1, p.l / p.m * 2)); O.updateMatrix(); this.m.setMatrixAt(i, O.matrix);
    }
    this.m.visible = any; if (any) this.m.instanceMatrix.needsUpdate = true;
  }
}
