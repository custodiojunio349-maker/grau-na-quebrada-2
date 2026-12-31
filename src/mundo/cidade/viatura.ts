import * as THREE from 'three';
import { bxg, luz } from '../../modelos/geometria';
import { geoCarro, parteDe, type Nivel } from '../../modelos/carros3d';
import { Lote, NIVEIS, assenta, poeRodas } from './carros';
import { olho } from '../longe';
import type { Carro } from './transito';

/** Viatura da Patrulha da Vila, corporação inventada: sedã branco com faixa xadrez e giroflex. */
const MAX = 12, NV = ['perto', 'longe', 'mini'] as const, M = new THREE.Matrix4();
export class DesenhoDasViaturas {
  private feitas: { g: THREE.Group; r: THREE.Mesh; a: THREE.Mesh; br: THREE.Sprite; ba: THREE.Sprite }[] = []; private m: Record<Nivel, Lote>; private rodas: Lote; private t = 0;
  constructor(private raiz: THREE.Object3D, private altura: (x: number, z: number) => number) { const faz = (n: Nivel) => new Lote(raiz, geoCarro([parteDe('seda', n), parteDe('viatura', n)]), MAX, n !== 'mini'); this.m = { perto: faz('perto'), longe: faz('longe'), mini: faz('mini') }; this.rodas = new Lote(raiz, geoCarro(['roda']), MAX * 4); }
  private nova() {
    const g = new THREE.Group(), cor = (c: number) => new THREE.MeshBasicMaterial({ color: c }), r = new THREE.Mesh(bxg(.36, .11, .2), cor(0x4a0a08)), a = new THREE.Mesh(bxg(.36, .11, .2), cor(0x08134a)); r.position.set(.27, 1.525, -.26); a.position.set(-.27, 1.525, -.26); g.add(r, a); g.matrixAutoUpdate = false;
    const halo = (c: number, x: number) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: luz, color: c, blending: THREE.AdditiveBlending, depthWrite: false })); s.position.set(x, 1.6, -.26); s.scale.setScalar(2.6); s.visible = false; g.add(s); return s; }, br = halo(0xff2a1a, .35), ba = halo(0x2a5cff, -.35); this.raiz.add(g); const v = { g, r, a, br, ba }; this.feitas.push(v); return v;
  }
  quadro(dt: number, carros: { c: Carro; corre: boolean }[], noite: number) {
    this.t += dt; while (this.feitas.length < carros.length) this.nova(); for (const n of NV) this.m[n].comeca(); this.rodas.comeca(); let pertos = 0; this.feitas.forEach((v, i) => {
      const u = carros[i]; v.g.visible = !!u; if (!u) return; const c = u.c, d = Math.hypot(c.x - olho.x, c.z - olho.z), n: Nivel = d < NIVEIS.perto && pertos < Math.max(2, NIVEIS.quantos - 1) ? 'perto' : d < NIVEIS.longe ? 'longe' : 'mini'; assenta(c, this.altura, M); this.m[n].poe(M, 0xf2f2ef, .1 + noite * 2.4, c.freia ? 1.7 : .04 + noite * .55); if (n === 'perto') { pertos++; poeRodas(this.rodas, c, 1, M); } v.g.matrix.copy(M);
      const f = (this.t * 5 + i * .3) % 1, on = u.corre && (f < .16 || f > .24 && f < .4), onA = u.corre && (f > .5 && f < .66 || f > .74 && f < .9); (v.r.material as THREE.MeshBasicMaterial).color.setHex(on ? 0xff3a22 : 0x4a0a08); (v.a.material as THREE.MeshBasicMaterial).color.setHex(onA ? 0x3a78ff : 0x08134a); v.br.visible = on; v.ba.visible = onA; v.br.scale.setScalar(2.4 + noite * 3); v.ba.scale.setScalar(2.4 + noite * 3);
    }); for (const n of NV) this.m[n].pronto(); this.rodas.pronto();
  }
}
