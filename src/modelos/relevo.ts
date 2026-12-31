import * as THREE from 'three';

/**
 * Relevo (normal map): uma imagem que diz pra que lado cada pontinho da parede ou do chão está virado.
 * A luz bate diferente em cada tijolo, telha e pedra, sem gastar nenhum triângulo a mais.
 * Aqui a gente desenha a ALTURA (preto = fundo, branco = saltado) e a conta vira o relevo.
 */
export function relevo(n: number, alt: ArrayLike<number>, forca: number, m = n, /** imagem com vários desenhos: tamanho de cada um, pra um não vazar no vizinho, e até que linha vale */ cel = 0, ate = m) {
  const d = new Uint8Array(n * m * 4), F = 255 * forca, lado = cel || n;
  /* vizinhos, já sabendo onde o desenho emenda */ const E = new Int32Array(n), W = new Int32Array(n), livreE = new Int32Array(n), livreW = new Int32Array(n); for (let x = 0; x < n; x++) { const c = Math.floor(x / lado) * lado; W[x] = c + (x - c + lado - 1) % lado; E[x] = c + (x - c + 1) % lado; livreW[x] = (x + n - 1) % n; livreE[x] = (x + 1) % n; }
  const viz = (y: number, k: number) => { if (!cel || y >= ate) return (y + k + m) % m; const c = Math.floor(y / cel) * cel; return c + (y - c + k + cel) % cel; };
  /* média em volta: o que está mais baixo que ela é vão, e pega menos luz */ const R = Math.max(2, Math.round((cel || n) / 64)), meia = new Float32Array(n * m), linha = new Float32Array(n * m), q = 1 / (2 * R + 1);
  for (let y = 0; y < m; y++) { const L = y * n; let soma = 0; const at = (x: number) => alt[L + Math.min(n - 1, Math.max(0, x))]; for (let k = -R; k <= R; k++) soma += at(k); for (let x = 0; x < n; x++) { linha[L + x] = soma * q; soma += at(x + R + 1) - at(x - R); } }
  { const soma = new Float32Array(n), l = (y: number) => Math.min(m - 1, Math.max(0, y)) * n; for (let k = -R; k <= R; k++) { const o = l(k); for (let x = 0; x < n; x++) soma[x] += linha[o + x]; } for (let y = 0; y < m; y++) { const o = y * n, a = l(y + R + 1), b = l(y - R); for (let x = 0; x < n; x++) { meia[o + x] = soma[x] * q; soma[x] += linha[a + x] - linha[b + x]; } } }
  let i = 0; for (let y = 0; y < m; y++) { const L = y * n, S = viz(y, -1) * n, B = viz(y, 1) * n, solto = !cel || y >= ate, e = solto ? livreE : E, w = solto ? livreW : W; for (let x = 0; x < n; x++) { const dx = (alt[L + w[x]] - alt[L + e[x]]) * forca, dy = (alt[B + x] - alt[S + x]) * forca, l = 127.5 / Math.sqrt(dx * dx + dy * dy + 1), v = (meia[L + x] - alt[L + x]) * F * .42; d[i++] = dx * l + 127.5; d[i++] = dy * l + 127.5; d[i++] = l + 127.5; d[i++] = v <= 0 ? 255 : Math.max(90, 255 - v); } }
  const t = new THREE.DataTexture(d, n, m); t.flipY = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/* o vão vai guardado junto do relevo (4º canal) e escurece um pouco a junta do tijolo, a fresta da telha… mesmo na sombra */
THREE.ShaderChunk.normal_fragment_maps = THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec4 rl4=texture2D(normalMap,vNormalMapUv);float vao=mix(1.,rl4.a,min(1.,normalScale.x));vec3 mapN=rl4.xyz*2.-1.;');
THREE.ShaderChunk.aomap_fragment += '\n#ifdef USE_NORMALMAP_TANGENTSPACE\nreflectedLight.indirectDiffuse*=vao;reflectedLight.indirectSpecular*=vao;reflectedLight.directDiffuse*=mix(1.,vao,.5);\n#endif';
/** cinza da imagem, de 0 a 1 */
function cinzas(c: HTMLCanvasElement) { const D = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data, r = new Float32Array(c.width * c.height); for (let i = 0; i < r.length; i++) r[i] = (D[i * 4] * .3 + D[i * 4 + 1] * .59 + D[i * 4 + 2] * .11) / 255; return r; }
/** relevo a partir de uma imagem pronta: o que é claro fica alto. Serve pra grama, terra e cimento */
export const relevoDe = (c: HTMLCanvasElement, forca: number, cel = 0, ate = c.height) => relevo(c.width, cinzas(c), forca, c.height, cel, ate);
/** relevo a partir de um desenho de alturas */
export function relevoDesenhado(w: number, h: number, forca: number, desenha: (g: CanvasRenderingContext2D) => void) { const c = document.createElement('canvas'); c.width = w; c.height = h; desenha(c.getContext('2d', { willReadFrequently: true })!); return relevoDe(c, forca); }
/** cinza de 0 a 255 */
export const cz = (v: number) => `rgb(${v | 0},${v | 0},${v | 0})`;

/* ---------- liga e desliga ---------- */
const todos: [THREE.MeshStandardMaterial, THREE.Texture][] = [], comGrao: THREE.MeshStandardMaterial[] = []; let ligado = true, graoLigado = true;
export function poeRelevo<M extends THREE.MeshStandardMaterial>(m: M, t: THREE.Texture, escala = 1) { todos.push([m, t]); m.normalScale.set(escala, escala); m.normalMap = ligado ? t : null; return m; }
/** nos gráficos leves o relevo sai, pra não pesar em celular simples; o grão fino só entra no alto */
export function ligaRelevo(v: boolean, g = v) { if (v !== ligado) { ligado = v; for (const [m, t] of todos) { m.normalMap = v ? t : null; m.needsUpdate = true; } } if (g !== graoLigado) { graoLigado = g; for (const m of comGrao) { if (g) m.defines!.GRAO = 1; else delete m.defines!.GRAO; m.needsUpdate = true; } } }

/* ---------- grão fino ---------- */
let texGrao: THREE.Texture | null = null; const grao = { get value() { return (texGrao ??= fazGrao()); } };
/** couro, plástico, pano e concreto: caroços de vários tamanhos */
function fazGrao() { const n = 256, alt = new Float32Array(n * n); for (const [raio, quantos, h] of [[14, 160, .5], [6, 900, .5], [2.6, 5200, .8]]) for (let k = 0; k < quantos; k++) { const cx = Math.random() * n | 0, cy = Math.random() * n | 0, f = h * (Math.random() * 2 - .8), R = Math.ceil(raio); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = (i * i + j * j) / (raio * raio); if (d < 1) alt[((cy + j + n) % n) * n + ((cx + i + n) % n)] += f * (1 - d) * (1 - d); } } return relevo(n, alt, .8); }
/** põe o grão num material que tem aspereza por peça: só aparece no que é fosco e não é metal */
export function comRelevoFino(m: THREE.MeshStandardMaterial) { m.defines ??= {}; if (graoLigado) m.defines.GRAO = 1; comGrao.push(m); return m; }
export function costuraGrao(s: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }) {
  s.uniforms.grao = grao; const v = '#ifdef GRAO\nvarying vec3 vOnde;varying vec3 vLado;\n#endif\n';
  s.vertexShader = v + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef GRAO\nvOnde=position;vLado=normal;\n#endif');
  s.fragmentShader = v + '#ifdef GRAO\nuniform sampler2D grao;uniform mat3 normalMatrix;\n#endif\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifdef GRAO
float fosco=smoothstep(.5,.8,roughnessFactor)*(1.-metalnessFactor);if(fosco>.01){
vec3 al=abs(vLado);vec3 eu=al.x>al.y&&al.x>al.z?vec3(0.,0.,1.):vec3(1.,0.,0.),ev=al.y>=al.x&&al.y>=al.z?vec3(0.,0.,1.):vec3(0.,1.,0.);
vec2 q=vec2(dot(vOnde,eu),dot(vOnde,ev));vec3 px=dFdx(vOnde),py=dFdy(vOnde);vec2 qx=vec2(dot(px,eu),dot(px,ev)),qy=vec2(dot(py,eu),dot(py,ev));
vec2 gr=(textureGrad(grao,q*3.1,qx*3.1,qy*3.1).xy-.5)*1.+(textureGrad(grao,q*.29,qx*.29,qy*.29).xy-.5)*.85;
normal=normalize(normal+normalMatrix*(eu*gr.x+ev*gr.y)*fosco);}
#endif`);
}

/* ---------- desenhos de altura usados em mais de um lugar ---------- */
/** bloco de cimento com rejunte fundo, num quadro de 256 */
export function blocos(g: CanvasRenderingContext2D) { g.fillStyle = cz(70); g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { g.fillStyle = cz(140 + ((x + 5) * 7 + y * 13) % 5 * 9); g.fillRect(x * 64 + (y % 2) * 32 + 1, y * 32 + 1, 60, 28); } salpica(g, 900, .1, 5); }
/** sujeirinha de altura por cima do que já foi desenhado */
export function salpica(g: CanvasRenderingContext2D, n: number, f: number, max: number, W = 256) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * f})`; g.beginPath(); g.arc(Math.random() * W, Math.random() * W, 1 + Math.random() * max, 0, 7); g.fill(); } }
/** onda: baixo, alto, baixo (telha, porta de aço, zinco). dir 'x' = canaleta em pé */
export function onda(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, dir: 'x' | 'y', lo = 50, hi = 215) { const l = dir === 'x' ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h); for (const k of [0, .15, .3, .5, .7, .85, 1]) l.addColorStop(k, cz(lo + (hi - lo) * Math.sqrt(1 - (2 * k - 1) ** 2))); g.fillStyle = l; g.fillRect(x, y, w, h); }
