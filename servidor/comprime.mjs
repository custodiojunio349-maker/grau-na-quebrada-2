// Encolhe os arquivos do jogo uma vez só, na hora de gerar, pra gastar menos internet do servidor.
import { copyFileSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync } from 'node:zlib';
const P = fileURLToPath(new URL('../dist-site', import.meta.url));
copyFileSync(fileURLToPath(new URL('../three-LICENSE.txt', import.meta.url)), join(P, 'three-LICENSE.txt'));
for (const n of readdirSync(P, { recursive: true })) if (/\.(js|css|html)$/.test(n)) { const d = readFileSync(join(P, n)); writeFileSync(join(P, n) + '.gz', gzipSync(d, { level: 9 })); writeFileSync(join(P, n) + '.br', brotliCompressSync(d)); }
