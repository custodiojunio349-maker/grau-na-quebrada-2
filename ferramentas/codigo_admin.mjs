// Troca o código do Admin. Uso, dentro da pasta do projeto: node ferramentas/codigo_admin.mjs NOVO-CODIGO
import { pbkdf2Sync } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const c = (process.argv[2] ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''), arq = new URL('../src/codigo.ts', import.meta.url);
if (c.length < 8) { console.log('Escolha um código com pelo menos 8 letras ou números.'); process.exit(1); }
const s = readFileSync(arq, 'utf8'), sal = s.match(/SAL = '([^']+)'/)[1], v = +s.match(/VOLTAS = (\d+)/)[1], h = pbkdf2Sync(c, sal, v, 32, 'sha256').toString('hex');
writeFileSync(arq, s.replace(/DIGITAL = '[^']*'/, `DIGITAL = '${h}'`)); console.log('Código trocado. Rode npm run build pra gerar o jogo de novo.');
