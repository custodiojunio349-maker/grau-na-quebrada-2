import { describe, expect, it } from 'vitest';
import { FRASES, chuvaDeTodos, escreve, horaDeTodos, le, limpaNome, type Ficha3 } from '../src/online';
import { confereCodigo } from '../src/codigo';

const f: Ficha3 = { nome: 'Zé 01', faccao: 1, grau: 12.34, fala: [2, 5], vis: { tipo: 3, cor: 0xff0000, aro: 0, escape: 1, retro: 2, brilho: -1 }, carro: [1, 2], corpo: { modo: 'moto', x: 10.123, y: 2, z: -30, rumo: 1.5, ang: .8, inclina: -.2, alto: .3, v: 12, guidao: .1 } };
describe('jogo online', () => {
  it('o que um manda o outro lê igual', () => { const o = le('a', JSON.parse(JSON.stringify(escreve(f))))!; expect(o.nome).toBe('Zé 01'); expect(o.vis).toEqual(f.vis); expect(o.corpo.x).toBeCloseTo(10.12); expect(o.corpo.modo).toBe('moto'); expect(o.fala).toEqual([2, 5]); expect(o.faccao).toBe(1); });
  it('mensagem estragada não vira jogador', () => { for (const p of [undefined, null, 'x', [], [0, 1], [0, NaN, 0, 0, 0, 0, 0, 0, 0, 0], [0, '1', 0, 0, 0, 0, 0, 0, 0, 0], { length: 10 }]) expect(le('a', { p })).toBeNull(); });
  it('números malucos ficam dentro do limite', () => { const o = le('a', { n: { toString: 1 }, f: 99, g: -5, s: [500, -1], m: [1e9, -1, 1e12, 9, 9, 9], a: [77, 77], p: [9, 1e9, 1e9, -1e9, 1e9, 99, 99, 99, 1e9, 99] })!; expect(o.nome).toBe('Visitante'); expect(o.fala[0]).toBeLessThan(FRASES.length); expect(o.vis.tipo).toBe(15); expect(o.vis.cor).toBe(0); expect(Math.abs(o.corpo.x)).toBeLessThanOrEqual(900); expect(o.corpo.ang).toBeLessThan(2); expect(o.faccao).toBeLessThan(4); });
  it('apelido só com letra e número, até 12', () => { expect(limpaNome('<b>Oi</b>')).toBe('bOib'); expect(limpaNome('  João   da Silva Sauro')).toBe('João da Silv'); expect(limpaNome(5)).toBe(''); expect(limpaNome('\u202eabc')).toBe('abc'); });
  it('a mensagem cabe folgada no limite da sala', () => expect(JSON.stringify(escreve(f)).length).toBeLessThan(400));
  it('hora e chuva são iguais pra todos', () => { const h = horaDeTodos(1.79e12); expect(h).toBeGreaterThanOrEqual(0); expect(h).toBeLessThan(24); let c = 0; for (let k = 0; k < 500; k++) c += +chuvaDeTodos(k * 200000); expect(c / 500).toBeGreaterThan(.15); expect(c / 500).toBeLessThan(.4); });
});
describe('código do Admin', () => { it('recusa código errado', async () => { expect(await confereCodigo('')).toBe(false); expect(await confereCodigo('GRAU-0000-0000')).toBe(false); });  });
