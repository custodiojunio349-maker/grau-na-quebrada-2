import type { NomeMoto } from '../config/fisica';
import { visualDe, type Pecas } from '../config/loja';
import { makeEsportiva } from './esportiva';
import { makeBike, type Moto3D } from './moto3d';
import { makeNova } from './frota';
import { makeRua } from './rua';
import { ASPECTO } from './geometria';

/** Desenha qualquer uma das motos, já com as peças da oficina. */
export function fazMoto(n: NomeMoto, p: Pecas): Moto3D {
  const v = visualDe(n, p); if (v.brilho !== undefined) ASPECTO[v.cor] = ([[.22, 0], [.26, .45], [.75, 0]] as [number, number][])[v.brilho] ?? [.22, 0];
  const m = n === 'gaviao' ? makeEsportiva(v) : n === 'carcara' ? makeBike(v) : n === 'tucano' ? makeBike(v, { nome: 'TUCANO', num: '45', asfalto: true }) : n === 'sabia' || n === 'harpia' ? makeRua(n, v) : makeNova(n, v); m.root.rotation.order = 'YXZ'; return m;
}
/** solta a memória de um desenho que não vai mais ser usado */
export function descarta(m: Moto3D) { m.root.traverse((o: any) => { o.geometry?.dispose?.(); if (o.material && !o.material.vertexColors) { o.material.map?.isCanvasTexture && !o.isSprite && o.material.map.dispose(); o.material.dispose(); } }); }
