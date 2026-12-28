// Servidor do Grau na Quebrada 2: entrega o jogo e cuida das salas online.
// Pra ligar: npm run build:site e depois npm start
import { createServer } from 'node:http';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { MODOS, Salas } from './salas.mjs';

const PORTA = +(process.env.PORT || 8080), PASTA = fileURLToPath(new URL('../dist-site', import.meta.url)), MAXIMO = 200, POR_CASA = 12, TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
/* os arquivos do jogo ficam na memória; só o que está nesta lista pode ser pedido */
const arquivos = new Map(), guarda = p => { for (const n of readdirSync(p)) { const c = join(p, n); if (statSync(c).isDirectory()) guarda(c); else arquivos.set('/' + relative(PASTA, c).split(sep).join('/'), readFileSync(c)); } }; try { guarda(PASTA); } catch { console.error('Falta gerar o jogo. Rode antes: npm run build:site'); process.exit(1); }

const site = createServer((q, r) => {
  let u; try { u = new URL(q.url ?? '/', 'http://x').pathname; } catch { r.writeHead(400).end(); return; } if (u === '/saude') { r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ ok: true, jogadores: salas.gente })); return; }
  if (u === '/') u = '/index.html'; const cru = arquivos.get(u), tipo = TIPOS[extname(u)]; if (!cru || !tipo || (q.method !== 'GET' && q.method !== 'HEAD')) { r.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Não achei essa página.'); return; }
  const aceita = String(q.headers['accept-encoding'] ?? ''), modo = aceita.includes('br') && arquivos.has(u + '.br') ? 'br' : aceita.includes('gzip') && arquivos.has(u + '.gz') ? 'gzip' : '', corpo = modo ? arquivos.get(u + (modo === 'br' ? '.br' : '.gz')) : cru;
  r.writeHead(200, { 'content-type': tipo, 'content-length': corpo.length, vary: 'accept-encoding', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': u.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache', ...(modo && { 'content-encoding': modo }) }); r.end(q.method === 'HEAD' ? undefined : corpo);
});

const salas = new Salas(), portao = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false }), casas = new Map();
const casa = q => String(q.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || q.socket.remoteAddress || '?';
site.on('upgrade', (q, s, h) => {
  const nao = c => s.end(`HTTP/1.1 ${c}\r\nConnection: close\r\n\r\n`); s.on('error', () => {}); let u, dono = true; try { u = new URL(q.url ?? '/', 'http://x'); if (q.headers.origin) dono = new URL(q.headers.origin).host === q.headers.host; } catch { nao('400 Bad Request'); return; }
  const m = u.searchParams.get('m') ?? '', c = casa(q); if (u.pathname !== '/sala' || !MODOS.includes(m)) { nao('404 Not Found'); return; } if (!dono) { nao('403 Forbidden'); return; } if (portao.clients.size >= MAXIMO || (casas.get(c) ?? 0) >= POR_CASA) { nao('503 Service Unavailable'); return; }
  portao.handleUpgrade(q, s, h, w => {
    casas.set(c, (casas.get(c) ?? 0) + 1); let fichas = 45, antes = Date.now(); w.vivo = true; const j = salas.entra(m, d => { if (w.readyState === 1) w.send(d); }, () => w.bufferedAmount > 65536); w.jogador = j;
    w.on('message', (d, bin) => { const t = Date.now(); fichas = Math.min(45, fichas + (t - antes) * .03); antes = t; if (--fichas < 0) { w.close(1008, 'mensagens demais'); return; } if (!salas.recebe(j, d, bin)) w.close(1003, 'mensagem estranha'); });
    w.on('pong', () => { w.vivo = true; }); w.on('error', () => {}); w.on('close', () => { salas.sai(j); const n = (casas.get(c) ?? 1) - 1; if (n > 0) casas.set(c, n); else casas.delete(c); });
  });
});
setInterval(() => salas.passo(), 100);
/* derruba conexão morta e quem está parado há 10 minutos */
setInterval(() => { for (const w of portao.clients) { if (!w.vivo || Date.now() - w.jogador.visto > 600000) { w.terminate(); continue; } w.vivo = false; w.ping(); } }, 25000);
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { for (const w of portao.clients) w.close(1001); site.close(); setTimeout(() => process.exit(0), 500); });
site.listen(PORTA, '0.0.0.0', () => console.log(`Jogo ligado em http://localhost:${PORTA}`));
