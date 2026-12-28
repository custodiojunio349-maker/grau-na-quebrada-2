/**
 * A rádio do jogo. Nenhuma gravação: cada faixa é composta por estas regras e
 * tocada por instrumentos feitos de ondas. A faixa é montada uma vez só e fica
 * em laço, então tocar música quase não gasta o processador do celular.
 */
export type Estacao = 'laje' | 'estrada' | 'varanda';
export type Instrumento = 'bumbo' | 'caixa' | 'palma' | 'chimbal' | 'aberto' | 'tambor' | 'agogo' | 'aro' | 'grave' | 'baixo' | 'pluck' | 'corda' | 'coro' | 'solo';
/** quando e quanto dura vêm em semicolcheias (16 por compasso); altura no padrão MIDI */
export interface Nota { t: number; d: number; i: Instrumento; n: number; v: number; p: number }
export interface Faixa { nome: string; bpm: number; compassos: number; notas: Nota[] }
export const ESTACOES: Record<Estacao, { nome: string; faixas: { nome: string; bpm: number; tom: number; graus: number[]; semente: number }[] }> = {
  laje: { nome: 'Rádio Laje', faixas: [{ nome: 'Pipa no Fio', bpm: 130, tom: 45, graus: [0, 0, 5, 4], semente: 11 }, { nome: 'Caixa d\'Água', bpm: 132, tom: 43, graus: [0, 3, 0, 4], semente: 27 }, { nome: 'Fio Desencapado', bpm: 128, tom: 47, graus: [0, 5, 3, 4], semente: 42 }] },
  estrada: { nome: 'Rádio Estrada', faixas: [{ nome: 'Farol Alto', bpm: 108, tom: 45, graus: [0, 5, 2, 6], semente: 5 }, { nome: 'Serra Acima', bpm: 112, tom: 40, graus: [0, 3, 5, 6], semente: 18 }, { nome: 'Última Balsa', bpm: 104, tom: 42, graus: [0, 2, 5, 4], semente: 33 }] },
  varanda: { nome: 'Rádio Varanda', faixas: [{ nome: 'Café Coado', bpm: 84, tom: 48, graus: [0, 5, 1, 4], semente: 7 }, { nome: 'Rede Armada', bpm: 80, tom: 43, graus: [0, 3, 1, 4], semente: 21 }, { nome: 'Chuva na Telha', bpm: 88, tom: 46, graus: [0, 2, 3, 4], semente: 39 }] },
};
/** sorteio que sempre dá a mesma sequência pra mesma semente */
const dado = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const MENOR = [0, 2, 3, 5, 7, 8, 10], MAIOR = [0, 2, 4, 5, 7, 9, 11];
const COMPASSOS = 16;

/** escreve a partitura de uma faixa */
export function compoe(e: Estacao, qual: number): Faixa {
  const L = ESTACOES[e].faixas, f = L[((qual % L.length) + L.length) % L.length], r = dado(f.semente), N: Nota[] = [], esc = e === 'varanda' ? MAIOR : MENOR;
  const toca = (t: number, i: Instrumento, n: number, v: number, d = 1, p = 0) => { N.push({ t, d, i, n, v, p }); }, grau = (g: number, o = 0) => f.tom + esc[((g % 7) + 7) % 7] + 12 * (Math.floor(g / 7) + o), acorde = (c: number) => f.graus[Math.floor(c / (e === 'laje' ? 1 : 2)) % 4];
  /* uma frase de melodia de dois compassos, repetida e respondida: é o que faz grudar */
  const frase = (n: number, de: number, ate: number, tempos: number[]) => { let g = de + Math.floor(r() * 3); return tempos.filter(() => r() < n).map(t => { g += Math.floor(r() * 5) - 2; g = g < de ? de + 1 : g > ate ? ate - 1 : g; return [t, g] as const; }); };
  if (e === 'laje') {
    const A = frase(.8, 0, 6, [0, 3, 6, 8, 11, 14, 16, 19, 22, 24, 27, 30]), B = frase(.6, 3, 9, [0, 2, 4, 7, 10, 12, 16, 18, 20, 23, 26, 28]);
    for (let c = 0; c < COMPASSOS; c++) {
      const T = c * 16, g = acorde(c), parte = c >> 2, cheio = parte !== 2, vira = c % 4 === 3;
      if (cheio || c % 2) for (const t of [0, 3, 6, 10]) toca(T + t, 'bumbo', 36, t ? .8 : 1); for (const t of cheio ? [4, 7, 12, 15] : [4, 12]) toca(T + t, t % 4 ? 'palma' : 'caixa', 50, t % 4 ? .4 : .75);
      for (const [t, n] of [[0, 45], [3, 45], [6, 50], [8, 45], [11, 52], [14, 50]]) if (parte !== 0 || t > 5) toca(T + t, 'tambor', n, .5, 1, (n - 48) * .08); for (let t = 0; t < 16; t += 2) toca(T + t, 'chimbal', 80, t % 4 ? .32 : .16, 1, .25);
      if (cheio) for (const [t, d] of [[0, 3], [3, 3], [6, 4], [10, 3]]) toca(T + t, 'grave', grau(g, -1), .85, d); else toca(T, 'grave', grau(g, -1), .7, 12);
      if (parte % 2) for (const t of [2, 5, 10, 13]) toca(T + t, 'agogo', t % 4 === 2 ? 79 : 84, .22, 1, -.35); if (vira) for (const [k, t] of [12, 13, 14, 15].entries()) toca(T + t, 'tambor', 55 - k * 3, .5 + k * .1);
      if (parte && c % 2 === 0) for (const [t, m] of parte === 2 ? B : A) toca(T + t, parte === 3 ? 'solo' : 'pluck', grau(m + (parte === 2 ? g : 0), 2), .42, 2, t % 8 < 4 ? -.2 : .2);
    }
  } else if (e === 'estrada') {
    const A = frase(.75, 2, 9, [0, 4, 6, 10, 12, 16, 20, 22, 26, 28]), arp = [0, 2, 4, 7, 4, 2, 7, 4];
    for (let c = 0; c < COMPASSOS; c++) {
      const T = c * 16, g = acorde(c), parte = c >> 2; if (parte) for (const t of [0, 4, 8, 12]) toca(T + t, 'bumbo', 36, .9); if (parte) for (const t of [4, 12]) toca(T + t, 'caixa', 50, .75); for (let t = 2; t < 16; t += 4) toca(T + t, 'aberto', 80, .2, 1, .2); if (parte > 1) for (let t = 0; t < 16; t++) toca(T + t, 'chimbal', 80, t % 2 ? .1 : .18, 1, -.2);
      for (let t = 0; t < 16; t += 2) toca(T + t, 'baixo', grau(g, t % 8 === 6 ? 0 : -1), .6, 1.6); if (c % 2 === 0) for (const k of [0, 2, 4]) toca(T, 'coro', grau(g + k, 1), .3, 31, k === 0 ? 0 : k === 2 ? -.5 : .5);
      if (parte !== 2) for (let t = 0; t < 16; t += 2) toca(T + t, 'pluck', grau(g + arp[t / 2], 1), .24, 1.5, t % 4 ? .45 : -.45); if ((parte === 1 || parte === 3) && c % 2 === 0) for (const [t, m] of A) toca(T + t, 'solo', grau(m + (c % 4 === 2 ? 1 : 0), 2), .34, 3); if (c % 8 === 7) for (const t of [8, 10, 12, 13, 14, 15]) toca(T + t, 'tambor', 58 - t, .7, 1, (t - 12) * .1);
    }
  } else {
    const A = frase(.7, 2, 9, [0, 3, 6, 10, 14, 18, 20, 24, 27]);
    for (let c = 0; c < COMPASSOS; c++) {
      const T = c * 16, g = acorde(c), parte = c >> 2; for (const [t, v] of [[0, .6], [6, .35], [8, .55], [14, .35]]) toca(T + t, 'bumbo', 36, v); /* batida de violão: três notas de um lado, duas do outro */ for (const t of c % 2 ? [2, 5, 10, 13] : [0, 3, 6, 10, 13]) { toca(T + t, 'aro', 70, .3, 1, .3); for (const k of [0, 2, 4, 6]) toca(T + t + k * .06, 'corda', grau(g + k, 1), .26, 2.4, -.25 + k * .05); }
      for (let t = 0; t < 16; t += 2) toca(T + t, 'chimbal', 82, t % 4 ? .1 : .06, 1, -.3); toca(T, 'baixo', grau(g, -1), .55, 5); toca(T + 6, 'baixo', grau(g + 4, -2), .4, 2); toca(T + 8, 'baixo', grau(g + 4, -2), .5, 6);
      if (parte && c % 2 === 0) for (const [t, m] of A) if (parte !== 2 || t < 16) toca(T + t, parte === 2 ? 'coro' : 'corda', grau(m, 2), parte === 2 ? .2 : .5, 4, .2);
    }
  }
  const fim = COMPASSOS * 16; return { nome: f.nome, bpm: f.bpm, compassos: COMPASSOS, notas: N.filter(n => n.t < fim).sort((a, b) => a.t - b.t) };
}
export const duracao = (f: Faixa) => (f.compassos * 4 * 60) / f.bpm;

const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
function toca(c: BaseAudioContext, sai: AudioNode, chiado: AudioBuffer, n: Nota, t: number, passo: number) {
  let alvo = sai; if (n.p && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = n.p; p.connect(sai); alvo = p; } const dur = n.d * passo;
  const env = (v: number, ataque: number, some: number) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * n.v, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + some); g.connect(alvo); return g; }, filtro = (tipo: BiquadFilterType, f: number, q: number, p: AudioNode) => { const k = c.createBiquadFilter(); k.type = tipo; k.frequency.value = f; k.Q.value = q; k.connect(p); return k; };
  const onda = (tipo: OscillatorType, f: number, p: AudioNode, fim: number, det = 0) => { const o = c.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(p); o.start(t); o.stop(t + fim); return o; }, ruido = (p: AudioNode, fim: number) => { const s = c.createBufferSource(); s.buffer = chiado; s.connect(p); s.start(t, (n.t * .137) % .6, fim); };
  switch (n.i) {
    case 'bumbo': { const o = onda('sine', 130, env(1, .003, .24), .28); o.frequency.exponentialRampToValueAtTime(44, t + .09); break; }
    case 'caixa': ruido(filtro('highpass', 1400, .5, env(.5, .001, .16)), .2); onda('triangle', 190, env(.4, .001, .09), .12); break;
    case 'palma': for (const k of [0, .011, .022]) { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(.55 * n.v, t + k); g.gain.exponentialRampToValueAtTime(.0001, t + k + (k > .02 ? .12 : .012)); g.connect(alvo); ruido(filtro('bandpass', 1500, 1.1, g), .18); } break;
    case 'chimbal': ruido(filtro('highpass', 7200, .7, env(.6, .001, .04)), .06); break;
    case 'aberto': ruido(filtro('highpass', 6400, .7, env(.6, .001, .2)), .24); break;
    case 'aro': ruido(filtro('bandpass', 2600, 3, env(.8, .001, .03)), .05); onda('triangle', 830, env(.3, .001, .025), .04); break;
    case 'tambor': { const f = hz(n.n), o = onda('sine', f * 1.7, env(.75, .002, .15), .2); o.frequency.exponentialRampToValueAtTime(f, t + .05); ruido(filtro('bandpass', 900, 1, env(.2, .001, .03)), .05); break; }
    case 'agogo': { const f = hz(n.n), g = filtro('bandpass', f, 5, env(1, .002, .13)); onda('square', f, g, .16); onda('square', f * 1.504, g, .16); break; }
    case 'grave': { const f = hz(n.n), g = env(.8, .006, Math.max(.12, dur)); const o = onda('sine', f * 1.5, g, dur + .06); o.frequency.exponentialRampToValueAtTime(f, t + .04); /* um pouco de harmônico, senão some na caixinha do celular */ onda('triangle', f * 2, filtro('lowpass', 700, .5, env(.32, .006, Math.max(.1, dur * .7))), dur + .06); break; }
    case 'baixo': { const g = filtro('lowpass', 900, 3, env(.55, .008, dur + .06)); g.frequency.exponentialRampToValueAtTime(260, t + dur * .8 + .02); onda('sawtooth', hz(n.n), g, dur + .1); onda('square', hz(n.n) * 2, g, dur + .1, 5); break; }
    case 'pluck': { const g = filtro('lowpass', 3600, 2, env(.5, .003, .24)); g.frequency.exponentialRampToValueAtTime(500, t + .2); onda('sawtooth', hz(n.n), g, .28, -6); onda('square', hz(n.n), g, .28, 6); break; }
    case 'corda': { const f = hz(n.n), g = env(.5, .004, .5 + dur * .5); onda('triangle', f, g, .6 + dur * .5); onda('sine', f * 2.003, env(.16, .002, .22), .26); onda('sine', f * 3.01, env(.07, .001, .1), .14); break; }
    case 'coro': { const g = c.createGain(), k = filtro('lowpass', 1300, .6, g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3 * n.v, t + dur * .25); g.gain.setValueAtTime(.3 * n.v, t + dur * .75); g.gain.linearRampToValueAtTime(0, t + dur); g.connect(alvo); for (const d of [-11, 0, 12]) onda('sawtooth', hz(n.n), k, dur + .02, d); break; }
    case 'solo': { const g = filtro('lowpass', 2600, 1, env(.42, .015, dur + .12)), o = onda('square', hz(n.n), g, dur + .16), l = c.createOscillator(), k = c.createGain(); l.frequency.value = 5.6; k.gain.value = hz(n.n) * .007; l.connect(k); k.connect(o.frequency); l.start(t); l.stop(t + dur + .16); onda('triangle', hz(n.n), g, dur + .16, 7); break; }
  }
}
/** monta o som da faixa; o que sobra depois do fim volta pro começo, então o laço não tem emenda */
async function monta(f: Faixa, chiado: AudioBuffer, taxaDoAparelho: number): Promise<AudioBuffer> {
  const C = window.OfflineAudioContext || (window as any).webkitOfflineAudioContext, T = duracao(f), passo = 60 / f.bpm / 4, RABO = 1.6; let c: OfflineAudioContext, taxa = 32000; try { c = new C(2, Math.ceil((T + RABO) * taxa), taxa); } catch { taxa = taxaDoAparelho; c = new C(2, Math.ceil((T + RABO) * taxa), taxa); }
  const s = c.createGain(), k = c.createDynamicsCompressor(); s.gain.value = f.bpm < 95 ? .85 : .55; k.threshold.value = -14; k.ratio.value = 5; s.connect(k); k.connect(c.destination); for (const n of f.notas) toca(c, s, chiado, n, n.t * passo + .001, passo);
  const b = await new Promise<AudioBuffer>((ok, nao) => { c.oncomplete = e => ok(e.renderedBuffer); try { const p = c.startRendering() as Promise<AudioBuffer> | undefined; p?.catch?.(nao); } catch (e) { nao(e); } }), n = Math.round(T * taxa), r = c.createBuffer(2, n, taxa);
  for (let i = 0; i < 2; i++) { const a = b.getChannelData(i), d = r.getChannelData(i); d.set(a.subarray(0, n)); for (let q = n; q < a.length; q++) d[q - n] += a[q]; } return r;
}

/** o aparelho de rádio: uma estação por vez, trocando de faixa sozinho */
export class Radio {
  /** nome da faixa que começou a tocar */ mudou: (estacao: string, faixa: string) => void = () => {}; faixa = '';
  private g?: GainNode; private atual?: { s: AudioBufferSourceNode; g: GainNode }; private est: Estacao | null = null; private k = -1; private vez = 0; private vol = 0; private baixa = 1; private relogio = 0;
  constructor(private c: AudioContext, sai: AudioNode, private chiado: AudioBuffer) { this.g = c.createGain(); this.g.gain.value = 0; this.g.connect(sai); }
  volume(v: number) { this.vol = v; this.poe(); }
  /** abaixa a música quando outra coisa pede atenção */
  abaixa(v: number) { if (v === this.baixa) return; this.baixa = v; this.poe(); }
  private poe() { this.g!.gain.setTargetAtTime(this.vol * this.baixa, this.c.currentTime, .25); }
  estacao(e: Estacao | null) { if (e === this.est) return; this.est = e; this.vez++; clearTimeout(this.relogio); this.k = Math.floor(Math.random() * 3) - 1; this.para(); if (e) void this.proxima(); }
  private para() { const a = this.atual; if (!a) return; this.atual = undefined; const t = this.c.currentTime; a.g.gain.setTargetAtTime(0, t, .25); a.s.stop(t + 1.4); }
  private async proxima() {
    const e = this.est!, vez = this.vez, f = compoe(e, ++this.k); let b: AudioBuffer; try { b = await monta(f, this.chiado, this.c.sampleRate); } catch { return; /* sem música, o jogo segue */ } if (vez !== this.vez) return;
    this.para(); const s = this.c.createBufferSource(), g = this.c.createGain(), t = this.c.currentTime; s.buffer = b; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .8); s.connect(g); g.connect(this.g!); s.start(); this.atual = { s, g }; this.faixa = f.nome; this.mudou(ESTACOES[e].nome, f.nome);
    /* três voltas e vem a próxima; se o som estiver parado (aba escondida), espera mais um pouco */ const fim = t + duracao(f) * 3, confere = () => { if (vez !== this.vez) return; const falta = fim - this.c.currentTime; if (falta < .5) void this.proxima(); else this.relogio = window.setTimeout(confere, Math.min(falta, 8) * 1000); }; confere();
  }
}
