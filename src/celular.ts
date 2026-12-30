import { faccao } from './faccoes';
import { MOTOS, type NomeMoto } from './config/fisica';
import { MODELOS, ORDEM, PECAS } from './config/loja';
import { reais } from './garagem';
import type { Contador } from './historia';
import { GENTE, MISSOES } from './missoes';
import { ARMAS, FERRAMENTAS, LISTA_A, LISTA_F, type Arma } from './roubo';
import type { Progresso } from './progresso';
import { TRABALHOS, type Tipo } from './trabalhos';
import type { Davi } from './davi';
import { pagaODavi } from './roubo';
import type { Vila } from './vila';
import type { Ajustes } from './ajustes';
import { ESTACOES, type Estacao } from './som/musica';

/** Celular do Nando: tela inicial com os apps. Todo ícone aqui abre alguma coisa que funciona. */
const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T, FOTOS = 'grau-na-quebrada-fotos', MAX_FOTOS = 6;
export const PRECO_GUINCHO = 30;
type Pagina = 'inicio' | Tipo | 'missoes' | 'mapa' | 'banco' | 'guincho' | 'camera' | 'recordes' | 'mochila' | 'radio' | 'ajustes';
const APPS: [Exclude<Pagina, 'inicio'>, string, string, string][] = [
  ['entrega', TRABALHOS.entrega.app, '#ff7a2f', 'M6 8h12l1 13H5zM9 11V6a3 3 0 0 1 6 0v5'],
  ['frete', TRABALHOS.frete.app, '#d9a514', 'M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM5 18v2M19 18v2'],
  ['encomenda', TRABALHOS.encomenda.app, '#2b8fe0', 'M3 8l9-5 9 5v8.500l-9 5-9-5zM3 8l9 5 9-5M12 13v8.500'],
  ['missoes', 'Missões', '#d63a6a', 'M4 5h16v11h-9l-5 4v-4H4zM8 9h8M8 12h5'],
  ['mapa', 'Mapa', '#2f9e55', 'M12 21s7-6.500 7-12a7 7 0 1 0-14 0c0 5.500 7 12 7 12zM12 11.500a2.500 2.500 0 1 0-.010 0'],
  ['banco', 'Banco da Vila', '#12857a', 'M3 10l9-6 9 6zM5.500 10v8M10 10v8M14 10v8M18.500 10v8M3 20.500h18'],
  ['guincho', 'Guincho do Gil', '#e0532b', 'M3 17V10h9v7M12 12h5l4 3.500V17h-2M3 17h2M9 17h6M7 19a2 2 0 1 0-.010 0M17 19a2 2 0 1 0-.010 0M5 10l9-5'],
  ['camera', 'Câmera', '#6b5bd6', 'M4 7h4l2-3h4l2 3h4v12H4zM12 16a3.500 3.500 0 1 0-.010 0'],
  ['mochila', 'Mochila', '#7a5a3c', 'M8 7V5.500A2.500 2.500 0 0 1 10.500 3h3A2.500 2.500 0 0 1 16 5.500V7M5 21V11a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v10zM8.500 14h7v7M8.500 21v-7M9.500 10.500h5'],
  ['radio', 'Rádio', '#c2408f', 'M4 9h16v11H4zM7 9l10-5M8.500 17a2.500 2.500 0 1 0-.010 0M14 12.500h3.500M14 16h3.500'],
  ['recordes', 'Recordes', '#b8860b', 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.500 5M17 6h3c0 3-1 5-3.500 5M12 15v5M8 20h8'],
  ['ajustes', 'Ajustes', '#5f6873', 'M4 7h7M17 7h3M4 17h3M13 17h7M14 9a2 2 0 1 0-.010 0M10 19a2 2 0 1 0-.010 0'],
];
const seguro = (t: string) => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export interface AcoesCel { fecha(): void; /** arma a C4 no chão, onde o Nando está */ c4(forte: boolean): void; /** por que não dá agora ('' = pode) */ c4Nao(): string; mapa(): void; ajustes(): void; radio(): { est: Ajustes['radio']; vol: Ajustes['musica']; faixa: string }; poeRadio(e?: Ajustes['radio'], v?: Ajustes['musica']): void; hora(): number; chove(): boolean; /** por que o guincho não pode vir agora ('' = pode) */ guinchoNao(): string; guincho(n: NomeMoto): void; montada(): NomeMoto | null; /** liga ou desliga a câmera de foto */ filma(v: boolean): void; gira(dx: number, dy: number): void; aproxima(f: number): void; clica(): string; som(): void }

export class Celular {
  aberto = false; pagina: Pagina = 'inicio'; fotos: string[] = []; private tela = $('#celular'); private corpo = $('#apps'); private vendo = -1; private dica = '';
  constructor(private p: Progresso, private vila: Vila, private hist: Contador, private davi: Davi, private a: AcoesCel) {
    try { const g = JSON.parse(localStorage.getItem(FOTOS) ?? '[]'); if (Array.isArray(g)) this.fotos = g.filter(f => typeof f === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f)).slice(0, MAX_FOTOS); } catch { /* sem fotos */ }
    this.tela.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-c]'); if (b && !(b as HTMLButtonElement).disabled) this.toque(b.dataset.c!.split(':')); });
    /* na câmera, arrastar o dedo gira em volta da moto */
    const v = $('#visorC'); let id = -1, x = 0, y = 0; v.addEventListener('pointerdown', e => { id = e.pointerId; x = e.clientX; y = e.clientY; try { v.setPointerCapture(id); } catch { /* sem captura */ } }); v.addEventListener('pointermove', e => { if (e.pointerId !== id) return; this.a.gira(e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY; }); for (const t of ['pointerup', 'pointercancel'] as const) v.addEventListener(t, () => { id = -1; }); v.addEventListener('wheel', e => { e.preventDefault(); this.a.aproxima(e.deltaY > 0 ? 1.08 : 0.92); }, { passive: false });
  }
  abre(v: boolean) { this.aberto = v; this.tela.classList.toggle('some', !v); if (v) this.vai('inicio'); else if (this.pagina === 'camera') this.vai('inicio'); }
  /** Esc: volta pra tela inicial; se já está nela, devolve false */
  volta() { if (this.pagina === 'inicio') return false; if (this.vendo >= 0) { this.vendo = -1; this.pinta(); } else this.vai('inicio'); return true; }
  vai(p: Pagina) { const antes = this.pagina; if (p === 'mapa') { this.a.fecha(); this.a.mapa(); return; } if (p === 'ajustes') { this.a.fecha(); this.a.ajustes(); return; } this.pagina = p; this.vendo = -1; this.dica = ''; if ((p === 'camera') !== (antes === 'camera')) this.a.filma(p === 'camera'); this.pinta(); this.tela.scrollTop = 0; }
  private guarda() { try { localStorage.setItem(FOTOS, JSON.stringify(this.fotos)); return true; } catch { return false; } }
  private toque([q, x]: string[]) {
    if (q === 'app') this.vai(x as Pagina); else if (q === 'inicio') { if (this.vendo >= 0) { this.vendo = -1; this.pinta(); } else this.vai('inicio'); } else if (q === 'zoom') this.a.aproxima(x === 'mais' ? 0.85 : 1.18);
    else if (q === 'est') { this.a.poeRadio(x as Ajustes['radio']); this.pinta(); } else if (q === 'vol') { this.a.poeRadio(undefined, x as Ajustes['musica']); this.pinta(); }
    else if (q === 'guincho') { this.a.guincho(x as NomeMoto); this.a.fecha(); }
    else if (q === 'c4') { this.a.c4(x === 'super'); this.a.fecha(); } else if (q === 'arma') { const a = x as Arma; this.p.d.arma = this.p.d.arma === a ? null : a; this.p.mudou(); this.pinta(); }
    else if (q === 'clica') { this.fotos.unshift(this.a.clica()); this.fotos.length = Math.min(this.fotos.length, MAX_FOTOS); this.dica = this.guarda() ? 'Foto salva' : 'Este navegador não deixa guardar a foto'; this.a.som(); const f = $('#flash'); f.classList.remove('vai'); void f.offsetWidth; f.classList.add('vai'); this.pinta(); }
    else if (q === 'foto') { this.vendo = +x; this.dica = ''; this.pinta(); } else if (q === 'apaga') { this.fotos.splice(this.vendo, 1); this.guarda(); this.vendo = -1; this.pinta(); }
  }
  /** trabalho ou missão em andamento */
  private andamento() { const w = this.vila.trabalho, m = this.hist.m, e = this.davi.pedido; return e ? { app: 'missoes' as Pagina, html: `<div><small>Encomenda do Davi: ${reais(pagaODavi(e.nome))}</small><b>${e.pegou ? 'Leve a ' + MOTOS[e.nome].nome + ' pra ele' : 'Roube a ' + MOTOS[e.nome].nome}</b></div><button class="forte" data-d="gps">Mostrar no GPS</button><button data-d="larga">Cancelar</button>` } : w ? { app: w.tipo as Pagina, html: `<div><small>${w.info.nome}</small><b>${w.pegou ? 'Levar para ' : 'Buscar em '}${seguro(w.alvo.nome)}</b></div><button class="forte" data-t="gps">Mostrar no GPS</button><button data-t="larga">Cancelar</button>` } : m ? { app: 'missoes' as Pagina, html: `<div><small>Missão: ${m.h.nome}</small><b>${m.p.t === 'fala' ? 'Conversa' : m.p.txt}</b></div><button class="forte" data-m="gps">Voltar pra missão</button><button data-m="larga">Cancelar</button>` } : null; }
  pinta() {
    const g = this.pagina, app = APPS.find(a => a[0] === g), h = this.a.hora(), an = this.andamento(), c = this.corpo; this.tela.dataset.p = g; this.tela.style.setProperty('--c', app?.[2] ?? '#ff7a2f');
    $('#tituloC').textContent = app ? app[1] : `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`; $('#climaC').textContent = app ? '' : this.a.chove() ? 'Chovendo' : h > 5.5 && h < 18 ? 'Tempo bom' : 'Noite aberta'; $('#inicioC').classList.toggle('some', !app); $('#dinheiroC').textContent = reais(this.p.d.dinheiro);
    c.className = g; c.innerHTML = (an && g !== 'camera' ? `<section class="agora">${an.html}</section>` : '') + this.conteudo(g, an?.app ?? null);
    if (an && g !== an.app) for (const b of c.querySelectorAll<HTMLButtonElement>('[data-t^="pega"],[data-m^="vai"]')) { b.disabled = true; b.textContent = 'Termine ou cancele o de agora'; }
  }
  private conteudo(g: Pagina, ocupado: Pagina | null): string {
    const d = this.p.d;
    if (g === 'inicio') return `<div class="icones">${APPS.map(([k, n, cor, path]) => `<button data-c="app:${k}" style="--c:${cor}"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${k === 'missoes' && d.missoes < MISSOES.length && !ocupado ? '<u>1</u>' : ''}</i><span>${n}</span></button>`).join('')}</div>`;
    if (g === 'entrega' || g === 'frete' || g === 'encomenda') return ocupado === g ? this.vila.detalhe() : this.vila.cartao(g);
    if (g === 'missoes') return ocupado === g ? '' : `<div class="cartoes">${this.hist.cartoes()}<div class="app missao" style="--c:${GENTE.davi.cor}"><img src="${this.hist.foto('davi')}" alt=""><small>Davi</small><b>Moto por encomenda</b><p>Ele escolhe uma moto na rua, você rouba e leva até ele.</p><strong>20% do valor da moto</strong><button data-d="vai" class="forte">Ir até o Davi</button></div></div>`;
    if (g === 'banco') { const e = d.extrato; return `<div class="saldo"><small>Saldo</small><b>${reais(d.dinheiro)}</b></div>${d.sujo || d.lavando ? `<ul><li><span>Dinheiro sujo<small>${d.lavando ? `${reais(d.lavando.valor)} na lavanderia` : 'Lave com a Dona Clara, na Favela da Espuma'}</small></span><b class="saiu">${reais(d.sujo)}</b></li></ul>` : ''}<h3>Últimos movimentos</h3>${e.length ? `<ul>${e.map(m => `<li><span>${seguro(m.t)}</span><b class="${m.v < 0 ? 'saiu' : ''}">${m.v < 0 ? '- ' : '+ '}${reais(Math.abs(m.v))}</b></li>`).join('')}</ul>` : '<p>Nada por aqui ainda. Faça um trabalho e o dinheiro aparece nesta lista.</p>'}`; }
    if (g === 'guincho') { const nao = this.a.guinchoNao(), em = this.a.montada(), pobre = d.dinheiro < PRECO_GUINCHO; return `<p>${nao || `O Gil leva qualquer moto sua até onde você está por ${reais(PRECO_GUINCHO)}.`}</p><ul>${ORDEM.filter(n => this.p.tem(n)).map(n => { const m = d.motos[n]!, cor = m.pecas.tinta ?? PECAS[0].itens[m.pecas.cor]?.cor ?? MODELOS[n].cor; return `<li><i style="background:#${cor.toString(16).padStart(6, '0')}"></i><span>${MOTOS[n].nome}<small>Tanque ${Math.round(m.tanque * 100)}%</small></span><button class="forte" data-c="guincho:${n}" ${nao || em === n || pobre ? 'disabled' : ''}>${em === n ? 'Você está nela' : pobre ? 'Falta dinheiro' : 'Trazer aqui'}</button></li>`; }).join('')}</ul>`; }
    if (g === 'mochila') { const nao = this.a.c4Nao(), f = LISTA_F.filter(k => d.mochila[k]), a = LISTA_A.filter(k => d.armas[k] !== undefined); const fc = faccao(d.faccao); return `${fc ? `<p>Você é d${fc.nome.replace(/^O/, 'o')}. ${fc.vantagem}</p>` : '<p>Você ainda não tem facção. Fale com o chefe de uma das quatro favelas pra entrar.</p>'}${f.length || a.length ? '' : '<p>Mochila vazia. O Tico vende ferramentas na Favela da Pipa e o Coruja vende armas na Favela da Lua. Os dois estão no mapa.</p>'}<ul>${f.map(k => `<li><span>${FERRAMENTAS[k].nome}${FERRAMENTAS[k].maximo > 1 ? `<small>${d.mochila[k]} na mochila</small>` : ''}</span>${k === 'c4' || k === 'super' ? `<button class="forte" data-c="c4:${k}" ${nao ? 'disabled' : ''}>${nao || 'Armar aqui'}</button>` : ''}</li>`).join('')}${a.map(k => `<li><span>${ARMAS[k].nome}<small>${d.armas[k]} balas</small></span><button class="forte" data-c="arma:${k}">${d.arma === k ? 'Guardar' : 'Pôr na mão'}</button></li>`).join('')}</ul>${a.length ? '<p>Pra atirar, desça da moto.</p>' : ''}`; }
    if (g === 'radio') { const r = this.a.radio(), toca = r.est !== 'nao'; return `<p>${toca ? `Tocando agora: ${seguro(r.faixa || 'sintonizando…')}` : 'A rádio está desligada.'}</p><ul>${(Object.keys(ESTACOES) as Estacao[]).map(k => `<li><span>${ESTACOES[k].nome}<small>${ESTACOES[k].faixas.map(f => seguro(f.nome)).join(', ')}</small></span><button class="forte" data-c="est:${k}" ${r.est === k ? 'disabled' : ''}>${r.est === k ? 'No ar' : 'Ouvir'}</button></li>`).join('')}</ul><div class="volumes"><span>Volume</span>${([['baixa', 'Baixo'], ['media', 'Médio'], ['alta', 'Alto']] as const).map(([k, n]) => `<button data-c="vol:${k}" aria-pressed="${r.vol === k}">${n}</button>`).join('')}<button data-c="est:nao" ${toca ? '' : 'disabled'}>Desligar</button></div>`; }
    if (g === 'recordes') return `<div class="numeros">${([['Pontos', d.pontos.toLocaleString('pt-BR')], ['Maior grau', d.recorde.grau.toFixed(1).replace('.', ',') + ' s'], ['Melhor sequência', d.recorde.sequencia.toLocaleString('pt-BR') + ' pts'], ['Trabalhos feitos', String(d.trabalhos)], ['Missões feitas', `${d.missoes} de ${MISSOES.length}`], ['Motos na garagem', `${Object.keys(d.motos).length} de ${ORDEM.length}`], ['Motos roubadas', String(d.roubadas)]]).map(([a, b]) => `<div><b>${b}</b><span>${a}</span></div>`).join('')}</div>`;
    if (this.vendo >= 0) return `<div class="aberta"><img src="${this.fotos[this.vendo]}" alt="Foto da moto"><button data-c="apaga">Apagar foto</button></div>`;
    return `<div class="rolo">${this.fotos.map((f, i) => `<button data-c="foto:${i}" aria-label="Abrir foto ${i + 1}"><img src="${f}" alt=""></button>`).join('')}</div><div class="comandos"><span>${this.dica || 'Arraste pra girar'}</span><button data-c="zoom:menos" aria-label="Afastar">−</button><button data-c="clica" id="disparo" aria-label="Tirar foto"></button><button data-c="zoom:mais" aria-label="Aproximar">+</button></div>`;
  }
}
