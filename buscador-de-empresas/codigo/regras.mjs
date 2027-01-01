/*
  REGRAS DO PROGRAMA

  O servidor usa este arquivo para conferir tudo, e a tela usa para mostrar os avisos.
  Mudou aqui, mudou nos dois. Os números que você pode mudar estão logo abaixo.
*/

export const CONTATOS_POR_DIA = 10; // WhatsApp e ligação contam juntos
export const CONSULTAS_POR_DIA = 30; // o Google recomenda até 32 (1.000 grátis ÷ 31 dias)
export const CONSULTAS_POR_MES = 900; // a parte grátis do Google vai até 1.000
export const OBSERVACAO_MINIMA = 10; // letras
export const OBSERVACAO_MAXIMA = 300; // letras, para a mensagem continuar curta

export const STATUS = [
  { id: 'verificar', nome: 'Verificar' },
  { id: 'a-contatar', nome: 'A contatar' },
  { id: 'contatada', nome: 'Contatada' },
  { id: 'interessada', nome: 'Interessada' },
  { id: 'fechou', nome: 'Fechou' },
  { id: 'nao-quer-contato', nome: 'Não quer contato' },
];

/* O texto que vem pronto. Dá para trocar em Configurações, sem mexer aqui. */
export const MENSAGEM_PRIMEIRA = `Olá, {empresa}! Tudo bem? Aqui é {meu_nome}. Faço sites para negócios aqui da região.

{observacao}

Procurei e não achei um site de vocês. Posso mandar uma ideia, sem compromisso? Se não quiser receber mensagens, é só me avisar que eu paro.`;

export const MENSAGEM_RETORNO = `Olá, {empresa}! Aqui é {meu_nome}, que falou com vocês sobre o site.

{observacao}

Qual é o melhor horário para conversarmos?`;

/* ---------- Ficha de uma empresa ---------- */

/* Só entra aqui o que é seu e o código do lugar. Nome, endereço e telefone são do Google e não podem ser gravados. */
export function fichaNova(id) {
  return {
    id,
    status: 'verificar',
    temSite: false, // você conferiu e ela já tem site
    apelido: '',
    anotacoes: '',
    retorno: '', // data, no formato 2027-01-31
    observacao: '',
    busca: null, // o que você digitou na busca: { tipo, bairro, cidade }
    criadaEm: '',
    contatos: [], // { dia, canal, observacao, statusAntes, retornoAntes }
  };
}

/* "Não quer contato" e "já tem site" somem das buscas e da lista. */
export const escondida = (ficha) => ficha.status === 'nao-quer-contato' || ficha.temSite;

/* ---------- Datas ---------- */

/* O dia de hoje no relógio do seu computador. */
export function dataDeHoje(agora = new Date()) {
  const dois = (n) => String(n).padStart(2, '0');
  return `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
}

export const dataBonita = (data) => data.split('-').reverse().join('/');

export function dataExiste(data) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const [ano, mes, dia] = data.split('-').map(Number);
  const teste = new Date(Date.UTC(ano, mes - 1, dia));
  return teste.getUTCFullYear() === ano && teste.getUTCMonth() === mes - 1 && teste.getUTCDate() === dia;
}

/* ---------- Filtro da busca ---------- */

/* Deixa passar só empresa ativa, com telefone e sem site, e conta por que as outras ficaram de fora. */
export function filtra(lugares, fichas) {
  const fora = { naoQuerContato: 0, marcadaComSite: 0, fechada: 0, comSite: 0, semTelefone: 0 };
  const empresas = lugares.filter((lugar) => {
    const ficha = fichas.get(lugar.id);
    let motivo = '';
    if (ficha?.status === 'nao-quer-contato') motivo = 'naoQuerContato';
    else if (ficha?.temSite) motivo = 'marcadaComSite';
    else if (!lugar.ativa) motivo = 'fechada';
    else if (lugar.site) motivo = 'comSite';
    else if (!lugar.telefone) motivo = 'semTelefone';
    if (motivo) fora[motivo] += 1;
    return !motivo;
  });
  return { empresas, fora, total: lugares.length };
}

/* ---------- Telefone ---------- */

/* Diz se o número é celular, fixo ou outro (0800, 4004, número incompleto ou de outro país). */
export function analisaTelefone({ telefone = '', telefoneInternacional = '' } = {}) {
  const outro = { tipo: 'outro', numero: '' };
  let digitos = (telefoneInternacional || telefone).replace(/\D/g, '');
  if (telefoneInternacional) {
    if (!digitos.startsWith('55')) return outro;
    digitos = digitos.slice(2);
  }
  if (/^[1-9][1-9]9\d{8}$/.test(digitos)) return { tipo: 'celular', numero: `55${digitos}` }; // DDD + 9 números, começando com 9
  if (/^[1-9][1-9][2-5]\d{7}$/.test(digitos)) return { tipo: 'fixo', numero: `55${digitos}` }; // DDD + 8 números, começando de 2 a 5
  return outro;
}

/* ---------- Mensagem ---------- */

export function montaMensagem(modelo, { empresa, observacao, nome }) {
  const valores = { empresa, observacao: observacao.trim(), meu_nome: nome };
  return modelo.replace(/\{(empresa|observacao|meu_nome)\}/g, (_, campo) => valores[campo]).trim();
}

/* Devolve o que está errado no texto, ou vazio se estiver tudo certo. */
export function problemaNoModelo(modelo) {
  if (!modelo.includes('{empresa}')) return 'O texto precisa ter {empresa}, que vira o nome da empresa.';
  if (!modelo.includes('{observacao}')) return 'O texto precisa ter {observacao}, que vira a sua observação.';
  if (modelo.length > 700) return 'O texto está muito longo. Deixe com até 700 letras.';
  return '';
}

/* Link oficial do WhatsApp. Ele só abre a conversa com o texto pronto: quem envia é você. */
export const linkWhatsApp = (numero, texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;

/* Abre a empresa no Google Maps usando só o código do lugar. É grátis e não precisa de chave. */
export function linkMaps(id, busca) {
  const texto = [busca?.tipo, busca?.bairro, busca?.cidade].filter(Boolean).join(' ') || 'empresa';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(texto)}&query_place_id=${encodeURIComponent(id)}`;
}

/* ---------- Contato ---------- */

export const jaHouveContato = (ficha) => ficha.contatos.length > 0 || !['verificar', 'a-contatar'].includes(ficha.status);

export const retornoChegou = (ficha, hoje) => !escondida(ficha) && ficha.retorno !== '' && ficha.retorno <= hoje;

/* Diz se o botão de contato pode ser liberado e, se não puder, por quê. */
export function podeContatar(ficha, { hoje, contatosHoje, observacao, nome }) {
  const nao = (motivo) => ({ pode: false, motivo });
  const ultimo = ficha.contatos.at(-1);

  if (ficha.status === 'nao-quer-contato') return nao('Esta empresa não quer contato.');
  if (ficha.temSite) return nao('Você marcou que esta empresa já tem site.');
  if (ficha.status === 'verificar') return nao('Primeiro confira se ela tem site.');
  if (ultimo?.dia === hoje) return nao('Você já falou com esta empresa hoje.');
  if (jaHouveContato(ficha)) {
    if (!ficha.retorno) return nao('Você já falou com esta empresa. Para falar de novo, marque uma data de retorno.');
    if (ficha.retorno > hoje) return nao(`O retorno está marcado para ${dataBonita(ficha.retorno)}.`);
  }
  if (contatosHoje >= CONTATOS_POR_DIA) return nao(`Você já fez os ${CONTATOS_POR_DIA} contatos de hoje. Continue amanhã.`);
  if (!nome) return nao('Falta o seu nome. Preencha em Configurações.');
  const letras = observacao.match(/[\p{L}\p{N}]/gu)?.length ?? 0;
  if (letras === 0) return nao('Escreva a sua observação sobre esta empresa para liberar o botão.');
  if (letras < OBSERVACAO_MINIMA) return nao(`Escreva um pouco mais: a observação precisa ter pelo menos ${OBSERVACAO_MINIMA} letras.`);
  if (observacao.trim().length > OBSERVACAO_MAXIMA) return nao(`Sua observação passou de ${OBSERVACAO_MAXIMA} letras. Encurte um pouco.`);
  return { pode: true, motivo: '' };
}
