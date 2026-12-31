// Lisek w wersji 2: te same modele plus wspinanie, pływanie, salto, zjazd i czapka, którą można rzucić.
import * as THREE from 'three';
import { Hero } from '../models.js';
import { MAT } from '../models.js';
import { buildFikus } from './gfx/fikus.js';
import { FOX } from './gfx/postacie.js';
export class Hero2 extends Hero {
constructor() { super(); buildFikus(this, MAT, FOX()); this.blink = 2; }
  update(p, t, dt, o = {}) {
    super.update(p, t, dt, { ...o, win: p.mode === 'star' });
    const [a0, a1] = this.arms, [l0, l1] = this.legs, b = this.body; this.cl = (this.cl || 0) + (p.cv || 0) * dt * 7;
    if (p.climb || p.pole || p.mode === 'mantle') { const s = Math.sin(this.cl); a0.rotation.set(-2.5 + s * 0.45, 0, 0.15); a1.rotation.set(-2.5 - s * 0.45, 0, -0.15); l0.rotation.x = -0.7 - s * 0.5; l1.rotation.x = -0.7 + s * 0.5; b.rotation.x = 0.08; b.position.y = 0; this.tail.rotation.x = -0.5; }
    else if (p.swim) { const s = Math.sin(t * 7); a0.rotation.set(-1.4 + s * 0.8, 0, 0.6); a1.rotation.set(-1.4 - s * 0.8, 0, -0.6); l0.rotation.x = s * 0.8; l1.rotation.x = -s * 0.8; b.rotation.x = 0.45; }
    else if (p.sliding) { b.rotation.x = -0.45; l0.rotation.x = l1.rotation.x = -1.4; a0.rotation.set(0, 0, 2.2 + Math.sin(t * 9) * 0.2); a1.rotation.set(0, 0, -2.2 + Math.sin(t * 8) * 0.2); }
    else if (p.wall > 0) { b.rotation.x = -0.2; a0.rotation.set(-2.2, 0, 0.3); a1.rotation.set(-2.2, 0, -0.3); }
    if (p.mode === 'armata' && p.mt > 0.7) { b.rotation.x = 1.2; a0.rotation.set(-2.9, 0, 0.2); a1.rotation.set(-2.9, 0, -0.2); }
    if (p.flip > 0 && !p.ground && !p.climb && !p.pole) { const k = 1 - p.flip / 0.6; b.rotation.x = k * 6.283; b.position.y = Math.sin(k * Math.PI) * 0.5; }
    this.head.position.y += 0.05; if ((this.blink -= dt) < -0.16) this.blink = 1.5 + Math.random() * 3.5; const lid = this.blink < 0 ? Math.sin(-this.blink / 0.16 * Math.PI) : 0; for (const e of this.eyes) e.lid.rotation.x = -1.25 + lid * 2.15; // mruganie
    if (p.form) this.root.visible = false;
  }
  hatMesh() { const m = this.cap.clone(); m.position.set(0, 0, 0); const g = new THREE.Group(); g.add(m); return g; } // siatki i materiały wspólne z bohaterem
}
