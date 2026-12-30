/** Planta da Vila Jacarandá: ruas, altura do terreno, lugares e caminho do GPS. Só contas, sem desenho. */
const limita = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const suave = (t: number) => { t = limita(t, 0, 1); return t * t * (3 - 2 * t); };
export const LINHAS = [-240, -160, -80, 0, 80, 160, 240], N = LINHAS.length, PASSO = 80, BORDA = 240;
/** meia largura das ruas que sobem (x fixo) e das que cruzam (z fixo). z = 0 é a avenida; z = -240 é a Rua do Grau */
export const MEIO_X = [4, 4, 4, 4.6, 4, 4, 4], MEIO_Z = [6, 4, 4, 8.2, 4, 4, 4], AVENIDA = 3, RUA_DO_GRAU = 0;
export const CALCADA = 2.4, GUIA = 0.14, CANTEIRO = 1.2, LIMITE = 249.5;
export const linha = (v: number) => limita(Math.round((v + BORDA) / PASSO), 0, N - 1);

/** relevo: plano da avenida pra baixo; pra cima, três ladeiras com um degrau plano em cada cruzamento */
export function terreno(x: number, z: number) {
  if (z <= 14) return 0; z = Math.min(z, 250); x = limita(x, -256, 256);
  return (8 * suave((z - 14) / 56) + 10 * suave((z - 90) / 60) + 10 * suave((z - 170) / 60)) * (0.68 + 0.32 * Math.cos((x - 60) / 88));
}
/** distância até o asfalto (negativa = em cima da rua) */
export function foraDaRua(x: number, z: number) {
  const i = linha(x), j = linha(z), a = Math.max(Math.abs(x - LINHAS[i]) - MEIO_X[i], Math.abs(z) - BORDA - (z < 0 ? MEIO_Z[0] : MEIO_Z[N - 1])), b = Math.max(Math.abs(z - LINHAS[j]) - MEIO_Z[j], Math.abs(x) - BORDA - MEIO_X[0]); return Math.min(a, b);
}
/** lombadas: em qual rua, em que ponto dela */
export const LOMBADAS: { sobe: boolean; l: number; p: number }[] = [{ sobe: true, l: 1, p: -120 }, { sobe: true, l: 5, p: -120 }, { sobe: false, l: 2, p: -120 }, { sobe: false, l: 2, p: 120 }, { sobe: false, l: 4, p: -40 }, { sobe: false, l: 5, p: 120 }, { sobe: true, l: 3, p: -200 }, { sobe: false, l: 1, p: 40 }];
const ALTA = 0.085, LARGA = 1.0;
export function altura(x: number, z: number) {
  let h = terreno(x, z); const d = foraDaRua(x, z);
  if (d > 0) return h + GUIA * Math.min(1, d / 0.24);
  if (z > -CANTEIRO && z < CANTEIRO) { const i = linha(x), e = Math.min(Math.abs(x - LINHAS[i]) - MEIO_X[i] - 5, CANTEIRO - Math.abs(z)); if (e > 0) h += GUIA * Math.min(1, e / 0.24); return h; }
  for (const l of LOMBADAS) { const q = l.sobe ? Math.abs(z - l.p) : Math.abs(x - l.p); if (q < LARGA && Math.abs((l.sobe ? x : z) - LINHAS[l.l]) < 6) return h + ALTA * 0.5 * (1 + Math.cos((q / LARGA) * Math.PI)); } return h;
}
/** área de construir de cada quarteirão, já sem a calçada */
export const quarteirao = (i: number, j: number) => ({ x0: LINHAS[i] + MEIO_X[i] + CALCADA, x1: LINHAS[i + 1] - MEIO_X[i + 1] - CALCADA, z0: LINHAS[j] + MEIO_Z[j] + CALCADA, z1: LINHAS[j + 1] - MEIO_Z[j + 1] - CALCADA });
export const PRACA = [3, 2], POSTO = [1, 2], OFICINA = [4, 2], CAMPO = [0, 1], MIRANTE = [3, 5], GALPAO = [5, 1];
/** quatro favelas, cada uma num quarteirão do morro e de uma facção (veja faccoes.ts): beco principal subindo, dois becos cruzando e um largo no meio */
export const FAVELAS = [{ nome: 'Favela da Pipa', q: [1, 4], cor: '#ff9d3c' }, { nome: 'Favela da Lua', q: [4, 5], cor: '#b9a6ff' }, { nome: 'Favela da Ferrugem', q: [5, 4], cor: '#ff6b4a' }, { nome: 'Favela da Espuma', q: [0, 5], cor: '#7fd8ff' }];
/** onde o carro ou a moto fica enquanto é desmanchado */
export const ELEVADOR = { x: 200, z: 125.5 };
/** meia largura do beco que sobe e do largo; fundo da primeira fileira e largura dos becos que cruzam */
export const BECO = 2.6, LARGO = 7.5, FILEIRA = 17.4, VIELA = 4.2;
/** o que a C4 abre. s = pra que lado da rua a frente olha (+1 = +z); w e d = largura e fundo da casa */
export const BANCO = { q: [5, 2], x: 200, z: -10.6, w: 18, d: 14 };
export const COFRES = [{ nome: 'Joalheria Estrela', q: [2, 1], x: -40, z: -86.4, s: 1, cor: 0x3b2f7a, claro: '#ffe9a0' }, { nome: 'Lotérica Pé Quente', q: [4, 0], x: 120, z: -166.4, s: 1, cor: 0x1f7a4a, claro: '#ffffff' }, { nome: 'Mercado da Nair', q: [1, 1], x: -120, z: -153.6, s: -1, cor: 0xb7352e, claro: '#ffe27a' }, { nome: 'Eletro Faísca', q: [0, 2], x: -212, z: -10.6, s: 1, cor: 0x274a86, claro: '#ffffff' }, { nome: 'Penhor do Beto', q: [5, 0], x: 200, z: -166.4, s: 1, cor: 0x7a4a1c, claro: '#ffe27a' }];
export const LARGURA_LOJA = 8;
/** caixinhas registradoras: rua que sobe ou que cruza, qual linha, qual calçada, em que ponto */
const CX: [boolean, number, 1 | -1, number][] = [[false, 3, 1, 28], [false, 3, 1, -105], [false, 3, -1, 150], [false, 2, 1, -30], [false, 2, 1, 110], [false, 1, 1, -52], [true, 2, 1, -35], [true, 4, 1, -108], [true, 3, -1, -190], [true, 1, 1, 40], [false, 4, 1, -60], [false, 5, -1, 70], [true, 5, -1, 110], [true, 3, 1, 185]];
export const CAIXINHAS = CX.map(([sobe, l, lado, p]) => { const c = LINHAS[l] + lado * ((sobe ? MEIO_X : MEIO_Z)[l] + CALCADA - .42); return { x: sobe ? c : p, z: sobe ? p : c, rumo: sobe ? (lado > 0 ? -Math.PI / 2 : Math.PI / 2) : lado > 0 ? Math.PI : 0 }; });
const eh = (q: number[], i: number, j: number) => q[0] === i && q[1] === j;
export function grama(x: number, z: number) { const i = Math.floor((x + BORDA) / PASSO), j = Math.floor((z + BORDA) / PASSO); if (foraDaRua(x, z) < CALCADA) return false; return eh(PRACA, i, j) ? Math.abs(x - 40) > 5 && Math.abs(z + 44) > 5 && Math.hypot(x - 40, z + 44) > 13 : eh(CAMPO, i, j) || eh(MIRANTE, i, j) && z > 196; }

export interface Lugar { nome: string; x: number; z: number; cor: string; letra: string }
export const LUGARES: Lugar[] = [
  { nome: 'Garagem do Nando', x: -3.1, z: -67.8, cor: '#c9a2ff', letra: 'G' },
  { nome: 'Praça do Jacarandá', x: 40, z: -6.3, cor: '#7ed67a', letra: 'P' }, { nome: 'Posto Jacarandá', x: -120, z: -6.3, cor: '#ffd23f', letra: 'T' }, { nome: 'Oficina do Gil', x: 121, z: -6.3, cor: '#ff8a4a', letra: 'O' },
  { nome: 'Rua do Grau', x: -60, z: -240, cor: '#ff5a4d', letra: 'R' }, { nome: 'Campinho', x: -200, z: -158, cor: '#d9a066', letra: 'C' }, { nome: 'Mirante', x: 40, z: 238, cor: '#8fc7ff', letra: 'M' }, { nome: 'Padaria Pão da Vila', x: -50, z: 7, cor: '#f2b6d0', letra: 'B' },
  { nome: 'Papelaria Arco-Íris', x: -14, z: -7, cor: '#5fc7ff', letra: 'A' }, { nome: 'Móveis Luzia', x: -149, z: 7, cor: '#e3b93a', letra: 'L' },
  { nome: 'Favela da Pipa', x: -120, z: 120.2, cor: '#ff9d3c', letra: 'F' }, { nome: 'Favela da Lua', x: 120, z: 200.2, cor: '#b9a6ff', letra: 'U' }, { nome: 'Galpão do Leilão', x: 200, z: -83.6, cor: '#9fb0bd', letra: 'X' }, { nome: 'Banco da Vila', x: 200, z: -7, cor: '#7dffb0', letra: '$' }, { nome: 'Ponto do Davi', x: 77.6, z: -40, cor: '#b6ff5c', letra: 'D' }, { nome: 'Favela da Ferrugem', x: 200, z: 120.2, cor: '#ff6b4a', letra: 'D' }, { nome: 'Favela da Espuma', x: -200, z: 200.2, cor: '#7fd8ff', letra: 'E' },
];

/** ponto do eixo de rua mais perto */
export function naRua(x: number, z: number) { const i = linha(x), j = linha(z), a = Math.abs(x - LINHAS[i]), b = Math.abs(z - LINHAS[j]); return a < b ? { x: LINHAS[i], z: limita(z, -BORDA, BORDA), sobe: true } : { x: limita(x, -BORDA, BORDA), z: LINHAS[j], sobe: false }; }
/** menor caminho pelas ruas: lista de pontos do começo ao fim */
export function rota(x0: number, z0: number, x1: number, z1: number): [number, number][] {
  const A = naRua(x0, z0), B = naRua(x1, z1), pontas = (p: typeof A) => { const f = (v: number) => { const k = limita(Math.floor((v + BORDA) / PASSO), 0, N - 2); return [k, k + 1]; }; return p.sobe ? f(p.z).map(j => linha(p.x) + j * N) : f(p.x).map(i => i + linha(p.z) * N); }, no = (k: number): [number, number] => [LINHAS[k % N], LINHAS[(k / N) | 0]], dist = (a: { x: number; z: number }, k: number) => Math.abs(a.x - no(k)[0]) + Math.abs(a.z - no(k)[1]);
  if (A.sobe === B.sobe && (A.sobe ? A.x === B.x && Math.floor((A.z + BORDA) / PASSO) === Math.floor((B.z + BORDA) / PASSO) : A.z === B.z && Math.floor((A.x + BORDA) / PASSO) === Math.floor((B.x + BORDA) / PASSO))) return [[A.x, A.z], [B.x, B.z]];
  const custo = new Array(N * N).fill(Infinity), de = new Array(N * N).fill(-1), aberto = new Set<number>(); for (const k of pontas(A)) { custo[k] = dist(A, k); aberto.add(k); }
  while (aberto.size) { let m = -1; for (const k of aberto) if (m < 0 || custo[k] < custo[m]) m = k; aberto.delete(m); const i = m % N, j = (m / N) | 0; for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { if (a < 0 || b < 0 || a >= N || b >= N) continue; const q = a + b * N; if (custo[m] + PASSO < custo[q] - 1e-6) { custo[q] = custo[m] + PASSO; de[q] = m; aberto.add(q); } } }
  let fim = -1, melhor = Infinity; for (const k of pontas(B)) { const c = custo[k] + dist(B, k); if (c < melhor) { melhor = c; fim = k; } } const r: [number, number][] = [[B.x, B.z]]; for (let k = fim; k >= 0; k = de[k]) r.unshift(no(k)); r.unshift([A.x, A.z]); return r;
}
export const tamanho = (r: [number, number][]) => r.reduce((s, p, i) => (i ? s + Math.abs(p[0] - r[i - 1][0]) + Math.abs(p[1] - r[i - 1][1]) : 0), 0);

/** sorteio com semente: a cidade é sempre a mesma */
export function sorteio(semente: number) { let s = semente; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
