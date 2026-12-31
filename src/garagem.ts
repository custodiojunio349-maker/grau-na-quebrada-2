import * as THREE from 'three';
import { cz, poeRelevo, relevoDesenhado, salpica } from './modelos/relevo';
import { MOTOS, type NomeMoto } from './config/fisica';
import { MODELOS, ORDEM, ORIGINAL, PECAS, ficha, precoPeca, type Categoria, type Pecas } from './config/loja';
import { descarta, fazMoto } from './modelos/garagem3d';
import { carregaMoto, temMoto } from './modelos/arquivos';
import { Batch, bxg, cyl, mtx, pintura, textura } from './modelos/geometria';
import type { Moto3D } from './modelos/moto3d';
import type { Progresso } from './progresso';

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
export const reais = (v: number) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
export type Aba = 'motos' | 'oficina';

/** Tela da garagem e da oficina, com a moto girando num salão só dela. */
export class Garagem {
  aberta = false; private cena = new THREE.Scene(); private lente = new THREE.PerspectiveCamera(34, 1, 0.1, 40); private moto: Moto3D | null = null; private feita = ''; private giro = 0.7; private solta = 0; private usou = false;
  private aba: Aba = 'motos'; private abas: Aba[] = ['motos', 'oficina']; private olha: NomeMoto = 'sabia'; private prova: Pecas = { ...ORIGINAL }; private podeTestar = false; private tela = $('#garagem');
  constructor(private p: Progresso, private cb: { fechou(usou: boolean): void; testa(n: NomeMoto): void; som(entra: boolean): void }) {
    this.salao(); this.tela.addEventListener('click', e => this.clique((e.target as HTMLElement).closest<HTMLElement>('[data-g]')));
    /* arrastar o dedo gira a moto */
    const v = $('#vitrine'); let x = -1; v.addEventListener('pointerdown', e => { x = e.clientX; v.setPointerCapture(e.pointerId); }); v.addEventListener('pointermove', e => { if (x < 0) return; this.giro += (e.clientX - x) * 0.012; x = e.clientX; this.solta = 2.5; }); for (const t of ['pointerup', 'pointercancel']) v.addEventListener(t, () => { x = -1; });
  }
  private salao() {
    const c = this.cena; c.background = new THREE.Color(0x1d1613); c.fog = new THREE.Fog(0x1d1613, 7, 15);
    const chao = textura(256, 256, g => { g.fillStyle = '#6b5f57'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = 80 + Math.random() * 50; g.fillStyle = `rgba(${v},${v * 0.9},${v * 0.82},.35)`; const s = Math.random() * 3; g.fillRect(Math.random() * 256, Math.random() * 256, s, s); } g.strokeStyle = '#4a403a'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256); }); chao.repeat.set(8, 8);
    const rl = relevoDesenhado(256, 256, 1.8, g => { g.fillStyle = cz(128); g.fillRect(0, 0, 256, 256); salpica(g, 2600, .12, 2.4); g.strokeStyle = cz(40); g.lineWidth = 5; g.strokeRect(0, 0, 256, 256); }); rl.repeat.set(8, 8); const piso = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), poeRelevo(new THREE.MeshStandardMaterial({ map: chao, roughness: 0.55, envMapIntensity: 0.4 }), rl)); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; c.add(piso);
    const p = new Batch(); p.add(bxg(14, 5, 0.2), 0x7a3b28, mtx(0, 2.5, -3.6)); p.add(bxg(14, 1.1, 0.24), 0x15403d, mtx(0, 0.55, -3.6)); p.add(bxg(14, 0.06, 0.26), 0xe3b93a, mtx(0, 1.12, -3.6)); p.add(bxg(2.6, 1.3, 0.06), 0x274a86, mtx(1.4, 2.3, -3.46)); for (let i = 0; i < 9; i++) p.add(bxg(0.07, 0.35 + (i % 3) * 0.2, 0.05), [0xb9bec6, 0xd8401a, 0x17181b][i % 3], mtx(0.4 + i * 0.25, 2.3, -3.41));
    for (let k = 0; k < 3; k++) for (let h = 0; h < 4 - k; h++) p.add(new THREE.TorusGeometry(0.3, 0.11, 8, 18).rotateX(Math.PI / 2), 0x17181b, mtx(-2.6 + k * 0.85, 0.12 + h * 0.22, -3)); p.add(cyl(1.55, 1.6, 0.05, 48), 0x33373e, mtx(0, 0.025, 0)); p.add(new THREE.TorusGeometry(1.56, 0.02, 6, 60).rotateX(Math.PI / 2), 0xd8401a, mtx(0, 0.05, 0));
    const m = p.build(pintura); m.receiveShadow = true; c.add(m); const l = new THREE.MeshBasicMaterial({ color: 0xfff0d8, fog: false }); for (const x of [-1.6, 1.6]) { const t = new THREE.Mesh(bxg(2.4, 0.05, 0.12), l); t.position.set(x, 3.5, -3.2); c.add(t); }
    const sol = new THREE.DirectionalLight(0xfff1dc, 3.2); sol.position.set(2.4, 5, 3.4); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 12 }); sol.shadow.bias = -0.0006; const lado = new THREE.DirectionalLight(0xffb27a, 1.1); lado.position.set(-4, 2, -1.5); c.add(sol, lado, new THREE.HemisphereLight(0xfff4e6, 0x5a4638, 1.1));
  }
  /** abas: o que dá pra fazer aqui (na oficina do Gil só peças, na garagem só motos, no começo do jogo as duas) */
  abre(abas: Aba[], podeTestar: boolean, atual: NomeMoto) { this.aberta = true; this.usou = false; this.abas = abas; this.aba = abas[0]; this.podeTestar = podeTestar; this.escolhe(this.aba === 'motos' ? atual : this.p.d.moto); this.tela.classList.remove('some'); document.body.classList.add('na-garagem'); this.pinta(); $('#opcoesG [aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }); $('#saiGaragem').focus({ preventScroll: true }); }
  fecha() { if (!this.aberta) return; this.aberta = false; this.tela.classList.add('some'); document.body.classList.remove('na-garagem'); if (this.moto) { this.cena.remove(this.moto.root); descarta(this.moto); this.moto = null; this.feita = ''; } this.cb.fechou(this.usou); }
  private escolhe(n: NomeMoto) { this.olha = n; this.prova = { ...(this.p.d.motos[n]?.pecas ?? ORIGINAL) }; this.monta(); }
  private monta() { const k = this.olha + JSON.stringify(this.prova); if (k === this.feita) return; const n = this.olha; if (!temMoto(n)) { /* ainda baixando: mostra assim que chegar */ carregaMoto(n).then(() => { if (this.aberta && this.olha === n) this.monta(); }, () => {}); return; } if (this.moto) { this.cena.remove(this.moto.root); descarta(this.moto); } this.feita = k; this.moto = fazMoto(this.olha, this.prova); this.moto.dobra(0); this.moto.root.position.y = 0.05; this.moto.fr.rotation.y = 0.22; this.cena.add(this.moto.root); }
  private clique(b: HTMLElement | null) {
    if (!b || !this.aberta) return; const [q, a, i] = b.dataset.g!.split(':'), n = this.olha, p = this.p;
    if (q === 'sai') { this.fecha(); return; } if (q === 'aba') { this.aba = a as Aba; this.escolhe(this.aba === 'oficina' ? p.d.moto : this.olha); } else if (q === 'moto') this.escolhe(a as NomeMoto); else if (q === 'peca') { this.prova[a as Categoria] = +i; if (a === 'cor') delete this.prova.tinta, delete this.prova.brilho; if (a === 'aro') delete this.prova.tintaAro; this.monta(); }
    else if (q === 'compra') { if (p.compraMoto(n)) { this.usou = true; this.cb.som(false); this.escolhe(n); } } else if (q === 'usa') { p.usa(n); this.usou = true; this.fecha(); return; } else if (q === 'testa') { this.fecha(); this.cb.testa(n); return; }
    else if (q === 'poe') { const pago = p.conta(n, this.prova) > 0; if (p.poePecas(n, this.prova)) { this.usou = true; if (pago) this.cb.som(false); } } else if (q === 'desfaz') this.escolhe(n);
    const lista = $('#opcoesG'), y = lista.scrollTop; this.pinta(); lista.scrollTop = y;
  }
  private pinta() {
    const { p, olha: n } = this, m = MOTOS[n], tem = p.tem(n), f = ficha(n, this.prova), g = p.d.dinheiro; $('#dinheiroG').textContent = reais(g); $('#abasG').innerHTML = this.abas.length > 1 ? this.abas.map(a => `<button data-g="aba:${a}" aria-pressed="${a === this.aba}">${a === 'motos' ? 'Motos' : 'Oficina'}</button>`).join('') : `<h2>${this.aba === 'motos' ? 'Garagem do Nando' : 'Oficina do Gil'}</h2>`;
    $('#fichaG').innerHTML = `<h3>${m.nome}</h3><p>${MODELOS[n].frase}</p>${([['Final', f.final, Math.round(f.kmh / 5) * 5 + ' km/h'], ['Arrancada', f.arrancada, ''], ['Leveza', f.leveza, '']] as const).map(([t, v, x]) => `<div class="barra"><span>${t}</span><i><b style="width:${(v * 100).toFixed(0)}%"></b></i><small>${x}</small></div>`).join('')}`;
    const botao = (a: string, t: string, forte = true, desliga = false) => `<button data-g="${a}" class="${forte ? 'forte' : ''}" ${desliga ? 'disabled' : ''}>${t}</button>`;
    if (this.aba === 'motos') {
      $('#opcoesG').innerHTML = ORDEM.map(k => `<button class="linhaMoto" data-g="moto:${k}" aria-pressed="${k === n}"><b>${MOTOS[k].nome}</b><span>${p.d.moto === k ? 'Em uso' : p.tem(k) ? 'Sua' : reais(MODELOS[k].preco)}</span></button>`).join('');
      const preco = MODELOS[n].preco, falta = preco - g; $('#botoesG').innerHTML = (tem ? botao('usa', 'Usar esta moto') : falta > 0 ? botao('compra', `Faltam ${reais(falta)}`, true, true) : botao('compra', `Comprar por ${reais(preco)}`)) + (!tem && this.podeTestar ? botao('testa', 'Testar', false) : '');
    } else {
      $('#opcoesG').innerHTML = PECAS.map(c => `<section><h4>${c.nome}: ${c.itens[this.prova[c.chave]].nome}</h4>${c.dica ? `<p>${c.dica}</p>` : ''}<div class="${c.itens[1].cor !== undefined ? 'tintas' : 'pecas'}">${c.itens.map((it, i) => { const minha = p.temPeca(n, c.chave, i), pr = minha ? (p.atual.pecas[c.chave] === i ? 'Na moto' : i ? 'Sua' : 'Grátis') : reais(precoPeca(n, c.chave, i)), on = this.prova[c.chave] === i && !(c.chave === 'cor' && this.prova.tinta !== undefined) && !(c.chave === 'aro' && this.prova.tintaAro !== undefined); return c.itens[1].cor !== undefined ? `<button data-g="peca:${c.chave}:${i}" aria-pressed="${on}" aria-label="${c.nome} ${it.nome}, ${pr}" style="--c:#${((it.cor ?? (c.chave === 'cor' ? MODELOS[n].cor : 0x8b9098)) as number).toString(16).padStart(6, '0')}"><i>${i ? '' : 'O'}</i><small>${pr}</small></button>` : `<button data-g="peca:${c.chave}:${i}" aria-pressed="${on}"><b>${it.nome}</b><small>${pr}</small></button>`; }).join('')}</div></section>`).join('');
      const conta = p.conta(n, this.prova), igual = PECAS.every(c => p.atual.pecas[c.chave] === this.prova[c.chave]) && p.atual.pecas.tinta === this.prova.tinta && p.atual.pecas.tintaAro === this.prova.tintaAro; $('#botoesG').innerHTML = igual ? botao('sai', 'Pronto') : (conta > g ? botao('poe', `Faltam ${reais(conta - g)}`, true, true) : botao('poe', conta ? `Colocar por ${reais(conta)}` : 'Colocar na moto')) + botao('desfaz', 'Desfazer', false);
    }
  }
  quadro(dt: number, ren: THREE.WebGLRenderer, reflexo: THREE.Texture | null) {
    if ((this.solta -= dt) < 0) this.giro += dt * 0.35; if (this.moto) this.moto.root.rotation.y = this.giro; this.cena.environment = reflexo; const L = innerWidth, A = innerHeight, l = this.lente; l.aspect = L / A; l.position.set(0, 1.25, 4.5); l.lookAt(0, 0.62, 0);
    /* a moto fica no meio do espaço que sobra à esquerda do painel */ l.setViewOffset(L, A, Math.min(400, L * 0.5) / 2, A * -0.02, L, A); l.updateProjectionMatrix(); const e = ren.toneMappingExposure; ren.toneMappingExposure = 0.8; ren.shadowMap.needsUpdate = true; ren.render(this.cena, l); ren.toneMappingExposure = e;
  }
}
