import type { Sala } from './online';

/**
 * Ligação com o servidor próprio do jogo (pasta `servidor`), usada só na versão feita com `npm run build:site`.
 * A posição vai em 15 bytes, porque é o que mais se repete; nome, moto e cores só vão quando mudam.
 */
type Campos = Record<string, unknown>;
export const BYTES = 15;
const lim = (v: number, m: number) => Math.max(-m, Math.min(m, Math.round(Number.isFinite(v) ? v : 0))), PI2 = Math.PI * 2;
/** p = [modo, x, y, z, rumo, ang, inclina, alto, v, guidao], do jeito que `escreve` monta */
/** posições viajam em pedaços de 1/24 de metro: cabe até 1365 m pra cada lado (igual no servidor/salas.mjs) */
export const ESCALA = 24;
export function empacota(p: number[]): Uint8Array<ArrayBuffer> { const b = new Uint8Array(BYTES), d = new DataView(b.buffer); d.setUint8(0, lim(p[0], 3)); d.setInt16(1, lim(p[1] * ESCALA, 32767)); d.setInt16(3, lim(p[2] * 100, 32767)); d.setInt16(5, lim(p[3] * ESCALA, 32767)); d.setInt16(7, lim((p[4] - Math.round(p[4] / PI2) * PI2) * 10000, 32767)); d.setInt8(9, lim(p[5] * 60, 127)); d.setInt8(10, lim(p[6] * 70, 127)); d.setInt8(11, lim(p[7] * 60, 127)); d.setInt16(12, lim(p[8] * 100, 32767)); d.setInt8(14, lim(p[9] * 100, 127)); return b; }
export function abre(d: DataView, i: number): number[] { return [d.getUint8(i), d.getInt16(i + 1) / ESCALA, d.getInt16(i + 3) / 100, d.getInt16(i + 5) / ESCALA, d.getInt16(i + 7) / 10000, d.getInt8(i + 9) / 60, d.getInt8(i + 10) / 70, d.getInt8(i + 11) / 60, d.getInt16(i + 12) / 100, d.getInt8(i + 14) / 100]; }

/** entra numa sala do servidor; se a conexão cair, tenta de novo sozinho */
export function salaPropria(modo: string, endereco = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/sala`): Promise<Sala> {
  return new Promise((entrou, erro) => {
    const outros = new Map<number, { f: Campos; p: number[] | null }>(), ouve = new Set<() => void>(), liga = new Set<(v: boolean) => void>(); let ws: WebSocket, vivo = true, dentro = false, ja = false, espera = 1, ficha = '', eu: Campos = {}, relogio = 0;
    const avisa = () => { for (const f of ouve) f(); }, muda = (v: boolean) => { if (v === dentro) return; dentro = v; for (const f of liga) f(v); };
    const manda = () => { if (!dentro || ws.readyState !== 1 || !Array.isArray(eu.p)) return; const { n, f, g, s, m, a } = eu, t = JSON.stringify({ n, f, g, s, m, a }); if (t !== ficha) { ficha = t; ws.send(t); } ws.send(empacota(eu.p as number[])); };
    const conecta = () => {
      ws = new WebSocket(`${endereco}?m=${encodeURIComponent(modo)}`); ws.binaryType = 'arraybuffer'; const este = ws;
      ws.onmessage = e => {
        if (este !== ws || !vivo) return; if (typeof e.data !== 'string') { const d = new DataView(e.data as ArrayBuffer); for (let i = 0; i + 2 + BYTES <= d.byteLength; i += 2 + BYTES) { const o = outros.get(d.getUint16(i)); if (o) o.p = abre(d, i + 2); } return; }
        let j: any; try { j = JSON.parse(e.data); } catch { return; } if (j.eu !== undefined) { outros.clear(); ficha = ''; espera = 1; muda(true); if (!ja) { ja = true; entrou(sala); } manda(); } else if (j.sai !== undefined) outros.delete(j.sai); else if (j.id !== undefined && j.q) outros.set(j.id, { f: j.q, p: outros.get(j.id)?.p ?? null }); avisa();
      };
      ws.onclose = () => { if (este !== ws || !vivo) return; outros.clear(); muda(false); avisa(); if (!ja) { vivo = false; erro({ code: 'caiu' }); return; } relogio = window.setTimeout(conecta, espera * 1000 * (.7 + Math.random() * .6)); espera = Math.min(15, espera * 2); };
    };
    const sala: Sala = {
      async presence(p) { eu = { ...eu, ...p }; manda(); },
      /* o servidor avisa quem saiu; `h` anda sozinho pra mostrar que a pessoa continua aqui */ peers: () => { const h = Math.floor(performance.now() / 4000); return [...outros].map(([id, o]) => ({ peer: String(id), sameTab: false, presence: { ...o.f, p: o.p, h } })); },
      onPeers(f) { ouve.add(f); f(); return () => { ouve.delete(f); }; }, onConnection(f) { liga.add(f); f(dentro); return () => { liga.delete(f); }; },
      async leave() { vivo = false; clearTimeout(relogio); ouve.clear(); liga.clear(); outros.clear(); ws.close(); },
    }; conecta(); setTimeout(() => { if (ja || !vivo) return; vivo = false; ws.close(); erro({ code: 'demorou' }); }, 18000);
  });
}
