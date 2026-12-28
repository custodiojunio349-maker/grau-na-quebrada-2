import * as THREE from 'three';
import { BAIXO, V, limita } from './geometria';
import { pose, type Pessoa } from './pessoa';
import type { Chao } from '../fisica/moto';

/**
 * Boneco de queda: o corpo vira 15 pontos ligados por "ossos" de tamanho fixo.
 * Cada ponto cai, bate no chão e arrasta. Depois ele levanta sozinho.
 */
const NOMES = ['quadril', 'peito', 'cabeca', 'omE', 'omD', 'coE', 'coD', 'maE', 'maD', 'baE', 'baD', 'joE', 'joD', 'peE', 'peD'] as const;
type Nome = (typeof NOMES)[number];
const I = Object.fromEntries(NOMES.map((n, i) => [n, i])) as Record<Nome, number>;
const OSSOS: [Nome, Nome, number?][] = [['quadril', 'peito'], ['peito', 'cabeca'], ['peito', 'omE'], ['peito', 'omD'], ['omE', 'omD'], ['quadril', 'omE'], ['quadril', 'omD'], ['quadril', 'cabeca'], ['omE', 'coE'], ['coE', 'maE'], ['omD', 'coD'], ['coD', 'maD'], ['quadril', 'baE'], ['quadril', 'baD'], ['baE', 'baD'], ['baE', 'joE'], ['joE', 'peE'], ['baD', 'joD'], ['joD', 'peD'], ['peito', 'baE'], ['peito', 'baD'], ['cabeca', 'omE'], ['cabeca', 'omD']];
const RAIO = NOMES.map(n => (n === 'peito' || n === 'quadril' ? 0.14 : n === 'cabeca' ? 0.17 : 0.06));

/** lê onde estão as juntas do piloto agora, em coordenadas do mundo */
function pontos(J: Pessoa) {
  J.root.updateWorldMatrix(true, true); const w = (o: THREE.Object3D) => o.getWorldPosition(V(0, 0, 0)), t = (y: number, x = 0) => J.torso.localToWorld(V(x, y, 0)) as THREE.Vector3;
  return [w(J.torso), t(0.48), t(0.76), t(0.5, 0.205), t(0.5, -0.205), w(J.fL), w(J.fR), w(J.hL), w(J.hR), w(J.tL), w(J.tR), w(J.sL), w(J.sR), w(J.shL), w(J.shR)];
}
const _a = V(0, 0, 0), _b = V(0, 0, 0), _c = V(0, 0, 0), _m = new THREE.Matrix4();

export class Boneco {
  p: THREE.Vector3[] = []; ant: THREE.Vector3[] = []; tam: number[] = []; tempo = 0; parado = 0; private alvo: THREE.Vector3[] = []; private de: THREE.Vector3[] = [];
  constructor(private J: Pessoa, private chao: Chao) {}

  solta(vx: number, vy: number, vz: number, gira: number) {
    this.p = pontos(this.J); this.tam = OSSOS.map(([a, b]) => this.p[I[a]].distanceTo(this.p[I[b]])); const q = this.p[0], n = Math.hypot(vx, vz) || 1;
    /* velocidade inicial: a da moto mais o tombo */
    this.ant = this.p.map(p => { const dy = p.y - q.y, r = Math.random() * 0.6 - 0.3; return V(p.x - (vx + (vx / n) * dy * gira + r) / 120, p.y - (vy + r) / 120, p.z - (vz + (vz / n) * dy * gira + r) / 120); });
    this.tempo = 0; this.parado = 0; this.alvo = [];
  }
  /** um passo de 1/120 s; devolve a velocidade da pancada mais forte */
  passo() {
    let bate = 0; const h = 1 / 120; this.tempo += h; let anda = 0;
    this.p.forEach((p, i) => { const a = this.ant[i], vx = (p.x - a.x) * 0.999, vy = (p.y - a.y) * 0.999, vz = (p.z - a.z) * 0.999; a.copy(p); p.x += vx; p.y += vy - 9.8 * h * h; p.z += vz; anda = Math.max(anda, Math.hypot(vx, vz) / h); });
    for (let k = 0; k < 10; k++) {
      OSSOS.forEach(([a, b], i) => { const A = this.p[I[a]], B = this.p[I[b]]; _a.copy(B).sub(A); const d = _a.length() || 1e-4; _a.multiplyScalar(((d - this.tam[i]) / d) * 0.5); A.add(_a); B.sub(_a); });
      this.evita('peE', 'quadril', 0.45); this.evita('peD', 'quadril', 0.45); this.evita('maE', 'cabeca', 0.2); this.evita('maD', 'cabeca', 0.2); this.evita('joE', 'joD', 0.14); this.evita('peE', 'peD', 0.14); this.evita('joE', 'peito', 0.42); this.evita('joD', 'peito', 0.42);
      this.p.forEach((p, i) => { const g = this.chao.altura(p.x, p.z) + RAIO[i]; if (p.y < g) { const a = this.ant[i], v = (a.y - p.y) / h; if (k === 0 && v > bate) bate = v; p.y = g; a.y = g - (a.y - g) * -0.12; const at = 0.045; a.x += (p.x - a.x) * at; a.z += (p.z - a.z) * at; } });
    }
    this.parado = anda < 0.5 ? this.parado + h : 0; this.veste(this.p); return bate;
  }
  private evita(a: Nome, b: Nome, min: number) { const A = this.p[I[a]], B = this.p[I[b]]; _a.copy(A).sub(B); const d = _a.length(); if (d < min && d > 1e-4) { _a.multiplyScalar(((min - d) / d) * 0.5); A.add(_a); B.sub(_a); } }

  /** prepara o "levantar": do corpo caído até agachado e em pé */
  preparaLevantar() {
    const J = this.J, q = this.p[0], c = this.p[2], rumo = Math.atan2(c.x - q.x, c.z - q.z), y = this.chao.altura(q.x, q.z);
    this.de = this.p.map(p => p.clone()); J.root.position.set(q.x, y, q.z); J.root.rotation.set(0, rumo, 0);
    pose(J, { hip: V(0, 0.42, -0.05), lean: 0.75, hL: V(0.24, 0.1, 0.42), hR: V(-0.2, 0.55, 0.3), fL: V(0.12, 0, -0.25), fR: V(-0.12, 0, 0.22) }); const agacha = pontos(J);
    pose(J, { hip: V(0, 0.92, 0), lean: 0.03, hL: V(0.27, 0.9, 0.04), hR: V(-0.27, 0.9, 0.04), fL: V(0.1, 0, 0), fR: V(-0.1, 0, 0) }); this.alvo = [...agacha, ...pontos(J)];
    return { x: q.x, y, z: q.z, rumo };
  }
  levanta(t: number) {
    const n = NOMES.length, k = limita(t * 2, 0, 1), k2 = limita(t * 2 - 1, 0, 1), s = (x: number) => x * x * (3 - 2 * x);
    this.veste(this.de.map((p, i) => p.clone().lerp(this.alvo[i], s(k)).lerp(this.alvo[n + i], s(k2))));
  }

  /** troca suave entre duas poses (subir e descer da moto) */
  preparaTroca(poeFim: () => void) { this.de = pontos(this.J); poeFim(); this.alvo = pontos(this.J); }
  troca(t: number, perna: 'peE' | 'peD') {
    const k = t * t * (3 - 2 * t), alto = Math.sin(Math.PI * t), j = perna === 'peE' ? 'joE' : 'joD';
    const p = this.de.map((p, i) => p.clone().lerp(this.alvo[i], k)); p.forEach(q => { q.y += alto * 0.06; }); p[I[perna]].y += alto * 0.5; p[I[j]].y += alto * 0.3; this.veste(p);
  }

  /** coloca as malhas do personagem em cima dos pontos */
  private veste(p: THREE.Vector3[]) {
    const J = this.J, P = (n: Nome) => p[I[n]]; J.root.position.set(0, 0, 0); J.root.rotation.set(0, 0, 0);
    _b.copy(P('peito')).sub(P('quadril')).normalize(); _a.copy(P('omE')).sub(P('omD')); _a.addScaledVector(_b, -_a.dot(_b)).normalize(); _c.crossVectors(_a, _b);
    J.torso.position.copy(P('quadril')); J.torso.quaternion.setFromRotationMatrix(_m.makeBasis(_a, _b, _c)); J.head.rotation.set(0.1, 0, 0);
    const osso = (m: THREE.Object3D, a: Nome, b: Nome) => { m.position.copy(P(a)); m.quaternion.setFromUnitVectors(BAIXO, _c.copy(P(b)).sub(P(a)).normalize()); };
    osso(J.uL, 'omE', 'coE'); osso(J.fL, 'coE', 'maE'); osso(J.uR, 'omD', 'coD'); osso(J.fR, 'coD', 'maD'); osso(J.tL, 'baE', 'joE'); osso(J.sL, 'joE', 'peE'); osso(J.tR, 'baD', 'joD'); osso(J.sR, 'joD', 'peD');
    J.hL.position.copy(P('maE')); J.hR.position.copy(P('maD')); J.shL.position.copy(P('peE')); J.shR.position.copy(P('peD')); J.shL.quaternion.copy(J.sL.quaternion); J.shR.quaternion.copy(J.sR.quaternion);
  }
}
