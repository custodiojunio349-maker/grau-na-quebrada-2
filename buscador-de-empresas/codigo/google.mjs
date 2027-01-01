/*
  CONVERSA COM O GOOGLE

  Usa só a API oficial, chamada Places API (New). Nada é copiado da página do Google Maps.
  Documentação: https://developers.google.com/maps/documentation/places/web-service/text-search
*/
import { ErroAmigavel } from './erro.mjs';

/* Só pede o que aparece na tela. Por causa do telefone e do site, o Google cobra na faixa "Enterprise": 1.000 grátis por mês. */
const CAMPOS = [
  'id', 'displayName', 'primaryTypeDisplayName', 'formattedAddress', 'nationalPhoneNumber',
  'internationalPhoneNumber', 'websiteUri', 'googleMapsUri', 'businessStatus', 'attributions',
];

const linkSeguro = (link) => (/^https?:\/\//i.test(link ?? '') ? link : '');

/* Troca os nomes do Google pelos nomes usados aqui no programa. */
export function arruma(lugar) {
  return {
    id: lugar.id,
    nome: lugar.displayName?.text ?? 'Empresa sem nome no Google',
    categoria: lugar.primaryTypeDisplayName?.text ?? '',
    endereco: lugar.formattedAddress ?? '',
    telefone: lugar.nationalPhoneNumber ?? lugar.internationalPhoneNumber ?? '',
    telefoneInternacional: lugar.internationalPhoneNumber ?? '',
    site: linkSeguro(lugar.websiteUri),
    maps: linkSeguro(lugar.googleMapsUri),
    ativa: lugar.businessStatus === 'OPERATIONAL',
    creditos: (lugar.attributions ?? []).map((c) => ({ nome: c.provider ?? '', link: linkSeguro(c.providerUri) })),
  };
}

/* ---------- Erros explicados em português ---------- */

const MOTIVOS = {
  API_KEY_INVALID: 'O Google não reconheceu esta chave. Copie a chave inteira, sem espaços, e tente de novo.',
  SERVICE_DISABLED: 'A chave existe, mas falta ativar a "Places API (New)" no seu projeto do Google. Ative, espere 5 minutos e tente de novo.',
  BILLING_DISABLED: 'O projeto desta chave está sem faturamento ativo. Isso também acontece quando o teste grátis do Google Cloud acaba. Veja o Faturamento no painel do Google ou use a chave de teste, que não pede cartão.',
  API_KEY_SERVICE_BLOCKED: 'Esta chave está restrita a outros serviços. No painel do Google, libere a "Places API (New)" para ela.',
  API_KEY_IP_ADDRESS_BLOCKED: 'Esta chave só aceita outro endereço de internet. No painel do Google, tire a restrição de IP dela.',
  API_KEY_HTTP_REFERRER_BLOCKED: 'Esta chave só funciona dentro de um site. No painel do Google, tire a restrição de site dela.',
  CONSUMER_SUSPENDED: 'O Google suspendeu o projeto desta chave. Abra o painel do Google para ver o motivo.',
};

function explicaRecusa(codigo, erro = {}) {
  const info = erro.details?.find((d) => d.reason);
  if (MOTIVOS[info?.reason]) return new ErroAmigavel(MOTIVOS[info.reason]);
  if (codigo === 429) {
    if (/minute/i.test(JSON.stringify(info?.metadata ?? {}))) return new ErroAmigavel('Foram muitas consultas de uma vez. Espere 1 minuto e tente de novo.', { codigo: 429, tipo: 'cota' });
    return new ErroAmigavel('O seu limite de hoje no Google acabou. É a trava funcionando: o Google parou em vez de cobrar. Tente de novo amanhã.', { codigo: 429, tipo: 'cota' });
  }
  if (codigo === 404) return new ErroAmigavel('O Google não reconhece mais o código desta empresa. Ela pode ter fechado ou mudado. Suas anotações continuam guardadas; para achar a empresa de novo, faça uma nova busca.', { codigo: 404 });
  if (codigo >= 500) return new ErroAmigavel('O Google está com problema agora. Espere alguns minutos e tente de novo.', { codigo: 502 });
  return new ErroAmigavel(`O Google recusou a consulta (código ${codigo}). ${erro.message ?? ''}`.trim());
}

function explicaRede(erro) {
  const motivo = String(erro.cause?.code ?? '');
  if (erro.name === 'TimeoutError') return new ErroAmigavel('O Google demorou demais para responder. Tente de novo daqui a pouco.', { codigo: 504 });
  if (/CERT|SIGNATURE/.test(motivo)) return new ErroAmigavel('A conexão segura com o Google foi bloqueada neste computador, quase sempre pelo antivírus. Libere o Node.js no antivírus e tente de novo.', { codigo: 502 });
  return new ErroAmigavel('Não consegui falar com o Google. Confira a sua internet e tente de novo.', { codigo: 502 });
}

/* ---------- As consultas ---------- */

export function criaGoogle({ endereco = 'https://places.googleapis.com/v1', espera = 15000 } = {}) {
  /* Nunca repete sozinho uma consulta que falhou: repetir poderia gastar o dobro. */
  async function chama(caminho, { chave, campos, corpo }) {
    let resposta;
    let dados;
    try {
      resposta = await fetch(endereco + caminho, {
        method: corpo ? 'POST' : 'GET',
        headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': chave, 'X-Goog-FieldMask': campos },
        body: corpo && JSON.stringify(corpo),
        redirect: 'error', // a chave nunca segue para outro endereço
        signal: AbortSignal.timeout(espera),
      });
      dados = await resposta.json();
    } catch (erro) {
      if (!resposta || erro.name === 'TimeoutError') throw explicaRede(erro);
      dados = null; // respondeu, mas não veio no formato esperado
    }
    if (!resposta.ok) throw explicaRecusa(resposta.status, dados?.error);
    if (!dados) throw new ErroAmigavel('O Google mandou uma resposta que não entendi. Tente de novo.', { codigo: 502 });
    return dados;
  }

  return {
    /* Uma lista de até 20 empresas. Cada chamada conta como 1 consulta. */
    async busca({ chave, tipo, bairro, cidade, pagina }) {
      const dados = await chama('/places:searchText', {
        chave,
        campos: [...CAMPOS.map((c) => `places.${c}`), 'nextPageToken'].join(','),
        corpo: {
          textQuery: `${tipo} em ${[bairro, cidade].filter(Boolean).join(', ')}`,
          languageCode: 'pt-BR',
          regionCode: 'BR',
          pageSize: 20,
          includePureServiceAreaBusinesses: true, // traz também quem atende na casa do cliente
          ...(pagina && { pageToken: pagina }),
        },
      });
      return { lugares: (dados.places ?? []).map(arruma), proxima: dados.nextPageToken ?? '' };
    },

    /* Os dados de uma empresa da sua lista. Também conta como 1 consulta. */
    async detalhes({ chave, id }) {
      return arruma(await chama(`/places/${encodeURIComponent(id)}?languageCode=pt-BR&regionCode=BR`, { chave, campos: CAMPOS.join(',') }));
    },

    /* Confere se a chave funciona. Pede só o código de um lugar, e essa consulta o Google não cobra. */
    async testa(chave) {
      await chama('/places:searchText', { chave, campos: 'places.id', corpo: { textQuery: 'padaria em Belo Horizonte', pageSize: 1 } });
    },
  };
}
