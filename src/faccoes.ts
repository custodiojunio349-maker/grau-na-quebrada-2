/**
 * As quatro facções da Vila Jacarandá, todas inventadas. Cada favela é de uma.
 * O `id` é o que fica salvo; quando o jogo for online, é ele que vai dizer de que lado cada jogador está.
 */
export type IdFaccao = 'pipeiros' | 'corujoes' | 'ferrugem' | 'espumas';
export type Chefe = 'tico' | 'coruja' | 'parafuso' | 'clara';
export interface Faccao { id: IdFaccao; nome: string; favela: string; chefe: Chefe; cor: string; vantagem: string }
export const FACCOES: Faccao[] = [
  { id: 'pipeiros', nome: 'Os Pipeiros', favela: 'Favela da Pipa', chefe: 'tico', cor: '#ff9d3c', vantagem: 'Ferramentas com 15% de desconto.' },
  { id: 'corujoes', nome: 'Os Corujões', favela: 'Favela da Lua', chefe: 'coruja', cor: '#b9a6ff', vantagem: 'Armas e balas com 15% de desconto.' },
  { id: 'ferrugem', nome: 'Os Ferrugem', favela: 'Favela da Ferrugem', chefe: 'parafuso', cor: '#ff6b4a', vantagem: 'O desmanche paga 15% a mais.' },
  { id: 'espumas', nome: 'Os Espumas', favela: 'Favela da Espuma', chefe: 'clara', cor: '#7fd8ff', vantagem: 'A taxa da lavagem cai de 20% pra 10%.' },
];
/** quanto custa sair de uma e entrar em outra (a primeira é de graça) */
export const TROCA = 10000;
export const faccaoDe = (c: Chefe) => FACCOES.find(f => f.chefe === c)!;
export const faccao = (id: IdFaccao | null) => FACCOES.find(f => f.id === id) ?? null;
/** segundos que a Dona Clara leva pra lavar uma remessa */
export const TEMPO_LAVA = 45;
const redondo = (v: number) => Math.round(v / 10) * 10;
export const descontoDe = (c: Chefe, minha: IdFaccao | null) => (faccaoDe(c).id === minha ? .85 : 1);
/** quanto sai limpo de um tanto de dinheiro sujo */
export const lavado = (v: number, minha: IdFaccao | null) => Math.floor(v * (minha === 'espumas' ? .9 : .8));
export const comDesconto = (v: number, c: Chefe, minha: IdFaccao | null) => redondo(v * descontoDe(c, minha));
