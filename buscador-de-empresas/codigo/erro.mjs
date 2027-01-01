/* Erro com uma explicação em português, que pode aparecer na tela. */
export class ErroAmigavel extends Error {
  constructor(mensagem, { codigo = 400, tipo = '' } = {}) {
    super(mensagem);
    this.codigo = codigo; // código HTTP da resposta
    this.tipo = tipo;
  }
}
