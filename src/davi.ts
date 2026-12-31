import { MOTOS, type NomeMoto } from './config/fisica';
import type { DaRua } from './crime';
import type { Mapa } from './mapa';
import type { Progresso } from './progresso';
import { falta, pagaODavi } from './roubo';
import { LUGARES } from './mundo/cidade/tracado';
import { reais } from './garagem';

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
export const CASA_DO_DAVI = LUGARES.find(l => l.nome === 'Ponto do Davi')!;
interface Cb { vagas(): DaRua[]; /** moto roubada em que você está montado */ levando(): NomeMoto | null; aviso(a: string, b: string, dura?: number): void; /** essa moto roubada ainda está com você ou parada em algum canto */ existe(n: NomeMoto): boolean; /** larga trabalho e missão: uma coisa de cada vez */ largaOutros(): void; fechaCelular(): void }
/** Encomendas do Davi: ele escolhe uma moto parada na rua, marca no GPS e paga 20% do que ela vale. */
export class Davi {
  oferta: DaRua | null = null; pedido: { v: DaRua; nome: NomeMoto; pegou: boolean } | null = null; private faixa = $('#pedido'); private antes = '';
  constructor(private p: Progresso, private mapa: Mapa, private cb: Cb, private rnd: () => number = Math.random) {
    $('#apps').addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-d]'); if (!b) return; this.cb.fechaCelular(); if (b.dataset.d === 'larga') { this.larga(); this.cb.aviso('', 'Encomenda cancelada', 1.8); } else if (this.pedido) this.guia(); else this.mapa.marca(CASA_DO_DAVI); });
  }
  /** escolhe a próxima moto: sem gente em cima e, se der, uma que você já consegue abrir */
  sorteia() {
    const m = { ...this.p.d.mochila, micha: 1 }, todas = this.cb.vagas().filter(v => v.estado === 'quieta' && !v.gente && !v.galpao), novas = todas.filter(v => v !== this.oferta), abre = novas.filter(v => !falta(v.nome, m)), l = abre.length ? abre : novas.length ? novas : todas;
    return (this.oferta = l.length ? l[Math.floor(this.rnd() * l.length)] : null);
  }
  /** devolve true se ele precisou dar uma micha */
  aceita() { const v = this.oferta; if (!v) return false; this.cb.largaOutros(); this.pedido = { v, nome: v.nome, pegou: false }; v.reservada = true; this.oferta = null; const deu = !this.p.d.mochila.micha; if (deu) { this.p.d.mochila.micha = 1; this.p.grava(); } this.guia(); return deu; }
  larga() { if (!this.pedido) return; this.pedido.v.reservada = false; this.pedido = null; if (this.mapa.fixo) this.mapa.limpa(); this.hud(); }
  guia() { const o = this.pedido; if (!o) return; if (o.pegou) this.mapa.marca(CASA_DO_DAVI, true); else this.mapa.marca({ x: o.v.x, z: o.v.z, nome: MOTOS[o.nome].nome }, true); }
  private sumida = 0;
  quadro(dt: number) {
    const o = this.pedido; if (o?.pegou) { this.sumida = this.cb.existe(o.nome) ? 0 : this.sumida + dt; /* apreendida, vendida pra outro ou trocada */ if (this.sumida > .6) { this.larga(); this.cb.aviso('Encomenda perdida', 'Fale com o Davi pra pegar outra', 3.4); } } else if (o) { if (this.cb.levando() === o.nome) { o.pegou = true; this.sumida = 0; this.guia(); this.cb.aviso('Agora leva pro Davi', `${reais(pagaODavi(o.nome))} na entrega`, 3.2); } else if (o.v.estado !== 'quieta') { this.larga(); this.cb.aviso('Encomenda perdida', 'A moto saiu de lá. Fale com o Davi', 3.4); } }
    this.hud();
  }
  private hud() { const o = this.pedido, h = o ? `<b>${o.pegou ? `Leve a ${MOTOS[o.nome].nome} pro Davi` : `Roube a ${MOTOS[o.nome].nome}`}</b><span>${reais(pagaODavi(o.nome))}</span>` : ''; if (h === this.antes) return; this.faixa.innerHTML = this.antes = h; this.faixa.classList.toggle('some', !h); }
}
