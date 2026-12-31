import * as THREE from 'three';
import type { NomeMoto } from '../config/fisica';
import { MODELOS, visualDe, type Pecas } from '../config/loja';
import { V, luz, pintura, simples } from './geometria';
import { ESCALA, MATERIAIS } from './lista';
import { desenhoDe, type Desenho, type Parte } from './arquivos';
import type { Moto3D } from './moto3d';

const M = Object.fromEntries(MATERIAIS.map((n, i) => [n, i])) as Record<string, number>, _c = new THREE.Color(), v3 = (p: [number, number, number]) => V(...p);
/** acabamento da pintura: brilho, metálica, fosca */
const ACABA: [number, number][] = [[.18, 0], [.24, .45], [.75, 0]];
/** tabela de cores desta moto: [r, g, b, aspereza, metal] por material */
function paleta(n: NomeMoto, d: Desenho, p: Pecas) {
  const v = visualDe(n, p), t = d.cores.map(([h, r, m]) => { _c.setHex(parseInt(h, 16)); return [_c.r, _c.g, _c.b, r, m]; }), poe = (q: string, hex: number, r: number, m: number) => { _c.setHex(hex); t[M[q]] = [_c.r, _c.g, _c.b, r, m]; };
  const orig = v.cor === MODELOS[n].cor; if (!orig || v.brilho !== undefined) poe('cor', v.cor, ...(ACABA[v.brilho ?? 0] ?? ACABA[0])); if (v.aro) poe('aro', v.aro, .3, .5);
  const [r, g, b] = t[M.cor], claro = r * .3 + g * .59 + b * .11 > .32; poe('letraC', claro ? 0x15161a : 0xf4f4f2, .3, 0); return { t, v };
}
/** nos gráficos leves as motos usam menos triângulos */
export const MODO = { leve: false };
/** junta partes do desenho numa malha só, já pintada */
function malha(d: Desenho, quais: string[], t: number[][], leve = false) {
  const L = quais.map(q => d.partes[q]).filter(Boolean).map(q => leve && q.l ? { ...q, i: q.l } : q) as Parte[], nv = L.reduce((s, q) => s + q.a.length, 0), ni = L.reduce((s, q) => s + q.i.length, 0), p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), c = new Float32Array(nv * 3), a = new Float32Array(nv * 2), u = new Float32Array(nv * 2), /* a sombra não precisa de todos os detalhes: usa os triângulos leves, guardados no fim da lista */ ns = leve || !L.some(q => q.l) ? 0 : L.reduce((s, q) => s + (q.l ?? q.i).length, 0), i = nv > 65535 ? new Uint32Array(ni + ns) : new Uint16Array(ni + ns); let es = ni; let o = 0, e = 0;
  for (const q of L) { for (let k = 0; k < q.p.length; k++) { p[o * 3 + k] = q.p[k] / ESCALA; n[o * 3 + k] = q.n[k] / 127; } for (let k = 0; k < q.a.length; k++) { const m = t[q.m[k]], luz = q.a[k] / 40, s = .28 + .72 * luz, j = o + k; c[j * 3] = m[0] * s; c[j * 3 + 1] = m[1] * s; c[j * 3 + 2] = m[2] * s; a[j * 2] = Math.min(1, m[3] + (1 - luz) * .25); a[j * 2 + 1] = m[4]; } for (let k = 0; k < q.i.length; k++) i[e + k] = q.i[k] + o; if (ns) { const w = q.l ?? q.i; for (let k = 0; k < w.length; k++) i[es + k] = w[k] + o; es += w.length; } o += q.a.length; e += q.i.length; }
  const g = new THREE.BufferGeometry(), f = (k: string, v: Float32Array, s: number) => g.setAttribute(k, new THREE.BufferAttribute(v, s)); f('position', p, 3); f('normal', n, 3); f('color', c, 3); f('uv', u, 2); f('asp', a, 2); g.setIndex(new THREE.BufferAttribute(i, 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, pintura); m.castShadow = true; if (ns) { g.setDrawRange(0, ni); m.onBeforeShadow = () => g.setDrawRange(ni, ns); m.onAfterShadow = () => g.setDrawRange(0, ni); } return m;
}
const lisa = (d: Desenho, quais: string[], t: number[][], mat: THREE.Material) => { const m = malha(d, quais, t); for (const k of ['color', 'asp', 'uv']) m.geometry.deleteAttribute(k); (m as THREE.Mesh).material = mat; m.castShadow = false; return m; };
const brilho = (c: number, e: number, w: number, h: number) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: luz, color: c, blending: THREE.AdditiveBlending, depthWrite: false, opacity: e })); s.scale.set(w, h, 1); return s; };

/** Monta qualquer uma das motos (feitas no Blender, veja ferramentas/motos), já com a cor e as peças da oficina. */
export function fazMoto(n: NomeMoto, p: Pecas, leve = MODO.leve): Moto3D {
  const d = desenhoDe(n), { t, v } = paleta(n, d, p), root = new THREE.Group(), body = new THREE.Group(), rk = new THREE.Group(), fr = new THREE.Group(), garfo = new THREE.Group(); root.rotation.order = 'YXZ'; root.add(body);
  const original = v.retro === 0, m = malha(d, ['body', 'esc' + v.escape, ...(original ? ['espb0'] : [])], t, leve), rw = malha(d, ['rw'], t, leve), fw = malha(d, ['fw'], t, leve), balanca = malha(d, ['balanca'], t, leve), ds = malha(d, ['descanso'], t, leve);
  rw.position.set(0, d.r, -.72); balanca.position.copy(v3(d.pivo)); ds.position.copy(v3(d.ds)); ds.rotation.order = 'YXZ'; body.add(m, rw, balanca, ds, rk);
  rk.position.set(0, d.yh, d.zh); rk.rotation.x = -d.ang; rk.add(fr); fr.add(malha(d, ['fr', ...(original ? ['esp0'] : v.retro === 1 ? ['esp1'] : [])], t, leve), garfo); garfo.add(malha(d, ['garfo'], t, leve), fw); fw.position.set(0, -d.L, d.off);
  /* luzes, para-brisa e brilhos */
  const frente = d.farolNoCorpo ? body : fr, hg = brilho(0xfff0d8, .3, .5, .4), tg = brilho(0xff2410, .7, .3, .2); frente.add(lisa(d, ['luzF', 'luzFb'], t, new THREE.MeshBasicMaterial({ color: 0xfff7ea })), hg); hg.position.copy(v3(d.farol)); body.add(lisa(d, ['luzT'], t, new THREE.MeshBasicMaterial({ color: 0xff2a14 })), tg); tg.position.copy(v3(d.tras));
  for (const [q, onde] of [['vidro', body], ['vidroF', fr]] as const) if (d.partes[q]) { const [r, g, b] = t[M.bolha]; onde.add(lisa(d, [q], t, new THREE.MeshStandardMaterial({ color: new THREE.Color(r, g, b), transparent: true, opacity: .5, roughness: .06, metalness: .2, depthWrite: false, envMapIntensity: 1.4 }))); }
  const dobra = (k: number) => { ds.rotation.x = 1.35 * k; ds.rotation.y = .36 * k; }; dobra(1);
  return { root, body, dobra, balanca, garfo, fr, rw, fw, r: d.r, tg, seat: v3(d.seat), hand: v3(d.hand), peg: v3(d.peg), lean: d.lean, carga: v3(d.carga) };
}
/** troca as peças de um boneco por versões com menos triângulos, e de volta */
export function alivia(raiz: THREE.Object3D, leve: boolean, cel = .016) { raiz.traverse(o => { const m = o as THREE.Mesh, u = m.userData; if (!m.isMesh || !m.geometry.attributes.asp || !m.geometry.index) return; if (leve && !u.cheia) { u.cheia = m.geometry; u.magra ??= simples(u.cheia, cel); m.geometry = u.magra; } else if (!leve && u.cheia) { m.geometry = u.cheia; u.cheia = null; } }); }
/** solta a memória de um desenho que não vai mais ser usado */
export function descarta(m: Moto3D) { m.root.traverse((o: any) => { o.geometry?.dispose?.(); if (o.material && !o.material.vertexColors) { o.material.map?.isCanvasTexture && !o.isSprite && o.material.map.dispose(); o.material.dispose(); } }); }
