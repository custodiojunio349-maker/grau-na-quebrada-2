import * as THREE from 'three';
import { reais } from './garagem';
import type { Mapa } from './mapa';
import { GENTE, MISSOES, Missao, type Info, type Quem } from './missoes';
import { makePerson, poseWalk, NANDO, type Pessoa, type Roupa } from './modelos/pessoa';
import { fotografa } from './modelos/retrato';
import { BECO_DAVI, FAVELAS, altura } from './mundo/cidade/tracado';
import type { Progresso } from './progresso';
import { tentaDeNovo } from './falas';
import type { Voz } from './som/voz';
import { assenta, circulo } from './vila';

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
const ROUPA: Record<Quem, Roupa> = {
  nando: { ...NANDO, capacete: false, rosto: {} }, gil: { blusa: 0x274a86, manga: 0x274a86, calca: 0x274a86, tenis: 0x1d2026, pele: 0x7a5236, cabelo: 0x15110f, bone: 0xd8401a, rosto: { barba: 0x15110f, bigode: 0x15110f } }, bia: { blusa: 0xc2306a, manga: 0x9a6a4a, calca: 0x1d2026, tenis: 0xe9e9e6, pele: 0x9a6a4a, cabelo: 0x3a1a14, rosto: { cabelo: 'longo', brinco: true } },
  cida: { blusa: 0xe6e2d8, manga: 0xe6e2d8, calca: 0x8a4a5c, tenis: 0x33373e, pele: 0xb98260, cabelo: 0xb9b4ac, rosto: { cabelo: 'coque', oculos: true, ruga: true, avental: 0xd1495b, brinco: true } }, raimundo: { blusa: 0x8fa9bf, manga: 0x8fa9bf, calca: 0x6b5a44, tenis: 0x33373e, pele: 0x5e3d28, cabelo: 0xdedad2, rosto: { bigode: 0xdedad2, palha: true, ruga: true } }, nogueira: { blusa: 0x2d3b58, manga: 0x2d3b58, calca: 0x1d2433, tenis: 0x111215, pele: 0xc08a66, cabelo: 0x1d1714, bone: 0x1d2433, rosto: { distintivo: true, bigode: 0x1d1714 } },
  tico: { blusa: 0xf2c230, manga: 0x7a5236, calca: 0x33373e, canela: 0x7a5236, tenis: 0xd8401a, pele: 0x7a5236, cabelo: 0x15110f, bone: 0x1d2026, rosto: { bigode: 0x15110f, brinco: true } }, coruja: { blusa: 0x1d2026, manga: 0x1d2026, calca: 0x3a4a2c, tenis: 0x111215, pele: 0x5e3d28, cabelo: 0x120e0c, rosto: { barba: 0x120e0c, oculos: true } },
  parafuso: { blusa: 0x33424f, manga: 0xb98260, calca: 0x33424f, tenis: 0x1d1a18, pele: 0xb98260, cabelo: 0x6d3d2a, bone: 0xb7352e, rosto: { barba: 0x6d3d2a, avental: 0x5c4a36 } }, clara: { blusa: 0xf4f4f2, manga: 0x7a5236, calca: 0x5fb6dd, tenis: 0xf4f4f2, pele: 0x7a5236, cabelo: 0xd9d6cf, rosto: { cabelo: 'coque', avental: 0x5fb6dd, brinco: true, ruga: true } },
  davi: { blusa: 0x7a1f3a, manga: 0x7a1f3a, calca: 0x2b2f38, tenis: 0xf4f4f2, pele: 0x8a5a3c, cabelo: 0x15110f, bone: 0x1d2026, rosto: { bigode: 0x15110f, brinco: true } },
};
/** o chefe fica atrás da barraca, no largo da favela dele */
function chefe(k: number): [number, number, number] { return [FAVELAS[k].cx, FAVELAS[k].cz + 4.3, Math.PI]; }
export const ONDE: Partial<Record<Quem, [number, number, number]>> = { gil: [126, -9.4, 0], bia: [-55, -232.9, Math.PI], cida: [-46, 9.6, Math.PI], raimundo: [44.5, 234.8, 0], tico: chefe(0), coruja: chefe(1), parafuso: [FAVELAS[2].cx - 4.2, FAVELAS[2].cz + 1.6, 1.9], clara: chefe(3), davi: [BECO_DAVI.xf - 1.3, BECO_DAVI.z, -Math.PI / 2] };

/** Missões na tela: gente parada na rua, círculo, conversa, faixa do objetivo e prêmio. */
export class Contador {
  m: Missao | null = null; falando = false; private f = 0; private gente: Partial<Record<Quem, Pessoa>> = {}; private alvo = circulo('#ffd23f', 3.6); private faixa = $('#missao'); private caixa = $('#conversa'); private antes = ''; private volta = { x: 0, z: 0, rumo: 0 }; private t = 0; private fotos: Partial<Record<Quem, string>> = {};
  constructor(private raiz: THREE.Object3D, private p: Progresso, private mapa: Mapa, private ren: THREE.WebGLRenderer, private cb: { aviso(a: string, b: string, dura?: number): void; moeda(entra: boolean): void; pausa(v: boolean): void; onde(): { x: number; z: number; rumo: number }; poe(l: { x: number; z: number; rumo: number }): void; policia(nivel: number): void; noite(): void; ponto(): void; fechaCelular(): void; voz: Voz; largaDavi(): void }) {
    this.alvo.visible = false; raiz.add(this.alvo); this.caixa.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-c]'); if (b?.dataset.c === 'denovo') this.denovo(); else if (b?.dataset.c === 'larga') this.larga(true); else if (!this.m?.motivo) this.proxima(); });
    $('#apps').addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-m]'); if (!b) return; const [q, n] = b.dataset.m!.split(':'); this.cb.fechaCelular(); if (q === 'vai') this.comeca(+n); else if (q === 'larga') this.larga(true); else this.guia(); });
  }
  comeca(n: number) { this.larga(); this.cb.largaDavi(); this.m = new Missao(n); this.entra(); this.cb.aviso(this.m.h.nome, this.m.p.t === 'ir' ? this.m.p.txt : '', 3); }
  larga(avisa = false) { this.fechaCaixa(); if (!this.m) return; const foge = this.m.p?.t === 'foge'; this.m = null; this.alvo.visible = false; if (this.mapa.fixo) this.mapa.limpa(); this.hud(); if (foge) this.cb.policia(0); if (avisa) this.cb.aviso('', 'Missão cancelada', 1.8); }
  private guia() { const a = this.m?.alvo; this.alvo.visible = !!a; if (!a) { if (this.mapa.fixo) this.mapa.limpa(); return; } this.mapa.marca(a, true); assenta(this.alvo, a.x, a.z); }
  /** prepara o passo que acabou de começar */
  private entra() { const m = this.m!; this.volta = this.cb.onde(); this.guia(); const p = m.p; if (p.t === 'fala') { if (p.noite) this.cb.noite(); this.f = 0; this.fala(); } else if (p.t === 'foge') { this.cb.policia(p.nivel); this.cb.aviso('Fuja!', p.txt, 3); } else if (m.i) this.cb.aviso('', p.txt, 3); }
  private denovo() { const m = this.m!; m.zeraPasso(); this.fechaCaixa(); this.cb.policia(0); this.cb.poe(this.volta); this.entra(); }
  private fechaCaixa() { if (!this.falando) return; this.falando = false; this.cb.voz.cala(); this.caixa.classList.add('some'); document.body.classList.remove('conversa'); this.cb.pausa(false); }
  private abreCaixa(q: Quem, txt: string, botoes: string) { const c = this.caixa, g = GENTE[q]; if (!this.falando) { this.falando = true; c.classList.remove('some'); document.body.classList.add('conversa'); this.cb.pausa(true); } c.style.setProperty('--c', g.cor); (c.querySelector('img') as HTMLImageElement).src = this.foto(q); $('#quem').textContent = g.nome; $('#fala').textContent = txt; $('#respostas').innerHTML = botoes; void this.cb.voz.fala(q, txt, c.querySelector('img') as HTMLElement); (c.querySelector('button') as HTMLElement).focus({ preventScroll: true }); }
  private fala() { const p = this.m!.p; if (p.t !== 'fala') return; const [q, t] = p.f[this.f]; this.abreCaixa(q, t, `<button class="forte">${this.f < p.f.length - 1 ? 'Continuar' : 'Vamos'}</button>`); }
  /** próxima fala, ou próximo passo da missão */
  proxima() { const m = this.m; if (!m || !this.falando || m.motivo || m.p.t !== 'fala') return; if (++this.f < m.p.f.length) { this.fala(); return; } const r = m.avanca(); this.fechaCaixa(); if (r === 'fim') this.fim(); else this.entra(); }
  private fim() { const m = this.m!, nova = this.p.d.missoes === m.n, v = nova ? m.h.premio : Math.round(m.h.premio * 0.2); if (nova) this.p.d.missoes++; this.p.ganha(v, 'Missão: ' + m.h.nome); this.p.grava(); this.m = null; this.alvo.visible = false; if (this.mapa.fixo) this.mapa.limpa(); this.hud(); this.cb.moeda(true); this.cb.aviso('Missão completa!', `+ ${reais(v)}${nova && m.n < MISSOES.length - 1 ? '. A próxima está no celular' : ''}`, 5); }
  quadro(dt: number, o: Info) {
    this.t += dt; for (const [q, l] of Object.entries(ONDE) as [Quem, [number, number, number]][]) { const perto = Math.hypot(l[0] - o.x, l[1] - o.z) < 75; let g = this.gente[q]; if (perto && !g) { g = this.gente[q] = makePerson(ROUPA[q], 12); g.root.position.set(l[0], altura(l[0], l[1]), l[1]); g.root.rotation.y = l[2]; this.raiz.add(g.root); void this.cb.voz.carrega(q); } if (g) { g.root.visible = perto; if (perto) { poseWalk(g, 0, 0, false); g.head.rotation.y = THREE.MathUtils.clamp(Math.atan2(Math.sin(Math.atan2(o.x - l[0], o.z - l[1]) - l[2]), Math.cos(Math.atan2(o.x - l[0], o.z - l[1]) - l[2])), -1.1, 1.1); } } }
    const m = this.m; if (!m) return; const e = 1 + Math.sin(this.t * 3.2) * 0.035; this.alvo.scale.set(e, 1, e); const r = m.passo(dt, o); if (r === 'ponto') { this.guia(); this.cb.ponto(); } else if (r === 'passou') { this.cb.ponto(); this.entra(); } else if (r === 'fim') this.fim(); else if (r === 'falhou') this.abreCaixa(m.h.quem, tentaDeNovo(m.motivo), '<button class="forte" data-c="denovo">Tentar de novo</button><button data-c="larga">Desistir</button>'); this.hud();
  }
  private hud() {
    const m = this.m, p = m?.p; let h = ''; if (m && p && p.t !== 'fala') { const s = Math.ceil(m.resta), ex = p.t === 'grau' ? `${m.melhor.toFixed(1).replace('.', ',')} s` : p.t === 'pontos' ? `${Math.round(m.melhor)} de ${p.n}` : p.t === 'circuito' ? `${m.k} de ${p.p.length}` : ''; h = `<b>${p.txt}</b>${ex ? `<span>${ex}</span>` : ''}${s ? `<i class="${s < 11 ? 'pouco' : ''}">${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</i>` : ''}`; }
    if (h !== this.antes) { this.faixa.innerHTML = this.antes = h; this.faixa.classList.toggle('some', !h); }
  }
  /** cartões das missões no celular */
  cartoes() {
    const d = this.p.d.missoes;
    return MISSOES.map((h, n) => { const abre = n <= d, feita = n < d; return `<div class="app missao ${abre ? '' : 'fechada'}" style="--c:${GENTE[h.quem].cor}"><img src="${this.foto(h.quem)}" alt=""><small>${GENTE[h.quem].nome}</small><b>${h.nome}</b><p>${abre ? h.resumo : 'Termine a missão anterior pra liberar.'}</p><strong>${feita ? `Feita. Repetir paga ${reais(h.premio * 0.2)}` : reais(h.premio)}</strong><button data-m="vai:${n}" class="forte" ${abre ? '' : 'disabled'}>${!abre ? 'Bloqueada' : feita ? 'Jogar de novo' : 'Começar'}</button></div>`; }).join('');
  }
  /** retrato do personagem, fotografado do modelo 3D uma vez só */
  foto(q: Quem) {
    if (this.fotos[q]) return this.fotos[q]!; const N = 256, c = new THREE.Scene(), l = new THREE.PerspectiveCamera(17.5, 1, 0.1, 10), p = makePerson(ROUPA[q], 20), k = new THREE.DirectionalLight(0xfff0dc, 3.4), f = new THREE.DirectionalLight(new THREE.Color(GENTE[q].cor), 2.4); poseWalk(p, 0, 0, false); p.root.rotation.y = -0.32; p.root.updateMatrixWorld(true); const cab = p.head.getWorldPosition(new THREE.Vector3()); k.position.set(1.4, 2.6, 2.4); f.position.set(-2, 1.2, -1.4); c.add(p.root, k, f, k.target, new THREE.HemisphereLight(0xfff4e6, 0x6a5040, 1.6)); k.target.position.copy(cab); l.position.set(0, cab.y + 0.03, 1.75); l.lookAt(0, cab.y + 0.02, 0);
    const cv = fotografa(this.ren, c, l, N); p.root.traverse((o: any) => o.geometry?.dispose()); return (this.fotos[q] = cv.toDataURL());
  }
}
