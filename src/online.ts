import { FACCOES } from './faccoes';
import { ORDEM } from './config/loja';
import { salaPropria } from './rede';

/**
 * Jogo online. Quem está no mesmo modo entra na mesma sala, e cada aparelho conta pros outros onde está.
 * A sala é do claude.ai (ou do servidor próprio, na versão do site) e não guarda nada: fechou o jogo, sumiu da sala. O que chega dos outros é
 * conferido em `le` antes de usar, porque qualquer pessoa pode mandar qualquer coisa.
 */
export type Modo3 = 'moto' | 'ape' | 'carro' | 'caido';
const MODOS3: Modo3[] = ['moto', 'ape', 'carro', 'caido'];
export const FRASES = ['Salve!', 'Bora dar grau!', 'Cola aqui', 'Olha esse grau', 'Valeu!', 'Corre, patrulha!', 'Partiu favela', 'Mandou bem!'];
export interface Corpo { modo: Modo3; x: number; y: number; z: number; rumo: number; /** grau e inclinação, em radianos */ ang: number; inclina: number; /** altura do corpo da moto */ alto: number; v: number; guidao: number }
export interface Visual3 { /** número da moto, ou do tipo de carro */ tipo: number; cor: number; aro: number; escape: number; retro: number; brilho: number }
export interface Ficha3 { nome: string; faccao: number; /** maior grau, em segundos */ grau: number; /** [qual frase, quantas já mandou] */ fala: [number, number]; vis: Visual3; corpo: Corpo; carro: [number, number] }
export interface Visita extends Ficha3 { id: string }
type Campos = Record<string, unknown>;
interface Peer { peer: string; sameTab: boolean; presence: Readonly<Campos> }
/** o pedaço da sala do claude.ai que o jogo usa */
export interface Sala { presence(p: Campos): Promise<void>; peers(): readonly Peer[]; onPeers(f: () => void, erro?: (e: { code: string }) => void): () => void; onConnection(f: (v: boolean) => void): () => void; leave(): Promise<void> }

const num = (v: unknown, a: number, b: number, p = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : p), int = (v: unknown, a: number, b: number, p = a) => Math.round(num(v, a, b, p)), arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
/** apelido: letras, números e pouca coisa mais, até 12 */
export const limpaNome = (v: unknown) => (typeof v === 'string' ? v.normalize('NFC').replace(/[^\p{L}\p{N} _.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12).trim() : '');
export function escreve(f: Ficha3): Campos { const c = f.corpo, r = (v: number, k = 100) => Math.round(v * k) / k; return { n: f.nome, f: f.faccao, g: r(f.grau, 10), s: f.fala, m: [f.vis.tipo, f.vis.cor, f.vis.aro, f.vis.escape, f.vis.retro, f.vis.brilho], a: f.carro, p: [MODOS3.indexOf(c.modo), r(c.x), r(c.y), r(c.z), r(c.rumo, 1000), r(c.ang, 1000), r(c.inclina, 1000), r(c.alto, 1000), r(c.v, 10), r(c.guidao)] }; }
/** lê o que outro jogador mandou; null se não der pra desenhar */
export function le(id: string, q: Readonly<Campos>): Visita | null {
  const p = arr(q.p), m = arr(q.m), s = arr(q.s), a = arr(q.a); if (p.length < 10 || p.some(v => typeof v !== 'number' || !Number.isFinite(v))) return null; const n = p as number[], cor = (v: unknown) => int(v, 0, 0xffffff, 0);
  return { id, nome: limpaNome(q.n) || 'Visitante', faccao: int(q.f, -1, FACCOES.length - 1, -1), grau: num(q.g, 0, 999), fala: [int(s[0], 0, FRASES.length - 1), int(s[1], 0, 1e6)], vis: { tipo: int(m[0], 0, ORDEM.length - 1), cor: cor(m[1]), aro: cor(m[2]), escape: int(m[3], 0, 2), retro: int(m[4], 0, 2), brilho: int(m[5], -1, 2) }, carro: [int(a[0], 0, 4), int(a[1], 0, 8)], corpo: { modo: MODOS3[int(n[0], 0, 3)], x: num(n[1], -900, 900), y: num(n[2], -60, 160), z: num(n[3], -900, 900), rumo: n[4] % (Math.PI * 2), ang: num(n[5], -1.6, 1.9), inclina: num(n[6], -1.6, 1.6), alto: num(n[7], -1, 3), v: num(n[8], -20, 200), guidao: num(n[9], -1, 1) } };
}

/** só nos testes e no `npm run dev`: abas do mesmo navegador fazem de conta que são celulares diferentes */
function salaDeTeste(nome: string): Sala {
  const id = Math.random().toString(36).slice(2), c = new BroadcastChannel('grau-' + nome), outros = new Map<string, { p: Campos; t: number }>(), ouve = new Set<() => void>(); let eu: Campos = {}, avisa = false; const muda = () => { if (avisa) return; avisa = true; setTimeout(() => { avisa = false; for (const f of ouve) f(); }, 16); }, manda = () => c.postMessage({ id, p: eu });
  c.onmessage = e => { const d = e.data; if (d.oi) manda(); else if (d.sai) outros.delete(d.id); else outros.set(d.id, { p: d.p, t: Date.now() }); muda(); }; c.postMessage({ id, oi: 1 }); const sai = () => c.postMessage({ id, sai: 1 }); addEventListener('pagehide', sai);
  return { async presence(p) { eu = { ...eu, ...p }; manda(); }, peers: () => [{ peer: id, sameTab: true, presence: eu }, ...[...outros].map(([k, v]) => ({ peer: k, sameTab: false, presence: v.p }))], onPeers(f) { ouve.add(f); f(); return () => { ouve.delete(f); }; }, onConnection(f) { f(true); return () => {}; }, async leave() { sai(); c.close(); ouve.clear(); } };
}
const espera = <T>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, nao) => setTimeout(() => nao({ code: 'demorou' }), ms))]);
/** versão do site próprio (`npm run build:site`): qualquer pessoa joga online, sem conta */
export const NO_SITE = import.meta.env.MODE === 'site';
export type Situacao = 'fora' | 'ligando' | 'dentro' | 'semconvite' | 'caiu';
const CHAVE = 'grau-na-quebrada-apelido';

export class Online {
  /** a pessoa pediu pra jogar online */ quer = false; situacao: Situacao = 'fora'; nome = ''; mudou: () => void = () => {}; private sala: Sala | null = null; private vez = 0; private solta: (() => void)[] = []; private relogio = 0; private antes = ''; private coracao = 0; private falas: [number, number] = [0, 0]; private vistos = new Map<string, { q: Readonly<Campos>; h: unknown; t: number }>();
  constructor() { try { this.nome = limpaNome(localStorage.getItem(CHAVE)); } catch { /* sem armazenamento */ } }
  batiza(v: string) { this.nome = limpaNome(v); try { localStorage.setItem(CHAVE, this.nome); } catch { /* sem armazenamento */ } }
  private poe(s: Situacao) { if (s === this.situacao) return; this.situacao = s; this.mudou(); }
  /** entra na sala do modo que está sendo jogado */
  async entra(modo: string) {
    await this.sai(); if (!this.quer) return; const vez = ++this.vez; this.poe('ligando');
    try {
      let s: Sala; if (import.meta.env.DEV || import.meta.env.MODE === 'teste') s = salaDeTeste(modo); else if (NO_SITE) s = await espera(salaPropria(modo), 20000); else { const r = await espera(Promise.resolve((window as any).claude?.use?.('room') ?? null), 20000); if (!r) throw { code: 'not_granted' }; s = await espera((r as { join(n: string): Promise<Sala> }).join(modo), 15000); }
      if (vez !== this.vez) { void s.leave(); return; } this.sala = s; this.antes = ''; const erro = (e: { code: string }) => { if (vez === this.vez) this.falhou(e.code); }; this.solta = [s.onPeers(() => { if (vez === this.vez) this.mudou(); }, erro), s.onConnection(v => { if (vez === this.vez && this.sala) this.poe(v ? 'dentro' : 'caiu'); })]; this.poe('dentro');
    } catch (e) { if (vez === this.vez) this.falhou((e as { code?: string })?.code ?? ''); }
  }
  private falhou(c: string) { this.larga(); this.poe(c === 'not_granted' || c === 'not_permitted' || c === 'revoked' || c.startsWith('capability') ? 'semconvite' : 'caiu'); }
  private larga() { for (const f of this.solta) f(); this.solta = []; const s = this.sala; this.sala = null; this.vistos.clear(); if (s) void s.leave().catch(() => {}); }
  async sai() { this.vez++; this.larga(); this.poe('fora'); }
  fala(k: number) { this.falas = [k, this.falas[1] + 1]; this.relogio = 0; } get minhaFala() { return this.falas; }
  /** manda onde estou: 10 vezes por segundo, e só o que mudou; o coração mostra que não travou */
  quadro(dt: number, f: () => Ficha3) { if (!this.sala || (this.relogio -= dt) > 0) return; this.relogio = 1 / 10; this.coracao += 1 / 10; const d = escreve(f()), h = Math.floor(this.coracao / 4), t = JSON.stringify(d) + h; if (t === this.antes) return; this.antes = t; void this.sala.presence({ ...d, h }).catch(() => {}); }
  /** quem mais está na sala; some quem parou de dar sinal */
  visitas(agora = performance.now()): Visita[] { const l: Visita[] = []; for (const p of this.sala?.peers() ?? []) { if (p.sameTab) continue; const a = this.vistos.get(p.peer), v = a && (a.q === p.presence || a.h === p.presence.h) ? a : { q: p.presence, h: p.presence.h, t: agora }; v.q = p.presence; this.vistos.set(p.peer, v); if (agora - v.t > 14000) continue; const o = le(p.peer, p.presence); if (o) l.push(o); } return l; }
}
/** online todo mundo vê a mesma hora e a mesma chuva: as duas saem do relógio */
export const horaDeTodos = (ms: number) => ((ms / 840000) % 1) * 24;
export const chuvaDeTodos = (ms: number) => { const k = Math.floor(ms / 200000); return ((Math.imul(k, 2654435761) >>> 0) % 100) < 28; };
