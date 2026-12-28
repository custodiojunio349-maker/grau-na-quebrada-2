import * as THREE from 'three';
import { textura } from '../modelos/geometria';

export const aleat = (a: number, b: number) => a + Math.random() * (b - a);
export const pega = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
/** valores que mudam com a hora e a chuva, lidos direto pelos materiais */
export const clima = { noite: { value: 0 }, molhado: { value: 0 } };
/** relevo (normal map) calculado a partir de um mapa de alturas */
export function relevo(n: number, alt: Float32Array, forca: number) { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!, d = g.createImageData(n, n), A = (x: number, y: number) => alt[((y + n) % n) * n + ((x + n) % n)]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = (A(x - 1, y) - A(x + 1, y)) * forca, dy = (A(x, y + 1) - A(x, y - 1)) * forca, l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4; d.data.set([(dx / l * .5 + .5) * 255, (dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255, 255], i); } g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
/** quebra a repetição misturando a mesma textura em tamanho grande; com chuva escurece e brilha, com poças */
export function semRepetir(m: THREE.MeshStandardMaterial, esc: string, forca: string, molha = 0) {
  m.onBeforeCompile = s => {
    s.uniforms.molhado = clima.molhado;
    s.fragmentShader = 'uniform float molhado;float poca;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
vec3 gr=texture2D(map,vMapUv*${esc}).rgb*texture2D(map,vMapUv*${esc}*.37+.3).rgb;float lg=dot(gr,vec3(.333));diffuseColor.rgb*=mix(1.,clamp(lg*${forca},.55,1.5),.75);
poca=molhado*${molha.toFixed(2)}*smoothstep(.75,1.15,lg*${forca}*.5+texture2D(map,vMapUv*.021).r*1.6);diffuseColor.rgb*=1.-molhado*${molha.toFixed(2)}*.42;`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,mix(.3,.05,poca),molhado*${molha.toFixed(2)});`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal=normalize(mix(normal,nonPerturbedNormal,max(poca*.95,molhado*${molha.toFixed(2)}*.6)));`);
  };
}

let feito: ReturnType<typeof fazMateriais> | null = null;
export const materiaisDoChao = () => (feito ??= fazMateriais());
function fazMateriais() {
  const n = 512, alt = new Float32Array(n * n), bolha = (x: number, y: number, r: number, h: number) => { for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) { const d = Math.hypot(i, j) / r; if (d < 1) { const k = ((y + j + n) % n) * n + ((x + i + n) % n); alt[k] = Math.max(alt[k], h * (1 - d * d)); } } };
  for (let i = 0; i < 26000; i++) bolha((Math.random() * n) | 0, (Math.random() * n) | 0, 1.2 + Math.random() * 2.4, .4 + Math.random() * .6);
  const cor = textura(n, n, g => { const d = g.createImageData(n, n), bx = (x: number, y: number) => Math.sin(x / n * 6.283 * 2 + 1.3) * Math.sin(y / n * 6.283 * 3) + Math.sin((x + y) / n * 6.283 + 2) * .8; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x, v = 92 + alt[k] * 22 + bx(x, y) * 6 + Math.random() * 12; d.data.set([v * 1.02, v * .99, v * .97, 255], k * 4); } g.putImageData(d, 0, 0); g.lineWidth = 1.6; for (let i = 0; i < 5; i++) { let x = Math.random() * n, y = Math.random() * n; g.strokeStyle = 'rgba(22,20,20,.6)'; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) g.lineTo((x += aleat(-14, 14)), (y += aleat(-6, 16))); g.stroke(); } });
  const asfalto = new THREE.MeshStandardMaterial({ map: cor, normalMap: relevo(n, alt, .7), roughness: .82, envMapIntensity: .8 }); semRepetir(asfalto, '.137', '7.', 1);
  const gr = textura(512, 512, g => { g.fillStyle = '#7d6a3c'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 24000; i++) { const x = Math.random() * 512, y = Math.random() * 512, m = Math.sin(x / 81) * Math.sin(y / 81); g.strokeStyle = m > -.1 ? `hsla(${aleat(62, 92)},${aleat(28, 48)}%,${aleat(16, 40)}%,.7)` : `hsla(${aleat(28, 40)},${aleat(28, 44)}%,${aleat(28, 50)}%,.5)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + aleat(-3, 3), y - aleat(2, 8)); g.stroke(); } });
  const terra = new THREE.MeshStandardMaterial({ map: gr, roughness: 1, envMapIntensity: .5 }); semRepetir(terra, '.11', '11.'); return { asfalto, terra };
}
