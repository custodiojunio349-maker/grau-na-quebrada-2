/** Escolhas do jogador, guardadas no aparelho. */
export interface Ajustes { qualidade: 'leve' | 'medio' | 'alto'; ajuda: 'auto' | 'controle' | 'manual'; direcao: 'calma' | 'normal' | 'rapida'; som: 'mudo' | 'baixo' | 'alto'; radio: 'nao' | 'laje' | 'estrada' | 'varanda'; musica: 'baixa' | 'media' | 'alta'; vibra: 'nao' | 'sim'; vozes: 'nao' | 'sim'; hora: 'passa' | 'manha' | 'tarde' | 'noite'; chuva: 'muda' | 'nao' | 'sim'; camera: number; /** abertura da câmera, em graus */ fov: number }
const CHAVE = 'grau-na-quebrada-ajustes';
const PADRAO: Ajustes = { qualidade: 'medio', ajuda: 'controle', direcao: 'normal', som: 'alto', radio: 'laje', musica: 'media', vibra: 'sim', vozes: 'sim', hora: 'passa', chuva: 'muda', camera: 0, fov: 60 };
export const FOV = { min: 40, max: 110, passo: 5, normal: 60 };
export const QUALIDADE = { leve: { nitidez: 1, sombra: 0, mato: false, carros: 14, gente: 18 }, medio: { nitidez: 1.5, sombra: 1024, mato: true, carros: 24, gente: 36 }, alto: { nitidez: 2, sombra: 2048, mato: true, carros: 32, gente: 50 } };
export const SENSIBILIDADE = { calma: 0.72, normal: 1, rapida: 1.35 };
export const VOLUME = { mudo: 0, baixo: 0.28, alto: 0.7 };
export const VOLUME_MUSICA = { baixa: .28, media: .6, alta: 1.1 };

type Chave = Exclude<keyof Ajustes, 'camera' | 'fov'>;
export const OPCOES: { chave: Chave; nome: string; dica: string; itens: [string, string][] }[] = [
  { chave: 'ajuda', nome: 'Grau', dica: 'Controlado: o botão levanta e você segura no verde com o freio, senão cai. Automático: não cai. Manual: sem ajuda nenhuma, o gás também é com você.', itens: [['auto', 'Automático'], ['controle', 'Controlado'], ['manual', 'Manual']] },
  { chave: 'direcao', nome: 'Direção', dica: 'Quanto a moto vira quando você segura a setinha.', itens: [['calma', 'Calma'], ['normal', 'Normal'], ['rapida', 'Rápida']] },
  { chave: 'qualidade', nome: 'Gráficos', dica: 'Se o jogo travar, use o leve.', itens: [['leve', 'Leve'], ['medio', 'Médio'], ['alto', 'Alto']] },
  { chave: 'hora', nome: 'Hora do dia', dica: 'Só na cidade. Um dia inteiro passa em 14 minutos.', itens: [['passa', 'Passa'], ['manha', 'Manhã'], ['tarde', 'Tarde'], ['noite', 'Noite']] },
  { chave: 'chuva', nome: 'Chuva', dica: 'Só na cidade. Com chuva o pneu escorrega mais.', itens: [['muda', 'Às vezes'], ['nao', 'Nunca'], ['sim', 'Sempre']] },
  { chave: 'som', nome: 'Som do jogo', dica: 'Motor, trânsito, chuva e o resto. A rádio é separada.', itens: [['mudo', 'Mudo'], ['baixo', 'Baixo'], ['alto', 'Alto']] },
  { chave: 'vozes', nome: 'Vozes', dica: 'Os personagens falam nas conversas.', itens: [['nao', 'Não'], ['sim', 'Sim']] },
  { chave: 'radio', nome: 'Rádio', dica: 'Músicas do próprio jogo: batidão na Laje, sintetizador na Estrada, violão na Varanda.', itens: [['nao', 'Desligada'], ['laje', 'Laje'], ['estrada', 'Estrada'], ['varanda', 'Varanda']] },
  { chave: 'musica', nome: 'Volume da rádio', dica: '', itens: [['baixa', 'Baixo'], ['media', 'Médio'], ['alta', 'Alto']] },
  { chave: 'vibra', nome: 'Vibrar na queda', dica: '', itens: [['nao', 'Não'], ['sim', 'Sim']] },
];
export function carrega(): Ajustes {
  const a = { ...PADRAO };
  try { const g = JSON.parse(localStorage.getItem(CHAVE) || '{}'); for (const o of OPCOES) if (o.itens.some(i => i[0] === g[o.chave])) (a as any)[o.chave] = g[o.chave]; if (g.v !== 3) a.ajuda = PADRAO.ajuda; /* quem já jogava passa pro grau controlado uma vez */ if ([0, 1, 2, 3].includes(g.camera)) a.camera = g.camera; if (typeof g.fov === 'number' && g.fov >= FOV.min && g.fov <= FOV.max) a.fov = Math.round(g.fov / FOV.passo) * FOV.passo; } catch { /* sem armazenamento: usa o padrão */ }
  return a;
}
export function guarda(a: Ajustes) { try { localStorage.setItem(CHAVE, JSON.stringify({ ...a, v: 3 })); } catch { /* sem armazenamento */ } }
