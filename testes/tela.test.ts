import { describe, expect, it } from 'vitest';
import { ITENS, LIMPA, leTela, modeloDe, nova } from '../src/tela';
describe('botões na tela', () => {
  it('quem nunca mexeu começa na limpa', () => { expect(leTela(null)).toEqual(nova()); expect(modeloDe(nova())).toBe('limpa'); for (const c of ['', 'x', '5', '[]', '{"fora":3,"pos":7}']) expect(modeloDe(leTela(c))).toBe('limpa'); });
  it('guarda e lê de volta igual', () => { const t = { ...nova(), quieta: false, fora: ['mapa'], pos: { gas: [-.1, .05, 1.2] as [number, number, number] }, forca: 3 as const }; expect(leTela(JSON.stringify(t))).toEqual(t); expect(modeloDe(t)).toBe(''); });
  it('gás, setinhas, freio e o botão de Ajustes nunca somem', () => { const t = leTela(JSON.stringify({ fora: ITENS.map(i => i.id) })); for (const f of ['gas', 'setas', 'disco', 'topo']) expect(t.fora).not.toContain(f); });
  it('posição estragada é jogada fora e tamanho tem limite', () => { const t = leTela('{"pos":{"gas":[9,-9,50],"grau":[null,1,1],"nada":[0,0,1],"camera":[0,0,1]}}'); expect(t.pos).toEqual({ gas: [1, -1, 1.6] }); });
  it('completa mostra tudo', () => expect(modeloDe({ ...nova(), quieta: false, fora: [] })).toBe('completa'));
  it('a limpa só esconde coisa que existe', () => { for (const l of LIMPA) expect(ITENS.some(i => i.id === l && !i.fixo)).toBe(true); });
});
