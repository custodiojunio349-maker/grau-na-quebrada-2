import * as THREE from 'three';
import { Batch, V, adesivo, bxg, cano, cyl, loft, luz, mtx, pintura, tube } from './geometria';
import { espelhoPequeno, paralama, ponteira, verniz, type Visual } from './pecas';
import { rodaLiga } from './esportiva';

/** meia distância entre os eixos */
export const WB = .72;
const PRETO = 0x1b1c20, FERRO = 0x2c2e34, METAL = 0x8b9098, BRANCO = 0xf4f4f2, OURO = 0xd8b020;

export function roda(r: number, larg: number, cor = 0xb9bec6) {
  const b = new Batch(), perfil: THREE.Vector2[] = [], ri = r - larg * 1.15;
  for (let i = 0; i <= 12; i++) { const a = -.35 + (Math.PI + .7) * i / 12; perfil.push(new THREE.Vector2(ri + larg * .5 + Math.sin(a) * larg * .62, -Math.cos(a) * larg * .56)); }
  const pneu = new THREE.LatheGeometry(perfil.reverse(), 40); pneu.rotateZ(Math.PI / 2); b.add(pneu, 0x17181b);
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; for (const [x, w, d, dr] of [[-.3, .3, .03, .004], [.3, .3, .03, .004], [0, .24, .026, .008]]) b.add(bxg(larg * w, .022, d), 0x0d0e10, new THREE.Matrix4().makeRotationX(a + (x ? 0 : .1)).multiply(mtx(larg * x, r - .012 + dr, 0, 0, 0, -x * 1.1))); }
  const aro = new THREE.LatheGeometry([[ri + .012, -.03], [ri - .012, -.026], [ri - .02, 0], [ri - .012, .026], [ri + .012, .03]].map(p => new THREE.Vector2(p[0], p[1])).reverse(), 40); aro.rotateZ(Math.PI / 2); b.add(aro, cor); const dentro = aro.clone(); dentro.scale(-1, 1, 1); b.add(dentro, cor);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, s = i % 2 ? 1 : -1; tube(b, V(s * .045, Math.cos(a) * .04, Math.sin(a) * .04), V(0, Math.cos(a + s * .22) * ri, Math.sin(a + s * .22) * ri), .0035, 0xc8ccd2); }
  const cubo = cyl(.038, .038, .12, 14); cubo.rotateZ(Math.PI / 2); b.add(cubo, 0x777b82); for (const s of [-1, 1]) { const f = cyl(.055, .055, .012, 16); f.rotateZ(Math.PI / 2); b.add(f, 0x777b82, mtx(s * .05, 0, 0)); }
  const disco = new THREE.Shape(); disco.absarc(0, 0, .13, 0, Math.PI * 2, false); const furo = new THREE.Path(); furo.absarc(0, 0, .088, 0, Math.PI * 2, true); disco.holes.push(furo); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, h = new THREE.Path([0, 1, 2, 3, 4].map(k => new THREE.Vector2(Math.cos(a) * .109 + Math.cos(-k * 1.257) * .008, Math.sin(a) * .109 + Math.sin(-k * 1.257) * .008))); h.closePath(); disco.holes.push(h); }
  const dg = new THREE.ExtrudeGeometry(disco, { depth: .005, bevelEnabled: false, curveSegments: 14 }); dg.rotateY(Math.PI / 2); b.add(dg, 0xa7abb3, mtx(.062, 0, 0)); for (let i = 0; i < 5; i++) b.add(bxg(.006, .07, .012), 0xa7abb3, new THREE.Matrix4().makeRotationX(i * 1.257).multiply(mtx(.064, .06, 0)));
  const m = b.build(pintura); m.castShadow = true; return m;
}

/** Motos fictícias altas: "Carcará 250", de trilha, e "Tucano 450", a mesma família com rodas de asfalto. */
export function makeBike(o: Visual = { cor: 0xd8401a, aro: 0, escape: 0, retro: 0 }, tipo: { nome: string; num: string; asfalto?: boolean } = { nome: 'CARCARÁ', num: '27' }) {
  const cor = verniz(o.cor), rf = tipo.asfalto ? .345 : .36, aroCor = o.aro ? verniz(o.aro, .5) : tipo.asfalto ? 0x202227 : 0xb9bec6;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const r = .345, rw = tipo.asfalto ? rodaLiga(r, .165, [.075], .11, aroCor, OURO) : roda(r, .115, aroCor), fw = tipo.asfalto ? rodaLiga(rf, .118, [.062], .16, aroCor, OURO) : roda(rf, .092, aroCor); rw.position.set(0, r, -WB); body.add(rw);
  const b = new Batch(), sw = new Batch();
  /* balança com corrente */
  for (const s of [-1, 1]) loft(sw, [[-WB + .06, s * .085, r - .42, .014, .026, 4], [-.4, s * .085, -.03, .016, .036, 4], [0, s * .07, 0, .018, .03, 4]], METAL);
  for (const y of [.034, -.034]) tube(sw, V(-.112, r - .42 + y * 1.6, -WB + .12), V(-.1, y, .03), .006, 0x55585f); const coroa = new THREE.RingGeometry(.058, .08, 28); coroa.rotateY(-Math.PI / 2); sw.add(coroa, OURO, mtx(-.108, r - .42, -WB + .12)); for (let i = 0; i < 6; i++) sw.add(bxg(.005, .07, .012), OURO, new THREE.Matrix4().makeTranslation(-.107, r - .42, -WB + .12).multiply(new THREE.Matrix4().makeRotationX(i * 1.047)).multiply(mtx(0, .035, 0)));
  /* quadro */
  for (const s of [-1, 1]) {
    cano(b, [V(s * .04, 1, .36), V(s * .12, .84, .2), V(s * .13, .62, -.06), V(s * .11, .38, -.13)], .021, FERRO); cano(b, [V(s * .03, .9, .38), V(s * .06, .62, .33), V(s * .09, .33, .24), V(s * .11, .3, .02), V(s * .11, .38, -.13)], .017, FERRO);
    cano(b, [V(s * .11, .78, -.04), V(s * .09, .84, -.35), V(s * .06, .9, -.76)], .014, FERRO); tube(b, V(s * .11, .55, -.1), V(s * .08, .86, -.46), .012, FERRO); tube(b, V(s * .1, .37, -.02), V(s * .27, .36, -.02), .013, METAL); b.add(bxg(.09, .014, .05), METAL, mtx(s * .24, .372, -.02));
  }
  /* amortecedor com mola */
  tube(b, V(0, .46, -.3), V(0, .8, -.2), .018, METAL); const mola: THREE.Vector3[] = []; for (let i = 0; i <= 54; i++) { const t = i / 54, a = t * 6 * Math.PI * 2; mola.push(V(Math.cos(a) * .036, .5 + t * .22, -.288 + t * .066 + Math.sin(a) * .036)); } b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mola), 110, .007, 5), 0xd8401a); tube(b, V(.05, .76, -.24), V(.05, .64, -.28), .022, OURO);
  /* motor */
  loft(b, [[-.13, 0, .43, .08, .08, 4], [-.08, 0, .42, .115, .11, 4], [.12, 0, .41, .118, .1, 4], [.2, 0, .41, .09, .075, 4]], 0x5b5f66, { lados: 20 });
  for (const s of [-1, 1]) { const t1 = cyl(.092, .098, .03, 22); t1.rotateZ(Math.PI / 2 * s); b.add(t1, 0x767b83, mtx(s * .125, .42, -.02)); const t2 = cyl(.058, .064, .03, 18); t2.rotateZ(Math.PI / 2 * s); b.add(t2, 0x767b83, mtx(s * .128, .43, .125)); for (let i = 0; i < 6; i++) { const p = cyl(.007, .007, .012, 6), a = i * 1.047; p.rotateZ(Math.PI / 2); b.add(p, METAL, mtx(s * .143, .42 + Math.sin(a) * .08, -.02 + Math.cos(a) * .08)); } }
  for (let i = 0; i < 9; i++) loft(b, [[.532 + i * .021, 0, .155 + i * .005, .084, .084, 5], [.541 + i * .021, 0, .155 + i * .005, .084, .084, 5]], 0x9a9fa7, { eixo: 'y', lados: 16, passos: 1 }); loft(b, [[.51, 0, .15, .065, .065, 4], [.72, 0, .2, .065, .065, 4]], 0x4a4d54, { eixo: 'y', passos: 1 }); loft(b, [[.72, 0, .2, .075, .08, 4], [.77, 0, .21, .07, .07, 4], [.79, 0, .215, .05, .05, 4]], 0x3a3d43, { eixo: 'y', passos: 2 });
  /* radiadores e protetor de cárter */
  for (const s of [-1, 1]) { b.add(bxg(.09, .22, .025), 0x3a3d43, mtx(s * .095, .74, .345, -.25)); for (let i = 0; i < 7; i++) b.add(bxg(.084, .006, .03), 0x9a9fa7, mtx(s * .095, .66 + i * .027, .365 - i * .007, -.25)); } loft(b, [[-.1, 0, .295, .1, .012, 3], [.2, 0, .3, .1, .014, 3], [.33, 0, .4, .07, .014, 3]], METAL);
  /* escapamento */
  cano(b, [V(.02, .63, .23), V(-.02, .6, .35), V(-.1, .46, .37), V(-.14, .36, .2), V(-.145, .39, -.05), V(-.13, .54, -.22), V(-.13, .68, -.4)], .02, 0xb48a5c, undefined, 6);
  const esc = new THREE.Matrix4().makeRotationX(-.2).setPosition(-.165, .72, -.42); if (o.escape) ponteira(b, esc, o.escape, .022); else { loft(b, [[.06, 0, 0, .022, .022], [-.01, 0, 0, .045, .052], [-.34, 0, 0, .05, .058], [-.4, 0, 0, .04, .046], [-.42, 0, 0, .026, .028]], 0xc4c9d0, { m: esc }); loft(b, [[-.425, 0, 0, .019, .02], [-.43, 0, 0, .019, .02]], 0x050505, { m: esc, passos: 1 }); for (const z of [-.02, -.33]) loft(b, [[z, 0, 0, .054, .062], [z - .02, 0, 0, .054, .062]], FERRO, { m: esc, passos: 1 }); }
  /* tanque, banco, laterais e abas */
  loft(b, [[-.2, 0, .9, .055, .045, 2.6], [-.08, 0, .91, .1, .08, 2.6], [.1, 0, .92, .135, .115, 2.5], [.24, 0, .94, .125, .11, 2.5], [.36, 0, .95, .07, .06, 2.3]], cor, { lados: 26, passos: 6 }); const tampa = cyl(.034, .036, .022, 18); b.add(tampa, 0x111215, mtx(0, 1.04, .15, -.06));
  loft(b, [[.1, 0, 1.0, .045, .026, 2.8], [-.02, 0, .985, .085, .04, 3], [-.24, 0, .952, .112, .05, 3.2], [-.46, 0, .955, .105, .05, 3.2], [-.66, 0, .972, .08, .038, 3], [-.72, 0, .975, .05, .022, 3]], PRETO, { lados: 24, passos: 5 });
  for (const s of [-1, 1]) {
    loft(b, [[-.02, s * .125, .84, .012, .05, 3], [.1, s * .155, .83, .02, .115, 3], [.24, s * .178, .8, .022, .16, 3], [.36, s * .175, .78, .02, .14, 3], [.45, s * .15, .8, .012, .06, 3]], cor, { lados: 22, passos: 6 });
    loft(b, [[.12, s * .176, .77, .006, .02, 3], [.24, s * .196, .75, .008, .07, 3], [.36, s * .19, .72, .007, .06, 3], [.41, s * .176, .73, .005, .02, 3]], BRANCO, { lados: 16, passos: 5 });
    loft(b, [[-.12, s * .115, .82, .012, .06, 3.4], [-.26, s * .128, .8, .014, .115, 3.4], [-.48, s * .122, .83, .014, .09, 3.4], [-.66, s * .1, .88, .01, .04, 3.4]], BRANCO, { lados: 22, passos: 5 });
    const n = adesivo(tipo.num, .15, .11, '#14161a'); n.position.set(s * .1435, .815, -.35); n.rotation.y = s * Math.PI / 2 + s * .03; body.add(n); const nome = adesivo(tipo.nome, .2, .045, '#ffffff'); nome.position.set(s * .2015, .872, .25); nome.rotation.set(0, s * Math.PI / 2, 0); body.add(nome);
  }
  loft(b, [[-.5, 0, .915, .085, .016, 2.4], [-.72, 0, .935, .092, .018, 2.4], [-.92, 0, .965, .075, .013, 2.4], [-1.03, 0, .995, .045, .007, 2.4]], cor, { lados: 22, passos: 5 });
  b.add(bxg(.03, .16, .01), PRETO, mtx(0, .87, -.93, .45)); b.add(bxg(.17, .11, .008), 0xdfe3e8, mtx(0, .8, -.965, .35)); b.add(bxg(.17, .024, .01), 0x33404c, mtx(0, .842, -.981, .35)); for (const s of [-1, 1]) tube(b, V(0, .9, -.9), V(s * .11, .9, -.91), .006, PRETO), b.add(bxg(.045, .026, .03), 0xe8702a, mtx(s * .12, .9, -.91));
  const balanca = sw.build(pintura); balanca.position.set(0, .42, -.12); balanca.castShadow = true; body.add(balanca); const bm = b.build(pintura); bm.castShadow = true; body.add(bm);
  /* descanso lateral: recolhido andando, aberto parado sozinho */
  const ds = new Batch(); tube(ds, V(0, 0, 0), V(.12, -.33, -.02), .011, FERRO); ds.add(bxg(.05, .01, .05), FERRO, mtx(.125, -.335, -.02)); const descanso = ds.build(pintura); descanso.position.set(.12, .35, -.1); body.add(descanso); descanso.rotation.order = 'YXZ'; const dobra = (k: number) => { descanso.rotation.x = 1.35 * k; descanso.rotation.y = .36 * k; }; dobra(1);
  const tail = new THREE.Mesh(bxg(.09, .03, .03), new THREE.MeshBasicMaterial({ color: 0xff2a14 })); tail.position.set(0, .945, -.985); body.add(tail);
  const brilho = (c: number, e: number) => new THREE.Sprite(new THREE.SpriteMaterial({ map: luz, color: c, blending: THREE.AdditiveBlending, depthWrite: false, opacity: e })); const tg = brilho(0xff2410, .7); tg.position.set(0, .945, -1.04); body.add(tg);

  /* frente: mesa, garfo, guidão, para-lama e farol */
  const ang = .42, rk = new THREE.Group(), fr = new THREE.Group(), garfo = new THREE.Group(); rk.position.set(0, .98, .4); rk.rotation.x = -ang; rk.add(fr); body.add(rk);
  const fl = (.98 - rf) / Math.cos(ang), fo = WB - .4 - fl * Math.sin(ang), f = new Batch(), lo = new Batch(), reto = (x: number, y: number, z: number, i = 0) => mtx(x, y, z, ang + i);
  for (const s of [-1, 1]) {
    tube(f, V(s * .1, .07, 0), V(s * .1, -fl * .56, fo * .56), .026, OURO); tube(lo, V(s * .1, -fl * .42, fo * .42), V(s * .1, -fl, fo), .021, 0xc4c9d0); loft(lo, [[-fl * .62, s * .108, fo * .62 + .03, .03, .012, 3], [-fl - .02, s * .108, fo + .02, .034, .03, 3]], BRANCO, { eixo: 'y' });
    cano(f, [V(0, .13, .02), V(s * .09, .135, .015), V(s * .19, .2, 0), V(s * .29, .205, -.04), V(s * .41, .195, -.095)], .0115, METAL); tube(f, V(s * .28, .205, -.036), V(s * .415, .195, -.097), .018, 0x0e0e10); tube(f, V(s * .24, .205, .015), V(s * .39, .185, .0), .005, METAL); f.add(bxg(.05, .035, .035), PRETO, mtx(s * .245, .205, -.015));
    cano(f, [V(s * .2, .19, .03), V(s * .3, .2, .075), V(s * .42, .19, .03), V(s * .425, .195, -.09)], .007, METAL); loft(f, [[-.055, 0, 0, .1, .012, 3], [0, 0, .012, .115, .016, 3], [.055, 0, 0, .09, .012, 3]], cor, { eixo: 'y', m: mtx(s * .325, .2, .068, 0, s * .22) });
    if (o.retro === 1) espelhoPequeno(f, s * .415, .195, -.097); else if (!o.retro) { tube(f, V(s * .25, .21, 0), V(s * .29, .37, -.03), .005, PRETO); loft(f, [[-.008, 0, 0, .05, .03, 2.6], [.008, 0, 0, .055, .034, 2.6]], 0x111215, { m: mtx(s * .31, .4, -.03, .25, s * -.12) }); f.add(bxg(.09, .052, .002), 0xc4c9d0, mtx(s * .31, .4, -.045, .25, s * -.12)); }
  }
  loft(f, [[.055, 0, .0, .135, .035, 4], [.09, 0, .0, .13, .03, 4]], METAL, { eixo: 'y', passos: 1 }); loft(f, [[-.13, 0, .01, .135, .035, 4], [-.095, 0, .005, .135, .035, 4]], METAL, { eixo: 'y', passos: 1 }); f.add(bxg(.11, .055, .02), 0x111215, mtx(0, .17, .06, -.35)); f.add(bxg(.09, .036, .004), 0x33404c, mtx(0, .176, .049, -.35));
  if (tipo.asfalto) paralama(lo, -fl, fo, rf, ang, cor, BRANCO); else loft(f, [[-.24, 0, -.06, .045, .008, 2.4], [-.1, 0, -.005, .075, .015, 2.4], [.12, 0, .028, .092, .018, 2.4], [.34, 0, .012, .08, .014, 2.4], [.52, 0, -.045, .04, .007, 2.4]], cor, { lados: 22, passos: 6, m: reto(0, -.17, .03) });
  loft(f, [[-.17, 0, 0, .045, .02, 3], [-.1, 0, .02, .1, .032, 3], [.02, 0, .032, .125, .036, 3], [.13, 0, .012, .11, .026, 3], [.2, 0, -.02, .07, .01, 3]], BRANCO, { eixo: 'y', lados: 24, passos: 5, m: reto(0, .0, .115, -.12) }); loft(f, [[.075, 0, .034, .122, .024, 3], [.14, 0, .015, .112, .026, 3], [.205, 0, -.018, .072, .012, 3]], cor, { eixo: 'y', lados: 24, m: reto(0, .0, .115, -.12) });
  const aro = new THREE.TorusGeometry(.066, .012, 8, 24); f.add(aro, 0x111215, reto(0, .005, .178, -.12)); const fm = f.build(pintura); fm.castShadow = true; fr.add(fm);
  fw.position.set(0, -fl, fo); garfo.add(fw); const gm = lo.build(pintura); gm.castShadow = true; garfo.add(gm); fr.add(garfo);
  const hl = new THREE.Mesh(new THREE.SphereGeometry(.066, 18, 8, 0, 6.3, 0, .9), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1d6, emissiveIntensity: 1.1, roughness: .08 })); hl.scale.set(1, .4, 1); hl.position.set(0, .0, .165); hl.rotation.x = Math.PI / 2 + ang - .12; fr.add(hl); const hg = brilho(0xffe8c4, .35); hg.scale.set(.7, .7, 1); hg.position.set(0, .0, .24); fr.add(hg);
  const hand = V(.35, .2, -.06).applyAxisAngle(V(1, 0, 0), -ang).add(rk.position);
  return { root, dobra, balanca, garfo, body, fr, rw, fw, r, tg, seat: V(0, 1.0, -.2), hand, peg: V(.24, .4, -.02), lean: .3, carga: V(0, 1.0, -.74) };
}
export type Moto3D = ReturnType<typeof makeBike>;
