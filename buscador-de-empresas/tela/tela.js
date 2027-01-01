/*
  TELA

  Desenha tudo que aparece no navegador. Quem decide se algo pode ou não pode é o servidor;
  aqui as mesmas regras servem para mostrar o aviso antes do clique.

  Os dados do Google (nome, endereço, telefone) ficam só na memória desta página.
  Fechou ou atualizou a página, eles somem. O que é seu fica salvo.
*/
import {
  CONSULTAS_POR_DIA, CONSULTAS_POR_MES, CONTATOS_POR_DIA, MENSAGEM_PRIMEIRA, MENSAGEM_RETORNO, OBSERVACAO_MAXIMA, STATUS,
  analisaTelefone, dataBonita, dataDeHoje, escondida, fichaNova, jaHouveContato, linkMaps, linkWhatsApp,
  montaMensagem, podeContatar, retornoChegou,
} from '../codigo/regras.mjs';

const $ = (id) => document.getElementById(id);

let estado = {}; // modo, seu nome, textos e contadores (vem do servidor)
let busca = null; // a busca que está na tela
let filtro = 'todas';
let quantas = 10; // quantas empresas da lista estão aparecendo
const doGoogle = new Map(); // código do lugar → dados do Google
const fichas = new Map(); // código do lugar → o que é seu

/* ---------- Ajudantes ---------- */

/* Cria um pedaço da tela. Texto entra sempre como texto, nunca como código. "aoclick" liga o clique. */
function cria(nome, opcoes = {}, ...filhos) {
  const e = document.createElement(nome);
  for (const [chave, valor] of Object.entries(opcoes)) {
    if (chave.startsWith('ao')) e.addEventListener(chave.slice(2), valor);
    else if (chave in e) e[chave] = valor;
    else e.setAttribute(chave, valor);
  }
  e.append(...filhos.flat(Infinity).filter((f) => f instanceof Node || (f && typeof f === 'string')));
  return e;
}

const botao = (texto, aoclick, opcoes = {}) => cria('button', { type: 'button', aoclick, ...opcoes }, texto);
const linkFora = (texto, href) => cria('a', { href, target: '_blank', rel: 'noopener' }, texto);

function avisa(texto, { erro = false, acao = null } = {}) {
  const aviso = cria('div', { class: erro ? 'aviso erro' : 'aviso' }, cria('p', {}, texto), acao, botao('Fechar', () => aviso.remove(), { class: 'link' }));
  $('avisos').replaceChildren(aviso);
  if (!erro) setTimeout(() => aviso.remove(), acao ? 12000 : 7000);
}

async function envia(caminho, dados) {
  let resposta;
  let corpo;
  try {
    resposta = await fetch(caminho, {
      method: dados ? 'POST' : 'GET',
      headers: { 'content-type': 'application/json', 'x-buscador': '1' },
      body: dados && JSON.stringify(dados),
    });
    corpo = await resposta.json();
  } catch {
    throw new Error('O programa está desligado. Abra o Iniciar de novo e depois atualize esta página.');
  }
  if (!resposta.ok) throw new Error(corpo.erro);
  Object.assign(estado, Object.fromEntries(Object.entries(corpo).filter(([c]) => c in estado)));
  mostraPlacar();
  return corpo;
}

/* O que mexe na sua lista vai um de cada vez, na ordem, para um salvamento não passar na frente do outro. */
let fila = Promise.resolve();
function naFila(caminho, dados) {
  const vez = fila.then(() => envia(caminho, dados));
  fila = vez.catch(() => {});
  return vez;
}

/* Faz o pedido e mostra o erro na tela se não der certo. Devolve falso quando dá erro. */
async function tenta(funcao) {
  try {
    await funcao();
    return true;
  } catch (erro) {
    avisa(erro.message, { erro: true });
    return false;
  }
}

/* Trava o botão enquanto espera, para dois cliques não gastarem duas consultas. */
async function esperando(alvo, texto, funcao) {
  if (alvo.disabled) return;
  const antes = alvo.textContent;
  alvo.disabled = true;
  alvo.textContent = texto;
  const certo = await tenta(funcao);
  alvo.disabled = false;
  alvo.textContent = antes;
  if (!certo) await envia('/api/estado').catch(() => {}); // consulta que deu erro também conta
}

/* ---------- Alto da tela ---------- */

const noExemplo = () => estado.modo === 'exemplo';

function mostraPlacar() {
  $('placar-contatos').textContent = `${estado.contatosHoje} de ${CONTATOS_POR_DIA}`;
  $('placar-google').textContent = noExemplo()
    ? 'Consultas ao Google: nenhuma no exemplo'
    : `Consultas ao Google: ${estado.consultasHoje} de ${CONSULTAS_POR_DIA} hoje, ${estado.consultasNoMes} de ${CONSULTAS_POR_MES} no mês`;
  for (const c of document.querySelectorAll('.cartao')) c.confere?.();
}

function abreAba(nome) {
  for (const aba of ['buscar', 'lista', 'ajustes']) $(`aba-${aba}`).hidden = aba !== nome;
  // Só a aba aberta tem cartões. Assim nunca existem dois cartões da mesma empresa na página.
  $('resultado').replaceChildren();
  $('lista').replaceChildren();
  for (const b of document.querySelectorAll('nav [data-aba]')) {
    if (b.dataset.aba === nome) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  if (nome === 'buscar') desenhaResultado();
  if (nome === 'lista') tenta(carregaLista);
  if (nome === 'ajustes') preencheAjustes();
  scrollTo(0, 0);
}

/* ---------- Salvar sozinho ---------- */

const rascunhos = new Map(); // o que você digitou e ainda não foi salvo
let relogio;

const fichaDe = (id) => ({ ...(fichas.get(id) ?? fichaNova(id)), ...rascunhos.get(id) });

async function salva(id, campos) {
  const r = await naFila('/api/salvar', { id, campos, busca: fichas.has(id) ? null : busca?.termos });
  fichas.set(id, r.ficha);
}

async function salvaRascunhos() {
  clearTimeout(relogio);
  for (const [id, campos] of [...rascunhos]) {
    rascunhos.delete(id);
    try {
      await salva(id, campos);
    } catch (erro) {
      rascunhos.set(id, { ...campos, ...rascunhos.get(id) }); // não perde o que foi digitado
      throw erro;
    }
    marcaSalvo(id);
  }
}

function marcaSalvo(id) {
  const cartao = cartaoDe(id);
  if (!cartao) return;
  cartao.querySelector('.salvo').textContent = 'Salvo';
  cartao.querySelector('[data-campo="guardar"]')?.remove();
}

/* Chamado a cada letra digitada. Salva meio segundo depois da última. */
function anota(id, campo, valor) {
  rascunhos.set(id, { ...rascunhos.get(id), [campo]: valor });
  cartaoDe(id).querySelector('.salvo').textContent = 'Salvando…';
  clearTimeout(relogio);
  relogio = setTimeout(() => tenta(salvaRascunhos), 500);
}

/* ---------- Cartão de uma empresa ---------- */

const cartaoDe = (id) => document.querySelector(`.cartao[data-id="${CSS.escape(id)}"]`);

function desenhaCartao(id) {
  const ficha = fichaDe(id);
  const empresa = doGoogle.get(id);
  const cartao = cria('article', { class: 'cartao', 'data-id': id });
  cartao.append(ladoDoGoogle(ficha, empresa), ladoSeu(cartao, ficha, empresa));
  cartao.confere?.();
  return cartao;
}

/* Troca o cartão pela versão nova, sem perder o lugar de quem usa o teclado. */
function redesenha(id) {
  const antigo = cartaoDe(id);
  if (!antigo) return;
  const foco = antigo.contains(document.activeElement) ? document.activeElement.dataset.campo ?? 'passo' : null;
  const novo = desenhaCartao(id);
  novo.querySelector('details').open ||= antigo.querySelector('details').open;
  antigo.replaceWith(novo);
  if (foco) (novo.querySelector(`[data-campo="${foco}"]`) ?? novo.querySelector('[data-campo="passo"]')).focus();
}

/* Troca só o quadro "próximo passo". Os campos embaixo dele ficam como estão, com o que você está digitando. */
function redesenhaPasso(id) {
  const cartao = cartaoDe(id);
  if (!cartao) return;
  cartao.querySelector('.passo').replaceWith(proximoPasso(cartao, fichaDe(id), doGoogle.get(id)));
  cartao.confere?.();
}

const TIPO_DO_TELEFONE = { celular: 'celular', fixo: 'telefone fixo', outro: 'outro tipo de número' };

/* O Google pede o logotipo dele junto dos dados. O desenho é o oficial e não pode ser mudado. */
const logoDoGoogle = () => cria('img', { class: 'logo-google', src: '/tela/google-maps.svg', alt: 'Google Maps' });

/* Lado esquerdo: o que veio do Google. */
function ladoDoGoogle(ficha, empresa) {
  const maps = linkFora('Abrir no Google Maps', noExemplo() ? 'https://www.google.com/maps' : empresa?.maps || linkMaps(ficha.id, ficha.busca));

  if (!empresa) {
    const { tipo, bairro, cidade } = ficha.busca ?? {};
    const carregar = botao(noExemplo() ? 'Ver nome e telefone' : 'Ver nome e telefone (1 consulta)', () => esperando(carregar, 'Buscando…', () => carregaDados(ficha.id)), { 'data-campo': 'carregar' });
    return cria('div', { class: 'google' },
      cria('h3', {}, ficha.apelido || 'Empresa sem apelido'),
      cria('p', {}, `Busca: ${[tipo, bairro, cidade].filter(Boolean).join(', ')}`),
      cria('p', { class: 'dica' }, `Guardada em ${dataBonita(ficha.criadaEm)}. O nome e o telefone vêm do Google na hora, porque ele não deixa gravar.`),
      cria('p', { class: 'botoes' }, carregar),
      cria('p', { class: 'links' }, maps));
  }

  const procurar = `"${empresa.nome}" ${ficha.busca?.cidade ?? busca?.termos.cidade ?? ''}`;
  return cria('div', { class: 'google' },
    cria('h3', {}, empresa.nome),
    ficha.apelido && cria('p', { class: 'dica' }, `Seu apelido: ${ficha.apelido}`),
    cria('p', {}, empresa.categoria || 'Categoria não informada'),
    cria('p', {}, empresa.endereco || 'Sem endereço no Google. Pode atender na casa do cliente.'),
    empresa.telefone
      ? cria('p', { class: 'telefone' }, cria('strong', {}, empresa.telefone), ` ${TIPO_DO_TELEFONE[analisaTelefone(empresa).tipo]}`)
      : cria('p', { class: 'alerta' }, 'O Google não mostra mais um telefone para esta empresa.'),
    empresa.site && !ficha.temSite && cria('p', { class: 'alerta' }, 'Atenção: agora ela tem site no Google. ', linkFora('Ver o site', empresa.site), ' ',
      botao('Já tem site: não mostrar mais', () => muda(ficha.id, { temSite: true }), { class: 'link' })),
    !empresa.ativa && cria('p', { class: 'alerta' }, 'Atenção: o Google diz que ela não está funcionando.'),
    cria('p', { class: 'links' }, maps, linkFora('Procurar site no Google', `https://www.google.com/search?q=${encodeURIComponent(procurar.trim())}`)),
    cria('p', { class: 'fonte' }, noExemplo() ? 'Empresa inventada' : logoDoGoogle(), empresa.creditos.map((c) => [' · ', c.link ? linkFora(c.nome, c.link) : c.nome])));
}

/* Lado direito: o que é seu. */
function ladoSeu(cartao, ficha, empresa) {
  const { id } = ficha;
  const status = cria('select', { 'data-campo': 'status', class: `status ${ficha.status}`, aochange: () => muda(id, { status: status.value }) },
    STATUS.map((s) => cria('option', { value: s.id, selected: s.id === ficha.status }, s.nome)));
  return cria('div', { class: 'seu' },
    cria('div', { class: 'linha' },
      cria('label', {}, 'Status ', status),
      cria('span', { class: 'dica salvo' }, fichas.has(id) ? 'Na sua lista' : ''),
      !fichas.has(id) && botao('Guardar na minha lista', () => muda(id, {}), { 'data-campo': 'guardar' })),
    proximoPasso(cartao, ficha, empresa),
    anotacoes(ficha));
}

const titulo = (texto) => cria('h4', { tabIndex: -1, 'data-campo': 'passo' }, texto);

function proximoPasso(cartao, ficha, empresa) {
  const { id } = ficha;
  const ultimo = ficha.contatos.at(-1);
  cartao.confere = null; // só o painel de contato precisa conferir de novo

  if (ficha.status === 'nao-quer-contato') {
    return cria('div', { class: 'passo' }, titulo('Não entre em contato'), cria('p', {}, 'Esta empresa não aparece mais nas suas buscas.'));
  }
  if (ficha.temSite) {
    return cria('div', { class: 'passo' }, titulo('Já tem site'), cria('p', {}, 'Esta empresa não aparece mais nas suas buscas.'),
      cria('p', { class: 'botoes' }, botao('Não tem site: voltar para a lista', () => muda(id, { temSite: false }))));
  }
  if (ficha.status === 'verificar') {
    return cria('div', { class: 'passo' },
      titulo('Próximo passo: confira se ela tem site'),
      cria('p', {}, 'Ela pode ter um site e só não ter cadastrado no Google. Procure antes de falar com ela.'),
      cria('p', { class: 'botoes' },
        botao('Não achei site', () => muda(id, { status: 'a-contatar' }), { class: 'principal' }),
        botao('Já tem site', () => muda(id, { temSite: true }))));
  }
  if (ultimo?.dia === dataDeHoje()) {
    const porWhatsApp = ultimo.canal === 'whatsapp';
    return cria('div', { class: 'passo feito' },
      titulo('Contato de hoje anotado'),
      cria('p', {}, porWhatsApp ? 'Confira o texto no WhatsApp, mude o que quiser e envie por lá.' : `Agora é só ligar${empresa ? ` para ${empresa.telefone}` : ''}.`),
      cria('p', {}, 'Depois, mude o status conforme a resposta. Para falar de novo, marque a data de retorno.'),
      cria('p', { class: 'botoes' }, botao(porWhatsApp ? 'Não enviei: desfazer' : 'Não liguei: desfazer', () => desfazContato(id))));
  }
  if (jaHouveContato(ficha) && !retornoChegou(ficha, dataDeHoje())) {
    return cria('div', { class: 'passo' },
      titulo(ficha.retorno ? `Retorno marcado para ${dataBonita(ficha.retorno)}` : 'Você já falou com ela'),
      cria('p', {}, ficha.retorno ? 'O botão de contato volta nesse dia.' : 'Para não repetir o contato, o botão fica fechado. Quer falar de novo? Marque a data de retorno aqui embaixo.'));
  }
  if (!empresa) {
    return cria('div', { class: 'passo' }, titulo('Próximo passo: ver o telefone'), cria('p', {}, 'Clique em "Ver nome e telefone" para preparar o contato.'));
  }
  if (!empresa.telefone) {
    return cria('div', { class: 'passo' }, titulo('Sem telefone no Google'), cria('p', {}, 'Abra a empresa no Google Maps para conferir se ela ainda funciona.'));
  }
  return painelDeContato(cartao, ficha, empresa);
}

/* Duas fichas do Google podem ter o mesmo telefone. Não deixa falar duas vezes com o mesmo número. */
function mesmoTelefone(id) {
  const numero = (e) => (e.telefoneInternacional || e.telefone).replace(/\D/g, '');
  const meu = numero(doGoogle.get(id));
  for (const [outro, empresa] of doGoogle) {
    const ficha = fichas.get(outro);
    if (outro !== id && ficha && numero(empresa) === meu && (jaHouveContato(ficha) || ficha.status === 'nao-quer-contato')) {
      return `Este telefone é o mesmo de "${empresa.nome}", que ${ficha.status === 'nao-quer-contato' ? 'não quer contato' : 'você já procurou'}.`;
    }
  }
  return '';
}

function painelDeContato(cartao, ficha, empresa) {
  const { id } = ficha;
  const { tipo, numero } = analisaTelefone(empresa);
  const porWhatsApp = tipo === 'celular';
  const modelo = jaHouveContato(ficha) ? estado.mensagemRetorno : estado.mensagemPrimeira;
  const texto = () => montaMensagem(modelo, { empresa: empresa.nome, observacao: caixa.value || '(sua observação)', nome: estado.nome || '(seu nome)' });

  const caixa = cria('textarea', {
    'data-campo': 'observacao', rows: 2, maxLength: OBSERVACAO_MAXIMA, value: ficha.observacao,
    placeholder: 'Ex.: Passei aí na frente ontem e a fila do pão de queijo estava enorme!',
    aoinput: () => { anota(id, 'observacao', caixa.value); cartao.confere(); },
  });
  const previa = cria('p', { class: 'previa' });
  const motivo = cria('p', { class: 'motivo', id: `motivo-${id}` });
  const contatar = botao(porWhatsApp ? 'Abrir o WhatsApp com o texto' : 'Registrar ligação',
    () => esperando(contatar, porWhatsApp ? 'Abrindo…' : 'Anotando…', () => contata(id, porWhatsApp, caixa.value, linkWhatsApp(noExemplo() ? '' : numero, texto()))),
    { class: 'contatar', 'aria-describedby': motivo.id });

  cartao.confere = () => {
    previa.textContent = texto();
    const aviso = mesmoTelefone(id);
    const { pode, motivo: porque } = podeContatar(ficha, { hoje: dataDeHoje(), contatosHoje: estado.contatosHoje, observacao: caixa.value, nome: estado.nome });
    contatar.disabled = !pode || aviso !== '';
    motivo.replaceChildren(aviso || porque, !aviso && !estado.nome ? botao('Ir para Configurações', () => abreAba('ajustes'), { class: 'link' }) : '');
  };

  return cria('div', { class: 'passo' },
    titulo(jaHouveContato(ficha) ? 'Hoje é dia de retorno' : porWhatsApp ? 'Próximo passo: mandar a mensagem' : 'Próximo passo: ligar'),
    tipo === 'fixo' && cria('p', { class: 'alerta' }, 'Este número é fixo e costuma não ter WhatsApp. O melhor é ligar: ', cria('strong', {}, empresa.telefone)),
    tipo === 'outro' && cria('p', { class: 'alerta' }, 'Este número não parece um celular. Confira no Google Maps e, se estiver certo, ligue: ', cria('strong', {}, empresa.telefone)),
    cria('label', {}, 'Sua observação sobre esta empresa', caixa),
    cria('p', { class: 'dica' }, porWhatsApp ? 'O texto vai ficar assim. Você ainda pode mudar no WhatsApp, antes de enviar:' : 'Use este texto como roteiro, com as suas palavras:'),
    previa,
    cria('p', { class: 'botoes' }, contatar),
    motivo);
}

const CANAL = { whatsapp: 'WhatsApp', ligacao: 'ligação' };

function anotacoes(ficha) {
  const { id } = ficha;
  const campo = (nome, elemento, opcoes) => cria(elemento, { 'data-campo': nome, value: ficha[nome], aoinput: (e) => anota(id, nome, e.target.value), ...opcoes });
  const retorno = cria('input', {
    type: 'date', 'data-campo': 'retorno', value: ficha.retorno, min: dataDeHoje(), max: '2099-12-31', disabled: ficha.status === 'nao-quer-contato',
    aochange: () => {
      // Enquanto você digita o ano, a data passa por valores como 0002 e 0202. Só aceita de hoje em diante.
      if (retorno.validity.valid) mudaRetorno(id, retorno.value);
    },
    aoblur: () => {
      if (retorno.value === fichaDe(id).retorno) return;
      retorno.value = fichaDe(id).retorno;
      avisa('A data de retorno precisa ser de hoje em diante.', { erro: true });
    },
  });
  return cria('details', { class: 'anotacoes', open: ficha.status !== 'verificar' || ficha.anotacoes !== '' },
    cria('summary', {}, 'Minhas anotações e retorno'),
    cria('label', {}, 'Anotações', campo('anotacoes', 'textarea', { rows: 2, maxLength: 2000 })),
    cria('div', { class: 'dupla' },
      cria('label', {}, 'Data de retorno', retorno),
      cria('label', {}, 'Apelido, para você reconhecer na lista', campo('apelido', 'input', { maxLength: 80, placeholder: 'Ex.: a do pão de queijo' }))),
    ficha.contatos.length > 0 && cria('ul', { class: 'historico', 'aria-label': 'Contatos feitos' },
      ficha.contatos.map((c) => cria('li', {}, `${dataBonita(c.dia)}, ${CANAL[c.canal]}: ${c.observacao}`))),
    fichas.has(id) && ficha.contatos.length === 0 && ficha.status !== 'nao-quer-contato'
      && botao('Tirar da minha lista', () => tira(id), { class: 'link' }));
}

/* ---------- O que os botões do cartão fazem ---------- */

async function muda(id, campos) {
  const antes = fichaDe(id);
  const certo = await tenta(async () => {
    await salvaRascunhos();
    await salva(id, campos);
  });
  const ficha = fichaDe(id);
  if (certo && escondida(ficha) && !escondida(antes)) {
    cartaoDe(id)?.remove();
    const voltar = botao('Desfazer', async () => {
      await muda(id, { status: antes.status, temSite: antes.temSite, retorno: antes.retorno });
      desenhaAbaAtual();
    }, { class: 'link' });
    avisa(ficha.temSite ? 'Certo, ela já tem site. Não mostro mais esta empresa.' : 'Certo, ela não quer contato. Não mostro mais esta empresa.', { acao: voltar });
  } else {
    redesenha(id);
  }
  if (!$('aba-lista').hidden) desenhaFiltros();
}

function mudaRetorno(id, retorno) {
  rascunhos.set(id, { ...rascunhos.get(id), retorno });
  return tenta(async () => {
    await salvaRascunhos();
    redesenhaPasso(id);
    if (!$('aba-lista').hidden) desenhaFiltros();
  });
}

async function contata(id, porWhatsApp, observacao, link) {
  await salvaRascunhos();
  const r = await naFila('/api/contatar', { id, canal: porWhatsApp ? 'whatsapp' : 'ligacao', observacao });
  fichas.set(id, r.ficha);
  if (porWhatsApp) {
    const janela = open(link, '_blank');
    if (janela) janela.opener = null;
    const abrir = janela ? null : linkFora('Abrir o WhatsApp', link);
    if (!janela) avisa('O navegador segurou a janela do WhatsApp. Clique aqui para abrir:', { acao: abrir });
    else if (noExemplo()) avisa('No exemplo, o WhatsApp pede para você escolher uma conversa. Escolha a sua mesma para testar.');
  }
  redesenha(id);
  mostraPlacar();
  if (!$('aba-lista').hidden) desenhaFiltros();
}

function desfazContato(id) {
  return tenta(async () => {
    await salvaRascunhos();
    const r = await naFila('/api/desfazer', { id });
    fichas.set(id, r.ficha);
    redesenha(id);
    if (!$('aba-lista').hidden) desenhaFiltros();
  });
}

function tira(id) {
  return tenta(async () => {
    rascunhos.delete(id);
    await naFila('/api/remover', { id });
    fichas.delete(id);
    if (!$('aba-lista').hidden) desenhaLista();
    else redesenha(id);
  });
}

/* ---------- Aba Buscar ---------- */

const quantos = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

function juntaFrases(partes) {
  return partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}`;
}

function resumoDaBusca() {
  const { total, fora } = busca;
  const sobraram = total - Object.values(fora).reduce((a, b) => a + b, 0);
  if (total === 0) return 'O Google não encontrou nenhuma empresa assim. Confira a cidade e o bairro, ou tente outro tipo de negócio.';
  const partes = [
    [fora.comSite, 'já tem site', 'já têm site'],
    [fora.semTelefone, 'está sem telefone', 'estão sem telefone'],
    [fora.fechada, 'não está ativa', 'não estão ativas'],
    [fora.marcadaComSite, 'você marcou que já tem site', 'você marcou que já têm site'],
    [fora.naoQuerContato, 'não quer contato', 'não querem contato'],
  ].filter(([n]) => n > 0).map(([n, um, varios]) => quantos(n, um, varios));
  return `${noExemplo() ? 'O exemplo' : 'O Google'} trouxe ${quantos(total, 'empresa', 'empresas')}.${partes.length ? ` Tirei da lista: ${juntaFrases(partes)}.` : ''} ${sobraram ? `${sobraram === 1 ? 'Sobrou' : 'Sobraram'} ${quantos(sobraram, 'empresa', 'empresas')} para você conferir.` : 'Não sobrou nenhuma desta vez.'}`;
}

async function buscaEmpresas(termos, pagina) {
  const r = await envia('/api/buscar', { ...termos, pagina });
  for (const e of r.empresas) doGoogle.set(e.id, e);
  for (const f of r.fichas) fichas.set(f.id, f);
  if (pagina) {
    for (const motivo of Object.keys(busca.fora)) busca.fora[motivo] += r.fora[motivo];
    busca = { ...busca, total: busca.total + r.total, proxima: r.proxima, ids: [...new Set([...busca.ids, ...r.empresas.map((e) => e.id)])] };
  } else {
    busca = { termos: r.termos, total: r.total, fora: r.fora, proxima: r.proxima, ids: r.empresas.map((e) => e.id) };
  }
  desenhaResultado();
}

function desenhaResultado() {
  if ($('aba-buscar').hidden) return; // desenha quando a aba for aberta
  if (!busca) {
    $('resultado').replaceChildren();
    return;
  }
  const mais = busca.proxima && botao(noExemplo() ? 'Buscar mais' : 'Buscar mais 20 (1 consulta)', () => esperando(mais, 'Buscando…', () => buscaEmpresas(busca.termos, busca.proxima)), { id: 'buscar-mais' });
  $('resultado').replaceChildren(
    cria('p', { class: 'resumo' }, resumoDaBusca()),
    ...busca.ids.filter((id) => !escondida(fichaDe(id))).map(desenhaCartao),
    cria('p', { class: 'botoes centro' }, mais || ''));
}

$('form-busca').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const termos = Object.fromEntries(new FormData(evento.target));
  const mesma = busca && ['cidade', 'bairro', 'tipo'].every((c) => busca.termos[c].toLowerCase() === termos[c].trim().replace(/\s+/g, ' ').toLowerCase());
  if (mesma) return avisa('Esta busca já está na tela. Não gastei outra consulta.');
  return esperando(evento.target.querySelector('button'), 'Buscando…', () => buscaEmpresas(termos));
});

/* ---------- Aba Minha lista ---------- */

const FILTROS = [
  { id: 'todas', nome: 'Todas', vale: (f) => !escondida(f) },
  { id: 'retorno', nome: 'Retorno para hoje', vale: (f) => retornoChegou(f, dataDeHoje()) },
  ...STATUS.map((s) => ({ id: s.id, nome: s.nome, vale: (f) => f.status === s.id && (s.id === 'nao-quer-contato' || !f.temSite) })),
  { id: 'com-site', nome: 'Já tem site', vale: (f) => f.temSite && f.status !== 'nao-quer-contato' },
];

async function carregaLista() {
  await salvaRascunhos();
  const r = await naFila('/api/lista');
  fichas.clear();
  for (const f of r.fichas) fichas.set(f.id, f);
  quantas = 10;
  desenhaLista();
}

async function carregaDados(id) {
  const r = await envia('/api/dados', { id });
  if (r.ficha.id !== id) { // o Google trocou o código desta empresa
    fichas.delete(id);
    const cartao = cartaoDe(id);
    if (cartao) cartao.dataset.id = r.ficha.id;
  }
  fichas.set(r.ficha.id, r.ficha);
  doGoogle.set(r.ficha.id, r.empresa);
  redesenha(r.ficha.id);
}

function desenhaFiltros() {
  const todas = [...fichas.values()];
  $('filtros').replaceChildren(...FILTROS.map((f) => botao(`${f.nome} (${todas.filter(f.vale).length})`, () => {
    filtro = f.id;
    quantas = 10;
    desenhaLista();
    $('filtros').querySelector('[aria-pressed="true"]').focus();
  }, { 'aria-pressed': String(f.id === filtro) })));
}

function desenhaLista() {
  if ($('aba-lista').hidden) return;
  desenhaFiltros();
  const { vale } = FILTROS.find((f) => f.id === filtro);
  const hoje = dataDeHoje();
  const ids = [...fichas.values()].filter(vale).reverse() // as mais novas primeiro
    .sort((a, b) => retornoChegou(b, hoje) - retornoChegou(a, hoje)) // e, antes delas, quem tem retorno para hoje
    .map((f) => f.id);
  if (ids.length === 0) {
    $('lista').replaceChildren(cria('p', { class: 'resumo' }, fichas.size ? 'Nenhuma empresa aqui.' : 'Sua lista está vazia. Faça uma busca e guarde as empresas que interessam.'));
    return;
  }

  const naTela = ids.slice(0, quantas);
  const semDados = naTela.filter((id) => !doGoogle.has(id));
  const carregar = semDados.length > 1 && botao(
    `Ver nome e telefone destas ${semDados.length} empresas${noExemplo() ? '' : ` (${semDados.length} consultas)`}`,
    () => esperando(carregar, 'Buscando…', async () => {
      for (const id of semDados.filter((i) => !doGoogle.has(i))) await carregaDados(id);
    }).then(desenhaLista));

  $('lista').replaceChildren(
    carregar ? cria('p', { class: 'botoes' }, carregar) : '',
    ...naTela.map(desenhaCartao),
    cria('p', { class: 'botoes centro' }, ids.length > quantas ? botao('Mostrar mais', () => { quantas += 10; desenhaLista(); }) : ''));
}

function desenhaAbaAtual() {
  desenhaResultado();
  desenhaLista();
}

/* ---------- Aba Configurações ---------- */

function preencheAjustes() {
  const f = $('form-mensagem').elements;
  f.nome.value = estado.nome;
  f.mensagemPrimeira.value = estado.mensagemPrimeira;
  f.mensagemRetorno.value = estado.mensagemRetorno;
  $('situacao-chave').textContent = estado.finalDaChave ? `Chave guardada. Ela termina em ${estado.finalDaChave}.` : 'Nenhuma chave guardada ainda.';
  $('apagar-chave').hidden = !estado.finalDaChave;
  for (const r of document.querySelectorAll('[name="modo"]')) {
    r.checked = r.value === estado.modo;
    r.disabled = r.value === 'real' && !estado.finalDaChave;
  }
  $('pasta').textContent = estado.pasta;
}

let modoNaTela = '';

/* Mudou o modo: esquece o que estava na tela e começa limpo. */
function recomeca() {
  $('faixa-exemplo').hidden = !noExemplo();
  $('dica-busca').textContent = noExemplo()
    ? 'No exemplo, a busca mostra sempre as mesmas empresas, seja qual for a cidade.'
    : 'Cada busca usa 1 consulta do Google e traz até 20 empresas. Se existir outra cidade com o mesmo nome, escreva também o estado.';
  if (modoNaTela !== estado.modo) {
    modoNaTela = estado.modo;
    busca = null;
    doGoogle.clear();
    fichas.clear();
    const termos = noExemplo() ? { cidade: 'Vila Exemplo', bairro: 'Centro', tipo: 'padaria' } : estado.ultimaBusca ?? { cidade: '', bairro: '', tipo: '' };
    for (const [campo, valor] of Object.entries(termos)) $('form-busca').elements[campo].value = valor;
  }
  mostraPlacar();
  preencheAjustes();
}

$('form-mensagem').addEventListener('submit', (evento) => {
  evento.preventDefault();
  tenta(async () => {
    await envia('/api/configuracoes', Object.fromEntries(new FormData(evento.target)));
    avisa('Configurações salvas.');
  });
});

$('textos-originais').addEventListener('click', () => {
  const f = $('form-mensagem').elements;
  f.mensagemPrimeira.value = MENSAGEM_PRIMEIRA;
  f.mensagemRetorno.value = MENSAGEM_RETORNO;
  avisa('Coloquei os textos originais. Clique em Salvar para valer.');
});

$('form-chave').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const campo = evento.target.elements.chave;
  esperando(evento.target.querySelector('button'), 'Testando…', async () => {
    await salvaRascunhos();
    await envia('/api/chave', { chave: campo.value });
    campo.value = '';
    recomeca();
    avisa('A chave funciona! Você está no modo real. Já pode buscar empresas de verdade.');
  });
});

$('apagar-chave').addEventListener('click', () => tenta(async () => {
  await salvaRascunhos();
  await envia('/api/apagar-chave', {});
  recomeca();
  avisa('Chave apagada deste computador. Voltei para o modo de exemplo.');
}));

for (const r of document.querySelectorAll('[name="modo"]')) {
  r.addEventListener('change', async () => {
    await tenta(async () => {
      await salvaRascunhos();
      await envia('/api/modo', { modo: r.value });
    });
    recomeca();
  });
}

$('recomecar-exemplo').addEventListener('click', () => tenta(async () => {
  await envia('/api/recomecar-exemplo', {});
  if (noExemplo()) {
    busca = null;
    fichas.clear();
    rascunhos.clear();
  }
  avisa('Lista de exemplo limpa.');
}));

/* ---------- Começo ---------- */

for (const b of document.querySelectorAll('[data-aba]')) b.addEventListener('click', () => abreAba(b.dataset.aba));

/* Voltou para esta página: atualiza os contadores e, se o dia virou, os cartões também. */
let diaNaTela = dataDeHoje();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) tenta(salvaRascunhos);
  else if (estado.modo) {
    tenta(async () => {
      await envia('/api/estado');
      if (diaNaTela === dataDeHoje()) return;
      diaNaTela = dataDeHoje();
      desenhaAbaAtual();
    });
  }
});

/* Fechou a página no meio de uma frase: salva o que faltava. */
addEventListener('pagehide', () => {
  for (const [id, campos] of rascunhos) {
    fetch('/api/salvar', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json', 'x-buscador': '1' }, body: JSON.stringify({ id, campos, busca: fichas.has(id) ? null : busca?.termos }) });
  }
});

tenta(async () => {
  estado = await envia('/api/estado');
  recomeca();
});
