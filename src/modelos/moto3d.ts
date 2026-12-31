import type * as THREE from 'three';
import type { V } from './geometria';

/** meia distância entre os eixos */
export const WB = .72;
type P = ReturnType<typeof V>;
/** Uma moto montada: partes que mexem e pontos onde o piloto encosta. */
export interface Moto3D {
  root: THREE.Group; body: THREE.Group; /** recolhe (1) ou abre (0) o descanso */ dobra(k: number): void; balanca: THREE.Object3D; garfo: THREE.Group; /** frente que vira com o guidão */ fr: THREE.Group; rw: THREE.Mesh; fw: THREE.Mesh; r: number; /** brilho da lanterna */ tg: THREE.Sprite;
  seat: P; hand: P; peg: P; lean: number; /** onde vai a carga */ carga: P;
}
