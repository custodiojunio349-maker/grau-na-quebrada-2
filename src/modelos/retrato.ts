import * as THREE from 'three';
import { ORIGINAL } from '../config/loja';
import { descarta, fazMoto } from './garagem3d';
import { NANDO, makePerson, poseRide } from './pessoa';

/** Fotografa uma cena com fundo transparente e devolve um canvas quadrado. */
export function fotografa(r: THREE.WebGLRenderer, c: THREE.Scene, l: THREE.Camera, N = 256) {
  const rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }), fundo = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(), antes = r.getRenderTarget(); r.setClearColor(0, 0); r.setRenderTarget(rt); r.clear(); r.render(c, l); const px = new Uint8Array(N * N * 4); r.readRenderTargetPixels(rt, 0, 0, N, N, px); r.setRenderTarget(antes); r.setClearColor(fundo, al); rt.dispose();
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d')!, im = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = ((N - 1 - y) * N + x) * 4, b = (y * N + x) * 4; for (let i = 0; i < 3; i++) im.data[b + i] = 255 * Math.pow(px[a + i] / 255, 1 / 2.2); im.data[b + 3] = px[a + 3]; } g.putImageData(im, 0, 0); return cv;
}

/** Figurinha do Nando dando grau, com contorno branco: é a imagem do botão de grau. */
export function figurinhaDoGrau(r: THREE.WebGLRenderer) {
  const N = 320, c = new THREE.Scene(), moto = fazMoto('carcara', { ...ORIGINAL }), nando = makePerson(NANDO, 18), ang = 0.86, k = new THREE.DirectionalLight(0xfff0dc, 3.6), f = new THREE.DirectionalLight(0xffb070, 1.6);
  moto.body.add(nando.root); poseRide(nando, moto, { ang, corpo: 1, guidao: 0, pe: 0, ladoPe: 1, treme: 0, curva: 0, vento: 0, ar: 0 }); moto.root.traverse(o => { if ((o as THREE.Sprite).isSprite) o.visible = false; });
  /* gira em volta do eixo de trás, como no jogo */ const giro = new THREE.Group(); giro.rotation.x = -ang; giro.position.set(0, moto.r, -0.72); moto.root.position.set(0, -moto.r, 0.72); giro.add(moto.root); const tudo = new THREE.Group(); tudo.add(giro); tudo.rotation.y = 0.32; c.add(tudo, k, f, new THREE.HemisphereLight(0xfff4e6, 0x8a6a58, 2.2)); k.position.set(4, 5, 2); f.position.set(3, 1, -4);
  /* enquadra sozinho pelo tamanho da figura */ tudo.updateMatrixWorld(true); const x = new THREE.Box3().setFromObject(tudo), m = x.getCenter(new THREE.Vector3()), lado = Math.max(x.max.y - x.min.y, x.max.z - x.min.z) / 2 + 0.06, l = new THREE.OrthographicCamera(-lado, lado, lado, -lado, 0.1, 20); l.position.set(m.x + 8, m.y, m.z); l.lookAt(m);
  const bruta = fotografa(r, c, l, N * 2);
  /* corta a sobra em volta e centraliza */ const M = N * 2, px = bruta.getContext('2d')!.getImageData(0, 0, M, M).data; let x0 = M, x1 = 0, y0 = M, y1 = 0; for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) if (px[(y * M + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const q = Math.max(x1 - x0, y1 - y0, 8) + 4, foto = document.createElement('canvas'); foto.width = foto.height = N; foto.getContext('2d')!.drawImage(bruta, (x0 + x1 - q) / 2, (y0 + y1 - q) / 2, q, q, 0, 0, N, N); descarta(moto); nando.root.traverse((o: any) => o.geometry?.dispose());
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d')!, e = 7, t = N - e * 2; const branco = document.createElement('canvas'); branco.width = branco.height = N; const b = branco.getContext('2d')!; b.drawImage(foto, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = '#fff'; b.fillRect(0, 0, N, N);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; g.drawImage(branco, e + Math.cos(a) * e * 0.8, e + Math.sin(a) * e * 0.8, t, t); } g.drawImage(foto, e, e, t, t); return cv.toDataURL();
}
