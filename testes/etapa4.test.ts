import { describe, expect, test } from 'vitest';
import { Moto, entradaVazia, type Entrada } from '../src/fisica/moto';
import { FISICA as F, MOTOS, type NomeMoto } from '../src/config/fisica';
import { MODELOS, ORDEM, ORIGINAL, PECAS, ficha, forcaDas, precoPeca } from '../src/config/loja';
import { Progresso, le } from '../src/progresso';
import { Pontos } from '../src/pontos';
import { RAIO, TRABALHOS, Trabalho, endereco, lugarDo, type Evento, type Tipo } from '../src/trabalhos';
import { naRua } from '../src/mundo/cidade/tracado';
const plano = { altura: () => 0, aderencia: () => 1 }, dt = F.passo, G = 57.3;
const nova = (n: NomeMoto, forca = 1, carga = 0) => { const m = new Moto(plano); m.modelo = MOTOS[n]; m.forca = forca; m.carga = carga; m.posiciona(0, 0, 0); return m; };
function roda(m: Moto, seg: number, fn: (m: Moto, t: number, e: Entrada) => void, cada?: (m: Moto, t: number) => void) { for (let i = 0; i < seg / dt && !m.queda; i++) { const e = entradaVazia(); fn(m, i * dt, e); m.passo(e, dt); cada?.(m, i * dt); } return m; }
const TUDO = { ...ORIGINAL, motor: 3, escape: 2 };

describe('as motos', () => {
  const finais: number[] = []; let base = 0;
  for (const n of ORDEM) for (const forca of [1, forcaDas(TUDO)]) test(`${MOTOS[n].nome} força ${forca.toFixed(2)}: acelera sem virar, empina e segura`, () => {
    let t60 = 0, mx = 0; const m = roda(nova(n, forca), 60, (_m, _t, e) => { e.gas = 1; }, (m, t) => { mx = Math.max(mx, m.ang * G); if (!t60 && m.v > 16.67) t60 = t; }); const final = m.v * 3.6, f = ficha(n, forca > 1 ? TUDO : ORIGINAL);
    const e = nova(n, forca); for (let i = 0; i < 9999 && e.v < 8; i++) e.passo({ ...entradaVazia(), gas: 1 }, dt); let t25 = 0; const fim = roda(e, 5, (_m, _t, e) => { e.gas = 1; e.grau = 1; }, (m, t) => { if (!t25 && m.ang * G > 25) t25 = t; });
    const s = nova(n, forca); for (let i = 0; i < 9999 && s.v < 8; i++) s.passo({ ...entradaVazia(), gas: 1 }, dt); let liga = 1, freia = 0, prox = 0, a = 0, w = 0, no = 0; roda(s, 20, (m, t, e) => { if (t >= prox) { prox = t + .15; liga = a + w * .35 < m.equilibrio ? 1 : 0; freia = a + w * .3 > m.equilibrio + .2 ? 1 : 0; a = m.ang; w = m.giro; } e.gas = liga; e.grau = 1; e.freioT = freia; }, m => { if (m.ang * G > 25) no += dt; });
    console.log(MOTOS[n].nome, forca.toFixed(2), '0-60', t60.toFixed(1), 'final', final.toFixed(0), 'ficha', f.kmh.toFixed(0), 'ang reto', mx.toFixed(0), 't25', t25.toFixed(2), fim.queda, 'segura', no.toFixed(1), s.queda);
    expect(m.queda).toBeNull(); expect(mx).toBeLessThan(15); expect(t25).toBeGreaterThan(.12); expect(t25).toBeLessThan(3); expect(no).toBeGreaterThan(8); expect(Math.abs(f.kmh - final) / final).toBeLessThan(.1); if (forca === 1) { finais.push(final); base = t60; } else { expect(t60).toBeLessThanOrEqual(base + .02); expect(final).toBeGreaterThan(finais[finais.length - 1] + 2); }
  });
  test('cada moto mais cara corre mais', () => { const arr = ORDEM.map(n => ficha(n, ORIGINAL).arrancada); expect(arr).toEqual([...arr].sort((a, b) => a - b)); expect(ficha('gaviao', ORIGINAL).arrancada).toBeLessThan(.95); expect(finais).toEqual([...finais].sort((a, b) => a - b)); expect(ORDEM.map(n => MODELOS[n].preco)).toEqual(ORDEM.map(n => MODELOS[n].preco).sort((a, b) => a - b)); });
  test('caixa de 45 kg pesa e tanque seco enfraquece, mas ainda anda e sobe', () => { const vai = (m: Moto) => roda(m, 6, (_m, _t, e) => { e.gas = 1; }).v; const n = vai(nova('sabia')), c = vai(nova('sabia', 1, 45)), s = nova('sabia'); s.seca = true; const v = vai(s); console.log(n.toFixed(1), c.toFixed(1), v.toFixed(1)); expect(c).toBeLessThan(n * .95); expect(v).toBeLessThan(n * .75); expect(v).toBeGreaterThan(5); const lad = new Moto({ altura: (_x, z) => z * .25, aderencia: () => 1 }); lad.modelo = MOTOS.sabia; lad.carga = 45; lad.seca = true; lad.posiciona(0, 0, 0); roda(lad, 12, (_m, _t, e) => { e.gas = 1; }); console.log('ladeira seca', lad.v.toFixed(1)); expect(lad.v).toBeGreaterThan(2); });
});

describe('dinheiro e salvamento', () => {
  test('começa só com a Sabiá; quem já jogava fica com Carcará e Gavião', () => { expect(Object.keys(le(null).motos)).toEqual(['sabia']); const d = le(null, '{"moto":"gaviao"}'); expect(d.moto).toBe('gaviao'); expect(Object.keys(d.motos).sort()).toEqual(['carcara', 'gaviao', 'sabia']); });
  test('salvo estragado não quebra', () => { for (const t of ['', '{', '[]', '7', 'null', '{"v":1}', '{"v":1,"dinheiro":"x","motos":{"gaviao":5,"sabia":{"pecas":{"cor":99,"motor":3},"tem":["motor9","cor2",4],"tanque":-3}},"moto":"nave","lugar":{"x":9999,"z":0,"rumo":0},"hora":77}']) { const d = le(t); expect(d.moto).toBe('sabia'); expect(d.dinheiro).toBe(0); expect(d.lugar).toBeNull(); expect(d.motos.sabia!.pecas.motor).toBe(0); expect(d.motos.sabia!.pecas.cor).toBe(0); } });
  test('comprar, trocar peça e abastecer', () => {
    const p = new Progresso(); p.zera(); expect(p.compraMoto('carcara')).toBe(false); p.ganha(7500, 'Teste'); expect(p.compraMoto('carcara')).toBe(true); expect(p.d.dinheiro).toBe(1500); expect(p.compraMoto('carcara')).toBe(false);
    const q = { ...ORIGINAL, cor: 2, escape: 1 }; expect(p.conta('carcara', q)).toBe(850); expect(p.poePecas('carcara', q)).toBe(true); expect(p.d.dinheiro).toBe(650); expect(p.conta('carcara', q)).toBe(0); expect(p.poePecas('carcara', ORIGINAL)).toBe(true); expect(p.poePecas('carcara', q)).toBe(true); expect(p.d.dinheiro).toBe(650); expect(p.poePecas('carcara', { ...q, motor: 3 })).toBe(false); expect(p.atual.pecas.motor).toBe(0);
    p.atual.tanque = .5; expect(p.abastece()).toBe(15); expect(p.atual.tanque).toBe(1); p.atual.tanque = 0; p.d.dinheiro = 6; expect(p.abastece()).toBe(6); expect(p.atual.tanque).toBeCloseTo(.2); expect(p.d.dinheiro).toBe(0);
    expect(le(JSON.stringify(p.d))).toEqual(p.d);
  });
  test('preços inteiros', () => { for (const n of ORDEM) for (const c of PECAS) c.itens.forEach((_, i) => { const v = precoPeca(n, c.chave, i); expect(v % 10).toBe(0); expect(v === 0).toBe(i === 0); }); });
});

describe('pontos', () => {
  const lance = (nome: string, v = 10, guina = 0, pe = false) => ({ nome, v, guina, pe }), vai = (p: Pontos, s: number, l: ReturnType<typeof lance>) => { let r: ReturnType<Pontos['passo']> = null; for (let i = 0; i < s * 60; i++) r = p.passo(1 / 60, l) ?? r; return r; };
  test('grau paga por tempo e distância', () => { const p = new Pontos(); vai(p, 5, lance('Grau')); const r = vai(p, 4, lance(''))!; expect(r.pontos).toBeGreaterThan(95); expect(r.pontos).toBeLessThan(105); expect(r.dinheiro).toBe(Math.floor(r.pontos / 20)); expect(p.ativo).toBe(false); });
  test('combo sobe quando emenda, e cai no chão perde tudo', () => { const p = new Pontos(); vai(p, 2, lance('Grau')); vai(p, 1.5, lance('')); expect(p.combo).toBe(1); vai(p, 2, lance('RL')); vai(p, 1.5, lance('')); vai(p, 2, lance('Grau')); expect(p.combo).toBe(3); const t = p.total; expect(t).toBeGreaterThan(3 * 120); expect(p.perde()).toBe(t); expect(p.ativo).toBe(false); expect(vai(p, 5, lance(''))).toBeNull(); });
  test('manobra curtinha não conta', () => { const p = new Pontos(); vai(p, .4, lance('Grau')); expect(vai(p, 5, lance(''))).toBeNull(); expect(p.combo).toBe(0); });
  test('borrachão parado não rende pra sempre', () => { const p = new Pontos(); vai(p, 60, lance('Borrachão', 0)); const r = vai(p, 4, lance(''))!; expect(r.pontos).toBeLessThan(45); });
  test('combo não passa de 5', () => { const p = new Pontos(); for (let i = 0; i < 9; i++) { vai(p, 1, lance('Grau')); vai(p, 1, lance('')); } expect(p.total).toBeLessThan(5 * 9 * 21); });
});

describe('trabalhos', () => {
  let s = 1; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (const t of Object.keys(TRABALHOS) as Tipo[]) test(`${t}: do começo ao fim`, () => {
    let min = 1e9, max = 0, dm = 1e9, dx = 0; expect(lugarDo(t)).toBeTruthy(); for (let k = 0; k < 300; k++) { const w = new Trabalho(t, rnd, () => true); min = Math.min(min, w.base); max = Math.max(max, w.base + (w.prazo ? w.gorjeta : 0)); dm = Math.min(dm, w.distancia); dx = Math.max(dx, w.distancia); for (const p of w.paradas) expect(naRua(p.x, p.z)).toBeTruthy(); }
    console.log(t, 'paga', min, max, 'distância', dm.toFixed(0), dx.toFixed(0)); const w = new Trabalho(t, rnd, () => true), em = (v = 0, pode = true) => { let r: Evento | null = null; for (let i = 0; i < 40 && !r; i++) r = w.passo(1 / 60, { x: w.alvo.x + RAIO * .5, z: w.alvo.z, v, pode }); return r; };
    expect(em(8)).toBeNull(); expect(em(0, false)).toBeNull(); expect(em()).toEqual({ tipo: 'pegou' }); const cheio = w.base + w.gorjeta; w.caiu(); expect(w.base + w.gorjeta).toBeLessThan(cheio); let r = em(); while (r?.tipo === 'entregou') r = em(); expect(r?.tipo).toBe('acabou'); expect((r as any).ganho).toBeGreaterThan(20);
  });
  test('atrasado perde só a gorjeta', () => { const w = new Trabalho('entrega', rnd, () => true); w.pegou = true; w.passo(9999, { x: 999, z: 999, v: 5, pode: true }); expect(w.gorjeta).toBe(0); expect(w.base).toBeGreaterThan(40); });
  test('endereço cai na rua', () => { for (let i = 0; i < 500; i++) { const e = endereco(rnd, () => true, 'x'); expect(naRua(e.x, e.z)).toBeTruthy(); expect(e.nome).toMatch(/\d+$/); } });
});
