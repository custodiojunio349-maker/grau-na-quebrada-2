import * as THREE from 'three';
import { simples } from '../modelos/geometria';

/** [tamanho do detalhe que some, a partir de quantos metros] */
export type Nivel = [number, number];
interface Item { m: THREE.Mesh; geos: THREE.BufferGeometry[]; niveis: Nivel[]; /** qual está à mostra */ n: number; /** caixa no chão (peça parada) ou quem ela acompanha */ x0: number; x1: number; z0: number; z1: number; dono: { x: number; z: number } | null }
let volta = 0;
/** o que a câmera enxerga, pra não desenhar carro e pedestre que estão fora da tela (perto dela desenha sempre, por causa da sombra) */
export const olho = { x: 0, z: 0, fx: 0, fz: 1, abre: -1, segue(c: THREE.PerspectiveCamera) { volta++; const e = c.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; olho.x = e[12]; olho.z = e[14]; olho.fx = -e[8] / l; olho.fz = -e[10] / l; /* olhando muito pra cima ou pra baixo, vale tudo */ olho.abre = l < .8 ? -1 : Math.cos(Math.min(3.1, Math.atan(Math.tan(c.fov * Math.PI / 360) * c.aspect) + .3)); } };
export const naTela = (x: number, z: number) => { const dx = x - olho.x, dz = z - olho.z, d = Math.hypot(dx, dz); return d < 16 || dx * olho.fx + dz * olho.fz > d * olho.abre; };
const _c = new THREE.Vector3(); const vezes = new WeakMap<THREE.Object3D, { v: number; d: number }>();
/** faixa de distância até a câmera. As peças da vila nascem todas no ponto zero, então é preciso medir pelo miolo delas */
function faixa(o: THREE.Object3D) { let q = vezes.get(o); if (!q) vezes.set(o, (q = { v: -1, d: 0 })); if (q.v === volta) return q.d; q.v = volta; const s = (o as THREE.InstancedMesh).boundingSphere ?? (o as THREE.Mesh).geometry?.boundingSphere; if (!s) return (q.d = 0); if (s.radius > 150) return (q.d = 9); const e = _c.copy(s.center).applyMatrix4(o.matrixWorld); return (q.d = Math.min(8, Math.floor(Math.max(0, Math.hypot(e.x - olho.x, e.z - olho.z) - s.radius) / 22))); }
/** desenha primeiro o que está perto: o que fica escondido atrás nem chega a ser pintado */
export function pertoPrimeiro(ren: THREE.WebGLRenderer) { ren.setOpaqueSort((a: any, b: any) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || faixa(a.object) - faixa(b.object) || a.material.id - b.material.id || a.z - b.z || a.id - b.id); }
/** corta uma malha do tamanho da vila em quadrados, pra desenhar só os que aparecem */
export function fatia(m: THREE.Mesh, lado = 160) {
  const g = m.geometry, I = g.index!, P = g.attributes.position, onde = new Map<number, number[]>(); for (let k = 0; k < I.count; k += 3) { const a = I.getX(k), b = I.getX(k + 1), c = I.getX(k + 2), h = Math.floor((P.getX(a) + P.getX(b) + P.getX(c)) / 3 / lado + .5) * 1000 + Math.floor((P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3 / lado + .5); let l = onde.get(h); if (!l) onde.set(h, (l = [])); l.push(a, b, c); }
  const novo = new Int32Array(P.count).fill(-1); return [...onde.values()].map(l => { const usa: number[] = [], ix = l.map(i => { if (novo[i] < 0) { novo[i] = usa.length; usa.push(i); } return novo[i]; }), q = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) { const n = a.itemSize, v = new Float32Array(usa.length * n); usa.forEach((i, j) => { for (let c = 0; c < n; c++) v[j * n + c] = a.getComponent(i, c); }); q.setAttribute(k, new THREE.BufferAttribute(v, n)); } for (const i of usa) novo[i] = -1; q.setIndex(ix); q.computeBoundingSphere(); const r = new THREE.Mesh(q, m.material); r.castShadow = m.castShadow; r.receiveShadow = m.receiveShadow; r.renderOrder = m.renderOrder; return r; });
}
/** Troca o modelo detalhado por um simples quando ele está distante: é o que mais alivia o celular. */
export class Longe {
  /** gráficos mais leves trocam mais cedo: 1 = na distância normal */ escala = 1; private itens = new Map<THREE.Mesh, Item>(); private fila: Item[] = []; private conta = 0;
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
      let n = 0; /* folga de 3 m pra não ficar piscando na divisa */ i.niveis.forEach(([, dist], k) => { if (d > dist * this.escala + (i.n > k ? 0 : 3)) n = k + 1; }); if (n !== i.n) { i.n = n; i.m.geometry = i.geos[n]; }
    }
  }
  get quantos() { return this.itens.size; }
}
