import * as THREE from 'three';
import { Batch, V, adesivo, bxg, mtx, pintura, tube } from './geometria';
import type { Tipo } from '../trabalhos';

/** Carga de cada trabalho: mochila nas costas, caixa grande ou engradado na garupa. */
export function fazCarga(t: Tipo) {
  const b = new Batch(), g = new THREE.Group();
  if (t === 'entrega') { b.add(bxg(.42, .44, .36), 0xd8401a, mtx(0, .3, -.34)); b.add(bxg(.43, .05, .37), 0x1d2026, mtx(0, .53, -.34)); b.add(bxg(.43, .03, .37), 0xe9e9e6, mtx(0, .13, -.34)); const p = adesivo('VAI VOANDO', .36, .1, '#ffffff'); p.position.set(0, .34, -.5215); p.rotation.y = Math.PI; g.add(p); }
  else if (t === 'frete') { b.add(bxg(.52, .46, .5), 0x9a6f42, mtx(0, .25, 0)); b.add(bxg(.07, .47, .51), 0xcaa670, mtx(0, .25, 0)); b.add(bxg(.6, .03, .56), 0x33373e, mtx(0, .01, 0)); for (const s of [-1, 1]) { b.add(bxg(.03, .475, .515), 0x1d2026, mtx(s * .16, .25, 0)); tube(b, V(s * .26, 0, .1), V(s * .12, -.16, .2), .008, 0x1d2026); } }
  else { b.add(bxg(.44, .03, .4), 0x274a86, mtx(0, .015, 0)); for (const s of [-1, 1]) for (const h of [.09, .18, .27]) { b.add(bxg(.44, .035, .02), 0x274a86, mtx(0, h, s * .19)); b.add(bxg(.02, .035, .4), 0x274a86, mtx(s * .21, h, 0)); } for (const x of [-.2, .2]) for (const z of [-.18, .18]) b.add(bxg(.03, .3, .03), 0x274a86, mtx(x, .15, z)); b.add(bxg(.22, .2, .3), 0xb98a55, mtx(-.08, .14, 0, 0, .1)); b.add(bxg(.15, .3, .2), 0xc79a62, mtx(.12, .18, .05, 0, -.15)); b.add(bxg(.16, .12, .22), 0xe9e2d2, mtx(-.07, .3, .02, 0, .3)); }
  const m = b.build(pintura); m.castShadow = true; g.add(m); return g;
}
