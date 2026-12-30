import { FACCOES, type Chefe } from './faccoes';
import { MISSOES, type Quem } from './missoes';

/** Tudo que os personagens falam fora das missões. Mudou uma frase aqui (ou em missoes.ts)? Rode ferramentas/vozes.py pra gravar a voz de novo. */
export type Balcao = Chefe | 'davi';
export const DIZ = {
  tico: { ola: 'Fala baixo. Aqui tem de tudo pra abrir moto, e eu compro o que você trouxer.', ferramenta: 'Boa compra. Se perguntarem, você achou na rua.', vende: 'Negócio fechado. O menino já trouxe a sua de volta.', documento: 'Documento novinho. Agora ela é sua de verdade.' },
  coruja: { ola: 'Mercadoria cara, sem fiado. Quem aponta não precisa pedir duas vezes.', arma: 'É sua. Desça da moto pra usar, e olha a patrulha.', balas: 'Munição na mão.' },
  parafuso: { ola: 'Moto, carro, tanto faz: entrou aqui, vira peça. Pago na hora, em dinheiro sujo.' },
  clara: { ola: 'Dinheiro sujo? Deixa na máquina que sai cheiroso. Fico só com a minha parte.', lava: 'Tá batendo. Pode ir dar uma volta que eu aviso.', pronto: 'Prontinho, saiu limpo. Já está na sua conta.' },
  davi: {
    ola: 'E aí, parceiro! Eu sou o Davi. Tenho cliente esperando moto, e você tem cara de quem sabe buscar.', volta: 'Voltou na hora certa. Chegou encomenda nova aqui.', trouxe: 'Que beleza! Chegou a moto. Vamos fazer negócio.', cade: 'E a minha encomenda, cadê? O cliente já me ligou duas vezes.', outra: 'Sem problema. Que tal essa aqui, então?',
    aceita: 'Fechou! Marquei no seu mapa. Traz ela inteira, hein?', micha: 'Fechou! Está sem micha? Toma essa, é por minha conta. Marquei no seu mapa.', paga: 'Trabalho bonito! Vinte por cento, como combinado. Quer outra?', avulsa: 'Essa eu não pedi, mas eu compro. Vinte por cento, na sua mão.', desiste: 'Tudo bem, deixa quieto. Quando quiser, é só voltar.', policia: 'Tá maluco? Você trouxe a patrulha junto! Despista e depois volta.', sem: 'Hoje está parado. Volta daqui a pouco que eu arrumo coisa.',
  },
} as const;
export const bemVindo = (c: Chefe) => `Bem-vindo. Agora você é d${FACCOES.find(f => f.chefe === c)!.nome.replace(/^O/, 'o')}.`;
export const tentaDeNovo = (motivo: string) => motivo + ' Quer tentar de novo daqui?';
/** nome da gravação de uma fala */
export function chaveVoz(t: string) { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
/** todas as falas do jogo, com quem fala */
export function todasAsFalas(): [Quem, string][] {
  const l: [Quem, string][] = []; for (const m of MISSOES) { for (const p of m.passos) { if (p.t === 'fala') l.push(...p.f); if (p.t === 'foge') l.push([m.quem, tentaDeNovo('A patrulha te pegou.')]); } if (m.passos.some(p => 'tempo' in p && p.tempo)) l.push([m.quem, tentaDeNovo('O tempo acabou.')]); }
  for (const [q, f] of Object.entries(DIZ)) for (const t of Object.values(f)) l.push([q as Quem, t]); for (const f of FACCOES) l.push([f.chefe, bemVindo(f.chefe)]); return l;
}
