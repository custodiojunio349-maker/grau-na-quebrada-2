import { AVENIDA, LINHAS, LINHAS_X, favelaEm, linha, rota, rotaAte } from './mundo/cidade/tracado';
import { VIDA_VIATURA } from './roubo';
import { bateNoCarro, type Carro, type Transito } from './mundo/cidade/transito';

/** Patrulha da Vila: só a lógica (ronda, perseguição e nível de procurado). O desenho fica em viatura.ts. */
const limita = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v), volta = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const VE = 46, RONDA = 2, VMAX = [0, 17, 21, 25], CALOR = [0, 0, 5, 12];
export const MULTA = [0, 60, 140, 300];
/** segundos fora da vista pra despistar */
export const SUMIR = [0, 8, 11, 14];
export interface Visto { x: number; z: number; v: number; rumo: number; vx: number; vz: number; manobra: boolean; /** dá pra ser abordado (não está no meio de uma troca) */ parado: boolean }
export type Aviso = { tipo: 'viu' | 'subiu' | 'despistou' | 'pegou'; nivel: number };
interface Unidade { c: Carro; modo: 'ronda' | 'cerco' | 'sai'; ve: boolean; tVe: number; caminho: [number, number][]; tRota: number; desvio: number; re: number; lenta: number; trava: number; perto: number; /** dano levado, e segundos parada depois de quebrar */ dano: number; quebrada: number; fim: { x: number; z: number } }
interface Rua { livre(x: number, z: number, y: number): boolean; parede(x: number, z: number, r: number): { dx: number; dz: number } | null; altura(x: number, z: number): number }

export class Policia {
  unidades: Unidade[] = []; nivel = 0; some = 0; calor = 0; ligada = true; /** segundos sem a patrulha ligar pro jogador */ folga = 0; private suspeita = 0; private ult = { x: 0, z: 0 };
  constructor(private tr: Transito, private rua: Rua, private rnd: () => number = Math.random) { for (let k = 0; k < RONDA; k++) this.nova(); }
  private nova(longe?: { x: number; z: number }) { const u: Unidade = { c: this.tr.viatura(longe), modo: 'ronda', ve: false, tVe: this.rnd() * 0.2, caminho: [], tRota: 0, desvio: 0, re: 0, lenta: 0, trava: 0, perto: 0, dano: 0, quebrada: 0, fim: { x: 0, z: 0 } }; this.unidades.push(u); return u; }
  /** viaturas fora do trânsito normal, com sirene */
  get soltas() { return this.unidades.filter(u => u.modo !== 'ronda').map(u => u.c); }
  get cercando() { return this.unidades.filter(u => u.modo === 'cerco'); }
  /** segundos que faltam escondido pra despistar (0 = estão te vendo) */
  get falta() { return this.nivel && this.some > 0.4 ? Math.max(0, SUMIR[this.nivel] - this.some) : 0; }
  /** tiro ou explosão numa viatura; devolve true se ela quebrou agora */
  acerta(u: Unidade, dano: number, j: { x: number; z: number }) { if (u.quebrada) return false; if (u.modo === 'ronda') { u.modo = 'sai'; u.fim = { x: j.x, z: j.z }; this.tr.tira(u.c); Object.assign(u.c, { plano: null, naCurva: false }); } u.dano += dano; if (u.dano < VIDA_VIATURA) return false; u.quebrada = 28; u.modo = 'sai'; u.ve = false; u.perto = 0; this.reforco = 9; return true; }
  private reforco = 0;
  /** caminho sem prédio entre dois pontos */
  linhaLivre(x0: number, z0: number, x1: number, z1: number) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 2.5); for (let k = 1; k < n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (!this.rua.livre(x, z, this.rua.altura(x, z) + 1.3)) return false; } return true; }
  /** muda o nível de procurado na hora (missão e painel do dono) */
  poe(nivel: number, j: { x: number; z: number }) { nivel = limita(nivel, 0, 3); if (!nivel) { this.solta(j); return; } this.nivel = nivel; this.calor = CALOR[nivel]; this.some = this.folga = 0; this.ult = { x: j.x, z: j.z }; this.chama(j); }
  /** esquece o jogador: as viaturas vão embora */
  solta(j: { x: number; z: number }, folga = 5) { this.nivel = this.calor = this.some = this.suspeita = 0; this.folga = folga; for (const u of this.unidades) { u.perto = 0; if (u.modo === 'cerco') { u.modo = 'sai'; u.tRota = 0; let m = -1; for (const x of LINHAS_X) for (const z of LINHAS.slice(1)) { const d = Math.hypot(x - j.x, z - j.z), v = this.rnd() * 60 + (d > 130 && d < 260 ? 100 : 0); if (v > m) { m = v; u.fim = { x, z }; } } } } }
  /** garante uma viatura por nível na perseguição, as mais perto primeiro */
  private chama(j: { x: number; z: number }) {
    while (this.unidades.filter(u => !u.quebrada).length < Math.max(RONDA, this.nivel) && this.unidades.length < 6) this.nova(j); const d = (u: Unidade) => Math.hypot(u.c.x - j.x, u.c.z - j.z), livres = this.unidades.filter(u => u.modo !== 'cerco' && !u.quebrada).sort((a, b) => d(a) - d(b));
    for (let n = this.cercando.length; n < this.nivel && livres.length; n++) { const u = livres.shift()!; u.modo = 'cerco'; u.tRota = u.trava = u.lenta = u.re = 0; this.tr.tira(u.c); Object.assign(u.c, { plano: null, naCurva: false }); }
  }
  private devolve(u: Unidade, j: { x: number; z: number }) { u.modo = 'ronda'; u.trava = u.lenta = u.re = u.dano = u.quebrada = 0; this.tr.poe(u.c, j); if (!this.tr.carros.includes(u.c)) this.tr.carros.push(u.c); }

  passo(dt: number, j: Visto): Aviso | null {
    let av: Aviso | null = null; this.folga = Math.max(0, this.folga - dt); let visto = false;
    for (const u of this.unidades) { if ((u.tVe -= dt) <= 0) { u.tVe = 0.15; const d = Math.hypot(u.c.x - j.x, u.c.z - j.z); u.ve = d < (u.modo === 'cerco' ? 62 : VE) && this.linhaLivre(u.c.x, u.c.z, j.x, j.z); } if (u.quebrada) u.ve = false; if (u.ve && u.modo !== 'sai') visto = true; } if (this.reforco > 0 && (this.reforco -= dt) <= 0 && this.nivel) this.chama(j);
    if (!this.ligada) { if (this.nivel) this.solta(j); } else if (visto && !this.folga) {
      if (!this.nivel) { this.suspeita = j.manobra ? this.suspeita + dt : Math.max(0, this.suspeita - dt); if (this.suspeita > 0.6) { this.nivel = 1; this.calor = this.some = this.suspeita = 0; this.ult = { x: j.x, z: j.z }; this.chama(j); av = { tipo: 'viu', nivel: 1 }; } }
      else if (j.manobra) { this.calor += dt; if (this.nivel < 3 && this.calor > CALOR[this.nivel + 1]) { this.nivel++; this.chama(j); av = { tipo: 'subiu', nivel: this.nivel }; } }
    }
    if (this.nivel) {
      if (this.cercando.some(u => u.ve)) { this.some = 0; this.ult = { x: j.x + j.vx * 0.5, z: j.z + j.vz * 0.5 }; } else if ((this.some += dt) > SUMIR[this.nivel]) { av = { tipo: 'despistou', nivel: this.nivel }; this.solta(j); }
      if (this.nivel) for (const u of this.cercando) { const d = Math.hypot(u.c.x - j.x, u.c.z - j.z); u.perto = j.parado && d < 12.5 && Math.abs(j.v) < 1.3 && Math.abs(u.c.v) < 5 && u.ve ? u.perto + dt : 0; if (u.perto > 1.7) { av = { tipo: 'pegou', nivel: this.nivel }; this.solta(j, 9); break; } }
    }
    for (const u of this.unidades) {
      if (u.quebrada) { u.c.v = Math.max(0, u.c.v - 9 * dt); u.c.x += Math.sin(u.c.rumo) * u.c.v * dt; u.c.z += Math.cos(u.c.rumo) * u.c.v * dt; const b = this.rua.parede(u.c.x, u.c.z, 1.6); if (b) { u.c.x += b.dx; u.c.z += b.dz; u.c.v = 0; } if ((u.quebrada = Math.max(0.01, u.quebrada - dt)) < 0.02 && Math.hypot(u.c.x - j.x, u.c.z - j.z) > 45) this.devolve(u, j); continue; }
      if (u.modo === 'ronda') continue; const d = Math.hypot(u.c.x - j.x, u.c.z - j.z); if (u.modo === 'cerco') { this.dirige(u, u.ve ? j : this.ult, u.ve ? j : null, VMAX[this.nivel] || 17, dt); if (u.trava > 7 || d > 210) { this.tr.poe(u.c, j); u.trava = 0; u.tRota = 0; } } else { this.dirige(u, u.fim, null, 12, dt); if (u.trava > (u.ve ? 9 : 5) || !u.ve && (d > 85 || Math.hypot(u.c.x - u.fim.x, u.c.z - u.fim.z) < 12 && d > 60)) this.devolve(u, j); }
    }
    if (!this.nivel && this.unidades.length > RONDA) { const k = this.unidades.findIndex(u => u.modo === 'ronda' && Math.hypot(u.c.x - j.x, u.c.z - j.z) > 90); if (k >= 0) { this.tr.tira(this.unidades[k].c); this.unidades.splice(k, 1); } }
    return av;
  }

  /** ponto alguns metros à frente no caminho, já na mão certa da rua */
  private mira(u: Unidade, L: number): { x: number; z: number; curva: number } {
    const p = u.caminho; let falta = L, curva = 99, soma = 0; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], t = Math.hypot(bx - ax, bz - az); if (t < 0.01) continue; const ux = (bx - ax) / t, uz = (bz - az) / t; soma += t; if (curva > 98 && i < p.length - 1) { const [cx, cz] = p[i + 1], q = Math.hypot(cx - bx, cz - bz) || 1; if ((ux * (cx - bx) + uz * (cz - bz)) / q < 0.7) curva = soma; } if (falta <= t || i === p.length - 1) { const k = Math.min(falta, t), larga = Math.abs(uz) < 0.5 && linha(az) === AVENIDA, o = (larga ? 4.6 : 1.7) + u.desvio; return { x: ax + ux * k - uz * o, z: az + uz * k + ux * o, curva }; } falta -= t; } const f = p[p.length - 1] ?? [u.c.x, u.c.z]; return { x: f[0], z: f[1], curva };
  }
  private dirige(u: Unidade, alvo: { x: number; z: number }, j: Visto | null, vmax: number, dt: number) {
    const c = u.c, s = Math.sin(c.rumo), q = Math.cos(c.rumo); if ((u.tRota -= dt) <= 0) { u.tRota = 0.4; const morro = favelaEm(alvo.x, alvo.z) || favelaEm(c.x, c.z); u.caminho = (morro ? rotaAte : rota)(c.x, c.z, alvo.x, alvo.z); if (morro) u.caminho.pop(); }
    const d = Math.hypot(alvo.x - c.x, alvo.z - c.z), direto = !!j && d < 24; let m = direto ? { x: alvo.x, z: alvo.z, curva: 99 } : this.mira(u, 5 + c.v * 0.5), quer = vmax;
    /* desvia de carro na frente; se não der, segue atrás dele */
    let perto = 99, lado = 0, vo = 0; for (const o of [...this.tr.carros, ...this.soltas]) { if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, f = dx * s + dz * q, l = dz * s - dx * q; if (f > 0 && f < 8 + c.v * 0.9 && Math.abs(l) < 2.1 && f < perto) { perto = f; lado = l; vo = o.v * Math.cos(o.rumo - c.rumo); } } /* l positivo = à direita */
    const folgaRua = Math.abs(volta(c.rumo) % (Math.PI / 2)) < 0.4; u.desvio += limita((perto < 90 && folgaRua ? (lado > -0.3 ? -3 : 1.6) : 0) - u.desvio, -6 * dt, 5 * dt); if (perto < 7) quer = Math.min(quer, Math.max(vo, 2.5) + (perto - 4.6) * 1.5);
    if (direto && u.desvio) { m = { ...m, x: m.x - q * u.desvio, z: m.z + s * u.desvio }; }
    const erro = volta(Math.atan2(m.x - c.x, m.z - c.z) - c.rumo), a = Math.abs(erro); if (m.curva < 90) quer = Math.min(quer, Math.sqrt(49 + 11 * Math.max(0, m.curva - 5))); if (a > 0.9) quer = Math.min(quer, 5); else if (a > 0.4) quer = Math.min(quer, 10);
    if (j && d < 40) quer = Math.min(quer, Math.max(0, j.v * Math.cos(j.rumo - c.rumo)) + (d - 6) * 0.9); quer = Math.max(0, quer); if (!direto && d < 5) quer = 0;
    if (u.re > 0) { u.re -= dt; quer = -4; } c.freia = quer < c.v - 0.6; c.v += limita(quer - c.v, -11 * dt, 6.5 * dt); const giro = limita(erro * 3.2, -1, 1) * Math.min(2.3, 0.5 + Math.abs(c.v) * 0.28) * limita(Math.abs(c.v) * 2, 0, 1) * (c.v < 0 ? -1 : 1); c.rumo += giro * dt;
    const ax = c.x, az = c.z; c.x += Math.sin(c.rumo) * c.v * dt; c.z += Math.cos(c.rumo) * c.v * dt;
    for (const k of [1.6, 0, -1.6]) { const px = c.x + Math.sin(c.rumo) * k, pz = c.z + Math.cos(c.rumo) * k, b = this.rua.parede(px, pz, 0.9); if (b) { c.x += b.dx; c.z += b.dz; if (Math.hypot(b.dx, b.dz) > 0.02) c.v *= 1 - 2.5 * dt; } let n = this.tr.bate(px, pz, 0.85); if (n) n.c.susto = 1; if (!n) for (const o of this.soltas) if (o !== c && (n = bateNoCarro(o, px, pz, 0.85))) break; if (n) { const h = Math.hypot(n.dx, n.dz), z = Math.min(1, (9 * dt) / (h || 1)); c.x += n.dx * z; c.z += n.dz * z; c.v = Math.min(c.v, Math.max(2, n.c.v)); } }
    /* ficou preso: dá ré; preso muito tempo: outra viatura assume */
    const andou = Math.hypot(c.x - ax, c.z - az) / dt; const presa = quer > 2 || (perto < 7 && d > 13); if (presa && andou < 1) u.lenta += dt; else u.lenta = Math.max(0, u.lenta - dt * 0.5); if (presa && andou < 2) u.trava += dt; else if (andou > 4) u.trava = 0; if (u.lenta > 1.1 && u.re <= 0) { u.re = 0.8 + this.rnd() * 1.2; u.lenta = 0; }
  }
  /** o jogador (ou outra coisa) encostou numa viatura em perseguição? */
  bate(x: number, z: number, r: number) { for (const u of this.unidades) if (u.modo !== 'ronda') { const b = bateNoCarro(u.c, x, z, r); if (b) return b; } return null; }
}
