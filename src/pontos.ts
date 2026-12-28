import { PONTOS_POR_REAL } from './config/loja';

/** O que a moto está fazendo agora, visto pela contagem de pontos. */
export interface Lance { nome: string; v: number; guina: number; pe: boolean }
export interface Manobra { nome: string; t: number; d: number; r: number; fora: number; pontos: number; valeu: boolean; pe: boolean }
const JANELA = 3, MINIMO = 0.7, MAX = 5, LIMITE_PARADO = 8;
const queima = (s: string) => s === 'Zerinho' || s === 'Borrachão';

/** Pontos por tempo e distância. Emendar manobras em até 3 segundos aumenta o combo. */
export class Pontos {
  man: Manobra | null = null; combo = 0; pendente = 0; janela = 0;
  /** pontos da sequência com o combo de agora */
  get total() { return Math.round((this.pendente + (this.man?.pontos ?? 0)) * Math.max(1, Math.min(MAX, this.combo))); }
  get ativo() { return !!this.man || this.combo > 0; }
  /** devolve a sequência fechada quando ela termina bem */
  passo(dt: number, l: Lance): { pontos: number; combo: number; dinheiro: number } | null {
    const n = l.nome, m = this.man;
    if (n && m && m.nome !== n && queima(n) && queima(m.nome)) { if (n === 'Zerinho') m.nome = n; m.fora = 0; }
    else if (n && m?.nome !== n) { this.guarda(); this.man = { nome: n, t: 0, d: 0, r: 0, fora: 0, pontos: 0, valeu: false, pe: false }; }
    else if (!n && m) { m.fora += dt; if (m.fora > 0.3) this.guarda(); }
    const a = this.man;
    if (a && n) {
      a.fora = 0; a.t += dt; a.d += Math.abs(l.v) * dt; a.r += Math.abs(l.guina) * dt; a.pe ||= l.pe; const v = Math.abs(l.v);
      a.pontos += dt * (n === 'Grau' ? (10 + v) * (l.pe ? 1.5 : 1) : n === 'RL' ? 25 + v * 2 : n === 'Salto' ? 45 : n === 'Derrapada' ? 9 + v : a.t > LIMITE_PARADO ? 0 : n === 'Zerinho' ? 8 + Math.abs(l.guina) * 5 : 5);
      if (!a.valeu && a.t > MINIMO * (n === 'Salto' ? 0.6 : 1)) { a.valeu = true; this.combo++; } this.janela = JANELA; return null;
    }
    if (a || !this.combo) return null; this.janela -= dt; return this.janela <= 0 ? this.fecha() : null;
  }
  private guarda() { const m = this.man; if (m?.valeu) { this.pendente += m.pontos; } this.man = null; }
  /** termina a sequência e entrega os pontos */
  fecha() { this.guarda(); const pontos = this.combo ? this.total : 0, combo = Math.min(MAX, this.combo); this.limpa(); return pontos ? { pontos, combo, dinheiro: Math.floor(pontos / PONTOS_POR_REAL) } : null; }
  /** caiu: perde a sequência inteira */
  perde() { if (this.man && !this.man.valeu) this.man = null; const p = this.combo ? this.total : 0; this.limpa(); return p; }
  limpa() { this.man = null; this.combo = this.pendente = this.janela = 0; }
}
