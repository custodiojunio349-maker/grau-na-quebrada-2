import { AMAZONAS, AVENIDA, BORDA, DIVISA, GUIA, LINHAS, LINHAS_X, MEIO_X, MEIO_Z, N, NX, PASSO, foraDaRua, grandeEm, linhaX, quarteirao, temCruza, temSobe } from './tracado';

/** Trânsito e pedestres: só a lógica. O desenho fica em carros.ts e gente.ts. */
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], limita = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export type Cor = 'verde' | 'amarelo' | 'vermelho';
const CICLO = 32;
export const temSinal = (i: number, j: number) => j === AVENIDA && i > 0 && i < NX - 1;
/** cor do semáforo pra quem vem pela avenida e pra quem vem pela rua */
export function sinal(t: number, i: number): { avenida: Cor; rua: Cor } { const p = (((t + i * 5) % CICLO) + CICLO) % CICLO; return p < 14 ? { avenida: 'verde', rua: 'vermelho' } : p < 17 ? { avenida: 'amarelo', rua: 'vermelho' } : p < 18.5 ? { avenida: 'vermelho', rua: 'vermelho' } : p < 27.5 ? { avenida: 'vermelho', rua: 'verde' } : p < 30.5 ? { avenida: 'vermelho', rua: 'amarelo' } : { avenida: 'vermelho', rua: 'vermelho' }; }

export const TIPOS = [{ nome: 'hatch', c: 1.95, l: 0.86 }, { nome: 'seda', c: 2.2, l: 0.87 }, { nome: 'picape', c: 2.45, l: 0.92 }, { nome: 'perua', c: 2.3, l: 0.93 }, { nome: 'bau', c: 2.95, l: 1.02 }, { nome: 'moto', c: 1.05, l: .4 }];
/** o tipo dos motoqueiros: andam no trânsito como os carros, mas são motos com gente em cima */
export const MOTO = 5;
interface Curva { no: number; px: number[]; pz: number[]; tam: number; d: number; faixa: number; origem: string }
export interface Carro { id: number; tipo: number; cor: number; i: number; j: number; d: number; faixa: number; s: number; tam: number; v: number; v0: number; prox: number; plano: Curva | null; naCurva: boolean; x: number; z: number; rumo: number; freia: boolean; parado: number; buzina: number; susto: number; /** viatura em ronda: anda no trânsito como qualquer carro */ viatura?: boolean; /** altura no elevador do desmanche */ sobe?: number; /** motoqueiro: que moto, peças e roupa (motoqueiros.ts escolhe) */ piloto?: object; /** segundos fugindo de um assalto */ fuga?: number; /** ângulo do grau que o motoqueiro está dando, e quanto falta pra ele acabar */ empina?: number; tGrau?: number }
export interface Obstaculo { x: number; z: number; r: number }

const recuo = (i: number, j: number, d: number) => (d % 2 ? MEIO_Z[j] : MEIO_X[i]) + 3.6;
const lado = (i: number, j: number, d: number, faixa: number) => (d % 2 === 0 && j === AVENIDA ? (faixa ? 6.3 : 2.9) : d % 2 && i === AMAZONAS ? 3.3 : 1.95);
/** dá pra ir do cruzamento i,j na direção d? Na Rua do Grau (j = 0, dentro da Vila) não tem carro */
export const aberta = (i: number, j: number, d: number) => { const a = i + DIR[d][0], b = j + DIR[d][1]; if (a < 0 || a >= NX || b < 0 || b >= N) return false; const e = Math.min(i, a), f = Math.min(j, b); return (f > 0 || e > DIVISA) && (d % 2 ? temSobe(e, f) : temCruza(e, f)); };
function trecho(i: number, j: number, d: number, faixa: number) { const [dx, dz] = DIR[d], a = recuo(i, j, d), b = recuo(i + dx, j + dz, d), o = lado(i, j, d, faixa); return { x: LINHAS_X[i] + dx * a - dz * o, z: LINHAS[j] + dz * a + dx * o, tam: PASSO - a - b }; }

export class Transito {
  carros: Carro[] = []; t = 0;
  constructor(quantos: number, private rnd: () => number = Math.random) { for (let k = 0; k < quantos; k++) this.poe(this.novo(k)); }
  private novo(id: number, moto = false): Carro { const q = this.rnd(), c = { id, tipo: moto ? MOTO : q < 0.38 ? 0 : q < 0.64 ? 1 : q < 0.8 ? 2 : q < 0.92 ? 3 : 4, cor: Math.floor(this.rnd() * 9), i: 0, j: 0, d: 0, faixa: 0, s: 0, tam: 1, v: 0, v0: moto ? 9.5 + this.rnd() * 5 : 8 + this.rnd() * 4.5, prox: 0, plano: null, naCurva: false, x: 0, z: 0, rumo: 0, freia: false, parado: 0, buzina: 0, susto: 0 } as Carro; this.carros.push(c); return c; }
  /** quantos carros e quantas motos andam pela rua */
  quantidade(n: number, motos = 0) { for (const [q, moto] of [[n, false], [motos, true]] as const) { const l = this.carros.filter(c => !c.viatura && (c.tipo === MOTO) === moto); while (l.length > q) this.tira(l.pop()!); for (let k = l.length; k < q; k++) this.poe(this.novo(moto ? 500 + k : k, moto)); } }
  tira(c: Carro) { const i = this.carros.indexOf(c); if (i >= 0) this.carros.splice(i, 1); }
  /** tira um carro da rua (foi roubado) e põe outro longe daqui */
  troca(c: Carro, longe: { x: number; z: number }) { this.tira(c); this.poe(this.novo(1000 + Math.floor(this.rnd() * 1e6), c.tipo === MOTO), longe); }
  /** cria uma viatura em ronda */
  viatura(longeDe?: { x: number; z: number }) { const c = this.novo(900 + Math.floor(this.rnd() * 1e6)); c.viatura = true; c.tipo = 1; c.v0 = 9; this.poe(c, longeDe); return c; }
  /** coloca o carro num trecho livre, longe do jogador */
  poe(c: Carro, longeDe?: { x: number; z: number }) {
    for (let k = 0; k < 80; k++) {
      const av = this.rnd() < 0.3, i = longeDe ? Math.max(0, Math.min(NX - 1, linhaX(longeDe.x) - 3 + Math.floor(this.rnd() * 7))) : Math.floor(this.rnd() * NX), j = av ? AVENIDA : Math.floor(this.rnd() * N), d = av ? Math.floor(this.rnd() * 2) * 2 : Math.floor(this.rnd() * 4); if (!aberta(i, j, d)) continue; const faixa = d % 2 === 0 && j === AVENIDA && this.rnd() < 0.5 ? 1 : 0, r = trecho(i, j, d, faixa), s = 4 + this.rnd() * (r.tam - 12), x = r.x + DIR[d][0] * s, z = r.z + DIR[d][1] * s;
      if (longeDe) { const q = Math.hypot(x - longeDe.x, z - longeDe.z); if (q < 110 || q > 200) continue; } if (this.carros.some(o => o !== c && Math.hypot(o.x - x, o.z - z) < 11)) continue; Object.assign(c, { i, j, d, faixa, s, tam: r.tam, plano: null, naCurva: false, v: 4, parado: 0, empina: 0, fuga: 0, x, z, rumo: Math.atan2(DIR[d][0], DIR[d][1]) }); this.escolhe(c); return;
    }
  }
  private escolhe(c: Carro) {
    const a = c.i + DIR[c.d][0], b = c.j + DIR[c.d][1], op: number[] = [], larga = c.d % 2 === 0 && c.j === AVENIDA; for (const [q, n] of [[0, 5], [1, 2], [3, 2]]) { if (larga && (q === 1 && !c.faixa || q === 3 && c.faixa) || /* na Praça Sete não se vira à esquerda: o obelisco está no meio */ q === 3 && a === AMAZONAS && b === AVENIDA) continue; const d = (c.d + q) % 4; if (aberta(a, b, d)) for (let k = 0; k < n * (b === AVENIDA && d % 2 === 0 ? 3 : 1); k++) op.push(d); }
    if (!op.length) for (const q of [1, 3]) { const d = (c.d + q) % 4; if (aberta(a, b, d)) op.push(d); } c.prox = op[Math.floor(this.rnd() * op.length)];
  }
  private planeja(c: Carro): Curva {
    const [dx, dz] = DIR[c.d], i = c.i + dx, j = c.j + dz, d = c.prox, larga = d % 2 === 0 && j === AVENIDA, faixa = larga ? (d === c.d ? c.faixa : d === (c.d + 1) % 4 ? 1 : 0) : 0, r = trecho(c.i, c.j, c.d, c.faixa), n = trecho(i, j, d, faixa), x0 = r.x + dx * r.tam, z0 = r.z + dz * r.tam;
    const cx = d === c.d ? (x0 + n.x) / 2 : dx ? n.x : x0, cz = d === c.d ? (z0 + n.z) / 2 : dx ? z0 : n.z, px: number[] = [], pz: number[] = []; let tam = 0; for (let k = 0; k <= 12; k++) { const t = k / 12, u = 1 - t; px.push(u * u * x0 + 2 * u * t * cx + t * t * n.x); pz.push(u * u * z0 + 2 * u * t * cz + t * t * n.z); if (k) tam += Math.hypot(px[k] - px[k - 1], pz[k] - pz[k - 1]); }
    return { no: i + j * NX, px, pz, tam, d, faixa, origem: `${c.i},${c.j},${c.d},${c.faixa}` };
  }
  /** só entra no cruzamento com sinal aberto, sem cruzar o caminho de ninguém e com vaga na saída */
  private podeEntrar(c: Carro, soltos: Obstaculo[]) {
    const [dx, dz] = DIR[c.d], i = c.i + dx, j = c.j + dz; if (temSinal(i, j)) { const s = sinal(this.t, i); if ((c.d % 2 ? s.rua : s.avenida) !== 'verde') return false; } const p = this.planeja(c);
    for (const o of soltos) for (let a = 2; a <= 12; a += 2) if (Math.hypot(o.x - p.px[a], o.z - p.pz[a]) < 2.6) return false;
    for (const o of this.carros) {
      if (o === c) continue; if (!o.naCurva && o.i === i && o.j === j && o.d === p.d && o.faixa === p.faixa && o.s < TIPOS[o.tipo].c + TIPOS[c.tipo].c + 3) return false; if (!o.plano || o.plano.no !== p.no || o.plano.origem === p.origem) continue;
      if (o.plano.d === p.d && o.plano.faixa === p.faixa) return false; for (let a = 0; a <= 12; a++) for (let b = o.naCurva ? Math.floor((o.s / o.plano.tam) * 10) : 0; b <= 12; b++) if (Math.hypot(p.px[a] - o.plano.px[b], p.pz[a] - o.plano.pz[b]) < 2.9) return false;
    } c.plano = p; return true;
  }
  passo(dt: number, soltos: Obstaculo[], jogador: Obstaculo | null, chuva = 0) {
    this.t += dt;
    for (const c of this.carros) {
      const T = TIPOS[c.tipo]; let folga = 60, vl = 0, v0 = c.v0 * (1 - chuva * 0.2) * (c.fuga ? 1.7 : 1); const alvo = (g: number, v: number) => { if (g < folga) { folga = g; vl = v; } };
      for (const o of this.carros) {
        if (o === c) continue; const junto = T.c + TIPOS[o.tipo].c + 1.5;
        if (!c.naCurva) { if (o.i === c.i && o.j === c.j && o.d === c.d && o.faixa === c.faixa) { const g = (o.naCurva ? c.tam + o.s : o.s) - c.s; if (g > 0) alvo(g - junto, o.v); } if (c.plano && !o.naCurva && o.i + o.j * NX === c.plano.no && o.d === c.plano.d && o.faixa === c.plano.faixa) alvo(c.tam - c.s + c.plano.tam + o.s - junto, o.v); }
        else { const p = c.plano!; if (!o.naCurva && o.i + o.j * NX === p.no && o.d === p.d && o.faixa === p.faixa) alvo(p.tam - c.s + o.s - junto, o.v); else if (o.naCurva && o.plano!.origem === p.origem && o.s > c.s) alvo(o.s - c.s - junto + 0.5, o.v); }
      }
      if (!c.naCurva) { const ate = c.tam - c.s - T.c * 0.3, vira = c.prox !== c.d; if (!c.plano && ate < (c.v * c.v) / 5 + 7 && !this.podeEntrar(c, soltos)) alvo(ate, 0); if (vira) v0 = Math.min(v0, Math.sqrt(20 + 4 * Math.max(0, ate))); if (c.plano && temSinal(c.plano.no % NX, (c.plano.no / NX) | 0) && ate > 4) { const s = sinal(this.t, c.plano.no % NX); if ((c.d % 2 ? s.rua : s.avenida) !== 'verde' && ate > (c.v * c.v) / 7) { c.plano = null; alvo(ate, 0); } } } else if (c.plano!.d !== c.d) v0 = Math.min(v0, 4.8);
      if (c.tipo === MOTO) { c.fuga = Math.max(0, (c.fuga ?? 0) - dt); /* de vez em quando, na reta, o motoqueiro também dá um grau */ c.tGrau = (c.tGrau ?? 6 + this.rnd() * 25) - dt; const pode = !c.naCurva && c.v > 6.5 && c.tam - c.s > 14 && !c.susto && !chuva; if (c.tGrau < -2.6 || c.tGrau < 0 && !pode) c.tGrau = 10 + this.rnd() * 30; const alvo = c.tGrau < 0 ? .72 : 0; c.empina = (c.empina ?? 0) + (alvo - (c.empina ?? 0)) * Math.min(1, dt * (alvo ? 3.2 : 5)); }
      /* gente e jogador na frente */
      const sx = Math.sin(c.rumo), cz = Math.cos(c.rumo), olha = T.c + 3.5 + c.v * 1.25; let porJogador = false; const ve = (o: Obstaculo, eu: boolean) => { const dx = o.x - c.x, dz = o.z - c.z; if (Math.abs(dx) > olha || Math.abs(dz) > olha) return; const f = dx * sx + dz * cz, l = Math.abs(dx * cz - dz * sx); if (f > 0 && f < olha && l < T.l + o.r + 0.35) { const g = f - T.c - o.r - 1; if (g < folga) { alvo(g, 0); porJogador = eu; } } };
      for (const o of soltos) ve(o, false);
      if (c.plano && c.plano.d !== c.d) { const p = c.plano, base = c.naCurva ? c.s : c.s - c.tam; for (const o of jogador ? [...soltos, jogador] : soltos) for (let a = 0; a <= 12; a++) { const f = (a / 12) * p.tam - base; if (f > 0.5 && f < olha && Math.hypot(o.x - p.px[a], o.z - p.pz[a]) < T.l + o.r + 0.5) { alvo(f - T.c - o.r - 0.6, 0); break; } } } if (jogador) ve(jogador, true); if (c.susto > 0) { c.susto -= dt; alvo(0.1, 0); }
      const quer = 1.3 + c.v * 1.1 + Math.max(0, (c.v * (c.v - vl)) / 6.5), a = folga < 0.4 ? -9 : 2.2 * (1 - (c.v / v0) ** 4 - (quer / folga) ** 2); c.freia = a < -0.8 || c.v < 0.3; c.v = Math.max(0, c.v + limita(a, -9, 2.2) * dt); c.s += c.v * dt; c.parado = c.v < 0.3 ? c.parado + dt : 0; c.buzina = Math.max(0, c.buzina - dt); if (porJogador && c.parado > 2.5 && !c.buzina) c.buzina = 4;
      if (!c.naCurva && c.s >= c.tam) { if (c.plano) { c.naCurva = true; c.s -= c.tam; } else c.s = c.tam; }
      if (c.naCurva) { const p = c.plano!; if (c.s >= p.tam) { const s = c.s - p.tam; Object.assign(c, { i: p.no % NX, j: (p.no / NX) | 0, d: p.d, faixa: p.faixa, s, plano: null, naCurva: false }); c.tam = trecho(c.i, c.j, c.d, c.faixa).tam; this.escolhe(c); } }
      if (c.naCurva) { const p = c.plano!, u = limita(c.s / p.tam, 0, 0.9999) * 12, k = Math.floor(u), f = u - k; c.x = p.px[k] + (p.px[k + 1] - p.px[k]) * f; c.z = p.pz[k] + (p.pz[k + 1] - p.pz[k]) * f; const m = Math.atan2(p.px[k + 1] - p.px[k], p.pz[k + 1] - p.pz[k]); c.rumo += Math.atan2(Math.sin(m - c.rumo), Math.cos(m - c.rumo)) * Math.min(1, dt * (4 + c.v)); }
      else { const r = trecho(c.i, c.j, c.d, c.faixa), m = Math.atan2(DIR[c.d][0], DIR[c.d][1]); c.x = r.x + DIR[c.d][0] * c.s; c.z = r.z + DIR[c.d][1] * c.s; c.rumo += Math.atan2(Math.sin(m - c.rumo), Math.cos(m - c.rumo)) * Math.min(1, dt * 7); }
      /* quem ficou longe demais volta pra perto, senão a rua parece vazia */
      if (jogador && !c.naCurva && Math.hypot(c.x - jogador.x, c.z - jogador.z) > 230) this.poe(c, jogador);
      if (c.parado > 45 && (!jogador || Math.hypot(c.x - jogador.x, c.z - jogador.z) > 100)) this.poe(c, jogador ?? undefined);
    }
  }
  /** se um ponto está dentro de algum carro, devolve como sair */
  bate(x: number, z: number, r: number) {
    for (const c of this.carros) { const b = bateNoCarro(c, x, z, r); if (b) return b; } return null;
  }
}
/** se o ponto está dentro deste carro, devolve como sair */
export function bateNoCarro(c: Carro, x: number, z: number, r: number) {
    { const dx = x - c.x, dz = z - c.z; if (Math.abs(dx) > 4 || Math.abs(dz) > 4) return null; const T = TIPOS[c.tipo], s = Math.sin(c.rumo), q = Math.cos(c.rumo), f = dx * s + dz * q, l = dx * q - dz * s, ef = T.c + r - Math.abs(f), el = T.l + r - Math.abs(l); if (ef > 0 && el > 0) { const k = el < ef ? { dx: q * el * Math.sign(l || 1), dz: -s * el * Math.sign(l || 1) } : { dx: s * ef * Math.sign(f || 1), dz: q * ef * Math.sign(f || 1) }; return { ...k, c, vx: s * c.v, vz: q * c.v }; } } return null;
}

/* ---------- pedestres: dão a volta no quarteirão e às vezes atravessam na faixa ---------- */
export interface Pessoa { roupa: number; bi: number; bj: number; canto: number; s: number; sent: 1 | -1; v: number; x: number; z: number; rumo: number; fase: number; anda: number; atravessa: { x0: number; z0: number; x1: number; z1: number; k: number; bi: number; bj: number; canto: number } | null; ox: number; oz: number; espera: number; /** segundos correndo de susto */ medo?: number }
const MARGEM = 1.35; /* distância da guia */
const anel = (i: number, j: number) => { const q = quarteirao(i, j), m = 2.4 - MARGEM; return [[q.x0 - m, q.z0 - m], [q.x1 + m, q.z0 - m], [q.x1 + m, q.z1 + m], [q.x0 - m, q.z1 + m]]; };
/** quarteirões com calçada em volta: os grandes ficam de fora, que o contorno deles não é de um quarteirão só */
const COM_CALCADA: [number, number][] = []; for (let i = 0; i < NX - 1; i++) for (let j = 0; j < N - 1; j++) if (!grandeEm(i, j)) COM_CALCADA.push([i, j]);
export class Pedestres {
  gente: Pessoa[] = [];
  constructor(n: number, private rnd: () => number = Math.random) { this.quantidade(n); }
  quantidade(n: number) { while (this.gente.length > n) this.gente.pop(); while (this.gente.length < n) { const r = this.rnd, p: Pessoa = { roupa: this.gente.length, bi: 0, bj: 0, canto: Math.floor(r() * 4), s: r() * 50, sent: r() < 0.5 ? 1 : -1, v: 1.05 + r() * 0.5, x: 0, z: 0, rumo: 0, fase: r() * 6, anda: 1, atravessa: null, ox: 0, oz: 0, espera: 0 }; [p.bi, p.bj] = COM_CALCADA[Math.floor(r() * COM_CALCADA.length)]; this.gente.push(p); this.lugar(p, 0); } }
  private lugar(p: Pessoa, dt: number) { const a = anel(p.bi, p.bj), A = a[p.canto], B = a[(p.canto + p.sent + 4) % 4], L = Math.hypot(B[0] - A[0], B[1] - A[1]), k = limita(p.s / L, 0, 1); p.x = A[0] + (B[0] - A[0]) * k; p.z = A[1] + (B[1] - A[1]) * k; this.vira(p, Math.atan2(B[0] - A[0], B[1] - A[1]), dt); return L; }
  private vira(p: Pessoa, m: number, dt: number) { p.rumo += Math.atan2(Math.sin(m - p.rumo), Math.cos(m - p.rumo)) * (dt ? Math.min(1, dt * 7) : 1); }
  passo(dt: number, carros: Carro[], perigos: { x: number; z: number; vx: number; vz: number }[], eu?: { x: number; z: number }) {
    for (const p of this.gente) {
      /* quem ficou longe reaparece num quarteirão mais perto, senão a calçada parece vazia */
      if (eu && Math.hypot(p.x - eu.x, p.z - eu.z) > 185) for (let k = 0; k < 12; k++) { const [i, j] = COM_CALCADA[Math.floor(this.rnd() * COM_CALCADA.length)], d = Math.hypot(LINHAS_X[i] + 40 - eu.x, LINHAS[j] + 40 - eu.z); if (d < 75 || d > 150) continue; Object.assign(p, { bi: i, bj: j, atravessa: null, s: this.rnd() * 50, ox: 0, oz: 0, espera: 0 }); this.lugar(p, 0); break; }
      p.anda = 1;
      if (p.atravessa) { const c = p.atravessa, L = Math.hypot(c.x1 - c.x0, c.z1 - c.z0); if (c.k === 0) { const mx = (c.x0 + c.x1) / 2, mz = (c.z0 + c.z1) / 2; p.espera += dt; if (carros.some(o => { if (o.plano && o.plano.px.some((x, a) => c.x0 === c.x1 ? Math.abs(x - c.x0) < 2.6 && Math.abs(o.plano!.pz[a] - mz) < L / 2 : Math.abs(o.plano!.pz[a] - c.z0) < 2.6 && Math.abs(x - mx) < L / 2)) return true; const d = Math.hypot(o.x - mx, o.z - mz); return d < L / 2 + 5 && o.v > 0.4 || d < L / 2 + 18 && (mx - o.x) * Math.sin(o.rumo) + (mz - o.z) * Math.cos(o.rumo) > 0 && o.v > 3; })) { p.anda = 0; if (p.espera > 14) { p.atravessa = null; p.espera = 0; } continue; } } const ux = (c.x1 - c.x0) / L, uz = (c.z1 - c.z0) / L, nx = p.x + ux * 0.9, nz = p.z + uz * 0.9; if (c.k > 0 && carros.some(o => { if (o.v < 0.3 && p.espera > 3) return false; const dx = nx - o.x, dz = nz - o.z, T = TIPOS[o.tipo], s = Math.sin(o.rumo), q = Math.cos(o.rumo); return Math.abs(dx * s + dz * q) < T.c + 0.5 + o.v * 0.3 && Math.abs(dx * q - dz * s) < T.l + 0.35; })) { p.anda = 0; p.espera += dt; continue; } if (c.k === 0) p.espera = 0; c.k += (p.v * 1.25 * dt) / L; p.x = c.x0 + (c.x1 - c.x0) * c.k; p.z = c.z0 + (c.z1 - c.z0) * c.k; this.vira(p, Math.atan2(c.x1 - c.x0, c.z1 - c.z0), dt); if (c.k >= 1) { Object.assign(p, { bi: c.bi, bj: c.bj, canto: c.canto, s: 0, atravessa: null, espera: 0 }); } }
      else { p.s += p.v * dt * ((p.medo = Math.max(0, (p.medo ?? 0) - dt)) > 0 ? 3.2 : 1); const L = this.lugar(p, dt); if (p.s >= L) { p.canto = (p.canto + p.sent + 4) % 4; p.s = 0; if (this.rnd() < 0.4) this.tentaAtravessar(p); } }
      p.fase += dt * p.v * 4.6 * p.anda * (p.medo ? 2 : 1); /* pula pro lado quando a moto vem em cima */
      for (const perigo of perigos) { const dx = p.x + p.ox - perigo.x, dz = p.z + p.oz - perigo.z, v = Math.hypot(perigo.vx, perigo.vz), d = Math.hypot(dx, dz); if (d < 1.1 + v * 0.28 && v > 1) { const s = perigo.vx * dz - perigo.vz * dx > 0 ? 1 : -1, k = 6.5 * dt * Math.max(0.3, 1.6 - d * 0.25); p.ox += (-perigo.vz / v) * k * s; p.oz += (perigo.vx / v) * k * s; } if (d < 0.75) { p.ox += (dx / (d || 1)) * (0.75 - d); p.oz += (dz / (d || 1)) * (0.75 - d); } }
      const o = Math.hypot(p.ox, p.oz); if (o > 2.6) { p.ox *= 2.6 / o; p.oz *= 2.6 / o; } const q = Math.exp(-0.7 * dt); p.ox *= q; p.oz *= q;
    }
  }
  /** tiro ou explosão: quem está perto vira e sai correndo */
  assusta(x: number, z: number, r: number) { for (const p of this.gente) if (Math.hypot(p.x - x, p.z - z) < r) { if (!p.medo && !p.atravessa && Math.sin(p.rumo) * (x - p.x) + Math.cos(p.rumo) * (z - p.z) > 0) { const a = anel(p.bi, p.bj), b = a[p.canto], c = a[(p.canto + p.sent + 4) % 4], L = Math.hypot(c[0] - b[0], c[1] - b[1]); p.canto = (p.canto + p.sent + 4) % 4; p.sent = -p.sent as 1 | -1; p.s = Math.max(0, L - p.s); } p.medo = 7; } }
  private tentaAtravessar(p: Pessoa) {
    const a = anel(p.bi, p.bj)[p.canto], horiz = this.rnd() < 0.5, di = horiz ? (p.canto === 1 || p.canto === 2 ? 1 : -1) : 0, dj = horiz ? 0 : p.canto >= 2 ? 1 : -1, bi = p.bi + di, bj = p.bj + dj; if (bi < 0 || bj < 0 || bi > NX - 2 || bj > N - 2 || grandeEm(bi, bj)) return; const canto = horiz ? [1, 0, 3, 2][p.canto] : [3, 2, 1, 0][p.canto], b = anel(bi, bj)[canto]; p.atravessa = { x0: a[0], z0: a[1], x1: b[0], z1: b[1], k: 0, bi, bj, canto }; p.espera = 0;
  }
  /** quem está no asfalto, pra os carros pararem */
  naRua(): Obstaculo[] { return this.gente.filter(p => p.atravessa && p.atravessa.k > 0 || foraDaRua(p.x + p.ox, p.z + p.oz) < 0.1).map(p => ({ x: p.x + p.ox, z: p.z + p.oz, r: 0.35 })); }
}
export { GUIA, BORDA };
