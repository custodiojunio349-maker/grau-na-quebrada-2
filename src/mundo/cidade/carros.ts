import { naTela, olho } from '../longe';
import * as THREE from 'three';
import { Contatos } from '../../modelos/contato';
import { comRelevoFino } from '../../modelos/relevo';
import { V, luz, pintura } from '../../modelos/geometria';
import { NOMES_CARRO, geoCarro, medidas, parteDe, type Nivel } from '../../modelos/carros3d';
import { MOTO, TIPOS, type Carro } from './transito';

export const CORES = [0xe9e9e6, 0xc9ccd0, 0x3b3e44, 0x9b1f1c, 0x23497f, 0xd9b23a, 0x2f5d46, 0x8a8f96, 0x6d3d2a];
/** até que distância o carro é desenhado com todos os detalhes, quantos de uma vez, e a partir de onde vira o bem simples */
export const NIVEIS = { perto: 22, quantos: 4, longe: 55 };
/** o material dos carros: cada um recebe sua cor só na lataria, e farol e lanterna acendem sozinhos (marcas de carros3d.ts) */
export const lataria = comRelevoFino(pintura.clone()); lataria.envMapIntensity = 1.5; lataria.onBeforeCompile = (s, r) => {
  pintura.onBeforeCompile(s, r); s.vertexShader = 'attribute vec2 luzes;varying vec3 vAceso;\n' + s.vertexShader.replace('#include <color_vertex>\nvAsp=asp;', 'float mc=floor((asp.x+.01)*.5);vAsp=vec2(asp.x-2.*mc,asp.y);vColor=color;\n#ifdef USE_INSTANCING_COLOR\nif(mc==1.)vColor*=instanceColor;\n#endif\nvAceso=mc==2.?vec3(1.,.94,.82)*luzes.x:mc==3.?vec3(1.,.05,.03)*luzes.y:vec3(0.);');
  s.fragmentShader = 'varying vec3 vAceso;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vAceso;');
};
const K = new THREE.Color(), M = new THREE.Matrix4(), Mf = new THREE.Matrix4(), Mr = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = V(0, 0, 0), U = V(1, 1, 1), N = V(0, 0, 0), Y = V(0, 1, 0), E = new THREE.Euler(0, 0, 0, 'YXZ');
/** muitos iguais desenhados de uma vez, cada um com sua cor e suas luzes */
export class Lote {
  m: THREE.InstancedMesh; private l: THREE.InstancedBufferAttribute; private n = 0;
  constructor(alvo: THREE.Object3D, g: THREE.BufferGeometry, private max: number, sombra = true) { this.l = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); this.l.setUsage(THREE.DynamicDrawUsage); g.setAttribute('luzes', this.l); const m = (this.m = new THREE.InstancedMesh(g, lataria, max)); m.castShadow = sombra; m.receiveShadow = true; m.frustumCulled = false; m.visible = false; m.setColorAt(0, K.setHex(0xffffff)); alvo.add(m); }
  comeca() { this.n = 0; }
  poe(M: THREE.Matrix4, cor: number, farol = 0, freio = 0) { if (this.n >= this.max) return; const i = this.n++; this.m.setMatrixAt(i, M); this.m.setColorAt(i, K.setHex(cor)); this.l.setXY(i, farol, freio); }
  pronto() { const m = this.m; m.count = this.n; m.visible = this.n > 0; if (!this.n) return; m.instanceMatrix.needsUpdate = m.instanceColor!.needsUpdate = this.l.needsUpdate = true; }
}
/** onde o carro está, acompanhando a ladeira */
export function assenta(c: { x: number; z: number; rumo: number; sobe?: number }, altura: (x: number, z: number) => number, M: THREE.Matrix4, meio = 1.2) { const s = Math.sin(c.rumo), q = Math.cos(c.rumo), a = altura(c.x + s * meio, c.z + q * meio), b = altura(c.x - s * meio, c.z - q * meio); N.set(-s * (a - b), 2 * meio, -q * (a - b)).normalize(); Q.setFromUnitVectors(Y, N).multiply(Q2.setFromAxisAngle(Y, c.rumo)); M.compose(P.set(c.x, (a + b) / 2 + (c.sobe ?? 0), c.z), Q, U); return { y: (a + b) / 2, n: N }; }
/** Rodas de um tipo de carro: giram conforme ele anda e viram na curva */
const RODA = new WeakMap<object, { x: number; z: number; rumo: number; giro: number; vira: number }>();
export function poeRodas(l: Lote, c: { x: number; z: number; rumo: number }, tipo: number, M: THREE.Matrix4) {
  const m = medidas(tipo); let r = RODA.get(c); if (!r) RODA.set(c, (r = { x: c.x, z: c.z, rumo: c.rumo, giro: 0, vira: 0 })); const dx = c.x - r.x, dz = c.z - r.z, d = dx * Math.sin(c.rumo) + dz * Math.cos(c.rumo); if (Math.abs(d) > .002) { const dr = Math.atan2(Math.sin(c.rumo - r.rumo), Math.cos(c.rumo - r.rumo)); r.giro += Math.abs(d) < 3 ? d / m.rr : 0; r.vira += (Math.max(-.5, Math.min(.5, Math.atan(dr / d * (m.eixos[0] - m.eixos[1])))) - r.vira) * .2; r.x = c.x; r.z = c.z; r.rumo = c.rumo; }
  m.eixos.forEach((z, i) => { for (const s of [1, -1]) { E.set(s * r!.giro, (s < 0 ? Math.PI : 0) + (i ? 0 : r!.vira), 0); Mr.compose(P.set(s * (m.l - .115), m.rr, z), Q.setFromEuler(E), N.setScalar(m.rr / .32)); l.poe(Mr.premultiply(M), 0xffffff); } });
}
const MAX = 40, PERTOS = 9;

export class DesenhoDosCarros {
  private m: Record<Nivel, Lote>[]; private rodas: Lote; private sombra = new Contatos(MAX); private facho: THREE.InstancedMesh; private eram = new Set<number>();
  constructor(alvo: THREE.Object3D, private altura: (x: number, z: number) => number) {
    const faz = (n: string, k: Nivel, q: number) => new Lote(alvo, geoCarro([parteDe(n, k)]), q, k !== 'mini'); this.m = NOMES_CARRO.map(n => ({ perto: faz(n, 'perto', PERTOS), longe: faz(n, 'longe', MAX), mini: faz(n, 'mini', MAX) })); this.rodas = new Lote(alvo, geoCarro(['roda']), PERTOS * 4);
    const ch = new THREE.PlaneGeometry(1, 1); ch.rotateX(-Math.PI / 2); alvo.add(this.sombra.malha); this.facho = new THREE.InstancedMesh(ch, new THREE.MeshBasicMaterial({ map: luz, color: 0xffe2b0, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false }), MAX); this.facho.frustumCulled = false; this.facho.renderOrder = 2; alvo.add(this.facho);
  }
  quadro(carros: Carro[], noite: number, ox: number, oz: number, vista = 260) {
    let f = 0; this.sombra.comeca(); for (const q of this.m) for (const n of ['perto', 'longe', 'mini'] as const) q[n].comeca(); this.rodas.comeca(); (this.facho.material as THREE.MeshBasicMaterial).opacity = noite * .42;
    const l: { c: Carro; d: number }[] = []; for (const c of carros) if (!c.viatura && c.tipo !== MOTO && Math.hypot(c.x - ox, c.z - oz) < vista && naTela(c.x, c.z)) l.push({ c, d: Math.hypot(c.x - olho.x, c.z - olho.z) - (this.eram.has(c.id) ? 3 : 0) }); l.sort((a, b) => a.d - b.d); this.eram.clear();
    l.forEach(({ c, d }, k) => {
      const nivel: Nivel = d < NIVEIS.perto && k < NIVEIS.quantos ? 'perto' : d < NIVEIS.longe ? 'longe' : 'mini', a = assenta(c, this.altura, M), T = TIPOS[c.tipo]; this.m[c.tipo][nivel].poe(M, CORES[c.cor % CORES.length], .1 + noite * 2.4, c.freia ? 1.7 : .04 + noite * .55);
      this.sombra.poe('carro', c.x, a.y, c.z, c.rumo, a.n.x, a.n.y, a.n.z, c.sobe ?? 0, 0, T.c); if (noite > .2 && f < MAX) this.facho.setMatrixAt(f++, Mf.copy(M).multiply(Mr.makeScale(5.5, 1, 13).setPosition(0, .05, T.c + 5))); if (nivel === 'perto') { this.eram.add(c.id); poeRodas(this.rodas, c, c.tipo, M); }
    });
    for (const q of this.m) for (const n of ['perto', 'longe', 'mini'] as const) q[n].pronto(); this.rodas.pronto(); this.facho.count = f; this.facho.visible = f > 0; this.facho.instanceMatrix.needsUpdate = true; this.sombra.pronto();
  }
}
