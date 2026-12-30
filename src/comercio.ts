import { MOTOS, type NomeMoto } from './config/fisica';
import type { Pecas } from './config/loja';
import { TEMPO_LAVA, TROCA, comDesconto, faccao, faccaoDe, lavado, type Chefe } from './faccoes';
import { reais } from './garagem';
import { GENTE, type Quem } from './missoes';
import type { Progresso } from './progresso';
import { ARMAS, CARROS, FERRAMENTAS, LISTA_A, LISTA_F, documento, pagaDesmanche, pagaNoTico, type Arma, type Ferramenta } from './roubo';

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
export type Vendedor = Chefe;
const limita = (v: number) => Math.max(0, Math.min(1, v));
const OLA: Record<Chefe, string> = { tico: 'Fala baixo. Aqui tem de tudo pra abrir moto, e eu compro o que você trouxer.', coruja: 'Mercadoria cara, sem fiado. Quem aponta não precisa pedir duas vezes.', parafuso: 'Moto, carro, tanto faz: entrou aqui, vira peça. Pago na hora, em dinheiro sujo.', clara: 'Dinheiro sujo? Deixa na máquina que sai cheiroso. Fico só com a minha parte.' };
interface Cb { foto(q: Quem): string; som(entra: boolean): void; fechou(): void; /** moto roubada que está com o jogador */ roubada(): { nome: NomeMoto; pecas: Pecas } | null; /** tipo do carro roubado que está com o jogador */ carro(): number | null; /** some com o veículo e mostra o desmanche */ desmancha(): void; procurado(): boolean; entregou(ficou: boolean): void }
/** Balcão do Tico (ferramentas e motos roubadas) e do Coruja (armas). */
export class Comercio {
  private relogio = 0; aberto: Vendedor | null = null; private tela = $('#loja'); private fala = '';
  constructor(private p: Progresso, private cb: Cb) { this.tela.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-l]'); if (b && !b.disabled) this.clique(b.dataset.l!.split(':')); }); }
  abre(q: Vendedor) { this.aberto = q; this.fala = OLA[q]; clearInterval(this.relogio); if (q === 'clara') this.relogio = window.setInterval(() => { const v = this.p.recolhe(); if (v) { this.cb.som(true); this.fala = `Prontinho: ${reais(v)} limpo na sua conta.`; } if (v || this.p.d.lavando) this.pinta(); }, 500); this.tela.classList.remove('some'); this.pinta(); this.tela.querySelector('section')!.scrollTop = 0; $('#saiLoja').focus({ preventScroll: true }); }
  fecha() { if (!this.aberto) return; this.aberto = null; clearInterval(this.relogio); this.tela.classList.add('some'); this.cb.fechou(); }
  private clique([q, x]: string[]) {
    if (q === 'sai') { this.fecha(); return; } let ok = false;
    if (q === 'f') { ok = this.p.compraFerramenta(x as Ferramenta); if (ok) this.fala = 'Boa compra. Se perguntarem, você achou na rua.'; } else if (q === 'a') { ok = this.p.compraArma(x as Arma); if (ok) this.fala = 'É sua. Desça da moto pra usar, e olha a patrulha.'; } else if (q === 'b') { ok = this.p.compraBalas(x as Arma); if (ok) this.fala = 'Munição na mão.'; }
    else if (q === 'vende') { const r = this.cb.roubada(); if (r) { this.p.ganha(pagaNoTico(r.nome), 'Tico: ' + MOTOS[r.nome].nome); this.p.grava(); this.cb.som(true); this.cb.entregou(false); this.fala = 'Negócio fechado. O menino já trouxe a sua de volta.'; this.pinta(); } return; }
    else if (q === 'doc') { const r = this.cb.roubada(); if (r && this.p.esquenta(r.nome, r.pecas)) { ok = true; this.cb.entregou(true); this.fala = 'Documento novinho. Agora ela é sua de verdade.'; } }
    else if (q === 'desmancha') { const c = this.cb.carro(), r = this.cb.roubada(); if (c === null && !r || this.cb.procurado()) return; this.p.suja(this.paga(c, r?.nome)); this.cb.som(true); this.fecha(); this.cb.desmancha(); return; }
    else if (q === 'lava') { ok = this.p.lava(+x); if (ok) this.fala = 'Tá batendo. Pode ir dar uma volta que eu aviso.'; } else if (q === 'entra') { ok = this.p.entraNaFaccao(faccaoDe(this.aberto!).id); if (ok) this.fala = `Bem-vindo. Agora você é d${faccaoDe(this.aberto!).nome.replace(/^O/, 'o')}.`; }
    if (ok) this.cb.som(false); this.pinta();
  }
  private linha(nome: string, dica: string, tem: string, acao: string, txt: string, pode: boolean) { return `<li><div><b>${nome}</b><small>${dica}</small></div>${tem ? `<em>${tem}</em>` : ''}<button class="forte" data-l="${acao}" ${pode ? '' : 'disabled'}>${txt}</button></li>`; }
  /** quanto o Parafuso paga no que você trouxe */
  private paga(c: number | null, n?: NomeMoto) { return Math.round((c !== null ? CARROS[c].valor : pagaDesmanche(n!)) * (this.p.d.faccao === 'ferrugem' ? 1.15 : 1)); }
  private daFaccao() { const f = faccaoDe(this.aberto!), minha = this.p.d.faccao, sua = minha === f.id; return `<h3>Facção: ${f.nome}</h3><ul>${this.linha(sua ? 'Você é daqui' : `Entrar pr${f.nome.replace(/^O/, 'o')}`, `${f.vantagem}${!sua && minha ? ` Você sai d${faccao(minha)!.nome.replace(/^O/, 'o')}.` : ''}`, '', 'entra', sua ? 'Sua facção' : minha ? reais(TROCA) : 'Entrar de graça', !sua && (!minha || this.pode(TROCA)))}</ul>`; }
  /** nas favelas vale o limpo e o sujo */
  private pode(v: number) { return this.p.d.dinheiro + this.p.d.sujo >= v; }
  private pinta() {
    const q = this.aberto!, d = this.p.d, g = GENTE[q]; this.tela.style.setProperty('--c', g.cor); ($('#loja img') as HTMLImageElement).src = this.cb.foto(q); $('#loja h2').textContent = g.nome; $('#falaL').textContent = this.fala; $('#dinheiroL').innerHTML = reais(d.dinheiro) + (d.sujo ? `<small>${reais(d.sujo)} sujo</small>` : ''); let h = ''; const preco = (v: number) => comDesconto(v, q, d.faccao);
    if (q === 'tico') {
      const r = this.cb.roubada(); if (r) { const n = r.nome, pol = this.cb.procurado(), doc = documento(n), ja = this.p.tem(n); h += `<h3>${MOTOS[n].nome} roubada</h3>${pol ? '<p>Com a patrulha atrás de você, não. Despiste e volte.</p>' : ''}<div class="dupla"><button class="forte" data-l="vende" ${pol ? 'disabled' : ''}>Vender por ${reais(pagaNoTico(n))}</button><button data-l="doc" ${pol || ja || !this.pode(doc) ? 'disabled' : ''}>${ja ? 'Você já tem uma dessa' : `Ficar com ela: ${reais(doc)}`}</button></div><h3>Ferramentas</h3>`; }
      h += `<ul>${LISTA_F.map(f => { const i = FERRAMENTAS[f], n = d.mochila[f], cheio = n >= i.maximo; return this.linha(i.nome, i.dica, n ? (i.maximo > 1 ? `Tem ${n}` : 'Sua') : '', 'f:' + f, cheio ? (i.maximo > 1 ? 'Mochila cheia' : 'Comprado') : reais(preco(i.preco)), !cheio && this.pode(preco(i.preco))); }).join('')}</ul>${r ? '' : '<p>Trouxe uma moto roubada? Chegue aqui com ela: o Tico compra, ou arruma o documento pra você ficar com ela.</p>'}`;
    } else if (q === 'parafuso') {
      const c = this.cb.carro(), r = c === null ? this.cb.roubada() : null, pol = this.cb.procurado(); h = c !== null || r ? `<h3>${c !== null ? 'Carro roubado: ' + CARROS[c].nome : MOTOS[r!.nome].nome + ' roubada'}</h3>${pol ? '<p>Com a patrulha atrás de você, não. Despiste e volte.</p>' : ''}<div class="dupla"><button class="forte" data-l="desmancha" ${pol ? 'disabled' : ''}>Desmanchar por ${reais(this.paga(c, r?.nome))}</button></div>` : '<p>Traga aqui uma moto ou um carro roubado. As suas motos de garagem eu não desmancho.</p>';
      h += `<h3>Quanto eu pago</h3><ul class="tabela">${CARROS.map((k, i) => `<li><span>${k.nome}</span><b>${reais(this.paga(i))}</b></li>`).join('')}<li><span>Motos, da Pardal à Gavião</span><b>${reais(this.paga(null, 'pardal'))} a ${reais(this.paga(null, 'gaviao'))}</b></li></ul><p>É dinheiro sujo: gaste nas favelas ou lave com a Dona Clara.</p>`;
    } else if (q === 'clara') {
      const l = d.lavando, taxa = d.faccao === 'espumas' ? 10 : 20; if (l) { const s = Math.max(0, Math.ceil((l.pronto - Date.now()) / 1000)); h = `<h3>Na máquina</h3><div class="lava"><i style="--k:${limita(1 - s / TEMPO_LAVA).toFixed(2)}"></i><b>${reais(l.valor)}</b><span>${s ? `Sai limpo em ${s} s` : 'Saindo'}</span></div>`; }
      else if (d.sujo < 100) h = '<p>Você não tem dinheiro sujo pra lavar. Ele vem do desmanche, das caixinhas, dos cofres e do banco.</p>';
      else { const v = [...new Set([1000, 5000, Math.floor(d.sujo / 2), d.sujo])].filter(x => x >= 100 && x <= d.sujo).sort((a, b) => a - b); h = `<h3>Quanto vai lavar?</h3><ul>${v.map(x => this.linha(x === d.sujo ? 'Tudo' : reais(x), x === d.sujo ? `${reais(x)} sujo` : 'Dinheiro sujo', '', 'lava:' + x, `Volta ${reais(lavado(x, d.faccao))}`, true)).join('')}</ul>`; } h += `<p>A taxa é de ${taxa}% e cada remessa leva ${TEMPO_LAVA} segundos. Só dinheiro limpo compra moto, peça e gasolina.</p>`;
    } else h = `<ul>${LISTA_A.map(a => { const i = ARMAS[a], b = d.armas[a]; return b === undefined ? this.linha(i.nome, i.dica, '', 'a:' + a, reais(preco(i.preco)), this.pode(preco(i.preco))) : this.linha(i.nome, `Munição: ${i.balas} balas por ${reais(preco(i.pacote))}.`, `${b} balas`, 'b:' + a, b + i.balas > 999 ? 'Cheio' : 'Comprar balas', b + i.balas <= 999 && this.pode(preco(i.pacote))); }).join('')}</ul>`;
    const c = $('#itensL'); c.innerHTML = h + this.daFaccao();
  }
}
