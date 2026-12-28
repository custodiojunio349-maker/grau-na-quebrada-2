import * as THREE from 'three';
import { V, limita, mistura } from './modelos/geometria';

const suaviza = (k: number, dt: number) => 1 - Math.exp(-k * dt), volta = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** distância, altura, giro em volta da moto e deslocamento pro lado */
export const MODOS = [
  { nome: 'Câmera de perto', d: 3.5, a: 0.78, giro: 0, lado: 0.42, fov: 60 },
  { nome: 'Câmera de longe', d: 5.8, a: 1.55, giro: 0, lado: 0, fov: 56 },
  { nome: 'Câmera de lado', d: 4.3, a: 0.25, giro: 1.35, lado: 0, fov: 50 },
  { nome: 'Primeira pessoa', d: 0, a: 0, giro: 0, lado: 0, fov: 80 },
];
export interface Alvo { tipo: 'moto' | 'ape' | 'queda'; p: THREE.Vector3; rumo: number; v: number; ang: number; inclina: number; olho?: THREE.Vector3; noAr?: boolean; /** dirigindo: câmera mais afastada */ carro?: boolean }

/** Câmera macia. Arrastar o dedo (ou o mouse) no meio da tela gira em volta. */
export class Camera {
  /** diz se um ponto está fora das paredes */
  livre: ((x: number, z: number, y: number) => boolean) | null = null; private folga = 1;
  /** graus a mais (ou a menos) de abertura, escolhidos nos ajustes */ abre = 0; /** armado e a pé: câmera por cima do ombro, com a mira livre */ ombro = false; private om = 0; modo = 0; rumo = 0; private g = 0; private inc = 0; private solta = 9; private alvo = V(0, 1, -245); private treme = 0; private t = 0; private d = 4; private a = 1; private rola = 0; private pont = -1; private ux = 0; private uy = 0;
  constructor(private cam: THREE.PerspectiveCamera, private altura: (x: number, z: number) => number, private tela: HTMLElement) {
    addEventListener('mousemove', e => { if (!this.presa) return; if (this.pula) { this.pula = false; return; } /* o primeiro movimento vem com um salto */ this.g = volta(this.g - limita(e.movementX, -160, 160) * 0.0032); this.inc = limita(this.inc + limita(e.movementY, -160, 160) * 0.0024, -0.35, 1.0); this.solta = 0; });
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === tela) this.pula = true; else if (this.presa) this.prende(false); /* apertou Esc */ });
    tela.addEventListener('pointerdown', e => { if (this.pont !== -1 || this.presa) return; this.pont = e.pointerId; this.ux = e.clientX; this.uy = e.clientY; try { tela.setPointerCapture(e.pointerId); } catch { /* sem captura */ } });
    tela.addEventListener('pointermove', e => { if (e.pointerId !== this.pont) return; this.g -= (e.clientX - this.ux) * 0.0065; this.inc = limita(this.inc + (e.clientY - this.uy) * 0.004, -0.35, 1.0); this.ux = e.clientX; this.uy = e.clientY; this.solta = 0; });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) tela.addEventListener(n, e => { if (e.pointerId === this.pont) this.pont = -1; });
  }
  /** tecla F no PC: o mouse vira a câmera direto, sem segurar botão. Se o navegador não deixar prender o mouse, segue o cursor mesmo assim */
  presa = false; private pula = false;
  prende(v: boolean) {
    if (v === this.presa) return; this.presa = v; this.solta = 0; const tela = this.tela; tela.style.cursor = v ? 'none' : '';
    if (v) { this.pula = true; try { void Promise.resolve(tela.requestPointerLock?.()).catch(() => {}); } catch { /* sem trava: segue o cursor */ } } else if (document.pointerLockElement === tela) document.exitPointerLock();
  }
  bate(v: number) { this.treme = Math.max(this.treme, v); }
  /** direção pra onde a câmera olha, usada pra andar a pé */
  get olhar() { return this.rumo + this.g; }
  zera(rumo: number, p: THREE.Vector3) { this.rumo = rumo; this.g = this.inc = this.rola = 0; this.alvo.copy(p); }
  quadro(dt: number, o: Alvo) {
    this.t += dt; if (this.pont === -1 && !this.presa) this.solta += dt; this.treme *= Math.exp(-5 * dt); const t = this.t, n = (f: number) => Math.sin(t * f) * Math.sin(t * f * 0.37 + 1), v = Math.abs(o.v), k = limita((v - 9) / 25, 0, 1) * 0.02 + this.treme * 0.35, C = this.cam;
    if (o.tipo === 'ape') { this.rumo += this.g; this.g = 0; if (v > 0.5 && this.solta > 0.8) this.rumo += volta(o.rumo - this.rumo) * suaviza(0.9, dt); } else if (o.tipo === 'moto') { this.rumo += volta(o.rumo - this.rumo) * suaviza(v > 2 ? 6.5 : 1.4, dt); if (this.solta > 1.4 && v > 2) { const q = Math.exp(-2.5 * dt); this.g = volta(this.g) * q; this.inc *= q; } }
    const m = MODOS[this.modo], primeira = m.d === 0 && !!o.olho; let fov = m.fov + (m.giro ? 0 : limita(v * 0.55, 0, 17));
    if (primeira) {
      const r = (o.tipo === 'moto' ? o.rumo : this.rumo) + this.g, p = o.tipo === 'moto' ? o.ang * 0.72 - this.inc - 0.1 : -this.inc; C.position.copy(o.olho!); C.position.y += n(51) * k * 0.6; C.rotation.set(p, r + Math.PI, 0, 'YXZ'); this.rola = mistura(this.rola, -o.inclina * 0.65, suaviza(9, dt)); C.rotateZ(this.rola); this.alvo.copy(o.p);
    } else {
      const b = m.d === 0 ? MODOS[0] : m, ape = o.tipo !== 'moto'; this.d = mistura(this.d, (ape ? Math.min(b.d, 4) : b.d * (o.carro ? 1.75 : 1) + v * 0.028), suaviza(5, dt)); this.a = mistura(this.a, (ape ? 0.95 : o.carro ? b.a + .75 : b.a) + (o.noAr ? 0.25 : 0), suaviza(5, dt));
      if (this.alvo.distanceTo(o.p) > 14) this.alvo.copy(o.p); const y = this.alvo.y; this.alvo.lerp(o.p, suaviza(o.tipo === 'queda' ? 6 : 14, dt)); if (o.tipo === 'moto') { this.alvo.x = o.p.x; this.alvo.z = o.p.z; this.alvo.y = mistura(y, o.p.y, suaviza(12, dt)); }
      const r = this.rumo + this.g + (ape ? 0 : b.giro), e = this.inc, s = Math.sin(r), c = Math.cos(r), lv = (k: number) => !this.livre || [.5, 1.05].every(m => this.livre!(o.p.x - c * m * k, o.p.z + s * m * k, o.p.y + .4)); /* ombro direito; com parede ali, o esquerdo; num corredor, no meio */
      this.om = mistura(this.om, o.tipo === 'ape' && this.ombro ? (lv(1) ? 1 : lv(-1) ? -1 : 0) : 0, suaviza(6, dt)); const D = this.d * Math.cos(e) * (1 - Math.abs(this.om) * .22), L = ape ? 0.8 * this.om : o.carro ? 0 : b.lado, A = this.alvo;
      C.position.set(A.x - s * D - c * L + n(43) * k, A.y + this.a + Math.sin(e) * this.d + n(51) * k, A.z - c * D + s * L + n(47) * k);
      if (this.livre) { let q = 1; const px = A.x, py = A.y + 0.4, pz = A.z; for (let i = 1; i <= 10; i++) { const f = i / 10; if (!this.livre(px + (C.position.x - px) * f, pz + (C.position.z - pz) * f, py + (C.position.y - py) * f)) { q = Math.max(0.12, (i - 1) / 10); break; } } this.folga = q < this.folga ? mistura(this.folga, q, suaviza(45, dt)) : mistura(this.folga, q, suaviza(2.5, dt)); if (this.folga < 0.995) C.position.set(px + (C.position.x - px) * this.folga, py + (C.position.y - py) * this.folga, pz + (C.position.z - pz) * this.folga); }
      C.position.y = Math.max(C.position.y, this.altura(C.position.x, C.position.z) + 0.3);
      const f = ape ? 7 * Math.abs(this.om) : b.giro ? 0 : 1.6, w = ape ? L : 0; C.lookAt(A.x + s * f - c * w, A.y + (ape ? 0.35 - Math.sin(e) * 5 * Math.abs(this.om) : b.giro ? 0.25 : 0.34 + Math.max(0, o.ang) * 0.25), A.z + c * f + s * w); this.rola = mistura(this.rola, ape || b.giro ? 0 : -o.inclina * 0.13, suaviza(4, dt)); C.rotateZ(this.rola);
    }
    if (C.aspect < 1.3) fov += 8; fov = limita(fov + this.abre, 25, 122); if (Math.abs(C.fov - fov) > 0.05) { C.fov = mistura(C.fov, fov, suaviza(5, dt)); C.updateProjectionMatrix(); }
  }
}
