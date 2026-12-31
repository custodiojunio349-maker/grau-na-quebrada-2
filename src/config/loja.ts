import { MOTOS, type NomeMoto } from './fisica';
import type { Visual } from '../modelos/pecas';

/** Preços e peças. Para mudar o jogo inteiro de preço, mexa só neste arquivo. */
export const MODELOS: Record<NomeMoto, { preco: number; frase: string; cor: number; fator: number; tanque: number }> = {
  /* fator multiplica o preço das peças; tanque = preço de encher */
  sabia: { preco: 0, frase: 'Pequena e econômica. A primeira do Nando.', cor: 0x1b5fae, fator: .6, tanque: 24 },
  pardal: { preco: 2000, frase: 'A popular de todo bairro. Levinha, sobe fácil.', cor: 0xd01a2a, fator: .5, tanque: 20 },
  curio: { preco: 3500, frase: 'A de trabalhar e de passear. Vai bem em tudo.', cor: 0xb3121f, fator: .7, tanque: 26 },
  azulao: { preco: 4500, frase: 'A 160 nova, com rede elástica no bagageiro.', cor: 0x1b36c4, fator: .8, tanque: 26 },
  carcara: { preco: 6000, frase: 'Trilha leve, sobe e desce guia sem sofrer.', cor: 0xe0481a, fator: 1, tanque: 30 },
  siriema: { preco: 8500, frase: 'Alta e com bico. Não liga pra buraco.', cor: 0xcf141e, fator: 1.1, tanque: 32 },
  jaburu: { preco: 11000, frase: 'Malas de alumínio e estepe: pronta pra viagem.', cor: 0xc21326, fator: 1.1, tanque: 34 },
  tucano: { preco: 15000, frase: 'Muita força embaixo. A mais fácil de levantar.', cor: 0xf2b21c, fator: 1.3, tanque: 36 },
  garca: { preco: 18500, frase: 'Um cilindro só, enorme. Escape duplo e baú.', cor: 0xf1f1ef, fator: 1.4, tanque: 40 },
  cardeal: { preco: 23000, frase: 'Três cilindros e bolha alta. Estrada é com ela.', cor: 0xc4121f, fator: 1.5, tanque: 46 },
  harpia: { preco: 27000, frase: 'Quatro cilindros à mostra. Rápida e mansa.', cor: 0x15834c, fator: 1.6, tanque: 48 },
  albatroz: { preco: 31000, frase: 'Dois faróis redondos e motor de três cilindros.', cor: 0xf2f2f0, fator: 1.7, tanque: 52 },
  guara: { preco: 36000, frase: 'Nasceu pro rali: alta, forte e encara qualquer ladeira.', cor: 0xf2f3f4, fator: 1.8, tanque: 56 },
  condor: { preco: 41000, frase: 'Um cilindro pra cada lado, protetor de aço e fôlego pra dar a volta no mundo.', cor: 0xf1f2f3, fator: 2, tanque: 60 },
  arara: { preco: 45000, frase: 'Motor V4, rodas douradas. Viaja a 270.', cor: 0x7fb6d2, fator: 2.1, tanque: 60 },
  gaviao: { preco: 50000, frase: 'A mais cara da vila. Passa de 280 km/h.', cor: 0xf3f3f2, fator: 2.2, tanque: 60 },
};
export const ORDEM = Object.keys(MODELOS) as NomeMoto[];

export interface Pecas { cor: number; aro: number; escape: number; retro: number; motor: number; /** pintura livre do painel do dono: cor, cor da roda e acabamento (0 brilho, 1 metálica, 2 fosca) */ tinta?: number; tintaAro?: number; brilho?: number }
export type Categoria = 'cor' | 'aro' | 'escape' | 'retro' | 'motor';
export const ORIGINAL: Pecas = { cor: 0, aro: 0, escape: 0, retro: 0, motor: 0 };
/** o item 0 é sempre o original, de graça */
export const PECAS: { chave: Categoria; nome: string; dica: string; itens: { nome: string; preco: number; cor?: number }[] }[] = [
  { chave: 'cor', nome: 'Cor', dica: '', itens: [{ nome: 'Original', preco: 0 }, { nome: 'Vermelho', preco: 250, cor: 0xc4161c }, { nome: 'Azul', preco: 250, cor: 0x1746b8 }, { nome: 'Preto', preco: 250, cor: 0x15161a }, { nome: 'Branco', preco: 250, cor: 0xf0f0ee }, { nome: 'Amarelo', preco: 250, cor: 0xf4c40c }, { nome: 'Verde-limão', preco: 350, cor: 0x7fd018 }, { nome: 'Roxo', preco: 350, cor: 0x5e2a9e }, { nome: 'Rosa', preco: 350, cor: 0xe2388a }] },
  { chave: 'aro', nome: 'Rodas', dica: '', itens: [{ nome: 'Original', preco: 0 }, { nome: 'Preta', preco: 300, cor: 0x1a1b1f }, { nome: 'Dourada', preco: 450, cor: 0xc8961e }, { nome: 'Vermelha', preco: 350, cor: 0xb8141a }, { nome: 'Branca', preco: 350, cor: 0xe8e8e6 }, { nome: 'Azul', preco: 350, cor: 0x1c55c8 }] },
  { chave: 'escape', nome: 'Escapamento', dica: 'Muda o ronco e dá um pouco de força.', itens: [{ nome: 'Original', preco: 0 }, { nome: 'Esportivo', preco: 600 }, { nome: 'Direto', preco: 950 }] },
  { chave: 'retro', nome: 'Retrovisor', dica: 'Só muda o visual.', itens: [{ nome: 'Original', preco: 0 }, { nome: 'Pequeno', preco: 150 }, { nome: 'Sem', preco: 50 }] },
  { chave: 'motor', nome: 'Motor', dica: 'Mais arrancada e mais final. Levanta mais rápido.', itens: [{ nome: 'Original', preco: 0 }, { nome: 'Kit 1', preco: 800 }, { nome: 'Kit 2', preco: 1800 }, { nome: 'Kit 3', preco: 3500 }] },
];
export const peca = (c: Categoria) => PECAS.find(p => p.chave === c)!;
export const precoPeca = (n: NomeMoto, c: Categoria, i: number) => Math.round((peca(c).itens[i].preco * MODELOS[n].fator) / 10) * 10;
/** força do motor somando o kit e o escapamento */
export const forcaDas = (p: Pecas) => 1 + [0, .09, .18, .28][p.motor] + [0, .03, .05][p.escape];
/** como o escapamento muda o som */
export const SOM_ESCAPE = [{ volume: 1, agudo: 1, estalo: 0 }, { volume: 1.22, agudo: 1.25, estalo: .5 }, { volume: 1.5, agudo: 1.6, estalo: 1 }];
export const visualDe = (n: NomeMoto, p: Pecas): Visual => ({ cor: p.tinta ?? peca('cor').itens[p.cor].cor ?? MODELOS[n].cor, aro: p.tintaAro ?? peca('aro').itens[p.aro].cor ?? 0, brilho: p.brilho, escape: p.escape, retro: p.retro });
/** barras da ficha, de 0 a 1 */
export function ficha(n: NomeMoto, p: Pecas) { const m = MOTOS[n], f = forcaDas(p), r = m.motor.relacoes, roda = .345; const lim = (v: number) => Math.max(.06, Math.min(1, v)); const final = Math.min(Math.cbrt((m.motor.torque * f * m.motor.giroMaximo * .1047 * .86) / m.arrasto), (m.motor.trocaSobe / 9.549 / r[r.length - 1]) * roda * 1.04); return { kmh: final * 3.6, final: lim((final * 3.6) / 310), arrancada: lim(Math.sqrt((m.motor.torque * f * m.motor.giroMaximo) / (190 + m.peso)) / 84), leveza: lim(1 - (m.peso + 30) / 60) }; }

/** Dinheiro por pontos de manobra e tamanho do tanque em metros. */
export const PONTOS_POR_REAL = 20, METROS_POR_TANQUE = 9000;
