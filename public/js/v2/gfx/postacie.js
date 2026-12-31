// Materiały postaci i przedmiotów w wersji 2 (zamiast rysunkowych). Klasyczna gra dostaje z powrotem swoje przez pbr(false).
import * as THREE from 'three';
import { MAT, LOOKS } from '../../models.js';
import { BAKE } from '../../geo.js';
import { worldMaterial } from './materialy.js';
import { F } from './faktury.js';
const obj = (layer, scale, o = {}) => worldMaterial({ ...o }, { layer, scale });
export const solid = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, ...o });
let old = null;
export function pbr(on = true) {
  BAKE.on = !on; if (!on) { if (old) Object.assign(MAT, old); old = null; LOOKS.make = null; return; } if (old) return; old = { ...MAT }; LOOKS.make = solid;
  Object.assign(MAT, { fur: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, sheen: 0.55, sheenRoughness: 0.5, sheenColor: 0xffb070 }), cloth: obj(F.krem, 3), thing: obj(F.krem, 2, { roughness: 0.6 }), enemy: obj(F.krem, 2.4, { roughness: 0.75 }), dizzy: obj(F.krem, 2.4, { color: 0xb9c4ff }), boss: obj(F.krem, 1.4, { roughness: 0.4 }), pstar: solid({ metalness: 0.4, roughness: 0.25 }) }); for (const k in MAT) MAT[k].userData.shared = true;
}
export const gold = (o = {}) => solid({ metalness: 1, roughness: 0.24, ...o });
export const M = { get metal() { return (this._m ||= share(obj(F.tynk, 1.5, { metalness: 0.95, roughness: 0.42 }))); }, get rock() { return (this._r ||= share(obj(F.skala, 2.2))); }, get fur() { return (this._f ||= share(obj(F.snieg, 2.2, { roughness: 1.3 }))); }, get shell() { return (this._s ||= share(obj(F.krem, 1.2, { roughness: 0.55 }))); }, get gold() { return (this._g ||= share(gold())); }, get glow() { return (this._l ||= share(new THREE.MeshBasicMaterial({ vertexColors: true }))); }, get jelly() { return (this._j ||= share(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.82, emissive: 0x5a0a30, emissiveIntensity: 0.5 }))); }, get eye() { return (this._e ||= share(solid({ roughness: 0.12 }))); } };
const share = (m) => { m.userData.shared = true; return m; };
// drobiazgi modelu Fikusia: buty, szkliste oczy i nos, złote guziki
export const FOX = () => ({ skin: share(solid({ roughness: 0.5 })), gloss: share(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04 })), glint: share(new THREE.MeshBasicMaterial({ color: 0xffffff })), metal: M.gold });
