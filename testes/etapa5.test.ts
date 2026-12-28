import { describe, expect, test } from 'vitest';
import { Policia, type Visto } from '../src/policia';
import { MISSOES, Missao, type Info } from '../src/missoes';
import { Transito } from '../src/mundo/cidade/transito';
import { BORDA, LINHAS, foraDaRua, naRua, quarteirao, rota, sorteio, tamanho } from '../src/mundo/cidade/tracado';
import { Progresso, le } from '../src/progresso';
import { Moto, entradaVazia } from '../src/fisica/moto';
import { FISICA as F, MOTOS } from '../src/config/fisica';
import { ORDEM } from '../src/config/loja';

/* cidade de mentira: cada quarteirão é um prédio inteiro */
const caixas = Array.from({ length: 36 }, (_, k) => quarteirao(k % 6, (k / 6) | 0));
const rua = { altura: () => 0, livre: (x: number, z: number) => !caixas.some(c => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1), parede(x: number, z: number, r: number) { for (const c of caixas) { const e = [x - c.x0 + r, c.x1 - x + r, z - c.z0 + r, c.z1 - z + r]; if (Math.min(...e) > 0) { const k = e.indexOf(Math.min(...e)); return { dx: k === 0 ? -e[0] : k === 1 ? e[1] : 0, dz: k === 2 ? -e[2] : k === 3 ? e[3] : 0 }; } } if (Math.abs(x) > 249 || Math.abs(z) > 249) return { dx: Math.max(-249, Math.min(249, x)) - x, dz: Math.max(-249, Math.min(249, z)) - z }; return null; } };
const parado = (x: number, z: number, manobra = false): Visto => ({ x, z, v: 0, rumo: 0, vx: 0, vz: 0, manobra, parado: true });
const h = 1 / 60;
/** jogador que anda pela cidade numa velocidade fixa */
function fujao(rnd: () => number, v: number) { let de: [number, number] = [0, 0], cam = rota(0, -40, 0, 40), i = 1, x = 0, z = -40; return (dt: number): Visto => { const [ax, az] = cam[i], d = Math.hypot(ax - x, az - z), p = Math.min(d, v * dt), r = Math.atan2(ax - x, az - z); if (d > 0.01) { x += (ax - x) / d * p; z += (az - z) / d * p; } if (d < 0.5 && ++i >= cam.length) { de = [LINHAS[Math.floor(rnd() * 7)], LINHAS[1 + Math.floor(rnd() * 6)]]; cam = rota(x, z, de[0], de[1]); i = 1; } return { x: x + 1.5, z: z + 1.5, v, rumo: r, vx: Math.sin(r) * v, vz: Math.cos(r) * v, manobra: false, parado: false }; }; }

describe('polícia', () => {
  test('sem manobra ninguém persegue; grau perto dela, sim; escondido não', () => { const T = new Transito(8, sorteio(1)), P = new Policia(T, rua, sorteio(2)); const u = P.unidades[0]; for (let k = 0; k < 600; k++) { T.passo(h, [], null); expect(P.passo(h, parado(u.c.x + 8, u.c.z))).toBeNull(); } expect(P.nivel).toBe(0); let viu = false; for (let k = 0; k < 90 && !viu; k++) { T.passo(h, [], null); const s = Math.sin(u.c.rumo), q = Math.cos(u.c.rumo); viu = P.passo(h, parado(u.c.x + s * 12, u.c.z + q * 12, true))?.tipo === 'viu'; } expect(viu).toBe(true); expect(P.nivel).toBe(1); expect(P.soltas.length).toBe(1);
    const L = new Policia(new Transito(0, sorteio(3)), rua, sorteio(4)), c = L.unidades[0].c; for (let k = 0; k < 200; k++) L.passo(h, parado(c.x > 0 ? c.x - 200 : c.x + 200, c.z, true)); expect(L.nivel).toBe(0); });
  for (const nivel of [1, 2, 3]) test(`nível ${nivel}: chega em quem para, sem atravessar prédio`, () => { let pegou = 0, soma = 0, dentro = 0; for (let s = 0; s < 12; s++) { const T = new Transito(18, sorteio(s)), P = new Policia(T, rua, sorteio(s + 50)), r = sorteio(s + 9), l = LINHAS[1 + Math.floor(r() * 5)], j = parado(l + 2, LINHAS[1 + Math.floor(r() * 5)] + 40); P.poe(nivel, j); expect(P.cercando.length).toBe(nivel); let t = 0; for (; t < 90; t += h) { T.passo(h, [], { x: j.x, z: j.z, r: .8 }); const e = P.passo(h, j); for (const c of P.soltas) { expect(Number.isFinite(c.x + c.z + c.v)).toBe(true); if (!rua.livre(c.x, c.z)) dentro++; } if (e?.tipo === 'pegou') { pegou++; break; } if (!P.nivel) P.poe(nivel, j); } soma += t; } console.log('nível', nivel, 'pegou', pegou, 'de 12, média', (soma / 12).toFixed(0), 's; quadros dentro de prédio', dentro); expect(pegou).toBeGreaterThanOrEqual(11); expect(dentro).toBe(0); });
  test('persegue quem anda devagar e larga quem some', () => { const res: string[] = []; for (const v of [9, 28]) { let perto = 0, n = 0, fugiu = 0; for (let s = 0; s < 6; s++) { const T = new Transito(18, sorteio(s + 3)), P = new Policia(T, rua, sorteio(s + 70)), anda = fujao(sorteio(s + 5), v); let j = anda(h); P.poe(2, j); for (let t = 0; t < 90; t += h) { j = anda(h); T.passo(h, [], { x: j.x, z: j.z, r: .8 }); const e = P.passo(h, j); if (e?.tipo === 'despistou') { fugiu++; break; } n++; if (P.cercando.some(u => Math.hypot(u.c.x - j.x, u.c.z - j.z) < 30)) perto++; } } res.push(`${v} m/s: perto ${(perto / n * 100).toFixed(0)}% fugiu ${fugiu}/6`); if (v > 20) expect(fugiu).toBeGreaterThan(2); else expect(perto / n).toBeGreaterThan(.45); } console.log(res.join(' | ')); });
  test('depois de abordar ou sumir as viaturas voltam pro trânsito', () => { const T = new Transito(10, sorteio(8)), P = new Policia(T, rua, sorteio(9)), j = parado(2, 40); P.poe(3, j); for (let k = 0; k < 60 * 20; k++) { T.passo(h, [], null); P.passo(h, { ...j, parado: false }); } P.solta(j); for (let k = 0; k < 60 * 60; k++) { T.passo(h, [], null); P.passo(h, { ...j, parado: false }); } expect(P.soltas.length).toBe(0); expect(P.unidades.length).toBe(2); expect(T.carros.filter(c => c.viatura).length).toBe(2); expect(new Set(T.carros).size).toBe(T.carros.length); });
  test('mudar a quantidade de carros não apaga viatura', () => { const T = new Transito(20, sorteio(1)); new Policia(T, rua, sorteio(2)); T.quantidade(6); expect(T.carros.length).toBe(8); T.quantidade(14); expect(T.carros.filter(c => c.viatura).length).toBe(2); expect(T.carros.length).toBe(16); });
});

describe('missões', () => {
  const base: Info = { x: 0, z: 0, v: 0, pode: true, grau: 0, seq: 0, naRuaDoGrau: true, nivel: 0, pego: false };
  MISSOES.forEach((m, n) => test(`${m.nome}: dá pra fazer do começo ao fim, com folga no tempo`, () => {
    const q = new Missao(n); let x = -2, z = -44, r = null as ReturnType<Missao['passo']>; for (let k = 0; k < 200 && r !== 'fim'; k++) { const p = q.p; if (p.t === 'fala') { expect(p.f.length).toBeGreaterThan(0); r = q.avanca(); continue; } const i = q.i, a = q.alvo;
      if (a && p.t !== 'grau' && p.t !== 'pontos') { expect(foraDaRua(a.x, a.z)).toBeLessThan(.5); const seg = tamanho(rota(x, z, a.x, a.z)) / 9; if (p.t === 'ir' && p.tempo) { console.log(m.nome, p.txt, 'a 32 km/h leva', seg.toFixed(0), 'de', p.tempo); expect(seg + 5).toBeLessThan(p.tempo); } if (p.t === 'circuito') q.tempo += seg; x = a.x; z = a.z; if (p.t === 'circuito' && q.k === p.p.length - 1) { console.log(m.nome, p.txt, q.tempo.toFixed(0), 'de', p.tempo); expect(q.tempo).toBeLessThan(p.tempo * .85); } }
      for (let c = 0; c < 60 && q.i === i && r !== 'fim'; c++) { const kk = q.k; r = q.passo(h, { ...base, x, z, grau: 9, seq: 999, nivel: c < 5 ? 2 : 0 }); if (q.k !== kk) break; } }
    expect(r).toBe('fim'); }));
  test('tempo acaba, tenta de novo e a polícia pega', () => { const q = new Missao(0); q.i = 3; expect(q.passo(99, base)).toBe('falhou'); q.zeraPasso(); expect(q.resta).toBe(55); expect(q.passo(h, base)).toBeNull(); const w = new Missao(2); w.i = 4; expect(w.passo(h, { ...base, nivel: 2 })).toBeNull(); expect(w.passo(h, { ...base, nivel: 0, pego: true })).toBe('falhou'); });
  test('progresso das missões salva e pintura livre também', () => { expect(le('{"v":1,"missoes":2}').missoes).toBe(2); expect(le('{"v":1,"missoes":99}').missoes).toBe(3); const p = le('{"v":1,"motos":{"sabia":{"pecas":{"tinta":16711935,"tintaAro":-4,"brilho":2}}}}').motos.sabia!.pecas; expect(p.tinta).toBe(16711935); expect(p.tintaAro).toBeUndefined(); expect(p.brilho).toBe(2); void BORDA; void naRua; });
});

describe('extrato do banco', () => {
  test('anota, junta manobras seguidas, guarda 12 e sobrevive ao salvar', () => { const p = new Progresso(); p.ganha(100, 'Entrega'); p.ganha(3, 'Manobras'); p.ganha(4, 'Manobras'); expect(p.gasta(30, 'Guincho do Gil')).toBe(true); expect(p.gasta(9999, 'X')).toBe(false); expect(p.d.extrato).toEqual([{ t: 'Guincho do Gil', v: -30 }, { t: 'Manobras', v: 7 }, { t: 'Entrega', v: 100 }]); expect(p.d.dinheiro).toBe(77); for (let k = 0; k < 30; k++) p.ganha(1, 'E' + k); expect(p.d.extrato.length).toBe(12); expect(le(JSON.stringify(p.d)).extrato).toEqual(p.d.extrato); });
  test('extrato estragado não quebra o jogo, e quem já jogava começa com ele vazio', () => { expect(le('{"v":1,"extrato":[{"t":5,"v":1},null,{"t":"ok","v":2},{"t":"x","v":"9"}]}').extrato).toEqual([{ t: 'ok', v: 2 }]); expect(le('{"v":1,"dinheiro":50}').extrato).toEqual([]); });
});

describe('velocidade do painel do dono', () => {
  for (const n of ORDEM) for (const k of [.5, 1.5, 2, 3]) test(`${MOTOS[n].nome} ×${k}`, () => { const vai = (k: number) => { const m = new Moto({ altura: () => 0, aderencia: () => 1 }); m.modelo = MOTOS[n]; m.velocidade = k; m.forca = Math.max(1, Math.sqrt(k)); m.posiciona(0, 0, 0); for (let i = 0; i < 240 * 120 && !m.queda; i++) { m.passo({ ...entradaVazia(), gas: 1 }, F.passo); } expect(m.queda).toBeNull(); return m.v * 3.6; }; const a = vai(1), b = vai(k); console.log(n, k, a.toFixed(0), b.toFixed(0)); expect(b / a).toBeGreaterThan(k * .9); expect(b / a).toBeLessThan(k * 1.25); });
});
