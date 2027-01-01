/*
  Usa a tela num navegador de verdade, clicando e digitando como você faria. Nada sai para a internet.
  Precisa do Playwright (npm install --no-save playwright). Sem ele, estes testes são pulados.
*/
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';
import { CHAVE, googleFalso, liga, lugar } from './ajuda.mjs';

process.env.TZ = 'America/Sao_Paulo';

let playwright;
try {
  playwright = createRequire(import.meta.url)('playwright');
} catch {
  // não está instalado
}
const opcoes = { skip: playwright ? false : 'o Playwright não está instalado' };

const DIA_1 = new Date('2027-03-10T15:00:00Z');
const OBSERVACAO = 'Passei aí ontem e a fila do pão de queijo estava enorme!';
let navegador;
before(async () => { navegador = await playwright?.chromium.launch(); });
after(() => navegador?.close());

/* Liga o programa e abre a tela, com o relógio dos dois parado no mesmo instante. */
async function abre(t, { google, largura = 1280 } = {}) {
  const relogio = { agora: DIA_1 };
  const programa = await liga({ google, agora: () => relogio.agora });
  const contexto = await navegador.newContext({ viewport: { width: largura, height: 900 }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
  await contexto.route((url) => url.hostname !== '127.0.0.1', (rota) => rota.fulfill({ contentType: 'text/html', body: '<title>fora</title>' }));
  const pagina = await contexto.newPage();
  const problemas = [];
  pagina.on('pageerror', (erro) => problemas.push(erro.message));
  pagina.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) problemas.push(m.text()); });
  const mudaDia = async (dia) => {
    relogio.agora = dia;
    await pagina.clock.setFixedTime(dia);
  };
  await mudaDia(DIA_1);
  await pagina.goto(programa.url);
  await pagina.locator('#placar-contatos', { hasText: 'de 10' }).waitFor(); // a tela terminou de carregar
  t.after(async () => {
    await contexto.close();
    programa.fecha();
    programa.apaga();
  });

  const aba = (nome) => pagina.getByRole('navigation').getByRole('button', { name: nome, exact: true }).click();
  const busca = async () => {
    await pagina.locator('#form-busca button').click();
    await pagina.locator('#resultado .resumo').waitFor();
  };
  const cartao = (nome) => pagina.locator('.cartao').filter({ has: pagina.getByRole('heading', { name: nome, exact: true }) });
  const poeNome = async () => {
    await aba('Configurações');
    await pagina.getByLabel('Seu nome').fill('Ana');
    await pagina.getByRole('button', { name: 'Salvar', exact: true }).click();
    await pagina.getByText('Configurações salvas').waitFor();
  };
  const placar = () => pagina.locator('#placar-contatos').textContent();
  return { ...programa, contexto, pagina, problemas, mudaDia, aba, busca, cartao, poeNome, placar };
}

const clica = (onde, nome) => onde.getByRole('button', { name: nome }).click();

/* Espera até a condição valer (a tela salva sozinha meio segundo depois de digitar). */
async function espera(condicao, oque) {
  for (let i = 0; i < 60; i += 1) {
    if (await condicao()) return;
    await new Promise((r) => { setTimeout(r, 50); });
  }
  assert.fail(`não aconteceu: ${oque}`);
}

test('exemplo, do começo ao fim: verificar, escrever, abrir o WhatsApp e não repetir', opcoes, async (t) => {
  const { pagina, contexto, problemas, aba, busca, cartao, poeNome, placar } = await abre(t);
  await busca();
  assert.equal(await pagina.locator('.cartao').count(), 10);
  assert.deepEqual(new Set(await pagina.locator('.status').evaluateAll((s) => s.map((e) => e.value))), new Set(['verificar']));
  assert.equal(await pagina.getByRole('button', { name: /WhatsApp|Registrar/ }).count(), 0);

  const padaria = cartao('Padaria Pão da Praça');
  await clica(padaria, 'Não achei site');
  const botao = padaria.getByRole('button', { name: 'Abrir o WhatsApp com o texto' });
  const motivo = padaria.locator('.motivo');
  const observacao = padaria.getByLabel('Sua observação sobre esta empresa');
  await botao.waitFor();
  assert.equal(await botao.isDisabled(), true);
  assert.match(await motivo.textContent(), /seu nome/);

  await poeNome();
  await aba('Buscar');
  assert.equal(await botao.isDisabled(), true);
  assert.match(await motivo.textContent(), /Escreva a sua observação/);
  await observacao.fill('Gostei');
  assert.equal(await botao.isDisabled(), true);
  await observacao.fill(OBSERVACAO);
  assert.equal(await botao.isEnabled(), true);
  const previa = await padaria.locator('.previa').textContent();
  assert.match(previa, /^Olá, Padaria Pão da Praça!.*Ana/);
  assert.ok(previa.includes(OBSERVACAO));

  const [whats] = await Promise.all([contexto.waitForEvent('page'), botao.click()]);
  const link = new URL(whats.url());
  assert.equal(link.origin + link.pathname, 'https://wa.me/'); // no exemplo, sem número: você escolhe a conversa
  assert.equal(link.searchParams.get('text'), previa);
  assert.equal(await whats.evaluate(() => window.opener), null);

  await padaria.getByText('Contato de hoje anotado').waitFor();
  assert.equal(await botao.count(), 0);
  assert.equal(await padaria.locator('.status').inputValue(), 'contatada');
  assert.equal(await placar(), '1 de 10');

  await clica(padaria, 'Não enviei: desfazer');
  await botao.waitFor();
  assert.equal(await observacao.inputValue(), OBSERVACAO);
  assert.equal(await placar(), '0 de 10');
  await botao.click();
  await padaria.getByText('Contato de hoje anotado').waitFor();

  // Outra ficha com o mesmo telefone também fica fechada
  await clica(pagina, 'Buscar mais');
  const loja2 = cartao('Padaria Pão da Praça (loja 2)');
  await clica(loja2, 'Não achei site');
  await loja2.getByLabel('Sua observação sobre esta empresa').fill(OBSERVACAO);
  assert.equal(await loja2.getByRole('button', { name: 'Abrir o WhatsApp com o texto' }).isDisabled(), true);
  assert.match(await loja2.locator('.motivo').textContent(), /mesmo de "Padaria Pão da Praça", que você já procurou/);
  assert.deepEqual(problemas, []);
});

test('telefone fixo: sugere ligar e não abre o WhatsApp', opcoes, async (t) => {
  const { pagina, aba, busca, cartao, poeNome, placar, contexto } = await abre(t);
  await poeNome();
  await aba('Buscar');
  await busca();
  const oficina = cartao('Oficina do Tonho');
  await clica(oficina, 'Não achei site');
  await oficina.getByText('Este número é fixo').waitFor();
  assert.match(await oficina.locator('.alerta').textContent(), /O melhor é ligar: \(23\) 3555-0103/);
  assert.equal(await oficina.getByRole('button', { name: /WhatsApp/ }).count(), 0);
  const ligar = oficina.getByRole('button', { name: 'Registrar ligação' });
  assert.equal(await ligar.isDisabled(), true);
  await oficina.getByLabel('Sua observação sobre esta empresa').fill('Vi que vocês consertam moto antiga.');
  await ligar.click();
  await oficina.getByText('Agora é só ligar para (23) 3555-0103').waitFor();
  assert.equal(await placar(), '1 de 10');
  assert.equal(contexto.pages().length, 1);
  assert.equal(await pagina.locator('.aviso.erro').count(), 0);
});

test('"não quer contato" some e não volta, mas dá para desfazer um engano', opcoes, async (t) => {
  const { pagina, aba, busca, cartao } = await abre(t);
  await busca();
  const salao = cartao('Salão Fio de Ouro');
  await salao.getByLabel('Status').selectOption('nao-quer-contato');
  await salao.waitFor({ state: 'detached' });
  await clica(pagina.locator('.aviso'), 'Desfazer');
  await salao.waitFor();
  await salao.getByLabel('Status').selectOption('nao-quer-contato');
  await salao.waitFor({ state: 'detached' });

  await pagina.reload();
  await busca();
  assert.equal(await salao.count(), 0);
  assert.match(await pagina.locator('.resumo').textContent(), /1 não quer contato/);
  await aba('Minha lista');
  await pagina.getByText('Nenhuma empresa aqui').waitFor();
  await clica(pagina, 'Não quer contato (1)');
  assert.equal(await pagina.locator('.cartao').count(), 1);
});

test('mexer na lista logo depois de buscar atualiza o cartão que está na tela', opcoes, async (t) => {
  const { pagina, aba, busca, cartao } = await abre(t);
  await busca();
  const padaria = cartao('Padaria Pão da Praça');
  await clica(padaria, 'Guardar na minha lista');
  await padaria.getByText('Na sua lista').waitFor();
  await aba('Minha lista');
  await padaria.waitFor();
  await clica(padaria, 'Não achei site');
  await padaria.getByText('Próximo passo: mandar a mensagem').waitFor();
  await clica(pagina, 'A contatar (1)');
  assert.equal(await padaria.count(), 1);
  await aba('Buscar'); // a busca continua lá, já com o status novo
  assert.equal(await padaria.locator('.status').inputValue(), 'a-contatar');
  assert.equal(await pagina.locator('.cartao').count(), 10);
});

test('trocar de aba com a busca ainda carregando não confunde os cartões', opcoes, async (t) => {
  const { pagina, aba, busca, cartao } = await abre(t);
  await busca();
  const padaria = cartao('Padaria Pão da Praça');
  await clica(padaria, 'Guardar na minha lista');
  await padaria.getByText('Na sua lista').waitFor();
  await pagina.route('**/api/buscar', async (rota) => {
    await new Promise((r) => { setTimeout(r, 300); });
    await rota.continue();
  });
  await pagina.getByLabel('Bairro').fill('Outro bairro');
  const resposta = pagina.waitForResponse('**/api/buscar');
  await pagina.locator('#form-busca button').click();
  await aba('Minha lista');
  await padaria.waitFor();
  await resposta;
  await clica(padaria, 'Não achei site');
  await padaria.getByText('Próximo passo: mandar a mensagem').waitFor();
  assert.equal(await pagina.locator('.cartao').count(), 1);
});

test('"já tem site" também some das buscas', opcoes, async (t) => {
  const { pagina, busca, cartao } = await abre(t);
  await busca();
  await clica(cartao('Barbearia Navalha Fina'), 'Já tem site');
  await cartao('Barbearia Navalha Fina').waitFor({ state: 'detached' });
  await pagina.reload();
  await busca();
  assert.equal(await cartao('Barbearia Navalha Fina').count(), 0);
  assert.match(await pagina.locator('.resumo').textContent(), /você marcou que já tem site/);
});

test('o que você digita fica salvo, mesmo fechando a página no meio', opcoes, async (t) => {
  const { pagina, aba, busca, cartao, pede } = await abre(t);
  await busca();
  const padaria = cartao('Padaria Pão da Praça');
  await padaria.getByText('Minhas anotações e retorno').click();
  await padaria.getByLabel('Anotações').fill('Falar com a dona.');
  await padaria.getByLabel('Apelido').fill('a do pão de queijo');
  await padaria.getByLabel('Data de retorno').fill('2027-03-20');
  await espera(async () => (await pede('/api/lista')).fichas[0]?.retorno === '2027-03-20', 'salvar a data');
  await padaria.getByLabel('Anotações').fill('Falar com a dona. Ligar cedo.');
  await pagina.reload();
  await aba('Minha lista');
  const guardada = cartao('a do pão de queijo');
  await guardada.waitFor();
  assert.equal(await guardada.getByLabel('Anotações').inputValue(), 'Falar com a dona. Ligar cedo.');
  assert.equal(await guardada.getByLabel('Data de retorno').inputValue(), '2027-03-20');
  assert.equal(await pagina.getByText('Padaria Pão da Praça').count(), 0); // o nome é do Google, não fica
  await clica(guardada, 'Ver nome e telefone');
  await cartao('Padaria Pão da Praça').waitFor();
});

test('data de retorno digitada no teclado, e data passada é recusada', opcoes, async (t) => {
  const { pagina, busca, cartao, pede } = await abre(t);
  await busca();
  const padaria = cartao('Padaria Pão da Praça');
  await padaria.getByText('Minhas anotações e retorno').click();
  const data = padaria.getByLabel('Data de retorno');
  await data.focus();
  await pagina.keyboard.type('12122027', { delay: 30 }); // 12/12: serve para navegador em português e em inglês
  await espera(async () => (await pede('/api/lista')).fichas[0]?.retorno === '2027-12-12', 'salvar a data digitada');
  assert.equal(await data.inputValue(), '2027-12-12');
  for (const ruim of ['2027-03-01', '2100-01-01']) {
    await data.fill(ruim);
    await data.blur();
    await pagina.getByText('A data de retorno precisa ser de hoje em diante').waitFor();
    assert.equal(await data.inputValue(), '2027-12-12');
    await clica(pagina.locator('.aviso'), 'Fechar');
  }
  assert.equal((await pede('/api/lista')).fichas[0].retorno, '2027-12-12');
});

test('dias depois: o retorno aparece primeiro e libera o botão com a mensagem de retorno', opcoes, async (t) => {
  const { pagina, aba, busca, cartao, poeNome, mudaDia, placar } = await abre(t);
  await poeNome();
  await aba('Buscar');
  await busca();
  const padaria = cartao('Padaria Pão da Praça');
  await clica(padaria, 'Não achei site');
  await padaria.getByLabel('Sua observação sobre esta empresa').fill(OBSERVACAO);
  await clica(padaria, 'Abrir o WhatsApp com o texto');
  await padaria.getByText('Contato de hoje anotado').waitFor();
  await padaria.getByLabel('Data de retorno').fill('2027-03-12');
  await clica(cartao('Oficina do Tonho'), 'Não achei site');

  await mudaDia(new Date('2027-03-11T15:00:00Z'));
  await pagina.reload();
  assert.equal(await placar(), '0 de 10');
  await aba('Minha lista');
  await pagina.getByText('Retorno marcado para 12/03/2027').waitFor();

  await mudaDia(new Date('2027-03-12T15:00:00Z'));
  await pagina.reload();
  await aba('Minha lista');
  await clica(pagina, 'Retorno para hoje (1)');
  await clica(pagina.locator('.cartao'), 'Ver nome e telefone');
  await padaria.getByText('Hoje é dia de retorno').waitFor();
  assert.match(await padaria.locator('.previa').textContent(), /que falou com vocês sobre o site/);
  await padaria.getByLabel('Sua observação sobre esta empresa').fill('Consegui montar aquela ideia que comentei.');
  await clica(padaria, 'Abrir o WhatsApp com o texto');
  await padaria.getByText('Contato de hoje anotado').waitFor();
  assert.equal(await padaria.locator('.historico li').count(), 2);
});

test('depois de 10 contatos, o botão fica fechado', opcoes, async (t) => {
  const { pagina, aba, busca, cartao, poeNome, pede, placar } = await abre(t);
  await poeNome();
  for (const n of ['02', '05', '07', '09', '11', '15', '17', '19', '21', '23']) {
    await pede('/api/salvar', { id: `exemplo-${n}`, campos: { status: 'a-contatar' } });
    assert.equal((await pede('/api/contatar', { id: `exemplo-${n}`, canal: 'ligacao', observacao: OBSERVACAO })).codigo, 200);
  }
  await aba('Buscar');
  await busca();
  const padaria = cartao('Padaria Pão da Praça');
  await clica(padaria, 'Não achei site');
  await padaria.getByLabel('Sua observação sobre esta empresa').fill(OBSERVACAO);
  assert.equal(await padaria.getByRole('button', { name: 'Abrir o WhatsApp com o texto' }).isDisabled(), true);
  assert.match(await padaria.locator('.motivo').textContent(), /10 contatos de hoje/);
  assert.equal(await placar(), '10 de 10');
});

test('modo real: chave, busca, contador e número certo no WhatsApp', opcoes, async (t) => {
  const google = await googleFalso();
  t.after(google.fecha);
  const { pagina, contexto, problemas, aba, busca, cartao, poeNome, pede } = await abre(t, { google });
  const malvada = '<img src=x onerror=alert(1)>';
  await poeNome();
  await pagina.getByLabel('Cole a chave aqui').fill(CHAVE);
  await clica(pagina, 'Salvar e testar a chave');
  await pagina.getByText('A chave funciona!').waitFor();
  assert.equal(await pagina.getByLabel('Cole a chave aqui').inputValue(), '');
  assert.equal(await pagina.locator('#faixa-exemplo').isVisible(), false);

  google.pedidos.length = 0;
  google.responde = ({ metodo, corpo }) => {
    if (metodo === 'GET') return [200, lugar('lugar-01', { displayName: { text: malvada } })];
    return [200, corpo.pageToken ? { places: [lugar('lugar-02')] } : { places: [lugar('lugar-01', { displayName: { text: malvada } })], nextPageToken: 'mais' }];
  };
  await aba('Buscar');
  await pagina.getByLabel('Cidade').fill('Santa Luzia, MG');
  await pagina.getByLabel('Tipo de negócio').fill('padaria');
  await busca();
  assert.match(await pagina.locator('#placar-google').textContent(), /1 de 30 hoje, 1 de 900 no mês/);
  await cartao(malvada).waitFor(); // código no nome aparece como texto, não roda
  assert.equal(await pagina.locator('.cartao img:not(.logo-google)').count(), 0);
  const logo = await pagina.getByAltText('Google Maps').evaluate(async (i) => { await i.decode(); return { altura: i.height, proporcao: i.width / i.height }; });
  assert.ok(logo.altura >= 16 && logo.altura <= 19 && Math.abs(logo.proporcao - 98 / 18) < 0.1, 'o logotipo do Google segue o tamanho que ele pede');

  await pagina.locator('#form-busca button').click();
  await pagina.getByText('Não gastei outra consulta').waitFor();
  assert.equal(google.pedidos.length, 1);
  await clica(pagina, 'Buscar mais 20 (1 consulta)');
  await cartao('Empresa lugar-02').waitFor();
  assert.equal(google.pedidos.length, 2);

  const empresa = cartao('Empresa lugar-02');
  await clica(empresa, 'Não achei site');
  await empresa.getByLabel('Sua observação sobre esta empresa').fill(OBSERVACAO);
  const [whats] = await Promise.all([contexto.waitForEvent('page'), empresa.getByRole('button', { name: 'Abrir o WhatsApp com o texto' }).click()]);
  assert.equal(new URL(whats.url()).pathname, '/5531988880001');

  await clica(cartao(malvada), 'Guardar na minha lista');
  await espera(async () => (await pede('/api/lista')).fichas.length === 2, 'guardar na lista');
  await pagina.reload();
  await aba('Minha lista');
  await clica(pagina, 'Verificar (1)');
  await clica(pagina, 'Ver nome e telefone (1 consulta)');
  await cartao(malvada).waitFor();
  assert.equal(google.pedidos.length, 3);
  assert.ok(!(await pagina.content()).includes(CHAVE));
  assert.deepEqual(problemas, []);
});

test('dois cliques rápidos não gastam duas consultas', opcoes, async (t) => {
  const google = await googleFalso();
  t.after(google.fecha);
  const { pagina, aba } = await abre(t, { google });
  await aba('Configurações');
  await pagina.getByLabel('Cole a chave aqui').fill(CHAVE);
  await clica(pagina, 'Salvar e testar a chave');
  await pagina.getByText('A chave funciona!').waitFor();
  google.pedidos.length = 0;
  google.responde = () => new Promise((certo) => { setTimeout(certo, 200, [200, { places: [lugar('lugar-01')] }]); });
  await aba('Buscar');
  await pagina.getByLabel('Cidade').fill('Santa Luzia');
  await pagina.getByLabel('Tipo de negócio').fill('padaria');
  await pagina.locator('#form-busca button').dblclick();
  await pagina.getByLabel('Tipo de negócio').press('Enter');
  await pagina.locator('.cartao').waitFor();
  assert.equal(google.pedidos.length, 1);
});

test('mudar de modo não joga o rascunho do exemplo na lista de verdade', opcoes, async (t) => {
  const google = await googleFalso();
  t.after(google.fecha);
  const { pagina, aba, busca, cartao, pede } = await abre(t, { google });
  await busca();
  await cartao('Padaria Pão da Praça').getByText('Minhas anotações e retorno').click();
  await cartao('Padaria Pão da Praça').getByLabel('Anotações').fill('rascunho do exemplo');
  await aba('Configurações');
  await pagina.getByLabel('Cole a chave aqui').fill(CHAVE);
  await clica(pagina, 'Salvar e testar a chave');
  await pagina.getByText('A chave funciona!').waitFor();
  await new Promise((r) => { setTimeout(r, 700); });
  assert.deepEqual((await pede('/api/lista')).fichas, []);
  await pede('/api/modo', { modo: 'exemplo' });
  assert.equal((await pede('/api/lista')).fichas[0].anotacoes, 'rascunho do exemplo');
});

test('programa desligado: avisa e explica o que fazer', opcoes, async (t) => {
  const { pagina, fecha } = await abre(t);
  fecha();
  await pagina.locator('#form-busca button').click();
  await pagina.getByText('O programa está desligado. Abra o Iniciar de novo').waitFor();
});

test('a tela e a ajuda cabem num celular e a ajuda abre pelo programa', opcoes, async (t) => {
  const { pagina, contexto, problemas, busca } = await abre(t, { largura: 380 });
  const sobra = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await busca();
  assert.ok(await sobra(pagina) <= 0);
  const [ajuda] = await Promise.all([contexto.waitForEvent('page'), pagina.getByRole('link', { name: 'Ajuda' }).first().click()]);
  await ajuda.getByRole('heading', { name: 'Comece aqui' }).waitFor();
  assert.ok(await sobra(ajuda) <= 0);
  assert.equal(await ajuda.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].filter((a) => !document.querySelector(a.getAttribute('href'))).length), 0);
  assert.notEqual(await ajuda.evaluate(() => getComputedStyle(document.querySelector('.passos li'), '::before').backgroundColor), 'rgba(0, 0, 0, 0)');
  assert.deepEqual(problemas, []);
});
