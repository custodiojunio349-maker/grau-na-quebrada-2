import { describe, expect, test } from 'vitest';
import { FISICA as F, MOTOS } from '../src/config/fisica';
import { ORDEM } from '../src/config/loja';
import { Moto, entradaVazia, type Entrada } from '../src/fisica/moto';
const G = 180 / Math.PI, h = F.passo;
const nova = (n: (typeof ORDEM)[number], kmh: number, ader = 1, rampa = 0) => { const m = new Moto({ altura: (_, z) => z * rampa, aderencia: () => ader }); m.modelo = MOTOS[n]; m.auto = true; m.posiciona(0, 0, 0); m.v = m.rodaT = kmh / 3.6; return m; };
const roda = (m: Moto, s: number, e: Partial<Entrada>, f?: (t: number) => void) => { for (let t = 0; t < s && !m.queda; t += h) { m.passo({ ...entradaVazia(), ...e }, h); f?.(t); if (![m.x, m.z, m.v, m.rumo, m.ang, m.lateral].every(Number.isFinite)) throw new Error('número inválido'); } };
describe('derrapar', () => {
  for (const n of ORDEM) test(`${MOTOS[n].nome}: sai de lado, não cai e volta alinhada`, () => {
    for (const kmh of [25, 50, 100, 180]) for (const dir of [-1, 0, 1]) for (const gas of [0, 1]) for (const ader of [1, .6]) for (const rampa of [0, .12, -.12]) {
      const m = nova(n, kmh, ader, rampa), k = `${kmh} ${dir} ${gas} ${ader} ${rampa}`; let max = 0; roda(m, 1.6, { derrapa: 1, dir, gas }, () => { max = Math.max(max, Math.abs(m.deriva) * G); }); expect(m.queda, k).toBeNull(); expect(max, k).toBeGreaterThan(kmh > 100 ? 9 : 12); expect(max, k).toBeLessThan(45);
      if (dir) expect(Math.sign(-m.rumo), k).toBe(dir); roda(m, 1.2, { gas }); expect(m.queda, k).toBeNull(); expect(Math.abs(m.deriva) * G, k).toBeLessThan(ader < 1 ? 20 : kmh > 100 ? 6 : 4); expect(m.desliza, k).toBe(0);
    }
  });
  test('com gás continua de lado; sem gás para', () => { const a = nova('carcara', 60); roda(a, 8, { derrapa: 1, dir: 1, gas: 1 }); expect(a.queda).toBeNull(); const s = Math.hypot(a.v, a.lateral) * 3.6; console.log('8 s de lado', s.toFixed(0), 'km/h', (-a.deriva * G).toFixed(0), 'graus'); expect(s).toBeGreaterThan(30); expect(Math.abs(a.deriva) * G).toBeGreaterThan(30); const b = nova('carcara', 60); roda(b, 6, { derrapa: 1, dir: 1 }); expect(Math.hypot(b.v, b.lateral)).toBeLessThan(2.5); expect(b.queda).toBeNull(); });
  test('troca de lado no meio', () => { const m = nova('harpia', 60); for (let i = 0; i < 6; i++) { roda(m, 1.4, { derrapa: 1, gas: 1, dir: i % 2 ? -1 : 1 }); expect(m.queda).toBeNull(); expect(Math.sign(-m.deriva)).toBe(i % 2 ? -1 : 1); } });
  test('parada queima pneu, e com a setinha faz zerinho', () => { for (const n of ORDEM) { const m = nova(n, 0); roda(m, 3, { derrapa: 1 }); expect(m.queda).toBeNull(); expect(m.patina, n).toBe(true); expect(Math.abs(m.v), n).toBeLessThan(3); const r = m.rumo; roda(m, 3, { derrapa: 1, dir: 1 }); expect(m.queda).toBeNull(); expect(Math.abs(m.rumo - r), n).toBeGreaterThan(3); } });
  test('vale mais que o grau, e o disco vale mais que ela', () => { const m = nova('tucano', 40); roda(m, 1.5, { derrapa: 1, grau: 1, dir: 1 }); expect(m.ang).toBeLessThan(.3); expect(Math.abs(m.deriva)).toBeGreaterThan(.2); roda(m, 5, { derrapa: 1, disco: 1 }); expect(m.queda).toBeNull(); expect(m.v).toBeLessThanOrEqual(0.1); });
});
