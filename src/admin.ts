import { MOTOS, type NomeMoto } from './config/fisica';
import { MODELOS, ORDEM, ficha, type Pecas } from './config/loja';
import { reais } from './garagem';
import { MISSOES } from './missoes';
import { LUGARES } from './mundo/cidade/tracado';
import type { Progresso } from './progresso';

/** Painel do dono do jogo. Só é criado depois que o site confirma quem está jogando (veja `souDono`). */
const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T, CHAVE = 'grau-na-quebrada-admin';
export interface Poderes { invencivel: boolean; tanque: boolean; invisivel: boolean; equilibrio: boolean; lua: boolean; grude: boolean; transito: 'nenhum' | 'normal' | 'cheio'; vel: Partial<Record<NomeMoto, number>>; forca: Partial<Record<NomeMoto, number>> }
export const semPoder = (): Poderes => ({ invencivel: false, tanque: false, invisivel: false, equilibrio: false, lua: false, grude: false, transito: 'normal', vel: {}, forca: {} });

/** O claude.ai diz se quem abriu a página é o dono dela. No seu computador (npm run dev) quem tem o código é o dono. */
export async function souDono(): Promise<boolean> { if (import.meta.env.DEV) return true; try { const u = await (window as any).claude?.use?.('user'); return (await u?.isOwner()) === true; } catch { return false; } }

export interface Acoes { situacao(): { nome: NomeMoto; pecas: Pecas; cidade: boolean; inicio: boolean; soltas: number; nivel: number; hora: number; chove: boolean }; pilota(n: NomeMoto): void; solta(n: NomeMoto): void; limpaRua(): void; /** todas as ferramentas e armas */ kit(): void; pinta(): void; regula(): void; procurado(n: number): void; hora(h: number): void; chuva(v: boolean): void; vai(x: number, z: number): void; cidade(): void; som(entra: boolean): void; abriu(v: boolean): void }
const CORES = ['#e01b24', '#ff6a13', '#ffb300', '#ffe600', '#8fd400', '#1f9d45', '#00b8a0', '#00c2ff', '#1a5cff', '#3b2bd6', '#8a2be2', '#ff2fa0', '#ff9ec7', '#ffffff', '#9aa0a8', '#101114', '#6b3a1e', '#d4a437'], ACABA = ['Brilho', 'Metálica', 'Fosca'];
const ABAS = [
  ['motos', 'Motos', 'M5 16a3 3 0 1 0 .01 0M19 16a3 3 0 1 0 .01 0M5 19h5l4-6H8M14 13l-2-5H9M14 13l2-3 3 9'], ['dinheiro', 'Dinheiro', 'M3 7h18v11H3zM12 10a2.500 2.500 0 1 0 .01 0M6 10v5M18 10v5'], ['velocidade', 'Velocidade', 'M4 18a9 9 0 1 1 16 0M12 15l5-6M12 14a1.500 1.500 0 1 0 .01 0'],
  ['pintura', 'Pintura', 'M5 4h12v5H5zM17 6h3v5h-8v4M10.500 15h3v6h-3z'], ['poderes', 'Poderes', 'M13 2L5 13h6l-1 9 8-12h-6z'], ['mundo', 'Mundo', 'M12 3a9 9 0 1 0 .01 0M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18'],
] as const;
type Aba = (typeof ABAS)[number][0];

export class Admin {
  aberto = false; poder: Poderes = semPoder(); private aba: Aba = 'motos'; private tela = document.createElement('div'); private espera = 0;
  constructor(private p: Progresso, private a: Acoes) {
    try { const g = JSON.parse(localStorage.getItem(CHAVE) ?? 'null'); if (g && typeof g === 'object') { for (const k of ['invencivel', 'tanque', 'invisivel', 'equilibrio', 'lua', 'grude'] as const) this.poder[k] = g[k] === true; if (['nenhum', 'cheio'].includes(g.transito)) this.poder.transito = g.transito; for (const t of ['vel', 'forca'] as const) for (const n of ORDEM) { const v = g[t]?.[n]; if (typeof v === 'number' && v >= 0.15 && v <= 6) this.poder[t][n] = v; } } } catch { /* nada salvo */ }
    const t = this.tela; t.id = 'admin'; t.className = 'some'; t.setAttribute('role', 'dialog'); t.setAttribute('aria-label', 'Painel do dono'); t.innerHTML = `<nav>${ABAS.map(([k, n, d]) => `<button data-a="aba:${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><span>${n}</span></button>`).join('')}</nav><section><header><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18.500h18M3.500 15.500L2.500 6.500l5.500 4 4-6.500 4 6.500 5.500-4-1 9z"/></svg><h2>Painel do dono</h2><button data-a="sai">Voltar ao jogo</button></header><div id="corpoA"></div></section>`; document.body.append(t);
    t.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a]'); if (b && !(b as HTMLButtonElement).disabled) this.clique(b.dataset.a!.split(':')); }); t.addEventListener('input', e => this.mexe(e.target as HTMLInputElement)); t.addEventListener('submit', e => { e.preventDefault(); const v = Number(($('#quantia') as HTMLInputElement).value.replace(/\D/g, '')); this.dinheiro(v - this.p.d.dinheiro); });
  }
  private guarda() { try { localStorage.setItem(CHAVE, JSON.stringify(this.poder)); } catch { /* sem armazenamento */ } }
  abre(v: boolean) { if (v === this.aberto) return; this.aberto = v; this.tela.classList.toggle('some', !v); document.body.classList.toggle('no-admin', v); if (v) this.pinta(); else this.p.grava(); this.a.abriu(v); if (v) this.tela.querySelector<HTMLElement>('header button')!.focus({ preventScroll: true }); }
  private dinheiro(v: number) { const antes = this.p.d.dinheiro; this.p.d.dinheiro = Math.max(0, Math.min(1e9, Math.floor(antes + (isFinite(v) ? v : 0)))); this.p.anota('Painel do dono', this.p.d.dinheiro - antes); this.p.grava(); this.a.som(v >= 0); this.pinta(); }
  private clique([q, x, y]: string[]) {
    const n = x as NomeMoto, P = this.poder;
    if (q === 'sai') { this.abre(false); return; } if (q === 'aba') this.aba = x as Aba;
    else if (q === 'pilota') { this.a.pilota(n); this.abre(false); return; } else if (q === 'solta') { this.a.solta(n); this.a.som(true); } else if (q === 'limpa') this.a.limpaRua(); else if (q === 'kit') { this.a.kit(); this.a.som(true); }
    else if (q === 'da') { for (const k of x === 'todas' ? ORDEM : [n]) this.p.da(k); this.p.grava(); this.a.som(true); }
    else if (q === 'grana') { this.dinheiro(+x); return; } else if (q === 'sujo') { this.p.suja(+x); this.a.som(true); } else if (q === 'zeraGrana') { this.dinheiro(-this.p.d.dinheiro); return; } else if (q === 'pontos') { this.p.d.pontos = Math.min(1e9, this.p.d.pontos + +x); this.p.grava(); this.a.som(true); }
    else if (q === 'cor' || q === 'roda') { this.tinge(q, x); return; } else if (q === 'acaba') { const m = this.a.situacao().pecas; m.brilho = +x; if (m.tinta === undefined) m.tinta = MODELOS[this.a.situacao().nome].cor; this.a.pinta(); } else if (q === 'original') { const m = this.a.situacao().pecas; delete m.tinta; delete m.tintaAro; delete m.brilho; this.a.pinta(); }
    else if (q === 'normal') { delete P.vel[n]; delete P.forca[n]; this.a.regula(); this.guarda(); } else if (q === 'poder') { const k = x as 'invencivel'; P[k] = !P[k]; this.a.regula(); this.guarda(); } else if (q === 'procurado') this.a.procurado(+x);
    else if (q === 'transito') { P.transito = x as Poderes['transito']; this.a.regula(); this.guarda(); } else if (q === 'chuva') this.a.chuva(x === '1'); else if (q === 'hora') this.a.hora(+x); else if (q === 'vai') { this.a.vai(+x, +y); this.abre(false); return; } else if (q === 'cidade') { this.abre(false); this.a.cidade(); return; } else if (q === 'missoes') { this.p.d.missoes = +x; this.p.grava(); }
    this.pinta();
  }
  private tinge(q: string, hex: string) { const v = parseInt(hex.slice(1), 16) || 1 /* zero quer dizer "cor original" */, m = this.a.situacao().pecas; if (q === 'cor') m.tinta = v; else m.tintaAro = v; for (const b of this.tela.querySelectorAll<HTMLElement>(`[data-a^="${q}:"]`)) b.setAttribute('aria-pressed', String(b.dataset.a === `${q}:${hex}`)); clearTimeout(this.espera); this.espera = window.setTimeout(() => this.a.pinta(), 90); }
  /** barras e cor livre: mudam na hora, sem redesenhar o painel */
  private mexe(e: HTMLInputElement) {
    const [q, n] = (e.dataset.i ?? '').split(':') as [string, NomeMoto], v = Number(e.value), P = this.poder; if (!q) return; if (q === 'cor' || q === 'roda') { this.tinge(q, e.value); return; } e.style.setProperty('--p', String((v - +e.min) / (+e.max - +e.min)));
    if (q === 'vel') { P.vel[n] = Math.max(0.15, Math.min(6, v / this.base(n))); $('#kmhA').textContent = String(v); } else if (q === 'forca') { P.forca[n] = v / 100; $('#forcaA').textContent = this.vezes(v / 100); } else if (q === 'hora') { this.a.hora(v); $('#horaA').textContent = this.relogio(v); return; } this.a.regula(); this.guarda();
  }
  private base(n: NomeMoto) { return ficha(n, this.a.situacao().nome === n ? this.a.situacao().pecas : this.p.d.motos[n]?.pecas ?? { cor: 0, aro: 0, escape: 0, retro: 0, motor: 0 }).kmh; }
  private vezes(v: number) { return '×' + v.toFixed(1).replace('.', ','); }
  private relogio(h: number) { return `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`; }
  pinta() {
    const c = $('#corpoA'), y = c.dataset.aba === this.aba ? c.scrollTop : 0; c.dataset.aba = this.aba; for (const b of this.tela.querySelectorAll<HTMLElement>('nav button')) b.setAttribute('aria-pressed', String(b.dataset.a === 'aba:' + this.aba)); c.innerHTML = this.aba === 'dinheiro' ? this.grana() : this[this.aba](); c.scrollTop = y;
  }
  private barra(id: string, min: number, max: number, passo: number, v: number, nome: string) { return `<input type="range" data-i="${id}" min="${min}" max="${max}" step="${passo}" value="${v}" aria-label="${nome}" style="--p:${Math.max(0, Math.min(1, (v - min) / (max - min))).toFixed(3)}">`; }
  private liga(k: keyof Poderes, nome: string, dica: string) { return `<button class="chave" data-a="poder:${k}" role="switch" aria-checked="${this.poder[k] === true}"><span><b>${nome}</b><small>${dica}</small></span><i></i></button>`; }
  private motos() {
    const s = this.a.situacao(); return `<p class="nota">Pilotar troca a sua moto na hora. Soltar deixa a moto parada do seu lado: desça da sua e suba nela.${s.inicio ? ' Pra soltar, entre primeiro num modo de jogo.' : ''}</p>${ORDEM.map(n => `<div class="ficha" style="--c:#${MODELOS[n].cor.toString(16).padStart(6, '0')}"><div><b>${MOTOS[n].nome}</b><small>${s.nome === n ? 'Você está nela' : this.p.tem(n) ? 'Na sua garagem' : 'Ainda não é sua'}</small></div><button data-a="pilota:${n}" class="ouro">Pilotar</button><button data-a="solta:${n}" ${s.inicio || s.soltas >= 10 ? 'disabled' : ''}>Soltar</button><button data-a="da:${n}" ${this.p.tem(n) ? 'disabled' : ''}>Ganhar</button></div>`).join('')}<div class="linha"><button data-a="da:todas" ${ORDEM.every(n => this.p.tem(n)) ? 'disabled' : ''}>Ganhar todas</button><button data-a="limpa" ${s.soltas ? '' : 'disabled'}>Tirar motos da rua${s.soltas ? ` (${s.soltas})` : ''}</button></div>`;
  }
  private grana() { return `<div class="visor"><b>${reais(this.p.d.dinheiro)}</b></div><div class="grades">${[[1000, '+ 1 mil'], [10000, '+ 10 mil'], [100000, '+ 100 mil'], [1000000, '+ 1 milhão']].map(([v, t]) => `<button class="ouro" data-a="grana:${v}">${t}</button>`).join('')}</div><form><label for="quantia">Quero ter exatamente</label><div class="linha"><input id="quantia" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="50000"><button>Definir</button></div></form><div class="titulo"><b>Dinheiro sujo</b><span>${reais(this.p.d.sujo)}</span></div><div class="linha"><button data-a="sujo:10000">+ 10 mil sujo</button><button data-a="sujo:100000">+ 100 mil sujo</button></div><div class="titulo"><b>Pontos</b><span>${this.p.d.pontos.toLocaleString('pt-BR')}</span></div><div class="linha"><button data-a="pontos:10000">+ 10 mil pontos</button><button data-a="zeraGrana" ${this.p.d.dinheiro ? '' : 'disabled'}>Zerar dinheiro</button></div><div class="titulo"><b>Ferramentas e armas</b></div><div class="linha"><button class="ouro" data-a="kit">Ganhar todas</button></div><p class="nota">Enche a mochila do Nando com tudo que o Tico e o Coruja vendem.</p>`; }
  private velocidade() {
    const { nome: n } = this.a.situacao(), base = this.base(n), k = this.poder.vel[n] ?? 1, f = this.poder.forca[n] ?? 1, kmh = Math.round((base * k) / 5) * 5; return `<h3>${MOTOS[n].nome}</h3><div class="visor"><b id="kmhA">${kmh}</b><span>km/h de final</span></div>${this.barra('vel:' + n, 60, 600, 5, kmh, 'Velocidade final')}<div class="titulo"><b>Força do motor</b><span id="forcaA">${this.vezes(f)}</span></div>${this.barra('forca:' + n, 50, 300, 10, f * 100, 'Força do motor')}<p class="nota">Vale só para esta moto e fica salvo. Força alta demais faz a frente subir sozinha.</p><div class="linha"><button data-a="normal:${n}" ${k === 1 && f === 1 ? 'disabled' : ''}>Voltar ao original</button></div>`;
  }
  private pintura() {
    const { nome, pecas: m } = this.a.situacao(), hex = (v?: number) => (v === undefined ? '' : '#' + v.toString(16).padStart(6, '0')), t = hex(m.tinta), r = hex(m.tintaAro), grade = (q: string, atual: string) => `<div class="cores">${CORES.map(c => `<button data-a="${q}:${c}" style="--c:${c}" aria-label="Cor ${c}" aria-pressed="${c === atual}"></button>`).join('')}<label class="livre" aria-label="Escolher qualquer cor"><input type="color" data-i="${q}" value="${atual || '#ff7a2f'}"></label></div>`;
    return `<h3>${MOTOS[nome].nome}</h3><div class="titulo"><b>Carenagem</b></div>${grade('cor', t)}<div class="partes">${ACABA.map((a, i) => `<button data-a="acaba:${i}" aria-pressed="${(m.brilho ?? 0) === i}">${a}</button>`).join('')}</div><div class="titulo"><b>Rodas</b></div>${grade('roda', r)}<p class="nota">O último círculo abre todas as cores.</p><div class="linha"><button data-a="original" ${t || r ? '' : 'disabled'}>Voltar à cor da oficina</button></div>`;
  }
  private poderes() {
    const s = this.a.situacao(); return `${this.liga('invencivel', 'Não cair', 'Bateu ou passou do ponto, a moto volta em pé.')}${this.liga('equilibrio', 'Grau perfeito', 'No grau fácil, médio ou manual, a frente para no ponto sozinha.')}${this.liga('grude', 'Pneu que gruda', 'Não patina nem escorrega, nem na chuva.')}${this.liga('tanque', 'Gasolina infinita', 'O tanque fica sempre cheio.')}${this.liga('invisivel', 'Invisível pra patrulha', 'Pode empinar na frente dela.')}${this.liga('lua', 'Gravidade da lua', 'Saltos muito mais altos.')}
<div class="titulo"><b>Procurado</b></div>${s.cidade ? `<div class="partes">${['Limpo', '1', '2', '3'].map((t, i) => `<button data-a="procurado:${i}" aria-pressed="${s.nivel === i}" ${i && this.poder.invisivel ? 'disabled' : ''}>${t}</button>`).join('')}</div>` : '<p class="nota">A patrulha só existe na cidade.</p>'}<div class="titulo"><b>Missões feitas</b></div><div class="partes">${[0, 1, 2, 3].map(i => `<button data-a="missoes:${i}" aria-pressed="${this.p.d.missoes === i}">${i === MISSOES.length ? 'Todas' : i}</button>`).join('')}</div>`;
  }
  private mundo() {
    const s = this.a.situacao(); if (!s.cidade) return `<p class="nota">Hora, chuva, trânsito e teleporte funcionam na cidade.</p><div class="linha"><button class="ouro" data-a="cidade">Ir pra cidade</button></div>`;
    return `<div class="titulo"><b>Hora</b><span id="horaA">${this.relogio(s.hora)}</span></div>${this.barra('hora', 0, 23.75, 0.25, s.hora, 'Hora do dia')}<div class="titulo"><b>Chuva</b></div><div class="partes"><button data-a="chuva:0" aria-pressed="${!s.chove}">Sem chuva</button><button data-a="chuva:1" aria-pressed="${s.chove}">Chovendo</button></div><div class="titulo"><b>Trânsito</b></div><div class="partes">${[['nenhum', 'Rua vazia'], ['normal', 'Normal'], ['cheio', 'Cheio']].map(([k, t]) => `<button data-a="transito:${k}" aria-pressed="${this.poder.transito === k}">${t}</button>`).join('')}</div><div class="titulo"><b>Teleporte</b></div><div class="lugares">${LUGARES.map(l => `<button data-a="vai:${l.x}:${l.z}"><i style="background:${l.cor}">${l.letra}</i>${l.nome}</button>`).join('')}</div>`;
  }
}
