/**
 * TODOS os números da física ficam aqui.
 * Mude um valor, salve, e o jogo recarrega sozinho com `npm run dev`.
 * Unidades: metro, quilo, segundo, newton. Ângulos em graus.
 */
export const FISICA = {
  passo: 1 / 240, // tamanho de cada passo do cálculo (não precisa mexer)
  gravidade: 9.8,

  moto: {
    massa: 190, // moto + piloto
    inercia: 34, // resistência pra girar a frente pra cima/baixo (maior = mais lenta)
    eixoTraseiro: 0.8, // distância do centro de peso até a roda de trás
    eixoDianteiro: 0.64, // distância do centro de peso até a roda da frente
    alturaPeso: 0.66, // altura do centro de peso (maior = empina mais fácil)
    raioRoda: 0.345,
    arrasto: 0.42, // vento contra
    atritoRolagem: 55,
  },

  suspensao: {
    mola: 16500, // maior = mais dura
    amortecedor: 1250, // maior = balança menos
    curso: 0.24, // quanto a roda pode subir
    batente: 90000, // dureza no fim do curso
  },

  motor: {
    torque: 25,
    marchaLenta: 1500,
    giroMaximo: 10400,
    trocaSobe: 9500,
    trocaDesce: 4300,
    tempoTroca: 0.13,
    relacoes: [29, 20.5, 15.5, 12.4, 10.3, 8.9], // 1ª à 6ª
    freioMotor: 190,
    respostaAbrir: 3.6, // rapidez do punho ao apertar
    respostaFechar: 6,
  },

  pneu: {
    aderencia: 1.3,
    aderenciaDeslizando: 1.0,
    aderenciaLateral: 2.7,
    aderenciaTerra: 0.6, // fora do asfalto
  },

  freio: { traseiro: 1500, dianteiro: 2450 },
  /** botão do disco: freia com as duas rodas sem travar; parou e continuou segurando, dá ré */
  disco: { dianteiro: 0.75, espera: 0.3, velocidadeRe: 3, forcaRe: 1.8 }, // espera em segundos, velocidade em m/s (3 = 11 km/h)

  /** botão de derrapar. ângulos em graus: com a setinha apertada e só com o botão */
  derrapa: {
    angulo: 40, anguloSolto: 22,
    rapidez: 2.6, volta: 3, // rapidez com que a traseira sai e com que volta
    giro: 1.5, curva: 0.9, // quanto a moto faz a curva enquanto derrapa
    freia: 3.6, velocidade: 14, // sem gás perde velocidade; com gás segura uns 65 km/h de lado
    minimo: 3, // abaixo disso (m/s) queima pneu no lugar
  },

  grau: {
    pilotoParaTras: 0.13, // quanto o peso vai pra trás ao segurar o botão
    velocidadePiloto: 6,
    puxada: 640, // força do puxão no guidão, só com o acelerador aberto
    puxadaAte: 34, // o puxão some neste ângulo
    embreagem: 1.35, // força extra do motor na hora de levantar
    subida: 1.2, // rapidez com que a frente sobe
    forcaNoPonto: 640, // força máxima da roda com a frente no alto (meia embreagem)
    semBotao: 5, // sem o botão de grau, o piloto alivia o punho quando a frente sobe
    ajuda: 700, // ajuda pra segurar no ponto. 0 = totalmente manual
    ajudaRigidez: 1500,
    ajudaAmortece: 700,
    ajudaSemGas: 0.7, // com o botão apertado e o gás fechado, a frente desce mais devagar
    descidaMacia: 260, // segura um pouco a queda da frente (menos quando freia atrás)
    velocidadeMinima: 1.5,
    /* escolha do jogador nos ajustes. ajuda multiplica a de cima; salva = o piloto freia sozinho quando passa do ponto */
    niveis: { facil: { ajuda: 2.2, salva: 1 }, medio: { ajuda: 1, salva: 0 }, manual: { ajuda: 0, salva: 0 }, auto: { ajuda: 4, salva: 1 }, controle: { ajuda: 4, salva: 0 } },
    /* grau controlado: a frente não para no ponto, continua subindo; o freio traz de volta. Velocidades em rad/s, ângulos em graus depois do ponto */
    controle: { sobe: 0.62, noPonto: 0.13, passa: 0.03, comGas: 0.3, freio: 0.45, freioForte: 0.85, semVolta: 17, balanco: 0.35 },
    /* grau automático (só apertar o botão): gás com a frente no alto e força do puxão pra subir */
    gasSozinho: 0.65, puxadaSozinho: 2.2,
    freioSalva: 1300,
    anguloQueda: 80, // passou disso, caiu pra trás
  },

  rl: { pilotoParaFrente: -0.1, anguloAlvo: 22, ajuda: 900, anguloQueda: 58 },

  curva: {
    inclinacaoMaxima: 41,
    forca: 2.1, // quanto a moto vira pra mesma inclinação (1 = moto de verdade; maior = fecha mais a curva)
    alinha: 2.4, // ajuda que endireita a moto na rua quando solta a setinha (0 = sem ajuda)
    alinhaAte: 0.3, // só ajuda se faltar menos que isto (radianos) pra ficar reta
    alivia: 9, // segurando a setinha o piloto tira a mão e freia de leve (m/s²)...
    aliviaAte: 9.5, // ...até esta velocidade (m/s), que cabe numa esquina
    mola: 85, // força que leva a moto até a inclinação pedida (maior = responde mais rápido)
    amortece: 16, // segura o balanço (menor = moto mais solta)
    molaNoGrau: 0.55, // empinada, ela deita mais devagar
    derrapa: 1.4, // quanto a traseira travada vira a moto
    raioMinimo: 2.3,
    noGrau: 0.5, // quanto a moto vira com a frente no ar
    noGrauComPe: 0.85, // idem, com o pé no chão
    giroZerinho: 3.1, // rapidez do zerinho
  },

  ar: {
    nivela: 320, // no salto, o piloto alinha a moto com a descida
    amortece: 170,
    comando: 200, // GRAU levanta a frente no ar; freio da frente abaixa
  },

  pe: { velocidadeMaxima: 13, arrasto: 110, estabiliza: 160 },

  queda: { velocidadeMuro: 7, escorregao: 62, tempoNoChao: 1.5, tempoLevantando: 1.1 },
};

/** O que muda de uma moto pra outra. O resto (molas, grau) é igual. */
export interface Modelo {
  nome: string; motor: typeof FISICA.motor; arrasto: number; embreagem: number;
  peso: number; // quilos a mais ou a menos que a Carcará
  som: 'mono' | 'quatro'; tom: number; volume: number; // tom maior = ronco mais fino
}
const M = FISICA.motor;
export const MOTOS = {
  /* pequena e fraca: boa pra começar, passa pouco dos 110 km/h */
  sabia: { nome: 'Sabiá 125', som: 'mono', tom: 1.22, volume: 0.8, peso: -25, arrasto: 0.4, embreagem: 1.3, motor: { ...M, torque: 15, giroMaximo: 9600, trocaSobe: 8900, trocaDesce: 4200, tempoTroca: 0.17, relacoes: [31, 21.5, 16, 12.8, 9.9], freioMotor: 150, respostaAbrir: 3.2 } },
  carcara: { nome: 'Carcará 250', som: 'mono', tom: 1, volume: 1, peso: 0, motor: M, arrasto: FISICA.moto.arrasto, embreagem: FISICA.grau.embreagem },
  /* muita força embaixo e pouco peso: a mais fácil de levantar */
  tucano: { nome: 'Tucano 450', som: 'mono', tom: 0.84, volume: 1.25, peso: -10, arrasto: 0.34, embreagem: 1.2, motor: { ...M, torque: 42, marchaLenta: 1600, giroMaximo: 9800, trocaSobe: 9000, trocaDesce: 4000, tempoTroca: 0.1, relacoes: [22, 16, 12.4, 10, 8.2, 6.7], freioMotor: 260 } },
  /* quatro cilindros sem carenagem: anda muito e ainda é mansa */
  harpia: { nome: 'Harpia 650', som: 'quatro', tom: 0.92, volume: 0.9, peso: 12, arrasto: 0.25, embreagem: 1.12, motor: { ...M, torque: 50, marchaLenta: 1300, giroMaximo: 12000, trocaSobe: 11300, trocaDesce: 4600, tempoTroca: 0.08, relacoes: [15, 11.6, 9.7, 8.4, 7.5, 6.8], freioMotor: 240 } },
  /* esportiva de 4 cilindros: gira até 14.200 e passa de 280 km/h */
  gaviao: { nome: 'Gavião 1000', som: 'quatro', tom: 1, volume: 1, peso: 0, arrasto: 0.17, embreagem: 1.08, motor: { ...M, torque: 70, marchaLenta: 1300, giroMaximo: 14200, trocaSobe: 13600, trocaDesce: 5200, tempoTroca: 0.055, relacoes: [11.4, 9.3, 7.95, 7.1, 6.5, 6.05], freioMotor: 260 } },
  /* ---- frota nova ---- popular, duas de rua, três altas de trilha e cinco de viagem */
  pardal: { nome: 'Pardal 110', som: 'mono', tom: 1.34, volume: 0.75, peso: -36, arrasto: 0.35, embreagem: 1.32, motor: { ...M, torque: 15, giroMaximo: 9300, trocaSobe: 8600, trocaDesce: 4100, tempoTroca: 0.2, relacoes: [31, 20, 14.2, 10.1], freioMotor: 140, respostaAbrir: 3.2 } },
  curio: { nome: 'Curió 160', som: 'mono', tom: 1.12, volume: 0.88, peso: -18, arrasto: 0.38, embreagem: 1.34, motor: { ...M, torque: 18.5, giroMaximo: 9500, trocaSobe: 8800, trocaDesce: 4100, tempoTroca: 0.15, relacoes: [30, 20.8, 15.4, 12.2, 9.8], freioMotor: 160 } },
  azulao: { nome: 'Azulão 160', som: 'mono', tom: 1.08, volume: 0.95, peso: -16, arrasto: 0.37, embreagem: 1.35, motor: { ...M, torque: 19.5, giroMaximo: 9700, trocaSobe: 9000, trocaDesce: 4100, tempoTroca: 0.14, relacoes: [30, 20.8, 15.4, 12.2, 9.7], freioMotor: 160 } },
  siriema: { nome: 'Siriema 300', som: 'mono', tom: 0.96, volume: 1, peso: -4, arrasto: 0.39, embreagem: 1.32, motor: { ...M, torque: 29, giroMaximo: 9700, trocaSobe: 8900, trocaDesce: 4000, relacoes: [26, 18.4, 14, 11.3, 9.4, 8.2] } },
  jaburu: { nome: 'Jaburu 300', som: 'mono', tom: 0.93, volume: 1.02, peso: 10, arrasto: 0.42, embreagem: 1.34, motor: { ...M, torque: 32.5, giroMaximo: 9700, trocaSobe: 8900, trocaDesce: 4000, relacoes: [25.5, 18, 13.8, 11.1, 9.3, 8.1] } },
  garca: { nome: 'Garça 660', som: 'mono', tom: 0.76, volume: 1.2, peso: 6, arrasto: 0.35, embreagem: 1.16, motor: { ...M, torque: 54, marchaLenta: 1400, giroMaximo: 8800, trocaSobe: 8000, trocaDesce: 3500, tempoTroca: 0.11, relacoes: [16.6, 11.9, 9.3, 7.6, 6.3, 5.4], freioMotor: 270 } },
  cardeal: { nome: 'Cardeal 660', som: 'quatro', tom: 0.86, volume: 0.88, peso: 15, arrasto: 0.24, embreagem: 1.12, motor: { ...M, torque: 50, marchaLenta: 1300, giroMaximo: 11400, trocaSobe: 10700, trocaDesce: 4400, tempoTroca: 0.09, relacoes: [15.2, 11.6, 9.6, 8.2, 7.2, 6.5], freioMotor: 240 } },
  albatroz: { nome: 'Albatroz 800', som: 'quatro', tom: 0.8, volume: 0.92, peso: 20, arrasto: 0.252, embreagem: 1.12, motor: { ...M, torque: 62, marchaLenta: 1300, giroMaximo: 10400, trocaSobe: 9700, trocaDesce: 4000, tempoTroca: 0.09, relacoes: [13.6, 10.3, 8.4, 7.2, 6.3, 5.7], freioMotor: 250 } },
  guara: { nome: 'Guará 1100', som: 'mono', tom: 0.86, volume: 1.2, peso: 30, arrasto: 0.262, embreagem: 1.1, motor: { ...M, torque: 82, marchaLenta: 1300, giroMaximo: 8800, trocaSobe: 8100, trocaDesce: 3300, tempoTroca: 0.09, relacoes: [11, 8.2, 6.7, 5.7, 5, 4.5], freioMotor: 280 } },
  condor: { nome: 'Condor 1200', som: 'mono', tom: 0.7, volume: 1.3, peso: 36, arrasto: 0.3, embreagem: 1.08, motor: { ...M, torque: 97, marchaLenta: 1200, giroMaximo: 9000, trocaSobe: 8200, trocaDesce: 3200, tempoTroca: 0.08, relacoes: [9.8, 7.4, 6.1, 5.2, 4.6, 4.2], freioMotor: 290 } },
  arara: { nome: 'Arara V4', som: 'quatro', tom: 0.9, volume: 1.05, peso: 22, arrasto: 0.22, embreagem: 1.08, motor: { ...M, torque: 80, marchaLenta: 1300, giroMaximo: 11600, trocaSobe: 10900, trocaDesce: 4300, tempoTroca: 0.065, relacoes: [10.4, 8.1, 6.8, 5.9, 5.3, 4.9], freioMotor: 260 } },
} satisfies Record<string, Modelo>;
export type NomeMoto = keyof typeof MOTOS;
