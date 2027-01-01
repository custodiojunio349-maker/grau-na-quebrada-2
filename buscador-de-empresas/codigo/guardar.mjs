/*
  GUARDAR NO COMPUTADOR

  Tudo que é seu fica fora da pasta do programa, em C:\Users\SEU-NOME\BuscadorDeEmpresas:
    chave-google.txt       a sua chave
    configuracoes.json     seu nome e os textos das mensagens
    consumo.json           quantas consultas ao Google você já usou
    minha-lista.json       suas empresas: código do lugar, status, anotações e contatos
    lista-de-exemplo.json  a mesma coisa, para o modo de exemplo

  Nome, endereço e telefone das empresas NÃO são gravados: as regras do Google não deixam.
*/
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { ErroAmigavel } from './erro.mjs';
import {
  CONSULTAS_POR_DIA, CONSULTAS_POR_MES, MENSAGEM_PRIMEIRA, MENSAGEM_RETORNO, STATUS,
  dataDeHoje, dataExiste, fichaNova, podeContatar,
} from './regras.mjs';

export const PASTA_PADRAO = join(homedir(), 'BuscadorDeEmpresas');

/* ---------- Ler e gravar sem perder nada ---------- */

const copiaDe = (caminho) => caminho.replace(/\.json$/, '.copia.json');

function troca(de, para) {
  for (let vez = 1; ; vez += 1) {
    try {
      renameSync(de, para);
      return;
    } catch (erro) {
      // No Windows, o antivírus às vezes segura o arquivo por um instante. Espera um pouco e tenta de novo.
      if (vez === 10 || !['EPERM', 'EACCES', 'EBUSY'].includes(erro.code)) throw erro;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    }
  }
}

/* Escreve primeiro num arquivo novo e só depois troca. Se a luz cair no meio, o arquivo antigo continua inteiro. */
function gravaTexto(caminho, texto) {
  writeFileSync(`${caminho}.novo`, texto, { mode: 0o600, flush: true });
  troca(`${caminho}.novo`, caminho);
}

function gravaJson(caminho, dados) {
  if (existsSync(caminho)) copyFileSync(caminho, copiaDe(caminho));
  gravaTexto(caminho, JSON.stringify(dados, null, 2));
}

function leJson(caminho, padrao, confere) {
  const le = (arquivo) => {
    const dados = JSON.parse(readFileSync(arquivo, 'utf8').replace(/^\uFEFF/, ''));
    if (!confere(dados)) throw new Error('formato inesperado');
    return dados;
  };
  if (!existsSync(caminho)) return padrao;
  try {
    return le(caminho);
  } catch {
    // O arquivo está com defeito. Nunca começa do zero calado: isso faria esquecer quem não quer contato.
    try {
      const dados = le(copiaDe(caminho));
      troca(caminho, `${caminho}.com-defeito`);
      copyFileSync(copiaDe(caminho), caminho);
      console.warn(`Aviso: ${caminho} estava com defeito. Usei a cópia anterior.`);
      return dados;
    } catch {
      throw new ErroAmigavel(`O arquivo ${caminho} está com defeito e não há cópia boa. Tire esse arquivo da pasta (guarde em outro lugar) e abra o programa de novo.`, { codigo: 500 });
    }
  }
}

/* ---------- Chave do Google ---------- */

export class Chave {
  constructor(pasta) {
    this.caminho = join(pasta, 'chave-google.txt');
  }

  le() {
    return existsSync(this.caminho) ? readFileSync(this.caminho, 'utf8').trim() : '';
  }

  grava(chave) {
    gravaTexto(this.caminho, chave);
  }

  apaga() {
    rmSync(this.caminho, { force: true });
  }
}

/* ---------- Configurações ---------- */

export class Configuracoes {
  constructor(pasta) {
    this.caminho = join(pasta, 'configuracoes.json');
    const padrao = { modo: 'exemplo', nome: '', mensagemPrimeira: MENSAGEM_PRIMEIRA, mensagemRetorno: MENSAGEM_RETORNO, ultimaBusca: null };
    this.dados = { ...padrao, ...leJson(this.caminho, {}, (d) => d !== null && typeof d === 'object') };
  }

  muda(campos) {
    const dados = { ...this.dados, ...campos };
    gravaJson(this.caminho, dados);
    this.dados = dados;
  }
}

/* ---------- Trava de consultas ao Google ---------- */

/* O Google zera as contas à meia-noite da Califórnia. Devolve o dia de lá, no formato 2027-01-31. */
export function diaNoGoogle(agora) {
  const partes = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(agora);
  const pega = (tipo) => partes.find((p) => p.type === tipo).value;
  return `${pega('year')}-${pega('month')}-${pega('day')}`;
}

/* A hora em que o limite do dia volta, para mostrar no relógio daqui. */
export function voltaDoLimite(agora) {
  const hora = new Date(agora);
  do hora.setHours(hora.getHours() + 1, 0, 0, 0); while (diaNoGoogle(hora) === diaNoGoogle(agora));
  return hora;
}

export class Consumo {
  constructor(pasta) {
    this.caminho = join(pasta, 'consumo.json');
    this.dados = leJson(this.caminho, { dia: '', noDia: 0, mes: '', noMes: 0 }, (d) => Number.isInteger(d?.noDia) && Number.isInteger(d?.noMes));
  }

  ve(agora) {
    const dia = diaNoGoogle(agora);
    const mes = dia.slice(0, 7);
    return {
      dia,
      noDia: this.dados.dia === dia ? this.dados.noDia : 0,
      mes,
      noMes: this.dados.mes === mes ? this.dados.noMes : 0,
    };
  }

  /* Anota a consulta ANTES de chamar o Google. Se o programa cair no meio, a conta erra para mais, nunca para menos. */
  gasta(agora) {
    const c = this.ve(agora);
    if (c.noMes >= CONSULTAS_POR_MES) {
      throw new ErroAmigavel(`Trava de segurança: você chegou a ${CONSULTAS_POR_MES} consultas neste mês. Parei aqui para você não ser cobrado. O limite volta no dia 1º.`, { codigo: 429 });
    }
    if (c.noDia >= CONSULTAS_POR_DIA) {
      const hora = voltaDoLimite(agora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      throw new ErroAmigavel(`Trava de segurança: você chegou a ${CONSULTAS_POR_DIA} consultas hoje. Parei aqui para você não ser cobrado. O limite volta às ${hora}.`, { codigo: 429 });
    }
    const dados = { ...c, noDia: c.noDia + 1, noMes: c.noMes + 1 };
    gravaJson(this.caminho, dados);
    this.dados = dados;
  }
}

/* ---------- Minha lista ---------- */

const texto = (maximo) => (v) => typeof v === 'string' && v.length <= maximo;

/* O que a tela pode mudar numa ficha, e como conferir cada campo. */
const CAMPOS = {
  status: (v) => STATUS.some((s) => s.id === v),
  temSite: (v) => typeof v === 'boolean',
  apelido: texto(80),
  anotacoes: texto(2000),
  observacao: texto(1000),
  retorno: (v) => v === '' || (typeof v === 'string' && dataExiste(v)),
};

export class Lista {
  constructor(pasta, arquivo) {
    this.caminho = join(pasta, arquivo);
    const dados = leJson(this.caminho, { empresas: [] }, (d) => Array.isArray(d?.empresas));
    this.fichas = new Map(dados.empresas.map((e) => [e.id, { ...fichaNova(e.id), ...e }]));
  }

  todas() {
    return [...this.fichas.values()];
  }

  contatosNoDia(dia) {
    return this.todas().reduce((soma, f) => soma + f.contatos.filter((c) => c.dia === dia).length, 0);
  }

  pega(id) {
    const ficha = this.fichas.get(id);
    if (!ficha) throw new ErroAmigavel('Esta empresa não está na sua lista.', { codigo: 404 });
    return ficha;
  }

  /* Grava primeiro no disco e só depois muda na memória. Assim os dois nunca ficam diferentes. */
  #troca(fichas) {
    gravaJson(this.caminho, { empresas: [...fichas.values()] });
    this.fichas = fichas;
  }

  #poe(ficha) {
    this.#troca(new Map(this.fichas).set(ficha.id, ficha));
    return ficha;
  }

  salva(id, campos, busca, agora) {
    for (const [campo, valor] of Object.entries(campos)) {
      if (!Object.hasOwn(CAMPOS, campo) || !CAMPOS[campo](valor)) throw new ErroAmigavel(`Não consegui salvar: confira o campo "${campo}".`);
    }
    const antes = this.fichas.get(id) ?? { ...fichaNova(id), busca, criadaEm: dataDeHoje(agora) };
    const ficha = { ...antes, ...campos };
    if (ficha.status === 'nao-quer-contato') ficha.retorno = '';
    return this.#poe(ficha);
  }

  /* O Google pode trocar o código de um lugar. Passa a ficha para o código novo, para não perder o histórico. */
  trocaCodigo(antigo, novo) {
    if (this.fichas.has(novo)) return this.pega(antigo);
    const fichas = new Map(this.fichas);
    const ficha = { ...this.pega(antigo), id: novo };
    fichas.delete(antigo);
    fichas.set(novo, ficha);
    this.#troca(fichas);
    return ficha;
  }

  contata(id, { canal, observacao, nome, agora }) {
    const ficha = this.pega(id);
    const hoje = dataDeHoje(agora);
    const { pode, motivo } = podeContatar(ficha, { hoje, contatosHoje: this.contatosNoDia(hoje), observacao, nome });
    if (!pode) throw new ErroAmigavel(motivo, { codigo: 409 });
    return this.#poe({
      ...ficha,
      status: ficha.status === 'a-contatar' ? 'contatada' : ficha.status,
      retorno: '',
      observacao: '',
      contatos: [...ficha.contatos, { dia: hoje, canal, observacao: observacao.trim(), statusAntes: ficha.status, retornoAntes: ficha.retorno }],
    });
  }

  /* Para quando o WhatsApp abriu, mas você não enviou. Só vale no mesmo dia. */
  desfazContato(id, agora) {
    const ficha = this.pega(id);
    const ultimo = ficha.contatos.at(-1);
    if (ultimo?.dia !== dataDeHoje(agora)) throw new ErroAmigavel('Só dá para desfazer um contato de hoje.', { codigo: 409 });
    return this.#poe({
      ...ficha,
      status: ficha.status === 'contatada' ? ultimo.statusAntes : ficha.status,
      retorno: ficha.retorno || (ficha.status === 'nao-quer-contato' ? '' : ultimo.retornoAntes),
      observacao: ficha.observacao || ultimo.observacao,
      contatos: ficha.contatos.slice(0, -1),
    });
  }

  remove(id) {
    const ficha = this.pega(id);
    if (ficha.contatos.length > 0 || ficha.status === 'nao-quer-contato') {
      throw new ErroAmigavel('Esta empresa precisa ficar guardada, para o programa não repetir o contato.', { codigo: 409 });
    }
    const fichas = new Map(this.fichas);
    fichas.delete(id);
    this.#troca(fichas);
  }

  esvazia() {
    this.#troca(new Map());
  }
}

/* ---------- Tudo junto ---------- */

export function abreGuardados(pasta) {
  mkdirSync(pasta, { recursive: true });
  return {
    pasta,
    chave: new Chave(pasta),
    configuracoes: new Configuracoes(pasta),
    consumo: new Consumo(pasta),
    listas: { real: new Lista(pasta, 'minha-lista.json'), exemplo: new Lista(pasta, 'lista-de-exemplo.json') },
  };
}
