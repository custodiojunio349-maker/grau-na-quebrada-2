import type * as THREE from 'three';
import type { Chao } from '../fisica/moto';

export type Modo = 'cidade' | 'pista';
/** Onde o jogador está, passado ao mundo a cada quadro. */
export interface Jogador { x: number; z: number; rumo: number; v: number; vx: number; vz: number; naMoto: boolean; motoX: number; motoZ: number; motoRumo: number; festa: boolean; caido: boolean; /** dirigindo um carro */ carro?: boolean }
export interface Batida { dx: number; dz: number; motivo: string; vx: number; vz: number }
/** O que todo modo de jogo precisa oferecer: chão, paredes e vida própria. */
export interface Mundo {
  id: Modo; raiz: THREE.Group; chao: Chao; inicio: { x: number; z: number; rumo: number };
  /** quanto empurrar um ponto de raio r pra fora de uma parede (null = livre). y = altura do ponto */
  empurra(x: number, z: number, r: number, y?: number): Batida | null;
  /** devolve a força da batida em coisas soltas (cones, lixeiras) */
  passo(dt: number, t: number, j: Jogador): number;
  arruma(): void; detalhe(alto: boolean): void;
  /** false quando o ponto está dentro de um prédio (a câmera desvia) */
  livre?(x: number, z: number, y: number): boolean;
}
