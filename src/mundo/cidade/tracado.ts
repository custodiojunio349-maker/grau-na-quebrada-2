/** Planta de Belo Horizonte do jogo: a Vila Jacarandá (x até 240) e, seguindo a avenida, Centro, Savassi, Pampulha e Mangabeiras. Ruas, relevo, lugares e GPS. Só contas, sem desenho. */
const limita = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const suave = (t: number) => { t = limita(t, 0, 1); return t * t * (3 - 2 * t); };
export const LINHAS = [-240, -160, -80, 0, 80, 160, 240], N = LINHAS.length, PASSO = 80, BORDA = 240;
/** ruas que sobem: as 7 da Vila e mais 10 na direção do Centro. LESTE = última; DIVISA = onde acaba a Vila */
export const NX = 17, LINHAS_X = Array.from({ length: NX }, (_, i) => -BORDA + i * PASSO), LESTE = LINHAS_X[NX - 1], DIVISA = 6;
/** meia largura das ruas que sobem (x fixo) e das que cruzam (z fixo). z = 0 é a avenida; z = -240 é a Rua do Grau */
export const MEIO_X = [4, 4, 4, 4.6, 4, 4, 4, 4, 4, 6.4, 4, 4, 4, 4, 4, 4, 4], MEIO_Z = [6, 4, 4, 8.2, 4, 4, 4], AVENIDA = 3, RUA_DO_GRAU = 0, /** Avenida Amazonas, cruza a avenida na Praça Sete */ AMAZONAS = 9;
export const CALCADA = 2.4, GUIA = 0.14, CANTEIRO = 1.2, LIMITE = 249.5, LIMITE_X = LESTE + 9.5;
export const linha = (v: number) => limita(Math.round((v + BORDA) / PASSO), 0, N - 1), linhaX = (v: number) => limita(Math.round((v + BORDA) / PASSO), 0, NX - 1);
const coluna = (x: number) => limita(Math.floor((x + BORDA) / PASSO), 0, NX - 2), fileira = (z: number) => limita(Math.floor((z + BORDA) / PASSO), 0, N - 2);
/** quarteirões grandes, sem rua no meio: [coluna de, até, fileira de, até] */
export const GRANDES = { lagoa: [11, 13, 0, 1], estadio: [14, 15, 0, 1], parque: [10, 11, 2, 2], liberdade: [12, 12, 3, 4] } as const;
export type Grande = keyof typeof GRANDES;
const dentroDe = (g: readonly number[], i: number, j: number) => i >= g[0] && i <= g[1] && j >= g[2] && j <= g[3];
export const grandeEm = (i: number, j: number): Grande | null => (Object.keys(GRANDES) as Grande[]).find(k => dentroDe(GRANDES[k], i, j)) ?? null;
const mesmo = (a: Grande | null, b: Grande | null) => !!a && a === b;
const VER = Array.from({ length: NX }, (_, i) => Array.from({ length: N - 1 }, (_, j) => !mesmo(grandeEm(i - 1, j), grandeEm(i, j)))), HOR = Array.from({ length: N }, (_, j) => Array.from({ length: NX - 1 }, (_, i) => !mesmo(grandeEm(i, j - 1), grandeEm(i, j))));
/** existe rua entre este cruzamento e o próximo? sobe = rua i de j pra j+1; cruza = rua j de i pra i+1 */
export const temSobe = (i: number, j: number) => !!VER[i]?.[j], temCruza = (i: number, j: number) => !!HOR[j]?.[i];

/** o quanto cada lado sobe: a Vila é morro, o Centro e a Savassi são quase planos e as Mangabeiras sobem de novo, no pé da serra */
const BEIRA = 0.68 + 0.32 * Math.cos(196 / 88), morro = (x: number) => x < 256 ? 0.68 + 0.32 * Math.cos((Math.max(x, -256) - 60) / 88) : BEIRA * (1 - suave((x - 256) / 170)) + 0.9 * suave((x - 800) / 180);
/** relevo: plano da avenida pra baixo; pra cima, três ladeiras com um degrau plano em cada cruzamento */
export function terreno(x: number, z: number) {
  if (z <= 14) return 0; z = Math.min(z, 250);
  return (8 * suave((z - 14) / 56) + 10 * suave((z - 90) / 60) + 10 * suave((z - 170) / 60)) * morro(x);
}
/** distância até o asfalto (negativa = em cima da rua) */
export function foraDaRua(x: number, z: number) {
  const i = linhaX(x), j = linha(z), dx = Math.abs(x - LINHAS_X[i]) - MEIO_X[i], dz = Math.abs(z - LINHAS[j]) - MEIO_Z[j]; let d = 99;
  /* o trecho onde o ponto está e o vizinho mais perto (só conta o que existe) */
  const k = fileira(z), k2 = j === k ? k - 1 : j, c = coluna(x), c2 = i === c ? c - 1 : i;
  for (const q of [k, k2]) if (temSobe(i, q)) d = Math.min(d, Math.max(dx, LINHAS[q] - MEIO_Z[q] - z, z - LINHAS[q + 1] - MEIO_Z[q + 1]));
  for (const q of [c, c2]) if (temCruza(q, j)) d = Math.min(d, Math.max(dz, LINHAS_X[q] - MEIO_X[q] - x, x - LINHAS_X[q + 1] - MEIO_X[q + 1])); return d;
}
/** lombadas: em qual rua, em que ponto dela */
export const LOMBADAS: { sobe: boolean; l: number; p: number }[] = [{ sobe: true, l: 1, p: -120 }, { sobe: true, l: 5, p: -120 }, { sobe: false, l: 2, p: -120 }, { sobe: false, l: 2, p: 120 }, { sobe: false, l: 4, p: -40 }, { sobe: false, l: 5, p: 120 }, { sobe: true, l: 3, p: -200 }, { sobe: false, l: 1, p: 40 }, { sobe: true, l: 14, p: -200 }, { sobe: true, l: 11, p: -130 }, { sobe: false, l: 5, p: 680 }, { sobe: false, l: 4, p: 920 }];
const ALTA = 0.085, LARGA = 1.0;
/** Viaduto Santa Tereza: a pista da rua i sobe e desce entre dois cruzamentos */
export const VIADUTO = { i: 10, x: LINHAS_X[10], z: -120, meio: 36, alto: 4.6 };
export const lombo = (z: number) => VIADUTO.alto * suave((1 - Math.abs(z - VIADUTO.z) / VIADUTO.meio) * 1.5);
export function altura(x: number, z: number) {
  let h = terreno(x, z); const d = foraDaRua(x, z);
  if (Math.abs(x - VIADUTO.x) < 4.3 && Math.abs(z - VIADUTO.z) < VIADUTO.meio) return h + lombo(z);
  if (d > 0) return h + GUIA * Math.min(1, d / 0.24);
  if (z > -CANTEIRO && z < CANTEIRO) { const i = linhaX(x), e = Math.min(Math.abs(x - LINHAS_X[i]) - MEIO_X[i] - 5, CANTEIRO - Math.abs(z)); if (e > 0) h += GUIA * Math.min(1, e / 0.24); return h; }
  for (const l of LOMBADAS) { const q = l.sobe ? Math.abs(z - l.p) : Math.abs(x - l.p); if (q < LARGA && Math.abs((l.sobe ? x : z) - LINHAS_X[l.l]) < 6) return h + ALTA * 0.5 * (1 + Math.cos((q / LARGA) * Math.PI)); } return h;
}
/** área de construir de cada quarteirão, já sem a calçada */
export const quarteirao = (i: number, j: number) => ({ x0: LINHAS_X[i] + MEIO_X[i] + CALCADA, x1: LINHAS_X[i + 1] - MEIO_X[i + 1] - CALCADA, z0: LINHAS[j] + MEIO_Z[j] + CALCADA, z1: LINHAS[j + 1] - MEIO_Z[j + 1] - CALCADA });
export const area = (g: Grande) => { const [a, b, c, d] = GRANDES[g], p = quarteirao(a, c), q = quarteirao(b, d); return { x0: p.x0, x1: q.x1, z0: p.z0, z1: q.z1 }; };
/** um quarteirão só, com construção própria */
export const MERCADO = [7, 3], ESTACAO = [9, 1], TRILHOS = [10, 1], PAPA = [15, 5];
/** águas: centro, raios e quanto a margem ondula. Usado pelo desenho, pela parede e pelo mapa */
export const AGUAS = [{ x: 760, z: -163, rx: 84, rz: 42, onda: .13, n: 3, f: 2.1 }, { x: 668, z: -42, rx: 24, rz: 13, onda: .16, n: 2, f: .6 }];
export const margem = (w: (typeof AGUAS)[number], t: number) => { const k = 1 + w.onda * Math.sin(w.n * t + w.f) + w.onda * .5 * Math.sin((w.n + 2) * t + 1); return [w.x + Math.cos(t) * w.rx * k, w.z + Math.sin(t) * w.rz * k] as [number, number]; };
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
export const CAIXINHAS = CX.map(([sobe, l, lado, p]) => { const c = LINHAS_X[l] + lado * ((sobe ? MEIO_X : MEIO_Z)[l] + CALCADA - .42); return { x: sobe ? c : p, z: sobe ? p : c, rumo: sobe ? (lado > 0 ? -Math.PI / 2 : Math.PI / 2) : lado > 0 ? Math.PI : 0 }; });
const eh = (q: number[], i: number, j: number) => q[0] === i && q[1] === j;
/** gramados dos parques e praças do Centro pra lá; os caminhos ficam de fora */
function gramaBH(x: number, z: number, i: number, j: number) {
  const g = grandeEm(i, j); if (g === 'parque') return Math.abs(z + 42) > 2.6 && Math.abs(x - 600) > 2.6 && Math.abs(x - 703) > 2.6 || Math.hypot((x - 668) / 30, (z + 42) / 19) < 1;
  if (g === 'lagoa') { const w = AGUAS[0], t = Math.atan2((z - w.z) / w.rz, (x - w.x) / w.rx), [mx, mz] = margem(w, t), d = Math.hypot(x - mx, z - mz); return d < 3 || d > 9; }
  if (g === 'liberdade') return Math.abs(x - 760) > 7.5 && z < 118 && Math.abs(z - 64) > 4; if (g === 'estadio') return Math.hypot((x - 960) / 42, (z + 160) / 33) < 1; return eh(PAPA, i, j) && Math.abs(x - 1000) > 6;
}
export function grama(x: number, z: number) { const i = Math.floor((x + BORDA) / PASSO), j = Math.floor((z + BORDA) / PASSO); if (foraDaRua(x, z) < CALCADA) return false; if (i >= DIVISA) return gramaBH(x, z, i, j); return eh(PRACA, i, j) ? Math.abs(x - 40) > 5 && Math.abs(z + 44) > 5 && Math.hypot(x - 40, z + 44) > 13 : eh(CAMPO, i, j) || eh(MIRANTE, i, j) && z > 196; }

export interface Lugar { nome: string; x: number; z: number; cor: string; letra: string }
export const LUGARES: Lugar[] = [
  { nome: 'Garagem do Nando', x: -3.1, z: -67.8, cor: '#c9a2ff', letra: 'G' },
  { nome: 'Praça do Jacarandá', x: 40, z: -6.3, cor: '#7ed67a', letra: 'P' }, { nome: 'Posto Jacarandá', x: -120, z: -6.3, cor: '#ffd23f', letra: 'T' }, { nome: 'Oficina do Gil', x: 121, z: -6.3, cor: '#ff8a4a', letra: 'O' },
  { nome: 'Rua do Grau', x: -60, z: -240, cor: '#ff5a4d', letra: 'R' }, { nome: 'Campinho', x: -200, z: -158, cor: '#d9a066', letra: 'C' }, { nome: 'Mirante', x: 40, z: 238, cor: '#8fc7ff', letra: 'M' }, { nome: 'Padaria Pão da Vila', x: -50, z: 7, cor: '#f2b6d0', letra: 'B' },
  { nome: 'Papelaria Arco-Íris', x: -14, z: -7, cor: '#5fc7ff', letra: 'A' }, { nome: 'Móveis Luzia', x: -149, z: 7, cor: '#e3b93a', letra: 'L' },
  { nome: 'Favela da Pipa', x: -120, z: 120.2, cor: '#ff9d3c', letra: 'F' }, { nome: 'Favela da Lua', x: 120, z: 200.2, cor: '#b9a6ff', letra: 'U' }, { nome: 'Galpão do Leilão', x: 200, z: -83.6, cor: '#9fb0bd', letra: 'X' }, { nome: 'Banco da Vila', x: 200, z: -7, cor: '#7dffb0', letra: '$' }, { nome: 'Ponto do Davi', x: 77.6, z: -40, cor: '#b6ff5c', letra: 'D' }, { nome: 'Favela da Ferrugem', x: 200, z: 120.2, cor: '#ff6b4a', letra: 'D' }, { nome: 'Favela da Espuma', x: -200, z: 200.2, cor: '#7fd8ff', letra: 'E' },
  { nome: 'Praça Sete', x: 480, z: 5, cor: '#ffd9a0', letra: '7' }, { nome: 'Mercado Central', x: 360, z: 6.6, cor: '#ffb84d', letra: 'M' }, { nome: 'Praça da Estação', x: 521, z: -84.6, cor: '#ffe27a', letra: 'E' }, { nome: 'Viaduto Santa Tereza', x: 558, z: -87, cor: '#c9ccd0', letra: 'V' },
  { nome: 'Parque Municipal', x: 640, z: -6.6, cor: '#7ed67a', letra: 'P' }, { nome: 'Praça da Liberdade', x: 760, z: 6.6, cor: '#9ddf9a', letra: 'L' }, { nome: 'Savassi', x: 640, z: 82, cor: '#f2b6d0', letra: 'S' }, { nome: 'Igrejinha da Pampulha', x: 760, z: -83, cor: '#7fd8ff', letra: 'I' }, { nome: 'Lagoa da Pampulha', x: 700, z: -237, cor: '#4fc0ee', letra: 'A' }, { nome: 'Mineirão', x: 960, z: -83, cor: '#d9dde2', letra: 'F' }, { nome: 'Praça do Papa', x: 1000, z: 163, cor: '#ffffff', letra: 'P' },
];
/** bairro de um ponto do mapa */
export const bairro = (x: number, z: number) => x < 244 ? 'Vila Jacarandá' : z < -84 && x > 636 ? 'Pampulha' : x < 636 || z < 84 && x < 720 ? 'Centro' : x > 876 ? 'Mangabeiras' : 'Savassi';

interface NaRua { x: number; z: number; sobe: boolean; /** trecho: cruzamento de baixo e o seguinte */ i: number; j: number }
/** ponto do eixo de rua mais perto */
export function naRua(x: number, z: number): NaRua {
  let r: NaRua | null = null, m = Infinity; const testa = (sobe: boolean, i: number, j: number) => { if (!(sobe ? temSobe(i, j) : temCruza(i, j))) return; const px = sobe ? LINHAS_X[i] : limita(x, LINHAS_X[i], LINHAS_X[i + 1]), pz = sobe ? limita(z, LINHAS[j], LINHAS[j + 1]) : LINHAS[j], d = Math.hypot(px - x, pz - z); if (d < m - 1e-9) { m = d; r = { x: px, z: pz, sobe, i, j }; } };
  const c = coluna(x), f = fileira(z); for (let e = 1; !r || e < 3; e++) for (let i = Math.max(0, c - e); i <= Math.min(NX - 1, c + 1 + e); i++) for (let j = Math.max(0, f - e); j <= Math.min(N - 1, f + 1 + e); j++) { testa(false, i, j); testa(true, i, j); } return r!;
}
/** menor caminho pelas ruas: lista de pontos do começo ao fim */
export function rota(x0: number, z0: number, x1: number, z1: number): [number, number][] {
  const A = naRua(x0, z0), B = naRua(x1, z1), pontas = (p: NaRua) => [p.i + p.j * NX, p.sobe ? p.i + (p.j + 1) * NX : p.i + 1 + p.j * NX], no = (k: number): [number, number] => [LINHAS_X[k % NX], LINHAS[(k / NX) | 0]], dist = (a: { x: number; z: number }, k: number) => Math.abs(a.x - no(k)[0]) + Math.abs(a.z - no(k)[1]);
  if (A.sobe === B.sobe && A.i === B.i && A.j === B.j) return [[A.x, A.z], [B.x, B.z]];
  const custo = new Array(NX * N).fill(Infinity), de = new Array(NX * N).fill(-1), aberto = new Set<number>(); for (const k of pontas(A)) { custo[k] = dist(A, k); aberto.add(k); }
  while (aberto.size) { let m = -1; for (const k of aberto) if (m < 0 || custo[k] < custo[m]) m = k; aberto.delete(m); const i = m % NX, j = (m / NX) | 0; for (const [a, b, ok] of [[i + 1, j, temCruza(i, j)], [i - 1, j, temCruza(i - 1, j)], [i, j + 1, temSobe(i, j)], [i, j - 1, temSobe(i, j - 1)]] as [number, number, boolean][]) { if (!ok) continue; const q = a + b * NX; if (custo[m] + PASSO < custo[q] - 1e-6) { custo[q] = custo[m] + PASSO; de[q] = m; aberto.add(q); } } }
  let fim = -1, melhor = Infinity; for (const k of pontas(B)) { const c = custo[k] + dist(B, k); if (c < melhor) { melhor = c; fim = k; } } const r: [number, number][] = [[B.x, B.z]]; for (let k = fim; k >= 0; k = de[k]) r.unshift(no(k)); r.unshift([A.x, A.z]); return r;
}
export const tamanho = (r: [number, number][]) => r.reduce((s, p, i) => (i ? s + Math.abs(p[0] - r[i - 1][0]) + Math.abs(p[1] - r[i - 1][1]) : 0), 0);

/** sorteio com semente: a cidade é sempre a mesma */
export function sorteio(semente: number) { let s = semente; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
