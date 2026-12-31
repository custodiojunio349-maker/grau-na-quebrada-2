import * as THREE from 'three';
import { clima } from '../solo';
import { textura } from '../../modelos/geometria';
import { LE_RELEVO, cinzas, costuraRuido, cz, poeRelevo, poeRuido, relevoDe } from '../../modelos/relevo';

/**
 * Prédios altos do Centro. Cada parede é um retângulo só: a janela se repete sozinha na placa de vídeo,
 * então um prédio de 30 andares pesa menos que uma casa da favela.
 */
export const FACHADAS = ['espelho', 'janelas', 'sacada', 'fita', 'brise', 'grade', 'pastilha', 'lisa'] as const;
export type Fachada = (typeof FACHADAS)[number];
export const LARGURA_JANELA = 3.6, ANDAR = 3;
type P3 = [number, number, number];

export function materialDasTorres() {
  const W = 256, pinta = (modo: 'cor' | 'luz' | 'alto' | 'metal') => (g: CanvasRenderingContext2D) => {
    const met = modo === 'metal', brilho = modo !== 'cor', /* al = altura da peça, pro relevo */ R = (c: string, luz: string, x: number, y: number, w: number, h: number, al = 150, /** quanto é de metal */ mt = 0) => { g.fillStyle = met ? cz(mt) : modo === 'alto' ? cz(al) : modo === 'luz' ? luz : c; g.fillRect(x, y, w, h); }, P = '#000', A = '#fff';
    const vidro = (x: number, y: number, w: number, h: number) => { if (brilho) { g.fillStyle = met ? P : modo === 'alto' ? cz(55) : A; g.fillRect(x, y, w, h); return; } const l = g.createLinearGradient(x, y, x + w, y + h); l.addColorStop(0, '#6f8ea0'); l.addColorStop(.5, '#38505f'); l.addColorStop(1, '#22323d'); g.fillStyle = l; g.fillRect(x, y, w, h); }, suja = (n: number) => { if (!brilho) for (let i = 0; i < n; i++) { g.fillStyle = `rgba(60,52,44,${Math.random() * .09})`; g.fillRect(Math.random() * W, 0, 3 + Math.random() * 14, W); } };
    const D: Record<Fachada, () => void> = {
      espelho() { R('#1d2a33', P, 0, 0, W, W, 150, 230); for (const x of [0, 128]) { vidro(x + 4, 4, 120, 168); vidro(x + 4, 182, 120, 70); } },
      janelas() { R('#efeae0', P, 0, 0, W, W); suja(8); for (const x of [34, 148]) { R('#cfc8ba', P, x - 7, 66, 88, 118, 200); vidro(x, 73, 74, 104); R('#e8e4da', P, x + 34, 73, 6, 104, 130, 200); } R('#d8d1c3', P, 0, 244, W, 12, 210); },
      sacada() { R('#efeae0', P, 0, 0, W, W); vidro(24, 44, 208, 168); R('#d8d4ca', P, 124, 44, 8, 168, 120, 200); R('#8fb0b8', '#333', 6, 150, 244, 76, 185); R('#f4f1ea', P, 0, 142, W, 9, 235, 210); R('#c9c3b6', P, 0, 226, W, 30, 215); },
      fita() { R('#d9d4c8', P, 0, 0, W, W); suja(6); vidro(0, 78, W, 112); for (const x of [0, 85, 170]) R('#b9b4a8', P, x, 78, 5, 112, 130, 220); R('#a9a396', P, 0, 190, W, 6, 220); },
      brise() { R('#e4dfd3', P, 0, 0, W, W); vidro(0, 26, W, 204); for (let x = 0; x < W; x += 32) { R('#efece4', P, x, 0, 13, W, 225); R('#a9a59b', P, x + 13, 0, 4, W, 110, 180); } R('#cfcabd', P, 0, 232, W, 24, 235); },
      grade() { R('#cbc6ba', P, 0, 0, W, W, 215); suja(10); R('#8d897f', P, 14, 20, W - 28, W - 40, 120, 190); vidro(24, 36, 100, 184); vidro(132, 36, 100, 184); R('#b8b3a7', P, 14, 176, W - 28, 60, 150); },
      pastilha() { R('#dfe6e2', P, 0, 0, W, W); if (modo === 'alto') R(P, P, 0, 0, W, W, 100); if (modo !== 'luz') for (let y = 0; y < W; y += 16) for (let x = 0; x < W; x += 16) { g.fillStyle = modo === 'alto' ? cz(145 + Math.random() * 12) : `rgba(90,110,110,${Math.random() * .16})`; g.fillRect(x, y, 15, 15); } vidro(60, 62, 136, 122); R('#efece4', P, 124, 62, 8, 122, 130, 200); R('#b7bfba', P, 50, 184, 156, 9, 230); },
      lisa() { R('#ddd7ca', P, 0, 0, W, W); suja(14); R('#c9c3b5', P, 0, 250, W, 6, 90); },
    };
    FACHADAS.forEach((f, i) => { g.save(); g.beginPath(); g.rect((i % 4) * W, (i >> 2) * W, W, W); g.clip(); g.translate((i % 4) * W, (i >> 2) * W); D[f](); g.restore(); });
  };
  const m = new THREE.MeshStandardMaterial({ map: textura(1024, 512, pinta('cor'), false), vertexColors: true, roughness: .85, envMapIntensity: .9 }), brilho = textura(1024, 512, pinta('luz'), false); brilho.colorSpace = THREE.NoColorSpace; poeRelevo(m, relevoDe(textura(1024, 512, pinta('alto'), false).image, 3.6, 256, 512, cinzas(textura(1024, 512, pinta('metal'), false).image))); m.defines = { ...m.defines, METAL: 1 }; poeRuido(m);
  m.onBeforeCompile = s => {
    s.uniforms.noite = clima.noite; s.uniforms.brilho = { value: brilho };
    s.vertexShader = 'attribute vec2 tipo;attribute vec2 jan;varying vec2 vJan;flat varying vec2 vTipo;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvJan=jan;vTipo=tipo;');
    s.fragmentShader = 'uniform float noite;uniform sampler2D brilho;varying vec2 vJan;flat varying vec2 vTipo;float vd;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `vec2 casa=vec2(mod(vTipo.x,4.),1.-floor(vTipo.x/4.)),dentro=clamp(fract(vJan),.006,.994),esc=vec2(.25,.5),dx=dFdx(vJan)*esc,dy=dFdy(vJan)*esc,uvj=(casa+dentro)*esc;
diffuseColor*=textureGrad(map,uvj,dx,dy);vd=textureGrad(brilho,uvj,dx,dy).r;`)
      .replace('#include <normal_fragment_maps>', '#ifdef USE_NORMALMAP_TANGENTSPACE\nvec4 rl4=textureGrad(normalMap,uvj,dx,dy);float vao=1.-min(.6,max(0.,.55-rl4.a)*.7);' + LE_RELEVO + 'mapN.xy*=normalScale;normal=normalize(tbn*mapN);\n#endif')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.16,vd);')
      .replace('#include <emissivemap_fragment>', `vec2 q=floor(vJan);float s1=fract(sin(dot(q+vTipo.y,vec2(12.9898,78.233)))*43758.5453);
totalEmissiveRadiance+=vd*step(.56,s1)*mix(vec3(1.,.72,.38),vec3(.82,.9,1.),step(.9,s1))*noite*(.35+s1*.6);`);
    costuraRuido(s, 'float rA=nuvem(vMundo*.045),rE=ruido(vec3(vMundo.xz*.9,vMundo.y*.035));diffuseColor.rgb*=(1.-vd)*((rA-.5)*.34-smoothstep(.62,.9,rE)*.2)+1.;');
  };
  return m;
}

export class Torres {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private t: number[] = []; private j: number[] = []; private ix: number[] = [];
  parede(a: P3, b: P3, alto: number, larg: number, andares: number, tipo: number, cor: THREE.Color, sem: number) {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / L, nz = (b[0] - a[0]) / L, k = this.p.length / 3;
    for (const [q, y, u, v] of [[a, 0, 0, 0], [b, 0, larg, 0], [b, alto, larg, andares], [a, alto, 0, andares]] as [P3, number, number, number][]) { this.p.push(q[0], q[1] + y, q[2]); this.n.push(nx, 0, nz); this.c.push(cor.r, cor.g, cor.b); this.t.push(tipo, sem); this.j.push(u, v); } this.ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  /** caixa de prédio: x,z = meio; y = chão */
  caixa(x: number, z: number, y: number, w: number, d: number, alto: number, f: Fachada, cor: THREE.Color, sem: number, /** laterais (±x) com outra fachada */ lado: Fachada = f) {
    const X0 = x - w / 2, X1 = x + w / 2, Z0 = z - d / 2, Z1 = z + d / 2, A = alto / ANDAR, lw = Math.max(1, Math.round(w / LARGURA_JANELA)), ld = Math.max(1, Math.round(d / LARGURA_JANELA)), i = FACHADAS.indexOf(f), l = FACHADAS.indexOf(lado);
    this.parede([X0, y, Z1], [X1, y, Z1], alto, lw, A, i, cor, sem); this.parede([X1, y, Z1], [X1, y, Z0], alto, ld, A, l, cor, sem + 1); this.parede([X1, y, Z0], [X0, y, Z0], alto, lw, A, i, cor, sem + 2); this.parede([X0, y, Z0], [X0, y, Z1], alto, ld, A, l, cor, sem + 3);
    const k = this.p.length / 3, T = y + alto; for (const [a, b] of [[X0, Z1], [X1, Z1], [X1, Z0], [X0, Z0]]) { this.p.push(a, T, b); this.n.push(0, 1, 0); this.c.push(.62, .6, .57); this.t.push(7, 0); this.j.push(.5, .5); } this.ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  get vazia() { return !this.p.length; }
  malha(m: THREE.Material) { const g = new THREE.BufferGeometry(), f = (k: string, a: number[], s: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('tipo', this.t, 2); f('jan', this.j, 2); f('uv', this.j, 2); g.setIndex(this.ix); g.computeBoundingSphere(); const r = new THREE.Mesh(g, m); r.castShadow = r.receiveShadow = true; return r; }
}
