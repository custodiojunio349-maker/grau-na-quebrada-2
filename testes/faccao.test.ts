import { describe, expect, test, vi } from 'vitest';
import { FACCOES, TEMPO_LAVA, TROCA, comDesconto, lavado } from '../src/faccoes';
import { ORDEM } from '../src/config/loja';
import { entradaVazia } from '../src/fisica/moto';
import { ELEVADOR, FAVELAS, LUGARES, sorteio } from '../src/mundo/cidade/tracado';
import { Transito, type Carro } from '../src/mundo/cidade/transito';
import { Progresso, doZero, le } from '../src/progresso';
import { ARMAS, CARROS, FERRAMENTAS, pagaDesmanche, pagaNoTico } from '../src/roubo';
import { MAX_LARGADOS, Volante } from '../src/volante';

const carro = (x = 0, z = 0): Carro => ({ ...new Transito(1, sorteio(3)).carros[0], tipo: 0, x, z, rumo: 0, v: 0 }), novo = () => { const p = new Progresso(); p.zera(); return p; };
describe('facções', () => {
  test('cada favela tem a sua, com chefe, cor e lugar no mapa', () => { expect(FACCOES).toHaveLength(4); expect(new Set(FACCOES.map(f => f.chefe)).size).toBe(4); FAVELAS.forEach(f => { const x = FACCOES.find(o => o.favela === f.nome)!; expect(x.cor).toBe(f.cor); expect(LUGARES.some(l => l.nome === f.nome)).toBe(true); }); for (const a of FAVELAS) for (const b of FAVELAS) if (a !== b) expect(Math.hypot(a.cx - b.cx, a.cz - b.cz)).toBeGreaterThan(300); const q = FAVELAS[2]; expect(ELEVADOR.x > q.x0 && ELEVADOR.x < q.x1 && ELEVADOR.z > q.z0 && ELEVADOR.z < q.z1).toBe(true); });
  test('a primeira é de graça, trocar custa, e a vantagem vale', () => { const p = novo(); p.d.dinheiro = 0; expect(p.entraNaFaccao('pipeiros')).toBe(true); expect(p.entraNaFaccao('pipeiros')).toBe(false); expect(p.entraNaFaccao('espumas')).toBe(false); p.d.dinheiro = TROCA; expect(p.entraNaFaccao('espumas')).toBe(true); expect(p.d.dinheiro).toBe(0); expect(lavado(1000, 'espumas')).toBe(900); expect(lavado(1000, null)).toBe(800); expect(comDesconto(1200, 'tico', 'pipeiros')).toBe(1020); expect(comDesconto(1200, 'tico', 'corujoes')).toBe(1200); });
});
describe('dinheiro sujo', () => {
  test('nas favelas gasta o sujo primeiro; moto de loja só com limpo', () => { const p = novo(); p.d.dinheiro = 1000; p.suja(1000); expect(p.compraFerramenta('alicate')).toBe(true); expect(p.d.sujo).toBe(0); expect(p.d.dinheiro).toBe(2000 - FERRAMENTAS.alicate.preco); const q = novo(); q.d.dinheiro = 0; q.suja(900000); expect(q.compraMoto('gaviao')).toBe(false); expect(q.compraArma('pistola')).toBe(true); expect(q.d.sujo).toBe(900000 - ARMAS.pistola.preco); });
  test('lavagem: uma remessa por vez, sai com a taxa e só depois do tempo', () => { vi.useFakeTimers(); const p = novo(); p.d.dinheiro = 0; p.suja(5000); expect(p.lava(6000)).toBe(false); expect(p.lava(3000)).toBe(true); expect(p.lava(1000)).toBe(false); expect(p.recolhe()).toBe(0); vi.advanceTimersByTime(TEMPO_LAVA * 1000 + 50); expect(p.recolhe()).toBe(2400); expect(p.recolhe()).toBe(0); expect(p.d.dinheiro).toBe(2400); expect(p.d.sujo).toBe(2000); vi.useRealTimers(); });
  test('salvo antigo abre, e valor estragado não passa', () => { const d = doZero() as any; delete d.sujo; delete d.faccao; delete d.lavando; let v = le(JSON.stringify(d)); expect([v.sujo, v.faccao, v.lavando]).toEqual([0, null, null]); Object.assign(d, { sujo: 'x', faccao: 'outra', lavando: { valor: 500, pronto: 9e15 } }); v = le(JSON.stringify(d)); expect([v.sujo, v.faccao]).toEqual([0, null]); expect(v.lavando!.pronto).toBeLessThanOrEqual(Date.now() + TEMPO_LAVA * 1000); });
  test('desmanche paga mais que o Tico, mesmo depois de lavar', () => { for (const n of ORDEM) expect(lavado(pagaDesmanche(n), null)).toBeGreaterThanOrEqual(pagaNoTico(n)); expect(CARROS).toHaveLength(5); });
});
describe('dirigir carro', () => {
  const nada = () => null, anda = (v: Volante, s: number, e = {}) => { for (let k = 0; k < s * 60; k++) v.passo(1 / 60, { ...entradaVazia(), ...e }, nada); };
  test('acelera, freia, para e só então dá ré', () => { const v = new Volante(), c = carro(); v.recebe(c); v.entra(c); anda(v, 6, { gas: 1 }); expect(c.v).toBeGreaterThan(18); expect(c.z).toBeGreaterThan(50); let parou = 0; for (let k = 0; k < 240; k++) { v.passo(1 / 60, { ...entradaVazia(), disco: 1 }, nada); if (!parou && c.v <= 0) parou = k; } expect(parou).toBeGreaterThan(60); expect(c.v).toBeLessThan(-3); });
  test('direita vira pra direita, e de ré é o contrário', () => { const v = new Volante(), c = carro(); v.recebe(c); v.entra(c); c.v = 8; anda(v, .5, { gas: 1, dir: 1 }); expect(c.rumo).toBeLessThan(-.2); c.rumo = 0; c.v = -3; anda(v, .5, { disco: 1, dir: 1 }); expect(c.rumo).toBeGreaterThan(.05); });
  test('parede segura o carro mesmo a toda', () => { const v = new Volante(), c = carro(); v.recebe(c); v.entra(c); c.v = 30; let f = 0; for (let k = 0; k < 300; k++) { const b = v.passo(1 / 60, { ...entradaVazia(), gas: 1 }, (x, z, r) => (z + r > 20 ? { dx: 0, dz: 20 - z - r, vx: 0, vz: 0, motivo: 'muro' } : null)); if (b) f = Math.max(f, b.forca); } expect(c.z).toBeLessThan(18.2); expect(f).toBeGreaterThan(20); });
  test('só cabem poucos carros largados e o dirigido nunca some', () => { const v = new Volante(), a = carro(); v.recebe(a); v.entra(a); for (let k = 0; k < 6; k++) v.recebe(carro(k * 9 + 9)); expect(v.carros).toHaveLength(MAX_LARGADOS); expect(v.carros.includes(a)).toBe(true); });
  test('carro roubado sai do trânsito e entra outro, longe', () => { const T = new Transito(12, sorteio(4)), c = T.carros[2]; T.troca(c, { x: 0, z: 0 }); expect(T.carros).toHaveLength(12); expect(T.carros.includes(c)).toBe(false); });
});
