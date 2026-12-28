/**
 * As salas do jogo online. O servidor só repassa: quem está perto recebe a posição dos outros 10 vezes por
 * segundo; quem está longe, a cada 2 segundos. Nada fica guardado: saiu, sumiu.
 */
export const BYTES = 15, CABEM = 24, PERTO = 230, MODOS = ['cidade', 'pista'];
/** palavras que não entram em apelido; compara sem acento, sem espaço e com número virando letra */
const FEIAS = ['caralh', 'porra', 'puta', 'buceta', 'boceta', 'viado', 'arromb', 'fdp', 'cuzao', 'merda', 'piroca', 'estupr', 'nazi', 'hitler', 'macaco', 'fuck', 'nigg'];
const reta = v => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[013457]/g, d => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' })[d]).replace(/[^a-z]/g, '');
export function limpaNome(v) { const n = typeof v === 'string' ? v.normalize('NFC').replace(/[^\p{L}\p{N} _.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12).trim() : ''; const r = reta(n); return !n || FEIAS.some(f => r.includes(f)) ? 'Visitante' : n; }
const num = (v, a, b) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a), lista = (v, n, a, b) => Array.from({ length: n }, (_, i) => Math.round(num(Array.isArray(v) ? v[i] : 0, a, b)));
/** a ficha de quem joga, só com o que o jogo conhece e no tamanho certo */
export const limpaFicha = q => ({ n: limpaNome(q.n), f: Math.round(num(q.f, -1, 9)), g: num(q.g, 0, 999), s: lista(q.s, 2, 0, 1e6), m: lista(q.m, 6, -1, 0xffffff), a: lista(q.a, 2, 0, 20) });

export class Salas {
  /** @type {Map<string, Set<any>>} */ salas = new Map(); vez = 0; proximo = 1;
  /** acha uma sala com vaga; se todas estão cheias, abre outra */
  entra(modo, manda, cheio = () => false) {
    let k = 1; while ((this.salas.get(modo + k)?.size ?? 0) >= CABEM) k++; const nome = modo + k, sala = this.salas.get(nome) ?? new Set(); this.salas.set(nome, sala);
    do { this.proximo = (this.proximo % 65535) + 1; } while ([...sala].some(j => j.id === this.proximo)); const j = { id: this.proximo, nome, manda, cheio, ficha: null, corpo: null, mudou: false, mudouLonge: false, visto: Date.now(), dorme: false }; sala.add(j); manda(JSON.stringify({ eu: j.id }));
    for (const o of sala) if (o !== j && o.ficha && o.corpo && !o.dorme) this.apresenta(o, j); return j;
  }
  apresenta(o, pra) { pra.manda(JSON.stringify({ id: o.id, q: o.ficha })); pra.manda(this.pacote([o])); }
  outros(j, f) { for (const o of this.salas.get(j.nome) ?? []) if (o !== j) f(o); }
  pacote(l) { const b = Buffer.allocUnsafe(l.length * (2 + BYTES)); l.forEach((o, i) => { b.writeUInt16BE(o.id, i * (2 + BYTES)); o.corpo.copy(b, i * (2 + BYTES) + 2); }); return b; }
  /** chegou a ficha (texto) ou a posição (15 bytes); false = mensagem que não é do jogo */
  recebe(j, dado, binario) {
    j.visto = Date.now(); const novo = !j.ficha || !j.corpo || j.dorme;
    if (binario) { if (dado.length !== BYTES) return false; if (!j.corpo || !j.corpo.equals(dado)) { j.corpo = Buffer.from(dado); j.mudou = j.mudouLonge = true; } }
    else { let q; try { q = JSON.parse(dado.toString()); } catch { return false; } if (!q || typeof q !== 'object' || Array.isArray(q)) return false; j.ficha = limpaFicha(q); if (!novo) { const t = JSON.stringify({ id: j.id, q: j.ficha }); this.outros(j, o => o.manda(t)); } }
    if (novo && j.ficha && j.corpo) { j.dorme = false; this.outros(j, o => this.apresenta(j, o)); } return true;
  }
  sai(j) { const s = this.salas.get(j.nome); if (!s?.delete(j)) return; if (!s.size) this.salas.delete(j.nome); if (j.ficha && j.corpo && !j.dorme) this.outros(j, o => o.manda(JSON.stringify({ sai: j.id }))); }
  /** 10 vezes por segundo */
  passo(agora = Date.now()) {
    this.vez++; const longe = this.vez % 20 === 0;
    for (const s of this.salas.values()) {
      for (const j of s) if (!j.dorme && j.ficha && j.corpo && agora - j.visto > 15000) { j.dorme = true; this.outros(j, o => o.manda(JSON.stringify({ sai: j.id }))); /* celular no bolso: some até voltar */ }
      const l = [...s].filter(j => j.ficha && j.corpo && !j.dorme).map(j => ({ j, x: j.corpo.readInt16BE(1) / 64, z: j.corpo.readInt16BE(5) / 64 }));
      for (const a of l) { if (a.j.cheio()) continue; const v = l.filter(b => b !== a && ((b.j.mudou && Math.hypot(a.x - b.x, a.z - b.z) < PERTO) || (longe && b.j.mudouLonge))).map(b => b.j); if (v.length) a.j.manda(this.pacote(v)); }
      for (const { j } of l) { j.mudou = false; if (longe) j.mudouLonge = false; }
    }
  }
  get gente() { let n = 0; for (const s of this.salas.values()) n += s.size; return n; }
}
