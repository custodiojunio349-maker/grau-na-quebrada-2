import * as THREE from 'three';
import { ORIGINAL, PECAS, visualDe, type Pecas } from '../../config/loja';
import type { NomeMoto } from '../../config/fisica';
import { Contatos } from '../../modelos/contato';
import { prontasAgora, temMoto } from '../../modelos/arquivos';
import { Batch, bxg, cyl, limita, luz, mtx, pintura, sph } from '../../modelos/geometria';
import { descarta, fazMoto } from '../../modelos/garagem3d';
import { TORCIDA, makePerson, poseRide, type Pessoa } from '../../modelos/pessoa';
import type { Moto3D } from '../../modelos/moto3d';
import { sorteiaModelo } from '../../roubo';
import { naTela, olho, type Longe } from '../longe';
import { Lote, assenta } from './carros';
import { MOTO, type Carro } from './transito';

/** Gente andando de moto no trânsito. Os mais perto são moto e pessoa de verdade; os de longe, um desenho simples. */
export interface Piloto { nome: NomeMoto; pecas: Pecas; roupa: number }
export const PILOTOS = { perto: 42, quantos: 3 };
const M = new THREE.Matrix4(), Mi = new THREE.Matrix4(), MAX = 16;
/** moto com gente em cima, pra ver de longe: poucos triângulos; a cor da moto vem de fora */
function simples() {
  const b = new Batch(), COR = 0xfdfdfd, roda = (z: number) => { const g = cyl(.31, .31, .11, 10); g.rotateZ(Math.PI / 2); b.add(g, 0x17181b, mtx(0, .31, z)); const a = cyl(.18, .18, .12, 8); a.rotateZ(Math.PI / 2); b.add(a, 0x8b9098, mtx(0, .31, z)); }; roda(.68); roda(-.66);
  b.add(bxg(.2, .34, .5), 0x2c2e34, mtx(0, .48, .02)); b.add(bxg(.25, .24, .46), COR, mtx(0, .84, .2, .12)); b.add(bxg(.22, .1, .66), 0x1d2026, mtx(0, .8, -.32)); b.add(bxg(.18, .16, .36), COR, mtx(0, .78, -.62, -.2)); b.add(bxg(.2, .2, .12), COR, mtx(0, .98, .56)); b.add(bxg(.15, .13, .04), 0xf1ece0, mtx(0, .98, .635)); b.add(bxg(.14, .07, .04), 0xa80f0c, mtx(0, .8, -.82)); for (const s of [-1, 1]) b.add(bxg(.05, .66, .06), 0x8b9098, mtx(s * .1, .62, .62, -.38)); b.add(bxg(.7, .035, .04), 0x2c2e34, mtx(0, 1.06, .42)); b.add(bxg(.1, .1, .6), 0x9a9fa7, mtx(-.17, .42, -.5));
  /* pessoa */ b.add(bxg(.36, .56, .24), 0x25354f, mtx(0, 1.16, -.24, .2)); b.add(sph(.15, 8, 6), 0x15161a, mtx(0, 1.6, -.14)); for (const s of [-1, 1]) { b.add(bxg(.15, .15, .5), 0x33373e, mtx(s * .16, .84, -.02, .1)); b.add(bxg(.12, .44, .13), 0x33373e, mtx(s * .18, .58, .12, .25)); b.add(bxg(.1, .1, .3), 0x25354f, mtx(s * .25, 1.3, -.02, .75)); b.add(bxg(.08, .08, .3), 0x9a6a4a, mtx(s * .28, 1.13, .22, .3)); }
  const g = b.build(pintura).geometry, c = g.attributes.color, a = g.attributes.asp as THREE.BufferAttribute, P = g.attributes.position; for (let k = 0; k < c.count; k++) { const m = c.getX(k) > .97 && c.getZ(k) > .97 ? 1 : P.getZ(k) > .6 && P.getY(k) > .9 && c.getX(k) > .8 ? 2 : P.getZ(k) < -.79 && P.getY(k) > .75 && c.getX(k) > .3 && c.getY(k) < .05 ? 3 : 0; if (m) a.setX(k, a.getX(k) + 2 * m); } return g;
}
interface Real { m: Moto3D; p: Pessoa; dono: { x: number; z: number }; rumo: number; inc: number; pe: number }
export class Motoqueiros {
  private l = new Map<Carro, Real>(); private longeM: Lote; private sombra = new Contatos(MAX + 4); private folga = 0; private t = 0; private luzes: THREE.InstancedMesh;
  constructor(private raiz: THREE.Object3D, private altura: (x: number, z: number) => number, private longe: Longe, private rnd: () => number = Math.random) {
    this.longeM = new Lote(raiz, simples(), MAX); raiz.add(this.sombra.malha); const ch = new THREE.PlaneGeometry(1, 1); ch.rotateX(-Math.PI / 2); this.luzes = new THREE.InstancedMesh(ch, new THREE.MeshBasicMaterial({ map: luz, color: 0xffe2b0, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false }), MAX); this.luzes.frustumCulled = false; this.luzes.renderOrder = 2; raiz.add(this.luzes);
  }
  /** só modelos que já baixaram */
  private modelo(): NomeMoto { for (let k = 0; k < 14; k++) { const n = sorteiaModelo(this.rnd); if (temMoto(n)) return n; } return prontasAgora()[0]; }
  /** que moto, cor e roupa esse motoqueiro usa (escolhido quando ele aparece) */
  piloto(c: Carro): Piloto { return (c.piloto ??= { nome: this.modelo(), pecas: { ...ORIGINAL, cor: this.rnd() < .6 ? Math.floor(this.rnd() * PECAS[0].itens.length) : 0 }, roupa: Math.floor(this.rnd() * TORCIDA.length) }) as Piloto; }
  private monta(c: Carro) { const q = this.piloto(c), m = fazMoto(q.nome, q.pecas, true), p = makePerson({ ...TORCIDA[q.roupa], bone: undefined, capacete: true, mochila: q.roupa % 2 ? undefined : 0xe8702a }, 9), dono = { x: c.x, z: c.z }; m.dobra(1); m.body.add(p.root); this.raiz.add(m.root); m.root.traverse(o => { if (o instanceof THREE.Mesh) this.longe.poe(o, [[.035, 10], [.09, 24]], dono); }); this.l.set(c, { m, p, dono, rumo: c.rumo, inc: 0, pe: 0 }); }
  private some(c: Carro) { const r = this.l.get(c); if (!r) return; this.longe.tira(r.m.root); this.raiz.remove(r.m.root); descarta(r.m); this.l.delete(c); }
  limpa() { for (const c of [...this.l.keys()]) this.some(c); }
  /** quantos estão feitos de verdade agora */ get reais() { return this.l.size; }
  quadro(dt: number, carros: Carro[], noite: number, ox: number, oz: number, vista = 260) {
    this.t += dt; this.folga -= dt; const l: { c: Carro; d: number }[] = []; for (const c of carros) if (c.tipo === MOTO) { const d = Math.hypot(c.x - olho.x, c.z - olho.z), p = Math.hypot(c.x - ox, c.z - oz); if (p < vista) l.push({ c, d: Math.min(d, p) - (this.l.has(c) ? 7 : 0) }); } l.sort((a, b) => a.d - b.d);
    const fica = new Set(l.filter((q, k) => k < PILOTOS.quantos && q.d < PILOTOS.perto).map(q => q.c)); for (const c of [...this.l.keys()]) if (!fica.has(c)) this.some(c); if (this.folga <= 0) for (const c of fica) if (!this.l.has(c)) { this.monta(c); this.folga = .3; break; }
    this.longeM.comeca(); this.sombra.comeca(); let f = 0; (this.luzes.material as THREE.MeshBasicMaterial).opacity = noite * .4;
    for (const { c } of l) {
      const r = this.l.get(c); if (!r && !naTela(c.x, c.z)) continue; const a = assenta(c, this.altura, M, .7), g = c.empina ?? 0; this.sombra.poe('moto', c.x, a.y, c.z, c.rumo, a.n.x, a.n.y, a.n.z, Math.sin(g) * 1.3, 0); if (noite > .2 && f < MAX) this.luzes.setMatrixAt(f++, Mi.makeScale(3.4, 1, 11).setPosition(0, .05, 5.6).premultiply(M));
      if (!r) { const q = c.piloto as Piloto | undefined; this.longeM.poe(M, q ? visualDe(q.nome, q.pecas).cor : 0x9b1f1c, .1 + noite * 2.4, c.freia ? 1.7 : .1 + noite * .5); if (!q) this.piloto(c); continue; }
      r.dono.x = c.x; r.dono.z = c.z; const dr = Math.atan2(Math.sin(c.rumo - r.rumo), Math.cos(c.rumo - r.rumo)); r.rumo = c.rumo; if (dt > 0) { r.inc += (limita(Math.atan(-c.v * dr / dt / 9.8), -.6, .6) - r.inc) * Math.min(1, dt * 6); r.pe += ((c.v < .5 ? 1 : 0) - r.pe) * Math.min(1, dt * 7); }
      const m = r.m; m.root.position.setFromMatrixPosition(M); m.root.quaternion.setFromRotationMatrix(M); m.root.rotateZ(r.inc); m.body.rotation.x = -g; /* gira em volta do eixo de trás */ m.body.position.set(0, m.r - m.r * Math.cos(g) + .7 * Math.sin(g), -.7 + m.r * Math.sin(g) + .7 * Math.cos(g)); m.fr.rotation.y = limita(dr / Math.max(dt, .008) * .25 / Math.max(1, c.v * .3), -.35, .35); m.rw.rotation.x += c.v / m.r * dt; m.fw.rotation.x += c.v / .33 * dt; m.tg.scale.setScalar(c.freia ? .55 : .2 + noite * .25);
      if (Math.hypot(c.x - olho.x, c.z - olho.z) < 34) poseRide(r.p, m, { ang: g, corpo: g > .1 ? .8 : 0, guidao: m.fr.rotation.y, pe: r.pe, ladoPe: 1, treme: c.v < .5 ? Math.sin(this.t * 30) * .001 : 0, curva: limita(r.inc / .7, -1, 1), vento: limita(c.v / 30, 0, .5), ar: 0 });
    }
    this.longeM.pronto(); this.sombra.pronto(); this.luzes.count = f; this.luzes.visible = f > 0; this.luzes.instanceMatrix.needsUpdate = true;
  }
}
