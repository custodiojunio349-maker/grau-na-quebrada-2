import * as THREE from 'three';
import type { Balcao } from './falas';
import { MODELOS } from './config/loja';
import { reais, type Aba } from './garagem';
import type { Mapa } from './mapa';
import { LUGARES, altura, terreno } from './mundo/cidade/tracado';
import type { Progresso } from './progresso';
import { TRABALHOS, Trabalho, type Tipo } from './trabalhos';

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
type Servico = 'garagem' | 'oficina' | 'posto' | Balcao;
const lugar = (n: string) => LUGARES.find(l => l.nome === n)!, POSTO = { x: -118, z: -23 };
const SERVICOS: { id: Servico; x: number; z: number; r: number; cor: string }[] = [{ id: 'garagem', ...pega('Garagem do Nando'), r: 5 }, { id: 'oficina', ...pega('Oficina do Gil'), r: 6 }, { id: 'posto', ...POSTO, r: 6.5, cor: lugar('Posto Jacarandá').cor }, { id: 'tico', ...pega('Favela da Pipa'), r: 4.5 }, { id: 'coruja', ...pega('Favela da Lua'), r: 4.5 }, { id: 'parafuso', ...pega('Favela da Ferrugem'), r: 8 }, { id: 'clara', ...pega('Favela da Espuma'), r: 4.5 }, { id: 'davi', ...pega('Ponto do Davi'), r: 5 }];
const FALA: Record<Balcao, string> = { davi: 'Falar com o Davi', tico: 'Falar com o Tico', coruja: 'Falar com o Coruja', parafuso: 'Falar com o Parafuso', clara: 'Falar com a Dona Clara' };
function pega(n: string) { const l = lugar(n); return { x: l.x, z: l.z, cor: l.cor }; }
/** círculo de luz no chão */
export function circulo(cor: string, r = 3) {
  const g = new THREE.CylinderGeometry(r, r, 1.1, 36, 1, true); g.translate(0, 0.55, 0); const u = { cor: { value: new THREE.Color(cor) } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 cor;varying float h;void main(){gl_FragColor=vec4(cor,.75*pow(1.-h,2.2)+step(h,.05)*.5);}' })); m.renderOrder = 3; return m;
}
export function assenta(m: THREE.Object3D, x: number, z: number) { const dx = terreno(x + 1, z) - terreno(x - 1, z), dz = terreno(x, z + 1) - terreno(x, z - 1); m.position.set(x, altura(x, z) + 0.03, z); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-dx / 2, 1, -dz / 2).normalize()); }

export interface QuemPassa { x: number; z: number; v: number; pode: boolean; /** de carro só o pessoal das favelas atende */ carro?: boolean }
/** Serviços da vila: garagem, oficina, posto e o celular com os trabalhos. */
export class Vila {
  trabalho: Trabalho | null = null; perto: Servico | null = null; private circulos = SERVICOS.map(s => { const m = circulo(s.cor, s.id === 'posto' ? 2.6 : 3); assenta(m, s.x, s.z); return m; }); private alvo = circulo('#ffffff', 3.2); private acao = $('#acao'); private faixa = $('#trabalho'); private t = 0;
  constructor(raiz: THREE.Object3D, private p: Progresso, private mapa: Mapa, private livre: (x: number, z: number) => boolean, private cb: { aviso(a: string, b: string, dura?: number): void; moeda(entra: boolean): void; carga(t: Tipo | null): void; garagem(a: Aba[]): void; loja(q: Balcao): void; fechaCelular(): void; /** largar a missão antes de pegar trabalho */ largaMissao(): void }) {
    raiz.add(...this.circulos, this.alvo); this.alvo.visible = false;
    $('#apps').addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-t]'); if (!b) return; const [q, t] = b.dataset.t!.split(':'); if (q === 'pega') this.comeca(t as Tipo); else if (q === 'larga') { this.larga(); this.cb.aviso('', 'Trabalho cancelado', 1.8); } else if (q === 'gps') this.guia(); this.cb.fechaCelular(); });
  }
  comeca(t: Tipo) { this.larga(); this.cb.largaMissao(); this.trabalho = new Trabalho(t, Math.random, this.livre); this.guia(); this.cb.aviso(this.trabalho.info.nome, `Vá buscar ${this.trabalho.info.carga}: ${this.trabalho.busca.nome}`, 3.5); }
  larga() { if (!this.trabalho) return; this.trabalho = null; this.cb.carga(null); this.alvo.visible = false; if (this.mapa.fixo) this.mapa.limpa(); this.hud(); }
  private guia() { const a = this.trabalho?.alvo; if (!a) return; this.mapa.marca(a, true); assenta(this.alvo, a.x, a.z); (this.alvo.material as THREE.ShaderMaterial).uniforms.cor.value.set(this.trabalho!.info.cor); this.alvo.visible = true; }
  /** caiu com a carga */
  caiu() { this.trabalho?.caiu(); }
  /** aperta o botão do serviço que está perto */
  aperta() {
    if (this.perto === 'tico' || this.perto === 'coruja' || this.perto === 'parafuso' || this.perto === 'clara' || this.perto === 'davi') this.cb.loja(this.perto); else if (this.perto === 'garagem') this.cb.garagem(['motos']); else if (this.perto === 'oficina') this.cb.garagem(['oficina']);
    else if (this.perto === 'posto') { const v = this.p.abastece(); if (v) { this.cb.moeda(false); this.cb.aviso('', this.p.atual.tanque >= 1 ? `Tanque cheio: ${reais(v)}` : `Deu pra pôr ${reais(v)} de gasolina`, 2.2); } else this.cb.aviso('', 'Sem dinheiro. Um trabalho resolve.', 2.2); }
  }
  quadro(dt: number, j: QuemPassa) {
    this.t += dt; const e = 1 + Math.sin(this.t * 3.2) * 0.035; for (const m of [...this.circulos, this.alvo]) m.scale.set(e, 1, e);
    const s = j.pode && Math.abs(j.v) < 2 ? SERVICOS.find(s => !(j.carro && !(s.id in FALA)) && (Math.hypot(s.x - j.x, s.z - j.z) < s.r || (s.id === 'oficina' && Math.abs(j.x - s.x) < 11 && j.z < -9 && j.z > -22))) : undefined, cheio = s?.id === 'posto' && this.p.atual.tanque > 0.985; this.perto = s && !cheio ? s.id : null;
    const txt = !s ? '' : s.id === 'garagem' ? 'Abrir garagem' : s.id in FALA ? FALA[s.id as Balcao] : s.id === 'oficina' ? 'Abrir oficina' : cheio ? '' : `Encher tanque ${reais(Math.ceil((1 - this.p.atual.tanque) * MODELOS[this.p.d.moto].tanque))}`; if (this.acao.firstElementChild!.textContent !== txt) this.acao.firstElementChild!.textContent = txt; this.acao.classList.toggle('some', !txt);
    const w = this.trabalho; if (w) {
      const ev = w.passo(dt, j); if (ev?.tipo === 'pegou') { this.cb.carga(w.tipo); this.guia(); this.cb.aviso('', `Pegou ${w.info.carga}. Leve para ${w.alvo.nome}`, 3.5); }
      else if (ev?.tipo === 'entregou') { this.guia(); this.cb.aviso('', `Entregue! Falta${ev.falta > 1 ? 'm' : ''} ${ev.falta}`, 2.4); }
      else if (ev?.tipo === 'acabou') { this.p.ganha(ev.ganho, w.info.nome); this.p.d.trabalhos++; this.p.grava(); this.larga(); this.cb.moeda(true); this.cb.aviso('+ ' + reais(ev.ganho), ev.gorjeta ? `Com ${reais(ev.gorjeta)} de gorjeta` : ev.quedas ? `Teve desconto: ${ev.quedas} queda${ev.quedas > 1 ? 's' : ''}` : 'Trabalho feito', 3.5); }
    } this.hud();
  }
  private antes = '';
  private hud() {
    const w = this.trabalho; let h = ''; if (w) { const s = Math.ceil(w.resta), tempo = w.pegou && w.prazo ? (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Atrasado') : ''; h = `<b>${!w.pegou ? 'Buscar ' + w.info.carga : w.paradas.length > 1 ? `Entregar ${w.feitas + 1} de ${w.paradas.length}` : 'Entregar ' + w.info.carga}</b>${tempo ? `<i class="${s < 15 ? 'pouco' : ''}">${tempo}</i>` : ''}<span>${reais(w.base + w.gorjeta)}</span>`; }
    if (h !== this.antes) { this.faixa.innerHTML = this.antes = h; this.faixa.classList.toggle('some', !h); }
  }
  /** cartão de um trabalho, pro app dele no celular */
  cartao(t: Tipo) { const i = TRABALHOS[t], faixa: Record<Tipo, string> = { entrega: 'R$ 55 a R$ 135', frete: 'R$ 120 a R$ 195', encomenda: 'R$ 110 a R$ 265' }; return `<div class="vaga"><h3>${i.nome}</h3><p>${i.dica}</p><p>Buscar em ${i.lugar}.</p><strong>${faixa[t]}</strong><button data-t="pega:${t}" class="forte">Pegar trabalho</button></div>`; }
  /** quanto paga o trabalho de agora */
  detalhe() { const w = this.trabalho; return w ? `<p>Paga ${reais(w.base)}${w.prazo ? ` e até ${reais(w.gorjeta)} de gorjeta` : ''}${w.quedas ? `. Quedas: ${w.quedas}` : ''}.</p>` : ''; }
}
