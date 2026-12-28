import * as THREE from 'three';
import { luz } from './modelos/geometria';
/** Fumaça, faísca e marca de pneu, com quantidade fixa (não cresce com o tempo). */
export class Efeitos {
  private s: { m: THREE.Sprite; v: number; t: number; x: number; y: number; z: number; q: number; o: number; g: number; c: number }[] = []; private i = 0; private pos = new Float32Array(600 * 18); private k = 0; private ult: number[] | null = null; private marca: THREE.Mesh;
  constructor(cena: THREE.Scene) {
    for (let i = 0; i < 48; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: luz, transparent: true, depthWrite: false })); m.visible = false; cena.add(m); this.s.push({ m, v: 0, t: 1, x: 0, y: 0, z: 0, q: 1, o: 1, g: 0, c: 2 }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.marca = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x100e0d, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.marca.frustumCulled = false; cena.add(this.marca);
  }
  private solta(x: number, y: number, z: number, t: number, q: number, o: number, cor: number, soma: boolean, vy: number, sp: number, g: number, c: number) { const p = this.s[this.i++ % this.s.length], r = () => (Math.random() - 0.5) * sp; Object.assign(p, { v: t, t, x: r(), y: vy, z: r(), q, o, g, c }); p.m.visible = true; p.m.position.set(x, y, z); p.m.material.color.setHex(cor); p.m.material.blending = soma ? THREE.AdditiveBlending : THREE.NormalBlending; }
  fumaca(x: number, y: number, z: number, terra = false) { this.solta(x, y + 0.12, z, 1.1, 0.6, 0.32, terra ? 0xb08a58 : 0xe6ded6, false, 0.7, 1.2, 0, 2.6); }
  faisca(x: number, y: number, z: number) { this.solta(x, y + 0.06, z, 0.4, 0.09, 1, 0xffb040, true, 1.8, 4, 9, 0); }
  risco(x: number, y: number, z: number, rumo: number) {
    const w = 0.06, cx = Math.cos(rumo) * w, cz = -Math.sin(rumo) * w, q = [x + cx, y + 0.02, z + cz, x - cx, y + 0.02, z - cz], l = this.ult; if (l && Math.hypot(x - l[6], z - l[7]) < 0.1) return;
    if (l && Math.hypot(x - l[6], z - l[7]) < 2) { this.pos.set([...l.slice(0, 6), ...q.slice(0, 3), ...q.slice(0, 3), ...l.slice(3, 6), ...q.slice(3)], (this.k % 600) * 18); /* manda pra placa de vídeo só o pedacinho novo */ const a = this.marca.geometry.attributes.position as THREE.BufferAttribute; a.addUpdateRange((this.k++ % 600) * 18, 18); a.needsUpdate = true; } this.ult = [...q, x, z];
  }
  limpa() { this.pos.fill(0); const a = this.marca.geometry.attributes.position as THREE.BufferAttribute; a.clearUpdateRanges(); a.addUpdateRange(0, this.pos.length); a.needsUpdate = true; this.ult = null; }
  fimRisco() { this.ult = null; }
  quadro(dt: number) { for (const p of this.s) { if (p.v <= 0) continue; p.v -= dt; if (p.v <= 0) { p.m.visible = false; continue; } p.y -= p.g * dt; p.m.position.x += p.x * dt; p.m.position.y += p.y * dt; p.m.position.z += p.z * dt; const k = 1 - p.v / p.t, q = p.q * (1 + k * p.c); p.m.scale.set(q, q, 1); p.m.material.opacity = p.o * (1 - k); } }
}
