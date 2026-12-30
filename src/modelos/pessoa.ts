import * as THREE from 'three';
import { BAIXO, Batch, V, bxg, cano, limita, loft, mtx, pintura, sph } from './geometria';
import type { Moto3D } from './moto3d';
import { VOLTA, corrida, metros, mix, suave } from './passada';
export { passada } from './passada';

/** Roupas: blusa, manga, calça, tênis e pele. */
export interface Roupa { blusa: number; manga: number; calca: number; canela?: number; tenis: number; pele: number; cabelo: number; mochila?: number; capacete?: boolean; bone?: number; /** personagens da história ganham rosto detalhado */ rosto?: Rosto }
export interface Rosto { cabelo?: 'longo' | 'coque'; bigode?: number; barba?: number; oculos?: boolean; palha?: boolean; avental?: number; brinco?: boolean; distintivo?: boolean; ruga?: boolean }
export const NANDO: Roupa = { blusa: 0x15796f, manga: 0x15796f, calca: 0x25354f, tenis: 0xf4f4f2, pele: 0x9a6a4a, cabelo: 0x1d1714, mochila: 0xe8702a, capacete: true };
export const TORCIDA: Roupa[] = [
  { blusa: 0xe3b93a, manga: 0xe3b93a, calca: 0x2d3b58, tenis: 0xe9e9e6, pele: 0x7a5236, cabelo: 0x15110f, bone: 0x274a86 }, { blusa: 0xb7352e, manga: 0x9a6a4a, calca: 0x33373e, canela: 0x9a6a4a, tenis: 0x1d2026, pele: 0x9a6a4a, cabelo: 0x2a1c14 },
  { blusa: 0xe6e2d8, manga: 0xe6e2d8, calca: 0x44618c, tenis: 0xb7352e, pele: 0xb98260, cabelo: 0x3a2417, bone: 0x1d2026 }, { blusa: 0x6a4a94, manga: 0x5e3d28, calca: 0x1d2026, tenis: 0xe9e9e6, pele: 0x5e3d28, cabelo: 0x120e0c }, { blusa: 0x3f7f4c, manga: 0xc08a66, calca: 0x8b7a5c, canela: 0xc08a66, tenis: 0x33373e, pele: 0xc08a66, cabelo: 0x4a2f1c },
];
const TH = .45, SHN = .46, UA = .3, FA = .3;
/** Personagem articulado. O principal é o Nando, 22 anos, entregador da Vila Jacarandá. */
export function makePerson(o: Roupa = NANDO, lados = 18) {
  const root = new THREE.Group(), J: Record<string, any> = { root }, Y = { eixo: 'y' as const, lados, passos: lados > 12 ? 4 : lados > 5 ? 2 : 1 };
  const mk = (b: Batch, pai: THREE.Object3D = root) => { const m = b.build(pintura); m.castShadow = true; pai.add(m); return m; };
  /* tronco: calça, blusa, gola, zíper e mochila */
  let b = new Batch();
  loft(b, [[-.13, 0, -.005, .07, .07], [-.08, 0, -.012, .15, .125, 2.3], [0, 0, -.012, .166, .125, 2.4], [.09, 0, -.005, .15, .108, 2.3]], o.calca, Y);
  loft(b, [[.015, 0, -.008, .172, .13, 2.4], [.04, 0, -.008, .18, .136, 2.4], [.09, 0, -.004, .172, .125, 2.4], [.2, 0, 0, .168, .118, 2.4], [.33, 0, .002, .192, .128, 2.5], [.43, 0, -.004, .205, .12, 2.5], [.5, 0, -.012, .178, .098, 2.3], [.55, 0, -.012, .1, .078], [.575, 0, -.008, .074, .068]], o.blusa, Y);
  loft(b, [[.545, 0, -.006, .084, .078], [.6, 0, 0, .074, .07], [.625, 0, .004, .07, .066]], o.mochila ? 0x1d2026 : o.blusa, Y); loft(b, [[.55, 0, 0, .055, .055], [.7, 0, .008, .052, .055]], o.pele, Y);
  if (o.mochila) { b.add(bxg(.012, .42, .006), 0x1d2026, mtx(0, .3, .1275, -.01)); loft(b, [[.06, 0, -.175, .11, .03, 4], [.1, 0, -.19, .14, .07, 4], [.3, 0, -.195, .145, .078, 4], [.44, 0, -.175, .12, .058, 4], [.49, 0, -.15, .07, .02, 4]], o.mochila, Y); loft(b, [[.1, 0, -.26, .09, .02, 4], [.26, 0, -.268, .095, .024, 4]], 0x33373e, Y); for (const s of [-1, 1]) cano(b, [V(s * .1, .47, -.12), V(s * .115, .53, -.03), V(s * .115, .47, .098), V(s * .12, .33, .122), V(s * .15, .18, .08), V(s * .15, .12, -.08)], .014, 0x33373e); }
  if (o.rosto?.avental) { const c = o.rosto.avental; loft(b, [[-.12, 0, .01, .13, .128, 2.6], [.04, 0, .01, .15, .132, 2.6], [.1, 0, .01, .12, .124, 2.6], [.36, 0, .01, .095, .126, 2.8], [.4, 0, .01, .09, .12, 2.8]], c, { ...Y, arco: [.35, Math.PI - .35] }); for (const s of [-1, 1]) cano(b, [V(s * .08, .39, .125), V(s * .1, .49, .085), V(s * .09, .55, -.02)], .011, c); }
  if (o.rosto?.distintivo) { for (const s of [-1, 1]) b.add(bxg(.075, .02, .1), 0x111a2c, mtx(s * .14, .54, -.01, 0, 0, -s * .3)); b.add(bxg(.045, .05, .012), 0xd8b020, mtx(.085, .4, .118)); b.add(bxg(.09, .018, .01), 0xe9e9e6, mtx(-.08, .41, .12)); b.add(bxg(.035, .24, .012), 0x111a2c, mtx(0, .4, .12)); }
  J.torso = mk(b); J.head = new THREE.Group(); J.head.position.set(0, .66, 0); J.torso.add(J.head);
  b = new Batch(); loft(b, [[-.045, 0, .035, .035, .045], [-.01, 0, .025, .066, .078], [.05, 0, .012, .08, .096], [.12, 0, .002, .084, .1], [.18, 0, -.006, .07, .085], [.215, 0, -.01, .02, .03]], o.pele, Y);
  if (!o.capacete) { b.add(sph(.018, 8, 6), o.pele, mtx(0, .065, .112)); for (const s of [-1, 1]) { b.add(sph(.012, 8, 6), 0x111215, mtx(s * .033, .098, .09)); b.add(sph(.02, 8, 6), o.pele, mtx(s * .083, .07, 0)); } b.add(bxg(.04, .007, .01), 0x7a3f33, mtx(0, .022, .102)); loft(b, [[.08, 0, -.03, .088, .08], [.14, 0, -.014, .092, .098], [.2, 0, -.01, .075, .085], [.232, 0, -.01, .02, .03]], o.cabelo, Y); if (o.bone) { loft(b, [[.135, 0, -.004, .095, .108], [.19, 0, -.006, .085, .095], [.24, 0, -.01, .03, .035]], o.bone, Y); loft(b, [[.08, 0, .14, .07, .007], [.17, 0, .132, .055, .005]], o.bone, { lados }); } if (o.rosto) rosto(b, o, o.rosto); }
  mk(b, J.head);
  if (o.capacete) { /* capacete fechado de trilha, com óculos, queixeira e pala */
    b = new Batch(); const casco = [[-.05, 0, -.015, .1, .11], [-.01, 0, -.01, .13, .14], [.07, 0, -.005, .146, .16], [.15, 0, -.008, .143, .158], [.22, 0, -.012, .112, .128], [.262, 0, -.015, .055, .065], [.272, 0, -.015, .005, .006]], fatia = (y0: number, y1: number, k: number) => { const n = 5, q: number[][] = []; for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; let a = 0; while (casco[a + 1][0] < y) a++; const t = (y - casco[a][0]) / (casco[a + 1][0] - casco[a][0]), z = casco[a].map((v, c) => v + (casco[a + 1][c] - v) * t); q.push([y, 0, z[2], z[3] * k, z[4] * k]); } return q; }, F = Math.PI / 2;
    loft(b, casco, 0xf1ece0, { ...Y, lados: 26, passos: 5 }); loft(b, fatia(.035, .15, 1.035), 0x1d2026, { eixo: 'y', lados: 22, arco: [F - 1.05, F + 1.05] }); loft(b, fatia(.052, .135, 1.06), 0x14181f, { eixo: 'y', lados: 22, arco: [F - .88, F + .88] });
    for (const s of [-1, 1]) { loft(b, fatia(.155, .2, 1.05), 0xd8401a, { eixo: 'y', lados: 12, arco: s > 0 ? [-.9, .95] : [Math.PI - .95, Math.PI + .9] }); loft(b, fatia(.065, .1, 1.045), 0x1d2026, { eixo: 'y', lados: 10, arco: s > 0 ? [-1.3, .5] : [Math.PI - .5, Math.PI + 1.3] }); }
    const q = [V(-.128, .01, .01), V(-.115, -.02, .1), V(-.06, -.028, .182), V(0, -.028, .2), V(.06, -.028, .182), V(.115, -.02, .1), V(.128, .01, .01)]; const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 26, .034, 10); b.add(t, 0xf1ece0); b.add(bxg(.05, .022, .012), 0x1d2026, mtx(0, -.028, .23)); for (const s of [-1, 1]) b.add(bxg(.028, .014, .012), 0x1d2026, mtx(s * .06, -.026, .213, 0, s * .4));
    loft(b, [[.06, 0, .225, .105, .012, 3], [.16, 0, .232, .108, .012, 3], [.27, 0, .222, .085, .007, 3]], 0xd8401a, { lados: 22, passos: 5 }); mk(b, J.head);
  }
  const membro = (S: number[][], cor: number, mais?: (b: Batch) => void) => { const q = new Batch(); loft(q, S, cor, Y); mais?.(q); return mk(q); };
  const braco = () => membro([[.035, 0, 0, .035, .035], [.015, 0, 0, .062, .06], [-.04, 0, 0, .07, .066], [-.14, 0, 0, .061, .06], [-.25, 0, 0, .054, .054], [-.32, 0, 0, .048, .048]], o.manga === o.pele ? o.blusa : o.manga);
  const ante = () => membro([[.025, 0, 0, .042, .042], [0, 0, 0, .052, .052], [-.07, 0, 0, .055, .054], [-.18, 0, 0, .045, .043], [-.262, 0, 0, .041, .038]], o.manga, q => { if (o.capacete) { loft(q, [[-.05, .0, 0, .057, .056], [-.09, 0, 0, .056, .055]], 0xe8702a, Y); loft(q, [[-.24, 0, 0, .046, .044], [-.285, 0, 0, .042, .04]], 0x1d2026, Y); } });
  J.uL = braco(); J.uR = braco(); J.fL = ante(); J.fR = ante();
  const coxa = () => membro([[.05, 0, 0, .06, .06], [.01, 0, 0, .092, .094], [-.1, 0, .004, .093, .096], [-.26, 0, .004, .079, .082], [-.4, 0, .002, .068, .07], [-.475, 0, 0, .055, .056]], o.calca), cane = o.canela ?? o.calca;
  const perna = () => membro([[.035, 0, 0, .05, .05], [0, 0, .004, .066, .068], [-.1, 0, -.008, .065, .072], [-.22, 0, -.006, .056, .06], [-.36, 0, 0, .054, .058], [-.43, 0, .004, .058, .064]], cane, q => { if (!o.canela) loft(q, [[-.41, 0, .004, .062, .068], [-.44, 0, .004, .063, .069]], cane, Y); });
  J.tL = coxa(); J.tR = coxa(); J.sL = perna(); J.sR = perna();
  const mao = () => { const q = new Batch(), c = o.capacete ? 0x1d2026 : o.pele; loft(q, [[-.045, 0, .012, .018, .02, 3], [-.03, 0, .012, .034, .03, 3], [.03, 0, .012, .036, .03, 3], [.045, 0, .012, .02, .02, 3]], c, { ...Y, m: mtx(0, 0, -.022, .5, 0, Math.PI / 2) }); for (let i = 0; i < 4; i++) { const g = new THREE.TorusGeometry(.027, .0115, 7, 10, 4.2); g.rotateY(Math.PI / 2); q.add(g, c, mtx(-.033 + i * .022, 0, 0, 2.6)); } return mk(q); }; J.hL = mao(); J.hR = mao();
  const pe = () => { const q = new Batch(), z = { lados, passos: Y.passos }; loft(q, [[-.085, 0, -.012, .025, .025, 2.6], [-.065, 0, 0, .04, .044, 2.4], [0, 0, .006, .046, .05, 2.3], [.07, 0, -.01, .047, .034, 2.3], [.14, 0, -.018, .044, .025, 2.4], [.178, 0, -.024, .025, .014, 2.4]], o.tenis, z); loft(q, [[-.095, 0, -.042, .03, .013, 4], [-.06, 0, -.044, .045, .016, 4], [.06, 0, -.044, .05, .015, 4], [.15, 0, -.04, .046, .015, 4], [.19, 0, -.036, .025, .01, 4]], o.capacete ? 0xe8702a : 0xe9e9e6, z); return mk(q); }; J.shL = pe(); J.shR = pe();
  return J;
}
/** rosto de perto: olhos, sobrancelha, nariz, boca e o que cada um tem de seu. x>0 é o lado esquerdo da pessoa */
function rosto(b: Batch, o: Roupa, r: Rosto) {
  const escura = ((o.pele >> 1) & 0x7f7f7f) + ((o.pele >> 3) & 0x1f1f1f), sobra = r.ruga ? o.cabelo : 0x1a1310, tubo = (p: THREE.Vector3[], raio: number, cor: number) => cano(b, p, raio, cor);
  for (const s of [-1, 1]) {
    b.add(sph(.0165, 14, 10), 0xf6f3ec, mtx(s * .034, .094, .0835)); b.add(sph(.0092, 12, 8), 0x2b1a10, mtx(s * .0335, .0935, .0935)); b.add(sph(.0028, 6, 5), 0xffffff, mtx(s * .0315, .0975, .102));
    tubo([V(s * .016, .108, .0985), V(s * .034, .1125, .0965), V(s * .054, .104, .082)], .0036, escura); tubo([V(s * .013, .124, .1), V(s * .035, .1325, .095), V(s * .06, .124, .075)], r.ruga ? .006 : .0052, sobra);
    b.add(sph(.0095, 8, 6), o.pele, mtx(s * .012, .056, .113)); if (r.ruga) tubo([V(s * .025, .055, .103), V(s * .041, .035, .09)], .0018, escura); if (r.brinco) b.add(sph(.0085, 8, 6), 0xd8b020, mtx(s * .09, .043, .004));
    if (r.oculos) { const t = new THREE.TorusGeometry(.0245, .0028, 6, 20); b.add(t, 0x1b1c20, mtx(s * .034, .092, .11, 0, s * .22)); tubo([V(s * .058, .095, .1), V(s * .085, .092, .03)], .0022, 0x1b1c20); } }
  if (r.oculos) tubo([V(-.011, .095, .1155), V(.011, .095, .1155)], .0025, 0x1b1c20); b.add(sph(.0135, 10, 8), o.pele, mtx(0, .062, .117)); tubo([V(0, .105, .1), V(0, .064, .113)], .0085, o.pele);
  tubo([V(-.028, .026, .092), V(-.013, .0195, .103), V(0, .018, .1055), V(.013, .0195, .103), V(.028, .026, .092)], .0042, 0x8a4038); tubo([V(-.016, .0135, .1), V(0, .011, .104), V(.016, .0135, .1)], .0036, 0x9c5348);
  if (r.bigode !== undefined) for (const s of [-1, 1]) tubo([V(s * .003, .04, .113), V(s * .018, .037, .109), V(s * .034, .026, .095)], .0068, r.bigode);
  if (r.barba !== undefined) { tubo([V(-.076, .06, .035), V(-.064, .005, .068), V(-.03, -.022, .096), V(0, -.027, .102), V(.03, -.022, .096), V(.064, .005, .068), V(.076, .06, .035)], .0115, r.barba); }
  const Y = { eixo: 'y' as const, lados: 18, passos: 4 }; if (r.cabelo) { for (const s of [-1, 1]) tubo([V(0, .2, .066), V(s * .045, .178, .078), V(s * .078, .13, .05), V(s * .09, .08, .012)], .017, o.cabelo); }
  if (r.cabelo === 'longo') { loft(b, [[-.2, 0, -.105, .02, .015], [-.16, 0, -.105, .055, .032], [-.05, 0, -.09, .085, .05], [.06, 0, -.06, .1, .062], [.16, 0, -.03, .095, .08], [.21, 0, -.015, .06, .06]], o.cabelo, Y); for (const s of [-1, 1]) tubo([V(s * .085, .12, .015), V(s * .1, .02, .0), V(s * .098, -.08, .01), V(s * .075, -.16, .035)], .021, o.cabelo); }
  if (r.cabelo === 'coque') b.add(sph(.047, 14, 10), o.cabelo, mtx(0, .225, -.075));
  if (r.palha) { loft(b, [[.142, 0, -.004, .165, .185], [.15, 0, -.004, .168, .188], [.156, 0, -.004, .1, .112], [.2, 0, -.006, .094, .106], [.245, 0, -.008, .075, .09], [.255, 0, -.01, .02, .03]], 0xd9b878, Y); loft(b, [[.156, 0, -.004, .104, .117], [.18, 0, -.005, .101, .114]], 0x5a3a24, Y); }
  if (r.distintivo && o.bone) b.add(bxg(.03, .03, .012), 0xd8b020, mtx(0, .185, .092, -.25));
}
const _d = V(0, 0, 0), _m = V(0, 0, 0), _p = V(0, 0, 0);
function ik(a, b, from, to, L1, L2, pole) {
  _d.copy(to).sub(from); let d = _d.length(); const mx = L1 + L2 - .004; if (d > mx) { to.copy(from).addScaledVector(_d, mx / d); d = mx; _d.copy(to).sub(from); } _d.divideScalar(d || 1);
  const c = (L1 * L1 + d * d - L2 * L2) / (2 * d || 1), h = Math.sqrt(Math.max(0, L1 * L1 - c * c));
  _p.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize(); _m.copy(from).addScaledVector(_d, c).addScaledVector(_p, h);
  a.position.copy(from); a.quaternion.setFromUnitVectors(BAIXO, _p.copy(_m).sub(from).normalize()); b.position.copy(_m); b.quaternion.setFromUnitVectors(BAIXO, _p.copy(to).sub(_m).normalize());
}
/* hip, lean (inclinação do tronco), mãos e pés em coordenadas locais; +x é o lado esquerdo */
export function pose(J, s) {
  J.torso.position.copy(s.hip); J.torso.rotation.set(s.lean, s.twist || 0, s.roll || 0); J.head.rotation.set((s.head === undefined ? -s.lean * .8 : s.head), s.look || 0, 0); J.torso.updateMatrix();
  for (const [k, sg] of [['L', 1], ['R', -1]] as [string, number][]) {
    const sho = V(sg * .205, .5, 0).applyMatrix4(J.torso.matrix), hp = V(sg * .09, 0, 0).add(s.hip), hd = s['h' + k].clone(), ft = s['f' + k].clone().add(V(0, .07, 0));
    ik(J['u' + k], J['f' + k], sho, hd, UA, FA, s.elbow ? V(sg * s.elbow.x, s.elbow.y, s.elbow.z) : V(sg * .5, -.5, -.6)); ik(J['t' + k], J['s' + k], hp, ft, TH, SHN, V(sg * (s.knee || .1), .1, 1));
    J['h' + k].position.copy(hd); J['sh' + k].position.copy(ft).y -= .015; J['sh' + k].rotation.x = s['toe' + k] || 0;
  }
}
/** onde está o pé em cada ponto da passada (0 a 1): encosta na frente, vai pra trás com o chão, empurra com a ponta e volta dobrado pelo alto */
function pe(p: number, v: number, R: number, m: number) {
  p -= Math.floor(p); const chao = mix(.62, .3, R), vao = chao * metros(v) * m, frente = vao * mix(.5, .37, R), tras = frente - vao, sai = mix(.55, .95, R) * m;
  if (p < chao) { const q = p / chao, a = sai * suave((q - .5) / .5) - mix(.26, .06, R) * m * (1 - suave(q / .22)); return { z: frente - vao * q, y: a > 0 ? .13 * Math.sin(a) : -.07 * Math.sin(a), a }; }
  const q = (p - chao) / (1 - chao), k = -vao / chao * (1 - chao) * .3, h = q * q * (3 - 2 * q); return { z: tras + vao * h + k * (q * (1 - q) * (1 - q) - q * q * (1 - q)), y: .13 * Math.sin(sai) * (1 - q) + mix(.075, .36, R) * m * Math.sin(Math.PI * q ** .85), a: mix(sai * (1 + .25 * Math.sin(Math.PI * q)), -mix(.26, .06, R) * m, suave(q * 1.1)) };
}
/** t: onde está a passada, em radianos. maos: 0 soltas, 1 pistola, 2 arma comprida, 3 mexendo na moto agachado. vira: inclina pra dentro da curva */
export function poseWalk(J, t, sp, air, maos = 0, vira = 0) {
  if (air) return pose(J, { hip: V(0, .98, 0), lean: .15, hL: V(.5, 1.45, .2), hR: V(-.5, 1.45, .2), fL: V(.12, .25, .2), fR: V(-.12, .12, -.25) });
  const br = Math.sin(performance.now() * .002) * .008;
  if (maos === 3) return pose(J, { hip: V(0, .6 + br, -.06), lean: .42, hL: V(.1 + Math.sin(t * 9) * .02, .74, .46), hR: V(-.1, .74 + Math.sin(t * 13) * .025, .48), fL: V(.16, 0, .16), fR: V(-.14, 0, -.2), knee: .5 });
  const R = corrida(sp), m = suave(sp / .9), p = t / VOLTA, L = pe(p, sp, R, m), D = pe(p + .5, sp, R, m), c = Math.cos(t), solto = maos ? .3 : 1, lado = mix(.095, .06, R * m);
  const hip = V(0, .92 + br * (1 - m) + m * mix(-.022 + .016 * Math.cos(2 * t - 3.9), -.055 + .038 * Math.cos(2 * t - 5), R), 0), lean = mix(.03, .19, R * m), twist = c * m * mix(.07, .2, R) * solto, roll = -vira * .16 * R;
  J.torso.position.copy(hip); J.torso.rotation.set(lean, twist, roll); J.torso.updateMatrix();
  /* o braço balança ao contrário da perna, com o cotovelo dobrado quando corre */
  const mao = (sg: number) => { const s = -sg * c * m, a = mix(.06 + .34 * s, -.2 + .72 * s, R), b = a + mix(.24 + .16 * Math.max(0, s), 1.62 + .18 * s, R), h = V(sg * .205, .5, 0).applyMatrix4(J.torso.matrix); h.x += sg * mix(.05, .035 - .1 * Math.max(0, s) - .03, R); h.y -= Math.cos(a) * UA + Math.cos(b) * FA; h.z += Math.sin(a) * UA + Math.sin(b) * FA; return h; };
  const arma = maos ? { hR: V(-.1, 1.3, maos === 1 ? .48 : .26), hL: V(maos === 1 ? -.04 : -.06, maos === 1 ? 1.28 : 1.34, maos === 1 ? .47 : .56), elbow: { x: .7, y: -.7, z: -.1 } } : { hL: mao(1), hR: mao(-1), elbow: { x: mix(.45, .3, R), y: -.15, z: -1 } };
  pose(J, { hip, lean, twist, roll, look: -twist * .9, toeL: L.a, toeR: D.a, fL: V(lado, L.y, L.z), fR: V(-lado, D.y, D.z), ...arma });
}
/** Piloto montado. corpo: -1 pra frente, 1 pra trás. pe: 0 nenhum, 1 pé no chão. */
export function poseRide(J: Pessoa, K: Moto3D, p: { ang: number; corpo: number; guidao: number; pe: number; ladoPe: number; treme: number; curva: number; vento: number; ar: number }) {
  const { ang, corpo, guidao, pe, ladoPe } = p, tras = Math.max(0, corpo), frente = Math.max(0, -corpo), s = K.seat, cs = Math.cos(guidao), sn = Math.sin(guidao), alto = p.ar;
  /* corpo joga pra dentro da curva (direita = -x), levanta do banco no salto e abaixa no vento */
  const hip = V(-p.curva * .1, s.y - tras * .01 + frente * .06 + p.treme * .5 + alto * .14, s.z - tras * .19 + frente * .05 - alto * .06), lean = K.lean + frente * .22 - tras * .06 + limita(ang, 0, 1) * .16 + p.vento * .3 + alto * .3;
  const mao = (sg: number) => V(sg * K.hand.x * cs, K.hand.y + .02, K.hand.z - sg * sn * K.hand.x), pedal = (sg: number) => V(sg * K.peg.x, K.peg.y, K.peg.z);
  const o: Record<string, any> = { hip, lean, roll: p.curva * .1, look: -p.curva * .35 - guidao * -.5, hL: mao(1), hR: mao(-1), fL: pedal(1), fR: pedal(-1), knee: .3 + tras * .25, elbow: { x: 1, y: .25, z: -.35 }, head: -lean * .85 + limita(ang, -.6, 1) * .6 };
  if (pe > .01) { const k = ladoPe > 0 ? 'fL' : 'fR', alvo = ang > .2 ? V(ladoPe * .42, .12, -.3 - Math.sin(ang) * .2) : V(ladoPe * .36, .02, -.02); o[k].lerp(alvo, pe); }
  pose(J, o);
}
export type Pessoa = ReturnType<typeof makePerson>;
