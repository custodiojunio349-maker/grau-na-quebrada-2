/** Aula rápida da primeira vez: um passo por vez, e só anda quando a pessoa consegue fazer. */
const CHAVE = 'grau-na-quebrada-aula', $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
export interface Momento { v: number; gas: number; dir: number; grau: number; /** quanto está freando */ freio: number; controle: boolean; naMoto: boolean; cidade: boolean; abriuCelular: boolean }
export interface Licao { toque: string; tecla: string; /** quanto falta, de 0 a 1 por segundo */ fez(m: Momento): boolean; /** segundos fazendo pra valer */ tempo: number; soCidade?: boolean; /** só com o grau controlado */ soControle?: boolean }
export const LICOES: Licao[] = [
  { toque: 'Segure o <b>GÁS</b> pra andar', tecla: 'Segure <b>W</b> pra andar', fez: m => m.gas > .2 && m.v > 3, tempo: .8 },
  { toque: 'Segure uma <b>setinha</b> pra virar a moto', tecla: 'Vire com <b>A</b> e <b>D</b>', fez: m => Math.abs(m.dir) > .3 && m.v > 2, tempo: .7 },
  { toque: 'Pegue uns 20 km/h e toque no <b>botão do piloto</b>: é o grau', tecla: 'Pegue uns 20 km/h e aperte <b>Espaço</b>: é o grau', fez: m => m.grau > .25, tempo: .9 },
  { toque: 'A frente não para de subir! Dê toques no <b>FREIO E RÉ</b> pra segurar no verde', tecla: 'A frente não para de subir! Dê toques no <b>Q</b> pra segurar no verde', fez: m => m.freio > 0 && m.grau > .3, tempo: .25, soControle: true },
  { toque: 'É isso! Pra descer, toque no <b>botão do piloto</b> de novo', tecla: 'É isso! Pra descer, aperte <b>Espaço</b> de novo', fez: m => m.grau < .06, tempo: .3 },
  { toque: 'Abra o <b>Celular</b> lá em cima: é lá que ficam os trabalhos', tecla: 'Aperte <b>T</b>: no celular ficam os trabalhos', fez: m => m.abriuCelular, tempo: 0, soCidade: true },
];
export class Aula {
  /** qual lição está na tela; -1 = nenhuma */ k = -1; private ja = 0; private folga = 0; private cartao = $('#aula'); private toque = matchMedia('(pointer: coarse)').matches;
  constructor(private acabou: () => void) { $('#pulaAula').onclick = e => { (e.currentTarget as HTMLElement).blur(); this.fecha(); }; }
  get feita() { try { return localStorage.getItem(CHAVE) === '1'; } catch { return true; } }
  comeca() { this.k = 0; this.ja = this.folga = 0; this.pinta(); }
  /** sai da tela sem marcar como feita (trocou de modo) */
  some() { this.k = -1; this.pinta(); }
  private fecha() { this.k = -1; this.pinta(); try { localStorage.setItem(CHAVE, '1'); } catch { /* sem armazenamento */ } this.acabou(); }
  private pinta() { const l = LICOES[this.k]; this.cartao.classList.toggle('some', !l); if (l) { $('#aulaT').innerHTML = this.toque ? l.toque : l.tecla; $('#aulaN').textContent = `${this.k + 1}`; this.cartao.classList.remove('feito'); } }
  quadro(dt: number, m: Momento) {
    const l = LICOES[this.k]; if (!l) return; if (this.folga > 0) { if ((this.folga -= dt) <= 0) { do this.k++; while (LICOES[this.k] && (LICOES[this.k].soCidade && !m.cidade || LICOES[this.k].soControle && !m.controle)); this.ja = 0; if (this.k >= LICOES.length) this.fecha(); else this.pinta(); } return; }
    if (!m.naMoto && !l.soCidade) return; if (l.fez(m) && (this.ja += dt) >= l.tempo) { this.folga = .7; this.cartao.classList.add('feito'); }
  }
}
