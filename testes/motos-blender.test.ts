// @ts-expect-error só existe nos testes
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ORDEM, MODELOS } from '../src/config/loja';
import { abreMoto } from '../src/modelos/arquivos';
import { ARQUIVOS, ESCALA, MATERIAIS } from '../src/modelos/lista';
import { WB } from '../src/modelos/moto3d';

const P = new URL('../public/assets/motos/', import.meta.url), le = (n: string) => { const w: any = {}; new Function('window', readFileSync(new URL(ARQUIVOS[n] + '.js', P), 'utf8'))(w); return abreMoto(w.MOTOS[n]); };
describe('motos feitas no Blender', () => {
  it('tem um arquivo pra cada moto, sem sobra', () => { expect(Object.keys(ARQUIVOS).sort()).toEqual([...ORDEM].sort()); expect(readdirSync(P).sort()).toEqual(Object.values(ARQUIVOS).map(n => n + '.js').sort()); });
  it.each([...ORDEM])('%s abre certinho', n => {
    const d = le(n), falta = ['body', 'fr', 'garfo', 'fw', 'rw', 'balanca', 'descanso', 'esc0', 'esc1', 'esc2', 'luzT'].filter(g => !d.partes[g]); expect(falta).toEqual([]); expect(d.partes.luzF ?? d.partes.luzFb).toBeTruthy(); let tri = 0;
    for (const [g, q] of Object.entries(d.partes)) { const nv = q.m.length; expect(nv).toBeLessThan(65536); expect(q.i.length % 3).toBe(0); expect(Math.max(...[...new Set(q.i)].slice(-1), q.i.reduce((a, b) => Math.max(a, b), 0))).toBe(nv - 1); expect(q.m.every(m => m < MATERIAIS.length && m < d.cores.length)).toBe(true); expect(q.a.every(a => a <= 40)).toBe(true); if (!/^esc[12]|^esp1/.test(g)) tri += q.i.length / 3; }
    expect(tri).toBeLessThan(43000); expect(d.cores[0][0]).toBe(MODELOS[n].cor.toString(16).padStart(6, '0')); /* roda no chão e no tamanho certo */
    let raio = 0; const r = d.partes.rw; for (let k = 0; k < r.p.length; k += 3) raio = Math.max(raio, Math.hypot(r.p[k + 1], r.p[k + 2]) / ESCALA); expect(Math.abs(raio - d.r)).toBeLessThan(.015);
    const z = d.zh + Math.cos(d.ang) * d.off - Math.sin(-d.ang) * d.L; expect(Math.abs(z - WB)).toBeLessThan(.01);
  });
});
