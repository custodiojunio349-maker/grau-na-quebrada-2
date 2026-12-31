import * as THREE from 'three';
import { ligaRelevo } from './modelos/relevo';
import { FISICA as F, MOTOS, type NomeMoto } from './config/fisica';
import { METROS_POR_TANQUE, ORDEM, ORIGINAL, SOM_ESCAPE, forcaDas, visualDe, type Pecas } from './config/loja';
import { AFUNDA_D, AFUNDA_T, Moto, type Chao } from './fisica/moto';
import { V, limita, mistura } from './modelos/geometria';
import { WB } from './modelos/moto3d';
import { MODO, alivia, descarta, fazMoto } from './modelos/garagem3d';
import { carregaMoto, temMoto } from './modelos/arquivos';
import { carregaCarros, temCarros } from './modelos/carros3d';
import { fazCarga } from './modelos/carga';
import { Progresso } from './progresso';
import { Pontos } from './pontos';
import { Garagem, reais, type Aba } from './garagem';
import { Vila } from './vila';
import { TRABALHOS, type Tipo } from './trabalhos';
import { MULTA, Policia } from './policia';
import { DesenhoDasViaturas } from './mundo/cidade/viatura';
import { olho as visao, pertoPrimeiro } from './mundo/longe';
import { Davi } from './davi';
import { Contatos } from './modelos/contato';
import type { Balcao } from './falas';
import { ONDE, Contador } from './historia';
import { Voz } from './som/voz';
import { figurinhaDoGrau } from './modelos/retrato';
import { Crime, type Solta } from './crime';
import { Armas, type Tiro } from './armas';
import { Comercio } from './comercio';
import { ARMAS, CARROS, FERRAMENTAS, LISTA_A, LISTA_F } from './roubo';
import { Volante } from './volante';
import { FACCOES } from './faccoes';
import { bateNoCarro, type Carro } from './mundo/cidade/transito';
import { NIVEIS } from './mundo/cidade/carros';
import { PILOTOS } from './mundo/cidade/motoqueiros';
import { Celular, PRECO_GUINCHO } from './celular';
import { Admin, semPoder, souDono, type Poderes } from './admin';
import { makePerson, passada, poseRide, poseWalk } from './modelos/pessoa';
import { Boneco } from './modelos/boneco';
import { criaPista } from './mundo/pista';
import type { Batida, Jogador, Modo, Mundo } from './mundo/mundo';
import { FAVELAS, favelaEm, AVENIDA, ELEVADOR, LESTE, bairro, linha, naRua, foraDaRua } from './mundo/cidade/tracado';
import { criaCidade, type Cidade } from './mundo/cidade/cidade';
import { Ceu, Chuva } from './mundo/ceu';
import { Mapa } from './mapa';
import { clima } from './mundo/solo';
import { Efeitos } from './efeitos';
import { Som } from './som/motor';
import { Controles } from './controles';
import { Camera, MODOS, type Alvo } from './camera';
import { Aula } from './aula';
import { confereCodigo, jaLiberado } from './codigo';
import { FRASES, NO_SITE, Online, chuvaDeTodos, horaDeTodos, type Ficha3 } from './online';
import { Visitas } from './visitas';
import { EditorDaTela, modeloDe } from './tela';
import { FOV, OPCOES, QUALIDADE, SENSIBILIDADE, VOLUME, VOLUME_MUSICA, carrega, guarda } from './ajustes';

/** Liga o jogo inteiro. Só é chamada depois que a sua moto terminou de baixar (veja inicio.ts). */
export function liga() {

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
const RAD = Math.PI / 180, suaviza = (k: number, dt: number) => 1 - Math.exp(-k * dt), volta = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const aj = carrega(), prog = new Progresso(), pontos = new Pontos();

/* ---------- cena ---------- */
const tela = $('#tela'), ren = new THREE.WebGLRenderer({ canvas: tela as unknown as HTMLCanvasElement, antialias: !(aj.qualidade === 'leve' && devicePixelRatio > 1.5), powerPreference: 'high-performance' }); /* no jogo publicado, não gasta tempo conferindo cada shader */ ren.debug.checkShaderErrors = !import.meta.env.PROD || import.meta.env.MODE === 'teste';
ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 0.92; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.BasicShadowMap; pertoPrimeiro(ren);
const cena = new THREE.Scene(), lente = new THREE.PerspectiveCamera(58, 1, 0.08, 1400), ceu = new Ceu(cena, ren), chuva = new Chuva(cena);
const mundos: { pista: Mundo; cidade?: Cidade } = { pista: criaPista() }; let mundo: Mundo = mundos.pista, mapa: Mapa | null = null; cena.add(mundo.raiz);
const chao: Chao = { altura: (x, z) => mundo.chao.altura(x, z), aderencia: (x, z) => mundo.chao.aderencia(x, z) }, empurra = (x: number, z: number, r: number, y?: number): Batida | null => {
  const b = mundo.empurra(x, z, r, y); if (b || mundo.id !== 'cidade' && !soltas.length) return b; if (mundo.id === 'cidade' && policia) { const k = policia.bate(x, z, r); if (k && (y ?? 0) < chao.altura(x, z) + 1.7) return { dx: k.dx, dz: k.dz, vx: k.vx, vz: k.vz, motivo: 'Bateu na viatura' }; }
  if (mundo.id === 'cidade') { const k = volante.bate(x, z, r); if (k && (y ?? 0) < chao.altura(x, z) + 1.6) return { dx: k.dx, dz: k.dz, vx: 0, vz: 0, motivo: 'Bateu no carro parado' }; }
  for (const m of soltas) for (const k of [-0.65, 0, 0.65]) { const dx = x - m.x - Math.sin(m.rumo) * k, dz = z - m.z - Math.cos(m.rumo) * k, d = Math.hypot(dx, dz), f = r + 0.22; if (d < f && d > 0.001 && (y ?? 0) < chao.altura(x, z) + 1.2) return { dx: (dx / d) * (f - d), dz: (dz / d) * (f - d), vx: 0, vz: 0, motivo: 'Bateu na moto parada' }; } return null;
};
let crime: Crime | null = null, loja: Comercio | null = null, tiros = 0, mirando = 0, dicaRoubo = 0;
/** motos paradas no mundo: do painel do dono, da rua, e a sua quando você sobe em outra */
let soltas: Solta[] = [], policia: Policia | null = null, viaturas: DesenhoDasViaturas | null = null, historia: Contador | null = null, davi: Davi | null = null, admin: Admin | null = null; let poder: Poderes = semPoder()
let nitidez = 1.5, maxNitidez = 1.5, tetoNitidez = 9, folgado = 0; /** ronco da moto atual, e se quem está tocando é o motor de carro */ let roncaMoto = () => {}, roncoDeCarro = false;
const ajusta = () => { ren.setPixelRatio(nitidez); ren.setSize(innerWidth, innerHeight, false); lente.aspect = innerWidth / innerHeight; lente.updateProjectionMatrix(); }; addEventListener('resize', ajusta);

const moto = new Moto(chao), nando = makePerson(), boneco = new Boneco(nando, chao), efe = new Efeitos(cena), som = new Som(), voz = new Voz(som), camera = new Camera(lente, chao.altura, tela);
/** moto em uso: a do progresso ou uma emprestada pra testar na pista */
let emprestada: { nome: NomeMoto; pecas: Pecas; roubada?: boolean } | null = null; const qual = () => emprestada?.nome ?? prog.d.moto, pecasAgora = () => emprestada?.pecas ?? prog.atual.pecas, chave = () => qual() + JSON.stringify(pecasAgora()) + MODO.leve;
let feita = chave(), m3 = fazMoto(qual(), pecasAgora()); regula(); function regula() { const n = qual(), p = pecasAgora(), M = MOTOS[n], e = SOM_ESCAPE[p.escape]; moto.modelo = M; moto.forca = forcaDas(p) * (poder.forca[n] ?? 1); moto.velocidade = poder.vel[n] ?? 1; moto.grude = poder.grude ? 1.7 : 1; (F as { gravidade: number }).gravidade = poder.lua ? 3.2 : 9.8; moto.marcha = 1; moto.rpm = M.motor.marchaLenta; roncaMoto = () => som.motor(M.som, M.tom, M.volume * e.volume, e.agudo, e.estalo); if (!roncoDeCarro) roncaMoto(); }
cena.add(m3.root); m3.body.add(nando.root);
/* farol: só acende de noite */
const farol = new THREE.SpotLight(0xfff0d0, 0, 60, 0.5, 0.7, 1.4); m3.root.add(farol, farol.target); farol.position.set(0, 1, 0.75); farol.target.position.set(0, 0.1, 9);
const DESCANSO = -0.17;
/** põe no lugar o desenho da moto escolhida, com as peças da oficina */
function poeMoto() {
  if (!temMoto(qual())) { /* ainda baixando: troca assim que chegar */ const n = qual(); carregaMoto(n).then(() => { if (qual() === n) poeMoto(); }, () => aviso('A internet falhou', 'Essa moto ainda não baixou', 3)); return; }
  if (chave() !== feita) { feita = chave(); const a = m3, b = fazMoto(qual(), pecasAgora()); b.root.position.copy(a.root.position); b.root.rotation.copy(a.root.rotation); b.body.position.copy(a.body.position); b.body.rotation.copy(a.body.rotation); if (nando.root.parent === a.body) b.body.add(nando.root); b.root.add(farol, farol.target); if (carga?.parent === a.body) { b.body.add(carga); carga.position.copy(b.carga); } cena.remove(a.root); descarta(a); cena.add(b.root); m3 = b; m3.dobra(fase === 'ape' && tombo.rola === DESCANSO ? 0 : 1); }
  regula(); $('#resumo').textContent = `${MOTOS[qual()].nome}, ${reais(prog.d.dinheiro)}`;
}
let carga: THREE.Object3D | null = null;
function poeCarga(t: Tipo | null) { carga?.removeFromParent(); if (carga) descarta({ root: carga } as any); carga = t && fazCarga(t); moto.carga = t ? TRABALHOS[t].peso : 0; if (!carga) return; if (t === 'entrega') nando.torso.add(carga); else { m3.body.add(carga); carga.position.copy(m3.carga); } }
/** inicio, pilotando, caído, levantando do chão, a pé, subindo na moto, descendo da moto */
type Fase = 'inicio' | 'pilota' | 'caiu' | 'levanta' | 'ape' | 'sobe' | 'desce' | 'carro'; let fase: Fase = 'inicio', tFase = 0, t = 0, resto = 0, pausado = false;
const tombo = { v: 0, rola: 0, gira: 0, lado: 1, ang: 0 }, ape = { x: 0, z: 0, rumo: 0, passo: 0, v: 0, y: 0, auto: false, conta: 0, preso: 0 }; let pe = 0, ladoPe = 1, guidao = 0, solto = 0, ladoSobe = 1;

const ctl = new Controles($('#botoes'), () => fase !== 'inicio' && !pausado), entrada = ctl.entrada; ctl.freioDesliga = () => !(moto.controle && fase === 'pilota' && moto.ang > .2);
/** carros roubados: o que você dirige e os que largou */
const volante = new Volante();
const vaiPara = (f: Fase) => { if (f !== 'carro' && fase === 'carro') { volante.sai(); nando.root.visible = true; } fase = f; tFase = 0; $('#hud').classList.toggle('no-carro', f === 'carro'); $('#hud').classList.toggle('a-pe', f === 'ape' || f === 'sobe' || f === 'levanta'); };
function monta() { m3.body.add(nando.root); nando.root.position.set(0, 0, 0); nando.root.rotation.set(0, 0, 0); m3.dobra(1); }
function naFisica() { return V(moto.x, moto.y + 0.25, moto.z); }
function reinicia() { reiniciaEm(mundo.inicio); mundo.arruma(); }
function reiniciaEm(p: { x: number; z: number; rumo: number }) { ctl.soltaGrau(); moto.posiciona(p.x, p.z, p.rumo); monta(); m3.root.rotation.set(0, p.rumo, 0); vaiPara('pilota'); resto = pe = 0; fimManobra(); aviso(); camera.zera(p.rumo, naFisica()); }
/** botão Voltar: na pista é a largada; na cidade é a rua mais perto, na mão certa e longe dos carros */
function volta1() {
  if (mundo.id === 'pista' || fase === 'inicio') { reinicia(); return; } const j = jogador(), fv = favelaEm(j.x, j.z); if (fv) { /* na favela volta pra rua que sobe */ const k = limita(fv.naRua(j.x, j.z), 8, fv.rua.length - 9); for (let d = 0; d < 60; d += 3) for (const q of [k - d, k + d]) { const r = fv.rua[q]; if (!r || empurra(r.x, r.z, 1)) continue; reiniciaEm({ x: r.x, z: r.z, rumo: r.rumo + (Math.cos(r.rumo - j.rumo) >= 0 ? 0 : Math.PI) }); return; } } const p = naRua(j.x, j.z), frente = p.sobe ? Math.cos(j.rumo) >= 0 : Math.sin(j.rumo) >= 0, s = frente ? 1 : -1;
  for (let k = 0; k < 24; k++) { const d = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 6, o = !p.sobe && linha(p.z) === AVENIDA ? 4.6 : 1.95, x = p.sobe ? p.x - o * s : limita(p.x + d, -236, LESTE - 4), z = p.sobe ? limita(p.z + d, -236, 236) : p.z + o * s; if (mundos.cidade!.transito.carros.some(c => Math.hypot(c.x - x, c.z - z) < 8) || foraDaRua(x, z) > 0 || empurra(x, z, 1)) continue; reiniciaEm({ x, z, rumo: p.sobe ? (frente ? 0 : Math.PI) : (s * Math.PI) / 2 }); return; } reinicia();
}

/* ---------- desenha a moto a partir da física ---------- */
const WM = F.moto, meio = WM.eixoTraseiro - WB; // distância do centro de peso ao meio do desenho
function desenhaMoto(dt: number) {
  const s = Math.sin(moto.ang), c = Math.cos(moto.ang), H = WM.alturaPeso; /* origem do desenho = chão no meio das rodas */
  const X = -meio * c + H * s, Y = -meio * s - H * c, cT = moto.molaT - AFUNDA_T, cD = moto.molaD - AFUNDA_D, sobe = moto.pesoT > 0 ? cT * (1 - c * c) : 0, base = chao.altura(moto.x, moto.z);
  m3.root.position.set(moto.x + Math.sin(moto.rumo) * X, base, moto.z + Math.cos(moto.rumo) * X); m3.root.rotation.set(0, moto.rumo, moto.inclina); m3.body.position.set(0, moto.y + Y + sobe - base, 0); m3.body.rotation.x = -moto.ang;
  m3.rw.position.y = m3.r + cT * c; m3.balanca.rotation.x = -(cT * c) / 0.6; m3.garfo.position.y = limita(cD, -AFUNDA_D, 0.2);
  guidao = mistura(guidao, moto.desliza ? limita(-moto.deriva * 0.8, -0.55, 0.55) /* contraesterço */ : -entrada.dir * mistura(0.42, 0.06, limita(moto.v / 14, 0, 1)), suaviza(10, dt)); m3.fr.rotation.y = guidao; m3.rw.rotation.x += (moto.rodaT / m3.r) * dt; m3.fw.rotation.x += ((moto.frenteNoAr ? moto.v * 0.6 : entrada.freioD && moto.v < 1 ? 0 : moto.v) / 0.36) * dt;
  const f = entrada.freioT || entrada.freioD || (entrada.disco && !moto.re); m3.tg.scale.set(f ? 0.75 : 0.3, f ? 0.45 : 0.2, 1);
}
/* ponto de contato do pneu traseiro no mundo */
const contato = () => { const X = -WM.eixoTraseiro * Math.cos(moto.ang) + (WM.alturaPeso - WM.raioRoda) * Math.sin(moto.ang), x = moto.x + Math.sin(moto.rumo) * X, z = moto.z + Math.cos(moto.rumo) * X; return { x, y: chao.altura(x, z), z }; };
function posePiloto(treme = 0) { poseRide(nando, m3, { ang: moto.ang, corpo: moto.corpo, guidao, pe, ladoPe, treme, curva: limita(moto.inclina / 0.7, -1, 1), vento: moto.ang > 0.2 ? 0 : limita((moto.v - 15) / 16, 0, 1), ar: solto }); }

/* ---------- manobras ---------- */
let tAviso = 0, tAr = 0, tGanho = 0; const elM = $('#manobra'), elG = $('#ganho'), num = (v: number) => v.toFixed(1).replace('.', ',');
function qualManobra() { if (tAr > 0.3) return 'Salto'; if (moto.noAr) return ''; if (moto.ang > 0.3 && moto.frenteNoAr) return 'Grau'; if (moto.ang < -0.17 && moto.pesoT <= 0) return 'RL'; if (moto.desliza && Math.abs(moto.deriva) > 0.2 && moto.v > 3) return 'Derrapada'; if (moto.patina && moto.rodaT > moto.v + 3 && moto.v < 3) return Math.abs(moto.guina) > 1.2 ? 'Zerinho' : 'Borrachão'; return ''; }
function mostraGanho(txt: string, ruim = false) { elG.textContent = txt; elG.classList.toggle('ruim', ruim); elG.classList.add('vai'); tGanho = 2.2; }
function recebe(r: ReturnType<Pontos['fecha']>) { if (!r) return; prog.d.pontos += r.pontos; prog.ganha(r.dinheiro, 'Manobras'); if (r.pontos > prog.d.recorde.sequencia) prog.d.recorde.sequencia = r.pontos; mostraGanho(`+${r.pontos.toLocaleString('pt-BR')} pontos${r.dinheiro ? `, ${reais(r.dinheiro)}` : ''}`); if (r.dinheiro) som.moeda(); }
/** fecha a sequência e entrega os pontos */
function fimManobra() { recebe(pontos.fecha()); elM.style.opacity = '0'; tAr = 0; }
function contaManobra(dt: number) {
  tAr = moto.noAr ? tAr + dt : 0; const r = pontos.passo(dt, { nome: qualManobra(), v: moto.v, guina: moto.guina, pe: moto.peNoChao }), m = pontos.man; if (r) recebe(r); if (m?.nome === 'Grau' && m.t > prog.d.recorde.grau) { prog.d.recorde.grau = m.t; prog.mudou(); }
  elM.style.opacity = m ? (m.t > 0.25 ? '1' : '0') : pontos.combo ? '.75' : '0'; if (m) { poe('mn', elM.children[0], m.nome + (m.nome === 'Grau' && moto.peNoChao ? ' com pé no chão' : '')); poe('md', elM.children[1], num(m.t) + ' s, ' + (m.nome === 'Zerinho' ? num(m.r / 6.283) + ' voltas' : Math.round(m.d) + ' m')); }
  if (pontos.ativo) poe('mp', elM.children[2], pontos.total.toLocaleString('pt-BR') + ' pontos' + (pontos.combo > 1 ? '  ×' + Math.min(5, pontos.combo) : ''));
}
function aviso(a = '', b = '', dura = 2.4) { const e = $('#aviso'); e.classList.toggle('some', !a && !b); e.children[0].textContent = a; e.children[1].textContent = b; tAviso = dura; }

/* ---------- queda ---------- */
function cai(motivo: string) {
  ctl.soltaGrau(); vaiPara('caiu'); const perdeu = pontos.perde(); if (perdeu > 20) mostraGanho(`Perdeu ${perdeu.toLocaleString('pt-BR')} pontos`, true); vila?.caiu(); fimManobra(); const s = Math.sin(moto.rumo), c = Math.cos(moto.rumo), tras = moto.ang > 1; m3.root.updateMatrixWorld(true); boneco.solta(s * moto.v * 0.95 - c * moto.lateral, (tras ? 0.4 : 1.6) + moto.v * 0.05, c * moto.v * 0.95 + s * moto.lateral, tras ? -2.4 : 3.2); cena.add(nando.root);
  Object.assign(tombo, { v: moto.v, rola: moto.inclina, gira: (Math.random() - 0.5) * Math.min(5, moto.v * 0.4), lado: moto.inclina ? Math.sign(moto.inclina) : Math.random() < 0.5 ? 1 : -1, ang: moto.ang }); camera.bate(0.5); som.batida(.45 + Math.min(.55, Math.abs(moto.v) / 26)); if (aj.vibra === 'sim') navigator.vibrate?.([90, 40, 140]); aviso('Caiu!', motivo);
}
function motoCaida(dt: number) {
  tombo.v *= Math.exp(-0.9 * dt); tombo.v = Math.max(0, tombo.v - 4.5 * dt); tombo.gira *= Math.exp(-1.4 * dt); tombo.ang *= Math.exp(-5 * dt); tombo.rola += (1.38 * tombo.lado - tombo.rola) * suaviza(7, dt); const s = Math.sin(moto.rumo), c = Math.cos(moto.rumo);
  /* em passinhos, pra não atravessar parede quando vem muito rápido */ const passos = Math.max(1, Math.ceil(tombo.v * dt / 0.35)); for (let k = 0; k < passos; k++) { moto.x += s * tombo.v * dt / passos; moto.z += c * tombo.v * dt / passos; const b = empurra(moto.x, moto.z, 0.55); if (b) { moto.x += b.dx; moto.z += b.dz; const l = Math.hypot(b.dx, b.dz) || 1, n = (s * b.dx + c * b.dz) / l; if (n < 0 && tombo.v > 0) { if (tombo.v * -n > 2) { som.pancada(0.4, 400, 0.15); tombo.gira += (Math.random() - 0.5) * tombo.v; } tombo.v *= 1 + n * 0.9; } } } m3.root.rotation.y += tombo.gira * dt; m3.root.rotation.z = tombo.rola; m3.root.position.set(moto.x, chao.altura(moto.x, moto.z) + 0.1 * Math.abs(Math.sin(tombo.rola)), moto.z); m3.body.rotation.x = -tombo.ang; m3.body.position.set(0, Math.max(0, Math.sin(tombo.ang)) * 0.55, 0); m3.rw.rotation.x += 14 * dt * Math.exp(-tFase);
  if (tombo.v > 1.5 && Math.random() < dt * 60) efe.faisca(moto.x, m3.root.position.y, moto.z);
}

/* ---------- lateral e fundo da rampa são sólidos ---------- */
const altRodas = (x: number, z: number, r: number) => [WM.eixoDianteiro, 0, -WM.eixoTraseiro].map(d => chao.altura(x + Math.sin(r) * d, z + Math.cos(r) * d));
const degrau = (x: number, z: number, r: number) => { const h = altRodas(x, z, r); return Math.max(Math.abs(h[0] - h[1]), Math.abs(h[1] - h[2])); };
function desentala() { if (mundo.id === 'pista') for (let i = 0; i < 60 && degrau(moto.x, moto.z, moto.rumo) > 0.35; i++) moto.x += moto.x < 0 ? 0.2 : -0.2; }

/* ---------- a pé: descer, andar, correr e subir ---------- */
/** ponto ao lado da moto (1 = esquerda, onde fica o descanso) */
const aoLado = (lado: number, d = 0.72) => { const r = m3.root.rotation.y; return { x: moto.x + Math.cos(r) * d * lado, z: moto.z - Math.sin(r) * d * lado }; };
const longe = () => Math.hypot(moto.x - ape.x, moto.z - ape.z);
function poeNoChao(dt: number) { const y = chao.altura(ape.x, ape.z); ape.y = dt ? mistura(ape.y, y, suaviza(18, dt)) : y; nando.root.rotation.order = 'XYZ'; nando.root.position.set(ape.x, ape.y, ape.z); nando.root.rotation.set(0, ape.rumo, 0); }
const tapado = (lado: number) => { const p = aoLado(lado); return !!empurra(p.x, p.z, 0.25); }, ladoLivre = () => (tapado(1) && !tapado(-1) ? -1 : 1);
function desce() {
  if (Math.abs(moto.v) > 2.5 || moto.noAr || moto.ang > 0.4) { aviso('', 'Pare a moto pra descer', 1.6); return; }
  moto.v = moto.rodaT = moto.lateral = 0; fimManobra(); ladoSobe = ladoLivre(); const p = aoLado(ladoSobe); Object.assign(ape, { x: p.x, z: p.z, rumo: moto.rumo, passo: 0, v: 0, auto: false }); m3.root.updateMatrixWorld(true);
  boneco.preparaTroca(() => { cena.add(nando.root); poeNoChao(0); poseWalk(nando, 0, 0, false); }); vaiPara('desce'); ctl.solta(); som.pancada(0.08, 900, 0.08);
}
function comecaASubir() {
  moto.rumo = m3.root.rotation.y; desentala(); /* tira a moto da parede e vira pro lado com mais espaço */
  for (let i = 0; i < 4; i++) for (const k of [0.75, 0, -0.75]) { const b = empurra(moto.x + Math.sin(moto.rumo) * k, moto.z + Math.cos(moto.rumo) * k, 0.45); if (b) { moto.x += b.dx; moto.z += b.dz; } }
  const espaco = (r: number) => [1, 1.8, 2.6, 3.4, 4.5].filter(d => !empurra(moto.x + Math.sin(r) * d, moto.z + Math.cos(r) * d, 0.45)).length + (empurra(moto.x - Math.sin(r) * 0.8, moto.z - Math.cos(r) * 0.8, 0.4) ? -2 : 0); if (espaco(moto.rumo) < 5) { let m = -9, melhor = moto.rumo; for (let k = 0; k < 16; k++) { const r = moto.rumo + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * (Math.PI / 8), e = espaco(r); if (e > m) { m = e; melhor = r; } } moto.rumo = melhor; }
  moto.posiciona(moto.x, moto.z, moto.rumo); guidao = solto = 0; pe = 1; desenhaMoto(0); m3.root.updateMatrixWorld(true); boneco.preparaTroca(() => { monta(); posePiloto(); }); cena.add(nando.root); vaiPara('sobe');
}
let viraApe = 0;
function aPe(dt: number) {
  const q = ctl.andar, quer = Math.hypot(q.x, q.y); if (quer > 0.1) ape.auto = false; let alvoV = 0, rumo = ape.rumo; const p = aoLado(ladoSobe);
  ape.conta = ape.auto ? ape.conta + dt : 0; if (!ape.auto) ape.preso = 0; if (ape.conta > 10 + longe() / 3) { ape.x = p.x; ape.z = p.z; ape.conta = 0; } /* segurança: nunca fica preso no caminho */
  const dx = p.x - ape.x, dz = p.z - ape.z, d = Math.hypot(dx, dz);
  if (tombo.rola !== DESCANSO && (ape.auto ? d < 0.5 : false)) { tombo.rola = mistura(tombo.rola, DESCANSO, suaviza(6, dt)); if (Math.abs(tombo.rola - DESCANSO) < 0.04) tombo.rola = DESCANSO; m3.dobra(0); m3.root.position.y = chao.altura(moto.x, moto.z); }
  m3.root.rotation.z = tombo.rola;
  if (ape.auto) { if (d > 0.14) { rumo = Math.atan2(dx, dz); alvoV = Math.min(4.6, 1.2 + d * 1.4); } else { rumo = m3.root.rotation.y; if (tombo.rola === DESCANSO) { comecaASubir(); return; } } } else if (quer > 0.1) { rumo = camera.olhar + Math.atan2(-q.x, q.y); alvoV = q.corre ? 5.4 : 2.2 * Math.max(0.4, quer); }
  ape.v = mistura(ape.v, alvoV, suaviza(alvoV > ape.v ? 7 : 11, dt)); const giraA = volta(rumo - ape.rumo) * suaviza(11, dt); ape.rumo += giraA; viraApe = mistura(viraApe, limita(giraA / Math.max(dt, .001) / 4, -1, 1), suaviza(7, dt)); const passoV = Math.min(ape.v * dt, ape.auto ? d : 9), r = ape.auto && d > 0.02 ? Math.atan2(dx, dz) : ape.rumo; let nx = ape.x + Math.sin(r) * passoV, nz = ape.z + Math.cos(r) * passoV;
  if (!ape.auto && chao.altura(nx, nz) - chao.altura(ape.x, ape.z) > 0.32) { nx = ape.x; nz = ape.z; }
  /* não atravessa a moto: empurra pra fora de três círculos ao longo dela */
  if (!ape.auto) for (const k of [-0.65, 0, 0.65]) { const cx = moto.x + Math.sin(m3.root.rotation.y) * k, cz = moto.z + Math.cos(m3.root.rotation.y) * k, ex = nx - cx, ez = nz - cz, e = Math.hypot(ex, ez); if (e < 0.5 && e > 0.001) { nx = cx + (ex / e) * 0.5; nz = cz + (ez / e) * 0.5; } }
  if (ape.preso < 0.8) for (let i = 0; i < 2; i++) { const b = empurra(nx, nz, 0.3, ape.y + 0.5); if (b) { nx += b.dx; nz += b.dz; } } if (ape.auto && d > 0.2 && Math.hypot(p.x - nx, p.z - nz) > d - 0.35 * passoV) ape.preso += dt; /* parede no caminho da moto: passa por ela em vez de ficar preso */
  ape.x = nx; ape.z = nz; const antes = ape.passo; ape.passo += ape.v * dt * passada(ape.v); if (ape.v > 0.6 && Math.floor(antes / Math.PI) !== Math.floor(ape.passo / Math.PI)) som.passo(ape.v > 3, chao.aderencia(ape.x, ape.z) < 1);
  const f = crime?.faz; if (f) { ape.rumo += volta(Math.atan2(f.v.x - ape.x, f.v.z - ape.z) - ape.rumo) * suaviza(10, dt); } else if ((mirando = Math.max(0, mirando - dt)) > 0) ape.rumo = nando.root.rotation.y;
  poeNoChao(dt); poseWalk(nando, f && !f.assalto ? t : ape.passo, ape.v, false, f && !f.assalto && ape.v < 0.4 ? 3 : f?.assalto && !prog.d.arma ? 1 : prog.d.arma ? (prog.d.arma === 'pistola' ? 1 : 2) : 0, viraApe);
}
const soltaPerto = () => { let m: Solta | null = null, d = 2.4; for (const s of soltas) { const q = Math.hypot(s.x - ape.x, s.z - ape.z); if (s.mundo === mundo.id && !s.vaga && q < d) { d = q; m = s; } } return m && d < longe() ? m : null; };
/** deixa a moto de agora parada e passa a usar a que estava solta */
function trocaCom(s: Solta) {
  const velha: Solta = { m: m3, nome: qual(), pecas: pecasAgora(), minha: !emprestada, roubada: emprestada?.roubada, x: moto.x, z: moto.z, rumo: m3.root.rotation.y, mundo: mundo.id }; estaciona(velha); soltas = soltas.filter(q => q !== s); soltas.push(velha); m3 = s.m; m3.root.add(farol, farol.target); if (carga && carga.parent !== nando.torso) { m3.body.add(carga); carga.position.copy(m3.carga); }
  emprestada = s.minha ? null : { nome: s.nome, pecas: s.pecas, roubada: s.roubada }; feita = chave(); moto.x = s.x; moto.z = s.z; moto.rumo = s.rumo; tombo.rola = DESCANSO; regula(); prog.mudou(); arrumaSoltas();
}
function estaciona(s: Solta) { s.m.dobra(0); const S = Math.sin(s.rumo) * .7, C = Math.cos(s.rumo) * .7, hf = chao.altura(s.x + S, s.z + C), ht = chao.altura(s.x - S, s.z - C); /* acompanha a ladeira */ s.m.root.position.set(s.x, (hf + ht) / 2, s.z); s.m.root.rotation.set(-Math.atan2(hf - ht, 1.4), s.rumo, DESCANSO); s.m.body.position.set(0, 0, 0); s.m.body.rotation.x = 0; s.m.fr.rotation.y = 0.25; s.m.tg.visible = false; }
function arrumaSoltas() { for (const s of soltas) s.m.root.visible = s.mundo === mundo.id; m3.tg.visible = true; if (mundos.cidade) mundos.cidade.soltos = soltas.filter(s => s.mundo === 'cidade').map(s => ({ x: s.x, z: s.z, r: 0.6 })); }
function tiraSoltas(quais = (s: Solta) => !s.vaga) { for (const s of soltas) if (quais(s)) { cena.remove(s.m.root); descarta(s.m); } soltas = soltas.filter(s => !quais(s)); arrumaSoltas(); }
function trocaMontar() { if (fase === 'carro') saiDoCarro(); else if (fase === 'pilota') desce(); else if (fase === 'ape') { const ac = longe() > 2.6 ? acaoPerto() : null; if (ac) { ac.faz(); return; } const outra = ape.auto ? null : soltaPerto(); if (outra) trocaCom(outra); if (longe() < 2.6) { ladoSobe = Math.hypot(aoLado(1).x - ape.x, aoLado(1).z - ape.z) < Math.hypot(aoLado(-1).x - ape.x, aoLado(-1).z - ape.z) ? 1 : -1; ape.auto = true; } else aviso('', 'Chegue perto da moto', 1.6); } }

/* ---------- carro roubado: entrar, dirigir e sair ---------- */
let desmonte: { t: number; c: Carro | null; m: ReturnType<typeof fazMoto> | null } | null = null; const DESMONTE = 5.5;
function entraNoCarro(c: Carro) { volante.entra(c); ctl.solta(); ctl.soltaGrau(); armas.segura = false; vaiPara('carro'); nando.root.visible = false; camera.rumo = camera.olhar; som.porta(); }
function saiDoCarro(parado = true) {
  const c = volante.c; if (!c) return; if (parado && Math.abs(c.v) > 2.5) { aviso('', 'Pare o carro pra sair', 1.6); return; } const s = Math.sin(c.rumo), q = Math.cos(c.rumo); let p = { x: c.x, z: c.z }; ape.y = chao.altura(c.x, c.z);
  vaiPara('ape'); for (const [l, f] of [[1.5, .2], [-1.5, .2], [1.5, -1.6], [-1.5, -1.6], [0, -3.2], [0, 3.2]]) { const x = c.x + q * l + s * f, z = c.z - s * l + q * f; if (!empurra(x, z, .3, ape.y + .5)) { p = { x, z }; break; } }
  Object.assign(ape, { ...p, rumo: c.rumo, passo: 0, v: 0, auto: false }); if (nando.root.parent !== cena) cena.add(nando.root); poeNoChao(0); poseWalk(nando, 0, 0, false); ctl.solta(); som.porta(); if (parado && longe() > 60) aviso('', 'Sua moto ficou longe: o botão Voltar traz você pra ela', 3);
}
function dirige(dt: number) {
  const c = volante.c!, x = c.x, z = c.z, b = volante.passo(dt, entrada, (a, o, r) => { const k = empurra(a, o, r, chao.altura(a, o) + .4); if (k) return k; const dx = a - moto.x, dz = o - moto.z, d = Math.hypot(dx, dz), f = r + .5; return d < f && d > .001 ? { dx: dx / d * (f - d), dz: dz / d * (f - d), vx: 0, vz: 0, motivo: 'moto' } : null; }); moto.gas = entrada.gas;
  if (b && b.forca > 1.2) { som.batida(b.forca / 11); camera.bate(limita(b.forca * .05, 0, .7)); if (b.forca > 3) for (let k = 0; k < 7; k++) efe.faisca(c.x + Math.sin(c.rumo) * 2, chao.altura(c.x, c.z) + .6, c.z + Math.cos(c.rumo) * 2); if (b.motivo === 'Bateu na viatura' && b.forca > 3 && !bateuNela && policia?.ligada) { bateuNela = 5; policia.poe(Math.min(3, policia.nivel + 1), jogador()); } }
  if (entrada.derrapa && c.v > 6) for (const l of [-.7, .7]) { const s = Math.sin(c.rumo), q = Math.cos(c.rumo), px = c.x - s * 1.3 + q * l, pz = c.z - q * 1.3 - s * l; if (Math.random() < dt * 30) efe.fumaca(px, chao.altura(px, pz), pz, false); }
  if (Math.hypot(c.x - x, c.z - z) > 30) { c.x = x; c.z = z; c.v = 0; }
}
/** o veículo sobe no elevador e vira peça; o dinheiro já entrou */
function comecaDesmonte() {
  const c = volante.c ?? volante.perto(eu().x, eu().z, 9), r = !c && emprestada?.roubada ? emprestada : null; if (!c && !r) return; if (fase === 'carro') saiDoCarro(false);
  if (c) { volante.tira(c); Object.assign(c, { x: ELEVADOR.x, z: ELEVADOR.z, rumo: Math.PI, v: 0, freia: false }); desmonte = { t: 0, c, m: null }; } else { const m = fazMoto(r!.nome, r!.pecas); estaciona({ m, nome: r!.nome, pecas: r!.pecas, minha: false, x: ELEVADOR.x, z: ELEVADOR.z, rumo: Math.PI, mundo: 'cidade' }); m.root.rotation.z = 0; cena.add(m.root); desmonte = { t: 0, c: null, m }; largaRoubada(); }
  /* a sua moto vem pra perto e o Nando assiste */ if (fase === 'pilota') desce1(); const y = (x: number, z: number) => ({ x: ELEVADOR.x + x, z: ELEVADOR.z + z }); Object.assign(ape, { ...y(-1.2, -5.6), rumo: .2, v: 0, auto: false }); poeNoChao(0); camera.zera(.2, foco.set(ape.x, ape.y + .95, ape.z)); const v = y(2.6, -8.4); moto.posiciona(v.x, v.z, 0); poeMoto(); tombo.rola = DESCANSO; m3.dobra(0); m3.root.position.set(moto.x, chao.altura(moto.x, moto.z), moto.z); m3.root.rotation.set(0, 0, DESCANSO); aviso('Desmanche', 'O Parafuso já está em cima dele', 2.6);
}
/** passa pra a pé na hora, sem a animação de descer */
function desce1() { fimManobra(); moto.v = moto.rodaT = moto.lateral = 0; cena.add(nando.root); poseWalk(nando, 0, 0, false); vaiPara('ape'); ctl.solta(); }
function desmancha(dt: number) {
  const d = desmonte!; d.t += dt; const sobe = 1.35 * limita(d.t / 1.2, 0, 1) ** 2, y = chao.altura(ELEVADOR.x, ELEVADOR.z), meio = d.t > 1.2 && d.t < DESMONTE - .4; if (d.c) d.c.sobe = sobe; if (d.m) d.m.root.position.y = y + sobe;
  const a = (k: number) => (Math.random() - .5) * k; if (meio && Math.random() < dt * 14) { const px = ELEVADOR.x + a(2), pz = ELEVADOR.z + a(d.c ? 3.6 : 1.6); for (let k = 0; k < 4; k++) efe.faisca(px, y + sobe + .3 + Math.random() * .5, pz); som.metal(.12 + Math.random() * .2); }
  if (d.t >= DESMONTE) { for (let k = 0; k < 14; k++) efe.fumaca(ELEVADOR.x + a(2), y + sobe + Math.random() * .8, ELEVADOR.z + a(3), true); som.batida(.9); if (d.m) { cena.remove(d.m.root); descarta(d.m); } desmonte = null; aviso('Virou peça', `Você está com ${reais(prog.d.sujo)} sujo`, 3.4); }
}

/* ---------- roubo, armas e vendedores ---------- */
const eu = () => (fase === 'ape' ? { x: ape.x, z: ape.z, rumo: ape.rumo, ape: !ape.auto } : volante.c ? { x: volante.c.x, z: volante.c.z, rumo: volante.c.rumo, ape: false } : { x: moto.x, z: moto.z, rumo: moto.rumo, ape: false });
/** roubar, assaltar ou armar a C4, se isso estiver mais perto que a moto do jogador */
function acaoPerto() { if (!crime || mundo.id !== 'cidade' || desmonte) return null; if (fase === 'pilota' || fase === 'carro') return crime.acao(eu()); if (fase !== 'ape' || ape.auto) return null; const a = crime.acao(eu()), c = crime.faz ? null : volante.perto(ape.x, ape.z); return c && !(a && a.d < 1.2) ? { d: 0, txt: 'ENTRAR NO CARRO', faz: () => entraNoCarro(c) } : a; }
/** a moto roubada saiu das suas mãos (vendida, apreendida ou virou sua): a da garagem volta pro lugar */
function largaRoubada() { emprestada = null; tiraSoltas(s => s.minha); poeMoto(); prog.mudou(); }
const chamaPolicia = (n: number) => { if (policia && !poder.invisivel && policia.nivel < n) policia.poe(n, jogador()); };
let apito = false;
function criaCrime(cd: Cidade) {
  mapa!.alvos = cd.alvos;
  crime = new Crime(cd.raiz, prog, {
    aviso, poe(s) { estaciona(s); cena.add(s.m.root); soltas.push(s); arrumaSoltas(); }, tira(s) { cena.remove(s.m.root); soltas = soltas.filter(q => q !== s); arrumaSoltas(); }, arruma: arrumaSoltas, livre: (x, z) => !cd.parede(x, z, .5), policia: chamaPolicia, vista: () => !poder.invisivel && policia!.unidades.some(u => u.ve), galpao: cd.galpao, alvos: cd.alvos, procurado: () => policia!.nivel > 0, pegou(v) { som.moeda(true); aviso('+ ' + reais(v), 'Dinheiro sujo', 1.4); }, alarme(q) { som.apito(q, apito = !apito); },
    quebra(x, z, r) { let n = 0; for (const u of policia!.unidades) if (Math.hypot(u.c.x - x, u.c.z - z) < r && policia!.acerta(u, 99, { x, z })) n++; for (const c of cd.transito.carros) if (Math.hypot(c.x - x, c.z - z) < 40) c.susto = 3; return n; },
    explode(x, y, z, forte) { for (let k = 0; k < (forte ? 34 : 16); k++) efe.fumaca(x + (Math.random() - .5) * 3, y + Math.random() * 2.2, z + (Math.random() - .5) * 3, k % 3 === 0); for (let k = 0; k < 18; k++) efe.faisca(x + (Math.random() - .5), y + Math.random(), z + (Math.random() - .5)); clarao.position.set(x, y + 1.4, z); clarao.intensity = forte ? 900 : 420; som.explosao({ x, z }, forte); const d = Math.hypot(x - eu().x, z - eu().z); camera.bate(limita((forte ? 1.7 : 1.1) - d / 40, 0, forte ? 1.3 : .8)); if (fase === 'pilota' && d < (forte ? 11 : 5.5) && !poder.invencivel) { moto.queda = 'A explosão te derrubou'; } },
    bipe: q => som.bipe(q), barulho: () => som.pancada(.35, 2200, .09, 'bandpass'), assusta(x, z, r) { cd.pedestres.assusta(x, z, r); crime!.assusta(x, z, r); }, carros: () => cd.transito.carros, longe: cd.longe, levou(c) { cd.transito.troca(c, eu()); c.id = 5000 + prog.d.roubadas; volante.recebe(c); }, piloto: c => cd.motoqueiros.piloto(c), parou(c) { cd.transito.troca(c, eu()); },
  });
  davi = new Davi(prog, mapa!, { vagas: () => crime!.vagas, levando: () => (fase === 'pilota' && emprestada?.roubada ? emprestada.nome : null), existe: n => !!(emprestada?.roubada && emprestada.nome === n) || soltas.some(s => s.roubada && s.nome === n), aviso, largaOutros() { vila!.larga(); historia!.larga(); } });
  loja = new Comercio(prog, { voz, davi, foto: q => historia!.foto(q), som: e => som.moeda(e), fechou() { pausado = false; }, roubada: () => (emprestada?.roubada && (fase === 'pilota' || longe() < 16) ? emprestada : null), procurado: () => policia!.nivel > 0, entregou: largaRoubada, carro: () => (volante.c ?? (emprestada?.roubada && fase === 'pilota' ? null : volante.perto(eu().x, eu().z, 9)))?.tipo ?? null, desmancha: comecaDesmonte });
}
function abreLoja(q: Balcao) { if (desmonte) { aviso('', 'Espere o Parafuso terminar', 1.8); return; } if (volante.c) volante.c.v = 0; if (fase === 'pilota') { fimManobra(); moto.v = moto.rodaT = moto.lateral = 0; } som.cala(); pausado = true; ctl.solta(); armas.segura = false; loja!.abre(q); }
const clarao = new THREE.PointLight(0xffb060, 0, 45, 1.6); cena.add(clarao);
/** direção do tiro: pra onde a câmera olha, puxando de leve pra viatura mais perto da mira */
function miraTiro() {
  let d = camera.olhar, melhor = 9; if (mundo.id === 'cidade' && policia && prog.d.arma) for (const u of policia.unidades) { const dx = u.c.x - ape.x, dz = u.c.z - ape.z, l = Math.hypot(dx, dz), e = Math.abs(volta(Math.atan2(dx, dz) - camera.olhar)), nota = e < .3 ? e : u.modo === 'cerco' && l < 26 ? 1 + l / 26 : 9; /* na mira; senão, a que está te cercando de perto */ if (!u.quebrada && l < ARMAS[prog.d.arma].alcance && nota < melhor && policia.linhaLivre(ape.x, ape.z, u.c.x, u.c.z)) { melhor = nota; d = Math.atan2(dx, dz); } }
  mirando = .7; ape.rumo = d; nando.root.rotation.y = d; nando.root.updateMatrixWorld(true); return d;
}
function acertaTiro(o: Tiro) {
  if (mundo.id !== 'cidade' || !policia) return o.alcance; const cd = mundos.cidade!; cd.pedestres.assusta(o.x, o.z, 45); crime!.assusta(o.x, o.z, 30); tiros++; let r = o.alcance;
  for (let d = .3; d < o.alcance; d += .4) { const x = o.x + o.dx * d, z = o.z + o.dz * d, u = policia.unidades.find(u => bateNoCarro(u.c, x, z, .1)), c = u ? null : cd.transito.bate(x, z, .1); if (!u && !c && cd.livre(x, z, chao.altura(x, z) + 1.1)) continue; r = d; for (let k = 0; k < 4; k++) efe.faisca(x - o.dx * .15, chao.altura(x, z) + .9, z - o.dz * .15); if (c) c.c.susto = 4; if (u && policia.acerta(u, o.dano, { x: ape.x, z: ape.z })) { som.pancada(.8, 300, .5); for (let k = 0; k < 8; k++) efe.fumaca(u.c.x, chao.altura(u.c.x, u.c.z) + .8, u.c.z); aviso('Viatura parada!', '', 1.8); } break; }
  const quer = tiros > 14 ? 3 : 2; if (policia.nivel < quer && !poder.invisivel) { chamaPolicia(quer); aviso('Procurado ' + quer, 'Os tiros chamaram a patrulha', 2.4); } return r;
}
const armas = new Armas(nando.root, cena, prog, { acerta: acertaTiro, mira: miraTiro, clique: () => som.pancada(.2, 2400, .04, 'bandpass'), aviso, som(a) { som.tiro(a); camera.bate(a === 'escopeta' ? .22 : .08); } });
function mudaFov(v: number, avisa = false) { aj.fov = limita(v, FOV.min, FOV.max); camera.abre = aj.fov - FOV.normal; $('#fovV').textContent = aj.fov + '°'; ($('#fovMenos') as HTMLButtonElement).disabled = aj.fov <= FOV.min; ($('#fovMais') as HTMLButtonElement).disabled = aj.fov >= FOV.max; guarda(aj); if (avisa) aviso('', `FOV ${aj.fov}°`, 1); }

/* ---------- quem o mundo enxerga ---------- */
const quem: Jogador = { x: 0, z: 0, rumo: 0, v: 0, vx: 0, vz: 0, naMoto: true, motoX: 0, motoZ: 0, motoRumo: 0, festa: false, caido: false };
function jogador() {
  const s = Math.sin(moto.rumo), c = Math.cos(moto.rumo); Object.assign(quem, { motoX: moto.x, motoZ: moto.z, motoRumo: moto.rumo, naMoto: true, caido: fase === 'caiu' || fase === 'levanta', x: moto.x, z: moto.z, rumo: moto.rumo, v: moto.v, vx: s * moto.v - c * moto.lateral, vz: c * moto.v + s * moto.lateral });
  if (fase === 'caiu') Object.assign(quem, { v: tombo.v, vx: s * tombo.v, vz: c * tombo.v }); else if (fase === 'ape' || fase === 'levanta') Object.assign(quem, { x: ape.x, z: ape.z, rumo: ape.rumo, v: ape.v, naMoto: false, vx: Math.sin(ape.rumo) * ape.v * 0.6, vz: Math.cos(ape.rumo) * ape.v * 0.6 }); else if (fase === 'carro' && volante.c) { const c = volante.c, a = Math.sin(c.rumo), b = Math.cos(c.rumo); Object.assign(quem, { x: c.x, z: c.z, rumo: c.rumo, v: c.v, naMoto: false, vx: a * c.v, vz: b * c.v }); } else if (fase !== 'pilota') Object.assign(quem, { v: 0, vx: 0, vz: 0 }); quem.carro = fase === 'carro'; return quem;
}
/* ---------- hora do dia e chuva (só na cidade; na pista é sempre fim de tarde) ---------- */
let hora = 16.6, molha = 0, cai1 = false, proxima = 150; const HORA_FIXA = { manha: 9, tarde: 17, noite: 21.5 };
function tempo(dt: number) {
  if (mundo.id === 'cidade') { const noite = hora > 19 || hora < 5.5, junto = online.situacao === 'dentro'; hora = junto && aj.hora === 'passa' ? horaDeTodos(Date.now()) : aj.hora === 'passa' ? (hora + dt * (noite ? 0.042 : 0.024)) % 24 : HORA_FIXA[aj.hora]; if (junto) cai1 = chuvaDeTodos(Date.now()); else if ((proxima -= dt) < 0) { cai1 = !cai1; proxima = cai1 ? 70 + Math.random() * 50 : 170 + Math.random() * 130; } const quer = aj.chuva === 'sim' || (aj.chuva === 'muda' && cai1) ? 1 : 0; molha += limita(quer - molha, -dt * 0.06, dt * 0.09); mundos.cidade!.chuva = molha; ceu.quadro(dt, hora, molha); clima.molhado.value = molha; }
  const n = mundo.id === 'cidade' ? ceu.noite : 0; farol.intensity = n * 90; raios(dt); ren.toneMappingExposure = ceu.exposicao * (1 + relampago); lente.getWorldDirection(frenteCam); { const o = eu(); som.escuta(o.x, o.z, Math.atan2(frenteCam.x, frenteCam.z)); } chuva.quadro(dt, mundo.id === 'cidade' ? molha : 0, lente.position, chao.altura(lente.position.x, lente.position.z), n);
}
const online = new Online(), visitas = new Visitas(cena); const jaBuzinou = new Set<number>();
let ladoCarro = 0, relampago = 0, proxRaio = 9, trovoada = 0, pertoRaio = 0; const frenteCam = new THREE.Vector3();
/** trovoada quando a chuva aperta: o clarão vem antes, o som chega depois */
function raios(dt: number) { relampago = relampago > .01 ? relampago * Math.exp(-7 * dt) : 0; if (trovoada > 0 && (trovoada -= dt) <= 0) som.trovao(pertoRaio); if (mundo.id !== 'cidade' || ceu.chuva < .6) return; if ((proxRaio -= dt) > 0) return; proxRaio = 16 + Math.random() * 34; pertoRaio = Math.random(); relampago = .25 + pertoRaio * .45; trovoada = .3 + (1 - pertoRaio) * 2.6; }
function ouveCarros(j: Jogador) { let perto = 0; ladoCarro = 0; for (const c of mundos.cidade!.transito.carros) { const d = Math.hypot(c.x - j.x, c.z - j.z); if (d < 32) { const v = (1 - d / 32) ** 2 * (0.35 + Math.min(0.65, c.v / 12)); if (v > perto) { perto = v; ladoCarro = som.daqui(c, 32)[1]; } } if (c.buzina > 0) { if (!jaBuzinou.has(c.id) && d < 60) som.buzina((1 - d / 60) ** 1.5, 0.9 + (c.id % 5) * 0.06, som.daqui(c, 60)[1]); jaBuzinou.add(c.id); } else jaBuzinou.delete(c.id); } for (const o of visitas.lista) { const d = Math.hypot(o.x - j.x, o.z - j.z); if (o.motor && d < 32) { const v = (1 - d / 32) ** 2 * (.5 + Math.min(.5, Math.abs(o.v) / 14)); if (v > perto) { perto = v; ladoCarro = som.daqui(o, 32)[1]; } } } return perto; }

/* ---------- patrulha: vê, persegue, multa ou perde de vista ---------- */
const elP = $('#procurado'); let tLava = 0, tCorre = 0, hudP = '', bateuNela = 0;
function ronda(dt: number, j: Jogador) {
  const P = policia!, naRuaDoGrau = j.z < -229, m = pontos.man; P.ligada = !poder.invisivel; const e = P.passo(dt, { x: j.x, z: j.z, v: j.v, rumo: j.rumo, vx: j.vx, vz: j.vz, manobra: fase === 'pilota' && !naRuaDoGrau && !!m && m.nome !== 'Salto', parado: fase === 'pilota' || fase === 'caiu' || fase === 'ape' || fase === 'carro' }); let pego = false; tCorre += dt; bateuNela = Math.max(0, bateuNela - dt);
  if (fase === 'caiu' && moto.queda === 'Bateu na viatura' && tFase < 0.1 && !bateuNela && P.ligada) { bateuNela = 5; P.poe(Math.min(3, P.nivel + 1), j); }
  if (e?.tipo === 'viu') { aviso('A patrulha te viu!', 'Suma da vista dela ou pare e pague a multa', 3); som.pancada(0.3, 1800, 0.12); } else if (e?.tipo === 'subiu') aviso('Procurado ' + e.nivel, 'Mais uma viatura entrou na perseguição', 2.4);
  else if (e?.tipo === 'despistou') { tiros = 0; const b = 150 * e.nivel; prog.d.pontos += b; prog.mudou(); aviso('Despistou!', `+ ${b} pontos`, 2.6); }
  else if (e?.tipo === 'pegou') { pego = true; tiros = 0; armas.segura = false; crime?.para(); const tomou = crime?.confisca(e.nivel) ?? 0, mais = tomou ? ` Tomaram ${reais(tomou)} de dinheiro sujo` : ''; if (volante.c) { const c = volante.c, n = CARROS[c.tipo].nome, v = Math.min(prog.d.dinheiro, 400 * e.nivel); saiDoCarro(false); volante.tira(c); prog.gasta(v, 'Multa por roubo'); som.moeda(false); prog.grava(); aviso('Perdeu o carro', `${n}: ficou com a patrulha${v ? `. Multa de ${reais(v)}` : ''}${mais && '.' + mais}`, 4); return pego; } if (emprestada?.roubada) { const n = qual(), v = Math.min(prog.d.dinheiro, 400 * e.nivel); prog.gasta(v, 'Multa por roubo'); pontos.perde(); som.moeda(false); largaRoubada(); prog.grava(); aviso('Perdeu a moto', `${MOTOS[n].nome} apreendida${v ? ` e multa de ${reais(v)}` : ''}${mais && '.' + mais}`, 4); return pego; } const v = Math.min(prog.d.dinheiro, MULTA[e.nivel]); prog.gasta(v, 'Multa da patrulha'); pontos.perde(); prog.grava(); som.moeda(false); aviso('Abordagem', v || tomou ? `${v ? `Multa de ${reais(v)}.` : ''}${mais}` : 'Sem dinheiro pra multa: levou só a bronca', 3.5); }
  const c = mundos.cidade!, soltasP = P.soltas; c.soltos.length = soltas.filter(s => s.mundo === 'cidade').length; for (const u of soltasP) c.soltos.push({ x: u.x, z: u.z, r: 1.3 }); for (const o of volante.carros) if (o !== volante.c) for (const k of [-1, 1]) c.soltos.push({ x: o.x + Math.sin(o.rumo) * k, z: o.z + Math.cos(o.rumo) * k, r: 1 }); c.avulsos = desmonte?.c || visitas.carros.length ? [...volante.carros, ...(desmonte?.c ? [desmonte.c] : []), ...visitas.carros] : volante.carros; c.perigos = soltasP.map(u => ({ x: u.x, z: u.z, vx: Math.sin(u.rumo) * u.v, vz: Math.cos(u.rumo) * u.v }));
  for (const u of P.unidades) if (u.quebrada && Math.random() < dt * 5) efe.fumaca(u.c.x + Math.sin(u.c.rumo) * 1.5, chao.altura(u.c.x, u.c.z) + .9, u.c.z + Math.cos(u.c.rumo) * 1.5); viaturas!.quadro(dt, P.unidades.map(u => ({ c: u.c, corre: u.modo === 'cerco' })), ceu.noite); mapa!.patrulha = P.unidades.map(u => ({ x: u.c.x, z: u.c.z, corre: u.modo === 'cerco' })); let vol = 0, lado = 0; for (const u of P.cercando) { const v = limita(1 - Math.hypot(u.c.x - j.x, u.c.z - j.z) / 130, 0.05, 1) ** 1.5; if (v > vol) { vol = v; lado = som.daqui(u.c, 130)[1]; } } som.sirene(vol, lado);
  const f = Math.ceil(P.falta), h = P.nivel ? `<b>Procurado</b>${[1, 2, 3].map(k => `<i class="${k <= P.nivel ? 'on' : ''}"></i>`).join('')}<span>${f ? `Suma por ${f} s` : 'Estão te vendo'}</span>` : ''; if (h !== hudP) { elP.innerHTML = hudP = h; elP.classList.toggle('some', !h); } return pego;
}

/* o aviso grande desce quando a coluna de faixas cresce, pra um não cobrir o outro */
new ResizeObserver(([e]) => { const r = e.target.getBoundingClientRect(); document.body.style.setProperty('--baixo', r.height > 34 ? r.bottom + 6 + 'px' : '0px'); }).observe($('#coluna'));

/* gasolina: só na cidade. Seca, a moto ainda anda fraca até o posto */
let avisou = 1, rodou = 0;
function gasta(dt: number) {
  const m = prog.atual; if (poder.tanque) m.tanque = 1; if (fase === 'pilota') { const d = Math.abs(moto.v) * dt; m.tanque = Math.max(0, m.tanque - (d * (0.6 + moto.gas * 0.7) + dt * 0.25) / METROS_POR_TANQUE); if ((rodou += d) > 40) { rodou = 0; prog.mudou(); } if (poder.tanque) m.tanque = 1; }
  moto.seca = m.tanque <= 0; const n = moto.seca ? 0 : m.tanque < 0.15 ? 0.15 : 1; if (n < avisou) aviso('', n ? 'Gasolina acabando. O posto está no mapa' : 'Acabou a gasolina. Dá pra ir devagar até o posto', 3.5); avisou = n;
}

/* paredes, carros e pneus: bate de frente, cai; raspando, desliza */
function colide() {
  for (const k of [0.7, 0, -0.7]) { const S = Math.sin(moto.rumo), C = Math.cos(moto.rumo), b = empurra(moto.x + S * k, moto.z + C * k, 0.34, moto.y - 0.35); if (!b) continue; moto.x += b.dx; moto.z += b.dz; const l = Math.hypot(b.dx, b.dz) || 1, nx = b.dx / l, nz = b.dz / l, vx = S * moto.v - C * moto.lateral - b.vx, vz = C * moto.v + S * moto.lateral - b.vz, fora = -(vx * nx + vz * nz); if (fora > F.queda.velocidadeMuro) { moto.queda = b.motivo; break; } if (fora > 0.25) { if (fora > 1) som.pancada(Math.min(0.5, fora * 0.09), 420, 0.14); const ax2 = vx + nx * fora + b.vx, az2 = vz + nz * fora + b.vz; moto.v = (ax2 * S + az2 * C) * 0.98; moto.lateral *= 0.5; if (moto.ang < 0.3) moto.rodaT = Math.min(moto.rodaT, Math.max(0, moto.v)); } }
}

/* ---------- passo do jogo ---------- */
/** o nome do bairro aparece quando você entra nele */
let bairroDe = ''; function olhaBairro() { if (mundo.id !== 'cidade' || tAviso > 0) return; const j = jogador(), b = bairro(j.x, j.z); if (b === bairroDe) return; if (bairroDe) aviso(b, 'Belo Horizonte', 2); bairroDe = b; }
function passo(dt: number) {
  olhaBairro();
  ctl.quadro(dt); if (moto.controle && (entrada.disco || entrada.freioT) && moto.ang < .2) ctl.soltaGrau(); /* freou até a frente encostar: acabou o grau */ t += dt; tFase += dt; if (tGanho > 0 && (tGanho -= dt) <= 0) elG.classList.remove('vai'); if (tAviso > 0 && (tAviso -= dt) <= 0) aviso(); let arrasta = 0, terra = false; const ax = moto.x, az = moto.z;
  if (fase === 'pilota') {
    resto = Math.min(resto + dt, 0.1); const ar = moto.rumo, antesH = altRodas(ax, az, ar); let andou = 0; moto.rua = mundo.id === 'cidade' && foraDaRua(moto.x, moto.z) < .5 ? 0 : null; /* as ruas são retas, em xadrez */ while (resto >= F.passo && !moto.queda) { moto.passo(entrada, F.passo); resto -= F.passo; andou += Math.abs(moto.v) * F.passo; if (andou > 0.3) { andou = 0; colide(); } } if (!moto.queda) colide();
    if (mundo.id === 'pista') { const depoisH = altRodas(moto.x, moto.z, moto.rumo), pneus = moto.y - WM.alturaPeso; if (depoisH.some((h, i) => h - antesH[i] > 0.3 && h > pneus + 0.3)) { const v = Math.abs(moto.v); Object.assign(moto, { x: ax, z: az, rumo: ar, queda: v > F.queda.velocidadeMuro ? 'Bateu na rampa' : null, v: -moto.v * 0.25, lateral: 0, y: Math.min(moto.y, Math.max(...antesH) + WM.alturaPeso + 0.4), vy: 0, giro: 0 }); som.pancada(Math.min(0.8, v * 0.08), 400, 0.2); } }
    const pancada = moto.impacto; if (pancada > 0) { if (pancada > 1.1) { som.pancada(pancada * 0.12, 260, 0.16); camera.bate(Math.min(0.3, pancada * 0.035)); } moto.impacto = 0; }
    desenhaMoto(dt); const q = contato(); terra = chao.aderencia(q.x, q.z) < 1; if (moto.patina && moto.pesoT > 0) { if (!terra) efe.risco(q.x, q.y, q.z, moto.rumo); if (Math.random() < dt * 42) efe.fumaca(q.x, q.y, q.z, terra); } else { efe.fimRisco(); if (terra && moto.v > 4 && moto.pesoT > 0 && Math.random() < dt * moto.v) efe.fumaca(q.x, q.y, q.z, true); }
    if (moto.ang > 1.12 && moto.pesoT > 0 && moto.v > 2 && Math.random() < dt * 60) efe.faisca(q.x - Math.sin(moto.rumo) * 0.35, q.y, q.z - Math.cos(moto.rumo) * 0.35);
    const parada = Math.abs(moto.v) < 1.3 && moto.ang < 0.2; if (entrada.dir && !entrada.pe) ladoPe = entrada.dir > 0 ? -1 : 1; pe = mistura(pe, moto.peNoChao || parada || moto.re ? 1 : 0, suaviza(9, dt)); if (moto.peNoChao && moto.v > 3 && Math.random() < dt * 14) efe.fumaca(q.x + Math.cos(moto.rumo) * ladoPe * 0.4, q.y, q.z - Math.sin(moto.rumo) * ladoPe * 0.4, terra);
    solto = mistura(solto, moto.noAr ? 1 : terra && moto.v > 5 ? 0.55 : pancada > 1.5 ? 0.7 : 0, suaviza(moto.noAr ? 9 : 5, dt)); posePiloto((moto.molaT - AFUNDA_T) * -0.4); contaManobra(dt);
    if (moto.queda && poder.invencivel) { const v = moto.v; moto.posiciona(moto.x, moto.z, moto.rumo); moto.v = moto.rodaT = Math.max(0, v) * 0.35; som.pancada(0.3, 500, 0.14); camera.bate(0.2); } if (moto.queda) cai(moto.queda);
  } else if (fase === 'caiu') {
    resto = Math.min(resto + dt, 0.1); while (resto >= 1 / 120) { const b = boneco.passo(); if (b > 3) som.pancada(b * 0.07, 340, 0.14); resto -= 1 / 120; } for (const p of boneco.p) { const b = empurra(p.x, p.z, 0.12, p.y); if (b) { p.x += b.dx; p.z += b.dz; } } motoCaida(dt); arrasta = limita(tombo.v / 8, 0, 1);
    if (tFase > F.queda.tempoNoChao && (boneco.parado > 0.4 || tFase > 6)) { const p = boneco.preparaLevantar(); Object.assign(ape, { x: p.x, z: p.z, rumo: p.rumo, y: p.y, v: 0, passo: 0 }); vaiPara('levanta'); }
  } else if (fase === 'levanta') { motoCaida(dt); boneco.levanta(limita(tFase / F.queda.tempoLevantando, 0, 1)); if (tFase > F.queda.tempoLevantando) { ladoSobe = ladoLivre(); vaiPara('ape'); ape.auto = true; ctl.solta(); } }
  else if (fase === 'ape') { if (!desmonte) aPe(dt); } else if (fase === 'carro') dirige(dt);
  else if (fase === 'sobe' || fase === 'desce') {
    const k = limita(tFase / 0.75, 0, 1), s = k * k * (3 - 2 * k); m3.root.rotation.z = fase === 'desce' ? DESCANSO * s : DESCANSO * (1 - s); m3.dobra(fase === 'desce' ? 1 - Math.min(1, k * 2) : k); boneco.troca(k, ladoSobe > 0 ? 'peD' : 'peE');
    if (k >= 1) { if (fase === 'desce') { tombo.rola = DESCANSO; vaiPara('ape'); poeNoChao(0); poseWalk(nando, 0, 0, false); } else { monta(); vaiPara('pilota'); resto = 0; pe = 1; desenhaMoto(dt); posePiloto(); ctl.solta(); } }
  } else { desenhaMoto(dt); pe = 1; ladoPe = 1; guidao = 0.15; m3.fr.rotation.y = 0.2; posePiloto(Math.sin(t * 2) * 0.006); }
  if (desmonte) desmancha(dt); const festa = fase === 'pilota' && !!pontos.man && pontos.man.t > 1; const naMoto = fase === 'pilota', j = jogador(); j.festa = festa; if (mundo.passo(dt, t, j)) som.pancada(naMoto ? 0.3 : 0.15, 1100, 0.09); efe.quadro(dt); tempo(dt); let carro = 0; if (mundo.id === 'cidade') carro = ouveCarros(j); mapa?.quadro(dt, { x: j.x, z: j.z, rumo: naMoto || j.carro ? j.rumo : camera.olhar }, naMoto ? null : { x: moto.x, z: moto.z, rumo: 0 });
  const vc = volante.c; if (!!vc !== roncoDeCarro) { roncoDeCarro = !!vc; if (vc) som.motor('carro', [1.05, .95, .86, 1, .74][vc.tipo], 1); else roncaMoto(); } som.bichos(dt, ceu.noite, ceu.chuva, naMoto ? moto.v : vc ? Math.abs(vc.v) : 0); som.quadro({ lado: vc ? 0 : ladoCarro, marcha: vc ? volante.marcha : moto.marcha, troca: naMoto && moto.troca > 0, rpm: naMoto ? moto.rpm : vc ? 700 + (volante.giro - .2) * 7600 : moto.modelo.motor.marchaLenta, gas: naMoto ? moto.gas : vc ? entrada.gas * .7 : 0, pneu: naMoto && moto.patina && moto.pesoT > 0 && !terra || vc && entrada.derrapa && vc.v > 6 ? 1 : 0, terra: naMoto && terra && !moto.noAr ? 1 : 0, vel: naMoto ? moto.v : vc ? Math.abs(vc.v) : 0, corta: naMoto && moto.limitador, motor: naMoto ? 1 : vc ? 1.15 : fase === 'sobe' || fase === 'desce' ? 0.7 : fase === 'ape' && tombo.rola === DESCANSO ? 0.5 * limita(1.4 - longe() / 14, 0, 1) : 0, arrasta, festa: festa && (mundo.id === 'pista' ? Math.abs(moto.x - 28) < 45 : moto.z < -215), dt, chuva: ceu.chuva, carro: vc ? .1 + Math.min(.25, Math.abs(vc.v) * .012) + carro * .5 : carro, rua: mundo.id === 'cidade' ? 1 - ceu.noite * 0.6 : 0 });
  clarao.intensity = clarao.intensity > 1 ? clarao.intensity * Math.exp(-7 * dt) : 0; armas.quadro(dt, fase === 'ape' && !ape.auto && !crime?.faz, ape.rumo);
  if (mundo.id === 'cidade') { crime!.passo(dt, eu()); mapa!.motos = crime!.marcas; if ((dicaRoubo -= dt) < 0 && fase === 'pilota' && Math.abs(moto.v) < 1.5 && crime!.perto(moto)) { dicaRoubo = 45; aviso('', 'Desça da moto pra roubar essa aí', 2.6); } gasta(dt); vila!.quadro(dt, { x: j.x, z: j.z, v: j.v, pode: !desmonte && (fase === 'pilota' || fase === 'ape' || fase === 'carro'), carro: fase === 'carro' }); if ((tLava -= dt) < 0) { tLava = 1; const v = prog.recolhe(); if (v) { som.moeda(true); aviso('+ ' + reais(v), 'Dinheiro lavado, limpinho na conta', 3); } } davi!.quadro(dt); const pego = ronda(dt, j); historia!.quadro(dt, { x: j.x, z: j.z, v: j.v, pode: fase === 'pilota' || fase === 'ape', grau: pontos.man?.nome === 'Grau' ? pontos.man.t : 0, seq: pontos.combo ? pontos.total : 0, naRuaDoGrau: j.z < -229, nivel: policia!.nivel, pego }); } prog.quadro(dt);
  olha(dt); painel(); if (aula.k >= 0) aula.quadro(dt, { v: moto.v, gas: entrada.gas, dir: entrada.dir, grau: moto.ang, naMoto, freio: Math.max(entrada.disco, entrada.freioT), controle: moto.controle, cidade: mundo.id === 'cidade', abriuCelular }); else abriuCelular = false;
}

/* ---------- câmera ---------- */
const olho = V(0, 0, 0), foco = V(0, 0, 0), dirCam = V(0, 0, 1);
/** sombra de contato embaixo de tudo que se mexe: sua moto, motos paradas, pessoas, viaturas e amigos */
const contatos = new Contatos(48); cena.add(contatos.malha);
function sombras() {
  contatos.comeca(); const h = chao.altura, e = jogador(), perto = (x: number, z: number) => Math.hypot(x - e.x, z - e.z) < 70, vao = (v: number) => Math.max(0, v), A = m3.root.position;
  if (fase === 'caiu') contatos.noChao('pe', boneco.p[0].x, boneco.p[0].z, 0, h, vao(boneco.p[0].y - h(boneco.p[0].x, boneco.p[0].z) - .3)); else if (fase !== 'pilota' && fase !== 'carro' && fase !== 'inicio') contatos.noChao('pe', ape.x, ape.z, ape.rumo, h, fase === 'ape' ? vao(ape.y - h(ape.x, ape.z)) : 0);
  if (m3.root.visible) { const b = m3.body.position.y, s = Math.sin(moto.ang) * .68, S = Math.sin(moto.rumo) * .68, C = Math.cos(moto.rumo) * .68, y = A.y; contatos.noChao('moto', A.x, A.z, moto.rumo, h, vao(y + b + s - h(A.x + S, A.z + C)), vao(y + b - s - h(A.x - S, A.z - C))); }
  for (const s of soltas) if (s.m.root.visible && s.mundo === mundo.id && perto(s.x, s.z)) contatos.noChao('moto', s.x, s.z, s.rumo, h);
  if (mundo.id === 'cidade') { for (const o of Object.values(ONDE)) if (perto(o[0], o[1])) contatos.noChao('pe', o[0], o[1], o[2], h); if (policia) for (const u of policia.unidades) if (perto(u.c.x, u.c.z)) contatos.noChao('carro', u.c.x, u.c.z, u.c.rumo, h, 0, 0, 2.2); visitas.chaoDeles((x, y, z, rumo, naMoto) => { if (perto(x, z)) contatos.noChao(naMoto ? 'moto' : 'pe', x, z, rumo, h, vao(y - h(x, z)), vao(y - h(x, z))); }); }
  contatos.pronto();
}
function olha(dt: number) { sombras();
  if (fase === 'inicio') { const a = 0.75 + Math.sin(t * 0.2) * 0.2; lente.position.set(moto.x + Math.sin(a) * 3.3, 0.8, moto.z + Math.cos(a) * 3.3); lente.lookAt(moto.x + Math.cos(a) * 0.95, 0.72, moto.z - Math.sin(a) * 0.95); ceu.segue(moto.x, chao.altura(moto.x, moto.z), moto.z, lente.position); nando.head.visible = true; return; }
  const primeira = MODOS[camera.modo].d === 0 && (fase === 'pilota' || fase === 'ape' || fase === 'carro'); nando.head.visible = !primeira; let o: Alvo;
  if (primeira && volante.c) { const c = volante.c; olho.set(c.x + Math.sin(c.rumo) * .75, chao.altura(c.x, c.z) + (c.tipo === 4 ? 2.3 : 1.5), c.z + Math.cos(c.rumo) * .75); } else if (primeira) { nando.torso.updateWorldMatrix(true, false); nando.torso.localToWorld(olho.set(0, 0.78, 0.13)); }
  if (volante.c) { const c = volante.c; o = { tipo: 'moto', carro: true, p: foco.set(c.x, chao.altura(c.x, c.z) + .85, c.z), rumo: c.rumo, v: c.v, ang: 0, inclina: 0 }; } else if (fase === 'pilota') o = { tipo: 'moto', p: foco.set(moto.x, moto.y + 0.25, moto.z), rumo: moto.rumo - (moto.desliza ? moto.deriva * 0.75 : 0) /* de lado, a câmera olha pra onde a moto vai */, v: moto.v, ang: moto.ang, inclina: moto.inclina, noAr: moto.noAr }; else if (fase === 'ape' || fase === 'sobe' || fase === 'desce') o = { tipo: 'ape', p: foco.set(ape.x, (fase === 'ape' ? ape.y : chao.altura(ape.x, ape.z)) + 0.95, ape.z), rumo: ape.rumo, v: fase === 'ape' ? ape.v : 0, ang: 0, inclina: 0 }; else o = { tipo: 'queda', p: foco.copy(boneco.p[0]).setY(boneco.p[0].y + 0.3), rumo: camera.rumo, v: 0, ang: 0, inclina: 0 };
  camera.ombro = fase === 'ape' && !!prog.d.arma && !ape.auto; if (primeira) o.olho = olho; camera.quadro(dt, o); lente.updateMatrixWorld(); visao.segue(lente); lente.getWorldDirection(dirCam).setY(0).normalize(); ceu.segue(o.p.x, chao.altura(o.p.x, o.p.z), o.p.z, lente.position, dirCam.x, dirCam.z);
}
function trocaCamera() { camera.modo = (camera.modo + 1) % MODOS.length; aj.camera = camera.modo; guarda(aj); aviso('', MODOS[camera.modo].nome, 1.3); }

/* ---------- painel ---------- */
const arco = (a: number, b: number) => { const p = (g: number) => `${(12 + 54 * Math.cos(g * RAD)).toFixed(1)} ${(64 - 54 * Math.sin(g * RAD)).toFixed(1)}`; return `M${p(a)}A54 54 0 0 0 ${p(b)}`; }; const ponto = Math.atan2(WM.eixoTraseiro - F.grau.pilotoParaTras, WM.alturaPeso) / RAD;
$('#trilho').setAttribute('d', arco(0, ponto - 13)); $('#zona').setAttribute('d', arco(ponto - 12, ponto + 12)); $('#ruim').setAttribute('d', arco(ponto + 13, F.grau.anguloQueda)); const ultimo: Record<string, string> = {}, poe = (k: string, el: Element, v: string) => { if (ultimo[k] !== v) el.textContent = ultimo[k] = v; };
const bRoubar = $('#roubar'), elRoubar = $('#roubar span'), elMira = $('#mira'); bRoubar.addEventListener('click', () => { acaoPerto()?.faz(); bRoubar.blur(); }); const elVel = $('#vel b'), elMar = $('#marcha'), elGiro = $('#giro'), elAng = $('#arco b'), elAg = $('#agulha'), elArco = $('#arco'), bMontar = $('#montar'), bSubir = $('#subir'), elBolso = $('#bolso'), elSujo = $('#sujo'), elTanque = $('#tanque');
(document.querySelector('.b-grau img') as HTMLImageElement).src = figurinhaDoGrau(ren);
const bDisco = $('.b-disco'), elDisco = bDisco.querySelector('.roda')!; let giroDisco = 0;
function painel() {
  const vc = volante.c; poe('v', elVel, String(Math.round(Math.abs(vc ? vc.v : fase === 'pilota' ? moto.v : 0) * 3.6))); poe('m', elMar, (vc ? vc.v < -.1 : moto.re && fase === 'pilota') ? 'R' : String(vc ? volante.marcha : moto.marcha)); if (fase === 'pilota') { giroDisco = (giroDisco + moto.v * 9) % 360; elDisco.setAttribute('transform', `rotate(${giroDisco.toFixed(0)} 50 50)`); } bDisco.classList.toggle('re', vc ? vc.v < .3 : moto.re); (elGiro.firstElementChild as HTMLElement).style.transform = `scaleX(${(vc ? volante.giro : limita(moto.rpm / moto.modelo.motor.giroMaximo, 0, 1)).toFixed(3)})`; elGiro.classList.toggle('corta', !vc && moto.rpm > moto.modelo.motor.trocaSobe);
  const g = fase === 'pilota' ? moto.ang / RAD : 0; poe('a', elAng, Math.round(g) + '°'); elArco.classList.toggle('vale', g > 13 && moto.pesoD <= 0); elAg.setAttribute('transform', `rotate(${(-g).toFixed(1)} 12 64)`); poe('mt', bMontar.lastElementChild!, vc ? 'Sair' : fase === 'pilota' || fase === 'desce' ? 'Descer' : 'Subir'); const ac = acaoPerto(); if (ac) poe('rb', elRoubar, ac.txt); bRoubar.classList.toggle('some', !ac); bSubir.classList.toggle('some', !(fase === 'ape' && !ape.auto && !crime?.faz && (longe() < 2.6 || soltaPerto()))); elMira.classList.toggle('some', !(fase === 'ape' && prog.d.arma));
  poe('d', elBolso.children[0], reais(prog.d.dinheiro)); poe('sj', elSujo, prog.d.sujo ? reais(prog.d.sujo) + ' sujo' : ''); poe('p', elBolso.children[1], prog.d.pontos.toLocaleString('pt-BR') + ' pts'); const g2 = prog.atual.tanque; (elTanque.firstElementChild as HTMLElement).style.transform = `scaleX(${g2.toFixed(2)})`; elTanque.classList.toggle('pouco', g2 < 0.15);
}

/* ---------- botões do topo, ajustes e teclas soltas ---------- */
const painelAj = $('#ajustes');
function abreAjustes(v: boolean) { pausado = v; painelAj.classList.toggle('some', !v); $('#salvo').textContent = prog.salva ? 'Salvo sozinho neste aparelho. Zerar apaga dinheiro, motos e peças.' : 'Este navegador não está deixando salvar. Saia da janela anônima.'; ctl.solta(); som.pausa(v); if (v) $('#fecha').focus({ preventScroll: true }); }
function aplica() {
  ligaRelevo(aj.qualidade !== 'leve', aj.qualidade === 'alto'); const q = QUALIDADE[aj.qualidade], ts = aj.qualidade === 'alto' ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap; if (ren.shadowMap.type !== ts) { ren.shadowMap.type = ts; for (const r of [cena, ...Object.values(mundos).map(m => m!.raiz)]) r.traverse(o => { const m = (o as THREE.Mesh).material; if (m) for (const x of Array.isArray(m) ? m : [m]) x.needsUpdate = true; }); } nitidez = maxNitidez = Math.min(devicePixelRatio || 1, q.nitidez); ren.shadowMap.enabled = q.sombra > 0; ren.shadowMap.autoUpdate = aj.qualidade === 'alto'; ren.shadowMap.needsUpdate = true; ceu.sol.castShadow = q.sombra > 0; const sb = q.sombra; if (sb && ceu.sol.shadow.mapSize.x !== sb) { ceu.sol.shadow.mapSize.set(sb, sb); ceu.sol.shadow.map?.dispose(); ceu.sol.shadow.map = null; } mundo.detalhe(q.mato); if (mundos.cidade) { mundos.cidade.alcance = q.alcance; mundos.cidade.longe.escala = q.troca; } ceu.enxerga(mundo.id === 'cidade' ? q.visao : 1); ceu.alcance(mundo.id === 'cidade' ? q.area : 9); mundos.cidade?.quantos(poder.transito === 'nenhum' ? 0 : poder.transito === 'cheio' ? 36 : q.carros, q.gente, poder.transito === 'nenhum' ? 0 : poder.transito === 'cheio' ? 15 : q.motos); Object.assign(NIVEIS, q.niveis); PILOTOS.quantos = q.pilotos; if (MODO.leve !== (aj.qualidade === 'leve')) { MODO.leve = !MODO.leve; alivia(nando.root, MODO.leve); poeMoto(); } ajusta();
  voz.liga = aj.vozes === 'sim' && aj.som !== 'mudo'; if (!voz.liga) voz.cala(); moto.controle = aj.ajuda === 'controle' && !poder.equilibrio; moto.auto = aj.ajuda === 'auto' || aj.ajuda === 'controle' && !!poder.equilibrio; ctl.umToque = aj.ajuda !== 'manual'; if (!ctl.umToque) ctl.soltaGrau(); moto.nivel = poder.equilibrio ? { ajuda: 4, salva: 1 } : F.grau.niveis[aj.ajuda]; ctl.sensibilidade = SENSIBILIDADE[aj.direcao]; som.volume(VOLUME[aj.som]); som.musica(aj.radio === 'nao' ? null : aj.radio, VOLUME_MUSICA[aj.musica]); camera.modo = aj.camera; for (const b of document.querySelectorAll<HTMLElement>('[data-k]')) b.setAttribute('aria-pressed', String((aj as any)[b.dataset.k!] === b.dataset.v)); guarda(aj);
}
for (const o of OPCOES) { const l = document.createElement('div'); l.className = 'opcao'; l.innerHTML = `<div><b>${o.nome}</b><small>${o.dica}</small></div><div role="group" aria-label="${o.nome}">${o.itens.map(([v, n]) => `<button data-k="${o.chave}" data-v="${v}">${n}</button>`).join('')}</div>`; $('#lista').append(l); }
{ const l = document.createElement('div'); l.className = 'opcao'; l.innerHTML = '<div><b>Campo de visão (FOV)</b><small>Maior mostra mais da rua e dá mais sensação de velocidade. Menor aproxima.</small></div><div role="group" aria-label="Campo de visão"><button id="fovMenos" aria-label="Diminuir">−</button><output id="fovV"></output><button id="fovMais" aria-label="Aumentar">+</button></div>'; $('#lista').children[2].before(l); $('#fovMenos').onclick = () => mudaFov(aj.fov - FOV.passo); $('#fovMais').onclick = () => mudaFov(aj.fov + FOV.passo); mudaFov(aj.fov); }
painelAj.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-k]'); if (b) { (aj as any)[b.dataset.k!] = b.dataset.v; lento = 0; tetoNitidez = 9; aplica(); } });
const clica = (id: string, f: () => void) => { $(id).onclick = e => { f(); (e.currentTarget as HTMLElement).blur(); }; };
/* ---------- rádio: mostra o nome da faixa, e a tecla N troca de estação ---------- */
const elFx = $('#faixa'); som.trocouFaixa = (e, f) => { elFx.innerHTML = `<b>${f}</b><span>${e}</span>`; elFx.classList.remove('vai'); void elFx.offsetWidth; elFx.classList.add('vai'); if (celular?.pagina === 'radio') celular.pinta(); };
function poeRadio(r: typeof aj.radio) { aj.radio = r; aplica(); if (r === 'nao') { elFx.innerHTML = '<b>Rádio desligada</b>'; elFx.classList.remove('vai'); void elFx.offsetWidth; elFx.classList.add('vai'); } } const trocaRadio = () => { const l = ['laje', 'estrada', 'varanda', 'nao'] as const; poeRadio(l[(l.indexOf(aj.radio) + 1) % 4]); };
const aula = new Aula(() => { if (mundo.id === 'cidade' && !prog.d.trabalhos) aviso('Boa!', 'Pegue um trabalho no celular e comece a juntar dinheiro', 4); }); clica('#verAula', () => { abreAjustes(false); if (fase !== 'inicio') { if (volante.c) saiDoCarro(false); volta1(); aula.comeca(); } });
let lento = 0; aplica(); clica('#fecha', () => abreAjustes(false)); clica('#abre', () => abreAjustes(true)); clica('#volta', volta1); clica('#modos', escolheModo); clica('#mini', () => abreMapa(true)); clica('#fechaMapa', () => abreMapa(false)); clica('#camera', trocaCamera); clica('#montar', trocaMontar); clica('#subir', trocaMontar); clica('#acao', () => vila?.aperta()); clica('#celularBotao', () => abreCelular(true)); clica('#fechaCelular', () => abreCelular(false));
{ const l = document.createElement('div'); l.className = 'opcao'; l.innerHTML = '<div><b>Progresso</b><small id="salvo"></small></div><div role="group"><button id="zera">Zerar tudo</button></div>'; $('#lista').append(l); let certeza = 0; $('#zera').onclick = e => { const b = e.currentTarget as HTMLElement; if (Date.now() - certeza > 4000) { certeza = Date.now(); b.textContent = 'Toque de novo pra zerar'; setTimeout(() => { b.textContent = 'Zerar tudo'; }, 4000); return; } certeza = 0; pontos.limpa(); vila?.larga(); historia?.larga(); davi?.larga(); emprestada = null; tiraSoltas(); prog.zera(); crime?.limpa(); policia?.solta(jogador()); poeMoto(); b.textContent = 'Zerado'; }; }
/* o que aparece na tela */
{ const l = document.createElement('div'); l.className = 'opcao'; l.id = 'linhaTela'; l.innerHTML = '<div><b>Botões na tela</b><small>A limpa mostra só o que você usa toda hora. Em Mexer na tela, arraste, mude o tamanho e esconda o que quiser.</small></div><div class="juntos"><div role="group" aria-label="Botões na tela"><button data-tela="limpa">Limpa</button><button data-tela="completa">Completa</button></div><button id="mexeTela" class="solto">Mexer na tela</button></div>'; $('#lista').prepend(l); const f = document.createElement('div'); f.className = 'opcao'; f.innerHTML = '<div><b>Força dos botões</b><small>Mais fraco deixa ver melhor a rua atrás deles.</small></div><div role="group" aria-label="Força dos botões"><button data-forca="1">Fraca</button><button data-forca="2">Média</button><button data-forca="3">Forte</button></div>'; l.after(f);
  const a = document.createElement('div'); a.className = 'atalhos'; a.innerHTML = '<button id="cameraA">Trocar câmera</button><button id="voltaA">Voltar pra rua</button><button id="cheiaA">Tela cheia</button>'; l.before(a); }
let voltaPraAjustes = false; const editor = new EditorDaTela(() => { if (voltaPraAjustes) abreAjustes(true); voltaPraAjustes = false; pintaTela(); }); function pintaTela() { const m = modeloDe(editor.t); for (const b of document.querySelectorAll<HTMLElement>('[data-tela]')) b.setAttribute('aria-pressed', String(b.dataset.tela === m)); for (const b of document.querySelectorAll<HTMLElement>('[data-forca]:not(body)')) b.setAttribute('aria-pressed', String(+b.dataset.forca! === editor.t.forca)); } pintaTela();
painelAj.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-tela],[data-forca]'); if (!b) return; if (b.dataset.tela) editor.modelo(b.dataset.tela as 'limpa'); else editor.forca(+b.dataset.forca! as 1); pintaTela(); });
clica('#mexeTela', () => { painelAj.classList.add('some'); voltaPraAjustes = true; editor.abre(true); }); clica('#cameraA', () => { abreAjustes(false); trocaCamera(); }); clica('#voltaA', () => { abreAjustes(false); volta1(); }); clica('#cheiaA', () => { abreAjustes(false); $('#cheia').click(); }); if (!document.fullscreenEnabled) $('#cheiaA').classList.add('some');
/* tela cheia só aparece onde o navegador deixa */
if (document.fullscreenEnabled) clica('#cheia', async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen(); await (screen.orientation as any)?.lock?.('landscape'); } } catch { /* o navegador não deixou */ } }); else $('#cheia').classList.add('some');
/* ---------- escolha do modo ---------- */
const chaoDaCidade = (x: number, z: number) => mundos.cidade!.chao.altura(x, z); let vila: Vila | null = null, montando = false; const elI = $('#inicio');
function escolheModo() { abreAjustes(false); aula.some(); void online.sai(); visitas.limpa(mundos.cidade?.longe ?? null); if (mapa) mapa.amigos = []; relampago = trovoada = 0; if (mundo.id === 'cidade') prog.grava(); vila?.larga(); historia?.larga(); davi?.larga(); policia?.solta(jogador()); crime?.para(); armas.segura = false; if (desmonte?.m) { cena.remove(desmonte.m.root); descarta(desmonte.m); } desmonte = null; volante.sai(); volante.carros = []; if (mundos.cidade) mundos.cidade.avulsos = []; if (emprestada?.roubada) { emprestada = null; tiraSoltas(s => s.minha); } som.sirene(0); vaiPara('inicio'); monta(); fimManobra(); aviso(); reiniciaMoto(); som.pausa(true); $('#hud').classList.add('some'); elI.classList.remove('some'); poeMoto(); pintaOnline(); }
function reiniciaMoto() { const p = mundo.inicio; moto.posiciona(p.x, p.z, p.rumo); m3.root.rotation.set(0, p.rumo, 0); }
async function comeca(modo: Modo = 'pista') {
  if (montando) return; montando = true; som.inicia(); const barra = (k: number) => { ($('#barra i') as HTMLElement).style.transform = `scaleX(${k})`; }, txt = $('#carrega span'), cidadeTxt = txt.textContent!;
  /* só o que precisa pra começar: as suas motos, os carros e algumas da rua. O resto baixa enquanto você joga */ const falta = [...new Set([qual(), ...Object.keys(prog.d.motos) as NomeMoto[], ...(modo === 'cidade' ? ['pardal', 'sabia'] as NomeMoto[] : [])])].filter(n => !temMoto(n)), carros = modo === 'cidade' && !temCarros();
  if (falta.length || carros) { elI.classList.add('monta'); txt.textContent = 'Carregando as motos…'; const n = falta.length + +carros; let k = 0; const conta = () => barra(++k / n); try { await Promise.all([...falta.map(q => carregaMoto(q).then(conta)), ...(carros ? [carregaCarros().then(conta)] : [])]); } catch { montando = false; aviso('A internet falhou', 'Confira a conexão e toque de novo', 4); return; } finally { elI.classList.remove('monta'); txt.textContent = cidadeTxt; barra(0); } }
  const novo = modo === 'cidade' && !mundos.cidade;
  if (novo) { elI.classList.add('monta'); try { mundos.cidade = await criaCidade(barra); mapa = new Mapa(mundos.cidade.raiz, (a, b) => aviso(a, b), () => abreMapa(false)); vila = new Vila(mundos.cidade.raiz, prog, mapa, (x, z) => !mundos.cidade!.empurra(x, z, 1), { aviso, moeda: e => som.moeda(e), carga: poeCarga, garagem: a => abreGaragem(a), loja: abreLoja, fechaCelular: () => abreCelular(false), largaMissao: () => { historia?.larga(); davi?.larga(); } });
    const cd = mundos.cidade; policia = new Policia(cd.transito, { livre: cd.livre, parede: cd.parede, altura: chaoDaCidade }); viaturas = new DesenhoDasViaturas(cd.raiz, chaoDaCidade); historia = new Contador(cd.raiz, prog, mapa, ren, { aviso, moeda: e => som.moeda(e), pausa: v => { pausado = v; ctl.solta(); if (v) { som.cala(); if (fase === 'pilota') fimManobra(); } }, onde: () => { const j = jogador(); return { x: j.x, z: j.z, rumo: j.rumo }; }, poe: l => { reiniciaEm(l); volta1(); }, policia: n => policia!.poe(n, jogador()), noite: () => { if (aj.hora === 'passa' && hora > 5 && hora < 20) hora = 20.5; }, ponto: () => som.moeda(), fechaCelular: () => abreCelular(false), voz, largaDavi: () => davi?.larga() }); criaCrime(cd); criaCelular(); } finally { elI.classList.remove('monta'); montando = false; } }
  mundo.raiz.visible = false; mundo = mundos[modo]!; if (!mundo.raiz.parent) cena.add(mundo.raiz); mundo.raiz.visible = true; const cid = modo === 'cidade'; camera.livre = mundo.livre?.bind(mundo) ?? null; if (!cid) { molha = 0; clima.molhado.value = 0; ceu.poe(17, 0); } else { hora = aj.hora === 'passa' ? prog.d.hora : HORA_FIXA[aj.hora]; ceu.poe(hora, molha); } efe.limpa(); document.body.classList.toggle('cidade', cid);
  elI.classList.add('some'); $('#hud').classList.remove('some'); som.pausa(false); if (cid && !admin) emprestada = null; moto.seca = false; arrumaSoltas(); poeMoto(); aplica(); const l = cid && prog.d.lugar; reinicia(); if (l) { Object.assign(moto, l); volta1(); } montando = false; void online.entra(modo); if (!aula.feita) aula.comeca(); else if (cid) aviso('Belo Horizonte', prog.d.trabalhos ? 'Abra o celular pra pegar um trabalho' : 'Abra o celular lá em cima e pegue seu primeiro trabalho', 4.5);
}
$('#jogaCidade').onclick = () => void comeca('cidade'); $('#jogaPista').onclick = () => void comeca('pista'); $('#hud').classList.add('some');
/* ---------- garagem, oficina e celular ---------- */
const garagem = new Garagem(prog, { fechou(usou) { if (usou) { emprestada = null; tiraSoltas(s => s.minha); } pausado = false; poeMoto(); if (fase === 'inicio') som.pausa(true); }, testa(n) { emprestada = { nome: n, pecas: { ...(prog.d.motos[n]?.pecas ?? ORIGINAL) } }; if (fase === 'inicio') void comeca('pista'); else { poeMoto(); reinicia(); } aviso(MOTOS[n].nome, 'Emprestada pra testar', 2.5); }, som: e => som.moeda(e) });
function abreGaragem(abas: Aba[]) { abreAjustes(false); armas.segura = false; if (fase === 'pilota') { fimManobra(); moto.v = moto.rodaT = moto.lateral = 0; } som.inicia(); som.cala(); pausado = true; ctl.solta(); garagem.abre(abas, mundo.id === 'pista' || fase === 'inicio', qual()); }
clica('#garagemInicio', () => abreGaragem(['motos', 'oficina'])); clica('#garagemPista', () => abreGaragem(['motos', 'oficina'])); const telaCel = $('#celular');
let celular: Celular | null = null; let abriuCelular = false; function abreCelular(v: boolean) { if (!celular || mundo.id !== 'cidade') return; abriuCelular ||= v; pausado = v; celular.abre(v); ctl.solta(); som.pausa(v); if (v) $('#fechaCelular').focus({ preventScroll: true }); }
/** guincho: traz uma moto da garagem até o jogador */
function traz(n: NomeMoto) {
  if (!prog.gasta(PRECO_GUINCHO, 'Guincho do Gil')) return; const aPe = fase === 'ape', v = aPe ? vaga() : null; emprestada = null; tiraSoltas(s => s.minha); prog.usa(n); if (v) { moto.posiciona(v.x, v.z, v.rumo); poeMoto(); estaciona({ m: m3, nome: n, pecas: pecasAgora(), minha: true, ...v, mundo: mundo.id }); m3.tg.visible = true; tombo.rola = DESCANSO; } else { fimManobra(); moto.v = moto.rodaT = moto.lateral = 0; poeMoto(); } prog.grava(); som.moeda(false); aviso(MOTOS[n].nome, 'O Gil trouxe a sua moto', 2.6);
}
function criaCelular() {
  celular = new Celular(prog, vila!, historia!, {
    fecha: () => abreCelular(false), mapa: () => abreMapa(true), ajustes: () => abreAjustes(true), radio: () => ({ est: aj.radio, vol: aj.musica, faixa: som.tocando }), poeRadio(e, v) { if (e) poeRadio(e); if (v) { aj.musica = v; aplica(); } }, c4Nao: () => (crime!.bomba ? 'Já tem uma armada.' : fase !== 'ape' && !(fase === 'pilota' && Math.abs(moto.v) < 3 && !moto.noAr) ? 'Pare a moto pra armar.' : ''), c4(f) { const q = eu(); crime!.arma(q.x, q.z, 0, f); }, hora: () => hora, chove: () => molha > 0.3, som: () => som.moeda(), montada: () => (fase === 'pilota' && !emprestada ? prog.d.moto : null), guincho: traz,
    guinchoNao: () => (fase === 'carro' ? 'Desça do carro primeiro.' : desmonte ? 'Espere o Parafuso terminar.' : policia!.nivel ? 'O Gil não vem com a patrulha atrás de você.' : fase !== 'pilota' && fase !== 'ape' ? 'Espere o Nando levantar pra chamar o Gil.' : fase === 'pilota' && moto.noAr ? 'Pouse primeiro.' : ''),
    filma(v) { filmando = v; document.body.classList.toggle('tira-foto', v); if (v) { giroA = moto.rumo + 0.9; altoF = 1.05; pertoF = 3.8; } else lente.clearViewOffset(); }, gira(dx, dy) { giroA -= dx * 0.008; altoF = limita(altoF + dy * 0.008, 0.25, 3); }, aproxima(f) { pertoF = limita(pertoF * f, 2.1, 8); },
    clica() { filmaMoto(0); ren.render(cena, lente); const W = 640, H = 360, c = document.createElement('canvas'); c.width = W; c.height = H; const t = ren.domElement, k = Math.max(W / t.width, H / t.height); c.getContext('2d')!.drawImage(t, (W - t.width * k) / 2, (H - t.height * k) / 2, t.width * k, t.height * k); return c.toDataURL('image/jpeg', 0.82); },
  });
}
prog.antes = () => { if (mundo.id === 'cidade' && fase !== 'inicio') { prog.d.lugar = { x: moto.x, z: moto.z, rumo: moto.rumo }; prog.d.hora = hora; } }; addEventListener('pagehide', () => prog.grava());
const telaMapa = $('#mapa'); function abreMapa(v: boolean) { if (!mapa || mundo.id !== 'cidade') return; pausado = v; telaMapa.classList.toggle('some', !v); ctl.solta(); som.pausa(v); if (v) { mapa.abre(); $('#fechaMapa').focus({ preventScroll: true }); } }
addEventListener('keydown', e => { if (e.repeat) return; if (e.target instanceof HTMLInputElement && e.code !== 'Escape') return; /* digitando o apelido ou o código */ if (editor.aberto) { if (e.code === 'Escape') editor.abre(false); return; } if (painelOn) { if (e.code === 'Escape' || e.code === 'KeyO') abreOnline(false); return; } if (admin && (e.code === 'F2' || admin.aberto && e.code === 'Escape') && !garagem.aberta && !historia?.falando) { e.preventDefault(); if (admin.aberto || !pausado) admin.abre(!admin.aberto); return; } if (admin?.aberto) return; if (loja?.aberto) { if (e.code === 'Escape') loja.fecha(); return; } if (historia?.falando) { if (e.code === 'Escape' || (e.code === 'Space' || e.code === 'Enter') && !(document.activeElement instanceof HTMLButtonElement)) historia.proxima(); return; } if (garagem.aberta) { if (e.code === 'Escape') garagem.fecha(); return; } if (fase === 'inicio') return; const noCel = !telaCel.classList.contains('some'); if (noCel && e.code === 'Escape' && celular!.volta()) return; if (e.code === 'KeyT' && (noCel || !pausado) || noCel && e.code === 'Escape') { abreCelular(!noCel); return; } if (noCel) return; const noMapa = !telaMapa.classList.contains('some'); if (e.code === 'KeyM' && (noMapa || !pausado) || noMapa && e.code === 'Escape') { abreMapa(!noMapa); return; } if (noMapa) return; if (e.code === 'Escape' || e.code === 'KeyP') { abreAjustes(!pausado); return; } if (pausado) return; if (e.code === 'KeyF') { camera.prende(!camera.presa); aviso('', camera.presa ? 'Câmera no mouse. Aperte F pra soltar' : 'Mouse solto', 1.8); } else if (e.code === 'KeyO' && online.quer) abreOnline(true); else if (e.code === 'KeyR') volta1(); else if (e.code === 'KeyN') trocaRadio(); else if (e.code === 'KeyC') trocaCamera(); else if (e.code === 'KeyE') trocaMontar(); else if (e.code === 'KeyV') acaoPerto()?.faz(); else if (e.code === 'KeyG') armas.segura = true; else if (e.code === 'KeyB') armas.proxima(); else if (e.code === 'Minus' || e.code === 'NumpadSubtract') mudaFov(aj.fov - FOV.passo, true); else if (e.code === 'Equal' || e.code === 'NumpadAdd') mudaFov(aj.fov + FOV.passo, true); else if (e.code === 'Enter' && vila?.perto && mundo.id === 'cidade') { e.preventDefault(); vila.aperta(); } });
addEventListener('keyup', e => { if (e.code === 'KeyG') armas.segura = false; }); addEventListener('blur', () => { armas.segura = false; });
document.addEventListener('visibilitychange', () => { som.dorme(document.hidden); if (document.hidden) { ctl.solta(); prog.grava(); } });

/* ---------- painel do dono: só existe pra quem o site confirma que é o dono ---------- */
let giroA = 0.9, filmando = false, altoF = 1.05, pertoF = 3.8;
/** câmera do painel (gira sozinha, com a moto no espaço livre à esquerda) e da foto do celular (quem gira é o dedo) */
function filmaMoto(dt: number) { if (mundo.id === 'cidade' && visao.abre > -1) mundos.cidade!.tudo(moto.x, moto.z); if (!filmando) giroA += dt * 0.3; const alvo = filmando && fase === 'ape' && longe() > 4 ? ape : moto; if (fase === 'pilota' || fase === 'inicio') { desenhaMoto(0); posePiloto(); } const L = innerWidth, A = innerHeight, y = chao.altura(alvo.x, alvo.z); let d = filmando ? pertoF : 3.6; const px = (d: number) => [alvo.x + Math.sin(giroA) * d, alvo.z + Math.cos(giroA) * d]; while (d > 1.9 && mundo.livre && !mundo.livre(px(d)[0], px(d)[1], y + 1)) d -= 0.3; const [x, z] = px(d); lente.position.set(x, Math.max(y, chao.altura(x, z)) + (filmando ? altoF : 1.05), z); lente.lookAt(alvo.x, y + (filmando ? 0.8 : 0.62), alvo.z); lente.setViewOffset(L, A, filmando ? 0 : Math.min(560, L * 0.62) / 2, 0, L, A); ceu.segue(alvo.x, y, alvo.z, lente.position); nando.head.visible = true; ren.toneMappingExposure = ceu.exposicao * (1 + (mundo.id === 'cidade' ? ceu.noite : 0) * 1.6); }
/** um lugar livre do lado do jogador pra deixar uma moto */
function vaga() { const j = jogador(); for (const d of [2.2, 3.4, 4.6, 6]) for (const a of [-1.57, 1.57, 0, 0.8, -0.8, 2.4, -2.4, 3.14]) { const x = j.x + Math.sin(j.rumo + a) * d, z = j.z + Math.cos(j.rumo + a) * d; if (!empurra(x, z, 0.9) && Math.abs(chao.altura(x, z) - chao.altura(j.x, j.z)) < 0.5 && Math.hypot(x - moto.x, z - moto.z) > 1.7) return { x, z, rumo: moto.rumo }; } return { x: j.x + 2.2, z: j.z, rumo: moto.rumo }; }
function criaAdmin() {
  admin = new Admin(prog, {
    situacao: () => ({ nome: qual(), pecas: pecasAgora(), cidade: mundo.id === 'cidade', inicio: fase === 'inicio', soltas: soltas.filter(s => !s.vaga && !s.minha).length, nivel: policia?.nivel ?? 0, hora, chove: molha > 0.3 || aj.chuva === 'sim' || cai1 }), som: e => som.moeda(e),
    pilota(n) { if (fase !== 'inicio' && fase !== 'pilota') { if (fase === 'ape' && tombo.rola === DESCANSO) { ladoSobe = 1; comecaASubir(); } else volta1(); } emprestada = prog.tem(n) ? null : { nome: n, pecas: { ...ORIGINAL } }; if (prog.tem(n)) prog.usa(n); tiraSoltas(s => s.minha); poeMoto(); if (fase !== 'inicio') aviso(MOTOS[n].nome, prog.tem(n) ? '' : 'Emprestada pelo dono do jogo', 2.2); },
    async solta(n) { await carregaMoto(n); const v = vaga(), pecas = { ...ORIGINAL }, s: Solta = { m: fazMoto(n, pecas), nome: n, pecas, minha: false, ...v, mundo: mundo.id }; estaciona(s); cena.add(s.m.root); soltas.push(s); arrumaSoltas(); }, limpaRua: () => tiraSoltas(s => !s.vaga && !s.minha), kit() { for (const f of LISTA_F) prog.d.mochila[f] = FERRAMENTAS[f].maximo; for (const a of LISTA_A) prog.d.armas[a] = Math.max(prog.d.armas[a] ?? 0, 300); prog.grava(); },
    pinta() { poeMoto(); prog.mudou(); }, regula() { regula(); aplica(); }, procurado: n => policia?.poe(n, jogador()), hora(h) { hora = h; if (aj.hora !== 'passa') { aj.hora = 'passa'; aplica(); } ceu.poe(h, molha); }, chuva(v) { cai1 = v; proxima = 180; aj.chuva = 'muda'; molha = v ? 1 : 0; clima.molhado.value = molha; ceu.poe(hora, molha); aplica(); },
    vai(x, z) { reiniciaEm({ x, z, rumo: 0 }); volta1(); }, cidade: () => { if (fase !== 'inicio') escolheModo(); void comeca('cidade'); },
    abriu(v) { pausado = v; ctl.solta(); if (v) { som.inicia(); som.cala(); if (fase === 'pilota') fimManobra(); aviso(); } else { lente.clearViewOffset(); if (fase === 'inicio') som.pausa(true); } },
  }); poder = admin.poder; regula(); aplica(); for (const [pai, classe] of [['#topo', ''], ['#botoesI', 'grande']]) { const b = document.createElement('button'); b.className = 'admin ' + classe; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 6.500L8 10.500l4-6.500 4 6.500 5.500-4-1.500 9.500h-16zM4 18h16v2H4z"/></svg><span>Admin</span>'; b.onclick = () => { b.blur(); if (fase === 'inicio' || !pausado) admin!.abre(true); }; $(pai).prepend(b); }
}
if (jaLiberado()) criaAdmin(); else void souDono().then(s => { if (s && !admin) { criaAdmin(); mostraCodigo(); } });
/* código do Admin, em Ajustes */
{ const l = document.createElement('div'); l.className = 'opcao'; l.id = 'linhaCodigo'; l.innerHTML = '<div><b>Código do Admin</b><small id="dicaCodigo"></small></div><form class="campo"><input id="codigo" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24" aria-label="Código do Admin" placeholder="Digite o código"><button>Ativar</button></form>'; $('#lista').append(l); mostraCodigo();
  l.querySelector('form')!.addEventListener('submit', async e => { e.preventDefault(); const c = $<HTMLInputElement>('#codigo'), b = l.querySelector('button')!; if (!c.value.trim() || b.disabled) return; b.disabled = true; $('#dicaCodigo').textContent = 'Conferindo…'; const ok = await confereCodigo(c.value); b.disabled = false; if (!ok) { $('#dicaCodigo').textContent = 'Código errado. Confira e tente de novo.'; return; } c.value = ''; c.blur(); if (!admin) criaAdmin(); mostraCodigo(); }); }
function mostraCodigo() { const l = document.querySelector('#linhaCodigo'); if (!l) return; l.classList.toggle('liberado', !!admin); $('#dicaCodigo').textContent = admin ? 'Liberado neste aparelho. O botão Admin está lá em cima.' : 'Quem tem o código libera o painel com motos, dinheiro e poderes.'; }

/* ---------- jogo online ---------- */
function minhaFicha(): Ficha3 {
  const v = visualDe(qual(), pecasAgora()), p = m3.root.position, c = volante.c, f = prog.d.faccao, r = { nome: online.nome || 'Visitante', faccao: FACCOES.findIndex(x => x.id === f), grau: prog.d.recorde.grau, fala: online.minhaFala, vis: { tipo: ORDEM.indexOf(qual()), cor: v.cor, aro: v.aro, escape: v.escape, retro: v.retro, brilho: v.brilho ?? -1 }, carro: [c?.tipo ?? 0, (c?.cor ?? 0) % 9] as [number, number] };
  if (c) return { ...r, corpo: { modo: 'carro', x: c.x, y: chao.altura(c.x, c.z), z: c.z, rumo: c.rumo, ang: 0, inclina: 0, alto: 0, v: c.v, guidao: 0 } }; if (fase === 'ape' || fase === 'desce') return { ...r, corpo: { modo: 'ape', x: ape.x, y: ape.y, z: ape.z, rumo: ape.rumo, ang: 0, inclina: 0, alto: 0, v: ape.v, guidao: 0 } };
  return { ...r, corpo: { modo: fase === 'caiu' || fase === 'levanta' ? 'caido' : 'moto', x: p.x, y: p.y, z: p.z, rumo: moto.rumo, ang: moto.ang, inclina: m3.root.rotation.z, alto: m3.body.position.y, v: moto.v, guidao } };
}
const telaOn = $('#online'), TXT_ON = { fora: 'Desligado', ligando: 'Conectando…', dentro: 'Você está online', semconvite: 'Não abriu pra você', caiu: 'A conexão caiu' };
let painelOn = false, listaOn = '';
function abreOnline(v: boolean) { painelOn = v; telaOn.classList.toggle('some', !v); if (fase !== 'inicio') { pausado = v; ctl.solta(); som.pausa(v); } if (v) { $<HTMLInputElement>('#apelido').value = online.nome; listaOn = ''; pintaOnline(); } }
function pintaOnline() {
  const s = online.situacao, gente = online.visitas(), n = gente.length + 1; $('#onlineR').textContent = s === 'dentro' ? 'Ligado' : online.quer ? (s === 'fora' ? 'Ligado' : TXT_ON[s]) : 'Desligado'; const b = $('#onlineBotao'); b.classList.toggle('some', !online.quer || fase === 'inicio'); b.dataset.s = s; b.querySelector('span')!.textContent = s === 'dentro' ? `Online: ${n}` : TXT_ON[s]; if (!painelOn) return;
  $('#onlineS').textContent = !online.quer ? 'Escolha um apelido e entre. Os outros veem seu apelido, sua moto e onde você está no jogo.' : s === 'fora' ? 'Tudo pronto. Agora escolha Cidade ou Pista de grau: quem estiver no mesmo modo aparece pra você.' : s === 'dentro' ? (gente.length ? 'Todos no mesmo modo que você.' : 'Só você por enquanto. Chame os amigos pro mesmo modo.') : s === 'ligando' ? 'Procurando a sala…' : s === 'semconvite' ? 'Pra jogar online é preciso entrar com uma conta do Claude e ter sido convidado pelo dono do jogo. Sem isso, o jogo funciona normal, só você.' : NO_SITE ? 'O jogo tenta de novo sozinho. Se demorar, confira a internet.' : 'Confira a internet e tente de novo.';
  $('#entraOnline').textContent = online.quer ? 'Sair do online' : 'Entrar online'; $('#tentaOnline').classList.toggle('some', !(online.quer && (s === 'caiu' || s === 'semconvite') && fase !== 'inicio')); $<HTMLInputElement>('#apelido').disabled = online.quer; $('#frases').classList.toggle('some', s !== 'dentro');
  const todos = [{ nome: online.nome || 'Visitante', grau: prog.d.recorde.grau, faccao: FACCOES.findIndex(x => x.id === prog.d.faccao), eu: true }, ...gente.map(g => ({ nome: g.nome, grau: g.grau, faccao: g.faccao, eu: false }))].sort((a, c) => c.grau - a.grau), k = s === 'dentro' ? JSON.stringify(todos) : ''; if (k === listaOn) return; listaOn = k; const ul = $('#jogadores'); ul.replaceChildren(); if (!k) return;
  for (const g of todos) { const li = document.createElement('li'), i = document.createElement('i'), a = document.createElement('span'), z = document.createElement('b'); i.style.background = g.faccao < 0 ? '#fff' : FACCOES[g.faccao].cor; a.textContent = g.nome + (g.eu ? ' (você)' : ''); z.textContent = g.grau ? g.grau.toFixed(1).replace('.', ',') + ' s de grau' : 'sem grau ainda'; li.append(i, a, z); ul.append(li); }
}
online.mudou = () => pintaOnline(); let tOnline = 0;
/** roda mesmo com o jogo parado: os outros continuam andando */
function quadroOnline(dt: number) { if (fase === 'inicio' || online.situacao === 'fora') return; online.quadro(dt, minhaFicha); const j = eu(), L = mundos.cidade?.longe ?? null; visitas.recebe(online.visitas(), j.x, j.z, L); visitas.quadro(dt, L, j.x, j.z); if (mapa) mapa.amigos = mundo.id === 'cidade' ? online.visitas().map(v => ({ x: v.corpo.x, z: v.corpo.z, cor: v.faccao < 0 ? '#ffffff' : FACCOES[v.faccao].cor })) : []; if ((tOnline -= dt) < 0) { tOnline = .5; pintaOnline(); } }
for (const [k, f] of FRASES.entries()) { const b = document.createElement('button'); b.textContent = f; b.onclick = () => { online.fala(k); abreOnline(false); aviso('', `Você: ${f}`, 1.8); }; $('#frases').append(b); }
clica('#onlineInicio', () => abreOnline(true)); clica('#onlineBotao', () => { if (!pausado) abreOnline(true); }); clica('#fechaOnline', () => abreOnline(false)); clica('#tentaOnline', () => void online.entra(mundo.id));
$('#formOnline').addEventListener('submit', e => { e.preventDefault(); if (online.quer) { online.quer = false; void online.sai(); visitas.limpa(mundos.cidade?.longe ?? null); if (mapa) mapa.amigos = []; } else { online.batiza($<HTMLInputElement>('#apelido').value); online.quer = true; if (fase !== 'inicio') void online.entra(mundo.id); } listaOn = ''; ($('#apelido') as HTMLInputElement).blur(); $<HTMLInputElement>('#apelido').value = online.nome; pintaOnline(); });

/* ---------- laço: mede os quadros e alivia sozinho se o aparelho sofrer ---------- */
let vez = 0, antes = 0, quadros = 0, soma = 0, manual = false; const elF = $('#fps'); reiniciaMoto();
function laco(agora: number) {
  requestAnimationFrame(laco); /* menu aberto por cima do jogo parado: 20 quadros por segundo bastam, e a bateria agradece */ if (pausado && !garagem.aberta && !admin?.aberto && !filmando && agora - antes < 45) return; const real = (agora - antes) / 1000; antes = agora; if (manual) return; if (garagem.aberta) garagem.quadro(limita(real, 0.001, 0.05), ren, cena.environment); else { if (camera.presa && (pausado || fase === 'inicio')) camera.prende(false); /* abriu um menu: devolve o mouse */ quadroOnline(limita(real, 0.001, 0.1)); if (!pausado) passo(limita(real, 0.001, 0.05)); else if (admin?.aberto || filmando) filmaMoto(limita(real, 0.001, 0.05)); if (vez++ % QUALIDADE[aj.qualidade].cada === 0) ren.shadowMap.needsUpdate = true; /* no médio a sombra é refeita um quadro sim, um não */ ren.render(cena, lente); } if (real < 0.5) { quadros++; soma += real; }
  if (soma > 1) { const fps = quadros / soma; poe('f', elF, Math.round(fps) + ' FPS'); quadros = soma = 0; if (pausado || fase === 'inicio') return;
    /* pesou: baixa a nitidez e lembra que ali não deu. Folgou por 8 segundos: sobe de volta, até o limite que aguentou */ if (fps > 57 && nitidez < Math.min(maxNitidez, tetoNitidez) - .01) { if (++folgado >= 8) { folgado = 0; nitidez = Math.min(maxNitidez, tetoNitidez, nitidez + .1); ajusta(); } } else folgado = 0;
    const piso = aj.qualidade === 'leve' ? .6 : .8; if (fps < 50 && nitidez > piso) { tetoNitidez = nitidez - .1; nitidez = Math.max(piso, nitidez - 0.2); ajusta(); } else if (fps < 34 && ++lento === 3 && aj.qualidade !== 'leve') { aj.qualidade = 'leve'; aplica(); nitidez = Math.min(0.85, maxNitidez); ajusta(); aviso('', 'Gráficos no leve pra não travar', 2.5); } }
}
poeMoto(); requestAnimationFrame(laco);
/* se o celular tomar a placa de vídeo de volta (muita coisa aberta), o jogo se refaz sozinho */ tela.addEventListener('webglcontextrestored', () => { ceu.poe(hora, molha); ren.shadowMap.needsUpdate = true; });
/* cada botão faz um clique; os de pilotar não */ addEventListener('click', e => { const b = (e.target as HTMLElement).closest?.('button'); if (b && !b.closest('#botoes') && b.id !== 'atira') som.clique(); }, true); addEventListener('pointerdown', () => som.acorda(), true);
/* usado só pelos testes automáticos, com `npm run dev` ou ?teste */
if (import.meta.env.DEV || import.meta.env.MODE === 'teste') Object.assign(window, { jogo: { FAVELAS, ligaRelevo, voz, davi: () => davi, cena, moto, entrada, ape, aj, aplica, ctl, muda: ctl.muda.bind(ctl), passo, comeca, boneco, camera, ceu, chuva, mundos, mundo: () => mundo, mapa: () => mapa, poeHora: (h: number, m = 0) => { hora = h; molha = m; ceu.poe(h, m); clima.molhado.value = m; }, vai: reiniciaEm, abreMapa, jogador, escolheModo, ren, som, online, visitas, editor, quadroOnline, abreOnline, m3: () => m3, info: ren.info, cam: lente, trocaMontar, trocaCamera, fase: () => fase, pausa: (v: boolean) => { manual = v; }, memoria: () => [ren.info.memory.geometries, ren.info.memory.textures], prog, pontos, garagem, abreGaragem, abreCelular, poeMoto, celular: () => celular, abaixo: () => pausado, criaAdmin: () => admin ?? criaAdmin(), admin: () => admin, policia: () => policia, historia: () => historia, soltas: () => soltas, crime: () => crime, volante, desmonte: () => desmonte, loja: () => loja, armas, abreLoja, emprestada: () => emprestada, mudaFov, poder: () => poder, filmaMoto, vila: () => vila, desenha: () => garagem.aberta ? garagem.quadro(0, ren, cena.environment) : ren.render(cena, lente) } });
}
