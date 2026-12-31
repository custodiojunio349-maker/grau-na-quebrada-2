import * as THREE from 'three';

/**
 * Sombra de contato: o escurinho que aparece bem onde uma coisa encosta no chão (pneu, pé, poste, parede).
 * É só uma conta na placa de vídeo, sem imagem, e funciona até nos gráficos leves.
 */
const GLSL = `float bola(vec2 p,vec2 r){float d=length(p/r);return exp(-d*d*2.2);}`;
const base = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 };
export type Forma = 'moto' | 'carro' | 'pe';
const TIPO: Record<Forma, number> = { pe: 0, moto: 1, carro: 2 };
/** sombras de coisas que andam: cada uma com sua forma, posição e altura do chão */
export class Contatos {
  malha: THREE.InstancedMesh; private dado: THREE.InstancedBufferAttribute; private n = 0;
  constructor(max: number) {
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); this.dado = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.dado.setUsage(THREE.DynamicDrawUsage); g.setAttribute('dado', this.dado);
    this.malha = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ ...base, vertexShader: 'attribute vec4 dado;varying vec4 vD;varying vec2 vP;varying float vL;void main(){vD=dado;vec4 p=instanceMatrix*vec4(position,1.);vP=vec2(position.x*length(instanceMatrix[0].xyz),position.z*length(instanceMatrix[2].xyz));vec4 q=modelViewMatrix*p;vL=-q.z;gl_Position=projectionMatrix*q;}',
      /* dado: x = forma, y = altura da frente, z = altura de trás, w = meio comprimento entre as rodas */
      fragmentShader: `varying vec4 vD;varying vec2 vP;varying float vL;${GLSL}
void main(){float a=0.,f=exp(-vD.y*5.),t=exp(-vD.z*5.);if(vD.x<.5)a=bola(vP,vec2(.3))*.42*f+(bola(vP-vec2(.12,.03),vec2(.1,.2))+bola(vP+vec2(.12,-.03),vec2(.1,.2)))*.5*f;
else if(vD.x<1.5){a=(bola(vP-vec2(0.,vD.w),vec2(.12,.24))*.85+bola(vP-vec2(0.,vD.w),vec2(.24,.45))*.35)*f+(bola(vP+vec2(0.,vD.w),vec2(.14,.26))*.85+bola(vP+vec2(0.,vD.w),vec2(.26,.45))*.35)*t+bola(vP,vec2(.34,.95))*.42*min(f+.35,1.)*t;}
else{vec2 q=vec2(abs(vP.x)-.72,abs(vP.y)-vD.w*.62);a=(bola(q,vec2(.2,.42))*.8+smoothstep(.55,-.1,max(abs(vP.x)-.86,abs(vP.y)-vD.w+.1))*.62)*f;}
gl_FragColor=vec4(0.,0.,0.,min(a,.88)*(1.-smoothstep(70.,130.,vL)));}` }), max); this.malha.frustumCulled = false; this.malha.count = 0; this.malha.renderOrder = 1;
  }
  comeca() { this.n = 0; }
  /** x, y, z = ponto do chão embaixo; normal = pra onde o chão olha; hf e ht = quanto a frente e a traseira estão no ar */
  poe(forma: Forma, x: number, y: number, z: number, rumo: number, nx = 0, ny = 1, nz = 0, hf = 0, ht = 0, meio = .68) {
    if (this.n >= this.dado.count) return; const k = this.n++, [w, d] = forma === 'moto' ? [1.5, 3.2] : forma === 'carro' ? [2.9, meio * 2 + 1.1] : [1.2, 1.2]; Q.setFromUnitVectors(CIMA, N.set(nx, ny, nz).normalize()).multiply(Q2.setFromAxisAngle(CIMA, rumo)); this.malha.setMatrixAt(k, M.compose(P.set(x, y + .025, z), Q, E.set(w, 1, d))); this.dado.setXYZW(k, TIPO[forma], hf, ht, meio);
  }
  /** a mesma coisa, descobrindo sozinha a inclinação do chão */
  noChao(forma: Forma, x: number, z: number, rumo: number, altura: (x: number, z: number) => number, hf = 0, ht = 0, meio = .68) { const e = .35, y = altura(x, z); this.poe(forma, x, y, z, rumo, (altura(x - e, z) - altura(x + e, z)) / (2 * e), 1, (altura(x, z - e) - altura(x, z + e)) / (2 * e), hf, ht, meio); }
  pronto() { this.malha.count = this.n; this.malha.visible = this.n > 0; this.malha.instanceMatrix.needsUpdate = true; this.dado.needsUpdate = true; }
}
const CIMA = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), P = new THREE.Vector3(), E = new THREE.Vector3();

/** sombras de coisas paradas (pé de parede, poste, árvore), juntas numa malha só */
export class ContatoParado {
  private p: number[] = []; private u: number[] = []; private ix: number[] = [];
  constructor(private altura: (x: number, z: number) => number) {}
  private quad(v: [number, number, number, number, number][]) { const k = this.p.length / 3; for (const [x, z, a, b, f] of v) { this.p.push(x, this.altura(x, z) + .03, z); this.u.push(a, b, f); } this.ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  /** pé de um retângulo: uma faixa em volta que vai sumindo */
  parede(x0: number, x1: number, z0: number, z1: number, l = .95, f = .62) {
    const c: [number, number, number, number][] = [[x0, z0, -1, -1], [x1, z0, 1, -1], [x1, z1, 1, 1], [x0, z1, -1, 1]]; for (let i = 0; i < 4; i++) { const [ax, az, ua, va] = c[i], [bx, bz, ub, vb] = c[(i + 1) % 4], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 4)); for (let k = 0; k < n; k++) { const s = k / n, t = (k + 1) / n, m = (a: number, b: number, q: number) => a + (b - a) * q; const p = (q: number, fora: number): [number, number, number, number, number] => [m(ax, bx, q) + (q === 0 ? ua : q === 1 ? ub : i === 1 ? 1 : i === 3 ? -1 : 0) * l * fora, m(az, bz, q) + (q === 0 ? va : q === 1 ? vb : i === 0 ? -1 : i === 2 ? 1 : 0) * l * fora, fora, 0, f]; this.quad([p(t, 0), p(s, 0), p(s, 1), p(t, 1)].reverse() as [number, number, number, number, number][]); } }
  }
  /** pé redondo: poste, tronco, vaso */
  bola(x: number, z: number, r: number, f = .6) { const R = r + .5; this.quad([[x - R, z - R, -1, -1, f], [x - R, z + R, -1, 1, f], [x + R, z + R, 1, 1, f], [x + R, z - R, 1, -1, f]]); }
  malha() { if (!this.p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('lugar', new THREE.Float32BufferAttribute(this.u, 3)); g.setIndex(this.ix); const m = new THREE.Mesh(g, PARADO); m.renderOrder = 1; return m; }
}
const PARADO = new THREE.ShaderMaterial({ ...base, vertexShader: 'attribute vec3 lugar;varying vec3 vP;varying float vL;void main(){vP=lugar;vec4 q=modelViewMatrix*vec4(position,1.);vL=-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 vP;varying float vL;void main(){float d=max(0.,1.-length(vP.xy));gl_FragColor=vec4(0.,0.,0.,d*d*vP.z*(1.-smoothstep(90.,150.,vL)));}' });
