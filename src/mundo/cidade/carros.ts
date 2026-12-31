import { naTela } from '../longe';
import * as THREE from 'three';
import { comRelevoFino } from '../../modelos/relevo';
import { ASPECTO, Batch, V, bxg, cyl, loft, luz, mtx, pintura } from '../../modelos/geometria';
import { TIPOS, type Carro } from './transito';

const PINTURA = 0xfdfdfd, VIDRO = 0x14181f, PRETO = 0x1b1c20, CROMO = 0xb9bec6; ASPECTO[PINTURA] = [.26, .12];
export const CORES = [0xe9e9e6, 0xc9ccd0, 0x3b3e44, 0x9b1f1c, 0x23497f, 0xd9b23a, 0x2f5d46, 0x8a8f96, 0x6d3d2a];
/** Carros fictícios: hatch, sedã, picape, perua e caminhãozinho baú. Frente em +z. */
export function modelo(tipo: number) {
  const b = new Batch(), { c: C, l: L } = TIPOS[tipo], alto = tipo === 4 ? .1 : tipo === 2 ? .08 : 0, o = { lados: 20, passos: 2 }, y = { eixo: 'y' as const, lados: 20, passos: 2 };
  const eixos = tipo === 4 ? [1.95, -1.55] : tipo === 2 ? [1.55, -1.45] : [C * .64, -C * .63], rr = tipo === 4 ? .38 : .32;
  if (tipo !== 4) loft(b, [[-C, 0, .62 + alto, L * .78, .2, 5], [-C + .1, 0, .6 + alto, L * .93, .29, 6], [-C * .5, 0, .6 + alto, L * .99, .33, 6], [C * .45, 0, .6 + alto, L * .99, .32, 6], [C - .14, 0, .56 + alto, L * .92, .25, 6], [C, 0, .54 + alto, L * .74, .17, 5]], PINTURA, o);
  const cab = (z: number, h0: number, h1: number, b0: number, b1: number, dz: number, l1 = .76) => { loft(b, [[h0, 0, z, L * .93, b0, 5], [h1 - .05, 0, z + dz, L * l1, b1, 5]], VIDRO, { ...y, passos: 1 }); loft(b, [[h1 - .07, 0, z + dz, L * l1 * 1.02, b1 * 1.03, 5], [h1, 0, z + dz, L * l1 * .96, b1 * .96, 5], [h1 + .03, 0, z + dz, L * l1 * .7, b1 * .7, 5]], PINTURA, { ...y, passos: 1 }); for (const s of [-1, 1]) for (const k of [-.92, -.05, .92]) { const a = V(s * L * .925, h0, z + b0 * k), q = V(s * L * l1 * .99, h1 - .05, z + dz + b1 * k), d = q.clone().sub(a); b.add(bxg(.05, d.length(), .07), PINTURA, new THREE.Matrix4().compose(a.add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); } };
  if (tipo === 0) cab(-.5, .88, 1.47, 1.28, .92, -.06); if (tipo === 1) cab(-.2, .88, 1.43, 1.2, .74, -.06);
  if (tipo === 2) { cab(.18, .96, 1.62, .95, .66, -.08); b.add(bxg(L * 1.72, .05, 1.42), PRETO, mtx(0, 1.0, -1.62)); for (const s of [-1, 1]) b.add(bxg(.07, .2, 1.5), PINTURA, mtx(s * L * .93, 1.04, -1.62)); b.add(bxg(L * 1.86, .2, .06), PINTURA, mtx(0, 1.04, -C + .08)); }
  if (tipo === 3) { cab(-.42, .9, 1.78, 1.72, 1.52, -.05, .86); for (const s of [-1, 1]) b.add(bxg(.03, .05, 2.7), CROMO, mtx(s * L * .7, 1.85, -.5)); }
  if (tipo === 4) { loft(b, [[.95, 0, .86, L * .9, .5, 6], [1.15, 0, .95, L * .96, .55, 6], [C, 0, .9, L * .9, .48, 6]], PINTURA, { lados: 20, passos: 1 }); loft(b, [[1.25, 0, 2.05, L * .93, .82, 5], [2.0, 0, 1.95, L * .84, .66, 5]], VIDRO, { ...y, passos: 1 }); loft(b, [[1.98, 0, 1.95, L * .86, .68, 5], [2.08, 0, 1.95, L * .8, .6, 5]], PINTURA, { ...y, passos: 1 }); b.add(bxg(L * 2.02, 2.0, 3.75), 0xe6e1d4, mtx(0, 1.78, -1.0)); b.add(bxg(L * 2.05, .08, 3.8), CROMO, mtx(0, .8, -1.0)); b.add(bxg(L * 2.04, .5, 3.2), 0x15796f, mtx(0, 1.7, -1.0)); b.add(bxg(L * 1.5, .16, 5), PRETO, mtx(0, .62, -.2)); }
  for (const z of eixos) for (const s of [-1, 1]) { const p = cyl(rr, rr, .2, 16); p.rotateZ(Math.PI / 2); b.add(p, 0x17181b, mtx(s * (L - .11), rr, z)); const a = cyl(rr * .62, rr * .62, .21, 10); a.rotateZ(Math.PI / 2); b.add(a, CROMO, mtx(s * (L - .1), rr, z)); if (tipo !== 4) { const q = cyl(rr + .06, rr + .06, .05, 16); q.rotateZ(Math.PI / 2); b.add(q, PRETO, mtx(s * (L * .985 - .02), rr + .03, z)); } }
  const hF = tipo === 4 ? .5 : .42 + alto; b.add(bxg(L * 1.8, .16, .14), PRETO, mtx(0, hF, C - .04)); b.add(bxg(L * 1.8, .16, .14), PRETO, mtx(0, hF, -C + .04)); b.add(bxg(L * .9, .1, .03), PRETO, mtx(0, .62 + alto, C - .02)); for (const s of [-1, 1]) b.add(bxg(.1, .11, .06), PRETO, mtx(s * (L + .05), tipo === 4 ? 1.5 : .98 + alto, tipo === 4 ? 2.3 : tipo === 2 ? .85 : C * .28)); b.add(bxg(.4, .12, .02), 0xdfe3e8, mtx(0, hF + .06, C + .035)); b.add(bxg(.4, .12, .02), 0xdfe3e8, mtx(0, hF + .16, -C - .02));
  return b.build(pintura).geometry;
}
/** a cor de cada carro pinta só a lataria: roda, vidro e para-choque ficam como são */
const lataria = comRelevoFino(pintura.clone()); lataria.onBeforeCompile = (s, r) => { pintura.onBeforeCompile(s, r); s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor=color;\n#ifdef USE_INSTANCING_COLOR\nif(color.r>.97&&color.b>.97)vColor*=instanceColor;\n#endif'); };
const MAX = 40, M = new THREE.Matrix4(), Mf = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = V(0, 0, 0), U = V(1, 1, 1), K = new THREE.Color(), N = V(0, 0, 0), Y = V(0, 1, 0);

export class DesenhoDosCarros {
  private m: THREE.InstancedMesh[]; private frente: THREE.InstancedMesh; private tras: THREE.InstancedMesh; private sombra: THREE.InstancedMesh; private facho: THREE.InstancedMesh;
  constructor(alvo: THREE.Object3D, private altura: (x: number, z: number) => number) {
    this.m = TIPOS.map((_, i) => { const im = new THREE.InstancedMesh(modelo(i), lataria, MAX); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.setColorAt(0, K.setHex(0xffffff)); alvo.add(im); return im; });
    const par = (z: number) => { const g = new Batch(); for (const s of [-1, 1]) g.add(bxg(.3, .13, .05), 0xffffff, mtx(s * .72, 0, z)); return g.build(pintura).geometry; }, faz = (g: THREE.BufferGeometry, m: THREE.Material) => { const im = new THREE.InstancedMesh(g, m, MAX); im.frustumCulled = false; im.setColorAt(0, K.setHex(0xffffff)); alvo.add(im); return im; };
    this.frente = faz(par(0), new THREE.MeshBasicMaterial({ color: 0xffffff })); this.tras = faz(par(0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const ch = new THREE.PlaneGeometry(1, 1); ch.rotateX(-Math.PI / 2); this.sombra = faz(ch, new THREE.MeshBasicMaterial({ map: luz, color: 0x000000, transparent: true, opacity: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); this.facho = faz(ch, new THREE.MeshBasicMaterial({ map: luz, color: 0xffe2b0, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false })); this.sombra.renderOrder = 1; this.facho.renderOrder = 2;
  }
  quadro(carros: Carro[], noite: number, ox: number, oz: number) {
    const n = this.m.map(() => 0); let k = 0, f = 0; this.facho.visible = noite > .2; (this.facho.material as THREE.MeshBasicMaterial).opacity = noite * .42;
    for (const c of carros) {
      if (c.viatura || Math.hypot(c.x - ox, c.z - oz) > 260 || !naTela(c.x, c.z)) continue; const T = TIPOS[c.tipo], s = Math.sin(c.rumo), q = Math.cos(c.rumo), a = this.altura(c.x + s * 1.2, c.z + q * 1.2), b = this.altura(c.x - s * 1.2, c.z - q * 1.2), im = this.m[c.tipo], i = n[c.tipo]++; N.set(-s * (a - b), 2.4, -q * (a - b)).normalize(); Q.setFromUnitVectors(Y, N).multiply(Q2.setFromAxisAngle(Y, c.rumo)); P.set(c.x, (a + b) / 2 + (c.sobe ?? 0), c.z); M.compose(P, Q, U); im.setMatrixAt(i, M); im.setColorAt(i, K.setHex(CORES[c.cor % CORES.length]));
      const y = c.tipo === 4 ? .72 : .68 + (c.tipo === 2 ? .08 : 0); this.frente.setMatrixAt(k, Mf.copy(M).multiply(mtx(0, y, T.c - .02, 0, 0, 0, T.l / .9))); this.frente.setColorAt(k, K.setScalar(.75 + noite * 2.2)); this.tras.setMatrixAt(k, Mf.copy(M).multiply(mtx(0, y + .06, -T.c + .02, 0, 0, 0, T.l / .9))); this.tras.setColorAt(k, K.setRGB(c.freia ? 1.9 : .35 + noite * .5, c.freia ? .12 : .02, .02));
      this.sombra.setMatrixAt(k, Mf.copy(M).multiply(new THREE.Matrix4().makeScale(T.l * 3.6, 1, T.c * 2.9).setPosition(0, .03, 0))); if (noite > .2) this.facho.setMatrixAt(f++, Mf.copy(M).multiply(new THREE.Matrix4().makeScale(5.5, 1, 13).setPosition(0, .05, T.c + 5))); k++;
    }
    this.m.forEach((im, i) => { im.count = n[i]; im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true; }); for (const [im, q] of [[this.frente, k], [this.tras, k], [this.sombra, k], [this.facho, f]] as [THREE.InstancedMesh, number][]) { im.count = q; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  }
}
