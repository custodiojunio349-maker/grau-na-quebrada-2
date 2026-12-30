import { GRAVADO, TAXA } from './gravado';
import { Radio, type Estacao } from './musica';
/** Sons do jogo. O ronco da Gavião 1000 é gravação de uma moto de verdade; o resto é gerado na hora. */
type Motor = 'mono' | 'quatro' | 'carro';
/** onde alguma coisa faz barulho, no chão */
export interface Lugar { x: number; z: number }
const GIROS = { mono: [1700, 3000, 4800, 7000, 9800], carro: [800, 1500, 2700, 4400, 6200], quatro: GRAVADO.filter(g => g.giro).map(g => g.giro) };
export class Som {
  private c?: AudioContext; private g: Record<string, GainNode> = {}; private cam: { s: AudioBufferSourceNode; g: GainNode; r: number }[] = []; private filtro!: BiquadFilterNode; private corpo!: BiquadFilterNode; private chiado!: AudioBuffer; private saida!: GainNode; private vol = 0.7; private motorG!: GainNode; private gasAntes = 0; private estala = 0;

  /**
   * Um motor de um cilindro dá uma explosão a cada duas voltas. Cada explosão aqui é
   * um estouro curto que faz o cano "cantar"; várias seguidas viram o ronco.
   */
  /** motor de carro: quatro cilindros, uma explosão a cada meia volta, abafado pelo escapamento comprido */
  private roncoCarro(c: AudioContext, rpm: number) {
    const sr = c.sampleRate, passo = (sr * 30) / rpm, N = 16, n = Math.round(passo * N), b = c.createBuffer(1, n, sr), d = b.getChannelData(0), alto = rpm / 6200, forca = [1, .84, .93, .8]; let r = 0;
    for (let k = 0; k < N; k++) { const ini = Math.round(k * passo), f = forca[k % 4] * (.95 + Math.random() * .1), dur = Math.min(n, Math.round(sr * .07)); for (let i = 0; i < dur; i++) { const t = i / sr; r += (Math.random() * 2 - 1 - r) * .14; d[(ini + i) % n] += f * (Math.sin(6.283 * 62 * t) * Math.exp(-t * 34) + Math.sin(6.283 * 128 * t + .4) * Math.exp(-t * 46) * .75 + Math.sin(6.283 * 262 * t) * Math.exp(-t * 80) * (.2 + alto * .35) + r * Math.exp(-t * 60) * (.5 + alto * .5)) * Math.min(1, i / 26); } }
    let m = 0, media = 0; for (let i = 0; i < n; i++) media += d[i] / n; for (let i = 0; i < n; i++) { d[i] = Math.tanh((d[i] - media) * 1.2); m = Math.max(m, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] /= m; return b;
  }
  private roncos = new Map<string, AudioBuffer>();
  /** cada ronco é calculado uma vez só */
  private feito(c: AudioContext, tipo: Motor, giro: number) { const k = tipo + giro; let b = this.roncos.get(k); if (!b) this.roncos.set(k, (b = tipo === 'quatro' ? this.gravado(c, giro) : tipo === 'carro' ? this.roncoCarro(c, giro) : this.ronco(c, giro))); return b; }
  private ronco(c: AudioContext, rpm: number) {
    const sr = c.sampleRate, ciclo = (sr * 120) / rpm, N = 10, n = Math.round(ciclo * N), b = c.createBuffer(1, n, sr), d = b.getChannelData(0), alto = rpm / 10000;
    for (let k = 0; k < N; k++) {
      const ini = Math.round(k * ciclo), f = 0.86 + Math.random() * 0.28, dur = Math.min(n, Math.round(sr * 0.05)); let r = 0;
      for (let i = 0; i < dur; i++) {
        const t = i / sr, bate = Math.exp(-t * 95); r += (Math.random() * 2 - 1 - r) * 0.35;
        const cano = Math.sin(6.283 * 92 * t) * Math.exp(-t * 48) * 0.9 + Math.sin(6.283 * 205 * t + 0.5) * Math.exp(-t * 70) * 0.7 + Math.sin(6.283 * 430 * t) * Math.exp(-t * 120) * (0.35 + alto * 0.35) + Math.sin(6.283 * 910 * t) * Math.exp(-t * 190) * (0.12 + alto * 0.3);
        d[(ini + i) % n] += f * (cano + r * bate * (0.45 + alto * 0.35)) * Math.min(1, i / 14);
      }
    }
    let m = 0, media = 0; for (let i = 0; i < n; i++) media += d[i] / n; for (let i = 0; i < n; i++) { d[i] = Math.tanh((d[i] - media) * 1.7); m = Math.max(m, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] /= m; return b;
  }
  /** trecho gravado, já em laço. giro 0 é o corte de giro */
  private gravado(c: AudioContext, giro: number) {
    const t = atob(GRAVADO.find(g => g.giro === giro)!.som), n = t.length >> 1, b = c.createBuffer(1, n, TAXA), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) { const v = t.charCodeAt(i * 2) | (t.charCodeAt(i * 2 + 1) << 8); d[i] = (v > 32767 ? v - 65536 : v) / 32768; } return b;
  }
  /** camada do corte de giro: toca inteira no corte e, de leve, dá o rasgado quando acelera */
  private corte?: { s: AudioBufferSourceNode; g: GainNode }; private noCorte = 0;
  private tipo: Motor = 'mono'; private tom = 1; private volumeMoto = 1; private agudo = 1; private estalos = 0; private marcha = 1; private camadas: number[] = [];
  /** troca o ronco quando troca a moto */
  motor(tipo: Motor, tom = 1, volume = 1, agudo = 1, estalo = 0) { Object.assign(this, { tom, volumeMoto: volume, agudo, estalos: estalo }); if (tipo === this.tipo && this.cam.length) return; this.tipo = tipo; if (this.c) this.liga(this.c); }
  private liga(c: AudioContext) {
    const toca = (b: AudioBuffer) => { const o = c.createBufferSource(), q = c.createGain(); o.buffer = b; o.loop = true; q.gain.value = 0; o.connect(q); q.connect(this.filtro); o.start(); return { s: o, g: q }; };
    for (const q of [...this.cam, ...(this.corte ? [this.corte] : [])]) { q.s.stop(); q.s.disconnect(); q.g.disconnect(); } const G = (this.camadas = GIROS[this.tipo]);
    const quatro = this.tipo === 'quatro'; this.cam = G.map(r => ({ ...toca(this.feito(c, this.tipo, r)), r })); this.corte = quatro ? toca(this.feito(c, 'quatro', 0)) : undefined; this.noCorte = 0;
    this.corpo.frequency.value = quatro ? 1100 : this.tipo === 'carro' ? 105 : 170; this.corpo.gain.value = quatro ? 3 : 5;
  }
  inicia() {
    if (this.c) { void this.c.resume(); return; } const C = window.AudioContext || (window as any).webkitAudioContext; if (!C) return;
    const c: AudioContext = (this.c = new C()), s = (this.saida = c.createGain()), comp = c.createDynamicsCompressor(); s.gain.value = this.vol; s.connect(comp); comp.connect(c.destination); this.ultimo = new WeakMap();
    const b = (this.chiado = c.createBuffer(1, c.sampleRate, c.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const f = (this.filtro = c.createBiquadFilter()), corpo = (this.corpo = c.createBiquadFilter()); f.type = 'lowpass'; f.Q.value = 0.8; corpo.type = 'peaking'; corpo.frequency.value = 170; corpo.gain.value = 5; corpo.Q.value = 0.9; const g = (this.motorG = c.createGain()); g.gain.value = 0; f.connect(corpo); corpo.connect(g); g.connect(s);
    this.liga(c);
    const laco = (n: string, tipo: BiquadFilterType, fr: number, q: number) => { const r = c.createBufferSource(), k = c.createBiquadFilter(), v = (this.g[n] = c.createGain()); r.buffer = b; r.loop = true; k.type = tipo; k.frequency.value = fr; k.Q.value = q; v.gain.value = 0; r.connect(k); k.connect(v); if (c.createStereoPanner && (n === 'carro')) { const p = (this.lados[n] = c.createStereoPanner()); v.connect(p); p.connect(s); } else v.connect(s); r.start(); };
    laco('pneu', 'bandpass', 1250, 7); laco('vento', 'lowpass', 520, 0.5); laco('arrasta', 'bandpass', 3200, 1); laco('terra', 'bandpass', 300, 0.8); laco('chuva', 'highpass', 1900, 0.3); laco('carro', 'lowpass', 190, 1.2); laco('rua', 'lowpass', 260, 0.4); laco('molhado', 'highpass', 3600, 0.5);
    this.radio = new Radio(c, comp, b); this.radio.mudou = (e, f) => this.trocouFaixa(e, f); this.radio.volume(this.volMusica); this.radio.estacao(this.volMusica ? this.est : null);
  }
  private lados: Record<string, StereoPannerNode> = {}; private ultimo!: WeakMap<AudioParam, number>; private radio?: Radio; private volMusica = 0; private est: Estacao | null = null;
  /** avisa o nome da faixa que começou */ trocouFaixa: (estacao: string, faixa: string) => void = () => {};
  musica(e: Estacao | null, vol: number) { this.est = e; this.volMusica = vol; this.radio?.volume(vol); this.radio?.estacao(vol ? e : null); }
  get tocando() { return this.radio?.faixa ?? ''; }
  /** só mexe no som quando o valor mudou de verdade: poupa o processador */
  private vai(p: AudioParam, v: number, k = 0.03) { const a = this.ultimo.get(p); if (a !== undefined && Math.abs(a - v) <= Math.abs(v) * 0.004 + 0.0004) return; this.ultimo.set(p, v); p.setTargetAtTime(v, this.c!.currentTime, k); }
  private ouve = { x: 0, z: 0, s: 0, c: 1 };
  /** de onde se escuta: posição e pra onde a câmera olha */
  escuta(x: number, z: number, rumo: number) { this.ouve = { x, z, s: Math.sin(rumo), c: Math.cos(rumo) }; }
  /** volume (some em `alcance` metros) e lado do fone, de -1 (esquerda) a 1 */
  daqui(q: Lugar, alcance: number): [number, number] { const o = this.ouve, dx = q.x - o.x, dz = q.z - o.z, d = Math.hypot(dx, dz); return [Math.max(0, 1 - d / alcance) ** 1.6, d < .5 ? 0 : (-dx * o.c + dz * o.s) / d * Math.min(.85, d / 6)]; }
  private sai(lado = 0): AudioNode { const c = this.c!; if (!lado || !c.createStereoPanner) return this.saida; const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, lado)); p.connect(this.saida); return p; }
  async decodifica(b: ArrayBuffer) { try { return this.c ? await this.c.decodeAudioData(b) : null; } catch { return null; } }
  private falando?: AudioBufferSourceNode; private falaG?: GainNode; private parado = false;
  /** toca a voz de um personagem (null = cala) e abaixa a rádio enquanto isso */
  fala(b: AudioBuffer | null, fim?: () => void) {
    const c = this.c; if (this.falando && c) { this.falando.onended = null; this.falaG!.gain.setTargetAtTime(0, c.currentTime, .012); this.falando.stop(c.currentTime + .07); this.falando = undefined; } if (!c || !b) { this.radio?.abaixa(this.parado ? .55 : 1); return; }
    const o = (this.falando = c.createBufferSource()), g = (this.falaG = c.createGain()); o.buffer = b; g.gain.value = 1.5; o.connect(g); g.connect(this.saida); this.radio?.abaixa(.22); o.onended = () => { if (this.falando === o) { this.falando = undefined; this.radio?.abaixa(this.parado ? .55 : 1); fim?.(); } }; o.start();
  }
  volume(v: number) { this.vol = v; if (this.c) this.saida.gain.setTargetAtTime(v, this.c.currentTime, 0.03); }
  /** desliga motor e ruídos sem parar o som do jogo (na garagem) */
  cala() { if (!this.c) return; for (const g of [this.motorG, ...Object.values(this.g), ...(this.sir ? [this.sir.g] : [])]) this.vai(g.gain, 0, 0.05); }
  /** jogo parado (ajustes, mapa, celular): cala a rua, e a rádio continua mais baixa */
  pausa(v: boolean) { this.parado = v; if (v) this.cala(); if (!this.falando) this.radio?.abaixa(v ? .55 : 1); }
  /** aba escondida: para tudo, pra não gastar bateria */
  dorme(v: boolean) { if (this.c) void (v ? this.c.suspend() : this.c.resume()); }
  /** o iPhone para o som depois de uma ligação: o próximo toque na tela religa */
  acorda() { if (this.c && this.c.state !== 'running' && !document.hidden) void this.c.resume(); }
  quadro(o: { rpm: number; gas: number; pneu: number; terra: number; vel: number; corta: boolean; motor: number; arrasta: number; festa: boolean; dt: number; chuva: number; carro: number; lado: number; rua: number; marcha: number; troca: boolean }) {
    if (!this.c) return; const vai = (p: AudioParam, v: number, k = 0.03) => this.vai(p, v, k), quatro = this.tipo === 'quatro', C = this.camadas;
    /* a lenta gravada é mais alta que a do painel: o som vai de 2400 a 14200 */ const rpm = quatro ? 2400 + Math.max(0, o.rpm - 1300) * 0.915 : Math.max(700, o.rpm);
    /* mistura as duas camadas vizinhas do giro atual */
    this.cam.forEach((q, i) => { const a = C[i - 1] ?? 0, z = C[i + 1] ?? 99999; let v = rpm <= q.r ? (i ? (rpm - a) / (q.r - a) : 1) : (z - rpm) / (z - q.r); if (i === C.length - 1 && rpm > q.r) v = 1; vai(q.g.gain, Math.sqrt(Math.max(0, Math.min(1, v))), 0.02); vai(q.s.playbackRate, (rpm / q.r) * this.tom, 0.02); });
    if (quatro && this.corte) {
      this.noCorte = o.corta ? 0.22 : Math.max(0, this.noCorte - o.dt); const k = this.noCorte > 0 ? 1 : 0, rasga = o.gas * Math.max(0, Math.min(1, (rpm - 3500) / 7000)) * 0.5;
      vai(this.corte.g.gain, k ? 1.15 : rasga, 0.03); vai(this.corte.s.playbackRate, k ? 1 : 0.7 + Math.min(1, rpm / 13000) * 0.35, 0.05); if (k) for (const q of this.cam) vai(q.g.gain, 0, 0.03);
      vai(this.filtro.frequency, (2200 + rpm * 0.25 + o.gas * 6000) * this.agudo); vai(this.motorG.gain, o.motor * this.volumeMoto * (0.65 + Math.min(1, rpm / 12000) * 0.2 + o.gas * 0.3) * (o.troca && o.gas > 0.4 ? 0.2 : 1), o.troca ? 0.005 : 0.025);
      if (o.marcha > this.marcha && o.gas > 0.4 && o.motor > 0) this.pancada(0.35, 900, 0.06);
    } else { vai(this.filtro.frequency, (420 + rpm * 0.16 + o.gas * 4200) * this.agudo); vai(this.motorG.gain, o.motor * this.volumeMoto * (0.2 + o.gas * 0.24) * (o.corta && Math.random() < 0.5 ? 0.12 : 1), o.corta ? 0.006 : 0.03); }
    this.marcha = o.marcha;
    /* fechou o gás com giro alto: estalos no escapamento */
    if (this.gasAntes > 0.5 && o.gas <= 0.5 && rpm > 5200 && this.tipo !== 'carro' && (!quatro || this.estalos)) this.estala = 0.7 + this.estalos * 0.5; this.gasAntes = o.gas; if (o.gas > 0.5) this.estala = 0; if (this.estala > 0) { this.estala -= o.dt; if (o.motor > 0 && Math.random() < o.dt * 13 * (1 + this.estalos * 0.6)) this.pancada((0.1 + Math.random() * 0.16) * (1 + this.estalos), 1500, 0.045); }
    vai(this.g.pneu.gain, o.pneu * 0.3); vai(this.g.terra.gain, o.terra * Math.min(0.35, o.vel * 0.03)); vai(this.g.vento.gain, Math.min(0.22, o.vel * o.vel * 0.0004)); vai(this.g.arrasta.gain, o.arrasta * 0.25); vai(this.g.chuva.gain, o.chuva * 0.075, 0.4); vai(this.g.molhado.gain, o.chuva * Math.min(0.09, o.vel * 0.006), 0.1); vai(this.g.carro.gain, o.carro * 0.55, 0.12); if (this.lados.carro) vai(this.lados.carro.pan, o.lado, .1); vai(this.g.rua.gain, o.rua * 0.05, 0.8);
    if (o.festa && Math.random() < o.dt * 22) this.pancada(0.05 + Math.random() * 0.07, 1500 + Math.random() * 1200, 0.03, 'bandpass');
  }
  /** dinheiro entrando (sobe) ou saindo (desce) */
  moeda(entra = true) { const c = this.c; if (!c) return; (entra ? [988, 1319, 1760] : [880, 660]).forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.085; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32); o.connect(g); g.connect(this.saida); o.start(t); o.stop(t + 0.34); }); }
  private sir?: { o: OscillatorNode; g: GainNode; p?: StereoPannerNode };
  /** sirene que sobe e desce; vol 0 desliga */
  sirene(vol: number, lado = 0) {
    const c = this.c; if (!c || (!this.sir && !vol)) return; if (!this.sir) { const o = c.createOscillator(), l = c.createOscillator(), k = c.createGain(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 900; l.type = 'triangle'; l.frequency.value = 0.42; k.gain.value = 330; l.connect(k); k.connect(o.frequency); f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = 0.9; g.gain.value = 0; o.connect(f); f.connect(g); const p = c.createStereoPanner?.(); if (p) { g.connect(p); p.connect(this.saida); } else g.connect(this.saida); o.start(); l.start(); this.sir = { o, g, p }; }
    this.vai(this.sir.g.gain, vol * 0.32, 0.12); if (this.sir.p) this.vai(this.sir.p.pan, lado, .15);
  }
  /** buzina de carro: duas notas curtas */
  buzina(vol: number, tom = 1, lado = 0) { const c = this.c; if (!c) return; const sai = this.sai(lado); for (const [ini, dur] of [[0, 0.13], [0.2, 0.3]]) for (const f of [392, 494]) { const o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(), t = c.currentTime + ini; o.type = 'square'; o.frequency.value = f * tom; l.type = 'lowpass'; l.frequency.value = 1500; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 0.1, t + 0.015); g.gain.setValueAtTime(vol * 0.1, t + dur - 0.03); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(l); l.connect(g); g.connect(sai); o.start(t); o.stop(t + dur + 0.02); } }
  /** uma nota curta que pode escorregar de uma altura pra outra */
  private nota(vol: number, de: number, ate: number, dur: number, o: { tipo?: OscillatorType; lado?: number; em?: number; ataque?: number } = {}) { const c = this.c; if (!c || vol <= .001) return; const w = c.createOscillator(), g = c.createGain(), t = c.currentTime + (o.em ?? 0); w.type = o.tipo ?? 'sine'; w.frequency.setValueAtTime(de, t); if (ate !== de) w.frequency.exponentialRampToValueAtTime(ate, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (o.ataque ?? .004)); g.gain.exponentialRampToValueAtTime(.0008, t + dur); w.connect(g); g.connect(this.sai(o.lado)); w.start(t); w.stop(t + dur + .02); }
  /** toque de botão */
  clique() { this.nota(.16, 1500, 900, .045, { tipo: 'triangle' }); }
  /** sola no chão: calcanhar e ponta */
  passo(correndo: boolean, terra: boolean) { const v = (correndo ? .3 : .19) * (.8 + Math.random() * .4); this.pancada(v, terra ? 520 : 760 + Math.random() * 260, .05, 'bandpass'); this.nota(v * .8, 110, 62, .06); this.pancada(v * (terra ? .7 : .45), terra ? 2200 : 3600, terra ? .09 : .035, 'bandpass', 0, .045); }
  porta() { this.nota(.4, 150, 58, .13); this.pancada(.32, 700, .09); this.pancada(.16, 2700, .03, 'bandpass', 0, .012); this.pancada(.12, 3400, .025, 'bandpass', 0, .07); }
  /** lata amassando: quanto mais forte, mais grave e com mais caco */
  batida(forca: number, lado = 0) { const f = Math.max(.1, Math.min(1, forca)); this.nota(.65 * f, 135, 42, .2 + f * .15, { lado }); this.pancada(.7 * f, 900 + f * 700, .14 + f * .16, 'lowpass', lado); for (const h of [417, 683, 1190]) this.nota(.07 * f, h * (.96 + Math.random() * .08), h * .94, .16 + f * .22, { tipo: 'triangle', lado }); if (f > .45) for (let k = 0; k < 6; k++) this.nota(.05 * f, 2600 + Math.random() * 3800, 2400, .05, { em: .04 + Math.random() * .3, lado }); }
  /** soldador, esmerilhadeira, chave: barulho curto de metal */
  metal(vol: number, lado = 0) { this.pancada(vol, 1800 + Math.random() * 2200, .05 + Math.random() * .1, 'bandpass', lado); this.nota(vol * .35, 1400 + Math.random() * 900, 1300, .12, { tipo: 'triangle', lado }); }
  tiro(a: 'pistola' | 'escopeta' | 'fuzil') { const e = a === 'escopeta', g = e ? 1 : a === 'fuzil' ? .75 : .85; this.pancada(g, 5200, .03); this.pancada(g * .95, e ? 520 : 950, e ? .3 : .16); this.nota(g * .75, e ? 170 : 240, 45, e ? .22 : .12); /* eco nos prédios */ this.pancada(g * .2, 700, .3, 'lowpass', -.6, .13); this.pancada(g * .13, 480, .5, 'lowpass', .6, .27); if (e) { this.pancada(.22, 2400, .04, 'bandpass', 0, .5); this.pancada(.26, 1900, .05, 'bandpass', 0, .64); } }
  explosao(q: Lugar, forte: boolean) { const [v, l] = this.daqui(q, forte ? 260 : 170); if (v <= 0) return; const g = v * (forte ? 1 : .8); this.pancada(g, 6000, .06, 'lowpass', l); this.nota(g, 92, 24, forte ? 1.3 : .8, { lado: l }); this.pancada(g * 1.9, 460, forte ? 1.5 : .9, 'lowpass', l, .02); this.pancada(g * 1.4, 200, 1.6, 'lowpass', -l, .35); for (let k = 0; k < (forte ? 14 : 7); k++) this.pancada(g * .12, 1800 + Math.random() * 3000, .04, 'bandpass', Math.random() * 2 - 1, .3 + Math.random() * 1.1); }
  bipe(q: Lugar) { const [v, l] = this.daqui(q, 60); this.nota(.22 * v, 2350, 2350, .06, { tipo: 'square', lado: l }); }
  apito(q: Lugar, agudo: boolean) { const [v, l] = this.daqui(q, 130); this.nota(.16 * v, agudo ? 1320 : 880, agudo ? 1250 : 930, .38, { tipo: 'square', lado: l, ataque: .012 }); }
  /** trovão: um estalo se caiu perto e depois o ronco que vai embora rolando */
  trovao(perto: number) { const l = Math.random() * 1.6 - .8; if (perto > .6) this.pancada(.5 * perto, 3000, .12, 'lowpass', l); let t = 0; for (let k = 0; k < 7; k++) { this.pancada((2.6 - k * .3) * (.4 + perto * .6), 130 + Math.random() * 190, .5 + Math.random() * .48, 'lowpass', l * (1 - k * .2), t); t += .16 + Math.random() * .4; } }
  private bicho = 2;
  /** passarinho de dia, grilo de noite; com chuva eles somem */
  bichos(dt: number, noite: number, chuva: number, vel: number) {
    if (!this.c || (this.bicho -= dt) > 0) return; const calmo = Math.max(0, 1 - vel / 14) * (1 - Math.min(1, chuva * 2)); this.bicho = noite > .6 ? .7 + Math.random() * 1.5 : 1.6 + Math.random() * 4.5; if (calmo < .1) return; const lado = Math.random() * 1.8 - .9, v = calmo * (.4 + Math.random() * .6);
    if (noite > .6) { const f = 4100 + Math.random() * 500; for (let k = 0; k < 4 + Math.floor(Math.random() * 3); k++) this.nota(.05 * v, f, f * .985, .038, { em: k * .058, lado, ataque: .008 }); }
    else { const f = 2500 + Math.random() * 1500, tipo = Math.floor(Math.random() * 3), n = tipo === 0 ? 2 : 3 + Math.floor(Math.random() * 4); for (let k = 0; k < n; k++) { const a = f * (tipo === 2 ? 1 + k * .08 : 1); this.nota(.075 * v, a, a * (tipo === 1 ? .72 : 1.32), tipo === 0 ? .17 : .075, { em: k * (tipo === 0 ? .26 : .105), lado, ataque: .015 }); } }
  }
  pancada(vol = 0.5, fr = 700, dur = 0.2, tipo: BiquadFilterType = 'lowpass', lado = 0, em = 0) { const c = this.c; if (!c || vol <= .001) return; const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), t = c.currentTime + em; s.buffer = this.chiado; s.loop = true; f.type = tipo; f.frequency.value = fr; g.gain.setValueAtTime(Math.min(3, vol), t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(this.sai(lado)); s.start(t, Math.random() * 0.9, dur); }
}
