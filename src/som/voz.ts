import { chaveVoz } from '../falas';
import type { Quem } from '../missoes';
import type { Som } from './motor';

/** Vozes dos personagens. Cada um tem um arquivo só dele, que só é baixado quando a gente chega perto ou quando ele vai falar. */
export class Voz {
  liga = true; /** quantas falas já tocou (os testes usam) */ tocou = 0; private pedidos = new Map<Quem, Promise<Record<string, string>>>(); private prontas = new Map<string, AudioBuffer>(); private vez = 0;
  constructor(private som: Som) {}
  carrega(q: Quem) {
    if (!this.liga) return Promise.resolve({}); let p = this.pedidos.get(q); if (p) return p;
    p = new Promise(ok => { const s = document.createElement('script'), W = window as unknown as { VOZES?: Record<string, Record<string, string>> }; s.src = `assets/vozes/${q}.js`; s.onload = () => ok(W.VOZES?.[q] ?? {}); s.onerror = () => { this.pedidos.delete(q); ok({}); }; document.head.append(s); }); this.pedidos.set(q, p); return p;
  }
  /** fala uma frase; se outra estiver tocando, corta. `rosto` mexe enquanto a voz toca */
  async fala(q: Quem, texto: string, rosto?: HTMLElement) {
    this.cala(); if (!this.liga) return; const vez = this.vez, k = chaveVoz(texto); let b = this.prontas.get(k);
    if (!b) { const t = (await this.carrega(q))[k]; if (!t) return; const r = atob(t), u = new Uint8Array(r.length); for (let i = 0; i < u.length; i++) u[i] = r.charCodeAt(i); const d = await this.som.decodifica(u.buffer); if (!d) return; this.prontas.set(k, (b = d)); if (this.prontas.size > 12) this.prontas.delete(this.prontas.keys().next().value!); }
    if (vez !== this.vez) return; rosto?.classList.add('fala'); this.rosto = rosto; this.som.fala(b, () => { if (vez === this.vez) this.cala(); }); this.tocou++;
  }
  private rosto?: HTMLElement;
  cala() { this.vez++; this.rosto?.classList.remove('fala'); this.rosto = undefined; this.som.fala(null); }
}
