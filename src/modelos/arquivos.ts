import type { NomeMoto } from '../config/fisica';
import { ARQUIVOS } from './lista';

/** uma parte da moto, já aberta, em números pequenos pra gastar pouca memória: p em passos de 1/ESCALA metro, n de -127 a 127, a (sombra dos cantos) de 0 a 40, i com três vértices por triângulo */
export interface Parte { p: Int16Array; n: Int8Array; m: Uint8Array; a: Uint8Array; i: Uint16Array; /** triângulos dos gráficos leves (mesmos vértices) */ l?: Uint16Array }
type P3 = [number, number, number];
export interface Desenho { yh: number; zh: number; ang: number; L: number; off: number; r: number; rf: number; pivo: P3; ds: P3; seat: P3; hand: P3; peg: P3; lean: number; carga: P3; farol: P3; farolNoCorpo: boolean; tras: P3; /** [cor, aspereza, metal] de cada material */ cores: [string, number, number][]; partes: Record<string, Parte> }
type Cru = Omit<Desenho, 'partes'> & { partes: Record<string, [number, number, number]>; leves?: Record<string, [number, number]>; dados: string };

const prontas = new Map<NomeMoto, Desenho>(), pedidos = new Map<NomeMoto, Promise<void>>(), NOMES = Object.keys(ARQUIVOS) as NomeMoto[];
/** abre os bytes: cada fileira guarda só a diferença pro valor anterior */
export function abre(b: Uint8Array, [nv, ni, o]: [number, number, number]): Parte {
  const p = new Int16Array(nv * 3), n = new Int8Array(nv * 3), m = b.slice(o + nv * 8, o + nv * 9), a = new Uint8Array(nv), i = new Uint16Array(ni), s8 = (v: number) => (v << 24) >> 24;
  for (let e = 0; e < 3; e++) for (let k = 0, v = 0, x = o + nv * e, y = o + nv * (e + 3); k < nv; k++) { const z = b[x + k] | (b[y + k] << 8); v += (z >>> 1) ^ -(z & 1); p[k * 3 + e] = v; }
  for (let k = 0, u = 0, w = 0, s = 0, q = o + nv * 6; k < nv; k++) { u = s8(u + b[q + k]); w = s8(w + b[q + nv + k]); s = (s + b[q + nv * 3 + k]) & 255; let x = u / 127, y = w / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(t)) * (y >= 0 ? 1 : -1); } const l = 127 / (Math.hypot(x, y, z) || 1); n[k * 3] = Math.round(x * l); n[k * 3 + 1] = Math.round(y * l); n[k * 3 + 2] = Math.round(z * l); a[k] = s; }
  for (let k = 0, novo = 0, q = o + nv * 10; k < ni; k++) { const d = b[q + k] | (b[q + ni + k] << 8); i[k] = d ? novo - d : novo++; } return { p, n, m, a, i };
}
const abreLeve = (b: Uint8Array, [n, o]: [number, number]) => { const i = new Uint16Array(n); for (let k = 0, v = 0; k < n; k++) { const z = b[o + k] | (b[o + n + k] << 8) | (b[o + n * 2 + k] << 16); v += (z >>> 1) ^ -(z & 1); i[k] = v; } return i; };
export function abreMoto(c: Cru): Desenho { const t = atob(c.dados), b = new Uint8Array(t.length); for (let k = 0; k < b.length; k++) b[k] = t.charCodeAt(k); const partes: Record<string, Parte> = {}; for (const [g, q] of Object.entries(c.partes)) partes[g] = abre(b, q); for (const [g, q] of Object.entries(c.leves ?? {})) partes[g].l = abreLeve(b, q); const { dados: _, leves: _l, ...resto } = c; return { ...resto, partes }; }

/** baixa um arquivo de desenho; se a internet falhar, tenta de novo sozinho */
export function baixa<T>(arq: string, pega: () => T | undefined, vezes = 3): Promise<T> {
  return new Promise((ok, erro) => {
    const s = document.createElement('script'); s.src = arq; const falhou = () => { s.remove(); if (vezes > 1) setTimeout(() => baixa(arq, pega, vezes - 1).then(ok, erro), 700); else erro(new Error('Não carregou: ' + arq)); };
    s.onerror = falhou; s.onload = () => { const c = pega(); if (!c) { falhou(); return; } s.remove(); ok(c); }; document.head.append(s);
  });
}
const pede = (n: NomeMoto) => baixa<Cru>(`assets/motos/${ARQUIVOS[n]}.js`, () => { const W = window as unknown as { MOTOS?: Record<string, Cru> }, c = W.MOTOS?.[n]; if (c) delete W.MOTOS![n]; return c; }).then(c => { prontas.set(n, abreMoto(c)); });
/** baixa uma moto (uma vez só); se a internet falhar, dá pra pedir de novo */
export function carregaMoto(n: NomeMoto): Promise<void> { let p = pedidos.get(n); if (!p) { p = pede(n); pedidos.set(n, p); p.catch(() => pedidos.delete(n)); } return p; }
export const temMoto = (n: NomeMoto) => prontas.has(n), prontasAgora = () => [...prontas.keys()];
/** baixa as que faltam. Com `calma`, uma por vez e com folga no meio, pra não engasgar quem já está jogando */
export async function carregaTodas(calma = false) { if (!calma) { await Promise.all(NOMES.map(carregaMoto)); return; } for (const n of NOMES) if (!prontas.has(n)) { await carregaMoto(n); await new Promise(r => setTimeout(r, 250)); } }
export function desenhoDe(n: NomeMoto): Desenho { const d = prontas.get(n); if (!d) throw new Error('Moto ainda não carregada: ' + n); return d; }
