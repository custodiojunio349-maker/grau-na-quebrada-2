/*
  LIGA O PROGRAMA

  Quem chama este arquivo é o Iniciar.bat. Ele liga o servidor só neste computador e abre o navegador.
*/
import { spawn } from 'node:child_process';
import tls from 'node:tls';
import { PASTA_PADRAO } from './guardar.mjs';
import { criaServidor } from './servidor.mjs';

const PORTA = 4777; // se estiver ocupada, tenta a seguinte
const TENTATIVAS = 20;

/* Alguns antivírus trocam o certificado das páginas seguras. Assim o programa confia nos mesmos certificados que o Windows. */
function confiaNosCertificadosDoSistema() {
  try {
    tls.setDefaultCACertificates([...new Set([...tls.getCACertificates('default'), ...tls.getCACertificates('system')])]);
  } catch {
    // versões mais antigas do Node.js não têm essa função; segue com os certificados normais
  }
}

function abreNavegador(endereco) {
  if (process.env.BUSCADOR_SEM_NAVEGADOR) return;
  const [programa, opcoes] = {
    win32: ['cmd', ['/c', 'start', '', endereco]],
    darwin: ['open', [endereco]],
  }[process.platform] ?? ['xdg-open', [endereco]];
  // Sem "unref": no Windows, se o programa fechasse antes, levaria junto o comando que abre o navegador.
  spawn(programa, opcoes, { stdio: 'ignore', windowsHide: true }).on('error', () => {});
}

const liga = (servidor, porta) => new Promise((certo, errado) => {
  servidor.once('error', errado);
  servidor.listen(porta, '127.0.0.1', () => {
    servidor.off('error', errado);
    certo();
  });
});

/* A porta está ocupada por outro programa? Sem resposta clara, considera que é o próprio Buscador:
   dois ligados ao mesmo tempo gravariam um por cima do outro. */
async function outroProgramaUsa(porta) {
  try {
    const resposta = await fetch(`http://127.0.0.1:${porta}/api/ola`, { headers: { 'x-buscador': '1' }, signal: AbortSignal.timeout(2000) });
    return !(await resposta.text()).includes('buscador-de-empresas');
  } catch {
    return false;
  }
}

async function comeca() {
  confiaNosCertificadosDoSistema();
  const pasta = process.env.BUSCADOR_PASTA || PASTA_PADRAO;
  const servidor = criaServidor({ pasta });

  for (let porta = PORTA; porta < PORTA + TENTATIVAS; porta += 1) {
    const endereco = `http://127.0.0.1:${porta}`;
    try {
      await liga(servidor, porta);
    } catch (erro) {
      if (erro.code === 'EACCES') continue; // o Windows reservou esta porta
      if (erro.code !== 'EADDRINUSE') throw erro;
      if (await outroProgramaUsa(porta)) continue;
      console.log(`\n  O Buscador de Empresas já estava ligado. Abri a tela de novo: ${endereco}\n`);
      abreNavegador(endereco);
      return;
    }
    console.log(`
  Buscador de Empresas ligado!

  A tela vai abrir no navegador. Se não abrir, digite lá:  ${endereco}

  Deixe esta janela aberta enquanto usa o programa.
  Para desligar, é só fechar esta janela.

  Sua lista e sua chave ficam em:  ${pasta}
`);
    abreNavegador(endereco);
    return;
  }
  throw new Error(`Não achei uma porta livre entre ${PORTA} e ${PORTA + TENTATIVAS - 1}.`);
}

comeca().catch((erro) => {
  console.error(`\n  Não consegui ligar o programa.\n  Motivo: ${erro.message}\n`);
  process.exitCode = 1;
});
