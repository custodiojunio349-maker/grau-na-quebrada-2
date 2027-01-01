/* Confere as regras, sem servidor e sem navegador. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CONTATOS_POR_DIA, MENSAGEM_PRIMEIRA, MENSAGEM_RETORNO, OBSERVACAO_MAXIMA,
  analisaTelefone, dataBonita, dataDeHoje, dataExiste, escondida, fichaNova, filtra, linkMaps, linkWhatsApp,
  montaMensagem, podeContatar, problemaNoModelo, retornoChegou,
} from '../codigo/regras.mjs';

const HOJE = '2027-03-10';
const ficha = (campos) => ({ ...fichaNova('abc'), status: 'a-contatar', ...campos });
const contato = (dia) => ({ dia, canal: 'whatsapp', observacao: 'x', statusAntes: 'a-contatar', retornoAntes: '' });

test('a busca só deixa passar empresa ativa, com telefone e sem site', () => {
  const base = { ativa: true, telefone: '(31) 98888-0001', site: '' };
  const lugares = [
    { id: 'boa', ...base },
    { id: 'fechada', ...base, ativa: false },
    { id: 'com-site', ...base, site: 'https://exemplo.com' },
    { id: 'sem-telefone', ...base, telefone: '' },
    { id: 'pediu-para-parar', ...base },
    { id: 'eu-vi-o-site', ...base },
  ];
  const fichas = new Map([
    ['pediu-para-parar', ficha({ status: 'nao-quer-contato' })],
    ['eu-vi-o-site', ficha({ temSite: true })],
  ]);
  const { empresas, fora, total } = filtra(lugares, fichas);
  assert.deepEqual(empresas.map((e) => e.id), ['boa']);
  assert.deepEqual(fora, { naoQuerContato: 1, marcadaComSite: 1, fechada: 1, comSite: 1, semTelefone: 1 });
  assert.equal(total, 6);
});

test('empresa nova chega como "verificar"', () => {
  assert.equal(fichaNova('abc').status, 'verificar');
});

test('reconhece celular, fixo e os outros números', () => {
  const casos = [
    [{ telefone: '(31) 98888-0001', telefoneInternacional: '+55 31 98888-0001' }, 'celular', '5531988880001'],
    [{ telefone: '(31) 98888-0001' }, 'celular', '5531988880001'],
    [{ telefone: '(31) 3333-0001', telefoneInternacional: '+55 31 3333-0001' }, 'fixo', '553133330001'],
    [{ telefone: '(11) 2222-0001' }, 'fixo', '551122220001'],
    [{ telefone: '0800 555 0119', telefoneInternacional: '+55 800 555 0119' }, 'outro', ''],
    [{ telefone: '4004-0001' }, 'outro', ''],
    [{ telefone: '(31) 8888-0001' }, 'outro', ''], // celular antigo, sem o 9
    [{ telefone: '021 234 567', telefoneInternacional: '+351 21 234 5678' }, 'outro', ''], // outro país
    [{ telefone: '' }, 'outro', ''],
    [undefined, 'outro', ''],
  ];
  for (const [telefones, tipo, numero] of casos) assert.deepEqual(analisaTelefone(telefones), { tipo, numero }, JSON.stringify(telefones));
});

test('a mensagem leva o nome da empresa, a observação e o seu nome', () => {
  const texto = montaMensagem(MENSAGEM_PRIMEIRA, { empresa: 'Padaria Sol', observacao: '  Adorei a fachada nova.  ', nome: 'Ana' });
  assert.match(texto, /^Olá, Padaria Sol! Tudo bem\? Aqui é Ana\./);
  assert.match(texto, /\n\nAdorei a fachada nova\.\n\n/);
  assert.doesNotMatch(texto, /[{}]/);
  assert.doesNotMatch(montaMensagem(MENSAGEM_RETORNO, { empresa: 'Padaria Sol', observacao: 'Oi', nome: 'Ana' }), /[{}]/);
});

test('sinais estranhos no nome da empresa não bagunçam a mensagem', () => {
  assert.equal(montaMensagem('{empresa}: {observacao}', { empresa: 'Bar $& {observacao}', observacao: '100% $1', nome: '' }), 'Bar $& {observacao}: 100% $1');
});

test('o link do WhatsApp leva o texto inteiro, com acento, sinal e linha nova', () => {
  const texto = 'Olá, Pão & Cia! 100% #1?\n\nAté já 😀 +5';
  const link = linkWhatsApp('5531988880001', texto);
  assert.ok(link.startsWith('https://wa.me/5531988880001?text='));
  assert.equal(new URL(link).searchParams.get('text'), texto);
});

test('o link do Google Maps usa o código do lugar', () => {
  const link = new URL(linkMaps('ChIJ_abc-1', { tipo: 'padaria', bairro: 'Centro', cidade: 'Santa Luzia' }));
  assert.equal(link.origin + link.pathname, 'https://www.google.com/maps/search/');
  assert.deepEqual(Object.fromEntries(link.searchParams), { api: '1', query: 'padaria Centro Santa Luzia', query_place_id: 'ChIJ_abc-1' });
  assert.equal(new URL(linkMaps('abc', null)).searchParams.get('query'), 'empresa');
});

test('o botão de contato só abre quando está tudo certo', () => {
  const certo = { hoje: HOJE, contatosHoje: 0, observacao: 'A fila do pão estava enorme!', nome: 'Ana' };
  const casos = [
    ['tudo certo', {}, {}, ''],
    ['nunca falou e marcou retorno para depois', { retorno: '2027-04-01' }, {}, ''],
    ['não quer contato', { status: 'nao-quer-contato' }, {}, /não quer contato/],
    ['já tem site', { temSite: true }, {}, /já tem site/],
    ['falta verificar', { status: 'verificar' }, {}, /confira se ela tem site/],
    ['já falou hoje', { status: 'contatada', contatos: [contato(HOJE)], retorno: HOJE }, {}, /hoje/],
    ['já falou antes, sem retorno', { status: 'contatada', contatos: [contato('2027-03-01')] }, {}, /marque uma data/],
    ['voltou o status, mas já falou antes', { status: 'a-contatar', contatos: [contato('2027-03-01')] }, {}, /marque uma data/],
    ['marcou contatada sem usar o botão', { status: 'contatada' }, {}, /marque uma data/],
    ['retorno ainda não chegou', { status: 'interessada', contatos: [contato('2027-03-01')], retorno: '2027-03-11' }, {}, /11\/03\/2027/],
    ['retorno é hoje', { status: 'interessada', contatos: [contato('2027-03-01')], retorno: HOJE }, {}, ''],
    ['retorno atrasado', { status: 'contatada', contatos: [contato('2027-03-01')], retorno: '2027-03-05' }, {}, ''],
    ['nono contato do dia', {}, { contatosHoje: CONTATOS_POR_DIA - 1 }, ''],
    ['limite do dia', {}, { contatosHoje: CONTATOS_POR_DIA }, /10 contatos/],
    ['falta o nome', {}, { nome: '' }, /seu nome/],
    ['sem observação', {}, { observacao: '' }, /Escreva a sua observação/],
    ['só espaços e sinais', {}, { observacao: ' \n ... !!! --- ??? ' }, /Escreva a sua observação/],
    ['observação curta demais', {}, { observacao: 'Gostei' }, /pelo menos 10 letras/],
    ['observação comprida demais', {}, { observacao: 'a'.repeat(OBSERVACAO_MAXIMA + 1) }, /300 letras/],
  ];
  for (const [nome, campos, situacao, esperado] of casos) {
    const { pode, motivo } = podeContatar(ficha(campos), { ...certo, ...situacao });
    assert.equal(pode, esperado === '', `${nome}: ${motivo}`);
    assert.match(motivo, esperado === '' ? /^$/ : esperado, nome);
  }
});

test('"não quer contato" e "já tem site" ficam escondidas e sem retorno', () => {
  assert.equal(escondida(ficha({ status: 'nao-quer-contato' })), true);
  assert.equal(escondida(ficha({ temSite: true })), true);
  assert.equal(escondida(ficha({})), false);
  assert.equal(retornoChegou(ficha({ status: 'nao-quer-contato', retorno: HOJE }), HOJE), false);
  assert.equal(retornoChegou(ficha({ retorno: HOJE }), HOJE), true);
  assert.equal(retornoChegou(ficha({ retorno: '2027-03-11' }), HOJE), false);
  assert.equal(retornoChegou(ficha({ retorno: '' }), HOJE), false);
});

test('datas', () => {
  assert.equal(dataDeHoje(new Date(2027, 0, 5, 23, 59)), '2027-01-05');
  assert.equal(dataBonita('2027-01-05'), '05/01/2027');
  for (const boa of ['2027-01-31', '2028-02-29']) assert.equal(dataExiste(boa), true, boa);
  for (const ruim of ['2027-02-29', '2027-13-01', '2027-00-10', '31/01/2027', '', '2027-1-5']) assert.equal(dataExiste(ruim), false, ruim);
});

test('não aceita um texto de mensagem sem a empresa ou sem a observação', () => {
  assert.equal(problemaNoModelo(MENSAGEM_PRIMEIRA), '');
  assert.equal(problemaNoModelo(MENSAGEM_RETORNO), '');
  assert.match(problemaNoModelo('Oi! {observacao}'), /\{empresa\}/);
  assert.match(problemaNoModelo('Oi, {empresa}!'), /\{observacao\}/);
  assert.match(problemaNoModelo(`{empresa} {observacao} ${'a'.repeat(700)}`), /longo/);
});
