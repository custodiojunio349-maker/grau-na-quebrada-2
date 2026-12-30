import type { Entrada } from './fisica/moto';
import { entradaVazia } from './fisica/moto';

export type Acao = 'gas' | 'freioT' | 'freioD' | 'grau' | 'pe' | 'esq' | 'dir' | 'disco' | 'derrapa';
const TECLAS: Record<string, Acao> = { KeyW: 'gas', ArrowUp: 'gas', KeyS: 'freioT', ArrowDown: 'freioT', KeyA: 'esq', ArrowLeft: 'esq', KeyD: 'dir', ArrowRight: 'dir', Space: 'grau', ShiftLeft: 'freioD', ShiftRight: 'freioD', KeyZ: 'pe', KeyQ: 'disco', KeyX: 'derrapa' };
const limita = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** botões da direita e o pé: ação, texto, força regulável, tecla */
const BOTOES: [Acao, string, string, boolean, string][] = [
  ['gas', 'GÁS', 'Acelerar', true, 'W'], ['disco', '<em>FREIO<br>E RÉ</em><em>RÉ</em>', 'Freio a disco: segure pra frear e, parado, dar ré', true, 'Q'], ['grau', '', 'Dar grau', false, 'Espaço'], ['freioT', 'FREIO<br>DE TRÁS', 'Freio de trás', true, 'S'], ['freioD', 'FREIO DA<br>FRENTE', 'Freio da frente', true, 'Shift'], ['derrapa', 'DERRAPAR', 'Derrapar', false, 'X'], ['pe', 'PÉ NO<br>CHÃO', 'Pé no chão', false, 'Z'],
];

/** desenho do disco de freio: pista de metal com furos, miolo escuro e a pinça vermelha */
const furos = Array.from({ length: 24 }, (_, k) => { const a = (k * Math.PI) / 12, r = k % 2 ? 37.5 : 43; return `<circle cx="${(50 + r * Math.cos(a)).toFixed(1)}" cy="${(50 + r * Math.sin(a)).toFixed(1)}" r="1.9"/>`; }).join('');
const DISCO = `<svg viewBox="0 0 100 100" aria-hidden="true"><g class="roda"><circle cx="50" cy="50" r="40" fill="none" stroke="#c3c9d0" stroke-width="17"/><path d="M50 10a40 40 0 0 1 40 40M50 90a40 40 0 0 1-40-40" fill="none" stroke="#e9edf1" stroke-width="17"/><g fill="#33373e">${furos}</g></g><circle cx="50" cy="50" r="31.500" fill="#1c1210"/><path d="M71.600 14.100A41.900 41.900 0 0 1 91.900 50" fill="none" stroke="#d92b1c" stroke-width="16"/></svg>`;

/** marcas de pneu em curva com a moto de lado na ponta */
const RISCOS = '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke-linecap="butt"><path d="M6 66C28 68 48 59 57 38" stroke="#0b0b0d" stroke-width="11"/><path d="M6 66C28 68 48 59 57 38" stroke="#5a5148" stroke-width="11" stroke-dasharray="2.500 5"/></g><g fill="#fff" stroke="#0003"><circle cx="19" cy="52" r="7"/><circle cx="30" cy="47" r="5"/><circle cx="11" cy="44" r="4.500"/></g><g transform="translate(62 28) rotate(52)"><rect x="-4.500" y="-25" width="9" height="16" rx="4" fill="#111"/><rect x="-5.500" y="9" width="11" height="17" rx="4.500" fill="#111"/><path d="M-5-10L0-15 5-10 6 14 0 20-6 14Z" fill="#d2331a"/><path d="M-14-9L0-12 14-9" fill="none" stroke="#111" stroke-width="3.500" stroke-linecap="round"/></g></svg>';

/**
 * Teclado e toque. No toque, gás e freios são reguláveis: encostar dá força total
 * e arrastar o dedo pra baixo alivia. A direção são duas setinhas: um toque curto corrige, segurar vira cada vez mais.
 */
export class Controles {
  readonly entrada: Entrada = entradaVazia();
  sensibilidade = 1;
  /** grau automático: toque rápido liga e fica; outro toque desliga. Segurar também vale */
  umToque = true; /** o freio desliga o grau que ficou ligado? no grau controlado, só depois que a frente desce */ freioDesliga = () => true; private tGrau = 0; private desligou = false;
  /** andando a pé: x = direita, y = pra frente */
  readonly andar = { x: 0, y: 0, corre: false };
  private forca: Record<Acao, Map<string, number>> = { gas: new Map(), freioT: new Map(), freioD: new Map(), grau: new Map(), pe: new Map(), esq: new Map(), dir: new Map(), disco: new Map(), derrapa: new Map() };
  private botao: Partial<Record<Acao, HTMLElement>> = {}; private alvoDir = 0; private manche = { x: 0, y: 0 };
  private bolinha!: HTMLElement;

  constructor(caixa: HTMLElement, private ativo: () => boolean) {
    for (const [a, txt, nome, regula, tecla] of BOTOES) {
      const b = document.createElement('button'); b.className = 'moto b-' + a; b.setAttribute('aria-label', nome); b.innerHTML = `<i></i>${a === 'disco' ? DISCO : a === 'derrapa' ? RISCOS : a === 'grau' ? '<img alt="" draggable="false">' : ''}<span>${txt}<kbd>${tecla}</kbd></span>`; this.botao[a] = b; caixa.append(b); let y0 = 0;
      this.dedo(b, e => { y0 = e.clientY; if (a === 'grau') this.aperta('p' + e.pointerId, true); else this.muda(a, 'p' + e.pointerId, 1); }, e => { if (!regula || !this.forca[a].has('p' + e.pointerId)) return; const curso = b.offsetHeight * 0.75; if (e.clientY < y0) y0 = e.clientY; this.muda(a, 'p' + e.pointerId, limita(1 - (e.clientY - y0) / curso, 0.12, 1)); }, e => { if (a === 'grau') this.aperta('p' + e.pointerId, false); else this.muda(a, 'p' + e.pointerId, 0); });
    }
    /* as duas setinhas ficam na mesma caixa: dá pra escorregar o dedo de uma pra outra sem soltar */
    const v = document.createElement('div'); v.id = 'setas'; v.className = 'moto'; v.innerHTML = '<button aria-label="Virar para a esquerda"><svg viewBox="0 0 40 40"><path d="M25 7L11 20l14 13"/></svg><kbd>A</kbd></button><button aria-label="Virar para a direita"><svg viewBox="0 0 40 40"><path d="M15 7l14 13-14 13"/></svg><kbd>D</kbd></button>'; [this.botao.esq, this.botao.dir] = [...v.children] as HTMLElement[]; caixa.append(v);
    const vira = (e: PointerEvent) => { const r = v.getBoundingClientRect(), dir = e.clientX > r.left + r.width / 2, k = 'p' + e.pointerId; if (this.forca[dir ? 'dir' : 'esq'].has(k)) return; this.forca[dir ? 'esq' : 'dir'].delete(k); this.muda(dir ? 'dir' : 'esq', k, 1); }; this.dedo(v, vira, vira, e => { this.forca.esq.delete('p' + e.pointerId); this.muda('dir', 'p' + e.pointerId, 0); });
    const m = document.createElement('div'); m.id = 'manche'; m.className = 'ape'; m.innerHTML = '<i></i>'; this.bolinha = m.querySelector('i')!; caixa.append(m);
    const anda = (e: PointerEvent) => { const r = m.getBoundingClientRect(), R = r.width * 0.38; let x = (e.clientX - r.left - r.width / 2) / R, y = -(e.clientY - r.top - r.height / 2) / R; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } this.manche = d < 0.12 ? { x: 0, y: 0 } : { x, y }; this.junta(); }; this.dedo(m, anda, anda, () => { this.manche = { x: 0, y: 0 }; this.junta(); });
    addEventListener('keydown', e => { const a = TECLAS[e.code]; if (!a || !this.ativo()) return; e.preventDefault(); if (e.repeat) return; if (a === 'grau') this.aperta(e.code, true); else this.muda(a, e.code, 1); }); addEventListener('keyup', e => { const a = TECLAS[e.code]; if (a === 'grau') this.aperta(e.code, false); else if (a) this.muda(a, e.code, 0); }); addEventListener('blur', () => this.solta());
  }
  private dedo(el: HTMLElement, desce: (e: PointerEvent) => void, move: (e: PointerEvent) => void, sobe: (e: PointerEvent) => void) {
    let id = -1; el.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== -1) return; id = e.pointerId; try { el.setPointerCapture(id); } catch { /* sem captura */ } desce(e); }); el.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) el.addEventListener(t, e => { if (e.pointerId === id) { id = -1; sobe(e); } }); el.addEventListener('contextmenu', e => e.preventDefault());
  }
  /** desliga o grau que ficou ligado por um toque */
  soltaGrau() { if (this.forca.grau.delete('trava')) this.junta(); }
  /** aperto do dedo ou da tecla no grau */
  private aperta(quem: string, v: boolean) {
    const g = this.forca.grau; if (!this.umToque) { this.muda('grau', quem, v); return; }
    if (v) { this.desligou = g.has('trava'); this.tGrau = performance.now(); if (this.desligou) this.soltaGrau(); else this.muda('grau', quem, 1); }
    else if (g.has(quem)) { if (performance.now() - this.tGrau < 280) g.set('trava', 1); this.muda('grau', quem, 0); }
  }
  muda(a: Acao, quem: string, v: number | boolean) { if (+v > 0 && (a === 'freioT' || a === 'freioD' || a === 'disco') && this.freioDesliga()) this.forca.grau.delete('trava'); if (+v > 0) this.forca[a].set(quem, +v); else this.forca[a].delete(quem); this.junta(); }
  solta() { for (const k of Object.keys(this.forca) as Acao[]) this.forca[k].clear(); this.manche = { x: 0, y: 0 }; this.junta(); }
  /** segurando a setinha a moto vai virando mais, até o máximo */
  quadro(dt: number) { const e = this.entrada, f = this.alvoDir - e.dir, p = 2 * this.sensibilidade * dt; e.dir = Math.abs(f) <= p ? this.alvoDir : e.dir + Math.sign(f) * p; }
  private junta() {
    const n = (a: Acao) => { let v = 0; for (const x of this.forca[a].values()) v = Math.max(v, x); return v; }, teclaDir = n('dir') - n('esq'), e = this.entrada;
    e.gas = n('gas'); e.freioT = n('freioT'); e.freioD = n('freioD'); e.grau = n('grau') ? 1 : 0; e.pe = n('pe') ? 1 : 0; e.disco = n('disco');
    e.derrapa = n('derrapa') ? 1 : 0; const d = Math.sign(teclaDir); if (!d || d !== Math.sign(this.alvoDir)) e.dir = d * 0.45 * Math.min(1.15, this.sensibilidade); this.alvoDir = d * Math.min(1, this.sensibilidade);
    const kx = teclaDir, ky = Math.sign(n('gas') - n('freioT')), t = Math.hypot(kx, ky); this.andar.x = t ? kx / t : this.manche.x; this.andar.y = t ? ky / t : this.manche.y; this.andar.corre = t ? n('freioD') > 0 : Math.hypot(this.manche.x, this.manche.y) > 0.9;
    for (const [a, b] of Object.entries(this.botao)) { const v = n(a as Acao); b.classList.toggle('on', v > 0); if (a !== 'esq' && a !== 'dir') (b.firstElementChild as HTMLElement).style.transform = `scaleY(${v})`; }
    this.bolinha.style.transform = `translate(${(this.manche.x * 60).toFixed(0)}%,${(-this.manche.y * 60).toFixed(0)}%)`;
  }
}
