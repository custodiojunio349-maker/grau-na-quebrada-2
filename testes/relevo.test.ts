import { expect, test } from 'vitest';
import { relevo } from '../src/modelos/relevo';

const ponto = (t: ReturnType<typeof relevo>, x: number, y: number) => { const n = t.image.width, d = t.image.data as unknown as Uint8Array; return [...d.slice((y * n + x) * 4, (y * n + x) * 4 + 4)]; };
test('parede lisa aponta reto e não tem vão', () => { const t = relevo(16, new Float32Array(256).fill(.5), 3); for (let i = 0; i < 256; i++) { const p = ponto(t, i % 16, i >> 4); expect(p[0]).toBe(127); expect(p[1]).toBe(127); expect(p[2]).toBe(0); expect(p[3]).toBe(140); } });
test('a subida vira contra a ladeira e o fundo fica escuro', () => { const a = new Float32Array(1024).fill(1); for (let y = 0; y < 32; y++) for (let x = 14; x < 18; x++) a[y * 32 + x] = 0; const t = relevo(32, a, 2); expect(ponto(t, 13, 16)[0]).toBeGreaterThan(200); expect(ponto(t, 18, 16)[0]).toBeLessThan(60); expect(ponto(t, 15, 16)[3]).toBeLessThan(ponto(t, 4, 16)[3] - 100); });
test('um desenho não vaza no relevo do vizinho', () => { const a = new Float32Array(1024); for (let y = 0; y < 32; y++) for (let x = 16; x < 32; x++) a[y * 32 + x] = 1; const t = relevo(32, a, 3, 32, 16); for (const x of [15, 16, 0, 31]) expect(ponto(t, x, 8)[0]).toBe(127); });
test('metal vai no canal azul', () => { const a = new Float32Array(256).fill(.5), m = new Float32Array(256); m[5] = 1; const t = relevo(16, a, 3, 16, 0, 16, m); expect(ponto(t, 5, 0)[2]).toBe(255); expect(ponto(t, 6, 0)[2]).toBe(0); });
