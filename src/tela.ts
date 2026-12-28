/**
 * O que aparece na tela durante o jogo. O jeito "limpa" mostra só o que se usa toda hora; o jeito
 * "completa" mostra tudo. Em "Mexer na tela" a pessoa arrasta, muda o tamanho e esconde cada coisa.
 */
const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T, CHAVE = 'grau-na-quebrada-tela';
export interface Item { id: string; sel: string; nome: string; /** sem ele não dá pra jogar no toque ou voltar pros Ajustes: muda de lugar, mas não some */ fixo?: boolean }
export const ITENS: Item[] = [
  { id: 'setas', sel: '#setas', nome: 'Setinhas', fixo: true }, { id: 'gas', sel: '.b-gas', nome: 'Gás', fixo: true }, { id: 'disco', sel: '.b-disco', nome: 'Freio e ré', fixo: true }, { id: 'grau', sel: '.b-grau', nome: 'Grau' }, { id: 'derrapa', sel: '.b-derrapa', nome: 'Derrapar' }, { id: 'freioT', sel: '.b-freioT', nome: 'Freio de trás' }, { id: 'freioD', sel: '.b-freioD', nome: 'Freio da frente' }, { id: 'pe', sel: '.b-pe', nome: 'Pé no chão' },
  { id: 'mapa', sel: '#mini', nome: 'Mapa' }, { id: 'velocidade', sel: '#painel', nome: 'Velocidade' }, { id: 'angulo', sel: '#arco', nome: 'Ângulo do grau' }, { id: 'bolso', sel: '#bolso', nome: 'Dinheiro e gasolina' }, { id: 'topo', sel: '#topo', nome: 'Botões de cima', fixo: true }, { id: 'camera', sel: '#camera', nome: 'Botão Câmera' }, { id: 'volta', sel: '#volta', nome: 'Botão Voltar' }, { id: 'cheia', sel: '#cheia', nome: 'Botão Tela cheia' }, { id: 'online', sel: '#onlineBotao', nome: 'Botão Online' }, { id: 'fps', sel: '#fps', nome: 'Contador de FPS' },
];
/** estes ficam dentro dos botões de cima: só somem e voltam, não andam sozinhos */
const PRESOS = ['camera', 'volta', 'cheia'];
export interface Tela { /** esconde o ângulo, os pontos e a gasolina quando não importam */ quieta: boolean; fora: string[]; /** quanto cada coisa andou, em pedaços da tela, e o tamanho */ pos: Record<string, [number, number, number]>; forca: 1 | 2 | 3 }
export const LIMPA = ['freioT', 'freioD', 'pe', 'camera', 'volta', 'cheia', 'fps'];
export const nova = (): Tela => ({ quieta: true, fora: [...LIMPA], pos: {}, forca: 2 });
/** confere o que estava guardado; coisa estranha vira o padrão */
export function leTela(txt: string | null): Tela {
  const t = nova(); try { const g = JSON.parse(txt || 'null'); if (!g || typeof g !== 'object') return t; if (typeof g.quieta === 'boolean') t.quieta = g.quieta; if (Array.isArray(g.fora)) t.fora = ITENS.filter(i => !i.fixo && g.fora.includes(i.id)).map(i => i.id); if ([1, 2, 3].includes(g.forca)) t.forca = g.forca;
    for (const i of ITENS) { const p = g.pos?.[i.id]; if (Array.isArray(p) && p.length === 3 && p.every((v: unknown) => typeof v === 'number' && Number.isFinite(v)) && !PRESOS.includes(i.id)) t.pos[i.id] = [Math.max(-1, Math.min(1, p[0])), Math.max(-1, Math.min(1, p[1])), Math.max(.6, Math.min(1.6, p[2]))]; } } catch { /* guardado estragado */ } return t;
}
export const modeloDe = (t: Tela) => { const m = [...t.fora].sort().join(); return t.quieta && m === [...LIMPA].sort().join() ? 'limpa' : !t.quieta && !m ? 'completa' : ''; };

export class EditorDaTela {
  t: Tela; aberto = false; private sel = ''; private caixas = new Map<string, HTMLElement>(); private el = $('#editor'); private antes = '';
  constructor(private fechou: () => void) {
    let g: string | null = null; try { g = localStorage.getItem(CHAVE); } catch { /* sem armazenamento */ } this.t = leTela(g);
    const c = (s: string, f: () => void) => { $(s).onclick = e => { f(); (e.currentTarget as HTMLElement).blur(); }; };
    c('#edMenos', () => this.tamanho(-.1)); c('#edMais', () => this.tamanho(.1)); c('#edSome', () => { const i = this.item(); if (i && !i.fixo) { this.t.fora.push(i.id); this.sel = ''; this.muda(); } }); c('#edOriginal', () => { this.t = nova(); this.sel = ''; this.muda(); }); c('#edPronto', () => this.abre(false));
    /* a barrinha também sai da frente */ const b = $('#edBarra'), h = $('#edNome'); let p: [number, number] | null = null, o = [0, 0]; h.addEventListener('pointerdown', e => { p = [e.clientX - o[0], e.clientY - o[1]]; h.setPointerCapture(e.pointerId); }); h.addEventListener('pointermove', e => { if (!p) return; o = [e.clientX - p[0], e.clientY - p[1]]; b.style.translate = `${o[0]}px ${o[1]}px`; }); for (const n of ['pointerup', 'pointercancel'] as const) h.addEventListener(n, () => { p = null; });
    addEventListener('resize', () => { this.aplica(); if (this.aberto) this.desenha(); }); this.aplica();
  }
  private item() { return ITENS.find(i => i.id === this.sel); }
  private guarda() { try { localStorage.setItem(CHAVE, JSON.stringify(this.t)); } catch { /* sem armazenamento */ } }
  private muda() { this.aplica(); this.guarda(); if (this.aberto) this.desenha(); }
  modelo(m: 'limpa' | 'completa') { this.t.quieta = m === 'limpa'; this.t.fora = m === 'limpa' ? [...LIMPA] : []; this.muda(); } forca(v: 1 | 2 | 3) { this.t.forca = v; this.muda(); }
  aplica() {
    const w = innerWidth, h = innerHeight; document.body.classList.toggle('quieta', this.t.quieta); document.body.dataset.forca = String(this.t.forca);
    for (const i of ITENS) { const e = document.querySelector<HTMLElement>(i.sel); if (!e) continue; e.classList.toggle('fora', this.t.fora.includes(i.id)); const p = this.t.pos[i.id]; if (!p) { e.style.translate = e.style.scale = ''; continue; }
      e.style.scale = String(p[2]); e.style.translate = `${p[0] * w}px ${p[1] * h}px`; const r = e.getBoundingClientRect(); if (r.width) { /* celular de outro formato: não deixa nada sair da tela */ const dx = r.left < 2 ? 2 - r.left : r.right > w - 2 ? w - 2 - r.right : 0, dy = r.top < 2 ? 2 - r.top : r.bottom > h - 2 ? h - 2 - r.bottom : 0; if (dx || dy) e.style.translate = `${p[0] * w + dx}px ${p[1] * h + dy}px`; } }
  }
  private tamanho(d: number) { const i = this.item(); if (!i || PRESOS.includes(i.id)) return; const p = this.t.pos[i.id] ?? [0, 0, 1]; this.t.pos[i.id] = [p[0], p[1], Math.round(Math.max(.6, Math.min(1.6, p[2] + d)) * 10) / 10]; this.muda(); }
  abre(v: boolean) {
    this.aberto = v; this.el.classList.toggle('some', !v); document.body.classList.toggle('edita', v); const h = $('#hud'); if (v) { this.antes = h.className; h.classList.remove('a-pe', 'no-carro', 'some'); this.sel = ''; $('#edBarra').style.translate = ''; } else h.className = this.antes; this.aplica(); if (v) this.desenha(); else { for (const c of this.caixas.values()) c.remove(); this.caixas.clear(); this.guarda(); this.fechou(); }
  }
  private desenha() {
    for (const i of ITENS) {
      const r = document.querySelector(i.sel)?.getBoundingClientRect(); let c = this.caixas.get(i.id); if (!r || !r.width || this.t.fora.includes(i.id) || PRESOS.includes(i.id)) { c?.remove(); this.caixas.delete(i.id); continue; }
      if (!c) { c = document.createElement('div'); c.className = 'caixa'; c.setAttribute('role', 'button'); c.setAttribute('aria-label', i.nome); this.pega(c, i); this.el.prepend(c); this.caixas.set(i.id, c); } c.classList.toggle('on', i.id === this.sel); Object.assign(c.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: getComputedStyle(document.querySelector(i.sel)!).borderRadius === '50%' ? '50%' : '12px' });
    }
    const i = this.item(); $('#edNome').textContent = i ? i.nome : 'Toque numa coisa e arraste'; for (const [s, v] of [['#edMenos', !i], ['#edMais', !i], ['#edSome', !i || !!i.fixo]] as [string, boolean][]) $<HTMLButtonElement>(s).disabled = v;
    const l = $('#edFora'); l.replaceChildren(); for (const k of ITENS) if (this.t.fora.includes(k.id) && !document.querySelector(k.sel)?.classList.contains('some')) { const b = document.createElement('button'); b.textContent = '+ ' + k.nome; b.onclick = () => { this.t.fora = this.t.fora.filter(x => x !== k.id); this.sel = PRESOS.includes(k.id) ? '' : k.id; this.muda(); }; l.append(b); }
    /* os três botões de cima que podem sumir */ for (const k of PRESOS) { const it = ITENS.find(x => x.id === k)!, e = document.querySelector<HTMLElement>(it.sel); if (this.t.fora.includes(k) || !e?.offsetWidth) continue; const b = document.createElement('button'); b.className = 'tira'; b.textContent = '− ' + it.nome; b.onclick = () => { this.t.fora.push(k); this.muda(); }; l.append(b); }
  }
  private pega(c: HTMLElement, i: Item) {
    let id = -1, x = 0, y = 0, p: [number, number, number] = [0, 0, 1], r0 = new DOMRect(); c.addEventListener('pointerdown', e => { if (id !== -1) return; e.preventDefault(); id = e.pointerId; try { c.setPointerCapture(id); } catch { /* sem captura */ } x = e.clientX; y = e.clientY; p = [...(this.t.pos[i.id] ?? [0, 0, 1])]; r0 = c.getBoundingClientRect(); this.sel = i.id; this.desenha(); });
    c.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const w = innerWidth, h = innerHeight, dx = Math.max(2 - r0.left, Math.min(w - 2 - r0.right, e.clientX - x)), dy = Math.max(2 - r0.top, Math.min(h - 2 - r0.bottom, e.clientY - y)); if (Math.abs(dx) + Math.abs(dy) < 3 && !this.t.pos[i.id]) return; this.t.pos[i.id] = [p[0] + dx / w, p[1] + dy / h, p[2]]; this.aplica(); this.desenha(); });
    for (const n of ['pointerup', 'pointercancel'] as const) c.addEventListener(n, e => { if (e.pointerId === id) { id = -1; this.guarda(); } });
  }
}
