// @ts-expect-error só existe nos testes
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
/* as imagens do jogo são desenhadas num canvas, que não existe aqui: um de mentira basta */
vi.hoisted(() => { const g: any = new Proxy({}, { get: (_, k) => k === 'canvas' ? {} : () => g, set: () => true }); (globalThis as any).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => g }) }; });
import { QUALIDADE, fraco } from '../src/ajustes';
import { ORDEM } from '../src/config/loja';
import { abreMoto } from '../src/modelos/arquivos';
import { NOMES_CARRO, abreCarros, geoCarro, medidas, parteDe } from '../src/modelos/carros3d';
import { bxg, simples } from '../src/modelos/geometria';
import { ARQUIVOS } from '../src/modelos/lista';
import { ARQUIVO_CARROS } from '../src/modelos/listaCarros';
import { sorteio } from '../src/mundo/cidade/tracado';
import { MOTO, TIPOS, Transito } from '../src/mundo/cidade/transito';

const P = (p: string) => new URL('../public/assets/' + p, import.meta.url), abre = (arq: string) => { const w: any = {}; new Function('window', readFileSync(P(arq), 'utf8'))(w); return w; };
describe('carros feitos no Blender', () => {
  abreCarros(abre(`carros/${ARQUIVO_CARROS}.js`).CARROS);
  it('um arquivo só, sem sobra', () => expect(readdirSync(P('carros/'))).toEqual([ARQUIVO_CARROS + '.js']));
  it.each(NOMES_CARRO.map((n, k) => [n, k] as const))('%s: três desenhos, cada um mais leve, do tamanho da batida', (n, k) => {
    expect(TIPOS[k].nome).toBe(n); const T = (['perto', 'longe', 'mini'] as const).map(q => geoCarro([parteDe(n, q)])), tri = T.map(g => g.index!.count / 3); expect(tri[0]).toBeLessThan(9000); expect(tri[1]).toBeLessThan(tri[0] * .4); expect(tri[2]).toBeLessThan(1000);
    for (const g of T) { g.computeBoundingBox(); const b = g.boundingBox!; expect(Math.abs(b.max.z - TIPOS[k].c)).toBeLessThan(.22); expect(Math.abs(b.max.x - TIPOS[k].l)).toBeLessThan(.25); const a = g.attributes.asp; let farol = 0, lanterna = 0, cor = 0; for (let i = 0; i < a.count; i++) { const m = Math.floor(a.getX(i) / 2); if (m === 1) cor++; if (m === 2) farol++; if (m === 3) lanterna++; } expect(cor && farol && lanterna).toBeTruthy(); }
    const e = medidas(k); expect(e.eixos).toHaveLength(2); expect(e.rr).toBeGreaterThan(.25);
  });
});
describe('gráficos leves', () => {
  it.each([...ORDEM])('%s tem uma lista de triângulos bem menor, com os mesmos pontos', n => { const d = abreMoto(abre(`motos/${ARQUIVOS[n]}.js`).MOTOS[n]); let a = 0, b = 0; for (const q of Object.values(d.partes)) { a += q.i.length; b += (q.l ?? q.i).length; if (q.l) { expect(q.l.length % 3).toBe(0); expect(q.l.reduce((m, v) => Math.max(m, v), 0)).toBeLessThan(q.a.length); } } expect(b).toBeLessThan(a * .5); });
  it('cada nível pesa menos que o seguinte', () => { const { leve: l, medio: m, alto: a } = QUALIDADE; for (const k of ['carros', 'gente', 'motos', 'pilotos', 'alcance', 'troca', 'visao', 'nitidez', 'sombra'] as const) { expect(l[k]).toBeLessThan(m[k]); expect(m[k]).toBeLessThan(a[k]); } });
  it('só celular simples já começa no leve', () => { const ua = 'Mozilla/5.0 (Linux; Android 11)'; expect(fraco({ userAgent: ua, maxTouchPoints: 5, deviceMemory: 3, hardwareConcurrency: 8 })).toBe(true); expect(fraco({ userAgent: ua, maxTouchPoints: 5, deviceMemory: 8, hardwareConcurrency: 8 })).toBe(false); expect(fraco({ userAgent: 'Windows NT 10', maxTouchPoints: 0, deviceMemory: 4, hardwareConcurrency: 4 })).toBe(false); });
  it('simplificar respeita só o pedaço que é desenhado', () => { const g = bxg(1, 1, 1), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(.5), 3)); g.setAttribute('asp', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); const todo = simples(g, .01).index!.count; g.setIndex([...Array.from(g.index!.array), ...Array.from(g.index!.array)]); g.setDrawRange(0, g.index!.count / 2); expect(simples(g, .01).index!.count).toBe(todo); });
});
describe('motoqueiros no trânsito', () => {
  it('quantidade separa carro de moto e dá pra zerar', () => { const T = new Transito(10, sorteio(3)); T.quantidade(12, 5); const c = () => [T.carros.filter(q => q.tipo !== MOTO).length, T.carros.filter(q => q.tipo === MOTO).length]; expect(c()).toEqual([12, 5]); T.quantidade(4, 0); expect(c()).toEqual([4, 0]); T.quantidade(4, 9); expect(c()).toEqual([4, 9]); });
  it('rodam pela cidade, mais rápido que os carros, sem se amontoar nem sumir', () => {
    const T = new Transito(12, sorteio(11)); T.quantidade(12, 6); const d = new Map<number, number>(); let emp = 0;
    for (let k = 0; k < 60 * 90; k++) { const antes = T.carros.map(c => [c, c.x, c.z] as const); T.passo(1 / 60, [], null); for (const [c, x, z] of antes) { const q = Math.hypot(c.x - x, c.z - z); if (q < 3) d.set(c.id, (d.get(c.id) ?? 0) + q); if ((c.empina ?? 0) > .3) { emp++; expect(c.tipo).toBe(MOTO); } expect(Number.isFinite(c.x + c.z + c.v)).toBe(true); } }
    const m = (moto: boolean) => { const l = T.carros.filter(c => (c.tipo === MOTO) === moto).map(c => d.get(c.id) ?? 0); return l.reduce((a, b) => a + b, 0) / l.length; }; expect(T.carros.filter(c => c.tipo === MOTO)).toHaveLength(6); expect(m(true)).toBeGreaterThan(200); expect(m(true)).toBeGreaterThan(m(false)); expect(emp).toBeGreaterThan(0);
  });
});
