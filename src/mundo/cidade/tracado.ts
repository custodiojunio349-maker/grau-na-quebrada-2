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
export const GRANDES = { lagoa: [11, 13, 0, 1], estadio: [14, 15, 0, 1], parque: [10, 11, 2, 2], liberdade: [12, 12, 3, 4], /* favelas: cada uma é um morro de 4 quarteirões */ pipa: [0, 1, 4, 5], lua: [4, 5, 4, 5], ferrugem: [7, 8, 0, 1], espuma: [14, 15, 3, 4] } as const;
export type Grande = keyof typeof GRANDES;
const dentroDe = (g: readonly number[], i: number, j: number) => i >= g[0] && i <= g[1] && j >= g[2] && j <= g[3];
export const grandeEm = (i: number, j: number): Grande | null => (Object.keys(GRANDES) as Grande[]).find(k => dentroDe(GRANDES[k], i, j)) ?? null;
const mesmo = (a: Grande | null, b: Grande | null) => !!a && a === b;
const VER = Array.from({ length: NX }, (_, i) => Array.from({ length: N - 1 }, (_, j) => !mesmo(grandeEm(i - 1, j), grandeEm(i, j)))), HOR = Array.from({ length: N }, (_, j) => Array.from({ length: NX - 1 }, (_, i) => !mesmo(grandeEm(i, j - 1), grandeEm(i, j))));
/** existe rua entre este cruzamento e o próximo? sobe = rua i de j pra j+1; cruza = rua j de i pra i+1 */
export const temSobe = (i: number, j: number) => !!VER[i]?.[j], temCruza = (i: number, j: number) => !!HOR[j]?.[i];

/** o quanto cada lado sobe: a Vila é morro, o Centro e a Savassi são quase planos e as Mangabeiras sobem de novo, no pé da serra */
const BEIRA = 0.68 + 0.32 * Math.cos(196 / 88), morro = (x: number) => x < 256 ? 0.68 + 0.32 * Math.cos((Math.max(x, -256) - 60) / 88) : BEIRA * (1 - suave((x - 256) / 170)) + 0.9 * suave((x - 800) / 180);
/** relevo das ruas: plano da avenida pra baixo; pra cima, três ladeiras com um degrau plano em cada cruzamento */
function ladeira(x: number, z: number) {
  if (z <= 14) return 0; z = Math.min(z, 250);
  return (8 * suave((z - 14) / 56) + 10 * suave((z - 90) / 60) + 10 * suave((z - 170) / 60)) * morro(x);
}
/** relevo de verdade: a ladeira das ruas mais o morro de cada favela */
export function terreno(x: number, z: number) { const f = favelaEm(x, z); return f ? ladeira(x, z) + f.le(f.sobe, x, z) : ladeira(x, z); }
/** distância até o asfalto (negativa = em cima da rua) */
export function foraDaRua(x: number, z: number) {
  const i = linhaX(x), j = linha(z), dx = Math.abs(x - LINHAS_X[i]) - MEIO_X[i], dz = Math.abs(z - LINHAS[j]) - MEIO_Z[j]; let d = 99;
  /* o trecho onde o ponto está e o vizinho mais perto (só conta o que existe) */
  const k = fileira(z), k2 = j === k ? k - 1 : j, c = coluna(x), c2 = i === c ? c - 1 : i;
  for (const q of [k, k2]) if (temSobe(i, q)) d = Math.min(d, Math.max(dx, LINHAS[q] - MEIO_Z[q] - z, z - LINHAS[q + 1] - MEIO_Z[q + 1]));
  for (const q of [c, c2]) if (temCruza(q, j)) d = Math.min(d, Math.max(dz, LINHAS_X[q] - MEIO_X[q] - x, x - LINHAS_X[q + 1] - MEIO_X[q + 1])); return d;
}
/** lombadas: em qual rua, em que ponto dela */
export const LOMBADAS: { sobe: boolean; l: number; p: number }[] = [{ sobe: true, l: 1, p: -120 }, { sobe: true, l: 5, p: -120 }, { sobe: false, l: 2, p: -120 }, { sobe: false, l: 2, p: 120 }, { sobe: false, l: 4, p: -40 }, { sobe: false, l: 5, p: 40 }, { sobe: true, l: 3, p: -200 }, { sobe: false, l: 1, p: 40 }, { sobe: true, l: 14, p: -200 }, { sobe: true, l: 11, p: -130 }, { sobe: false, l: 5, p: 680 }, { sobe: false, l: 5, p: 840 }];
const ALTA = 0.085, LARGA = 1.0;
/** Viaduto Santa Tereza: a pista da rua i sobe e desce entre dois cruzamentos */
export const VIADUTO = { i: 10, x: LINHAS_X[10], z: -120, meio: 36, alto: 4.6 };
export const lombo = (z: number) => VIADUTO.alto * suave((1 - Math.abs(z - VIADUTO.z) / VIADUTO.meio) * 1.5);
export function altura(x: number, z: number) {
  let h = terreno(x, z); const d = foraDaRua(x, z);
  if (Math.abs(x - VIADUTO.x) < 4.3 && Math.abs(z - VIADUTO.z) < VIADUTO.meio) return h + lombo(z);
  if (d > 0) return h + GUIA * Math.min(1, d / (d < 1 && naBoca(x, z) ? .8 : 0.24));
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
/** meia largura da rua que sobe a favela, do largo (que fica no topo) e largura dos becos */
export const SUBIDA = 3.4, LARGO = { u0: -8.6, u1: 8, w: 14 }, BECOS = [[-99, -8.6, -2, 2], [15, 99, -8, -4], [40, 44, -99, -4], [-44, -40, -2, 99]] as const;
/** caminho da rua: u = pro lado, w = pra cima, contando do topo do morro. Entra, faz a curva, passa ao lado do largo e desce do outro lado */
const RUA = (m: number): [number, number][] => [[0, -m - 6], [0, -m], [0, -m + 9], [-12, -50.5], [-33, -46], [-45.5, -36.5], [-34, -26.8], [-10, -23.5], [7, -20], [11.5, -10], [11.5, 0], [11.5, 11], [16, 21.5], [29, 29], [36, 40], [28, 50.5], [14, 56], [12, 63], [12, m], [12, m + 6]];
export interface PontoDaRua { x: number; z: number; /** altura do asfalto acima da ladeira das ruas */ h: number; /** pra onde a rua vai */ rumo: number }
/** uma favela: um morro com a rua que sobe até o largo, os becos e a facção dona (veja faccoes.ts) */
export class Favela {
  x0: number; x1: number; z0: number; z1: number; cx: number; cz: number; meio: number; rua: PontoDaRua[] = []; topo: number; sobe: Float32Array; /** distância até o meio da rua */ perto: Float32Array; nx: number; nz: number;
  constructor(public nome: string, public g: Grande, public cor: string, /** +1 = a rua sobe pro lado +z */ public s: 1 | -1, alto: number) {
    const [a, b, c, d] = GRANDES[g], p = quarteirao(a, c), q = quarteirao(b, d); this.x0 = p.x0; this.x1 = q.x1; this.z0 = p.z0; this.z1 = q.z1; const cx = this.cx = (this.x0 + this.x1) / 2, cz = this.cz = (this.z0 + this.z1) / 2, m = this.meio = (this.z1 - this.z0) / 2, topo = this.topo = ladeira(cx, cz) + alto;
    /* curva macia pelos pontos, com um ponto a cada metro */ const C = RUA(m), P: [number, number][] = []; for (let i = 0; i < C.length - 1; i++) { const A = C[Math.max(0, i - 1)], B = C[i], D = C[i + 1], E = C[Math.min(C.length - 1, i + 2)], n = Math.ceil(Math.hypot(D[0] - B[0], D[1] - B[1])); for (let k = 0; k < n; k++) { const t = k / n, f = (j: 0 | 1) => .5 * (2 * B[j] + (D[j] - A[j]) * t + (2 * A[j] - 5 * B[j] + 4 * D[j] - E[j]) * t * t + (3 * B[j] - A[j] - 3 * D[j] + E[j]) * t ** 3); P.push([f(0), f(1)]); } } P.push(C[C.length - 1]);
    const onde = [0]; for (let i = 1; i < P.length; i++) onde.push(onde[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const acha = (w: number) => onde[P.findIndex(p => p[1] >= w)], s0 = acha(-m), s1 = acha(-13), s2 = acha(13), s3 = acha(m - .01), macio = (t: number) => { t = limita(t, 0, 1); const e = .16; return t < e ? t * t / (2 * e * (1 - e)) : t > 1 - e ? 1 - (1 - t) ** 2 / (2 * e * (1 - e)) : (t - e / 2) / (1 - e); }, chao = (w: number) => ladeira(cx, cz + s * w);
    P.forEach(([u, w], i) => { const S = onde[i], x = cx + u, z = cz + s * w, y = S < s2 ? chao(-m) + (topo - chao(-m)) * macio((S - s0) / (s1 - s0)) : topo + (chao(m) - topo) * macio((S - s2) / (s3 - s2)), A = P[Math.max(0, i - 1)], B = P[Math.min(P.length - 1, i + 1)]; this.rua.push({ x, z, h: y - ladeira(x, z), rumo: Math.atan2(B[0] - A[0], s * (B[1] - A[1])) }); });
    /* o morro numa grade de 1 metro: arredondado, plano no topo e cortado pra rua passar */ const nx = this.nx = Math.ceil(this.x1 - this.x0) + 1, nz = this.nz = Math.ceil(this.z1 - this.z0) + 1; this.perto = new Float32Array(nx * nz).fill(99); const alvo = new Float32Array(nx * nz); this.sobe = new Float32Array(nx * nz); const X = (i: number) => this.x0 + (this.x1 - this.x0) * i / (nx - 1), Z = (j: number) => this.z0 + (this.z1 - this.z0) * j / (nz - 1);
    for (const r of this.rua) { const i0 = Math.round((r.x - this.x0) / (this.x1 - this.x0) * (nx - 1)), j0 = Math.round((r.z - this.z0) / (this.z1 - this.z0) * (nz - 1)); for (let j = Math.max(0, j0 - 11); j <= Math.min(nz - 1, j0 + 11); j++) for (let i = Math.max(0, i0 - 11); i <= Math.min(nx - 1, i0 + 11); i++) { const q = Math.hypot(X(i) - r.x, Z(j) - r.z), k = j * nx + i; if (q < this.perto[k]) { this.perto[k] = q; alvo[k] = r.h; } } }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X(i), z = Z(j), k = j * nx + i, ex = Math.min(x - this.x0, this.x1 - x), ez = Math.min(z - this.z0, this.z1 - z), h = (topo - ladeira(x, z)) * suave(ex / 54) * suave(ez / 54), w = (1 - suave((this.perto[k] - SUBIDA - .5) / 7)) * Math.min(1, Math.min(ex, ez) / 2); this.sobe[k] = h + (alvo[k] - h) * w; }
    /* alisa os barrancos, sem mexer na rua */ for (let n = 0; n < 5; n++) { const v = this.sobe.slice(); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; if (this.perto[k] > SUBIDA + .8) this.sobe[k] = (v[k] * 2 + v[k - 1] + v[k + 1] + v[k - nx] + v[k + nx]) / 6; } }
  }
  dentro(x: number, z: number) { return x > this.x0 && x < this.x1 && z > this.z0 && z < this.z1; }
  /** lê a grade com os quatro pontos em volta */
  le(g: Float32Array, x: number, z: number) { const u = (x - this.x0) / (this.x1 - this.x0) * (this.nx - 1), v = (z - this.z0) / (this.z1 - this.z0) * (this.nz - 1), i = limita(Math.floor(u), 0, this.nx - 2), j = limita(Math.floor(v), 0, this.nz - 2), a = u - i, b = v - j, k = j * this.nx + i; return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + this.nx] * (1 - a) + g[k + this.nx + 1] * a) * b; }
  /** passagem livre: rua, largo ou beco. Devolve a folga até a parede (negativa = é lugar de casa) */
  livre(x: number, z: number) { const u = x - this.cx, w = this.s * (z - this.cz), cx = (a: number, b: number, c: number, d: number) => Math.min(u - a, b - u, w - c, d - w); let d = SUBIDA + 1.2 - this.le(this.perto, x, z); d = Math.max(d, cx(LARGO.u0, LARGO.u1 + 2, -LARGO.w, LARGO.w)); for (const b of BECOS) d = Math.max(d, cx(b[0], b[1], b[2], b[3])); return d; }
  /** ponto da rua mais perto */
  naRua(x: number, z: number) { let m = 1e9, k = 0; this.rua.forEach((p, i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < m) { m = d; k = i; } }); return k; }
}
/** as quatro ficam longe umas das outras: duas nas pontas da Vila, uma no Centro e uma no pé da serra */
export const FAVELAS = [new Favela('Favela da Pipa', 'pipa', '#ff9d3c', 1, 14), new Favela('Favela da Lua', 'lua', '#b9a6ff', 1, 12), new Favela('Favela da Ferrugem', 'ferrugem', '#ff6b4a', -1, 14.5), new Favela('Favela da Espuma', 'espuma', '#7fd8ff', 1, 13)];
export function favelaEm(x: number, z: number): Favela | null { if (FAVELAS) for (const f of FAVELAS) if (x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1) return f; return null; }
/** rampa na calçada, onde a rua da favela encontra a rua de baixo e a de cima */
export const BOCAS = FAVELAS.flatMap(f => [-1, 1].map(k => ({ f, x: f.cx + (k > 0 ? 12 : 0), z: f.cz + f.s * k * f.meio, rua: LINHAS[linha(f.cz + f.s * k * (f.meio + 5))], k })));
const naBoca = (x: number, z: number) => BOCAS.some(b => Math.abs(x - b.x) < SUBIDA + .2 && Math.abs(z - b.z) < 4);
/** onde o carro ou a moto fica enquanto é desmanchado */
export const ELEVADOR = { x: FAVELAS[2].cx, z: FAVELAS[2].cz + 5.5 };
/** beco do Davi: entra pela rua x = -80 e acaba num quintal fechado */
export const BECO_DAVI = { x0: LINHAS_X[2] + MEIO_X[2] + CALCADA, xq: -61, xf: -51.5, z: -42, meio: 2.2, zq: 4.6 };
/** o que a C4 abre. s = pra que lado da rua a frente olha (+1 = +z); w e d = largura e fundo da casa */
export const BANCO = { q: [5, 2], x: 200, z: -10.6, w: 18, d: 14 };
export const COFRES = [{ nome: 'Joalheria Estrela', q: [2, 1], x: -40, z: -86.4, s: 1, cor: 0x3b2f7a, claro: '#ffe9a0' }, { nome: 'Lotérica Pé Quente', q: [4, 0], x: 120, z: -166.4, s: 1, cor: 0x1f7a4a, claro: '#ffffff' }, { nome: 'Mercado da Nair', q: [1, 1], x: -120, z: -153.6, s: -1, cor: 0xb7352e, claro: '#ffe27a' }, { nome: 'Eletro Faísca', q: [0, 2], x: -212, z: -10.6, s: 1, cor: 0x274a86, claro: '#ffffff' }, { nome: 'Penhor do Beto', q: [5, 0], x: 200, z: -166.4, s: 1, cor: 0x7a4a1c, claro: '#ffe27a' }];
export const LARGURA_LOJA = 8;
/** caixinhas registradoras: rua que sobe ou que cruza, qual linha, qual calçada, em que ponto */
const CX: [boolean, number, 1 | -1, number][] = [[false, 3, 1, 28], [false, 3, 1, -105], [false, 3, -1, 150], [false, 2, 1, -30], [false, 2, 1, 110], [false, 1, 1, -52], [true, 2, 1, -35], [true, 4, 1, -108], [true, 3, -1, -190], [true, 1, 1, 40], [false, 4, 1, -60], [false, 5, -1, 70], [true, 4, -1, 110], [true, 3, 1, 185]];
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
  { nome: 'Favela da Pipa', x: FAVELAS[0].cx, z: FAVELAS[0].cz + .2, cor: '#ff9d3c', letra: 'F' }, { nome: 'Favela da Lua', x: FAVELAS[1].cx, z: FAVELAS[1].cz + .2, cor: '#b9a6ff', letra: 'U' }, { nome: 'Galpão do Leilão', x: 200, z: -83.6, cor: '#9fb0bd', letra: 'X' }, { nome: 'Banco da Vila', x: 200, z: -7, cor: '#7dffb0', letra: '$' }, { nome: 'Ponto do Davi', x: BECO_DAVI.xf - 3.4, z: BECO_DAVI.z, cor: '#b6ff5c', letra: 'D' }, { nome: 'Favela da Ferrugem', x: FAVELAS[2].cx, z: FAVELAS[2].cz + .2, cor: '#ff6b4a', letra: 'D' }, { nome: 'Favela da Espuma', x: FAVELAS[3].cx, z: FAVELAS[3].cz + .2, cor: '#7fd8ff', letra: 'E' },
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
/** caminho até a porta: pelas ruas e, se for o caso, pela rua que sobe a favela ou pelo beco */
export function rotaAte(x0: number, z0: number, x1: number, z1: number): [number, number][] {
  const A = favelaEm(x0, z0), B = favelaEm(x1, z1), pedaco = (f: Favela, i: number, j: number) => { const r: [number, number][] = [], d = i < j ? 1 : -1; for (let k = i; d > 0 ? k < j : k > j; k += d * 4) r.push([f.rua[k].x, f.rua[k].z]); r.push([f.rua[j].x, f.rua[j].z]); return r; };
  if (A && A === B) return [[x0, z0], ...pedaco(A, A.naRua(x0, z0), A.naRua(x1, z1)), [x1, z1]];
  const pontas = (f: Favela | null, x: number, z: number) => f ? BOCAS.filter(b => b.f === f).map(b => ({ x: b.x, z: b.rua, meio: pedaco(f, b.k < 0 ? 0 : f.rua.length - 1, f.naRua(x, z)) })) : [{ x, z, meio: [] as [number, number][] }]; let melhor: [number, number][] = [], m = Infinity;
  for (const a of pontas(A, x0, z0)) for (const b of pontas(B, x1, z1)) { const r: [number, number][] = [...a.meio.slice().reverse(), ...rota(a.x, a.z, b.x, b.z), ...b.meio], d = tamanho(r); if (d < m) { m = d; melhor = r; } }
  if (A) melhor.unshift([x0, z0]); const f = melhor[melhor.length - 1]; if (Math.hypot(f[0] - x1, f[1] - z1) > 9) melhor.push([x1, z1]); return melhor;
}
export const tamanho = (r: [number, number][]) => r.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) : 0), 0);

/** sorteio com semente: a cidade é sempre a mesma */
export function sorteio(semente: number) { let s = semente; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
