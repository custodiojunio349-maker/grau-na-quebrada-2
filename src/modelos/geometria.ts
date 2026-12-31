import * as THREE from 'three';
import { comRelevoFino, costuraGrao } from './relevo';
/** Ferramentas de modelagem: tudo no jogo é desenhado por código com estas funções. */
export const limita = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const mistura = (a: number, b: number, t: number) => a + (b - a) * t;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Aspecto de cada cor: [aspereza, metal]. Borracha é fosca, pintura brilha, metal reflete. */
export const ASPECTO: Record<number, [number, number]> = {
  0x17181b: [.88, 0], 0x0d0e10: [.92, 0], 0xb9bec6: [.22, 1], 0xc8ccd2: [.3, 1], 0x777b82: [.35, .9], 0xa7abb3: [.25, 1], 0x8b9098: [.3, .95], 0x2c2e34: [.45, .5], 0x1b1c20: [.72, 0],
  0x5b5f66: [.48, .8], 0x767b83: [.35, .9], 0x9a9fa7: [.4, .9], 0x4a4d54: [.5, .7], 0x3a3d43: [.5, .6], 0xb48a5c: [.28, .95], 0xc4c9d0: [.2, 1], 0x050505: [.9, 0], 0xd8b020: [.25, .85], 0xe9e9e6: [.3, .3], 0x55585f: [.4, .8], 0x0e0e10: [.85, 0], 0x111215: [.4, 0],
  0xd8401a: [.24, 0], 0xf4f4f2: [.28, 0], 0x14181f: [.06, .3], 0xf1ece0: [.2, 0], 0x15796f: [.86, 0], 0x25354f: [.93, 0], 0x1d2026: [.8, 0], 0x9a6a4a: [.6, 0], 0xe8702a: [.8, 0], 0x33373e: [.85, 0], 0x33404c: [.12, .2],
};
/** Junta muitas peças numa só malha, para o celular desenhar de uma vez. */
export class Batch {
  p: number[] = []; n: number[] = []; c: number[] = []; u: number[] = []; a: number[] = []; /** três vértices por triângulo: peças lisas reaproveitam os mesmos pontos */ i: number[] = [];
  private junta(g: THREE.BufferGeometry, m: THREE.Matrix4 | undefined, cor: (k: number) => void) {
    const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, U = g.attributes.uv as THREE.BufferAttribute | undefined, ini = this.p.length / 3, v = _v, nm = m && _nm.getNormalMatrix(m); /** onde cada vértice da peça foi parar */ let onde: number[] | null = null; const ja = g.index ? null : new Map<string, number>(); if (ja) onde = []; let novos = 0;
    for (let k = 0; k < P.count; k++) {
      if (ja) { const q = `${Math.round(P.getX(k) * 2e4)},${Math.round(P.getY(k) * 2e4)},${Math.round(P.getZ(k) * 2e4)},${Math.round(N.getX(k) * 90)},${Math.round(N.getY(k) * 90)},${Math.round(N.getZ(k) * 90)},${U ? Math.round(U.getX(k) * 4e3) + ',' + Math.round(U.getY(k) * 4e3) : ''}`, a = ja.get(q); if (a !== undefined) { onde!.push(a); continue; } ja.set(q, ini + novos); onde!.push(ini + novos); }
      novos++; v.fromBufferAttribute(P, k); if (m) v.applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, k); if (nm) v.applyNormalMatrix(nm); this.n.push(v.x, v.y, v.z); if (U) this.u.push(U.getX(k), U.getY(k)); else this.u.push(0, 0); cor(k);
    }
    const I = g.index, t = I ? I.count : P.count, em = (k: number) => (I ? ini + I.getX(k) : onde![k]); for (let k = 0; k < t; k += 3) this.i.push(em(k), em(k + 1), em(k + 2));
  }
  add(g: THREE.BufferGeometry, color = 0xffffff, m?: THREE.Matrix4) {
    const [asp, met] = ASPECTO[color] ?? [.55, 0], col = _c.setHex(color), r = col.r, v = col.g, b = col.b; this.junta(g, m, () => { this.c.push(r, v, b); this.a.push(asp, met); }); return this;
  }
  /** copia um objeto inteiro (com filhos) já na posição em que está */
  copia(o: THREE.Object3D) {
    o.updateWorldMatrix(true, true); o.traverse(x => { if (!(x instanceof THREE.Mesh) || !x.visible) return; const C = x.geometry.attributes.color, A = x.geometry.attributes.asp; this.junta(x.geometry, x.matrixWorld, k => { this.c.push(C.getX(k), C.getY(k), C.getZ(k)); this.a.push(A.getX(k), A.getY(k)); }); }); return this;
  }
  build(mat: THREE.Material) {
    const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('uv', this.u, 2); f('asp', this.a, 2); g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }
}
const _v = new THREE.Vector3(), _nm = new THREE.Matrix3(), _c = new THREE.Color();
/**
 * Versão simples de um modelo, pra ver de longe: gruda os vértices que caem no mesmo cubinho
 * (de `cel` metros) e joga fora o triângulo que virou risco. A cor fica igual.
 */
export function simples(g: THREE.BufferGeometry, cel: number) {
  const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, U = g.attributes.uv, A = g.attributes.asp, I = g.index!, onde = new Map<number, number>(), B = new THREE.Box3().setFromBufferAttribute(P as THREE.BufferAttribute).min, novo = new Int32Array(P.count), p: number[] = [], n: number[] = [], c: number[] = [], u: number[] = [], a: number[] = [], q: number[] = [];
  for (let k = 0; k < P.count; k++) { const e = (v: number, o: number) => Math.min(2047, Math.round((v - o) / cel)), /* cor e lado entram na chave: peças de cores diferentes não se misturam */ cor = Math.round(C.getX(k) * 7) * 64 + Math.round(C.getY(k) * 7) * 8 + Math.round(C.getZ(k) * 7), h = ((e(P.getX(k), B.x) * 2048 + e(P.getY(k), B.y)) * 2048 + e(P.getZ(k), B.z)) * 512 + cor % 512; let i = onde.get(h); if (i === undefined) { i = p.length / 3; onde.set(h, i); p.push(P.getX(k), P.getY(k), P.getZ(k)); n.push(0, 0, 0); c.push(C.getX(k), C.getY(k), C.getZ(k)); u.push(U.getX(k), U.getY(k)); a.push(A.getX(k), A.getY(k)); } n[i * 3] += N.getX(k); n[i * 3 + 1] += N.getY(k); n[i * 3 + 2] += N.getZ(k); novo[k] = i; }
  const ja = new Set<string>(); for (let k = 0, F = Math.min(I.count, g.drawRange.count); k < F; k += 3) { const x = novo[I.getX(k)], y = novo[I.getX(k + 1)], z = novo[I.getX(k + 2)]; if (x === y || y === z || x === z) continue; const m = Math.min(x, y, z), h = m === x ? `${x},${y},${z}` : m === y ? `${y},${z},${x}` : `${z},${x},${y}`; if (ja.has(h)) continue; ja.add(h); q.push(x, y, z); }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]); if (l < .05) { n[i] = 0; n[i + 1] = 1; n[i + 2] = 0; } else { n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } }
  const r = new THREE.BufferGeometry(), f = (k: string, v: number[], s: number) => r.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); f('position', p, 3); f('normal', n, 3); f('color', c, 3); f('uv', u, 2); f('asp', a, 2); r.setIndex(q); r.computeBoundingSphere(); return r;
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
export const mtx = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));

export const CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0);
export const cyl = (r1, r2, h, s = 12) => new THREE.CylinderGeometry(r1, r2, h, s), bxg = (w, h, d) => new THREE.BoxGeometry(w, h, d), sph = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
export function tube(b: Batch, p: THREE.Vector3, q: THREE.Vector3, r: number, col: number, r2?: number) { const d = q.clone().sub(p), L = d.length(); const m = new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(CIMA, d.normalize()), V(1, 1, 1)); b.add(cyl(r2 || r, r, L, 9), col, m); }
/* chapa recortada: pontos em (z,y), espessura em x */
export function slab(b, pts, w, col, x = 0, bev = .02) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.002, w - bev * 2), bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -(w - bev * 2) / 2); g.rotateY(-Math.PI / 2); b.add(g, col, mtx(x, 0, 0));
}

/** Textura desenhada em um canvas. */
export function textura(w: number, h: number, desenha: (g: CanvasRenderingContext2D, w: number, h: number) => void, repete = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; desenha(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export const luz = textura(64, 64, (g, w) => { const l = g.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, '#fff'); l.addColorStop(0.35, 'rgba(255,255,255,.42)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, w, w); }, false);
/** Material único da moto e das pessoas: cor, aspereza e metal vêm de cada peça. */
export const pintura = comRelevoFino(new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1.15 }));
pintura.onBeforeCompile = s => {
  s.vertexShader = 'attribute vec2 asp;varying vec2 vAsp;\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvAsp=asp;');
  s.fragmentShader = 'varying vec2 vAsp;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vAsp.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vAsp.y;');
  costuraGrao(s);
};

/**
 * Superfície lisa por seções. Cada seção: [posição no eixo, centroA, centroB, raioA, raioB, quadratura].
 * eixo 'z': centros e raios em x,y. eixo 'y': em x,z. É assim que saem tanque, banco, capacete e corpo.
 */
export function loft(b: Batch, secoes: number[][], cor: number, o: { eixo?: 'y' | 'z'; lados?: number; passos?: number; arco?: [number, number]; m?: THREE.Matrix4 } = {}) {
  const eixo = o.eixo ?? 'z', L = o.lados ?? 18, K = o.passos ?? 4, S = secoes.map(x => (x.length < 6 ? [...x, 2] : x)), aneis: number[][] = [];
  const cr = (a: number, b: number, c: number, d: number, t: number) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < K; k++) { const t = k / K, q = (n: number) => S[limita(n, 0, S.length - 1)]; aneis.push(S[i].map((_, c) => cr(q(i - 1)[c], q(i)[c], q(i + 1)[c], q(i + 2)[c], t))); } aneis.push(S[S.length - 1]);
  const pos: number[] = [], uv: number[] = [], ix: number[] = [], [a0, a1] = o.arco ?? [0, Math.PI * 2], nv = o.arco ? L + 1 : L, P = (x: number, y: number, t: number) => { if (eixo === 'z') pos.push(x, y, t); else pos.push(x, t, y); };
  aneis.forEach(([t, cx, cy, rx, ry, n], i) => { for (let k = 0; k < nv; k++) { const a = a0 + (a1 - a0) * k / L, c = Math.cos(a), s = Math.sin(a), e = 2 / Math.max(1, n); P(cx + Math.max(.0005, rx) * Math.sign(c) * Math.abs(c) ** e, cy + Math.max(.0005, ry) * Math.sign(s) * Math.abs(s) ** e, t); uv.push(k / L, i / (aneis.length - 1)); } });
  const vira = (eixo === 'y') !== (S[S.length - 1][0] < S[0][0]), tri = (a: number, b: number, c: number) => vira ? ix.push(a, c, b) : ix.push(a, b, c);
  for (let i = 0; i < aneis.length - 1; i++) for (let k = 0; k < L; k++) { const k2 = o.arco ? k + 1 : (k + 1) % L, a = i * nv + k, c = i * nv + k2; tri(a, c, a + nv); tri(c, c + nv, a + nv); }
  if (!o.arco) for (const [i, f] of [[0, 1], [aneis.length - 1, 0]]) { const c = pos.length / 3, [t, cx, cy] = aneis[i]; P(cx, cy, t); uv.push(.5, .5); for (let k = 0; k < L; k++) { const a = i * nv + k, d = i * nv + (k + 1) % L; if (f) tri(c, d, a); else tri(c, a, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); b.add(g, cor, o.m);
}
/** Cano curvo que passa pelos pontos. */
export function cano(b: Batch, pts: THREE.Vector3[], r: number, cor: number, m?: THREE.Matrix4, n = 5) { b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * n, r, 9), cor, m); }
/** Adesivo com texto, colado numa chapa. */
export function adesivo(txt: string, w: number, h: number, cor: string, fundo = '') { const t = textura(256, Math.round(256 * h / w), (g, W, H) => { if (fundo) { g.fillStyle = fundo; g.fillRect(0, 0, W, H); } g.fillStyle = cor; g.font = `italic 900 ${H * .82}px "Arial Black",Impact,Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W / 2, H * .54, W * .94); }, false); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: !fundo, roughness: .35, polygonOffset: true, polygonOffsetFactor: -2 })); }
