import * as THREE from 'three';
import { MOTOS, type NomeMoto } from './config/fisica';
import { ORIGINAL, PECAS, type Pecas } from './config/loja';
import { Batch, V, limita, mtx, pintura } from './modelos/geometria';
import { descarta, fazMoto } from './modelos/garagem3d';
import type { Moto3D } from './modelos/moto3d';
import { TORCIDA, makePerson, passada, pose, poseRide, poseWalk, type Pessoa } from './modelos/pessoa';
import type { Modo } from './mundo/mundo';
import { LESTE, altura } from './mundo/cidade/tracado';
import type { Progresso } from './progresso';
import type { Alvo } from './mundo/cidade/cidade';
import type { Longe } from './mundo/longe';
import { MOTO, bateNoCarro, type Carro } from './mundo/cidade/transito';
import type { Piloto } from './mundo/cidade/motoqueiros';
import { carregaMoto, temMoto } from './modelos/arquivos';
import { ALVOS, CARROS, DE_LUXO, FERRAMENTAS, SEM_ARMA, demora, falta, sorteiaPremio, sorteiaVaga, tranca, type Vaga } from './roubo';

/** moto parada no mundo: do painel do dono, a sua (quando você está em outra) ou uma da rua, presa a uma vaga */
export interface Solta { m: Moto3D; nome: NomeMoto; pecas: Pecas; minha: boolean; roubada?: boolean; vaga?: DaRua; x: number; z: number; rumo: number; mundo: Modo }
type Estado = 'quieta' | 'rende' | 'corre' | 'foge';
export interface DaRua extends Vaga { /** é a encomenda do Davi: não some do mapa */ reservada?: boolean; /** foi tirado do trânsito: está de capacete */ capacete?: boolean; pecas: Pecas; s: Solta | null; p: Pessoa | null; estado: Estado; t: number; roupa: number; px: number; pz: number; pr: number; v: number }
export interface Acao { txt: string; /** distância até a moto (0 = portão) */ d: number; faz(): void }
interface Cb {
  aviso(a: string, b: string, dura?: number): void; poe(s: Solta): void; tira(s: Solta): void; arruma(): void; livre(x: number, z: number): boolean; policia(nivel: number): void; /** alguma viatura está vendo agora */ vista(): boolean; procurado(): boolean;
  /** quebra viaturas perto; devolve quantas */ quebra(x: number, z: number, r: number): number; explode(x: number, y: number, z: number, forte: boolean): void; /** pegou um malote */ pegou(v: number): void; alarme(q: { x: number; z: number }): void; alvos: Alvo[]; bipe(q: { x: number; z: number }): void; barulho(): void; assusta(x: number, z: number, r: number): void; /** carros do trânsito */ carros(): Carro[]; /** o carro agora é de quem joga */ levou(c: Carro): void; /** que moto e roupa esse motoqueiro usa */ piloto(c: Carro): Piloto; /** o motoqueiro saiu do trânsito */ parou(c: Carro): void; longe: Longe; galpao: { x: number; z: number; aberto: boolean; abre(v: boolean): void };
}
export interface Eu { x: number; z: number; rumo: number; ape: boolean }
const PERTO = 72, LONGE = 92, PARADAS = 10, COM_DONO = 5, dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;

/** Motos da rua, roubo, assalto, denúncia, C4 e galpão. */
export class Crime {
  vagas: DaRua[] = []; /** roubo ou assalto em andamento */ faz: { v: { x: number; z: number }; moto?: DaRua; carro?: Carro; /** motoqueiro do trânsito */ piloto?: Carro; t: number; total: number; assalto: boolean } | null = null; bomba: { x: number; z: number; t: number; forte: boolean; m: THREE.Group; bip: number } | null = null; malotes: { x: number; z: number; valor: number; nome: string; t: number; m: THREE.Mesh }[] = []; private alarme: { x: number; z: number; t: number; k: number } | null = null; private olha = 0; private denuncia: { t: number; nivel: number; txt: string } | null = null; private respira = 0; private fechado = 0; private faixa = $('#roubando'); private antes = '';
  constructor(private raiz: THREE.Object3D, private p: Progresso, private cb: Cb, private rnd: () => number = Math.random) { this.repoe(null); this.guarda(); this.cofres(null); }
  /** cofres e caixinhas: os vazios ficam abertos até encher de novo, longe da sua vista */
  private cofres(eu: Eu | null) { const v = this.p.d.vazios, agora = Date.now(); for (const a of this.cb.alvos) { const vazio = (v[a.id] ?? 0) > agora; if (vazio !== a.aberto && (vazio || !eu || dist(a, eu) > 60)) { a.abre(vazio); a.aberto = vazio; } if (!vazio && !a.aberto) delete v[a.id]; } }
  /** completa as vagas da rua, longe de quem joga */
  private repoe(eu: Eu | null) { /* o mapa é grande: as motos que ficaram pra trás dão lugar a outras por perto */ if (eu) this.vagas = this.vagas.filter(v => v.galpao || v.s || v.estado !== 'quieta' || v.reservada || dist(v, eu) < 340); for (const [gente, n] of [[false, PARADAS], [true, COM_DONO]] as const) for (let k = this.vagas.filter(v => v.gente === gente && !v.galpao).length; k < n; k++) { const v = sorteiaVaga(this.rnd, gente, this.cb.livre, this.vagas, eu && { x: eu.x, z: eu.z, d: 110 }); if (v) this.vagas.push(this.nova(v)); } }
  private nova(v: Vaga): DaRua { const cor = this.rnd() < .5 ? Math.floor(this.rnd() * PECAS[0].itens.length) : 0; return { ...v, pecas: { ...ORIGINAL, cor }, s: null, p: null, estado: 'quieta', t: 0, roupa: Math.floor(this.rnd() * TORCIDA.length), px: v.x, pz: v.z, pr: v.rumo, v: 0 }; }
  /** põe uma moto de luxo no galpão e fecha o portão */
  private guarda() { const g = this.cb.galpao; g.abre(false); this.vagas = this.vagas.filter(v => { if (v.galpao) this.some(v); return !v.galpao; }); this.vagas.push(this.nova({ nome: DE_LUXO[Math.floor(this.rnd() * DE_LUXO.length)], x: g.x, z: g.z - 6, rumo: 0, gente: false, galpao: true })); this.fechado = 0; }
  private aparece(v: DaRua) {
    if (!temMoto(v.nome)) { /* ainda baixando */ carregaMoto(v.nome).catch(() => { /* tenta de novo depois */ }); return; }
    const s: Solta = (v.s = { m: fazMoto(v.nome, v.pecas), nome: v.nome, pecas: v.pecas, minha: false, vaga: v, x: v.x, z: v.z, rumo: v.rumo, mundo: 'cidade' }); this.cb.poe(s); const dono = v; 
    if (v.gente) { v.p = makePerson(v.capacete ? { ...TORCIDA[v.roupa], bone: undefined, capacete: true } : TORCIDA[v.roupa], 10); s.m.root.rotation.z = 0; s.m.dobra(1); s.m.body.add(v.p.root); poseRide(v.p, s.m, { ang: 0, corpo: 0, guidao: .25, pe: 1, ladoPe: 1, treme: 0, curva: 0, vento: 0, ar: 0 }); }
    s.m.root.traverse(o => { if (o instanceof THREE.Mesh) this.cb.longe.poe(o, [[.035, 13], [.09, 38]], dono); });
  }
  private some(v: DaRua) { if (v.s) { this.cb.longe.tira(v.s.m.root); this.cb.tira(v.s); descarta(v.s.m); v.s = null; } this.tiraGente(v); }
  private tiraGente(v: DaRua) { if (!v.p) return; this.cb.longe.tira(v.p.root); v.p.root.removeFromParent(); v.p.root.traverse((o: any) => o.geometry?.dispose()); v.p = null; }
  /** some com tudo e recomeça (zerar o jogo) */
  limpa() { for (const v of this.vagas) this.some(v); this.vagas = []; this.para(); this.denuncia = null; this.tiraBomba(); for (const m of this.malotes) this.tiraMalote(m); this.malotes = []; this.alarme = null; this.repoe(null); this.guarda(); this.cofres(null); this.cb.arruma(); }
  para() { this.faz = null; this.hud(); }
  /** as que ainda têm dono ou trava */
  get marcas() { return this.vagas.filter(v => v.estado === 'quieta' && !v.galpao); }

  /** o que dá pra fazer aqui, a pé: roubar, assaltar ou armar a C4 no portão */
  acao(eu: Eu): Acao | null {
    if (this.faz) return null; const m = this.motoqueiro(eu); if (!eu.ape) return m && { d: dist(m, eu), txt: 'ASSALTAR', faz: () => this.aborda(m) }; const g = this.cb.galpao;
    if (!g.aberto && !this.bomba && Math.abs(eu.x - g.x) < 4 && eu.z > g.z && eu.z - g.z < 3.2) return { d: 0, txt: this.p.d.mochila.c4 ? 'ARMAR C4 NO PORTÃO' : 'PORTÃO TRANCADO', faz: () => { if (this.p.d.mochila.c4) this.arma(eu.x, g.z + .22, 1.1); else this.cb.aviso('Só com C4', 'O Tico vende na Favela da Pipa', 3); } };
    let v: DaRua | null = null, d = 2.6; for (const o of this.vagas) if (o.s && o.estado === 'quieta' && dist(o, eu) < d) { d = dist(o, eu); v = o; } const alvo = this.bomba ? null : this.alvoPerto(eu); if (alvo && dist(alvo, eu) < d) { const i = ALVOS[alvo.tipo], tem = this.p.d.mochila[i.bomba]; return { d: dist(alvo, eu), txt: i.txt, faz: () => { if (tem) this.arma(alvo.x, alvo.z, alvo.tipo === 'caixa' ? 1 : .5, i.bomba === 'super'); else this.cb.aviso('Falta ' + FERRAMENTAS[i.bomba].nome, 'O Tico vende na Favela da Pipa', 3); } }; }
    let c: Carro | null = null, dc = 9; for (const o of this.cb.carros()) if (!o.viatura && o.tipo !== MOTO && o.v < 4 && bateNoCarro(o, eu.x, eu.z, 1.5)) { const e = dist(o, eu); if (e < dc) { dc = e; c = o; } } if (c && (!v || dc - 1.2 < d) && (!m || dc - 1.2 < dist(m, eu))) { const q = c; return { d: dc, txt: 'ROUBAR CARRO', faz: () => { q.susto = 1; this.faz = { v: q, carro: q, t: 0, total: this.p.d.arma ? 1 : 1.8, assalto: true }; } }; }
    if (m && (!v || dist(m, eu) < d)) return { d: dist(m, eu), txt: 'ASSALTAR', faz: () => this.aborda(m) }; if (!v) return null; const q = v; return { d, txt: q.gente ? 'ASSALTAR' : 'ROUBAR MOTO', faz: () => (q.gente ? this.assalta(q) : this.rouba(q)) };
  }
  /** motoqueiro do trânsito que dá pra abordar: a pé, parado ou devagar; de moto ou de carro, andando do lado dele */
  private motoqueiro(eu: Eu) { let m: Carro | null = null, d = eu.ape ? 3.2 : 6; for (const c of this.cb.carros()) if (c.tipo === MOTO && !c.fuga && (!eu.ape || c.v < 5)) { const e = dist(c, eu); if (e < d) { d = e; m = c; } } return m; }
  private aborda(c: Carro) { c.susto = 1; this.faz = { v: c, piloto: c, t: 0, total: this.p.d.arma ? 1 : 1.8, assalto: true }; }
  /** o motoqueiro parou: entrega a moto, ou acelera e foge se você estiver sem arma */
  private leva(c: Carro, eu: Eu) {
    if (!this.p.d.arma && this.rnd() >= SEM_ARMA) { c.susto = 0; c.v = 5; c.fuga = 8; this.cb.aviso('Acelerou!', 'Sem arma, nem todo motoqueiro entrega', 2.6); this.chama(3, 1, 'O motoqueiro ligou pra patrulha'); return; }
    const q = this.cb.piloto(c), v = this.nova({ nome: q.nome, x: c.x, z: c.z, rumo: c.rumo, gente: true, galpao: false }); v.pecas = q.pecas; v.roupa = q.roupa; v.capacete = true; this.aparece(v); if (!v.s) return; this.vagas.push(v); this.cb.parou(c); this.rende(v, eu);
  }
  private rende(v: DaRua, eu: Eu) { v.estado = 'rende'; v.t = 0; const l = Math.cos(v.rumo) * (eu.x - v.x) - Math.sin(v.rumo) * (eu.z - v.z) > 0 ? -1 : 1; v.px = v.x + Math.cos(v.rumo) * .85 * l; v.pz = v.z - Math.sin(v.rumo) * .85 * l; v.pr = Math.atan2(eu.x - v.px, eu.z - v.pz); v.p!.root.removeFromParent(); this.raiz.add(v.p!.root); this.solta(v); this.cb.aviso('Leva, leva!', `${MOTOS[v.nome].nome} é sua. ${eu.ape ? 'Sobe' : 'Desce e sobe nela'} logo!`, 2.6); this.chama(6, this.p.d.arma ? 2 : 1, 'A vítima ligou pra patrulha'); }
  /** tem moto pra roubar bem do lado (pra avisar quem está montado) */
  perto(eu: { x: number; z: number }) { return this.vagas.some(v => v.s && v.estado === 'quieta' && dist(v, eu) < 4); }
  private alvoPerto(eu: { x: number; z: number }) { let m: Alvo | null = null, d = 9; for (const a of this.cb.alvos) { const e = dist(a, eu); if (!a.aberto && e < ALVOS[a.tipo].alcance && e < d) { d = e; m = a; } } return m; }
  private rouba(v: DaRua) { const f = falta(v.nome, this.p.d.mochila); if (f) { this.cb.aviso('Falta ' + FERRAMENTAS[f].nome.toLowerCase(), 'O Tico vende na Favela da Pipa', 3); return; } this.faz = { v, moto: v, t: 0, total: demora(v.nome), assalto: false }; }
  private assalta(v: DaRua) { this.faz = { v, moto: v, t: 0, total: this.p.d.arma ? 1 : 1.8, assalto: true }; }
  private solta(v: DaRua) { this.cb.longe.tira(v.s!.m.root); v.s!.vaga = undefined; v.s!.roubada = true; v.s = null; if (!v.p) this.vagas = this.vagas.filter(o => o !== v); this.p.d.roubadas++; this.p.mudou(); }
  private chama(t: number, nivel: number, txt: string) { if (!this.denuncia || nivel > this.denuncia.nivel) this.denuncia = { t, nivel, txt }; }
  /** o motorista sai com as mãos pra cima e corre; o carro fica */
  private levaCarro(c: Carro, eu: Eu) {
    const n = CARROS[c.tipo].nome; if (!this.p.d.arma && this.rnd() >= SEM_ARMA) { c.susto = 0; c.v = 5; this.cb.aviso('Arrancou!', 'Sem arma, nem todo motorista entrega', 2.6); this.chama(3, 1, 'O motorista ligou pra patrulha'); return; }
    const l = Math.cos(c.rumo) * (eu.x - c.x) - Math.sin(c.rumo) * (eu.z - c.z) > 0 ? 1 : -1, g = this.nova({ nome: 'pardal', x: c.x, z: c.z, rumo: c.rumo, gente: true, galpao: false }); g.estado = 'rende'; for (const f of [.9, -1.6, 2.4]) { g.px = c.x + Math.cos(c.rumo) * 1.45 * l + Math.sin(c.rumo) * f; g.pz = c.z - Math.sin(c.rumo) * 1.45 * l + Math.cos(c.rumo) * f; if (dist({ x: g.px, z: g.pz }, eu) > .8 && this.cb.livre(g.px, g.pz)) break; } g.pr = Math.atan2(eu.x - g.px, eu.z - g.pz); g.p = makePerson(TORCIDA[g.roupa], 10); this.raiz.add(g.p.root); this.vagas.push(g);
    this.cb.levou(c); this.p.d.roubadas++; this.p.mudou(); this.cb.aviso('Leva, leva!', `${n}: entra logo!`, 2.6); this.chama(6, this.p.d.arma ? 2 : 1, 'O motorista ligou pra patrulha');
  }
  private termina(eu: Eu) {
    const f = this.faz!; if (f.piloto) { this.faz = null; this.leva(f.piloto, eu); return; } if (f.carro) { this.faz = null; this.levaCarro(f.carro, eu); return; } const v = f.moto!, assalto = f.assalto; this.faz = null; const n = v.nome;
    if (assalto) {
      if (this.p.d.arma || this.rnd() < SEM_ARMA) this.rende(v, eu);
      else { v.estado = 'foge'; v.t = 0; this.cb.aviso('Sai fora!', 'Sem arma, nem todo mundo entrega. Fugiu!', 2.6); this.chama(3, 1, 'A vítima ligou pra patrulha'); } return;
    }
    this.p.usaFerramenta('micha'); this.solta(v); this.cb.barulho(); if (tranca(n) === 3) { if (this.p.d.mochila.bloqueador) this.cb.aviso(MOTOS[n].nome, 'Destravada. O bloqueador calou o rastreador', 3); else { this.cb.aviso(MOTOS[n].nome, 'Destravada, mas ela tem rastreador!', 3); this.chama(4, 3, 'O rastreador entregou você'); } } else { this.cb.aviso(MOTOS[n].nome, 'Destravada. Sobe nela!', 2.6); if (this.rnd() < .35) this.chama(5, 1, 'Um vizinho viu e ligou pra patrulha'); }
  }
  /** arma a bomba no chão ou, com alto > 0, colada em alguma coisa */
  arma(x: number, z: number, alto = 0, forte = false) {
    if (this.bomba || !this.p.usaFerramenta(forte ? 'super' : 'c4')) return false; const m = new THREE.Group(), c = (w: number, h: number, d: number, cor: number, px: number, py: number, pz: number) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: cor, roughness: .7 })); q.position.set(px, py, pz); m.add(q); return q; };
    for (const l of forte ? [0, 1] : [0]) for (const k of forte ? [-1.5, -.5, .5, 1.5] : [-1, 0, 1]) c(.13, .3, .09, forte ? 0xd8703a : 0xc9b98a, k * .14, .15 + l * .32, 0); for (const l of forte ? [.1, .42] : [.1]) c(forte ? .58 : .44, .05, .1, 0x33373e, 0, l, .004); if (forte) for (const v of [-1, 1]) c(.03, .6, .1, 0xf2c230, v * .21, .31, .006); c(.16, .12, .04, 0x17181b, 0, forte ? .31 : .2, .06); c(.05, .05, .02, 0xff2a1a, 0, forte ? .32 : .21, .085).name = 'luz'; m.position.set(x, altura(x, z) + alto, z); this.raiz.add(m); const t = forte ? 8 : 5; this.bomba = { x, z, t, forte, m, bip: 0 }; this.p.grava(); this.cb.aviso('Corre!', `Explode em ${t} segundos`, 2.4); return true;
  }
  private tiraBomba() { const b = this.bomba; if (!b) return; b.m.removeFromParent(); b.m.traverse((o: any) => { o.geometry?.dispose(); o.material?.dispose(); }); this.bomba = null; }
  private explode() {
    const b = this.bomba!, F = b.forte; this.tiraBomba(); this.cb.explode(b.x, altura(b.x, b.z), b.z, F); this.cb.assusta(b.x, b.z, F ? 110 : 60); const q = this.cb.quebra(b.x, b.z, F ? 18 : 9), g = this.cb.galpao, abertos = this.cb.alvos.filter(a => !a.aberto && dist(a, b) < (F ? 6 : 3) && (F || ALVOS[a.tipo].bomba === 'c4'));
    for (const a of abertos) { const i = ALVOS[a.tipo], premio = sorteiaPremio(a.tipo, this.rnd); a.abre(true); a.aberto = true; this.p.d.vazios[a.id] = Date.now() + i.volta * 1000; premio.forEach((valor, k) => { const l = (k - (premio.length - 1) / 2) * 1.1, f = a.tipo === 'banco' ? 2.1 + (k % 2) * .7 : a.tipo === 'cofre' ? 1.5 : 1.1; this.larga(a.x + a.sx * f + a.sz * l, a.z + a.sz * f + a.sx * l, valor, a.nome); }); this.alarme = { x: a.x, z: a.z, t: a.tipo === 'banco' ? 40 : a.tipo === 'cofre' ? 14 : 5, k: 0 }; this.chama(a.tipo === 'banco' ? 2.5 : 5, i.nivel, a.tipo === 'caixa' ? 'O barulho chamou a patrulha' : 'O alarme chamou a patrulha'); }
    if (abertos.length) { this.p.grava(); this.cb.aviso(abertos.some(a => a.tipo === 'banco') ? 'O cofre abriu!' : 'Abriu!', 'Passe por cima dos malotes pra pegar', 3); return; }
    if (!g.aberto && Math.abs(b.x - g.x) < 5 && Math.abs(b.z - g.z) < 5) { g.abre(true); this.fechado = 0; this.cb.aviso('Portão aberto!', 'A moto está lá no fundo', 3); this.chama(9, 2, 'O barulho chamou a patrulha'); return; }
    if (!F && this.cb.alvos.some(a => a.tipo === 'banco' && !a.aberto && dist(a, b) < 4)) this.cb.aviso('Nem arranhou', 'O cofre do banco só abre com a Super C4', 3.4); else if (q) this.cb.aviso('Bum!', q > 1 ? `${q} viaturas quebradas` : 'Uma viatura quebrada', 2.6); this.chama(4, 2, 'O barulho chamou a patrulha');
  }
  private larga(x: number, z: number, valor: number, nome: string) { const b = new Batch(); b.add(new THREE.SphereGeometry(.3, 12, 9), 0x8a6a3c, new THREE.Matrix4().makeScale(1, .85, .9).setPosition(0, .24, 0)); b.add(new THREE.CylinderGeometry(.08, .13, .14, 10), 0x8a6a3c, mtx(0, .53, 0)); b.add(new THREE.TorusGeometry(.1, .025, 6, 12), 0xf2c230, mtx(0, .49, 0, Math.PI / 2)); b.add(new THREE.BoxGeometry(.26, .22, .02), 0x9df0c0, mtx(0, .27, .27)); for (let k = 0; k < 7; k++) { const a = k * 2.4, r = .42 + (k % 3) * .16; b.add(new THREE.BoxGeometry(.17, .012, .09), k % 2 ? 0x5fae6e : 0x8ccf97, mtx(Math.cos(a) * r, .012 + k * .002, Math.sin(a) * r, 0, a * 1.7)); } const m = b.build(pintura); m.castShadow = true; m.position.set(x, altura(x, z), z); this.raiz.add(m); this.malotes.push({ x, z, valor, nome, t: 0, m }); }
  private tiraMalote(o: { m: THREE.Mesh }) { o.m.removeFromParent(); o.m.geometry.dispose(); }
  /** a patrulha pegou você: leva os malotes do chão e o dinheiro sujo (metade no nível 1, tudo daí pra cima) */
  confisca(nivel: number) { for (const o of this.malotes) this.tiraMalote(o); this.malotes = []; const v = nivel > 1 ? this.p.d.sujo : Math.ceil(this.p.d.sujo / 2); this.p.d.sujo -= v; return v; }
  /** quem estava em cima da moto perto do tiro larga tudo e corre */
  assusta(x: number, z: number, r: number) { for (const v of this.vagas) if (v.gente && v.s && v.estado === 'quieta' && this.faz?.moto !== v && Math.hypot(v.x - x, v.z - z) < r) { v.estado = 'foge'; v.t = 0; } for (const c of this.cb.carros()) if (c.tipo === MOTO && c !== this.faz?.piloto && Math.hypot(c.x - x, c.z - z) < r) c.fuga = 7; }

  passo(dt: number, eu: Eu) {
    this.respira -= dt; for (const v of [...this.vagas]) {
      const d = dist(v, eu); if (v.estado === 'quieta') { if (!v.s && d < PERTO && this.respira <= 0) { this.aparece(v); this.respira = .35; } else if (v.s && d > LONGE) this.some(v); if (v.p && v.s) { const a = Math.atan2(eu.x - v.x, eu.z - v.z) - v.rumo; v.p.head.rotation.y = d < 7 ? limita(Math.atan2(Math.sin(a), Math.cos(a)), -1.1, 1.1) : -.3; } }
      else { v.t += dt;
        if (v.estado === 'foge') { v.v = Math.min(17, v.v + 7 * dt); v.x += Math.sin(v.rumo) * v.v * dt; v.z += Math.cos(v.rumo) * v.v * dt; const s = v.s; if (s) { s.x = v.x; s.z = v.z; s.m.root.position.set(v.x, altura(v.x, v.z), v.z); s.m.rw.rotation.x += v.v / .34 * dt; s.m.fw.rotation.x += v.v / .34 * dt; } if (v.t > 1 && v.t < 1 + dt * 1.5 && v.p && s) poseRide(v.p, s.m, { ang: 0, corpo: 0, guidao: 0, pe: 0, ladoPe: 1, treme: 0, curva: 0, vento: .4, ar: 0 }); if (v.t > 7 || v.x < -246 || v.x > LESTE + 6 || Math.abs(v.z) > 246 || v.t > .8 && !this.cb.livre(v.x + Math.sin(v.rumo) * 1.4, v.z + Math.cos(v.rumo) * 1.4)) this.fora(v); }
        else if (v.p) { if (v.estado === 'rende') { v.p.root.rotation.set(0, v.pr, 0); v.p.root.position.set(v.px, altura(v.px, v.pz), v.pz); const j = Math.sin(v.t * 26) * .012; pose(v.p, { hip: V(j, .9, 0), lean: -.04, hL: V(.34, 1.86, .1), hR: V(-.34, 1.86, .1), fL: V(.13, 0, 0), fR: V(-.13, 0, 0), elbow: { x: 1, y: .1, z: 0 } }); if (v.t > 1.7) { v.estado = 'corre'; v.t = 0; v.pr = Math.abs(Math.sin(v.rumo)) > .5 ? (Math.sin(v.rumo) * (v.px - eu.x) > 0 ? v.rumo : v.rumo + Math.PI) : (Math.cos(v.rumo) * (v.pz - eu.z) > 0 ? v.rumo : v.rumo + Math.PI); } }
          else { const x = v.px + Math.sin(v.pr) * 4.8 * dt, z = v.pz + Math.cos(v.pr) * 4.8 * dt; if (this.cb.livre(x, z)) { v.px = x; v.pz = z; } else v.pr += 1.57; v.p.root.position.set(v.px, altura(v.px, v.pz), v.pz); v.p.root.rotation.y = v.pr; poseWalk(v.p, v.t * 4.8 * passada(4.8), 4.8, false); if (v.t > 9) this.fora(v); } } }
    }
    const f = this.faz; if (f) { if (!eu.ape && !f.piloto || dist(f.v, eu) > (f.piloto ? (eu.ape ? 5 : 15) : f.carro ? 4.6 : 3.2) || f.moto && f.moto.estado !== 'quieta') { this.para(); this.cb.aviso('', 'Você se afastou', 1.4); } else { f.t += dt; const c = f.piloto ?? f.carro; if (c) c.susto = 1; if (this.cb.vista() && !f.assalto && f.t > .4) this.chama(0, 1, 'A patrulha viu tudo'); if (f.t >= f.total && !(f.piloto && f.piloto.v > .5)) this.termina(eu); } }
    const b = this.bomba; if (b) { b.t -= dt; if ((b.bip -= dt) <= 0) { b.bip = b.t > 2 ? .6 : b.forte ? .13 : .22; this.cb.bipe(b); } b.m.getObjectByName('luz')!.visible = b.bip > .1; if (b.t <= 0) this.explode(); }
    if (this.malotes.length) this.malotes = this.malotes.filter(o => { o.t += dt; o.m.rotation.y += dt * .9; if (dist(o, eu) < (eu.ape ? 1.1 : 1.6)) { this.p.suja(o.valor); this.cb.pegou(o.valor); this.p.grava(); this.tiraMalote(o); return false; } if (o.t > 150) { this.tiraMalote(o); return false; } return true; });
    const al = this.alarme; if (al) { al.t -= dt; if ((al.k -= dt) <= 0) { al.k = .42; this.cb.alarme(al); } if (al.t <= 0) this.alarme = null; } if ((this.olha -= dt) <= 0) { this.olha = 2; this.cofres(eu); }
    const q = this.denuncia; if (q && (q.t -= dt) <= 0) { this.denuncia = null; this.cb.policia(q.nivel); this.cb.aviso('Patrulha!', q.txt, 3); }
    /* galpão roubado: quando você vai embora, chega outra moto e o portão fecha */ if (this.cb.galpao.aberto && (this.fechado += dt) > 150 && dist(this.cb.galpao, eu) > 120) this.guarda();
    if (this.respira < -4) { this.respira = 0; this.repoe(eu); } this.hud();
  }
  private fora(v: DaRua) { this.some(v); this.vagas = this.vagas.filter(o => o !== v); }
  private hud() { const f = this.faz, b = this.bomba, h = f ? `<b>${f.carro ? 'Desce do carro!' : f.assalto ? 'Passa a moto!' : 'Abrindo ' + MOTOS[f.moto!.nome].nome}</b><i style="--k:${Math.min(1, f.t / f.total).toFixed(2)}"></i>` : b ? `<b>${b.forte ? 'Super C4' : 'C4'}</b><em>${Math.ceil(Math.max(0, b.t))}</em>` : ''; if (h !== this.antes) { this.faixa.innerHTML = this.antes = h; this.faixa.classList.toggle('some', !h); } }
}
