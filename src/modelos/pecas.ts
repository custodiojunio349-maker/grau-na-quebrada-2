import * as THREE from 'three';
import { ASPECTO, Batch, bxg, cyl, loft, mtx, tube } from './geometria';

/** O que a oficina muda no desenho da moto. aro 0 = o original de cada modelo. */
export interface Visual { cor: number; aro: number; escape: number; retro: number; brilho?: number }
const FERRO = 0x2c2e34, CARBONO = 0x202227, TITANIO = 0x8f86b5; ASPECTO[CARBONO] = [.3, .25]; ASPECTO[TITANIO] = [.22, 1];
/** pintura brilhante para uma cor da loja */
export const verniz = (c: number, metal = 0) => { ASPECTO[c] ??= [.22, metal]; return c; };

/** Ponteira trocada: 1 = esportiva curta, 2 = direta, sem abafador. Aponta para -z no espaço de m. */
export function ponteira(b: Batch, m: THREE.Matrix4, tipo: number, liga = .02) {
  if (tipo === 1) {
    loft(b, [[.06, 0, 0, liga, liga], [-.01, 0, 0, .048, .054, 3], [-.2, 0, 0, .052, .062, 3], [-.27, 0, 0, .046, .054, 3]], CARBONO, { m }); loft(b, [[-.2, 0, 0, .054, .064, 3], [-.225, 0, 0, .054, .064, 3]], 0xd8401a, { m, passos: 1 });
    loft(b, [[-.265, 0, 0, .048, .056, 3], [-.31, 0, 0, .04, .046, 3]], 0xc4c9d0, { m, passos: 1 }); loft(b, [[-.305, 0, 0, .032, .037], [-.314, 0, 0, .032, .037]], 0x050505, { m, passos: 1 });
  } else {
    loft(b, [[.06, 0, 0, liga, liga], [-.02, 0, 0, .028, .028], [-.2, 0, 0, .031, .031], [-.27, 0, 0, .038, .038], [-.3, 0, 0, .05, .05]], TITANIO, { m }); loft(b, [[-.299, 0, 0, .043, .043], [-.303, 0, 0, .043, .043]], 0x050505, { m, passos: 1 }); loft(b, [[-.03, 0, 0, .034, .034], [-.05, 0, 0, .034, .034]], FERRO, { m, passos: 1 });
  }
}
/** Retrovisor esportivo: pequeno e redondo, na ponta do guidão. */
export function espelhoPequeno(b: Batch, x: number, y: number, z: number) {
  tube(b, new THREE.Vector3(x, y, z), new THREE.Vector3(x * 1.06, y + .055, z + .01), .006, FERRO); const g = cyl(.04, .04, .012, 18); g.rotateX(Math.PI / 2); b.add(g, 0x111215, mtx(x * 1.1, y + .085, z + .012)); const v = cyl(.034, .034, .002, 18); v.rotateX(Math.PI / 2); b.add(v, 0xc4c9d0, mtx(x * 1.1, y + .085, z + .005));
}
/** Para-lama colado na roda da frente. */
export function paralama(b: Batch, y: number, z: number, r: number, ang: number, cor: number, faixa?: number, larg = .14) {
  const arco = (a0: number, a1: number, w: number, c: number, rr: number) => { for (let i = 0; i < 9; i++) { const a = a0 + (a1 - a0) * (i + .5) / 9; for (const s of [-1, 0, 1]) b.add(bxg(w * (s ? .4 : .5), .008, rr * (a1 - a0) / 9 * 1.15), c, new THREE.Matrix4().makeTranslation(0, y, z).multiply(new THREE.Matrix4().makeRotationX(a + ang)).multiply(mtx(s * w * .4, rr - Math.abs(s) * .014, 0, 0, 0, -s * .5))); } };
  arco(-1.15, .62, larg, cor, r + .028); if (faixa !== undefined) arco(-.2, .1, larg * .7, faixa, r + .036);
}
