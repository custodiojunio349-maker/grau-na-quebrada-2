import * as THREE from 'three';
import { simples } from '../modelos/geometria';

/** [tamanho do detalhe que some, a partir de quantos metros] */
export type Nivel = [number, number];
interface Item { m: THREE.Mesh; geos: THREE.BufferGeometry[]; niveis: Nivel[]; /** qual está à mostra */ n: number; /** caixa no chão (peça parada) ou quem ela acompanha */ x0: number; x1: number; z0: number; z1: number; dono: { x: number; z: number } | null }
/** Troca o modelo detalhado por um simples quando ele está distante: é o que mais alivia o celular. */
export class Longe {
  private itens = new Map<THREE.Mesh, Item>(); private fila: Item[] = []; private conta = 0;
  poe(m: THREE.Mesh, niveis: Nivel[], dono: { x: number; z: number } | null = null) {
    const g = m.geometry; if (!g.index || !g.attributes.asp || this.itens.has(m)) return; let x0 = 0, x1 = 0, z0 = 0, z1 = 0;
    if (!dono) { m.updateWorldMatrix(true, false); const b = new THREE.Box3().setFromBufferAttribute(g.attributes.position as THREE.BufferAttribute).applyMatrix4(m.matrixWorld); x0 = b.min.x; x1 = b.max.x; z0 = b.min.z; z1 = b.max.z; }
    const i: Item = { m, geos: [g], niveis, n: 0, x0, x1, z0, z1, dono }; this.itens.set(m, i); this.fila.push(i);
  }
  /** volta pro detalhado e esquece */
  tira(raiz: THREE.Object3D) { raiz.traverse(o => { const i = this.itens.get(o as THREE.Mesh); if (!i) return; i.m.geometry = i.geos[0]; for (const g of i.geos.slice(1)) g.dispose(); this.itens.delete(i.m); const k = this.fila.indexOf(i); if (k >= 0) this.fila.splice(k, 1); }); }
  private prepara(i: Item) { for (const [cel] of i.niveis) i.geos.push(simples(i.geos[i.geos.length - 1], cel)); }
  /** prepara tudo que falta de uma vez (na tela de carregar) */
  pronto() { for (const i of this.fila) this.prepara(i); this.fila = []; }
  /** uma peça nova por quadro, pra não travar; a troca é conferida 8 vezes por segundo */
  quadro(x: number, z: number) {
    if (this.fila.length) this.prepara(this.fila.shift()!); if (++this.conta % 8) return;
    for (const i of this.itens.values()) {
      if (i.geos.length < 2) continue; const dx = i.dono ? i.dono.x - x : Math.max(i.x0 - x, 0, x - i.x1), dz = i.dono ? i.dono.z - z : Math.max(i.z0 - z, 0, z - i.z1), d = Math.hypot(dx, dz);
      let n = 0; /* folga de 3 m pra não ficar piscando na divisa */ i.niveis.forEach(([, dist], k) => { if (d > dist + (i.n > k ? 0 : 3)) n = k + 1; }); if (n !== i.n) { i.n = n; i.m.geometry = i.geos[n]; }
    }
  }
  get quantos() { return this.itens.size; }
}
