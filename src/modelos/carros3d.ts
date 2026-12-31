import * as THREE from 'three';
import { abre, baixa, type Parte } from './arquivos';
import { ARQUIVO_CARROS } from './listaCarros';

/** Carros feitos no Blender (veja ferramentas/carros). Cada um tem três desenhos: de perto, de longe e bem de longe. */
export type Nivel = 'perto' | 'longe' | 'mini';
export const NOMES_CARRO = ['hatch', 'seda', 'picape', 'perua', 'bau'] as const;
interface Cru { escala: number; partes: Record<string, [number, number, number]>; cores: [string, number, number][]; nomes: string[]; medidas: Record<string, { c: number; l: number; rr: number; eixos: number[] }>; dados: string }
interface Aberto extends Omit<Cru, 'dados' | 'partes'> { partes: Record<string, Parte> }
let pronto: Aberto | null = null, pedido: Promise<void> | null = null;
export function abreCarros(c: Cru) { const t = atob(c.dados), b = new Uint8Array(t.length); for (let k = 0; k < b.length; k++) b[k] = t.charCodeAt(k); const partes: Record<string, Parte> = {}; for (const [g, q] of Object.entries(c.partes)) partes[g] = abre(b, q); pronto = { escala: c.escala, cores: c.cores, nomes: c.nomes, medidas: c.medidas, partes }; }
export const temCarros = () => !!pronto;
export function carregaCarros(): Promise<void> { return (pedido ??= baixa<Cru>('assets/carros/' + ARQUIVO_CARROS + '.js', () => { const w = window as unknown as { CARROS?: Cru }, c = w.CARROS; delete w.CARROS; return c; }).then(abreCarros, e => { pedido = null; throw e; })); }
export const medidas = (tipo: number) => pronto!.medidas[NOMES_CARRO[tipo]];

/** o que cada ponto é, somado na aspereza: 1 = pintura (recebe a cor do carro), 2 = farol, 3 = lanterna */
const MARCA = 2, _c = new THREE.Color();
/** Junta partes numa malha. Com `cor`, sai pintada e sem marcas (pro material comum); sem ela, a cor vem de cada carro. */
export function geoCarro(quais: string[], cor?: number): THREE.BufferGeometry {
  const D = pronto!, L = quais.map(q => D.partes[q]), nv = L.reduce((s, q) => s + q.a.length, 0), ni = L.reduce((s, q) => s + q.i.length, 0), p = new Float32Array(nv * 3), n = new Int8Array(nv * 3), c = new Float32Array(nv * 3), a = new Float32Array(nv * 2), u = new Float32Array(nv * 2), i = new Uint16Array(ni);
  const t = D.cores.map(([h, r, m]) => { _c.setHex(parseInt(h, 16)); return [_c.r, _c.g, _c.b, r, m, 0]; }), poe = (q: string, v: number[]) => { t[D.nomes.indexOf(q)] = v; }; if (cor === undefined) poe('cor', [1, 1, 1, .15, .15, 1]); else { _c.setHex(cor); poe('cor', [_c.r, _c.g, _c.b, .6, .1, 0]); }
  const fr = D.nomes.indexOf('lente'), la = D.nomes.indexOf('lanterna'); let o = 0, e = 0;
  for (const q of L) { p.set(Float32Array.from(q.p, v => v / D.escala), o * 3); n.set(q.n, o * 3); for (let k = 0; k < q.a.length; k++) { const m = t[q.m[k]], luz = q.a[k] / 40, s = .34 + .66 * luz, j = o + k, z = q.p[k * 3 + 2], marca = cor === undefined ? (q.m[k] === fr && z > 0 ? 2 : q.m[k] === la ? 3 : m[5]) : 0; c[j * 3] = m[0] * s; c[j * 3 + 1] = m[1] * s; c[j * 3 + 2] = m[2] * s; a[j * 2] = Math.min(.98, m[3] + (1 - luz) * .2) + marca * MARCA; a[j * 2 + 1] = m[4]; } for (let k = 0; k < q.i.length; k++) i[e + k] = q.i[k] + o; o += q.a.length; e += q.i.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('asp', new THREE.BufferAttribute(a, 2)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(new THREE.BufferAttribute(i, 1)); g.computeBoundingSphere(); return g;
}
export const parteDe = (nome: string, n: Nivel) => nome + (n === 'perto' ? '' : '_' + n);
