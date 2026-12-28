import * as THREE from 'three';
import { Batch, V, adesivo, bxg, luz, mtx, pintura } from '../../modelos/geometria';
import { TIPOS, type Carro } from './transito';
import { modelo } from './carros';

/** Viatura da Patrulha da Vila, corporação inventada: sedã branco com faixa xadrez e giroflex. */
const L = TIPOS[1].l, C = TIPOS[1].c, AZUL = 0x1d3f8f, AMARELO = 0xf2b21c;
export class DesenhoDasViaturas {
  private feitas: { g: THREE.Group; r: THREE.Mesh; a: THREE.Mesh; br: THREE.Sprite; ba: THREE.Sprite; freio: THREE.Mesh }[] = []; private geo?: THREE.BufferGeometry; private t = 0;
  constructor(private raiz: THREE.Object3D, private altura: (x: number, z: number) => number) {}
  private nova() {
    if (!this.geo) {
      const b = new Batch(); for (const s of [-1, 1]) { b.add(bxg(.012, .17, 3.3), AZUL, mtx(s * (L * .99 + .004), .62, -.05)); for (let i = 0; i < 16; i++) b.add(bxg(.014, .055, .1), i % 2 ? AMARELO : 0xe9e9e6, mtx(s * (L * .99 + .008), .74, -1.55 + i * .2)); b.add(bxg(.3, .11, .05), 0xffffff, mtx(s * .66, .67, C - .01)); }
      b.add(bxg(1.02, .05, .26), 0x111215, mtx(0, 1.46, -.26)); b.add(bxg(.14, .1, .2), 0xe9e9e6, mtx(0, 1.52, -.26)); this.geo = b.build(pintura).geometry;
    }
    const g = new THREE.Group(), base = new THREE.Mesh(modelo(1), pintura), extra = new THREE.Mesh(this.geo, pintura); base.castShadow = true; g.add(base, extra);
    const cor = (c: number) => new THREE.MeshBasicMaterial({ color: c }), r = new THREE.Mesh(bxg(.36, .11, .2), cor(0x4a0a08)), a = new THREE.Mesh(bxg(.36, .11, .2), cor(0x08134a)); r.position.set(.27, 1.53, -.26); a.position.set(-.27, 1.53, -.26); const halo = (c: number, x: number) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: luz, color: c, blending: THREE.AdditiveBlending, depthWrite: false })); s.position.set(x, 1.6, -.26); s.scale.setScalar(2.6); s.visible = false; g.add(s); return s; }; const br = halo(0xff2a1a, .35), ba = halo(0x2a5cff, -.35);
    const freio = new THREE.Mesh(bxg(L * 1.7, .12, .04), cor(0x5a0a08)); freio.position.set(0, .74, -C + .0); g.add(r, a, freio); for (const s of [-1, 1]) { const p = adesivo('PATRULHA DA VILA', 1.5, .17, '#ffffff', '#1d3f8f'); p.position.set(s * (L * .99 + .013), .62, -.1); p.rotation.y = s * Math.PI / 2; g.add(p); } { const p = adesivo('PATRULHA', .95, .2, '#1d3f8f'); p.position.set(0, .94, 1.45); p.rotation.set(-Math.PI / 2 + .06, 0, 0); g.add(p); }
    this.raiz.add(g); const v = { g, r, a, br, ba, freio }; this.feitas.push(v); return v;
  }
  quadro(dt: number, carros: { c: Carro; corre: boolean }[], noite: number) {
    this.t += dt; while (this.feitas.length < carros.length) this.nova(); this.feitas.forEach((v, i) => {
      const u = carros[i]; v.g.visible = !!u; if (!u) return; const c = u.c, s = Math.sin(c.rumo), q = Math.cos(c.rumo), a = this.altura(c.x + s * 1.2, c.z + q * 1.2), b = this.altura(c.x - s * 1.2, c.z - q * 1.2); v.g.position.set(c.x, (a + b) / 2, c.z); v.g.quaternion.setFromUnitVectors(V(0, 1, 0), V(-s * (a - b), 2.4, -q * (a - b)).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), c.rumo));
      const f = (this.t * 5 + i * .3) % 1, on = u.corre && (f < .16 || f > .24 && f < .4), onA = u.corre && (f > .5 && f < .66 || f > .74 && f < .9); (v.r.material as THREE.MeshBasicMaterial).color.setHex(on ? 0xff3a22 : 0x4a0a08); (v.a.material as THREE.MeshBasicMaterial).color.setHex(onA ? 0x3a78ff : 0x08134a); v.br.visible = on; v.ba.visible = onA; v.br.scale.setScalar(2.4 + noite * 3); v.ba.scale.setScalar(2.4 + noite * 3); (v.freio.material as THREE.MeshBasicMaterial).color.setHex(c.freia ? 0xff2414 : 0x5a0a08);
    });
  }
}
