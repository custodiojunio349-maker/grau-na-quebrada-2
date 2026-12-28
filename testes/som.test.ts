import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ESTACOES, compoe, duracao, type Estacao } from '../src/som/musica';
/* as ferramentas de modelagem desenham texturas ao carregar: aqui um lápis de mentira basta */
const nada: any = new Proxy(() => nada, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nada), set: () => true }); (globalThis as any).document ??= { createElement: () => ({ getContext: () => nada }) };
const { Batch, bxg, mtx, simples, sph } = await import('../src/modelos/geometria');

describe('rádio', () => {
  const todas = (Object.keys(ESTACOES) as Estacao[]).flatMap(e => ESTACOES[e].faixas.map((f, i) => [e, i, f.nome] as const));
  it.each(todas)('%s %i: %s cabe no compasso e está na escala', (e, i) => {
    const f = compoe(e, i), fim = f.compassos * 16, F = ESTACOES[e].faixas[i], esc = e === 'varanda' ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10];
    expect(f.notas.length).toBeGreaterThan(300); expect(f.notas.length).toBeLessThan(1600); expect(duracao(f)).toBeGreaterThan(25); expect(duracao(f)).toBeLessThan(60);
    for (const n of f.notas) { expect(n.t).toBeGreaterThanOrEqual(0); expect(n.t).toBeLessThan(fim); expect(n.v).toBeGreaterThan(0); expect(n.v).toBeLessThanOrEqual(1); expect(Math.abs(n.p)).toBeLessThanOrEqual(1); if (['grave', 'baixo', 'pluck', 'corda', 'coro', 'solo'].includes(n.i)) { expect(esc).toContain((((n.n - F.tom) % 12) + 12) % 12); expect(n.n).toBeGreaterThan(20); expect(n.n).toBeLessThan(105); } }
  });
  it('a mesma faixa sai sempre igual, e as faixas são diferentes entre si', () => { expect(compoe('laje', 1)).toEqual(compoe('laje', 1)); expect(compoe('laje', 4)).toEqual(compoe('laje', 1)); expect(new Set(todas.map(([e, i]) => JSON.stringify(compoe(e, i).notas))).size).toBe(9); });
});
describe('peças leves', () => {
  const area = (g: THREE.BufferGeometry) => { const P = g.attributes.position as THREE.BufferAttribute, I = g.index!, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let s = 0; for (let k = 0; k < I.count; k += 3) { a.fromBufferAttribute(P, I.getX(k)); b.fromBufferAttribute(P, I.getX(k + 1)); c.fromBufferAttribute(P, I.getX(k + 2)); s += b.sub(a).cross(c.sub(a)).length() / 2; } return s; };
  it('juntar peças reaproveita pontos sem mudar a forma', () => { const b = new Batch(); b.add(bxg(1, 1, 1), 0xff0000).add(sph(1, 20, 16), 0x00ff00, mtx(5, 0, 0)); const g = b.build(new THREE.MeshBasicMaterial()).geometry; expect(g.attributes.position.count).toBeLessThan(g.index!.count / 2); expect(area(g)).toBeCloseTo(6 + 12.35, 0); });
  it('a versão de longe tem menos triângulos, o mesmo tamanho e as mesmas cores', () => { const b = new Batch(); b.add(sph(1, 40, 30), 0xff0000).add(bxg(2, .5, .5), 0x0000ff, mtx(0, 3, 0)); const g = b.build(new THREE.MeshBasicMaterial()).geometry, s = simples(g, .3); expect(s.index!.count).toBeLessThan(g.index!.count / 2); g.computeBoundingBox(); s.computeBoundingBox(); expect(s.boundingBox!.max.distanceTo(g.boundingBox!.max)).toBeLessThan(.25); expect(s.boundingBox!.min.distanceTo(g.boundingBox!.min)).toBeLessThan(.25); for (const v of s.attributes.normal.array) expect(Number.isFinite(v)).toBe(true); });
});
