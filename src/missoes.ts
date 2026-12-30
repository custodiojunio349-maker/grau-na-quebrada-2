/** As três missões do Nando: história e regras. Só contas e textos; quem desenha é historia.ts. */
export type Quem = 'nando' | 'gil' | 'bia' | 'cida' | 'raimundo' | 'nogueira' | 'tico' | 'coruja' | 'parafuso' | 'clara' | 'davi';
export const GENTE: Record<Quem, { nome: string; cor: string }> = { nando: { nome: 'Nando', cor: '#ff7a2f' }, gil: { nome: 'Gil', cor: '#ff9d5c' }, bia: { nome: 'Bia', cor: '#ff6b8f' }, cida: { nome: 'Dona Cida', cor: '#f2b6d0' }, raimundo: { nome: 'Seu Raimundo', cor: '#8fc7ff' }, nogueira: { nome: 'Sargento Nogueira', cor: '#7fa8ff' }, tico: { nome: 'Tico', cor: '#ff9d3c' }, coruja: { nome: 'Coruja', cor: '#b9a6ff' }, parafuso: { nome: 'Parafuso', cor: '#ff6b4a' }, clara: { nome: 'Dona Clara', cor: '#7fd8ff' }, davi: { nome: 'Davi', cor: '#b6ff5c' } };
export type Passo =
  | { t: 'fala'; f: [Quem, string][]; noite?: boolean }
  | { t: 'ir'; x: number; z: number; nome: string; txt: string; tempo?: number }
  | { t: 'circuito'; p: [number, number][]; txt: string; tempo: number }
  | { t: 'grau'; seg: number; txt: string; tempo: number }
  | { t: 'pontos'; n: number; txt: string; tempo: number }
  | { t: 'foge'; nivel: number; txt: string };
export interface Historia { nome: string; quem: Quem; resumo: string; premio: number; passos: Passo[] }
const OFICINA = { x: 121, z: -6.3 }, GRAU = { x: -60, z: -240 };
export const MISSOES: Historia[] = [
  { nome: 'O cabo do Gil', quem: 'gil', resumo: 'Falta uma peça na oficina e o Gil precisa de alguém rápido.', premio: 300, passos: [
    { t: 'ir', ...OFICINA, nome: 'Oficina do Gil', txt: 'Fale com o Gil' },
    { t: 'fala', f: [['gil', 'Nando! Chegou na hora certa. A moto da Dona Cida está aberta na bancada e faltou o cabo do freio.'], ['nando', 'E quem tem esse cabo a essa hora?'], ['gil', 'A lojinha do posto, na outra ponta da avenida. Ela tem entrega às seis. Vai que eu seguro a peça aqui.']] },
    { t: 'ir', x: -120, z: -6.3, nome: 'Lojinha do Posto', txt: 'Pegue o cabo no posto' },
    { t: 'ir', ...OFICINA, nome: 'Oficina do Gil', txt: 'Leve o cabo pro Gil', tempo: 55 },
    { t: 'fala', f: [['gil', 'Já voltou? Eu nem lavei a mão ainda!'], ['gil', 'Agora fiquei curioso. Dizem que ninguém sobe daqui até o Mirante em um minuto. Topa?'], ['nando', 'Marca aí no relógio.']] },
    { t: 'circuito', p: [[80, 24], [80, 120], [80, 200], [40, 240]], txt: 'Suba até o Mirante', tempo: 60 },
    { t: 'fala', f: [['gil', 'Olhei daqui de baixo e vi você lá em cima. Que isso, Nando!'], ['gil', 'Toma o da peça e o da aposta. E fica de olho: a Bia da Rua do Grau andou perguntando de você.']] },
  ] },
  { nome: 'A dona da rua', quem: 'bia', resumo: 'A Bia manda na Rua do Grau e quer ver se você é tudo isso.', premio: 600, passos: [
    { t: 'ir', ...GRAU, nome: 'Rua do Grau', txt: 'Encontre a Bia' },
    { t: 'fala', f: [['bia', 'Então você é o Nando das entregas. O Gil fala de você como se fosse lenda.'], ['nando', 'O Gil exagera.'], ['bia', 'Vamos ver. Aqui a rua é fechada e a patrulha não implica. Segura um grau de 3 segundos sem cair.']] },
    { t: 'grau', seg: 3, txt: 'Segure um grau de 3 segundos', tempo: 90 },
    { t: 'fala', f: [['bia', 'Tá, sabe levantar. Mas grau sozinho qualquer um faz.'], ['bia', 'Emenda uma manobra na outra e passa de 250 pontos numa sequência só. A rua inteira está olhando.']] },
    { t: 'pontos', n: 250, txt: 'Faça 250 pontos numa sequência', tempo: 150 },
    { t: 'fala', f: [['bia', 'Escuta o barulho dessa torcida! Pode voltar quando quiser, a rua é sua também.'], ['bia', 'Aposta é aposta, está aqui a sua parte. Ah, a Dona Cida estava te procurando. Parecia sério.']] },
  ] },
  { nome: 'O remédio', quem: 'cida', resumo: 'É noite, o Seu Raimundo passou mal e a patrulha está na rua.', premio: 1000, passos: [
    { t: 'ir', x: -50, z: 7, nome: 'Padaria Pão da Vila', txt: 'Fale com a Dona Cida' },
    { t: 'fala', noite: true, f: [['cida', 'Nando, meu filho, ainda bem! O Seu Raimundo passou mal lá no Mirante e está sem o remédio da pressão.'], ['nando', 'Calma, Dona Cida. Onde está o remédio?'], ['cida', 'Separado na farmácia, no fim da avenida. Mas toma cuidado, teve racha hoje e a patrulha está parando toda moto.']] },
    { t: 'ir', x: -179, z: 7, nome: 'Farmácia Saúde Boa', txt: 'Pegue o remédio na farmácia' },
    { t: 'fala', f: [['nogueira', 'Moto parada na farmácia a essa hora? É o pessoal do racha! Atrás dele!'], ['nando', 'Agora não dá pra explicar. Primeiro o Seu Raimundo.']] },
    { t: 'foge', nivel: 2, txt: 'Despiste a patrulha' },
    { t: 'ir', x: 40, z: 238, nome: 'Mirante', txt: 'Leve o remédio ao Mirante', tempo: 110 },
    { t: 'fala', f: [['raimundo', 'Já estou respirando melhor. Você subiu esse morro inteiro por minha causa, menino?'], ['nogueira', 'Então era remédio. Por que não falou logo? Eu abria caminho pra você.'], ['nando', 'Na próxima eu paro, Sargento.'], ['nogueira', 'Na próxima eu escolto. E grau, só na Rua do Grau, hein?'], ['cida', 'A vila fez uma vaquinha pra você. E amanhã o pão é por minha conta.']] },
  ] },
];
export interface Info { x: number; z: number; v: number; pode: boolean; /** segundos do grau de agora */ grau: number; /** pontos da sequência de agora */ seq: number; naRuaDoGrau: boolean; nivel: number; pego: boolean }
export type Acontece = 'passou' | 'ponto' | 'falhou' | 'fim';
export const RAIO_MISSAO = 5, RAIO_PONTO = 9;
export class Missao {
  i = 0; tempo = 0; k = 0; melhor = 0; motivo = ''; private parado = 0; private viu = false;
  constructor(readonly n: number) {}
  get h() { return MISSOES[this.n]; }
  get p() { return this.h.passos[this.i]; }
  /** onde o GPS aponta agora */
  get alvo(): { x: number; z: number; nome: string } | null { const p = this.p; if (!p) return null; if (p.t === 'ir') return p; if (p.t === 'circuito') return { x: p.p[this.k][0], z: p.p[this.k][1], nome: this.k === p.p.length - 1 ? 'Chegada' : `Ponto ${this.k + 1} de ${p.p.length}` }; if (p.t === 'grau' || p.t === 'pontos') return { ...GRAU, nome: 'Rua do Grau' }; return null; }
  get resta() { const p = this.p; return p && 'tempo' in p && p.tempo ? Math.max(0, p.tempo - this.tempo) : 0; }
  /** segue pro próximo passo (as conversas chamam isto quando acabam) */
  avanca(): Acontece { this.i++; this.zeraPasso(); return this.i >= this.h.passos.length ? 'fim' : 'passou'; }
  /** recomeça o passo de agora */
  zeraPasso() { this.tempo = this.k = this.melhor = this.parado = 0; this.viu = false; this.motivo = ''; }
  passo(dt: number, o: Info): Acontece | null {
    const p = this.p; if (!p || p.t === 'fala') return null; this.tempo += dt;
    if ('tempo' in p && p.tempo && this.tempo > p.tempo) { this.motivo = 'O tempo acabou.'; return 'falhou'; }
    if (p.t === 'ir') { if (!o.pode || Math.hypot(o.x - p.x, o.z - p.z) > RAIO_MISSAO || Math.abs(o.v) > 1.5) { this.parado = 0; return null; } return (this.parado += dt) > 0.4 ? this.avanca() : null; }
    if (p.t === 'circuito') { const [x, z] = p.p[this.k]; if (Math.hypot(o.x - x, o.z - z) > RAIO_PONTO) return null; if (++this.k < p.p.length) return 'ponto'; return this.avanca(); }
    if (p.t === 'grau') { this.melhor = o.naRuaDoGrau ? o.grau : 0; return this.melhor >= p.seg ? this.avanca() : null; }
    if (p.t === 'pontos') { this.melhor = o.naRuaDoGrau ? o.seq : 0; return this.melhor >= p.n ? this.avanca() : null; }
    if (o.pego) { this.motivo = 'A patrulha te pegou.'; return 'falhou'; } if (o.nivel > 0) this.viu = true; return this.viu && o.nivel === 0 ? this.avanca() : null;
  }
}
