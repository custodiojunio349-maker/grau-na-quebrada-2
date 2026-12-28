import * as THREE from 'three';
import { ASPECTO, Batch, V, adesivo, bxg, cano, cyl, loft, luz, mtx, pintura, tube } from './geometria';
import { WB, type Moto3D } from './moto3d';
import { espelhoPequeno, paralama, ponteira, verniz, type Visual } from './pecas';

const PRETO = 0x1b1c20, FERRO = 0x2c2e34, METAL = 0x8b9098, BRANCO = 0xf4f4f2, OURO = 0xd8b020, AZUL = 0x1c4fb0, VERMELHO = 0xd0212b, VIDRO = 0x14181f, CARBONO = 0x202227;
ASPECTO[AZUL] = [.2, .05]; ASPECTO[VERMELHO] = [.22, 0]; ASPECTO[CARBONO] = [.3, .25];

/** roda de liga com pneu largo de asfalto e disco de freio */
export function rodaLiga(r: number, larg: number, discos: number[], rd: number, cor = CARBONO, fitaCor = VERMELHO) {
  const b = new Batch(), ri = r - .108, perfil: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) { const a = -.25 + (Math.PI + .5) * i / 14; perfil.push(new THREE.Vector2(ri + .02 + Math.max(-.02, Math.sin(a)) * .088, -Math.cos(a) * larg * .5)); }
  const pneu = new THREE.LatheGeometry(perfil, 44); pneu.rotateZ(Math.PI / 2); b.add(pneu, 0x17181b); for (let i = 0; i < 18; i++) for (const s of [-1, 1]) b.add(bxg(larg * .3, .004, .008), 0x0d0e10, new THREE.Matrix4().makeRotationX(i / 18 * 6.283 + (s > 0 ? .17 : 0)).multiply(mtx(larg * .2 * s, r - .008, 0, 0, s * .6, -s * .38)));
  const w = larg * .42, aro = new THREE.LatheGeometry([[ri + .014, -w], [ri - .006, -w * .94], [ri - .024, -w * .5], [ri - .024, w * .5], [ri - .006, w * .94], [ri + .014, w]].map(p => new THREE.Vector2(p[0], p[1])).reverse(), 44); aro.rotateZ(Math.PI / 2); b.add(aro, cor); const dentro = aro.clone(); dentro.scale(-1, 1, 1); b.add(dentro, cor);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const a = i * 1.2566, d = a + s * .2; tube(b, V(0, Math.cos(a) * .035, Math.sin(a) * .035), V(0, Math.cos(d) * (ri - .015), Math.sin(d) * (ri - .015)), .011, cor, .015); }
  const cubo = cyl(.045, .045, larg * .8, 16); cubo.rotateZ(Math.PI / 2); b.add(cubo, FERRO); const fita = new THREE.TorusGeometry(ri + .006, .0035, 5, 44); fita.rotateY(Math.PI / 2); for (const s of [-1, 1]) b.add(fita, fitaCor, mtx(s * w * 1.02, 0, 0));
  for (const x of discos) { for (const l of [-1, 1]) { const g = new THREE.RingGeometry(rd - .044, rd, 40); g.rotateY(l * Math.PI / 2); b.add(g, 0xa7abb3, mtx(x + l * .0025, 0, 0)); } for (let i = 0; i < 8; i++) b.add(bxg(.006, .05, .012), OURO, new THREE.Matrix4().makeRotationX(i * .7854).multiply(mtx(x, rd - .062, 0))); }
  const m = b.build(pintura); m.castShadow = true; return m;
}

/** lateral da carenagem: seções [z, x, y, raio x, raio y, quadratura] */
const LATERAL = [[.5, .165, .74, .012, .05, 3], [.4, .195, .665, .024, .17, 3.4], [.24, .212, .57, .028, .25, 3.6], [.06, .208, .47, .026, .2, 3.6], [-.1, .19, .375, .02, .11, 3.2], [-.2, .165, .33, .01, .05, 3]];
/** ponto da superfície da lateral, pra colar faixa e nome na curva certa */
function pele(z: number, y: number) {
  let i = 0; while (i < LATERAL.length - 2 && z < LATERAL[i + 1][0]) i++; const t = Math.min(1, Math.max(0, (LATERAL[i][0] - z) / (LATERAL[i][0] - LATERAL[i + 1][0]))), q = (n: number) => LATERAL[Math.min(LATERAL.length - 1, Math.max(0, n))];
  const [cx, cy, rx, ry, n] = [1, 2, 3, 4, 5].map(k => { const a = q(i - 1)[k], b = q(i)[k], c = q(i + 1)[k], d = q(i + 2)[k]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }); return cx + rx * Math.max(0, 1 - Math.min(1, Math.abs((y - cy) / ry)) ** n) ** (1 / n);
}
/** faixa colada: linha de cima e linha de baixo em [z, y] */
function faixa(b: Batch, cima: number[][], baixo: number[][], cor: number, s: number) {
  const N = 26, K = 6, ponto = (l: number[][], t: number) => { const k = Math.min(l.length - 2, Math.floor(t * (l.length - 1))), f = t * (l.length - 1) - k; return [l[k][0] + (l[k + 1][0] - l[k][0]) * f, l[k][1] + (l[k + 1][1] - l[k][1]) * f]; }, g = new THREE.PlaneGeometry(1, 1, N, K), P = g.attributes.position;
  for (let j = 0; j <= K; j++) for (let i = 0; i <= N; i++) { const a = ponto(cima, s > 0 ? i / N : 1 - i / N), c = ponto(baixo, s > 0 ? i / N : 1 - i / N), z = a[0] + (c[0] - a[0]) * j / K, y = a[1] + (c[1] - a[1]) * j / K; P.setXYZ(j * (N + 1) + i, s * (pele(z, y) + .0025), y, z); } g.computeVertexNormals(); b.add(g, cor);
}

/** Esportiva fictícia "Gavião 1000": quatro cilindros em linha, carenagem inteira. */
export function makeEsportiva(o: Visual = { cor: BRANCO, aro: 0, escape: 0, retro: 0 }): Moto3D {
  const cor = verniz(o.cor || BRANCO), aroCor = o.aro ? verniz(o.aro, .5) : CARBONO;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const r = .345, rw = rodaLiga(r, .18, [.075], .11, aroCor), fw = rodaLiga(r, .118, [-.066, .062], .16, aroCor); rw.position.set(0, r, -WB); body.add(rw); const b = new Batch(), sw = new Batch();
  /* balança de alumínio, corrente e coroa */
  for (const s of [-1, 1]) loft(sw, [[-WB + .02, s * .12, r - .42, .015, .036, 4], [-.52, s * .122, -.05, .02, .05, 4], [-.3, s * .115, .0, .024, .062, 4], [0, s * .085, 0, .024, .045, 4]], METAL); for (const y of [.034, -.03]) tube(sw, V(-.098, r - .42 + y * 1.5, -WB + .12), V(-.09, y, .03), .006, 0x55585f);
  const coroa = new THREE.RingGeometry(.055, .08, 28); coroa.rotateY(-Math.PI / 2); sw.add(coroa, OURO, mtx(-.1, r - .42, -WB + .12));
  /* quadro de alumínio, motor de quatro cilindros e radiador */
  for (const s of [-1, 1]) { loft(b, [[-.2, s * .12, .47, .022, .06, 4], [-.08, s * .135, .6, .026, .065, 4], [.12, s * .15, .76, .026, .06, 4], [.34, s * .08, .9, .026, .06, 4]], METAL); tube(b, V(s * .1, .74, -.1), V(s * .07, .93, -.62), .014, FERRO); tube(b, V(s * .11, .56, -.16), V(s * .08, .87, -.44), .012, FERRO); }
  loft(b, [[-.2, 0, .44, .1, .1, 5], [-.1, 0, .42, .15, .13, 6], [.16, 0, .42, .155, .12, 6], [.27, 0, .43, .12, .09, 5]], 0x4a4d54, { lados: 20 }); loft(b, [[.5, 0, .1, .17, .1, 6], [.68, 0, .16, .17, .1, 6], [.76, 0, .18, .155, .08, 5]], 0x5b5f66, { eixo: 'y', passos: 2 });
  for (const s of [-1, 1]) { const t = cyl(.082, .09, .035, 22); t.rotateZ(Math.PI / 2 * s); b.add(t, 0x3a3d43, mtx(s * .165, .43, -.04)); } b.add(bxg(.3, .28, .03), 0x3a3d43, mtx(0, .58, .335, -.18)); for (let i = 0; i < 9; i++) b.add(bxg(.28, .005, .034), 0x9a9fa7, mtx(0, .47 + i * .027, .355 - i * .005, -.18));
  /* quatro coletores que viram um, e ponteira curta do lado direito */
  for (let i = 0; i < 4; i++) { const x = -.105 + i * .07; cano(b, [V(x, .6, .27), V(x, .5, .345), V(x * .9, .34, .33), V(x * .5, .255, .16), V(x * .3 - .02, .245, -.02)], .019, 0xb48a5c, undefined, 5); } cano(b, [V(-.02, .245, -.02), V(-.04, .25, -.16), V(-.11, .29, -.28), V(-.165, .36, -.36)], .032, 0xb48a5c, undefined, 6);
  const esc = new THREE.Matrix4().makeRotationX(.36).setPosition(-.185, .37, -.36); if (o.escape) ponteira(b, esc, o.escape, .034); else { loft(b, [[.04, 0, 0, .034, .034], [-.03, 0, 0, .05, .066, 3], [-.24, 0, 0, .055, .075, 3], [-.31, 0, 0, .045, .058, 3]], 0xc4c9d0, { m: esc }); loft(b, [[-.29, 0, 0, .05, .066, 3], [-.36, 0, 0, .042, .05, 3]], CARBONO, { m: esc, passos: 1 }); loft(b, [[-.355, 0, 0, .032, .038], [-.364, 0, 0, .032, .038]], 0x050505, { m: esc, passos: 1 }); b.add(bxg(.006, .05, .14), VERMELHO, esc.clone().multiply(mtx(-.0555, 0, -.13))); }
  /* tanque, banco e rabeta afilada */
  loft(b, [[-.2, 0, .86, .07, .05, 2.6], [-.1, 0, .895, .115, .09, 2.6], [.06, 0, .925, .165, .125, 2.7], [.2, 0, .925, .165, .125, 2.7], [.34, 0, .9, .1, .08, 2.4]], cor, { lados: 28, passos: 6 }); loft(b, [[-.16, 0, .925, .03, .045, 2.6], [-.02, 0, .975, .05, .075, 2.6], [.16, 0, .985, .05, .07, 2.6], [.29, 0, .95, .03, .05, 2.4]], AZUL, { lados: 20, passos: 5 }); b.add(cyl(.032, .034, .02, 18), 0x111215, mtx(0, 1.055, .13, -.04));
  loft(b, [[-.12, 0, .87, .07, .03, 3], [-.26, 0, .865, .125, .038, 3.2], [-.42, 0, .885, .13, .038, 3.2], [-.5, 0, .92, .1, .035, 3]], PRETO, { lados: 24, passos: 5 });
  loft(b, [[-.3, 0, .82, .1, .04, 3], [-.46, 0, .88, .125, .06, 3], [-.62, 0, .955, .1, .055, 2.8], [-.78, 0, 1.01, .07, .036, 2.6], [-.93, 0, 1.045, .03, .012, 2.4]], cor, { lados: 26, passos: 6 }); loft(b, [[-.5, 0, .955, .07, .03, 3], [-.64, 0, 1.005, .066, .022, 3], [-.78, 0, 1.038, .045, .014, 3]], PRETO, { lados: 18 }); for (const s of [-1, 1]) loft(b, [[-.36, s * .108, .84, .012, .028, 3], [-.54, s * .108, .905, .012, .032, 3], [-.74, s * .07, .985, .01, .02, 3]], AZUL, { lados: 14 });
  /* bico da carenagem, bolha e laterais */
  loft(b, [[.3, 0, .84, .17, .11, 3], [.42, 0, .87, .2, .13, 3], [.56, 0, .885, .185, .12, 2.8], [.7, 0, .875, .125, .085, 2.6], [.82, 0, .845, .04, .035, 2.4]], cor, { lados: 28, passos: 6 }); loft(b, [[.33, 0, 1.07, .12, .055, 2.2], [.44, 0, 1.045, .14, .075, 2.3], [.58, 0, .98, .125, .055, 2.3], [.7, 0, .925, .07, .03, 2.2]], VIDRO, { lados: 24, passos: 6 }); loft(b, [[.3, 0, .97, .11, .03, 3], [.36, 0, .985, .13, .05, 3]], PRETO);
  for (const s of [-1, 1]) {
    loft(b, LATERAL.map(l => [l[0], s * l[1], ...l.slice(2)]), cor, { lados: 32, passos: 7 });
    faixa(b, [[.33, .74], [.1, .6], [-.13, .42]], [[.37, .64], [.17, .5], [-.09, .335]], AZUL, s); faixa(b, [[.4, .595], [.2, .425], [.0, .315]], [[.4, .54], [.24, .385], [.06, .3]], VERMELHO, s);
    loft(b, [[.36, s * .185, .83, .012, .02, 3], [.26, s * .178, .79, .012, .03, 3], [.14, s * .165, .73, .01, .02, 3]], CARBONO, { lados: 12 });
     if (!o.retro) { /* retrovisores com pisca */ tube(b, V(s * .15, .98, .5), V(s * .3, 1.06, .46), .009, PRETO); loft(b, [[.42, s * .345, 1.075, .055, .026, 2.8], [.47, s * .34, 1.078, .06, .03, 2.8], [.51, s * .325, 1.078, .03, .016, 2.6]], CARBONO, { lados: 16 }); b.add(bxg(.095, .042, .002), 0xc4c9d0, mtx(s * .345, 1.075, .418)); b.add(bxg(.05, .01, .006), 0xe8702a, mtx(s * .36, 1.06, .5)); }
    /* pedaleira recuada */ b.add(bxg(.012, .12, .1), METAL, mtx(s * .15, .43, -.2)); tube(b, V(s * .15, .42, -.2), V(s * .24, .42, -.2), .011, METAL);
    const nome = adesivo('GAVIÃO', .3, .075, '#ffffff'); nome.position.set(s * .2445, .545, .15); nome.rotation.set(0, s * Math.PI / 2, 0); nome.rotation.order = 'YXZ'; nome.rotation.z = s * -.62; body.add(nome); const mil = adesivo('1000', .15, .06, '#ffffff'); mil.position.set(s * .123, .912, -.55); mil.rotation.order = 'YXZ'; mil.rotation.set(0, s * Math.PI / 2, s * .36); body.add(mil);
  }
  loft(b, [[.34, 0, .37, .1, .06, 3], [.2, 0, .29, .175, .07, 3.4], [0, 0, .265, .165, .055, 3.4], [-.24, 0, .29, .11, .035, 3]], cor, { lados: 24, passos: 5 }); loft(b, [[.24, 0, .235, .14, .02, 3], [0, 0, .218, .13, .018, 3], [-.22, 0, .258, .09, .015, 3]], CARBONO, { lados: 18 });
  /* máscara preta embaixo do bico, com as entradas de ar */ loft(b, [[.44, 0, .82, .185, .1, 3], [.58, 0, .835, .176, .09, 2.8], [.7, 0, .835, .126, .068, 2.6], [.825, 0, .82, .045, .03, 2.4]], CARBONO, { lados: 28, passos: 6 }); for (const s of [-1, 1]) loft(b, [[.6, s * .1, .8, .045, .03, 3], [.735, s * .066, .806, .036, .024, 3], [.765, s * .062, .806, .03, .018, 3]], 0x050505, { lados: 14 });
  /* suporte de placa */ tube(b, V(0, .95, -.78), V(0, .8, -.92), .01, PRETO); b.add(bxg(.17, .11, .008), 0xdfe3e8, mtx(0, .77, -.945, .3)); for (const s of [-1, 1]) b.add(bxg(.045, .016, .02), 0xe8702a, mtx(s * .1, .85, -.9));
  const balanca = sw.build(pintura); balanca.position.set(0, .42, -.12); balanca.castShadow = true; body.add(balanca); const bm = b.build(pintura); bm.castShadow = true; body.add(bm);
  const ds = new Batch(); tube(ds, V(0, 0, 0), V(.12, -.27, -.02), .011, FERRO); ds.add(bxg(.05, .01, .05), FERRO, mtx(.125, -.275, -.02)); const descanso = ds.build(pintura); descanso.position.set(.12, .29, -.1); body.add(descanso); descanso.rotation.order = 'YXZ'; const dobra = (k: number) => { descanso.rotation.x = 1.35 * k; descanso.rotation.y = .3 * k; }; dobra(1);
  const brilho = (c: number, e: number) => new THREE.Sprite(new THREE.SpriteMaterial({ map: luz, color: c, blending: THREE.AdditiveBlending, depthWrite: false, opacity: e })), tail = new THREE.Mesh(bxg(.1, .016, .02), new THREE.MeshBasicMaterial({ color: 0xff2a14 })); tail.position.set(0, 1.012, -.86); body.add(tail); const tg = brilho(0xff2410, .7); tg.position.set(0, 1.015, -.93); body.add(tg);
  /* farol duplo em faixa */
  const lf = new Batch(); for (const s of [-1, 1]) { const q = [V(s * .032, .862, .806), V(s * .085, .874, .756), V(s * .142, .905, .672), V(s * .168, .935, .598)]; for (let i = 0; i < 3; i++) tube(lf, q[i], q[i + 1], [.008, .012, .01][i], 0xffffff, [.012, .01, .005][i]); } body.add(new THREE.Mesh(lf.build(pintura).geometry, new THREE.MeshBasicMaterial({ color: 0xf2f6ff })));
  const hg = brilho(0xe4eeff, .2); hg.scale.set(.55, .28, 1); hg.position.set(0, .85, .84); body.add(hg);

  /* frente: garfo invertido, semiguidões baixos e para-lama */
  const ang = .42, rk = new THREE.Group(), fr = new THREE.Group(), garfo = new THREE.Group(); rk.position.set(0, .9, .4); rk.rotation.x = -ang; rk.add(fr); body.add(rk); const fl = (.9 - r) / Math.cos(ang), fo = WB - .4 - fl * Math.sin(ang), f = new Batch(), lo = new Batch();
  for (const s of [-1, 1]) {
    tube(f, V(s * .105, .08, 0), V(s * .105, -fl * .62, fo * .62), .028, OURO); tube(lo, V(s * .105, -fl * .5, fo * .5), V(s * .105, -fl, fo), .021, 0xc4c9d0); loft(lo, [[-fl - .03, s * .105, fo, .022, .035, 3], [-fl + .09, s * .105, fo - .015, .024, .03, 3]], PRETO, { eixo: 'y' }); lo.add(bxg(.04, .1, .055), OURO, mtx(s * .09, -fl + .11, fo - .13, .5));
    tube(f, V(s * .11, .055, .01), V(s * .34, .02, -.075), .012, METAL); tube(f, V(s * .22, .038, -.03), V(s * .35, .019, -.078), .018, 0x0e0e10); tube(f, V(s * .18, .05, .035), V(s * .33, .03, .0), .005, METAL); f.add(bxg(.04, .035, .035), PRETO, mtx(s * .19, .05, -.018));
  }
  loft(f, [[.06, 0, 0, .14, .035, 4], [.085, 0, 0, .135, .03, 4]], METAL, { eixo: 'y', passos: 1 }); loft(f, [[-.14, 0, .01, .14, .035, 4], [-.1, 0, .005, .14, .035, 4]], METAL, { eixo: 'y', passos: 1 }); f.add(bxg(.15, .07, .015), 0x111215, mtx(0, .13, .09, -.25)); f.add(bxg(.13, .052, .004), 0x33404c, mtx(0, .134, .08, -.25));
  paralama(lo, -fl, fo, r, ang, cor, VERMELHO); if (o.retro === 1) for (const s of [-1, 1]) espelhoPequeno(f, s * .35, .019, -.078);
  const fm = f.build(pintura); fm.castShadow = true; fr.add(fm); fw.position.set(0, -fl, fo); garfo.add(fw); const gm = lo.build(pintura); gm.castShadow = true; garfo.add(gm); fr.add(garfo);
  const hand = V(.29, .03, -.055).applyAxisAngle(V(1, 0, 0), -ang).add(rk.position);
  return { root, dobra, balanca, garfo, body, fr, rw, fw, r, tg, seat: V(0, .9, -.3), hand, peg: V(.21, .43, -.2), lean: .72, carga: V(0, 1.06, -.74) };
}
