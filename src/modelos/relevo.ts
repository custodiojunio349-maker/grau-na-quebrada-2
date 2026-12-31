import * as THREE from 'three';

/**
 * Relevo (normal map): uma imagem que diz pra que lado cada pontinho da parede ou do chão está virado.
 * A luz bate diferente em cada tijolo, telha e pedra, sem gastar nenhum triângulo a mais.
 * Aqui a gente desenha a ALTURA (preto = fundo, branco = saltado) e a conta vira o relevo.
 */
export function relevo(n: number, alt: ArrayLike<number>, forca: number, m = n, /** imagem com vários desenhos: tamanho de cada um, pra um não vazar no vizinho, e até que linha vale */ cel = 0, ate = m, /** mapa de metal: 0 = parede, tinta, vidro; 1 = aço */ metal?: ArrayLike<number>) {
  const d = new Uint8Array(n * m * 4), lado = cel || n;
  /* vizinhos, já sabendo onde o desenho emenda */ const E = new Int32Array(n), W = new Int32Array(n), livreE = new Int32Array(n), livreW = new Int32Array(n); for (let x = 0; x < n; x++) { const c = Math.floor(x / lado) * lado; W[x] = c + (x - c + lado - 1) % lado; E[x] = c + (x - c + 1) % lado; livreW[x] = (x + n - 1) % n; livreE[x] = (x + 1) % n; }
  const viz = (y: number, k: number) => { if (!cel || y >= ate) return (y + k + m) % m; const c = Math.floor(y / cel) * cel; return c + (y - c + k + cel) % cel; };
  /* a altura vai junto, em volta do meio e na mesma proporção da força */ let soma = 0; for (let i = 0; i < n * m; i++) soma += alt[i]; const meio = soma / (n * m), K = 255 * Math.min(2, forca / 3.4);
  let i = 0; for (let y = 0; y < m; y++) { const L = y * n, S = viz(y, -1) * n, B = viz(y, 1) * n, solto = !cel || y >= ate, e = solto ? livreE : E, w = solto ? livreW : W; for (let x = 0; x < n; x++) { const dx = (alt[L + w[x]] - alt[L + e[x]]) * forca, dy = (alt[B + x] - alt[S + x]) * forca, l = 127.5 / Math.sqrt(dx * dx + dy * dy + 1), h = 140 + (alt[L + x] - meio) * K; d[i++] = dx * l + 127.5; d[i++] = dy * l + 127.5; d[i++] = metal ? metal[L + x] * 255 : 0; d[i++] = h < 0 ? 0 : h > 255 ? 255 : h; } }
  const t = new THREE.DataTexture(d, n, m); t.flipY = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/*
 * Uma imagem só guarda três mapas: vermelho e verde = pra que lado o ponto está virado (normal map),
 * azul = quanto é de metal (metalness map), transparência = altura (displacement map).
 */
/** lê o relevo: vira o ponto, escurece a fresta (mais baixa que a média em volta) e põe o metal */
export const LE_RELEVO = `vec3 mapN;mapN.xy=rl4.xy*2.-1.;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));
#ifdef METAL
metalnessFactor=max(metalnessFactor,rl4.b*.9);roughnessFactor=mix(roughnessFactor,.36,rl4.b);
#endif
`;
THREE.ShaderChunk.normal_fragment_maps = THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', `
#ifdef FUNDO
vec4 rl4=textureGrad(normalMap,uvP,gxP,gyP);
#else
vec4 rl4=texture2D(normalMap,vNormalMapUv);
#endif
float vao=1.-min(.65,max(0.,texture2D(normalMap,vNormalMapUv,3.2).a-rl4.a)*1.7*min(1.,normalScale.x));${LE_RELEVO}`);
THREE.ShaderChunk.aomap_fragment += '\n#ifdef USE_NORMALMAP_TANGENTSPACE\nreflectedLight.indirectDiffuse*=vao;reflectedLight.indirectSpecular*=vao;reflectedLight.directDiffuse*=mix(1.,vao,.5);\n#endif';
/*
 * Displacement (na versão "parallax", que afunda a imagem na placa de vídeo sem gastar triângulos):
 * segue o olhar pra dentro da parede até bater na altura guardada no mapa. FUNDO = profundidade em metros.
 */
THREE.ShaderChunk.map_fragment = `#ifdef FUNDO
vec2 uvP=vMapUv,gxP=dFdx(vMapUv),gyP=dFdy(vMapUv);{float perto=1.-smoothstep(11.,20.,length(vViewPosition));
#ifdef CELULA
if(vMapUv.y<.25)perto=0.;
#endif
if(perto>0.){vec3 Np=normalize(vNormal)*(gl_FrontFacing?1.:-1.),q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition),a1=cross(q1,Np),a0=cross(Np,q0);float dt=dot(q0,a1);vec3 olhar=normalize(vViewPosition);
vec3 gu=(a1*gxP.x+a0*gyP.x)/dt,gv=(a1*gxP.y+a0*gyP.y)/dt;vec2 anda=-vec2(dot(gu,olhar),dot(gv,olhar))/max(dot(olhar,Np),.22)*FUNDO*perto;
/* lê uma cópia menor da altura, bem mais barata */ vec2 tm=vec2(textureSize(normalMap,0));float lod=max(0.,.5*log2(.5*(dot(gxP*tm,gxP*tm)+dot(gyP*tm,gyP*tm))));float n=mix(11.,5.,abs(dot(olhar,Np))),pf=0.,hf=0.,d0=0.,h0=0.;for(int i=0;i<12;i++){h0=hf;d0=pf;hf=1.-textureLod(normalMap,vMapUv+anda*pf,lod).a;if(pf>=hf||pf>=1.)break;pf+=1./n;}
float fa=max(0.,pf-hf),fb=max(0.,h0-d0),pp=pf>0.?mix(pf,d0,fa/max(fa+fb,1e-4)):0.;uvP=vMapUv+anda*pp;
#ifdef CELULA
vec2 cc=floor(vMapUv*8.)/8.;uvP=clamp(uvP,cc+.0009,cc+.1241);
#endif
}}
#endif
` + THREE.ShaderChunk.map_fragment.replace('vec4 sampledDiffuseColor = texture2D( map, vMapUv );', '\n#ifdef FUNDO\nvec4 sampledDiffuseColor=textureGrad(map,uvP,gxP,gyP);\n#else\nvec4 sampledDiffuseColor=texture2D(map,vMapUv);\n#endif\n');
/* ---------- ruído procedural: manchas calculadas na hora, sem imagem, que nunca se repetem ---------- */
export const RUIDO = `float acaso(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float ruido(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(acaso(i),acaso(i+vec3(1,0,0)),f.x),mix(acaso(i+vec3(0,1,0)),acaso(i+vec3(1,1,0)),f.x),f.y),mix(mix(acaso(i+vec3(0,0,1)),acaso(i+vec3(1,0,1)),f.x),mix(acaso(i+vec3(0,1,1)),acaso(i+vec3(1,1,1)),f.x),f.y),f.z);}
float nuvem(vec3 p){return ruido(p)*.62+ruido(p*2.63+7.1)*.38;}
`;
type Shader = { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string };
/** costura o ruído num material. `corpo` usa vMundo (lugar no mapa) e muda diffuseColor */
export function costuraRuido(s: Shader, corpo: string) {
  s.vertexShader = '#ifdef RUIDO\nvarying vec3 vMundo;\n#endif\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef RUIDO\nvMundo=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif');
  s.fragmentShader = `#ifdef RUIDO\nvarying vec3 vMundo;\n${RUIDO}#endif\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n#ifdef RUIDO\n${corpo}\n#endif`);
}
/** cinza da imagem, de 0 a 1 */
export function cinzas(c: HTMLCanvasElement) { const D = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data, r = new Float32Array(c.width * c.height); for (let i = 0; i < r.length; i++) r[i] = (D[i * 4] * .3 + D[i * 4 + 1] * .59 + D[i * 4 + 2] * .11) / 255; return r; }
/** relevo a partir de uma imagem pronta: o que é claro fica alto. Serve pra grama, terra e cimento */
export const relevoDe = (c: HTMLCanvasElement, forca: number, cel = 0, ate = c.height, metal?: ArrayLike<number>) => relevo(c.width, cinzas(c), forca, c.height, cel, ate, metal);
/** relevo a partir de um desenho de alturas */
export function relevoDesenhado(w: number, h: number, forca: number, desenha: (g: CanvasRenderingContext2D) => void) { const c = document.createElement('canvas'); c.width = w; c.height = h; desenha(c.getContext('2d', { willReadFrequently: true })!); return relevoDe(c, forca); }
/** cinza de 0 a 255 */
export const cz = (v: number) => `rgb(${v | 0},${v | 0},${v | 0})`;

/* ---------- liga e desliga ---------- */
const todos: { m: THREE.MeshStandardMaterial; t: THREE.Texture | null; fundo: number }[] = [], comGrao: THREE.MeshStandardMaterial[] = []; let ligado = true, graoLigado = true;
const poe = (m: THREE.Material, k: string, v: number | string | null) => { m.defines ??= {}; if (v === null) delete m.defines[k]; else m.defines[k] = v; m.needsUpdate = true; };
/** fundo = profundidade do displacement, em metros (0 = só o relevo) */
export function poeRelevo<M extends THREE.MeshStandardMaterial>(m: M, t: THREE.Texture, escala = 1, fundo = 0) { todos.push({ m, t, fundo }); m.normalScale.set(escala, escala); m.normalMap = ligado ? t : null; if (fundo && graoLigado) poe(m, 'FUNDO', fundo.toFixed(3)); return m; }
/** liga o ruído procedural num material que já tem a costura */
export function poeRuido<M extends THREE.MeshStandardMaterial>(m: M) { todos.push({ m, t: null, fundo: 0 }); if (ligado) poe(m, 'RUIDO', 1); return m; }
/** nos gráficos leves relevo, metal e ruído saem, pra não pesar em celular simples; o displacement e o grão fino só entram no alto */
export function ligaRelevo(v: boolean, g = v) { if (v !== ligado) { ligado = v; for (const { m, t } of todos) if (t) { m.normalMap = v ? t : null; m.needsUpdate = true; } else poe(m, 'RUIDO', v ? 1 : null); } if (g !== graoLigado) { graoLigado = g; for (const { m, fundo } of todos) if (fundo) poe(m, 'FUNDO', g ? fundo.toFixed(3) : null); for (const m of comGrao) poe(m, 'GRAO', g ? 1 : null); } }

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
