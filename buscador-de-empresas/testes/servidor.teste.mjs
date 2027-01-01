/* Confere o servidor inteiro, com um Google de mentira. Nenhum teste usa a internet nem gasta consulta. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { diaNoGoogle, voltaDoLimite } from '../codigo/guardar.mjs';
import { CHAVE, googleFalso, liga, lugar } from './ajuda.mjs';

process.env.TZ = 'America/Sao_Paulo';

const TERMOS = { cidade: 'Santa Luzia, MG', bairro: 'Centro', tipo: 'padaria' };
const OBSERVACAO = 'A fila do pão estava enorme!';
const DIA_1 = new Date('2027-03-10T15:00:00Z');
const diasDepois = (n) => new Date(DIA_1.getTime() + n * 24 * 60 * 60 * 1000);

const paraFechar = [];
after(() => paraFechar.forEach((f) => f()));

/* Programa ligado no modo real, com chave, nome e um relógio que o teste controla. */
async function comeca({ comChave = true, ...opcoes } = {}) {
  const google = opcoes.google ?? await googleFalso();
  const relogio = { agora: DIA_1 };
  const programa = await liga({ google, agora: () => relogio.agora, ...opcoes });
  paraFechar.push(programa.fecha, google.fecha, programa.apaga);
  const { pede } = programa;
  if (comChave) {
    const { mensagemPrimeira, mensagemRetorno } = await pede('/api/estado');
    await pede('/api/configuracoes', { nome: 'Ana', mensagemPrimeira, mensagemRetorno });
    assert.equal((await pede('/api/chave', { chave: CHAVE })).modo, 'real');
    google.pedidos.length = 0;
  }
  const guarda = (id, campos = { status: 'a-contatar' }) => pede('/api/salvar', { id, campos, busca: TERMOS });
  const contata = (id, campos) => pede('/api/contatar', { id, canal: 'whatsapp', observacao: OBSERVACAO, ...campos });
  return { ...programa, google, relogio, guarda, contata };
}

/* ---------- Modo de exemplo ---------- */

test('o exemplo funciona sem chave e nunca chama o Google', async () => {
  const { pede, google, guarda } = await comeca({ comChave: false });
  assert.equal((await pede('/api/estado')).modo, 'exemplo');

  const primeira = await pede('/api/buscar', TERMOS);
  assert.equal(primeira.total, 20);
  assert.equal(primeira.empresas.length, 10);
  assert.deepEqual(primeira.fora, { naoQuerContato: 0, marcadaComSite: 0, fechada: 2, comSite: 6, semTelefone: 2 });
  for (const e of primeira.empresas) assert.ok(e.nome && e.categoria && e.telefone && e.maps, e.nome);
  assert.deepEqual(primeira.empresas.filter((e) => !e.endereco).map((e) => e.nome), ['Chaveiro da Vila']); // atende na casa do cliente

  const segunda = await pede('/api/buscar', { ...TERMOS, pagina: primeira.proxima });
  assert.equal(segunda.empresas.length, 4);
  assert.equal(segunda.proxima, '');

  await guarda('exemplo-01');
  assert.equal((await pede('/api/dados', { id: 'exemplo-01' })).empresa.nome, 'Padaria Pão da Praça');
  assert.equal((await pede('/api/modo', { modo: 'real' })).codigo, 400);
  assert.equal(google.pedidos.length, 0);
  assert.equal((await pede('/api/estado')).consultasHoje, 0);
});

test('a lista do exemplo e a de verdade não se misturam', async () => {
  const { pede, guarda } = await comeca();
  await guarda('real-0001');
  await pede('/api/modo', { modo: 'exemplo' });
  assert.deepEqual((await pede('/api/lista')).fichas, []);
  await guarda('exemplo-01');
  await pede('/api/recomecar-exemplo', {});
  assert.deepEqual((await pede('/api/lista')).fichas, []);
  await pede('/api/modo', { modo: 'real' });
  assert.deepEqual((await pede('/api/lista')).fichas.map((f) => f.id), ['real-0001']);
});

/* ---------- Consultas ao Google ---------- */

test('pede ao Google só o necessário, do jeito que a documentação manda', async () => {
  const { pede, google, guarda } = await comeca();
  google.responde = () => [200, { places: [lugar('lugar-01')], nextPageToken: 'pagina-2' }];
  const r = await pede('/api/buscar', TERMOS);
  assert.equal(r.proxima, 'pagina-2');
  await pede('/api/buscar', { ...TERMOS, pagina: r.proxima });

  const campos = ['id', 'displayName', 'primaryTypeDisplayName', 'formattedAddress', 'nationalPhoneNumber', 'internationalPhoneNumber', 'websiteUri', 'googleMapsUri', 'businessStatus', 'attributions'];
  const [busca, mais] = google.pedidos;
  assert.equal(busca.metodo, 'POST');
  assert.equal(busca.caminho, '/v1/places:searchText');
  assert.equal(busca.cabecalhos['x-goog-api-key'], CHAVE);
  assert.equal(busca.cabecalhos['x-goog-fieldmask'], [...campos.map((c) => `places.${c}`), 'nextPageToken'].join(','));
  const corpo = { textQuery: 'padaria em Centro, Santa Luzia, MG', languageCode: 'pt-BR', regionCode: 'BR', pageSize: 20, includePureServiceAreaBusinesses: true };
  assert.deepEqual(busca.corpo, corpo);
  assert.deepEqual(mais.corpo, { ...corpo, pageToken: 'pagina-2' });

  await guarda('lugar-01');
  google.responde = () => [200, lugar('lugar-01')];
  await pede('/api/dados', { id: 'lugar-01' });
  const dados = google.pedidos[2];
  assert.equal(dados.metodo, 'GET');
  assert.equal(dados.caminho, '/v1/places/lugar-01?languageCode=pt-BR&regionCode=BR');
  assert.equal(dados.cabecalhos['x-goog-fieldmask'], campos.join(','));
  assert.equal((await pede('/api/estado')).consultasHoje, 3);
});

test('mostra nome, categoria, endereço, telefone e link do Maps, sem aceitar link perigoso', async () => {
  const { pede, google } = await comeca();
  google.responde = () => [200, { places: [lugar('lugar-01', { attributions: [{ provider: 'Fonte', providerUri: 'https://fonte.example' }] }), lugar('lugar-02', { googleMapsUri: 'javascript:alert(1)' }), { id: 'lugar-03', businessStatus: 'OPERATIONAL', nationalPhoneNumber: '(31) 3333-0003' }] }];
  const { empresas } = await pede('/api/buscar', TERMOS);
  assert.deepEqual(empresas[0], {
    id: 'lugar-01', nome: 'Empresa lugar-01', categoria: 'Padaria', endereco: 'Rua lugar-01, 10 - Centro',
    telefone: '(31) 98888-0001', telefoneInternacional: '+55 31 98888-0001', site: '', maps: 'https://maps.google.com/?cid=lugar-01',
    ativa: true, creditos: [{ nome: 'Fonte', link: 'https://fonte.example' }],
  });
  assert.equal(empresas[1].maps, '');
  assert.equal(empresas[2].nome, 'Empresa sem nome no Google');
});

test('busca sem nenhum resultado não dá erro', async () => {
  const { pede } = await comeca();
  const r = await pede('/api/buscar', TERMOS);
  assert.deepEqual([r.codigo, r.total, r.empresas, r.proxima], [200, 0, [], '']);
});

test('trava de 30 consultas por dia: a 31ª não chega ao Google', async () => {
  const { pede, google, relogio, guarda } = await comeca();
  for (let i = 0; i < 30; i += 1) assert.equal((await pede('/api/buscar', TERMOS)).codigo, 200);
  const barrada = await pede('/api/buscar', TERMOS);
  assert.equal(barrada.codigo, 429);
  assert.match(barrada.erro, /30 consultas hoje.*volta às 05:00/); // meia-noite na Califórnia
  await guarda('lugar-01');
  assert.equal((await pede('/api/dados', { id: 'lugar-01' })).codigo, 429);
  assert.equal(google.pedidos.length, 30);

  relogio.agora = new Date('2027-03-11T07:59:00Z'); // 23:59 na Califórnia
  assert.equal((await pede('/api/buscar', TERMOS)).codigo, 429);
  relogio.agora = new Date('2027-03-11T08:01:00Z'); // passou da meia-noite lá
  assert.equal((await pede('/api/buscar', TERMOS)).codigo, 200);
  assert.equal((await pede('/api/estado')).consultasNoMes, 31);
});

test('o limite do dia volta à meia-noite da Califórnia, com ou sem horário de verão lá', () => {
  assert.equal(voltaDoLimite(new Date('2027-01-10T15:00:00Z')).toISOString(), '2027-01-11T08:00:00.000Z'); // 5h em Brasília
  assert.equal(voltaDoLimite(new Date('2027-07-10T15:00:00Z')).toISOString(), '2027-07-11T07:00:00.000Z'); // 4h em Brasília
  assert.equal(diaNoGoogle(new Date('2027-04-01T06:59:00Z')), '2027-03-31');
  assert.equal(diaNoGoogle(new Date('2027-04-01T07:00:00Z')), '2027-04-01');
});

test('trava de 900 consultas por mês, que volta no dia 1º', async () => {
  const { google, relogio, pasta, fecha } = await comeca();
  fecha();
  writeFileSync(join(pasta, 'consumo.json'), JSON.stringify({ dia: '2027-03-09', noDia: 30, mes: '2027-03', noMes: 899 }));
  const de_novo = await liga({ google, pasta, agora: () => relogio.agora });
  paraFechar.push(de_novo.fecha);
  assert.equal((await de_novo.pede('/api/buscar', TERMOS)).codigo, 200);
  const barrada = await de_novo.pede('/api/buscar', TERMOS);
  assert.equal(barrada.codigo, 429);
  assert.match(barrada.erro, /900 consultas neste mês/);
  assert.equal(google.pedidos.length, 1);
  relogio.agora = new Date('2027-04-01T12:00:00Z');
  assert.equal((await de_novo.pede('/api/buscar', TERMOS)).codigo, 200);
});

test('conta a consulta antes de chamar o Google e nunca repete sozinho', async () => {
  const { pede, google, pasta } = await comeca();
  let contadoAntes;
  google.responde = () => {
    contadoAntes = JSON.parse(readFileSync(join(pasta, 'consumo.json'), 'utf8')).noDia;
    return [500, { error: { code: 500, message: 'x', status: 'INTERNAL' } }];
  };
  assert.equal((await pede('/api/buscar', TERMOS)).codigo, 502);
  assert.equal(contadoAntes, 1);
  assert.equal(google.pedidos.length, 1);
  assert.equal((await pede('/api/estado')).consultasHoje, 1);
});

test('explica em português cada recusa do Google', async () => {
  const { pede, google } = await comeca();
  const recusa = (codigo, reason, metadata = {}) => [codigo, { error: { code: codigo, message: 'message in English', details: reason ? [{ '@type': 'type.googleapis.com/google.rpc.ErrorInfo', reason, metadata }] : [] } }];
  const casos = [
    [recusa(400, 'API_KEY_INVALID'), 400, /não reconheceu esta chave/],
    [recusa(403, 'SERVICE_DISABLED'), 400, /falta ativar a "Places API \(New\)"/],
    [recusa(403, 'BILLING_DISABLED'), 400, /sem faturamento ativo/],
    [recusa(403, 'API_KEY_SERVICE_BLOCKED'), 400, /restrita a outros serviços/],
    [recusa(403, 'API_KEY_IP_ADDRESS_BLOCKED'), 400, /restrição de IP/],
    [recusa(429, 'RATE_LIMIT_EXCEEDED', { quota_limit: 'SearchTextRequestPerMinutePerProject' }), 429, /Espere 1 minuto/],
    [recusa(429, 'RATE_LIMIT_EXCEEDED', { quota_limit: 'SearchTextRequestPerDayPerProject' }), 429, /limite de hoje no Google acabou/],
    [recusa(429), 429, /limite de hoje no Google acabou/],
    [recusa(400), 400, /recusou a consulta \(código 400\)/],
    [[503, '<html>fora do ar</html>'], 502, /O Google está com problema/],
    [[200, '<html>página de login do Wi-Fi</html>'], 502, /resposta que não entendi/],
  ];
  for (const [resposta, codigo, explicacao] of casos) {
    google.responde = () => resposta;
    const r = await pede('/api/buscar', TERMOS);
    assert.equal(r.codigo, codigo, r.erro);
    assert.match(r.erro, explicacao);
  }
});

test('sem internet ou com o Google lento, avisa em vez de travar', async () => {
  const lento = await comeca();
  lento.google.responde = () => new Promise((certo) => { setTimeout(certo, 900, [200, {}]); });
  const r1 = await lento.pede('/api/buscar', TERMOS);
  assert.deepEqual([r1.codigo, /demorou demais/.test(r1.erro)], [504, true]);

  const semRede = await comeca();
  semRede.google.fecha();
  const r2 = await semRede.pede('/api/buscar', TERMOS);
  assert.deepEqual([r2.codigo, /Confira a sua internet/.test(r2.erro)], [502, true]);
});

test('a chave nunca segue para outro endereço', async () => {
  const { pede, google } = await comeca();
  const outro = await googleFalso();
  paraFechar.push(outro.fecha);
  google.responde = () => [302, '', { location: outro.endereco }];
  assert.equal((await pede('/api/buscar', TERMOS)).codigo, 502);
  assert.equal(outro.pedidos.length, 0);
});

test('se o Google trocar o código da empresa, o histórico vai junto', async () => {
  const { pede, google, guarda, contata } = await comeca();
  await guarda('codigo-velho');
  await contata('codigo-velho');
  google.responde = () => [200, lugar('codigo-novo')];
  const r = await pede('/api/dados', { id: 'codigo-velho' });
  assert.equal(r.ficha.id, 'codigo-novo');
  assert.equal(r.ficha.contatos.length, 1);
  assert.deepEqual((await pede('/api/lista')).fichas.map((f) => f.id), ['codigo-novo']);
});

test('empresa que saiu do Google continua na lista, com as suas anotações', async () => {
  const { pede, google, guarda } = await comeca();
  await guarda('sumiu-do-mapa', { anotacoes: 'ligar na segunda' });
  google.responde = () => [404, { error: { code: 404, message: 'not found' } }];
  const r = await pede('/api/dados', { id: 'sumiu-do-mapa' });
  assert.equal(r.codigo, 404);
  assert.match(r.erro, /anotações continuam guardadas/);
  assert.equal((await pede('/api/lista')).fichas[0].anotacoes, 'ligar na segunda');
});

/* ---------- Chave ---------- */

test('a chave fica fora do código e nunca volta para a tela', async () => {
  const { pede, pasta, google, guarda, contata } = await comeca();
  assert.equal(readFileSync(join(pasta, 'chave-google.txt'), 'utf8'), CHAVE);
  google.responde = () => [200, { places: [lugar('lugar-01')] }];
  const respostas = [
    await pede('/api/estado'), await pede('/api/buscar', TERMOS), await guarda('lugar-01'), await contata('lugar-01'), await pede('/api/lista'),
  ];
  google.responde = () => [400, { error: { code: 400, message: 'x', details: [{ reason: 'API_KEY_INVALID' }] } }];
  respostas.push(await pede('/api/buscar', TERMOS), await pede('/api/chave', { chave: `${CHAVE}-errada` }));
  assert.ok(!JSON.stringify(respostas).includes(CHAVE));
  assert.equal(respostas[0].finalDaChave, CHAVE.slice(-4));
});

test('testa a chave sem gastar consulta e só guarda se ela funcionar', async () => {
  const { pede, google, pasta } = await comeca({ comChave: false });
  const arquivo = join(pasta, 'chave-google.txt');

  for (const ruim of ['', 'curta', `${CHAVE} com espaço`, 'ção'.repeat(10)]) assert.equal((await pede('/api/chave', { chave: ruim })).codigo, 400, ruim);
  assert.equal(google.pedidos.length, 0);

  google.responde = () => [400, { error: { code: 400, details: [{ reason: 'API_KEY_INVALID' }] } }];
  assert.equal((await pede('/api/chave', { chave: CHAVE })).codigo, 400);
  assert.equal(existsSync(arquivo), false);
  assert.equal((await pede('/api/estado')).modo, 'exemplo');

  google.responde = () => [429, { error: { code: 429 } }]; // a chave é boa, só acabou o limite de hoje
  const r = await pede('/api/chave', { chave: `  ${CHAVE}\n` });
  assert.deepEqual([r.modo, r.consultasHoje], ['real', 0]);
  assert.equal(readFileSync(arquivo, 'utf8'), CHAVE);
  assert.equal(google.pedidos.at(-1).cabecalhos['x-goog-fieldmask'], 'places.id'); // só o código do lugar: consulta que não é cobrada

  assert.equal((await pede('/api/apagar-chave', {})).modo, 'exemplo');
  assert.equal(existsSync(arquivo), false);
});

/* ---------- O que pode ficar guardado ---------- */

test('nada do Google é gravado no computador, só o código do lugar', async () => {
  const { pede, google, pasta, guarda, contata } = await comeca();
  const doGoogle = {
    displayName: { text: 'NomeDoGoogle' }, primaryTypeDisplayName: { text: 'CategoriaDoGoogle' }, formattedAddress: 'EnderecoDoGoogle',
    nationalPhoneNumber: '(31) 97777-1234', internationalPhoneNumber: '+55 31 97777-1234', googleMapsUri: 'https://maps.google.com/LinkDoGoogle',
  };
  google.responde = ({ metodo }) => [200, metodo === 'POST' ? { places: [lugar('lugar-01', doGoogle)], nextPageToken: 'PaginaDoGoogle' } : lugar('lugar-01', doGoogle)];
  await pede('/api/buscar', TERMOS);
  await guarda('lugar-01', { status: 'a-contatar', anotacoes: 'minha anotação', apelido: 'a do pão' });
  await pede('/api/dados', { id: 'lugar-01' });
  await contata('lugar-01');

  const arquivos = readdirSync(pasta);
  assert.ok(arquivos.includes('minha-lista.json'));
  const gravado = arquivos.map((a) => readFileSync(join(pasta, a), 'utf8')).join('\n');
  assert.ok(gravado.includes('lugar-01') && gravado.includes('minha anotação') && gravado.includes(OBSERVACAO));
  assert.doesNotMatch(gravado, /DoGoogle/);
  assert.ok(!gravado.replace(/\D/g, '').includes('977771234'));
});

/* ---------- Organização ---------- */

test('quem está em "não quer contato" não aparece mais, nem depois de fechar e abrir', async () => {
  const { pede, google, pasta, relogio, guarda, contata, fecha } = await comeca();
  google.responde = () => [200, { places: [lugar('pediu-para-parar'), lugar('outra-empresa')] }];
  await guarda('pediu-para-parar', { status: 'nao-quer-contato' });
  const r = await pede('/api/buscar', TERMOS);
  assert.deepEqual(r.empresas.map((e) => e.id), ['outra-empresa']);
  assert.equal(r.fora.naoQuerContato, 1);
  assert.equal((await contata('pediu-para-parar')).codigo, 409);
  assert.equal((await pede('/api/remover', { id: 'pediu-para-parar' })).codigo, 409);

  fecha();
  const de_novo = await liga({ google, pasta, agora: () => relogio.agora });
  paraFechar.push(de_novo.fecha);
  assert.deepEqual((await de_novo.pede('/api/buscar', TERMOS)).empresas.map((e) => e.id), ['outra-empresa']);
});

test('guarda status, anotações, apelido e data de retorno', async () => {
  const { pede, guarda } = await comeca();
  const campos = { status: 'interessada', anotacoes: 'Falar com a dona.\nGostou da ideia.', apelido: 'a do pão', retorno: '2027-03-20' };
  const { ficha } = await guarda('lugar-01', campos);
  assert.deepEqual({ ...ficha, ...campos }, ficha);
  assert.deepEqual(ficha.busca, { tipo: 'padaria', bairro: 'Centro', cidade: 'Santa Luzia, MG' });
  assert.equal(ficha.criadaEm, '2027-03-10');
  assert.deepEqual((await pede('/api/lista')).fichas, [ficha]);
  assert.equal((await guarda('lugar-01', { status: 'nao-quer-contato' })).ficha.retorno, '');
});

test('recusa campo inventado ou com valor errado', async () => {
  const { pede, guarda } = await comeca();
  const ruins = [{ status: 'inventado' }, { retorno: '31/12/2027' }, { retorno: '2027-02-30' }, { contatos: [] }, { id: 'x' }, { temSite: 'sim' }, { anotacoes: 'a'.repeat(2001) }, { apelido: 7 }, JSON.parse('{"__proto__": 1}')];
  for (const campos of ruins) assert.equal((await guarda('lugar-01', campos)).codigo, 400, JSON.stringify(campos));
  for (const id of ['', '../fora', 'a b c d e', 5, null]) assert.equal((await pede('/api/salvar', { id, campos: {} })).codigo, 400, String(id));
  for (const termos of [{}, { cidade: 'X' }, { tipo: 'padaria' }, { cidade: ' ', tipo: 'padaria' }, { cidade: 'a'.repeat(81), tipo: 'x' }]) assert.equal((await pede('/api/buscar', termos)).codigo, 400);
  assert.deepEqual((await pede('/api/lista')).fichas, []);
});

test('só tira da lista quem nunca foi procurado', async () => {
  const { pede, guarda, contata } = await comeca();
  await guarda('lugar-01');
  assert.equal((await pede('/api/remover', { id: 'lugar-01' })).codigo, 200);
  await guarda('lugar-02');
  await contata('lugar-02');
  assert.equal((await pede('/api/remover', { id: 'lugar-02' })).codigo, 409);
  assert.deepEqual((await pede('/api/lista')).fichas.map((f) => f.id), ['lugar-02']);
});

/* ---------- Contato ---------- */

test('sem observação ou sem conferir o site, o contato é recusado', async () => {
  const { guarda, contata } = await comeca();
  assert.equal((await contata('nunca-guardada')).codigo, 404);
  await guarda('lugar-01', { status: 'verificar' });
  assert.match((await contata('lugar-01')).erro, /confira se ela tem site/);
  await guarda('lugar-01');
  for (const observacao of ['', '   ', 'oi', undefined, 5]) assert.equal((await contata('lugar-01', { observacao })).codigo, 409);
  assert.equal((await contata('lugar-01', { canal: 'sms' })).codigo, 400);
  const r = await contata('lugar-01');
  assert.deepEqual([r.codigo, r.ficha.status, r.contatosHoje], [200, 'contatada', 1]);
});

test('não deixa repetir o contato antes da data de retorno', async () => {
  const { guarda, contata, relogio } = await comeca();
  await guarda('lugar-01');
  assert.equal((await contata('lugar-01')).codigo, 200);
  assert.match((await contata('lugar-01')).erro, /já falou com esta empresa hoje/);

  relogio.agora = diasDepois(1);
  assert.match((await contata('lugar-01')).erro, /marque uma data de retorno/);
  await guarda('lugar-01', { status: 'interessada', retorno: '2027-03-13' });
  assert.match((await contata('lugar-01')).erro, /13\/03\/2027/);

  relogio.agora = diasDepois(3);
  const r = await contata('lugar-01');
  assert.deepEqual([r.codigo, r.ficha.status, r.ficha.retorno, r.ficha.contatos.length], [200, 'interessada', '', 2]);
  relogio.agora = diasDepois(4);
  assert.equal((await contata('lugar-01')).codigo, 409);
});

test('10 contatos por dia, somando WhatsApp e ligação', async () => {
  const { guarda, contata, relogio } = await comeca();
  for (let i = 1; i <= 11; i += 1) await guarda(`lugar-${i}`);
  for (let i = 1; i <= 10; i += 1) assert.equal((await contata(`lugar-${i}`, { canal: i % 2 ? 'whatsapp' : 'ligacao' })).contatosHoje, i);
  assert.match((await contata('lugar-11')).erro, /10 contatos de hoje/);

  relogio.agora = new Date('2027-03-11T02:59:00Z'); // 23:59 do mesmo dia no Brasil
  assert.equal((await contata('lugar-11')).codigo, 409);
  relogio.agora = new Date('2027-03-11T03:01:00Z'); // já é o dia seguinte
  assert.equal((await contata('lugar-11')).contatosHoje, 1);
});

test('vários cliques ao mesmo tempo não furam o limite', async () => {
  const { guarda, contata } = await comeca();
  for (let i = 1; i <= 15; i += 1) await guarda(`lugar-${i}`);
  const respostas = await Promise.all([...Array.from({ length: 15 }, (_, i) => contata(`lugar-${i + 1}`)), contata('lugar-1'), contata('lugar-1')]);
  assert.equal(respostas.filter((r) => r.codigo === 200).length, 10);
});

test('"não enviei" devolve tudo como estava, mas só no mesmo dia', async () => {
  const { pede, guarda, contata, relogio } = await comeca();
  await guarda('lugar-01', { status: 'a-contatar', retorno: '2027-03-10' });
  await contata('lugar-01');
  const r = await pede('/api/desfazer', { id: 'lugar-01' });
  assert.deepEqual([r.ficha.status, r.ficha.retorno, r.ficha.observacao, r.ficha.contatos, r.contatosHoje], ['a-contatar', '2027-03-10', OBSERVACAO, [], 0]);
  assert.equal((await pede('/api/desfazer', { id: 'lugar-01' })).codigo, 409);

  await contata('lugar-01');
  relogio.agora = diasDepois(1);
  assert.equal((await pede('/api/desfazer', { id: 'lugar-01' })).codigo, 409);
});

test('desfazer não apaga um "não quer contato" marcado depois', async () => {
  const { pede, guarda, contata } = await comeca();
  await guarda('lugar-01', { status: 'a-contatar', retorno: '2027-03-10' });
  await contata('lugar-01');
  await guarda('lugar-01', { status: 'nao-quer-contato' });
  const { ficha } = await pede('/api/desfazer', { id: 'lugar-01' });
  assert.deepEqual([ficha.status, ficha.retorno], ['nao-quer-contato', '']);
});

/* ---------- Segurança e arquivos ---------- */

test('só atende o navegador deste computador e só entrega as páginas do programa', async () => {
  const { url, pede, pasta } = await comeca();
  const crua = (caminho, cabecalhos = {}, metodo = 'GET') => new Promise((certo, errado) => {
    request(url, { path: caminho, method: metodo, headers: cabecalhos }, (r) => { r.resume(); certo(r); }).on('error', errado).end();
  });
  const comando = { 'x-buscador': '1' };
  assert.equal((await crua('/api/estado', { ...comando, host: 'site-malvado.com' })).statusCode, 403);
  assert.equal((await crua('/', { host: 'site-malvado.com' })).statusCode, 403);
  assert.equal((await crua('/api/estado')).statusCode, 403); // sem o aviso especial que só a nossa tela manda
  assert.equal((await crua('/api/buscar', { origin: 'https://site-malvado.com' }, 'POST')).statusCode, 403);
  assert.equal((await crua('/api/inventado', comando)).statusCode, 404);
  for (const caminho of ['/codigo/guardar.mjs', '/../package.json', '/codigo/../package.json', '/tela/', '/favicon.ico', `/${pasta}/chave-google.txt`]) assert.equal((await crua(caminho)).statusCode, 404, caminho);
  for (const caminho of ['/', '/ajuda', '/tela/estilo.css', '/tela/ajuda.css', '/tela/tela.js', '/tela/google-maps.svg', '/codigo/regras.mjs']) {
    const r = await crua(caminho);
    assert.deepEqual([r.statusCode, r.headers['cache-control'], r.headers['access-control-allow-origin']], [200, 'no-store', undefined], caminho);
    assert.match(r.headers['content-security-policy'], /default-src 'none'/);
  }
  assert.equal((await pede('/api/configuracoes', { nome: 'a'.repeat(60_000) })).codigo, 413);
  const quebrado = await fetch(`${url}/api/salvar`, { method: 'POST', headers: comando, body: '{quebrado' });
  assert.equal(quebrado.status, 400);
});

test('recusa textos de mensagem que não servem', async () => {
  const { pede } = await comeca();
  const { mensagemPrimeira, mensagemRetorno } = await pede('/api/estado');
  const salva = (campos) => pede('/api/configuracoes', { nome: 'Ana', mensagemPrimeira, mensagemRetorno, ...campos });
  assert.equal((await salva({ nome: ' ' })).codigo, 400);
  assert.match((await salva({ mensagemPrimeira: 'Oi, {empresa}!' })).erro, /\{observacao\}/);
  assert.match((await salva({ mensagemRetorno: 'Oi! {observacao}' })).erro, /\{empresa\}/);
  assert.equal((await salva({ mensagemRetorno: undefined })).codigo, 400);
  assert.equal((await salva({ nome: '  Ana   Paula ' })).nome, 'Ana Paula');
});

test('arquivo com defeito: usa a cópia, e nunca apaga a lista calado', async () => {
  const { google, pasta, guarda, fecha } = await comeca();
  await guarda('pediu-para-parar', { status: 'nao-quer-contato' });
  await guarda('lugar-02');
  fecha();
  const lista = join(pasta, 'minha-lista.json');
  const aviso = console.warn;
  console.warn = () => {};
  writeFileSync(lista, '{"empresas": [{"id": "pedi');
  const de_novo = await liga({ google, pasta });
  console.warn = aviso;
  assert.deepEqual((await de_novo.pede('/api/lista')).fichas.map((f) => f.status), ['nao-quer-contato']);
  assert.ok(existsSync(`${lista}.com-defeito`));
  de_novo.fecha();

  writeFileSync(lista, '');
  writeFileSync(join(pasta, 'minha-lista.copia.json'), 'também quebrada');
  await assert.rejects(liga({ google, pasta }), /está com defeito e não há cópia boa/);
  assert.equal(readFileSync(lista, 'utf8'), ''); // não mexeu em nada
});
