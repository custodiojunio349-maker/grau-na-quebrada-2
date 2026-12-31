import * as THREE from 'three';
import { FACCOES } from './faccoes';
import { ORIGINAL, ORDEM } from './config/loja';
import { descarta, fazMoto } from './modelos/garagem3d';
import { NANDO, makePerson, passada, poseRide, poseWalk, type Pessoa } from './modelos/pessoa';
import { carregaMoto, temMoto } from './modelos/arquivos';
import type { Moto3D } from './modelos/moto3d';
import type { Longe } from './mundo/longe';
import type { Carro } from './mundo/cidade/transito';
import { FRASES, type Corpo, type Visita } from './online';

/** Desenha os outros jogadores: moto, boneco, nome e frase. */
const PERTO = 170, MAXIMO = 8, ATRASO = 170, CORES = [0x2f6fd0, 0xc23b6a, 0xd9a514, 0x6a4a94, 0x2f9e55, 0xe8702a, 0x0f8f9c, 0x9b1f1c];
interface Boneco { id: string; v: Visita; /** últimas posições recebidas, com a hora em que chegaram */ rastro: { t: number; c: Corpo }[]; j: Pessoa; m: Moto3D | null; feita: string; passo: number; placa: THREE.Sprite; escrito: string; balao: THREE.Sprite; fala: number; tFala: number; carro: Carro; agora: Corpo; dono: { x: number; z: number } }
const volta = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
function etiqueta() { const c = document.createElement('canvas'); c.width = 384; c.height = 80; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.visible = false; return s; }
function pinta(s: THREE.Sprite, txt: string, fundo: string, cor: string) { const t = s.material.map as THREE.CanvasTexture, c = t.image as HTMLCanvasElement, g = c.getContext('2d')!; g.clearRect(0, 0, 384, 80); g.font = '800 38px system-ui,sans-serif'; const w = Math.min(372, g.measureText(txt).width + 44); g.fillStyle = fundo; g.beginPath(); g.roundRect(192 - w / 2, 8, w, 62, 22); g.fill(); g.fillStyle = cor; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 192, 41, 350); t.needsUpdate = true; }

export class Visitas {
  private l = new Map<string, Boneco>(); /** carros dirigidos por outros, pro desenho do trânsito */ carros: Carro[] = [];
  constructor(private cena: THREE.Object3D) {}
  get lista() { return [...this.l.values()].map(b => ({ x: b.agora.x, z: b.agora.z, v: b.agora.v, cor: this.cor(b.v), motor: b.agora.modo === 'moto' || b.agora.modo === 'carro' })); }
  private cor(v: Visita) { return v.faccao < 0 ? '#ffffff' : FACCOES[v.faccao].cor; }
  private cria(v: Visita): Boneco { let h = 0; for (const c of v.nome) h = (h * 31 + c.charCodeAt(0)) >>> 0; const cor = v.faccao < 0 ? CORES[h % CORES.length] : parseInt(FACCOES[v.faccao].cor.slice(1), 16), j = makePerson({ ...NANDO, blusa: cor, manga: cor, mochila: undefined }, 10); const b: Boneco = { id: v.id, v, rastro: [], j, m: null, feita: '', passo: 0, placa: etiqueta(), escrito: '', balao: etiqueta(), fala: v.fala[1], tFala: 0, carro: { id: -1, tipo: 0, cor: 0, i: 0, j: 0, d: 0, faixa: 0, s: 0, tam: 4, v: 0, v0: 0, prox: 0, plano: null, naCurva: false, x: 0, z: 0, rumo: 0, freia: false, parado: 0, buzina: 0, susto: 0 }, agora: { ...v.corpo }, dono: { x: 0, z: 0 } }; b.placa.scale.set(1.9, .4, 1); b.balao.scale.set(2.3, .48, 1); this.cena.add(b.placa, b.balao); return b; }
  private some(b: Boneco, longe: Longe | null) { this.desmonta(b, longe); b.j.root.removeFromParent(); descarta({ root: b.j.root } as unknown as Moto3D); for (const s of [b.placa, b.balao]) { s.removeFromParent(); s.material.map!.dispose(); s.material.dispose(); } this.l.delete(b.id); }
  private desmonta(b: Boneco, longe: Longe | null) { if (!b.m) return; longe?.tira(b.m.root); b.j.root.removeFromParent(); this.cena.remove(b.m.root); descarta(b.m); b.m = null; b.feita = ''; }
  limpa(longe: Longe | null) { for (const b of [...this.l.values()]) this.some(b, longe); this.carros = []; }
  /** chegou notícia dos outros */
  recebe(vs: Visita[], x: number, z: number, longe: Longe | null) {
    const t = performance.now(), D = (v: Visita) => Math.hypot(v.corpo.x - x, v.corpo.z - z), fica = vs.filter(v => D(v) < PERTO + (this.l.has(v.id) ? 25 : 0)).sort((a, b) => D(a) - D(b)).slice(0, MAXIMO), ids = new Set(fica.map(v => v.id)); for (const b of [...this.l.values()]) if (!ids.has(b.id)) this.some(b, longe);
    let novo = false; for (const v of fica) { let b = this.l.get(v.id); if (!b) { if (novo) continue; /* um boneco novo por vez, pra não travar */ novo = true; b = this.cria(v); this.l.set(v.id, b); } b.v = v; const u = b.rastro[b.rastro.length - 1]; if (!u || JSON.stringify(u.c) !== JSON.stringify(v.corpo)) { if (u && t - u.t > 400) b.rastro = [{ t: t - 90, c: u.c }]; b.rastro.push({ t, c: v.corpo }); if (b.rastro.length > 12) b.rastro.shift(); } }
  }
  private onde(b: Boneco): Corpo {
    const q = performance.now() - ATRASO, r = b.rastro; let i = r.length - 1; while (i > 0 && r[i].t > q) i--; const A = r[i], B = r[i + 1]; if (!B) return A.c; if (A.c.modo !== B.c.modo || Math.hypot(A.c.x - B.c.x, A.c.z - B.c.z) > 25) return q < B.t ? A.c : B.c;
    const k = Math.max(0, Math.min(1, (q - A.t) / Math.max(1, B.t - A.t))), m = (n: 'x' | 'y' | 'z' | 'ang' | 'inclina' | 'alto' | 'v' | 'guidao') => A.c[n] + (B.c[n] - A.c[n]) * k; return { modo: B.c.modo, x: m('x'), y: m('y'), z: m('z'), rumo: A.c.rumo + volta(B.c.rumo - A.c.rumo) * k, ang: m('ang'), inclina: m('inclina'), alto: m('alto'), v: m('v'), guidao: m('guidao') };
  }
  /** onde cada visita pisa, pra sombra no chão */
  chaoDeles(f: (x: number, y: number, z: number, rumo: number, naMoto: boolean) => void) { const p = new THREE.Vector3(); for (const b of this.l.values()) { const moto = !!b.m && b.m.root.visible, r = moto ? b.m!.root : b.j.root; if (r.visible && r.parent) f(r.getWorldPosition(p).x, p.y, p.z, r.rotation.y, moto); } }
  quadro(dt: number, longe: Longe | null, x: number, z: number) {
    this.carros = []; let fez = false;
    for (const b of this.l.values()) {
      const c = (b.agora = this.onde(b)), v = b.v, chave = JSON.stringify(v.vis), naMoto = c.modo === 'moto'; b.dono.x = c.x; b.dono.z = c.z;
      if (naMoto && !temMoto(ORDEM[v.vis.tipo])) carregaMoto(ORDEM[v.vis.tipo]).catch(() => { /* tenta de novo depois */ }); else if (naMoto && b.feita !== chave && !fez) { fez = true; this.desmonta(b, longe); const w = v.vis; b.m = fazMoto(ORDEM[w.tipo], { ...ORIGINAL, escape: w.escape, retro: w.retro, tinta: w.cor, tintaAro: w.aro || undefined, ...(w.brilho >= 0 ? { brilho: w.brilho } : {}) }); b.feita = chave; this.cena.add(b.m.root); b.m.root.traverse(o => { if (o instanceof THREE.Mesh) longe?.poe(o, [[.035, 14], [.09, 40]], b.dono); }); }
      const J = b.j.root, m = b.m; if (m) m.root.visible = naMoto; J.visible = c.modo !== 'carro' && (!naMoto || !!m); let topo = 1.95;
      if (naMoto && m) { if (J.parent !== m.body) { m.body.add(J); J.position.set(0, 0, 0); J.rotation.set(0, 0, 0); m.dobra(1); } m.root.position.set(c.x, c.y, c.z); m.root.rotation.set(0, c.rumo, c.inclina); m.body.position.set(0, c.alto, 0); m.body.rotation.x = -c.ang; m.fr.rotation.y = c.guidao; m.rw.rotation.x += c.v / m.r * dt; m.fw.rotation.x += c.v / .36 * dt; poseRide(b.j, m, { ang: c.ang, corpo: c.ang > .2 ? 1 : 0, guidao: c.guidao, pe: 0, ladoPe: 1, treme: 0, curva: Math.max(-1, Math.min(1, c.inclina / .7)), vento: 0, ar: 0 }); topo = 2.1 + Math.max(0, Math.sin(c.ang)) * .5; }
      else if (c.modo === 'carro') { Object.assign(b.carro, { tipo: v.carro[0], cor: v.carro[1], x: c.x, z: c.z, rumo: c.rumo, v: c.v }); this.carros.push(b.carro); topo = 2.5; }
      else { if (J.parent !== this.cena) this.cena.add(J); J.rotation.order = 'YXZ'; J.position.set(c.x, c.y + (c.modo === 'caido' ? .22 : 0), c.z); J.rotation.set(c.modo === 'caido' ? -1.45 : 0, c.rumo, 0); b.passo += c.v * dt * passada(c.v); poseWalk(b.j, b.passo, c.modo === 'caido' ? 0 : c.v, false); if (c.modo === 'caido') topo = 1.1; }
      const txt = v.nome + (v.faccao < 0 ? '' : '  ' + FACCOES[v.faccao].nome.split(' ').pop()); if (txt !== b.escrito) { b.escrito = txt; pinta(b.placa, v.nome, '#1c1210cc', this.cor(v)); } if (v.fala[1] !== b.fala) { b.fala = v.fala[1]; b.tFala = 4.5; pinta(b.balao, FRASES[v.fala[0]], '#fff4e6', '#2b1712'); }
      const d = Math.hypot(c.x - x, c.z - z), e = Math.max(1, d / 11); b.placa.visible = d < 90 && (J.visible || c.modo === 'carro'); b.placa.scale.set(1.9 * e, .4 * e, 1); b.placa.position.set(c.x, c.y + topo + .2 * e, c.z); b.tFala -= dt; b.balao.visible = b.tFala > 0 && d < 90; b.balao.scale.set(2.3 * e, .48 * e, 1); b.balao.position.set(c.x, c.y + topo + .72 * e, c.z);
    }
  }
}
