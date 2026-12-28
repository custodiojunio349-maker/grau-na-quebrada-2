import { describe, expect, test } from 'vitest';
import { MOTOS } from '../src/config/fisica';
import { ORDEM } from '../src/config/loja';
import { Moto, entradaVazia, type Entrada } from '../src/fisica/moto';
const h = 1 / 120, G = 180 / Math.PI;
function vira(n: (typeof ORDEM)[number], kmh: number, gas: number, ader: number) { const m = new Moto({ altura: () => 0, aderencia: () => ader }); m.modelo = MOTOS[n]; m.auto = true; m.posiciona(0, 0, 0); m.v = m.rodaT = kmh / 3.6; const e: Entrada = { ...entradaVazia(), dir: 1, gas }; let t = 0, lado = 0; for (; t < 6 && Math.abs(m.rumo) < Math.PI / 2 && !m.queda; t += h) { m.passo(e, h); lado = Math.max(lado, Math.abs(m.deriva) * G); } return { t, z: m.z, lado, queda: m.queda }; }
describe('fazer curva', () => {
  for (const n of ORDEM) test(`${MOTOS[n].nome}: vira a esquina sem escorregar, até com o gás aberto e na chuva`, () => { for (const [kmh, metros, seg] of [[20, 9, 1.8], [35, 13, 1.9], [50, 17, 2.1], [70, 27, 2.6]]) for (const gas of [0, 1]) for (const ader of [1, .78]) { const r = vira(n, kmh, gas, ader), k = `${kmh} ${gas} ${ader}`; expect(r.queda, k).toBeNull(); expect(r.z, k).toBeLessThan(metros); expect(r.t, k).toBeLessThan(seg); expect(r.lado, k).toBeLessThan(4); } });
  test('soltou a setinha, endireita com a rua', () => { for (const torto of [.2, -.2, Math.PI / 2 + .2]) { const m = new Moto({ altura: () => 0, aderencia: () => 1 }); m.modelo = MOTOS.sabia; m.auto = true; m.posiciona(0, 0, torto); m.rua = 0; m.v = m.rodaT = 11; for (let i = 0; i < 180; i++) m.passo({ ...entradaVazia(), gas: .4 }, h); const q = Math.PI / 2; expect(Math.abs(m.rumo - Math.round(m.rumo / q) * q)).toBeLessThan(.04); } });
});
