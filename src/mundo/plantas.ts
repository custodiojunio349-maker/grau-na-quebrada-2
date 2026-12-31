import * as THREE from 'three';
import { Batch, V, loft, mtx, pintura, textura } from '../modelos/geometria';
import { aleat } from './solo';

const recorte = (t: THREE.Texture, c = 0xffffff) => { const m = new THREE.MeshStandardMaterial({ map: t, color: c, alphaTest: .45, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .6 }); /* a folha recebe a mesma luz dos dois lados: sem isso o capim visto por trás ficava preto */ m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal*=faceDirection;'); }; return m; };
const M = new THREE.Matrix4(), C = new THREE.Color(), Q = new THREE.Quaternion();
export type Planta = [x: number, y: number, z: number, escala: number];
/** separa por pedaços de 125 m: a placa de vídeo pula os que estão fora da tela */
const junta = (alvo: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, lista: Planta[], sombra: boolean) => { const partes = new Map<number, Planta[]>(); for (const p of lista) { const k = Math.floor(p[0] / 125) * 100 + Math.floor(p[2] / 125), l = partes.get(k); if (l) l.push(p); else partes.set(k, [p]); } for (const q of partes.values()) { const im = new THREE.InstancedMesh(g, m, q.length); q.forEach(([x, y, z, e], i) => { M.compose(V(x, y - .1, z), Q.setFromAxisAngle(V(0, 1, 0), x * 7 + z), V(e, e, e)); im.setMatrixAt(i, M); }); im.computeBoundingSphere(); im.castShadow = sombra; alvo.add(im); } };

/** tufos de capim: posições já sorteadas */
export function capim(alvo: THREE.Object3D, pontos: Planta[]) {
  const capim = textura(128, 128, g => { for (let i = 0; i < 46; i++) { const x = aleat(14, 114); g.strokeStyle = `hsl(${aleat(48, 84)},${aleat(30, 50)}%,${aleat(26, 52)}%)`; g.lineWidth = aleat(2, 4.5); g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + aleat(-6, 6), 70, x + aleat(-26, 26), aleat(4, 60)); g.stroke(); } }, false);
  const cg = new Batch(); for (const a of [0, 1.05, 2.1]) { const p = new THREE.PlaneGeometry(.8, .5); const n = p.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); cg.add(p, 0xffffff, mtx(0, .24, 0, 0, a)); } const gm = new THREE.InstancedMesh(cg.build(pintura).geometry, recorte(capim), pontos.length);
  { const n = gm.geometry.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); }
  pontos.forEach(([x, y, z, e], i) => { M.compose(V(x, y, z), Q.setFromAxisAngle(V(0, 1, 0), Math.random() * 6), V(1, aleat(.6, 1.3), 1).multiplyScalar(e)); gm.setMatrixAt(i, M); gm.setColorAt(i, C.setHSL(aleat(.1, .19), .3, aleat(.55, .85))); }); gm.computeBoundingSphere(); alvo.add(gm); return gm;
}

/** árvores de copa redonda */
export function arvores(alvo: THREE.Object3D, lista: Planta[], sombra = false, /** cor da copa: verde, ou a flor do ipê */ tom: [h0: number, h1: number, s: number, l0: number, l1: number] = [70, 105, 39, 20, 46]) {
  const folha = textura(256, 256, g => { for (let i = 0; i < 340; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 104, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; g.fillStyle = `hsl(${aleat(tom[0], tom[1])},${aleat(tom[2] - 9, tom[2] + 9)}%,${aleat(tom[3], tom[4])}%)`; g.beginPath(); g.ellipse(x, y, aleat(9, 15), aleat(4, 7), Math.random() * 6, 0, 7); g.fill(); } }, false);
  const copa = new Batch(), tronco = new Batch(); for (let i = 0; i < 46; i++) { const a = i * 2.4, y = 1 - 2 * (i + .5) / 46, q = Math.sqrt(1 - y * y), d = V(Math.cos(a) * q, y * .72, Math.sin(a) * q), e = aleat(.55, 1), p = new THREE.PlaneGeometry(2.3, 2.3); copa.add(p, 0xffffff, new THREE.Matrix4().compose(V(d.x * 2.1 * e, 5.1 + d.y * 2.1 * e, d.z * 2.1 * e), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), aleat(-.9, .9))), V(1, 1, 1))); }
  const cpg = copa.build(pintura).geometry, P = cpg.attributes.position, Nn = cpg.attributes.normal, w = V(0, 0, 0); for (let i = 0; i < P.count; i++) { w.set(P.getX(i), P.getY(i) - 4.7, P.getZ(i)).normalize(); Nn.setXYZ(i, w.x, w.y, w.z); } loft(tronco, [[0, 0, 0, .3, .3], [.5, 0, 0, .2, .2], [2.6, .1, 0, .16, .16], [4.8, 0, .1, .08, .08]], 0x5f4a35, { eixo: 'y', lados: 6, passos: 2 }); for (const s of [0, 2.1, 4.2]) loft(tronco, [[2.2, .06, 0, .09, .09], [4.3, Math.cos(s) * 1.2, Math.sin(s) * 1.2, .03, .03]], 0x5f4a35, { eixo: 'y', lados: 4, passos: 1 });
  junta(alvo, cpg, recorte(folha), lista, sombra); junta(alvo, tronco.build(pintura).geometry, pintura, lista, sombra);
}

/** coqueiros */
export function coqueiros(alvo: THREE.Object3D, lista: Planta[], sombra = false) {
  const palma = textura(256, 64, g => { g.strokeStyle = '#6d7a35'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 32); g.lineTo(250, 32); g.stroke(); for (let x = 8; x < 250; x += 4) for (const s of [-1, 1]) { g.strokeStyle = `hsl(${aleat(70, 98)},${aleat(32, 48)}%,${aleat(22, 44)}%)`; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 15, 32 + s * 30 * Math.sin(Math.min(1, x / 60 + .25) * 1.57) * (1 - Math.max(0, x - 190) / 90)); g.stroke(); } }, false);
  const cc = new Batch(), ct = new Batch(); for (let i = 0; i < 13; i++) { const g = new THREE.PlaneGeometry(3.4, .95, 8, 1), p = g.attributes.position, cai = aleat(.75, 1.7); g.translate(1.7, 0, 0); g.rotateX(-Math.PI / 2); for (let k = 0; k < p.count; k++) { const x = p.getX(k); p.setY(k, .75 * x - cai * .24 * x * x - Math.abs(p.getZ(k)) * .35); p.setX(k, x * .9); } g.computeVertexNormals(); cc.add(g, 0xffffff, mtx(.35, 8, 0, 0, i * 2.4)); } loft(ct, [[0, 0, 0, .22, .22], [.6, .02, 0, .15, .15], [4, .12, 0, .12, .12], [8, .35, 0, .1, .1]], 0x7d6a50, { eixo: 'y', lados: 6, passos: 2 });
  junta(alvo, cc.build(pintura).geometry, recorte(palma), lista, sombra); junta(alvo, ct.build(pintura).geometry, pintura, lista, sombra);
}
