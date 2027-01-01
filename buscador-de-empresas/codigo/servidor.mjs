/*
  SERVIDOR

  Roda só no seu computador. Entrega a tela para o navegador, fala com o Google e guarda a sua lista.
  A chave do Google fica aqui e nunca vai para a tela.
*/
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { ErroAmigavel } from './erro.mjs';
import { arruma, criaGoogle } from './google.mjs';
import { PASTA_PADRAO, abreGuardados } from './guardar.mjs';
import { dataDeHoje, filtra, problemaNoModelo } from './regras.mjs';

const daPasta = (caminho) => new URL(`../${caminho}`, import.meta.url);

/* Só estes arquivos podem ser abertos pelo navegador. */
const PAGINAS = new Map([
  ['/', ['tela/index.html', 'text/html']],
  ['/ajuda', ['COMECE-AQUI.html', 'text/html']],
  ['/tela/estilo.css', ['tela/estilo.css', 'text/css']],
  ['/tela/ajuda.css', ['tela/ajuda.css', 'text/css']],
  ['/tela/tela.js', ['tela/tela.js', 'text/javascript']],
  ['/tela/google-maps.svg', ['tela/google-maps.svg', 'image/svg+xml']],
  ['/codigo/regras.mjs', ['codigo/regras.mjs', 'text/javascript']],
]);

const PROTECAO = {
  'cache-control': 'no-store', // o navegador também não guarda os dados do Google
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
};

/* ---------- Conferência do que chega da tela ---------- */

function campoDeTexto(valor, nome, { maximo = 80, obrigatorio = true } = {}) {
  const texto = typeof valor === 'string' ? valor.trim().replace(/\s+/g, ' ') : '';
  if (obrigatorio && !texto) throw new ErroAmigavel(`Preencha ${nome}.`);
  if (texto.length > maximo) throw new ErroAmigavel(`Está muito comprido: ${nome}. Use até ${maximo} letras.`);
  return texto;
}

function termosDaBusca(dados) {
  return {
    tipo: campoDeTexto(dados?.tipo, 'o tipo de negócio'),
    bairro: campoDeTexto(dados?.bairro, 'o bairro', { obrigatorio: false }),
    cidade: campoDeTexto(dados?.cidade, 'a cidade'),
  };
}

function codigoDoLugar(id) {
  if (typeof id !== 'string' || !/^[\w-]{5,500}$/.test(id)) throw new ErroAmigavel('Código de empresa inválido.');
  return id;
}

/* ---------- O que a tela pode pedir ---------- */

function criaPedidos({ guardados, google, agora }) {
  const { chave, configuracoes, consumo, listas, pasta } = guardados;
  const deExemplo = JSON.parse(readFileSync(daPasta('exemplo/empresas.json'), 'utf8')).places.map(arruma);

  const modo = () => (configuracoes.dados.modo === 'real' && chave.le() ? 'real' : 'exemplo');
  const lista = () => listas[modo()];

  /* Os contadores do alto da tela. Vão junto em toda resposta. */
  function placar() {
    const c = consumo.ve(agora());
    return {
      contatosHoje: lista().contatosNoDia(dataDeHoje(agora())),
      consultasHoje: c.noDia,
      consultasNoMes: c.noMes,
    };
  }

  const estado = () => {
    const { nome, mensagemPrimeira, mensagemRetorno, ultimaBusca } = configuracoes.dados;
    return { modo: modo(), finalDaChave: chave.le().slice(-4), nome, mensagemPrimeira, mensagemRetorno, ultimaBusca, pasta, ...placar() };
  };

  return {
    'GET /api/ola': () => ({ programa: 'buscador-de-empresas' }),

    'GET /api/estado': estado,

    'GET /api/lista': () => ({ fichas: lista().todas(), ...placar() }),

    async 'POST /api/buscar'(dados) {
      const termos = termosDaBusca(dados);
      const pagina = campoDeTexto(dados.pagina, 'a página', { maximo: 20_000, obrigatorio: false });
      let resultado;
      if (modo() === 'exemplo') {
        const inicio = Number(pagina) || 0;
        resultado = { lugares: deExemplo.slice(inicio, inicio + 20), proxima: inicio + 20 < deExemplo.length ? String(inicio + 20) : '' };
      } else {
        consumo.gasta(agora());
        configuracoes.muda({ ultimaBusca: termos });
        resultado = await google.busca({ chave: chave.le(), ...termos, pagina });
      }
      const { fichas } = lista();
      const { empresas, fora, total } = filtra(resultado.lugares, fichas);
      return {
        termos, empresas, fora, total,
        proxima: resultado.proxima,
        fichas: empresas.filter((e) => fichas.has(e.id)).map((e) => fichas.get(e.id)),
        ...placar(),
      };
    },

    /* Busca de novo no Google o nome e o telefone de uma empresa da lista. */
    async 'POST /api/dados'(dados) {
      const id = codigoDoLugar(dados.id);
      let ficha = lista().pega(id);
      let empresa;
      if (modo() === 'exemplo') {
        empresa = deExemplo.find((e) => e.id === id);
        if (!empresa) throw new ErroAmigavel('Esta empresa de exemplo não existe mais.', { codigo: 404 });
      } else {
        consumo.gasta(agora());
        empresa = await google.detalhes({ chave: chave.le(), id });
        if (empresa.id && empresa.id !== id) ficha = lista().trocaCodigo(id, empresa.id);
      }
      return { empresa: { ...empresa, id: ficha.id }, ficha, ...placar() };
    },

    'POST /api/salvar'(dados) {
      const busca = dados.busca ? termosDaBusca(dados.busca) : null;
      return { ficha: lista().salva(codigoDoLugar(dados.id), Object(dados.campos), busca, agora()), ...placar() };
    },

    'POST /api/contatar'(dados) {
      if (!['whatsapp', 'ligacao'].includes(dados.canal)) throw new ErroAmigavel('Tipo de contato inválido.');
      const observacao = typeof dados.observacao === 'string' ? dados.observacao : '';
      const ficha = lista().contata(codigoDoLugar(dados.id), { canal: dados.canal, observacao, nome: configuracoes.dados.nome, agora: agora() });
      return { ficha, ...placar() };
    },

    'POST /api/desfazer': (dados) => ({ ficha: lista().desfazContato(codigoDoLugar(dados.id), agora()), ...placar() }),

    'POST /api/remover'(dados) {
      lista().remove(codigoDoLugar(dados.id));
      return placar();
    },

    'POST /api/configuracoes'(dados) {
      const nome = campoDeTexto(dados.nome, 'o seu nome', { maximo: 60 });
      for (const campo of ['mensagemPrimeira', 'mensagemRetorno']) {
        const problema = typeof dados[campo] === 'string' ? problemaNoModelo(dados[campo]) : 'Falta o texto da mensagem.';
        if (problema) throw new ErroAmigavel(problema);
      }
      configuracoes.muda({ nome, mensagemPrimeira: dados.mensagemPrimeira.trim(), mensagemRetorno: dados.mensagemRetorno.trim() });
      return estado();
    },

    async 'POST /api/chave'(dados) {
      const nova = typeof dados.chave === 'string' ? dados.chave.trim() : '';
      if (!/^[\x21-\x7e]{20,200}$/.test(nova)) throw new ErroAmigavel('Isso não parece uma chave do Google. Copie a chave inteira, sem espaços no meio.');
      try {
        await google.testa(nova);
      } catch (erro) {
        if (erro.tipo !== 'cota') throw erro; // se só acabou o limite de hoje, a chave é boa
      }
      chave.grava(nova);
      configuracoes.muda({ modo: 'real' });
      return estado();
    },

    'POST /api/apagar-chave'() {
      chave.apaga();
      configuracoes.muda({ modo: 'exemplo' });
      return estado();
    },

    'POST /api/modo'(dados) {
      if (!['real', 'exemplo'].includes(dados.modo)) throw new ErroAmigavel('Modo inválido.');
      if (dados.modo === 'real' && !chave.le()) throw new ErroAmigavel('Para usar o modo real, primeiro coloque a sua chave do Google.');
      configuracoes.muda({ modo: dados.modo });
      return estado();
    },

    'POST /api/recomecar-exemplo'() {
      listas.exemplo.esvazia();
      return estado();
    },
  };
}

/* ---------- Conversa com o navegador ---------- */

async function leCorpo(pedido) {
  const partes = [];
  let tamanho = 0;
  for await (const parte of pedido) {
    tamanho += parte.length;
    if (tamanho > 50_000) throw new ErroAmigavel('O texto enviado é grande demais.', { codigo: 413 });
    partes.push(parte);
  }
  try {
    return Object(JSON.parse(Buffer.concat(partes).toString('utf8') || '{}'));
  } catch {
    throw new ErroAmigavel('Não entendi o que a tela enviou.');
  }
}

export function criaServidor({ pasta = PASTA_PADRAO, google = criaGoogle(), agora = () => new Date() } = {}) {
  const pedidos = new Map(Object.entries(criaPedidos({ guardados: abreGuardados(pasta), google, agora })));

  return createServer(async (pedido, resposta) => {
    const responde = (codigo, tipo, corpo) => resposta.writeHead(codigo, { ...PROTECAO, 'content-type': `${tipo}; charset=utf-8` }).end(corpo);
    try {
      // Só atende o navegador deste computador. Um site aberto em outra aba não consegue usar a sua chave nem ler a sua lista.
      if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(pedido.headers.host ?? '')) return responde(403, 'text/plain', 'Abra o programa por http://localhost');
      const [caminho] = pedido.url.split('?');

      if (!caminho.startsWith('/api/')) {
        const pagina = pedido.method === 'GET' && PAGINAS.get(caminho);
        return pagina ? responde(200, pagina[1], readFileSync(daPasta(pagina[0]))) : responde(404, 'text/plain', 'Não achei essa página.');
      }

      if (pedido.headers['x-buscador'] !== '1') throw new ErroAmigavel('Pedido recusado.', { codigo: 403 });
      const funcao = pedidos.get(`${pedido.method} ${caminho}`);
      if (!funcao) throw new ErroAmigavel('Não conheço esse pedido.', { codigo: 404 });
      const dados = pedido.method === 'POST' ? await leCorpo(pedido) : {};
      return responde(200, 'application/json', JSON.stringify(await funcao(dados)));
    } catch (erro) {
      if (erro instanceof ErroAmigavel) return responde(erro.codigo, 'application/json', JSON.stringify({ erro: erro.message }));
      console.error(erro);
      return responde(500, 'application/json', JSON.stringify({ erro: 'Algo deu errado no programa. Feche a janela preta, abra de novo e tente outra vez.' }));
    }
  });
}
