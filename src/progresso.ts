import { LESTE } from './mundo/cidade/tracado';
import { MOTOS, type NomeMoto } from './config/fisica';
import { MODELOS, ORDEM, ORIGINAL, PECAS, precoPeca, type Categoria, type Pecas } from './config/loja';
import { FACCOES, TEMPO_LAVA, TROCA, comDesconto, lavado, type IdFaccao } from './faccoes';
import { ALVOS, ARMAS, FERRAMENTAS, IDS, LISTA_A, LISTA_F, documento, mochilaVazia, tipoDe, type Arma, type Ferramenta, type Mochila } from './roubo';

/** Tudo que o jogador conquistou. É salvo sozinho no aparelho. */
export interface MinhaMoto { pecas: Pecas; tem: string[]; tanque: number }
export interface Dados { v: 1; dinheiro: number; pontos: number; trabalhos: number; /** quantas missões da história já fez */ missoes: number; recorde: { grau: number; sequencia: number }; moto: NomeMoto; motos: Partial<Record<NomeMoto, MinhaMoto>>; lugar: { x: number; z: number; rumo: number } | null; hora: number; /** últimos movimentos do banco, o mais novo primeiro */ extrato: Movimento[]; /** ferramentas do Tico */ mochila: Mochila; /** balas de cada arma comprada */ armas: Partial<Record<Arma, number>>; /** arma na mão */ arma: Arma | null; roubadas: number; /** cofres e caixinhas já abertos: até que hora (ms) ficam vazios */ vazios: Record<string, number>; /** dinheiro sujo: só o pessoal das favelas aceita */ sujo: number; /** remessa na lavanderia: quanto sai limpo e quando (ms) */ lavando: { valor: number; pronto: number } | null; faccao: IdFaccao | null }
export interface Movimento { t: string; v: number }
const CHAVE = 'grau-na-quebrada-progresso', ANTIGA = 'grau-na-quebrada-ajustes';
const novaMoto = (): MinhaMoto => ({ pecas: { ...ORIGINAL }, tem: [], tanque: 1 });
export const doZero = (): Dados => ({ v: 1, dinheiro: 0, pontos: 0, trabalhos: 0, missoes: 0, recorde: { grau: 0, sequencia: 0 }, moto: 'sabia', motos: { sabia: novaMoto() }, lugar: null, hora: 16.6, extrato: [], mochila: mochilaVazia(), armas: {}, arma: null, roubadas: 0, vazios: {}, sujo: 0, lavando: null, faccao: null });
const num = (v: unknown, a = 0, b = 1e9, senao = a) => (typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : senao);

/** lê o que estava salvo sem confiar nele: qualquer valor estranho volta ao padrão */
export function le(texto: string | null, antigo: string | null = null): Dados {
  const d = doZero(); let g: any = null; try { g = JSON.parse(texto ?? 'null'); } catch { /* salvo estragado */ }
  if (!g || typeof g !== 'object' || g.v !== 1) { /* quem já jogava antes da garagem fica com as motos que usava */
    try { const a = JSON.parse(antigo ?? 'null'); if (a && typeof a === 'object' && 'moto' in a) { d.motos.carcara = novaMoto(); d.motos.gaviao = novaMoto(); d.moto = a.moto === 'carcara' ? 'carcara' : 'gaviao'; } } catch { /* nada salvo */ } return d;
  }
  d.dinheiro = Math.floor(num(g.dinheiro)); d.pontos = Math.floor(num(g.pontos)); d.trabalhos = Math.floor(num(g.trabalhos)); d.missoes = Math.floor(num(g.missoes, 0, 3)); d.recorde = { grau: num(g.recorde?.grau), sequencia: Math.floor(num(g.recorde?.sequencia)) }; d.hora = num(g.hora, 0, 23.99, 16.6); if (Array.isArray(g.extrato)) d.extrato = g.extrato.filter((m: any) => typeof m?.t === 'string' && Number.isInteger(m.v) && m.v).slice(0, 12).map((m: any) => ({ t: m.t.slice(0, 40), v: m.v }));
  for (const f of LISTA_F) d.mochila[f] = Math.floor(num(g.mochila?.[f], 0, FERRAMENTAS[f].maximo)); for (const a of LISTA_A) if (typeof g.armas?.[a] === 'number') d.armas[a] = Math.floor(num(g.armas[a], 0, 999)); if (LISTA_A.includes(g.arma) && d.armas[g.arma as Arma] !== undefined) d.arma = g.arma; d.roubadas = Math.floor(num(g.roubadas)); d.sujo = Math.floor(num(g.sujo)); if (g.lavando && num(g.lavando.valor) > 0) d.lavando = { valor: Math.floor(num(g.lavando.valor)), pronto: Math.min(num(g.lavando.pronto), Date.now() + TEMPO_LAVA * 1000) }; if (FACCOES.some(f => f.id === g.faccao)) d.faccao = g.faccao; for (const id of IDS) { const v = g.vazios?.[id]; if (typeof v === 'number' && v > Date.now()) d.vazios[id] = Math.min(v, Date.now() + ALVOS[tipoDe(id)].volta * 1000); }
  for (const n of ORDEM) { const m = g.motos?.[n]; if (!m || typeof m !== 'object') continue; const x = novaMoto(); x.tanque = num(m.tanque, 0, 1, 1); if (Array.isArray(m.tem)) x.tem = m.tem.filter((t: unknown) => typeof t === 'string' && PECAS.some(p => p.itens.some((_, i) => i > 0 && t === p.chave + i))); for (const p of PECAS) { const i = m.pecas?.[p.chave]; if (Number.isInteger(i) && p.itens[i] && (i === 0 || x.tem.includes(p.chave + i))) x.pecas[p.chave] = i; } for (const k of ['tinta', 'tintaAro', 'brilho'] as const) { const v = m.pecas?.[k]; if (Number.isInteger(v) && v >= 0 && v <= 0xffffff) x.pecas[k] = v; } d.motos[n] = x; }
  if (d.motos[g.moto as NomeMoto]) d.moto = g.moto; const l = g.lugar; if (l && [l.x, l.z, l.rumo].every((v: unknown) => typeof v === 'number' && isFinite(v)) && l.x > -249 && l.x < LESTE + 9 && Math.abs(l.z) < 249) d.lugar = { x: l.x, z: l.z, rumo: l.rumo }; return d;
}

export class Progresso {
  d: Dados; private sujo = false; private espera = 0; /** false quando o navegador não deixa salvar */ salva = true; /** chamado antes de gravar, pra anotar lugar e hora */ antes: (() => void) | null = null;
  constructor() { let t: string | null = null, a: string | null = null; try { t = localStorage.getItem(CHAVE); a = localStorage.getItem(ANTIGA); } catch { this.salva = false; } this.d = le(t, a); if (!t) this.grava(); }
  get atual() { return this.d.motos[this.d.moto]!; }
  tem(n: NomeMoto) { return !!this.d.motos[n]; }
  mudou() { this.sujo = true; }
  /** escreve no extrato; ganhos seguidos com manobra viram uma linha só */
  anota(t: string, v: number) { v = Math.round(v); if (!v) return; const e = this.d.extrato, u = e[0]; if (u && u.t === t && (t === 'Manobras' || t === 'Painel do dono')) { u.v += v; if (!u.v) e.shift(); } else e.unshift({ t, v }); e.length = Math.min(e.length, 12); }
  ganha(v: number, t: string) { v = Math.max(0, Math.round(v)); this.d.dinheiro += v; this.anota(t, v); this.mudou(); }
  gasta(v: number, t: string) { if (v > this.d.dinheiro) return false; this.d.dinheiro -= v; this.anota(t, -v); this.mudou(); return true; }
  /** dinheiro de roubo e desmanche: não passa pelo banco */
  suja(v: number) { this.d.sujo += Math.max(0, Math.round(v)); this.grava(); }
  /** nas favelas o sujo vale: gasta ele primeiro e completa com o limpo */
  gastaRua(v: number, t: string) { const s = Math.min(this.d.sujo, v); if (v - s > this.d.dinheiro) return false; this.d.sujo -= s; if (v > s) this.gasta(v - s, t); this.mudou(); return true; }
  /** deixa uma remessa com a Dona Clara (uma por vez) */
  lava(v: number) { v = Math.floor(v); if (this.d.lavando || v < 100 || v > this.d.sujo) return false; this.d.sujo -= v; this.d.lavando = { valor: lavado(v, this.d.faccao), pronto: Date.now() + TEMPO_LAVA * 1000 }; this.grava(); return true; }
  /** remessa pronta cai na conta; devolve quanto entrou */
  recolhe() { const l = this.d.lavando; if (!l || Date.now() < l.pronto) return 0; this.d.lavando = null; this.ganha(l.valor, 'Lavanderia Espuma'); this.grava(); return l.valor; }
  entraNaFaccao(id: IdFaccao) { if (this.d.faccao === id || this.d.faccao && !this.gastaRua(TROCA, 'Troca de facção')) return false; this.d.faccao = id; this.grava(); return true; }
  compraMoto(n: NomeMoto) { if (this.tem(n) || !this.gasta(MODELOS[n].preco, MOTOS[n].nome)) return false; this.d.motos[n] = novaMoto(); this.d.moto = n; this.grava(); return true; }
  /** presente do painel do dono */
  da(n: NomeMoto) { this.d.motos[n] ??= novaMoto(); this.mudou(); }
  compraFerramenta(f: Ferramenta) { const i = FERRAMENTAS[f]; if (this.d.mochila[f] >= i.maximo || !this.gastaRua(comDesconto(i.preco, 'tico', this.d.faccao), i.nome)) return false; this.d.mochila[f]++; this.grava(); return true; }
  /** gasta uma unidade das ferramentas que acabam */
  usaFerramenta(f: Ferramenta) { if (!this.d.mochila[f]) return false; if (FERRAMENTAS[f].maximo > 1) this.d.mochila[f]--; this.mudou(); return true; }
  compraArma(a: Arma) { const i = ARMAS[a]; if (this.d.armas[a] !== undefined || !this.gastaRua(comDesconto(i.preco, 'coruja', this.d.faccao), i.nome)) return false; this.d.armas[a] = i.balas; this.d.arma = a; this.grava(); return true; }
  compraBalas(a: Arma) { const i = ARMAS[a], b = this.d.armas[a]; if (b === undefined || b + i.balas > 999 || !this.gastaRua(comDesconto(i.pacote, 'coruja', this.d.faccao), 'Munição')) return false; this.d.armas[a] = b + i.balas; this.grava(); return true; }
  /** moto roubada ganha documento e vai pra garagem */
  esquenta(n: NomeMoto, pecas: Pecas) { if (this.tem(n) || !this.gastaRua(documento(n), 'Documento: ' + MOTOS[n].nome)) return false; this.d.motos[n] = { ...novaMoto(), pecas: { ...pecas } }; this.d.moto = n; this.grava(); return true; }
  usa(n: NomeMoto) { if (!this.tem(n)) return false; this.d.moto = n; this.grava(); return true; }
  temPeca(n: NomeMoto, c: Categoria, i: number) { return i === 0 || !!this.d.motos[n]?.tem.includes(c + i); }
  /** quanto falta pagar para ficar com essas peças */
  conta(n: NomeMoto, p: Pecas) { return PECAS.reduce((s, x) => s + (this.temPeca(n, x.chave, p[x.chave]) ? 0 : precoPeca(n, x.chave, p[x.chave])), 0); }
  poePecas(n: NomeMoto, p: Pecas) { const m = this.d.motos[n]; if (!m || !this.gasta(this.conta(n, p), 'Oficina do Gil')) return false; for (const x of PECAS) if (!this.temPeca(n, x.chave, p[x.chave])) m.tem.push(x.chave + p[x.chave]); m.pecas = { ...p }; this.grava(); return true; }
  /** enche o que o dinheiro der; devolve quanto pagou */
  abastece() { const m = this.atual, cheio = MODELOS[this.d.moto].tanque, falta = Math.ceil((1 - m.tanque) * cheio), paga = Math.min(falta, this.d.dinheiro); if (paga <= 0) return 0; this.gasta(paga, 'Gasolina'); m.tanque = paga >= falta ? 1 : Math.min(1, m.tanque + paga / cheio); this.grava(); return paga; }
  zera() { this.d = doZero(); this.grava(); }
  /** salva no máximo a cada 4 segundos, e só quando algo mudou */
  quadro(dt: number) { if ((this.espera -= dt) > 0 || !this.sujo) return; this.grava(); }
  grava() { this.antes?.(); this.espera = 4; this.sujo = false; try { localStorage.setItem(CHAVE, JSON.stringify(this.d)); this.salva = true; } catch { this.salva = false; } }
}
