/* Peças usadas pelos testes: um Google de mentira e o programa ligado numa pasta temporária. */
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { criaGoogle } from '../codigo/google.mjs';
import { criaServidor } from '../codigo/servidor.mjs';

const abre = (servidor) => new Promise((certo) => { servidor.listen(0, '127.0.0.1', () => certo(servidor.address().port)); });

function fecha(servidor) {
  servidor.close();
  servidor.closeAllConnections();
}

/* Uma empresa no formato que o Google manda. */
export function lugar(id, campos = {}) {
  return {
    id,
    displayName: { text: `Empresa ${id}`, languageCode: 'pt' },
    primaryTypeDisplayName: { text: 'Padaria', languageCode: 'pt-BR' },
    formattedAddress: `Rua ${id}, 10 - Centro`,
    nationalPhoneNumber: '(31) 98888-0001',
    internationalPhoneNumber: '+55 31 98888-0001',
    googleMapsUri: `https://maps.google.com/?cid=${id}`,
    businessStatus: 'OPERATIONAL',
    ...campos,
  };
}

/* Anota tudo que recebe. O teste escolhe a resposta trocando "responde". */
export async function googleFalso() {
  const google = { pedidos: [], responde: () => [200, {}] };
  const servidor = createServer(async (pedido, resposta) => {
    const partes = [];
    for await (const parte of pedido) partes.push(parte);
    const recebido = { metodo: pedido.method, caminho: pedido.url, cabecalhos: pedido.headers, corpo: partes.length ? JSON.parse(Buffer.concat(partes)) : null };
    google.pedidos.push(recebido);
    const [codigo, corpo, cabecalhos] = await google.responde(recebido);
    resposta.writeHead(codigo, { 'content-type': 'application/json', ...cabecalhos }).end(typeof corpo === 'string' ? corpo : JSON.stringify(corpo));
  });
  google.endereco = `http://127.0.0.1:${await abre(servidor)}/v1`;
  google.fecha = () => fecha(servidor);
  return google;
}

/* Liga o programa numa pasta nova (ou na que você passar) e devolve uma função para fazer pedidos como a tela faz. */
export async function liga({ google, agora, pasta = mkdtempSync(join(tmpdir(), 'buscador-teste-')), espera = 400 } = {}) {
  const servidor = criaServidor({ pasta, agora, google: criaGoogle({ endereco: google?.endereco ?? 'http://127.0.0.1:1/v1', espera }) });
  const url = `http://127.0.0.1:${await abre(servidor)}`;
  async function pede(caminho, dados) {
    const resposta = await fetch(url + caminho, { method: dados ? 'POST' : 'GET', headers: { 'x-buscador': '1' }, body: dados && JSON.stringify(dados) });
    return { codigo: resposta.status, ...(await resposta.json()) };
  }
  return { url, pasta, pede, fecha: () => fecha(servidor), apaga: () => rmSync(pasta, { recursive: true, force: true }) };
}

export const CHAVE = 'chave-de-mentira-para-teste-1234567890';
