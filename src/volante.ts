import type { Entrada } from './fisica/moto';
import { bateNoCarro, type Carro } from './mundo/cidade/transito';

const limita = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export interface Pancada { dx: number; dz: number; vx: number; vz: number; motivo: string }
/** velocidade máxima (m/s) e arrancada de hatch, sedã, picape, perua e baú */
export const FICHA = [[30, 5.2], [34, 5.8], [31, 5], [29, 4.6], [23, 3.4]] as const;
/** cabem poucos carros largados na rua: o mais antigo some */
export const MAX_LARGADOS = 3;
/** Direção de carro: gás, freio (que vira ré), freio de mão e volante. */
export class Volante {
  /** o que você está dirigindo */ c: Carro | null = null; /** carros roubados fora do trânsito, com o que você dirige junto */ carros: Carro[] = []; private volta = 0; private pe = false;
  /** carro roubado sai do trânsito e fica parado aqui */
  recebe(c: Carro) { c.v = 0; c.freia = false; this.carros.push(c); while (this.carros.length > MAX_LARGADOS) { const k = this.carros.findIndex(o => o !== this.c); this.carros.splice(k, 1); } }
  tira(c: Carro) { this.carros = this.carros.filter(o => o !== c); if (this.c === c) this.c = null; }
  perto(x: number, z: number, r = 1.5) { let m: Carro | null = null, d = 9; for (const c of this.carros) if (c !== this.c && bateNoCarro(c, x, z, r)) { const e = Math.hypot(c.x - x, c.z - z); if (e < d) { d = e; m = c; } } return m; }
  /** carro largado que está neste ponto */
  bate(x: number, z: number, r: number) { for (const c of this.carros) if (c !== this.c) { const b = bateNoCarro(c, x, z, r); if (b) return b; } return null; }
  entra(c: Carro) { this.c = c; this.volta = 0; this.pe = false; }
  sai() { if (this.c) { this.c.v = 0; this.c.freia = false; } this.c = null; }
  /** anda um passo; devolve a força da batida e no que bateu */
  passo(dt: number, e: Entrada, empurra: (x: number, z: number, r: number) => Pancada | null): { forca: number; motivo: string } | null {
    const c = this.c; if (!c) return null; const [max, arranca] = FICHA[c.tipo], freio = Math.max(e.disco, e.freioT, e.freioD), antes = c.v;
    /* o mesmo pedal freia e, com o carro parado, dá ré: tem que parar primeiro */ if (freio <= 0) this.pe = false; else if (Math.abs(c.v) < .4 || c.v < 0) this.pe = true;
    if (e.gas > 0) c.v += (c.v < 0 ? 9 : arranca * (1 - (c.v / max) ** 2)) * e.gas * dt; else if (freio > 0 && this.pe && c.v <= .4) c.v = Math.max(-5.5, c.v - 3.6 * freio * dt); else if (freio > 0) c.v = c.v > 0 ? Math.max(0, c.v - 11 * freio * dt) : Math.min(0, c.v + 11 * dt); else c.v = Math.sign(c.v) * Math.max(0, Math.abs(c.v) - (c.v < 0 ? 3 : .8 + c.v * .05) * dt);
    if (e.derrapa && c.v > 0) c.v = Math.max(0, c.v - 5 * dt); c.freia = freio > 0 && antes > .4 || e.derrapa > 0;
    this.volta += limita(e.dir - this.volta, -4.5 * dt, 4.5 * dt); const v = Math.abs(c.v), giro = Math.min(v * Math.tan(.62 * Math.abs(this.volta)) / 2.5, (e.derrapa ? 13 : 8.5) / Math.max(v, 3)); c.rumo -= giro * Math.sign(this.volta) * Math.sign(c.v || 1) * dt;
    /* em passinhos, pra não atravessar parede fina */ const n = Math.max(1, Math.ceil(v * dt / .3)); let forca = 0, motivo = '';
    for (let k = 0; k < n; k++) {
      c.x += Math.sin(c.rumo) * c.v * dt / n; c.z += Math.cos(c.rumo) * c.v * dt / n;
      for (const f of [1.25, 0, -1.25]) { const s = Math.sin(c.rumo), q = Math.cos(c.rumo), b = empurra(c.x + s * f, c.z + q * f, .86); if (!b) continue; c.x += b.dx; c.z += b.dz; const l = Math.hypot(b.dx, b.dz) || 1, nx = b.dx / l, nz = b.dz / l, fora = -((s * c.v - b.vx) * nx + (q * c.v - b.vz) * nz); if (fora > .2) { if (fora > forca) { forca = fora; motivo = b.motivo; } c.v += (s * nx + q * nz) * fora * 1.1; if (Math.abs(c.v) < .2) c.v = 0; } }
    }
    return forca > .8 ? { forca, motivo } : null;
  }
  /** giro do motor (0 a 1) e marcha, pro painel e pro som */
  get marcha() { const v = Math.abs(this.c?.v ?? 0); return 1 + [4, 9, 15, 22].filter(k => v > k).length; }
  get giro() { const v = Math.abs(this.c?.v ?? 0), m = [0, 4, 9, 15, 22, 36], k = this.marcha; return .22 + .68 * limita((v - m[k - 1] * .6) / (m[k] - m[k - 1] * .6), 0, 1); }
}
