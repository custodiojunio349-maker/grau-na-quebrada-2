import type { NomeMoto } from './config/fisica';
import { MODELOS, ORDEM } from './config/loja';
import { BANCO, BOCAS, CAIXINHAS, COFRES, DIVISA, LINHAS, LINHAS_X, LUGARES, MEIO_X, MEIO_Z, N, NX, linhaX, temCruza, temSobe } from './mundo/cidade/tracado';

/** Regras do roubo de motos, das ferramentas e das armas. Só contas e preços: quem desenha é crime.ts e armas.ts. */
export type Ferramenta = 'micha' | 'alicate' | 'bloqueador' | 'c4' | 'super';
export type Arma = 'pistola' | 'escopeta' | 'fuzil';
/** maximo 1 = compra uma vez e é sua pra sempre; mais que isso gasta uma a cada uso */
export const FERRAMENTAS: Record<Ferramenta, { nome: string; preco: number; maximo: number; dica: string }> = {
  micha: { nome: 'Micha', preco: 150, maximo: 10, dica: 'Abre qualquer moto parada. Gasta uma por roubo.' },
  alicate: { nome: 'Alicate', preco: 1200, maximo: 1, dica: 'Corta a corrente das motos médias e grandes. É seu pra sempre.' },
  bloqueador: { nome: 'Bloqueador de sinal', preco: 4000, maximo: 1, dica: 'Cala o rastreador das motos caras. É seu pra sempre.' },
  c4: { nome: 'Bomba C4', preco: 3000, maximo: 5, dica: 'Abre caixinhas, cofres de loja e o Galpão do Leilão. Gasta uma por explosão.' },
  super: { nome: 'Super C4', preco: 35000, maximo: 2, dica: 'Muito mais forte. É a única que abre o cofre do Banco da Vila.' },
};
/** dano: uma viatura aguenta 6. cada = segundos entre tiros */
export const ARMAS: Record<Arma, { nome: string; preco: number; dano: number; cada: number; alcance: number; balas: number; pacote: number; dica: string }> = {
  pistola: { nome: 'Pistola Faísca', preco: 60000, dano: 1, cada: .32, alcance: 45, balas: 60, pacote: 600, dica: 'Um tiro por vez. Para uma viatura com 6 tiros.' },
  escopeta: { nome: 'Escopeta Trovão', preco: 120000, dano: 3, cada: .9, alcance: 24, balas: 30, pacote: 900, dica: 'Só de perto. Para uma viatura com 2 tiros.' },
  fuzil: { nome: 'Fuzil Relâmpago', preco: 250000, dano: 1.2, cada: .11, alcance: 75, balas: 120, pacote: 2000, dica: 'Segure pra atirar sem parar. Alcança longe.' },
};
export const VIDA_VIATURA = 6, SEM_ARMA = .35;
export const LISTA_F = Object.keys(FERRAMENTAS) as Ferramenta[], LISTA_A = Object.keys(ARMAS) as Arma[];
export type Mochila = Record<Ferramenta, number>;
export const mochilaVazia = (): Mochila => ({ micha: 0, alicate: 0, bloqueador: 0, c4: 0, super: 0 });

/** 1 = só a trava da chave; 2 = tem corrente; 3 = corrente e rastreador */
export const tranca = (n: NomeMoto): 1 | 2 | 3 => (MODELOS[n].preco < 10000 ? 1 : MODELOS[n].preco < 35000 ? 2 : 3);
/** a primeira ferramenta que falta pra abrir esta moto (o bloqueador não é obrigatório) */
export const falta = (n: NomeMoto, m: Mochila): Ferramenta | null => (!m.micha ? 'micha' : tranca(n) > 1 && !m.alicate ? 'alicate' : null);
export const demora = (n: NomeMoto) => [0, 3, 4.5, 6][tranca(n)];
const redondo = (v: number) => Math.round(v / 50) * 50; /** quanto a moto vale (as mais simples valem pelo menos 1.500) */ export const valor = (n: NomeMoto) => Math.max(1500, MODELOS[n].preco);
/** quanto o Tico paga na moto roubada, e quanto cobra pra pôr no seu nome */
export const pagaNoTico = (n: NomeMoto) => redondo(valor(n) * .3), documento = (n: NomeMoto) => redondo(valor(n) * .4);

/** o que dá pra explodir: quanto tem dentro, em quantos malotes, segundos até encher de novo e o nível de procurado */
export type TipoAlvo = 'caixa' | 'cofre' | 'banco';
export const ALVOS: Record<TipoAlvo, { bomba: 'c4' | 'super'; de: number; ate: number; malotes: number; volta: number; nivel: number; alcance: number; txt: string }> = {
  caixa: { bomba: 'c4', de: 4000, ate: 7000, malotes: 1, volta: 240, nivel: 1, alcance: 1.9, txt: 'EXPLODIR CAIXINHA' },
  cofre: { bomba: 'c4', de: 12000, ate: 20000, malotes: 2, volta: 600, nivel: 2, alcance: 1.9, txt: 'EXPLODIR COFRE' },
  banco: { bomba: 'super', de: 150000, ate: 200000, malotes: 6, volta: 1500, nivel: 3, alcance: 2.8, txt: 'EXPLODIR O BANCO' },
};
/** divide o que tem no cofre em malotes, em notas de 50 */
export function sorteiaPremio(t: TipoAlvo, rnd: () => number) { const a = ALVOS[t]; return Array.from({ length: a.malotes }, () => redondo((a.de + rnd() * (a.ate - a.de)) / a.malotes)); }
export const IDS = [...CAIXINHAS.map((_, i) => 'caixa' + i), ...COFRES.map((_, i) => 'cofre' + i), 'banco'];
export const tipoDe = (id: string) => id.replace(/\d+$/, '') as TipoAlvo;
const FRENTES = [...CAIXINHAS, ...COFRES, BANCO];

/** o Davi paga 20% do que a moto vale, em dinheiro limpo */
export const pagaODavi = (n: NomeMoto) => Math.round(valor(n) * .2);

/** desmanche do Parafuso: paga mais que o Tico, mas em dinheiro sujo */
export const pagaDesmanche = (n: NomeMoto) => redondo(valor(n) * .45);
/** hatch, sedã, picape, perua e baú */
export const CARROS = [{ nome: 'Hatch', valor: 2500 }, { nome: 'Sedã', valor: 3800 }, { nome: 'Picape', valor: 5000 }, { nome: 'Perua', valor: 3200 }, { nome: 'Caminhão baú', valor: 6500 }];

/** moto parada na calçada, com ou sem dono em cima, ou guardada no galpão */
export interface Vaga { nome: NomeMoto; x: number; z: number; rumo: number; gente: boolean; galpao: boolean }
export const DE_LUXO = ORDEM.filter(n => tranca(n) === 3);
const NA_RUA = ORDEM.filter(n => n !== 'gaviao');
/** modelo sorteado: as baratas aparecem mais */
export function sorteiaModelo(rnd: () => number): NomeMoto { const k = rnd(), t = k < .55 ? 1 : k < .87 ? 2 : 3, l = NA_RUA.filter(n => tranca(n) === t); return l[Math.floor(rnd() * l.length)]; }
/** acha um pedaço de calçada livre, longe dos lugares marcados, das outras vagas e de quem joga */
export function sorteiaVaga(rnd: () => number, gente: boolean, livre: (x: number, z: number) => boolean, outras: { x: number; z: number }[], longe: { x: number; z: number; d: number } | null): Vaga | null {
  for (let k = 0; k < 80; k++) {
    const sobe = rnd() < .5, i0 = longe ? Math.max(0, Math.min(NX - 7, linhaX(longe.x) - 3)) : 0, col = i0 + Math.floor(rnd() * (sobe ? 7 : DIVISA)), fil = Math.floor(rnd() * (sobe ? N - 1 : N)); if (!(sobe ? temSobe(col, fil) : temCruza(col, fil))) continue; const l = sobe ? col : fil, lado = l === 0 ? 1 : l === (sobe ? NX : N) - 1 ? -1 : rnd() < .5 ? 1 : -1, p = (sobe ? LINHAS[fil] : LINHAS_X[col]) + 18 + rnd() * 44, c = (sobe ? LINHAS_X : LINHAS)[l] + lado * ((sobe ? MEIO_X : MEIO_Z)[l] + .55), x = sobe ? c : p, z = sobe ? p : c, rumo = sobe ? (lado > 0 ? Math.PI : 0) : lado > 0 ? Math.PI / 2 : -Math.PI / 2;
    if (longe && Math.hypot(x - longe.x, z - longe.z) < longe.d || LUGARES.some(o => Math.hypot(o.x - x, o.z - z) < 13) || BOCAS.some(o => Math.hypot(o.x - x, o.z - z) < 9) || FRENTES.some(o => Math.hypot(o.x - x, o.z - z) < 7) || outras.some(o => Math.hypot(o.x - x, o.z - z) < 38)) continue;
    if ([-1, -.5, 0, .5, 1].some(d => !livre(x + Math.sin(rumo) * d, z + Math.cos(rumo) * d))) continue; return { nome: sorteiaModelo(rnd), x, z, rumo, gente, galpao: false };
  } return null;
}
