// @ts-expect-error o projeto não usa os tipos do Node; aqui é só pra ler as gravações
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { MODELOS, ORDEM } from '../src/config/loja';
import { chaveVoz, todasAsFalas } from '../src/falas';
import { passada } from '../src/modelos/passada';
import { BECO_DAVI, LUGARES, foraDaRua, rotaAte } from '../src/mundo/cidade/tracado';
import { pagaDesmanche, pagaNoTico, pagaODavi, valor } from '../src/roubo';

describe('Davi', () => {
  test('paga 20% do que a moto vale', () => { for (const n of ORDEM) { expect(pagaODavi(n)).toBe(Math.round(Math.max(1500, MODELOS[n].preco) * .2)); expect(valor(n)).toBeGreaterThanOrEqual(1500); expect(pagaODavi(n)).toBeLessThan(pagaNoTico(n)); expect(pagaNoTico(n)).toBeLessThan(pagaDesmanche(n)); } });
  test('o ponto dele fica no fundo do beco, longe da rua e dos outros lugares', () => { const d = LUGARES.find(l => l.nome === 'Ponto do Davi')!; expect(foraDaRua(d.x, d.z)).toBeGreaterThan(15); expect(d.x).toBeGreaterThan(BECO_DAVI.xq); expect(d.x).toBeLessThan(BECO_DAVI.xf); const c = rotaAte(-160, 3, d.x, d.z); expect(c[c.length - 1]).toEqual([d.x, d.z]); for (const l of LUGARES) if (l !== d) expect(Math.hypot(l.x - d.x, l.z - d.z)).toBeGreaterThan(25); });
});
describe('vozes', () => {
  test('toda fala tem a gravação dela, e não sobra nenhuma', () => {
    const W: { VOZES?: Record<string, Record<string, string>> } = {}, falas = todasAsFalas(), quem = [...new Set(falas.map(f => f[0]))]; expect(falas.length).toBeGreaterThan(50);
    for (const q of quem) { const a = `public/assets/vozes/${q}.js`; expect(existsSync(a), a).toBe(true); new Function('window', readFileSync(a, 'utf8'))(W); }
    for (const [q, t] of falas) { const v = W.VOZES![q][chaveVoz(t)]; expect(v, `${q}: ${t} (rode ferramentas/vozes.py)`).toBeTruthy(); expect(v.length).toBeGreaterThan(2000); }
    for (const q of quem) expect(Object.keys(W.VOZES![q]).length).toBe(new Set(falas.filter(f => f[0] === q).map(f => f[1])).size);
  });
});
test('passada cresce com a velocidade, sem pulo entre andar e correr', () => { let antes = 1 / passada(.1); for (let v = .15; v < 6; v += .05) { const m = 1 / passada(v); expect(m).toBeGreaterThanOrEqual(antes - 1e-9); expect(m - antes).toBeLessThan(.03); antes = m; } });
