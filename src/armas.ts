import * as THREE from 'three';
import { Batch, V, bxg, cyl, luz, mtx, pintura } from './modelos/geometria';
import type { Progresso } from './progresso';
import { ARMAS, LISTA_A, type Arma } from './roubo';

/** Armas inventadas, desenhadas por código. A ponta do cano olha pra +z. */
function desenho(a: Arma) {
  const b = new Batch(), P = 0x1d2026, M = 0x4a4d54, K = 0x6b4727;
  if (a === 'pistola') { b.add(bxg(.034, .045, .2), M, mtx(0, .03, .07)); b.add(bxg(.03, .03, .17), P, mtx(0, 0, .06)); b.add(bxg(.03, .11, .045), P, mtx(0, -.05, -.01, .18)); b.add(cyl(.009, .009, .02, 8), P, mtx(0, .032, .178, Math.PI / 2)); }
  else if (a === 'escopeta') { b.add(cyl(.017, .017, .52, 10), M, mtx(0, .035, .34, Math.PI / 2)); b.add(cyl(.015, .015, .42, 10), P, mtx(0, 0, .3, Math.PI / 2)); b.add(bxg(.05, .05, .15), K, mtx(0, 0, .32)); b.add(bxg(.045, .075, .2), M, mtx(0, .015, .02)); b.add(bxg(.04, .08, .26), K, mtx(0, -.03, -.18, -.16)); }
  else { b.add(cyl(.012, .012, .3, 8), M, mtx(0, .03, .5, Math.PI / 2)); b.add(cyl(.02, .02, .06, 8), P, mtx(0, .03, .64, Math.PI / 2)); b.add(bxg(.05, .06, .24), P, mtx(0, .025, .27)); b.add(bxg(.05, .08, .24), M, mtx(0, .015, .03)); b.add(bxg(.034, .17, .065), P, mtx(0, -.09, .08, -.24)); b.add(bxg(.034, .1, .045), P, mtx(0, -.06, -.06, .24)); b.add(bxg(.04, .07, .22), P, mtx(0, -.005, -.2)); b.add(bxg(.02, .035, .09), P, mtx(0, .08, .04)); }
  const m = b.build(pintura); m.castShadow = true; return m;
}
const PONTA: Record<Arma, number> = { pistola: .19, escopeta: .61, fuzil: .68 };
export interface Tiro { x: number; z: number; y: number; dx: number; dz: number; alcance: number; dano: number }
/** arma na mão do Nando: desenho, cadência, clarão e risco do tiro */
export class Armas {
  segura = false; private espera = 0; private brilho = 0; private feitas: Partial<Record<Arma, THREE.Mesh>> = {}; private na: Arma | null = null; private fogo: THREE.Sprite; private risco: THREE.Line; private botao = document.querySelector('#atira') as HTMLElement; private troca = document.querySelector('#trocaArma') as HTMLElement; private antes = '';
  constructor(private dono: THREE.Object3D, cena: THREE.Object3D, private p: Progresso, private cb: { /** acha no que o tiro bate; devolve a distância */ acerta(t: Tiro): number; mira(): number; som(a: Arma): void; clique(): void; aviso(a: string, b: string, dura?: number): void }) {
    this.fogo = new THREE.Sprite(new THREE.SpriteMaterial({ map: luz, color: 0xffc060, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); this.fogo.visible = false; cena.add(this.fogo); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)); this.risco = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: .8 })); this.risco.frustumCulled = false; this.risco.visible = false; cena.add(this.risco);
    const b = this.botao; b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* sem captura */ } this.segura = true; }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { this.segura = false; }); b.addEventListener('contextmenu', e => e.preventDefault()); this.troca.addEventListener('click', () => { this.proxima(); this.troca.blur(); });
  }
  get mao() { return this.p.d.arma; }
  /** guarda a arma ou passa pra próxima comprada */
  proxima() { const l: (Arma | null)[] = [null, ...LISTA_A.filter(a => this.p.d.armas[a] !== undefined)]; if (l.length < 2) return; this.p.d.arma = l[(l.indexOf(this.p.d.arma) + 1) % l.length]; this.p.mudou(); this.segura = false; this.cb.aviso('', this.p.d.arma ? ARMAS[this.p.d.arma].nome : 'Arma guardada', 1.4); }
  /** ligada = o Nando está a pé e livre pra atirar. Devolve true no quadro em que atirou */
  quadro(dt: number, ligada: boolean, rumo: number) {
    const a = ligada ? this.p.d.arma : null; this.espera = Math.max(0, this.espera - dt); if (this.brilho > 0 && (this.brilho -= dt) <= 0) this.fogo.visible = this.risco.visible = false;
    if (a !== this.na) { if (this.na) this.feitas[this.na]!.visible = false; if (a) { if (!this.feitas[a]) { this.feitas[a] = desenho(a); this.dono.add(this.feitas[a]!); } this.feitas[a]!.visible = true; } this.na = a; } if (a) this.feitas[a]!.position.set(-.1, 1.33, a === 'pistola' ? .5 : .3);
    const tem = LISTA_A.some(k => this.p.d.armas[k] !== undefined), h = `${tem}|${a}|${a ? this.p.d.armas[a] : ''}`; if (h !== this.antes) { this.antes = h; this.troca.classList.toggle('some', !tem); this.botao.classList.toggle('some', !a); this.troca.querySelector('span')!.textContent = a ? ARMAS[a].nome.split(' ')[0] : 'Pegar arma'; if (a) this.botao.querySelector('small')!.textContent = String(this.p.d.armas[a]); }
    if (!a || !this.segura || this.espera) return false; const i = ARMAS[a]; if (a !== 'fuzil') this.segura = false; if (!this.p.d.armas[a]) { this.espera = .5; this.cb.clique(); this.cb.aviso('Sem bala', 'O Coruja vende munição na Favela da Lua', 2.2); return false; }
    this.p.d.armas[a]!--; this.p.mudou(); this.espera = i.cada; const d = this.cb.mira(); void rumo; const dx = Math.sin(d), dz = Math.cos(d), o = this.dono.localToWorld(V(-.1, 1.36, (a === 'pistola' ? .5 : .3) + PONTA[a])), r = this.cb.acerta({ x: o.x, y: o.y, z: o.z, dx, dz, alcance: i.alcance, dano: i.dano });
    this.fogo.position.copy(o); this.fogo.scale.setScalar(a === 'escopeta' ? 1.1 : .7); const q = this.risco.geometry.attributes.position as THREE.BufferAttribute; q.setXYZ(0, o.x, o.y, o.z); q.setXYZ(1, o.x + dx * r, o.y - .2, o.z + dz * r); q.needsUpdate = true; this.fogo.visible = this.risco.visible = true; this.brilho = .05; this.cb.som(a); return true;
  }
}
