import { describe, expect, test } from 'vitest';
import { FISICA as F, MOTOS } from '../src/config/fisica';
import { ORDEM } from '../src/config/loja';
import { Moto, entradaVazia, type Entrada } from '../src/fisica/moto';

const monta = (n: (typeof ORDEM)[number], ader = 1, rampa = 0) => { const m = new Moto({ altura: (_, z) => z * rampa, aderencia: () => ader }); m.modelo = MOTOS[n]; m.posiciona(0, 0, 0); return m; };
const roda = (m: Moto, e: Partial<Entrada>, seg: number, cada?: () => void) => { for (let i = 0; i < seg / F.passo && !m.queda; i++) { m.passo({ ...entradaVazia(), ...e }, F.passo); cada?.(); } };
const ate = (m: Moto, v: number) => { for (let i = 0; i < 240 * 60 && m.v < v; i++) m.passo({ ...entradaVazia(), gas: 1 }, F.passo); };

describe('botão do disco: freia e dá ré', () => {
  for (const n of ORDEM) for (const [piso, ader] of [['asfalto', 1], ['chuva', .7], ['terra', .6]] as const) test(`${MOTOS[n].nome}, ${piso}: para sem cair e depois anda pra trás`, () => {
    const m = monta(n, ader); ate(m, n === 'sabia' ? 24 : 30); const v0 = m.v, z0 = m.z; let t = 0, minAng = 0; while (m.v > .1 && t < 15 && !m.queda) { m.passo({ ...entradaVazia(), gas: 1, disco: 1 }, F.passo); minAng = Math.min(minAng, m.ang); t += F.passo; }
    if (piso === 'asfalto') console.log(n, (v0 * 3.6).toFixed(0), 'km/h para em', (m.z - z0).toFixed(0), 'm,', t.toFixed(1), 's, frente', (minAng * 57).toFixed(0)); expect(m.queda).toBeNull(); expect(t).toBeLessThan(ader === 1 ? 5.5 : 9); expect(minAng).toBeGreaterThan(-.16);
    roda(m, { disco: 1 }, 3); expect(m.queda).toBeNull(); expect(m.re).toBe(true); expect(m.v).toBeLessThan(-2.5); expect(m.v).toBeGreaterThan(-3.3);
    roda(m, {}, 1.5); expect(m.v).toBe(0); expect(m.re).toBe(false); roda(m, { gas: 1 }, 2); expect(m.v).toBeGreaterThan(3); expect(m.queda).toBeNull(); });
  test('na curva não derruba', () => { for (const dir of [-1, .6]) { const m = monta('gaviao'); ate(m, 22); roda(m, { gas: .3, dir }, .8); roda(m, { disco: 1, dir }, 5); expect(m.queda).toBeNull(); expect(m.v).toBeLessThan(-2); } });
  test('no meio do grau baixa a frente e para', () => { const m = monta('carcara'); ate(m, 9); for (let i = 0; i < 480 && m.ang < .7; i++) m.passo({ ...entradaVazia(), gas: 1, grau: 1 }, F.passo); expect(m.ang).toBeGreaterThan(.5); roda(m, { disco: 1 }, 5); expect(m.queda).toBeNull(); expect(m.re).toBe(true); });
  test('ladeira: dá ré subindo e descendo na mesma velocidade', () => { for (const r of [-.2, .2]) { const m = monta('sabia', 1, r); roda(m, { disco: 1 }, 5); expect(m.queda).toBeNull(); expect(m.v).toBeLessThan(-2.4); expect(m.v).toBeGreaterThan(-3.5); } });
  test('ré vira pro lado certo, e gás no meio da ré volta pra frente', () => { const m = monta('sabia'); roda(m, { disco: 1 }, 2); const a = m.rumo; roda(m, { disco: 1, dir: 1 }, 1.5); expect(m.rumo).toBeGreaterThan(a + .1); expect(m.queda).toBeNull(); roda(m, { gas: 1 }, 2.5); expect(m.v).toBeGreaterThan(4); expect(m.re).toBe(false); });
  test('toque rápido só freia: parado por menos de 0,3 s não dá ré', () => { const m = monta('sabia'); roda(m, { disco: 1 }, .25); expect(m.re).toBe(false); expect(Math.abs(m.v)).toBeLessThan(.1); });
});
