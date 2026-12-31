import * as THREE from 'three';
import { blocos, poeRelevo, relevoDesenhado } from '../modelos/relevo';
import { Batch, V, bxg, cyl, limita, loft, mtx, pintura, textura } from '../modelos/geometria';
import { TORCIDA, makePerson, pose } from '../modelos/pessoa';
import type { Chao } from '../fisica/moto';
import type { Jogador, Mundo } from './mundo';
import { aleat, materiaisDoChao } from './solo';
import { arvores, capim, coqueiros, type Planta } from './plantas';
import { morroDeCasas } from './fundo';

/** Pista de teste: pátio de asfalto de 60 x 560 m, com lombadas, rampa e morro. */
export const PISTA = { lx: 30, lz: 280 };
const suave = (t: number) => { t = limita(t, 0, 1); return t * t * (3 - 2 * t); };
const LOMBADAS = [-150, -120, -96], RAMPA = { x: -20, z: 40, w: 5, l: 9, h: 1.15 }, MORRO = { x: 20, z: 60, rx: 8, rz: 46, h: 3.4 };
function altura(x: number, z: number) {
  let h = 0;
  if (Math.abs(x) < 9) for (const l of LOMBADAS) { const d = Math.abs(z - l); if (d < 1.1) h = 0.1 * 0.5 * (1 + Math.cos((d / 1.1) * Math.PI)); }
  const r = RAMPA, u = (z - r.z) / r.l; if (Math.abs(x - r.x) < r.w / 2 && u > 0 && u < 1) h = Math.max(h, r.h * u * u * (1.5 - 0.5 * u));
  const m = MORRO, a = suave((m.rx + 2.5 - Math.abs(x - m.x)) / 5), b = suave((m.rz - Math.abs(z - m.z)) / 34); return Math.max(h, m.h * a * b);
}
const chao: Chao = { altura, aderencia: (x, z) => (Math.abs(x) > PISTA.lx || Math.abs(z) > PISTA.lz ? 0.6 : 1) };
const MURO = { x: PISTA.lx + 9, z: PISTA.lz + 9 };

function malhaDoChao(x0: number, x1: number, z0: number, z1: number, nx: number, nz: number, mat: THREE.Material, sobe = 0.012, esc = 3.2) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2); const p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { p.setY(i, altura(p.getX(i), p.getZ(i)) + sobe); u.setXY(i, p.getX(i) / esc, p.getZ(i) / esc); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
/** cones de treino: a moto derruba, e "voltar" arruma de novo */
export class Cones {
  private n = 9; private m: THREE.InstancedMesh; private c: { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; vg: number; r: number }[] = []; private M = new THREE.Matrix4();
  constructor(cena: THREE.Object3D, private onde = (i: number): [number, number] => [-15, -62 + i * 9], private chao = (_x: number, _z: number) => 0) { const b = new Batch(); b.add(bxg(.36, .035, .36), 0x1d2026, mtx(0, .018, 0)); loft(b, [[.03, 0, 0, .13, .13], [.24, 0, 0, .088, .088]], 0xe8702a, { eixo: 'y', passos: 1, lados: 14 }); loft(b, [[.24, 0, 0, .088, .088], [.38, 0, 0, .06, .06]], 0xf4f4f2, { eixo: 'y', passos: 1, lados: 14 }); loft(b, [[.38, 0, 0, .06, .06], [.56, 0, 0, .025, .025]], 0xe8702a, { eixo: 'y', passos: 1, lados: 14 }); this.m = new THREE.InstancedMesh(b.build(pintura).geometry, pintura, this.n); this.m.castShadow = true; this.m.frustumCulled = false; cena.add(this.m); this.arruma(); }
  arruma() { this.c = [...Array(this.n)].map((_, i) => ({ x: this.onde(i)[0], y: 0, z: this.onde(i)[1], vx: 0, vy: 0, vz: 0, g: 0, vg: 0, r: 0 })); this.poe(); }
  private poe() { this.c.forEach((c, i) => { this.M.makeRotationY(c.r); this.M.multiply(new THREE.Matrix4().makeTranslation(0, .16 * Math.min(1, Math.abs(Math.sin(c.g))), 0)).multiply(new THREE.Matrix4().makeRotationX(c.g)); this.M.setPosition(c.x, c.y + this.chao(c.x, c.z) + .16 * Math.min(1, Math.abs(Math.sin(c.g))), c.z); this.m.setMatrixAt(i, this.M); }); this.m.instanceMatrix.needsUpdate = true; }
  /** devolve true quando algum cone foi atingido agora */
  passo(dt: number, x: number, z: number, vx: number, vz: number, rumo: number) {
    let bateu = false, mexe = false; for (const c of this.c) { for (const d of [-.7, 0, .7]) { const dx = c.x - x - Math.sin(rumo) * d, dz = c.z - z - Math.cos(rumo) * d; if (Math.hypot(dx, dz) < .3 && c.y < .6 && Math.hypot(vx, vz) > 1) { const v = Math.hypot(vx, vz); c.vx = vx * 1.05 + aleat(-1, 1); c.vz = vz * 1.05 + aleat(-1, 1); c.vy = 1 + v * .13; c.vg = 4 + v; c.r = Math.atan2(c.vx, c.vz); bateu = true; } } if (c.vx || c.vz || c.vy || c.y > 0) { mexe = true; c.vy -= 9.8 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.g += c.vg * dt; if (c.y <= 0) { c.y = 0; c.vy = c.vy < -1.5 ? c.vy * -.35 : 0; const k = Math.exp(-3.5 * dt); c.vx *= k; c.vz *= k; c.vg *= k; if (Math.hypot(c.vx, c.vz) < .15) { c.vx = c.vz = c.vg = 0; const t = Math.round((c.g - 1.57) / 3.1416) * 3.1416 + 1.57; c.g = t; } } } } if (mexe) this.poe(); return bateu;
  }
}

export function criaPista(): Mundo {
  const cena = new THREE.Group();
  const { asfalto, terra } = materiaisDoChao(), X = PISTA.lx, Z = PISTA.lz;
  for (const [a, c, d, e] of [[-230, -X, -500, 500], [X, 230, -500, 500], [-X, X, -500, -Z], [-X, X, Z, 500]]) cena.add(malhaDoChao(a, c, d, e, 4, 10, terra, -.012, 7)); cena.add(malhaDoChao(-X, X, -Z, Z, 1, 1, asfalto, 0)); for (const l of LOMBADAS) cena.add(malhaDoChao(-9, 9, l - 1.1, l + 1.1, 1, 14, asfalto)); cena.add(malhaDoChao(MORRO.x - MORRO.rx - 2.5, Math.min(X, MORRO.x + MORRO.rx + 2.5), MORRO.z - MORRO.rz, MORRO.z + MORRO.rz, 24, 60, asfalto));

  /* pintura gasta no chão e borracha queimada */
  const gasto = textura(256, 256, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = (Math.random() * 90) | 0; g.fillStyle = `rgb(${v},${v},${v})`; const s = Math.random() ** 3 * 9 + 1; g.fillRect(Math.random() * 256, Math.random() * 256, s, s * aleat(.4, 1)); } }); gasto.colorSpace = THREE.NoColorSpace;
  const tinta = new THREE.MeshStandardMaterial({ vertexColors: true, alphaMap: gasto, alphaTest: .22, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), faixa = new Batch();
  const chapa = (x: number, z: number, w: number, d: number, c: number) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); const u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * w * .6 + x, u.getY(i) * d * .6 + z); faixa.add(g, c, mtx(x, .012, z)); };
  for (let z = -Z + 6; z < Z; z += 8) if (!LOMBADAS.some(l => Math.abs(l - z) < 3.5)) chapa(0, z, .16, 4, 0xe2a12c); for (const s of [-1, 1]) { chapa(s * 9, 0, .18, Z * 2, 0xe6e1d4); chapa(s * (X - .4), 0, .3, Z * 2, 0xe6e1d4); } for (let i = 0; i < 12; i++) chapa(-8.2 + i * 1.5, -236, .7, 3, 0xe6e1d4);
  for (const l of LOMBADAS) for (let k = -8; k <= 8; k += 2) { const g = new THREE.PlaneGeometry(.9, 1.5, 1, 8); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, altura(0, l + p.getZ(i)) + .03); faixa.add(g, 0xe2a12c, mtx(k, 0, l)); } const fm = faixa.build(tinta); fm.receiveShadow = true; cena.add(fm);
  const queima = new Batch(); for (let i = 0; i < 46; i++) { const x = aleat(-9, 9), z = aleat(-240, 240), r0 = aleat(1.2, 3.4), roda = Math.random() < .4, g = roda ? new THREE.RingGeometry(r0, r0 + .13, 40, 1, 0, aleat(3, 6.2)) : new THREE.PlaneGeometry(.13, aleat(5, 26)); g.rotateX(-Math.PI / 2); queima.add(g, 0x141213, mtx(x, .009, z, 0, aleat(-.12, .12))); } cena.add(queima.build(new THREE.MeshBasicMaterial({ color: 0x141213, transparent: true, opacity: .4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })));

  const b = new Batch(), r = RAMPA;
  for (let k = 0; k < 14; k++) { const a = r.z + r.l * k / 14, c = r.z + r.l * (k + 1) / 14 - .001, ha = altura(r.x, a + .001), hc = altura(r.x, c - .001); b.add(bxg(r.w, .06, Math.hypot(c - a, hc - ha) + .02), k % 2 ? 0x8a5f38 : 0x9c6e43, mtx(r.x, (ha + hc) / 2 - .03, (a + c) / 2, -Math.atan2(hc - ha, c - a))); if (k > 2) for (const s of [-1, 1]) { b.add(bxg(.08, hc, .08), 0x6b4727, mtx(r.x + s * (r.w / 2 - .06), hc / 2 - .05, c)); if (k % 3 === 0) tube2(b, r.x + s * (r.w / 2 - .06), 0, a - 1, hc - .1, c); } } b.add(bxg(r.w, .16, .03), 0xd8401a, mtx(r.x, r.h - .12, r.z + r.l + .01));
  /* pneus, muro pintado, postes e placas */
  const pilha = new Batch(); for (let k = 0; k < 3; k++) { const t = new THREE.LatheGeometry([[.44, 0], [.5, .07], [.5, .23], [.44, .3], [.2, .27]].map(q => new THREE.Vector2(q[0], q[1])).reverse(), 8); t.rotateY(k); pilha.add(t, k === 1 ? 0xe9e9e6 : 0x17181b, mtx(k === 1 ? .04 : 0, k * .3, 0)); }
  const pg = pilha.build(pintura).geometry, lista: [number, number][] = []; for (let z = -MURO.z; z <= MURO.z; z += 1.4) for (const s of [-1, 1]) lista.push([s * (MURO.x + .5), z]); for (let x = -MURO.x; x <= MURO.x; x += 1.4) for (const s of [-1, 1]) lista.push([x, s * (MURO.z + .5)]);
  const M = new THREE.Matrix4(); for (let q = 0; q < 4; q++) { const L = lista.filter(([, z]) => Math.min(3, Math.floor((z + MURO.z + 1) / (MURO.z * 2 + 2) * 4)) === q), im = new THREE.InstancedMesh(pg, pintura, L.length); L.forEach(([x, z], i) => { M.makeRotationY(Math.random() * 6); M.setPosition(x, 0, z); im.setMatrixAt(i, M); }); im.computeBoundingSphere(); cena.add(im); }
  const frases = [['VILA JACARANDÁ', '#f2c230', '#15403d'], ['GRAU É ARTE', '#ffffff', '#b93a1a'], ['RESPEITA A QUEBRADA', '#1b1b1b', '#e9b43c'], ['USE CAPACETE', '#ffffff', '#1f5f86']], mural = textura(2048, 256, (g, w, h) => frases.forEach(([t, c, f], i) => { const W = w / 4, x = i * W; g.fillStyle = f; g.fillRect(x, 0, W, h); for (let k = 0; k < 9; k++) { g.fillStyle = `hsla(${aleat(0, 360)},45%,55%,.25)`; g.beginPath(); g.arc(x + Math.random() * W, Math.random() * h, aleat(20, 80), 0, 7); g.fill(); } g.save(); g.beginPath(); g.rect(x, 0, W, h); g.clip(); g.font = '900 104px "Arial Black",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#0d0d0dcc'; g.strokeText(t, x + W / 2, h * .5, W * .9); g.fillStyle = c; g.fillText(t, x + W / 2, h * .5, W * .9); g.restore(); const l = g.createLinearGradient(0, h * .55, 0, h); l.addColorStop(0, 'rgba(50,34,22,0)'); l.addColorStop(1, 'rgba(50,34,22,.6)'); g.fillStyle = l; g.fillRect(x, 0, W, h); }));
  const bloco = relevoDesenhado(256, 256, 2.3, blocos); bloco.repeat.set(30, 1.6); const mm = poeRelevo(new THREE.MeshStandardMaterial({ map: mural, roughness: .92 }), bloco); for (const [x, z, w, ry] of [[-MURO.x - 1.4, 0, MURO.z * 2 + 3, Math.PI / 2], [MURO.x + 1.4, 0, MURO.z * 2 + 3, -Math.PI / 2], [0, -MURO.z - 1.4, MURO.x * 2 + 3, 0], [0, MURO.z + 1.4, MURO.x * 2 + 3, Math.PI]]) { const g = new THREE.PlaneGeometry(w, 2.6), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, u.getX(i) * w / 48); const p = new THREE.Mesh(g, mm); p.position.set(x, 1.3, z); p.rotation.y = ry; cena.add(p); b.add(bxg(ry % Math.PI ? .3 : w, .14, ry % Math.PI ? w : .3), 0xb0a898, mtx(x, 2.66, z)); }
  for (let z = -240; z <= 240; z += 60) for (const s of [-1, 1]) { b.add(cyl(.09, .15, 9, 8), 0x8d8a82, mtx(s * (X + 3), 4.5, z)); b.add(bxg(2.2, .08, .1), 0x8d8a82, mtx(s * (X + 2), 8.95, z)); b.add(bxg(.8, .08, .26), 0x55585f, mtx(s * (X + 1.1), 8.9, z)); b.add(bxg(1.8, .1, .1), 0x6b4727, mtx(s * (X + 3), 8.3, z)); b.add(cyl(.02, .02, 60, 4), 0x17181b, mtx(s * (X + 3.7), 8.3, z + 30, Math.PI / 2)); b.add(cyl(.02, .02, 60, 4), 0x17181b, mtx(s * (X + 2.3), 8.3, z + 30, Math.PI / 2)); }
  for (let z = -250; z <= 250; z += 50) { const t = textura(256, 128, g => { g.fillStyle = '#15594f'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(8, 8, 240, 112); g.fillStyle = '#fff'; g.font = '700 74px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(z + 250 + ' m', 128, 68); }, false), p = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .95), new THREE.MeshStandardMaterial({ map: t, roughness: .5 })); p.position.set(-11.2, 1.7, z); p.rotation.y = Math.PI; cena.add(p); b.add(bxg(1.9, .95, .04), 0x8b9098, mtx(-11.2, 1.7, z + .035)); b.add(cyl(.04, .04, 1.7, 8), 0x8b9098, mtx(-11.2, .85, z + .06)); }
  /* pórtico de largada */
  for (const s of [-1, 1]) { for (const [x, z] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) b.add(cyl(.035, .035, 6.4, 7), 0x8b9098, mtx(s * 10.4 + x, 3.2, -230 + z)); for (let y = .2; y < 6; y += .7) { for (const z of [-.2, .2]) b.add(cyl(.018, .018, .8, 5), 0x8b9098, mtx(s * 10.4, y + .35, -230 + z, 0, 0, .52)); b.add(cyl(.018, .018, .8, 5), 0x8b9098, mtx(s * 10.4 - s * .2, y + .35, -230, .52)); } } const ft = textura(1024, 96, (g, w, h) => { g.fillStyle = '#15403d'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? '#f4f0e6' : '#1a1a1a'; g.fillRect(i * w / 40, 0, w / 40, 9); g.fillRect(i * w / 40, h - 9, w / 40, 9); } g.fillStyle = '#f2c230'; g.font = '900 58px "Arial Black",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PISTA DE GRAU  VILA JACARANDÁ', w / 2, h * .53, w * .92); }, false); for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(21, 1.6), new THREE.MeshStandardMaterial({ map: ft, roughness: .7 })); p.position.set(0, 5.6, -230 + s * .12); if (s < 0) p.rotation.y = Math.PI; cena.add(p); }
  const solidos = b.build(pintura); solidos.castShadow = true; solidos.receiveShadow = true; cena.add(solidos);

  const q: Planta[] = []; for (let i = 0; i < 2600; i++) { const lado = Math.random() < .5 ? -1 : 1, fim = Math.random() < .08; q.push([fim ? aleat(-38, 38) : lado * (X + .4 + Math.random() ** 1.5 * 8.2), 0, fim ? lado * (Z + aleat(.5, 8)) : aleat(-Z - 8, Z + 8), aleat(.6, 1.2)]); } const mato = capim(cena, q);
  const arv: Planta[] = [], coq: Planta[] = []; for (let z = -300; z <= 300; z += 15) for (const s of [-1, 1]) { const k = Math.random(); if (k < .5) arv.push([s * aleat(44, 60), 0, z + aleat(-5, 5), aleat(.9, 1.6)]); else if (k < .85) coq.push([s * aleat(43, 54), 0, z + aleat(-5, 5), aleat(.8, 1.25)]); if (k > .4) arv.push([s * aleat(62, 120), 0, z + aleat(-6, 6), aleat(1.1, 1.9)]); } for (let x = -70; x < 71; x += 13) for (const s of [-1, 1]) arv.push([x + aleat(-4, 4), 0, s * aleat(300, 325), aleat(1, 1.8)]);
  arvores(cena, arv); coqueiros(cena, coq); morroDeCasas(cena, { ex: .82, ez: 1.62, d0: 200, livre: (x, z) => Math.abs(x) >= 66 || Math.abs(z) >= 340 });
  /* torcida atrás dos pneus: parada quando está longe, pulando quando tem manobra */
  const grupos = [-198, -30, 118].map(z0 => { const bt = new Batch(); for (let i = 0; i < 5; i++) { const J = makePerson(TORCIDA[(i + Math.abs(z0)) % 5], 9), a = aleat(1.2, 1.65); J.root.position.set(0, 0, i * 1.05 + aleat(-.2, .2)); J.root.rotation.y = -Math.PI / 2 + aleat(-.3, .3); pose(J, { hip: V(0, .92, 0), lean: .04, hL: V(aleat(.2, .4), i % 2 ? a : 1.0, .2), hR: V(-aleat(.2, .4), i % 3 ? .95 : a, .18), fL: V(.12, 0, .03), fR: V(-.12, 0, -.03) }); bt.copia(J.root); } const m = bt.build(pintura); m.position.set(MURO.x - .3, 0, z0); m.castShadow = true; cena.add(m); return m; });
  const cones = new Cones(cena);
  return {
    id: 'pista', raiz: cena, chao, inicio: { x: 0, z: -245, rumo: 0 }, arruma: () => cones.arruma(), detalhe: v => { mato.visible = v; },
    empurra: (x, z, r) => { const dx = limita(x, -MURO.x + r, MURO.x - r) - x, dz = limita(z, -MURO.z + r, MURO.z - r) - z; return dx || dz ? { dx, dz, motivo: 'Bateu nos pneus', vx: 0, vz: 0 } : null; },
    passo(dt: number, t: number, j: Jogador) { grupos.forEach((g, i) => { g.position.y = j.festa && Math.abs(g.position.z - j.z) < 90 ? Math.abs(Math.sin(t * 7 + i)) * .16 : 0; }); return cones.passo(dt, j.x, j.z, j.vx, j.vz, j.rumo) ? 1 : 0; },
  };
}
function tube2(b: Batch, x: number, y0: number, z0: number, y1: number, z1: number) { const l = Math.hypot(y1 - y0, z1 - z0); b.add(bxg(.05, l, .05), 0x6b4727, mtx(x, (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(z1 - z0, y1 - y0))); }

