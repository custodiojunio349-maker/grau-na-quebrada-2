import { AVENIDA, BORDA, DIVISA, LINHAS, LINHAS_X, LUGARES, MEIO_X, MEIO_Z, N, rota, tamanho, temCruza, temSobe } from './mundo/cidade/tracado';

export type Tipo = 'entrega' | 'frete' | 'encomenda';
export interface Parada { x: number; z: number; nome: string; feita: boolean }
/** Os três trabalhos do Nando. Só contas: quem desenha é o jogo. */
export const TRABALHOS: Record<Tipo, { nome: string; app: string; dica: string; lugar: string; carga: string; peso: number; cor: string; tempo: number }> = {
  entrega: { nome: 'Entrega de lanche', app: 'Vai Voando', dica: 'Uma entrega, com hora marcada. Quanto mais rápido, maior a gorjeta.', lugar: 'Padaria Pão da Vila', carga: 'o lanche', peso: 6, cor: '#ff7a2f', tempo: 1 },
  frete: { nome: 'Frete pesado', app: 'Móveis Luzia', dica: 'Caixa de 45 kg. Sem pressa, mas cada queda desconta 20%.', lugar: 'Móveis Luzia', carga: 'a caixa', peso: 45, cor: '#e3b93a', tempo: 0 },
  encomenda: { nome: 'Encomendas', app: 'Leva Já', dica: 'Três pacotes em três casas. Bônus se tudo chegar na hora.', lugar: 'Papelaria Arco-Íris', carga: 'os pacotes', peso: 14, cor: '#5fc7ff', tempo: 1 },
};
export const RUAS_X = ['Rua do Ipê', 'Rua da Amizade', 'Rua Sete Quedas', 'Ladeira do Jacarandá', 'Rua das Acácias', 'Rua do Sabiá', 'Rua da Caixa-d’água', 'Rua Curitiba', 'Rua São Paulo', 'Avenida Amazonas', 'Rua da Bahia', 'Rua Espírito Santo', 'Avenida João Pinheiro', 'Rua Pernambuco', 'Rua Alagoas', 'Rua Piauí', 'Avenida Agulhas Negras'], RUAS_Z = ['Rua do Grau', 'Rua do Campinho', 'Rua da Feira', 'Avenida Jacarandá', 'Rua da Bica', 'Rua Alto da Vila', 'Rua do Mirante'];
/** as mesmas ruas que cruzam mudam de nome depois da Vila */
const RUAS_BH = ['Avenida do Contorno', 'Rua dos Caetés', 'Avenida dos Andradas', 'Avenida Afonso Pena', 'Avenida Cristóvão Colombo', 'Avenida Bias Fortes', 'Avenida Bandeirantes'];
export const nomeDaRua = (sobe: boolean, l: number, x: number) => sobe ? RUAS_X[l] : x > LINHAS_X[DIVISA] ? RUAS_BH[l] : RUAS_Z[l];
const GENTE = ['Dona Cida', 'Seu Raimundo', 'Tia Neide', 'Jefinho', 'Dona Lourdes', 'Professora Vânia', 'Seu Osvaldo', 'Bia do 32', 'Mestre Tonho', 'Camila', 'Dona Zuleide', 'Kauã'];
const caminho = (a: { x: number; z: number }, b: { x: number; z: number }) => tamanho(rota(a.x, a.z, b.x, b.z)) + 20;
export const lugarDo = (t: Tipo) => LUGARES.find(l => l.nome === TRABALHOS[t].lugar)!;

/** sorteia um endereço na beira de uma rua, fora das esquinas e das paredes */
export function endereco(rnd: () => number, livre: (x: number, z: number) => boolean, nome: string): Parada {
  for (let k = 0; ; k++) {
    const sobe = rnd() < 0.5, col = Math.floor(rnd() * 11), fil = Math.floor(rnd() * (sobe ? N - 1 : N)); if (!(sobe ? temSobe(col, fil) : temCruza(col, fil))) continue; const l = sobe ? col : fil, lado = l === 0 ? 1 : !sobe && l === N - 1 ? -1 : rnd() < 0.5 ? 1 : -1, p = (sobe ? LINHAS[fil] : LINHAS_X[col]) + 24 + rnd() * 32, m = (sobe ? MEIO_X : MEIO_Z)[l] - 0.9, c = (sobe ? LINHAS_X : LINHAS)[l] + lado * m, x = sobe ? c : p, z = sobe ? p : c;
    if (k < 40 && (!livre(x, z) || (!sobe && l === AVENIDA && rnd() < 0.5))) continue; const n = Math.round((p + BORDA) * 2 + (lado > 0 ? 1 : 0)); return { x, z, nome: `${nome}, ${nomeDaRua(sobe, l, x)} ${n}`, feita: false };
  }
}

export type Evento = { tipo: 'pegou' } | { tipo: 'entregou'; falta: number } | { tipo: 'acabou'; ganho: number; gorjeta: number; quedas: number };
export class Trabalho {
  readonly busca: Parada; paradas: Parada[] = []; pegou = false; tempo = 0; prazo = 0; quedas = 0; distancia = 0; private parado = 0;
  constructor(readonly tipo: Tipo, rnd: () => number, livre: (x: number, z: number) => boolean) {
    const l = lugarDo(tipo), nomes = [...GENTE].sort(() => rnd() - 0.5), n = tipo === 'encomenda' ? 3 : 1; this.busca = { x: l.x, z: l.z, nome: l.nome, feita: false }; let de: Parada = this.busca;
    for (let k = 0; k < n; k++) { let p = endereco(rnd, livre, nomes[k]); for (let t = 0; t < 60 && (caminho(de, p) < (n > 1 ? 140 : 240) || caminho(de, p) > (n > 1 ? 380 : 700) || this.paradas.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 60)); t++) p = endereco(rnd, livre, nomes[k]); this.paradas.push(p); this.distancia += caminho(de, p); de = p; }
    this.prazo = tipo === 'entrega' ? 20 + this.distancia / 8.5 : tipo === 'encomenda' ? 40 + this.distancia / 8 : 0;
  }
  get info() { return TRABALHOS[this.tipo]; }
  /** pagamento sem gorjeta */
  get base() { const d = this.distancia, b = this.tipo === 'entrega' ? 30 + d * 0.1 : this.tipo === 'frete' ? 70 + d * 0.2 : 45 + d * 0.13; return Math.round(b * (this.tipo === 'frete' ? Math.max(0.4, 1 - 0.2 * this.quedas) : 1)); }
  /** gorjeta cheia até usar 60% do prazo; depois vai sumindo. Cada queda tira um terço */
  get gorjeta() { if (!this.prazo) return 0; const sobra = 1 - this.tempo / this.prazo; return Math.round(this.base * (this.tipo === 'entrega' ? 0.6 : 0.45) * Math.max(0, Math.min(1, sobra / 0.4)) * Math.max(0, 1 - this.quedas / 3)); }
  get alvo() { return this.pegou ? this.paradas.find(p => !p.feita)! : this.busca; }
  get feitas() { return this.paradas.filter(p => p.feita).length; }
  get resta() { return this.prazo ? Math.max(0, this.prazo - this.tempo) : 0; }
  caiu() { if (this.pegou) this.quedas++; }
  /** precisa parar dentro do círculo por meio segundo */
  passo(dt: number, p: { x: number; z: number; v: number; pode: boolean }): Evento | null {
    if (this.pegou) this.tempo += dt; const a = this.alvo; if (!a) return null; if (!p.pode || Math.hypot(p.x - a.x, p.z - a.z) > RAIO || Math.abs(p.v) > 1.5) { this.parado = 0; return null; }
    if ((this.parado += dt) < 0.5) return null; this.parado = 0; if (!this.pegou) { this.pegou = true; return { tipo: 'pegou' }; } a.feita = true; const falta = this.paradas.length - this.feitas; if (falta) return { tipo: 'entregou', falta }; return { tipo: 'acabou', ganho: this.base + this.gorjeta, gorjeta: this.gorjeta, quedas: this.quedas };
  }
}
export const RAIO = 4.6;
