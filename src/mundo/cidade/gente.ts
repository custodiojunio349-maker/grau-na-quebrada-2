import { naTela } from '../longe';
import * as THREE from 'three';
import { Batch, V, luz } from '../../modelos/geometria';
import { TORCIDA, makePerson, pose } from '../../modelos/pessoa';
import type { Pessoa } from './transito';

const MAX = 14, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0), P = V(0, 0, 0), U = V(1, 1, 1);
/** um corpo só, em pé; o andar é feito na placa de vídeo, girando pernas e braços */
function corpo(i: number) {
  const J = makePerson(TORCIDA[i], 5); pose(J, { hip: V(0, .92, 0), lean: .03, hL: V(.25, .88, .03), hR: V(-.25, .88, .03), fL: V(.1, 0, 0), fR: V(-.1, 0, 0) }); J.root.updateWorldMatrix(true, true);
  const b = new Batch(), mem: number[] = [], junta = (o: THREE.Object3D, m: number[]) => { const a = b.p.length / 3; b.copia(o); for (let k = a; k < b.p.length / 3; k++) mem.push(...m); };
  junta(J.torso, [0, 0, 0, 0]); for (const [k, s] of [['L', 0], ['R', Math.PI]] as [string, number][]) { junta(J['t' + k], [.92, .47, s, 1]); for (const n of ['s', 'sh']) junta(J[n + k], [.92, .47, s, 2]); junta(J['u' + k], [1.4, 1.13, s + Math.PI, 3]); for (const n of ['f', 'h']) junta(J[n + k], [1.4, 1.13, s + Math.PI, 4]); }
  const g = b.build(new THREE.MeshBasicMaterial()).geometry; g.setAttribute('mem', new THREE.Float32BufferAttribute(mem, 4)); return g;
}
export class DesenhoDaGente {
  private m: THREE.InstancedMesh[]; private a: THREE.InstancedBufferAttribute[]; private sombra: THREE.InstancedMesh;
  constructor(alvo: THREE.Object3D, private altura: (x: number, z: number) => number) {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
    mat.onBeforeCompile = s => { s.vertexShader = `attribute vec4 mem;attribute vec2 passo;
      vec3 gx(vec3 p,float y,float a){float c=cos(a),s=sin(a);p.y-=y;return vec3(p.x,p.y*c-p.z*s+y,p.y*s+p.z*c);}
      vec3 anda(vec3 p,bool n){if(mem.w<.5)return p;float f=passo.x+mem.z,g=sin(f)*passo.y,o=n?0.:1.;if(mem.w>3.5)p=gx(p,mem.y*o,-.35*passo.y-.25*max(0.,-g));if(mem.w>1.5&&mem.w<2.5)p=gx(p,mem.y*o,max(0.,cos(f))*.95*passo.y);return gx(p,mem.x*o,-g*(mem.w>2.5?.42:.5));}\n` + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=anda(normal,true);').replace('#include <begin_vertex>', 'vec3 transformed=anda(position,false);transformed.y+=abs(cos(passo.x))*.03*passo.y;'); };
    this.m = TORCIDA.map((_, i) => { const im = new THREE.InstancedMesh(corpo(i), mat, MAX); im.frustumCulled = false; alvo.add(im); return im; }); this.a = this.m.map(im => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2); a.setUsage(THREE.DynamicDrawUsage); im.geometry.setAttribute('passo', a); return a; });
    const c = new THREE.PlaneGeometry(1.1, 1.1); c.rotateX(-Math.PI / 2); this.sombra = new THREE.InstancedMesh(c, new THREE.MeshBasicMaterial({ map: luz, color: 0, transparent: true, opacity: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), MAX * TORCIDA.length); this.sombra.frustumCulled = false; alvo.add(this.sombra);
  }
  quadro(gente: Pessoa[], ox: number, oz: number) {
    const n = this.m.map(() => 0); let k = 0; for (const p of gente) { const x = p.x + p.ox, z = p.z + p.oz; if (Math.hypot(x - ox, z - oz) > 130 || !naTela(x, z)) continue; const r = p.roupa % this.m.length, i = n[r]; if (i >= MAX) continue; n[r]++; const y = this.altura(x, z); M.compose(P.set(x, y, z), Q.setFromAxisAngle(Y, p.rumo), U); this.m[r].setMatrixAt(i, M); this.a[r].setXY(i, p.fase, p.anda); this.sombra.setMatrixAt(k++, M.makeTranslation(x, y + .03, z)); }
    this.m.forEach((im, i) => { im.count = n[i]; im.instanceMatrix.needsUpdate = true; this.a[i].needsUpdate = true; }); this.sombra.count = k; this.sombra.instanceMatrix.needsUpdate = true;
  }
}
