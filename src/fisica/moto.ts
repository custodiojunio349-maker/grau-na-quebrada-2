import { FISICA as F, MOTOS, type Modelo } from '../config/fisica';

/** O que o jogador está apertando. Valores de 0 a 1; dir vai de -1 (esquerda) a 1 (direita). */
export interface Entrada { gas: number; freioT: number; freioD: number; dir: number; grau: number; pe: number; /** disco: freia e, com a moto parada, dá ré */ disco: number; /** derrapar: andando, joga a traseira de lado; parado, queima pneu */ derrapa: number }
export const entradaVazia = (): Entrada => ({ gas: 0, freioT: 0, freioD: 0, dir: 0, grau: 0, pe: 0, disco: 0, derrapa: 0 });

/** O chão: altura em cada ponto e aderência. */
export interface Chao { altura(x: number, z: number): number; aderencia(x: number, z: number): number }

const RAD = Math.PI / 180;
const limita = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const aproxima = (v: number, alvo: number, passo: number) => v + limita(alvo - v, -passo, passo);

/** Afundamento da mola com a moto parada. */
const G = F.moto, L = G.eixoTraseiro + G.eixoDianteiro;
export const AFUNDA_T = (G.massa * F.gravidade * G.eixoDianteiro) / L / F.suspensao.mola;
export const AFUNDA_D = (G.massa * F.gravidade * G.eixoTraseiro) / L / F.suspensao.mola;

/**
 * Moto como corpo rígido no plano (frente/altura/empinada), com duas rodas de mola,
 * mais direção por inclinação. O grau NÃO é animação: a frente sobe porque a força
 * da roda traseira gira a moto em volta do centro de peso, e volta pelo peso.
 */
export class Moto {
  x = 0; z = 0; y = G.alturaPeso; vy = 0;
  rumo = 0; v = 0; lateral = 0;
  /** ângulo da moto: positivo = frente no alto */
  ang = 0; giro = 0;
  inclina = 0; velInclina = 0; guina = 0;
  corpo = 0; // piloto: 1 = todo pra trás, -1 = pra frente
  gas = 0; rodaT = 0; marcha = 1; rpm = F.motor.marchaLenta; troca = 0;
  molaT = AFUNDA_T; molaD = AFUNDA_D; pesoT = 900; pesoD = 900;
  patina = false; peNoChao = false; limitador = false;
  /** andando pra trás com o botão do disco */
  re = false; private tParada = 0;
  /** derrapando: pra que lado a curva vai (-1 esquerda, 1 direita, 0 = não está) */
  desliza = 0; private ladoD = 1; private queimaD = false; private apertouD = false;
  /** ângulo entre pra onde a moto aponta e pra onde ela vai (negativo = traseira saindo pra esquerda) */
  get deriva() { return Math.atan2(this.lateral, Math.max(0.01, Math.abs(this.v))); }
  /** grau automático: com o botão apertado o piloto cuida do gás e do equilíbrio */
  auto = false;
  /** grau controlado: o botão levanta a frente, mas é o jogador que segura no ponto, com o freio e o gás */
  controle = false; private rodou = 0;
  impacto = 0; // força da última pancada, para som e câmera
  queda: string | null = null;
  nivel: { ajuda: number; salva: number } = F.grau.niveis.medio;

  /** motor, vento e embreagem da moto escolhida */
  modelo: Modelo = MOTOS.carcara;
  /** peças de motor (1 = original), carga em quilos e tanque vazio */
  forca = 1; carga = 0; seca = false;
  /** mexido só pelo painel do dono: final da moto (2 = o dobro) e aderência do pneu */
  velocidade = 1; grude = 1; /** direção da rua, em radianos: sem setinha apertada, a moto se acerta com ela se já estiver quase reta */ rua: number | null = null;

  constructor(private chao: Chao) {}

  posiciona(x: number, z: number, rumo: number) {
    Object.assign(this, { x, z, rumo, y: this.chao.altura(x, z) + G.alturaPeso, vy: 0, v: 0, lateral: 0, ang: 0, giro: 0, inclina: 0, velInclina: 0, guina: 0, corpo: 0, gas: 0, rodaT: 0, marcha: 1, troca: 0, molaT: AFUNDA_T, molaD: AFUNDA_D, patina: false, impacto: 0, queda: null, re: false, tParada: 0, desliza: 0, queimaD: false, apertouD: false });
  }

  /** ângulo em que a moto fica equilibrada na roda de trás */
  get equilibrio() { return Math.atan2(G.eixoTraseiro - this.corpo * F.grau.pilotoParaTras, G.alturaPeso); }
  get noAr() { return this.pesoT <= 0 && this.pesoD <= 0; }
  get frenteNoAr() { return this.pesoD <= 0; }

  private motor(e: Entrada, dt: number) {
    const M = this.modelo.motor, rel = M.relacoes;
    this.gas = aproxima(this.gas, e.gas, (e.gas > this.gas ? M.respostaAbrir : M.respostaFechar) * dt);
    const giroRoda = (g: number) => (Math.max(0, this.rodaT) / G.raioRoda) * (rel[g - 1] / this.velocidade) * 9.549;
    if (this.troca > 0) this.troca -= dt;
    else {
      const r = giroRoda(this.marcha), querGrau = e.grau > 0 && this.ang < 0.3;
      if (r > M.trocaSobe && this.marcha < rel.length && !(this.patina && this.v < 3)) { this.marcha++; this.troca = M.tempoTroca; }
      else if (this.marcha > 1 && (r < M.trocaDesce || (querGrau && giroRoda(this.marcha - 1) < M.giroMaximo * 0.72))) { this.marcha--; this.troca = M.tempoTroca * 0.4; }
    }
    /* na saída a embreagem patina: o motor gira mais que a roda */
    const alvo = Math.max(giroRoda(this.marcha), M.marchaLenta + this.gas * 3600);
    this.rpm += (Math.min(alvo, M.giroMaximo + 150) - this.rpm) * Math.min(1, 26 * dt);
    this.limitador = giroRoda(this.marcha) >= M.giroMaximo;
    if (this.troca > 0) return 0;
    const t = this.rpm / M.giroMaximo, curva = limita(0.62 + 1.25 * t - 0.95 * t * t, 0.3, 1.03);
    if (this.limitador) return -M.freioMotor;
    const forca = e.grau ? 1 + (this.forca - 1) * 0.3 : this.forca, falha = this.seca ? limita((9 - this.v) / 2, 0, 1) : 1; // no grau o piloto dosa a força extra; sem gasolina só engasga até uns 30 km/h
    let tracao = (M.torque * forca * falha * curva * rel[this.marcha - 1]) / G.raioRoda;
    if (this.ang > 0.06 && this.frenteNoAr && !this.noAr) {
      if (!e.grau) tracao *= limita(1 - (this.ang - 0.06) * F.grau.semBotao, 0.25, 1);
      const alto = limita((this.ang - 0.3) / 0.25, 0, 1); tracao = Math.min(tracao, tracao + (F.grau.forcaNoPonto - tracao) * alto);
    }
    return tracao * this.gas * (e.grau && this.ang < 0.3 ? this.modelo.embreagem : 1) - (this.rodaT > 0.3 ? M.freioMotor * (1 - this.gas) : 0);
  }

  passo(e: Entrada, dt: number) {
    if (this.queda) return;
    const alto = this.controle && e.grau > 0 && this.ang > 0.2 && this.pesoD <= 0 && !this.noAr && !this.re, breca = alto ? Math.max(e.freioT, e.disco) : 0, disco = alto ? 0 : e.disco; if (disco) { /* o freio manda: corta gás e grau, e usa as duas rodas enquanto a moto vai pra frente */
      const chao = this.pesoT > 0 && this.pesoD > 0; this.tParada = this.v < 0.4 && chao ? this.tParada + dt : 0; if (this.tParada > F.disco.espera) this.re = true;
      e = { ...e, gas: 0, grau: 0, freioT: this.re ? 0 : Math.max(e.freioT, disco), freioD: this.re ? 0 : Math.max(e.freioD, disco * F.disco.dianteiro) };
    } else { this.tParada = 0; if (this.re && (e.gas > 0 || this.v >= -0.05)) { this.re = false; if (!e.gas) this.v = this.rodaT = 0; } }
    const derrapa = e.derrapa > 0 && !disco; if (derrapa) {
      if (!this.apertouD) this.queimaD = Math.abs(this.v) < F.derrapa.minimo; // apertou com a moto parada: queima pneu, e com a setinha faz zerinho
      if (!this.desliza && this.v > F.derrapa.minimo && this.ang < 0.15 && this.pesoT > 0 && this.pesoD > 0) { this.desliza = this.ladoD = Math.sign(e.dir) || (Math.abs(this.inclina) > 0.06 ? Math.sign(this.inclina) : -this.ladoD); this.queimaD = false; }
      e = { ...e, grau: 0, freioT: 0, freioD: 0 }; if (!this.desliza && this.v < F.derrapa.minimo) e = { ...e, gas: this.queimaD ? 1 : e.gas, freioD: 1 };
    } this.apertouD = derrapa;
    const doseia = this.controle && e.grau > 0 && !disco, punho = e.gas, sozinho = (this.auto || doseia) && e.grau > 0 && !disco; if (doseia) { /* o piloto só levanta e mantém a moto andando */
      if (breca) e = { ...e, gas: 0, grau: 1, freioT: breca, freioD: 0 }; else if (e.freioT || e.freioD) e = { ...e, grau: 0 }; else e = { ...e, grau: this.noAr ? 0 : 1, gas: this.ang < 0.35 ? 1 : Math.max(F.grau.gasSozinho, punho) };
    } else if (sozinho) { /* sobe com gás cheio e, lá em cima, só o bastante pra segurar */
      if (e.freioT || e.freioD) e = { ...e, grau: 0 }; else e = { ...e, grau: this.noAr ? 0 : 1, gas: this.ang < 0.35 ? 1 : F.grau.gasSozinho };
    }
    const nivel = doseia ? F.grau.niveis.controle : sozinho ? F.grau.niveis.auto : this.nivel;
    const g = F.gravidade, m = G.massa + this.modelo.peso + this.carga, inercia = (G.inercia * m) / G.massa, S = F.suspensao, aderChao = this.chao.aderencia(this.x, this.z) * this.grude;
    const alvoCorpo = disco ? 0.35 : e.grau ? 1 : e.freioD && this.v > 3 || this.gas > 0.5 ? F.rl.pilotoParaFrente / F.grau.pilotoParaTras : 0;
    this.corpo = aproxima(this.corpo, alvoCorpo, F.grau.velocidadePiloto * dt);

    /* ---- rodas e molas ---- */
    const s = Math.sin(this.ang), c = Math.cos(this.ang), sh = Math.sin(this.rumo), ch = Math.cos(this.rumo);
    const roda = (frente: number, afunda: number) => {
      const H = G.alturaPeso - G.raioRoda + afunda, X = frente * c + H * s, Y = frente * s - H * c;
      const px = this.x + sh * X, pz = this.z + ch * X, h = this.chao.altura(px, pz);
      const rampa = (this.chao.altura(px + sh * 0.12, pz + ch * 0.12) - this.chao.altura(px - sh * 0.12, pz - ch * 0.12)) / 0.24;
      const comp = h + G.raioRoda - (this.y + Y); let N = 0;
      if (comp > 0) N = Math.max(0, S.mola * comp + S.amortecedor * (rampa * this.v - this.vy - this.giro * X) + (comp > S.curso ? S.batente * (comp - S.curso) : 0));
      return { X, contato: h - this.y, comp: Math.max(0, comp), N: Math.min(N, 16000), rampa };
    };
    const T = roda(-G.eixoTraseiro, AFUNDA_T), D = roda(G.eixoDianteiro, AFUNDA_D);
    if (this.pesoT <= 0 && T.N > 0 || this.pesoD <= 0 && D.N > 0) this.impacto = Math.max(this.impacto, Math.abs(this.vy) + Math.abs(this.giro) * 0.9);
    this.molaT = T.comp; this.molaD = D.comp; this.pesoT = T.N; this.pesoD = D.N;

    /* ---- roda de trás: motor + freio, com limite do pneu ---- */
    const passou = nivel.salva && this.ang > 0.5 ? limita((this.ang - this.equilibrio - 0.06) * 6 + this.giro * 0.6, 0, 1) : 0;
    const freando = Math.max(e.freioT * F.freio.traseiro, passou * F.grau.freioSalva); let quer = this.motor(e, dt);
    const sentido = Math.abs(this.rodaT) > 0.05 ? Math.sign(this.rodaT) : 0;
    quer = sentido ? quer - freando * sentido : Math.max(0, Math.abs(quer) - freando) * Math.sign(quer);
    /* setinha segura em velocidade de avenida: o piloto alivia sozinho pra caber na curva */ const alivio = nivel.ajuda > 0 && !derrapa && !disco && this.ang < 0.12 && T.N > 0 ? limita((Math.abs(this.inclina) / (F.curva.inclinacaoMaxima * RAD) - 0.35) / 0.35, 0, 1) * limita((this.v - F.curva.aliviaAte) / 2.5, 0, 1) * Math.min(1, aderChao) : 0; if (alivio > 0 && quer > 0) quer *= 1 - alivio; if (e.dir && !e.grau && quer > 0 && this.ang < 0.25 && nivel.ajuda > 0 && !derrapa && !disco) quer *= limita(D.N / (m * g * 0.14), 0, 1); // moto forte não levanta a frente sozinha no meio da curva
    const limite = T.N * F.pneu.aderencia * aderChao; let fT: number; if (quer > limite * 0.97 && !e.freioD && !this.patina && T.N > 0) quer = limite * 0.97; // o piloto segura na embreagem pra não patinar à toa, nem na chuva nem na grama
    if (nivel.ajuda > 0 && !this.patina && !derrapa && !disco && quer < -limite * 0.95 && T.N > 0) quer = -limite * 0.95; // e não deixa o freio de trás travar a roda: de lado só no botão de derrapar
    if (!this.patina && Math.abs(quer) <= limite) { fT = quer; this.rodaT = this.v; }
    else {
      this.patina = true; const dif = this.rodaT - this.v, dir = Math.abs(dif) > 0.05 ? Math.sign(dif) : Math.sign(quer);
      fT = dir * T.N * F.pneu.aderenciaDeslizando * aderChao;
      let nova = this.rodaT + ((quer - fT) / 14) * dt; if (e.freioT && nova < 0) nova = 0; if (this.rodaT >= 0 && nova < 0 && this.v >= 0) nova = 0;
      if (T.N > 0 && (nova - this.v) * dir <= 0 && Math.abs(quer) <= limite) { nova = this.v; this.patina = false; }
      this.rodaT = limita(nova, -5, 190);
      if (T.N <= 0 && Math.abs(quer) < 1 && Math.abs(dif) < 1) this.patina = false;
    }
    if (disco && !this.re && fT < 0 && T.N > 0) { const abs = Math.max(quer, -limite * 0.92); fT = abs; this.rodaT = this.v; this.patina = false; } // não deixa a roda travar
    /* freio com a moto quase parada não pode empurrar pra trás */
    if (fT < 0 && this.v >= 0) fT = Math.max(fT, (-this.v * m) / dt);
    const pe = e.pe > 0 && Math.abs(this.v) < F.pe.velocidadeMaxima; this.peNoChao = pe;
    const resist = Math.sign(this.v) * Math.min((Math.abs(this.v) * m) / dt, (this.modelo.arrasto / this.velocidade ** 2) * this.v * this.v + G.atritoRolagem + alivio * F.curva.alivia * m + (pe ? F.pe.arrasto : 0));
    const ladeira = -(T.N * T.rampa + D.N * D.rampa);

    /* ---- roda da frente: só freio ---- */
    if (this.re) { /* ré: empurra devagar pra trás; soltou, segura até parar */
      const alvo = disco ? -F.disco.velocidadeRe * disco : 0, maximo = limite * 0.9; fT = T.N > 0 ? limita(m * limita((alvo - this.v) * 4, -F.disco.forcaRe, F.disco.forcaRe * 1.6) + resist - ladeira, -maximo, maximo) : 0; this.rodaT = this.v; this.patina = false;
    }
    if (this.desliza && T.N > 0 && !disco) { /* derrapando: sem gás vai parando, com gás continua de lado */
      if (derrapa) { const acel = e.gas ? limita((F.derrapa.velocidade - this.v) * 1.2, -F.derrapa.freia * 0.7, 3 * e.gas) : -F.derrapa.freia, maximo = limite * 0.8; fT = limita(m * acel + resist - ladeira, -maximo, maximo); this.rodaT = e.gas ? this.v + 7 : this.v * 0.25; }
      else { fT = limita(quer, -limite * 0.6, limite * 0.6); this.rodaT = this.v; } this.patina = Math.abs(this.deriva) > 0.1;
    }
    const livre = fT - resist + ladeira; let forcaD = e.freioD * F.freio.dianteiro;
    if (this.ang < 0 && e.freioD) { /* piloto solta um pouco o freio pra não capotar no RL */
      const passou = -this.ang - F.rl.anguloAlvo * RAD; forcaD *= limita(1 - passou * 3.2 + this.giro * 0.55, 0, 1);
    }
    if (disco) forcaD *= limita((T.N - 120) / 350, 0, 1); // disco: alivia a frente antes de a traseira sair do chão
    const limD = Math.min(forcaD, D.N * F.pneu.aderencia * aderChao), fD = limD > 0 ? -limita((m * this.v) / dt + livre, -limD, limD) : 0;

    /* ---- giro da frente (grau e RL) ---- */
    let torque = T.X * T.N - T.contato * fT + D.X * D.N - D.contato * fD;
    torque += m * g * this.corpo * F.grau.pilotoParaTras * c;
    if (e.grau && T.N > 0 && this.v > F.grau.velocidadeMinima) {
      const ate = F.grau.puxadaAte * RAD; if (this.ang < ate && !e.freioT) torque += limita((F.grau.subida - this.giro) * 1500, -F.grau.puxada * 1.6, F.grau.puxada * (sozinho ? F.grau.puxadaSozinho : 1)) * this.gas * limita(1.25 - this.ang / ate, 0, 1);
      const nv = nivel.ajuda;
      if (doseia && this.ang > 0.35) { /* em vez de parar no ponto, a frente segue subindo: devagar perto dele, cada vez mais depois */
        const C = F.grau.controle, d = (this.ang - this.equilibrio) / RAD; this.rodou += Math.abs(this.v) * dt; const chaoMexe = 1 + C.balanco * Math.sin(this.rodou * 0.31) * Math.sin(this.rodou * 0.127 + 1);
        const alvo = breca ? -(C.freio + (C.freioForte - C.freio) * breca) : (C.noPonto + (C.sobe - C.noPonto) * limita((-d - 5) / 18, 0, 1) + Math.max(0, d) * C.passa) * chaoMexe + C.comGas * punho;
        if (breca || d < C.semVolta) torque += limita((alvo - this.giro) * 3200, -F.grau.ajuda * nv, F.grau.ajuda * nv) * (breca ? limita(1 - (d - C.semVolta - 3) / 9, 0, 1) : limita((this.v - 1.5) / 1.5, 0, 1)); // passou do limite sem freio: o peso leva
      } else if (this.ang > 0.35 && nv > 0) {
        const erro = this.equilibrio - this.ang, a = limita(F.grau.ajudaRigidez * (sozinho ? 3.5 : 1) * erro - F.grau.ajudaAmortece * (sozinho ? 1.8 : 1) * this.giro, -F.grau.ajuda * nv, F.grau.ajuda * nv);
        torque += a > 0 ? a * Math.max(F.grau.ajudaSemGas, limita(this.gas * 1.6, 0, 1)) : a; // sem gás o piloto não segura a frente em cima
      }
    }
    if (this.ang > 0.05 && this.giro < 0 && D.N <= 0 && !e.freioT) torque -= F.grau.descidaMacia * this.giro;
    if (pe && T.N > 0 && this.ang > 0.2) torque -= F.pe.estabiliza * this.giro;
    if (this.ang < -0.08 && T.N <= 0 && D.N > 0) torque += limita((-this.ang - F.rl.anguloAlvo * RAD) * 2600 - this.giro * 260, 0, F.rl.ajuda);
    if (T.N <= 0 && D.N <= 0) torque += (e.grau - (e.freioD ? 1 : 0)) * F.ar.comando + (Math.atan2(this.vy, Math.max(4, Math.abs(this.v))) * 0.7 + 0.05 - this.ang) * F.ar.nivela - this.giro * F.ar.amortece;
    this.giro += (torque / inercia) * dt; this.ang += this.giro * dt;
    this.vy += ((T.N + D.N) / m - g) * dt; this.y += this.vy * dt;
    this.v += ((livre + fD) / m) * dt; if (Math.abs(this.v) < 0.02 && !this.gas && !(this.re && disco)) this.v = 0;

    /* ---- direção ---- */
    const v = Math.abs(this.v), empinada = T.N > 0 && D.N <= 0 && this.ang > 0.12;
    const vira = empinada ? (pe ? F.curva.noGrauComPe : F.curva.noGrau) : D.N <= 0 ? 0.1 : 1;
    /* a inclinação tem peso: uma mola puxa a moto pro lado pedido e um amortecedor segura o balanço */
    const alvoInc = this.desliza && derrapa ? this.desliza * (0.2 + 0.2 * Math.max(0, e.dir * this.desliza)) * limita(v / 7, 0, 1) : e.dir * F.curva.inclinacaoMaxima * RAD * limita(v / 7, 0, 1) * vira * (aderChao < 1 ? 0.9 : 1), mola = F.curva.mola * (empinada ? F.curva.molaNoGrau : 1);
    this.velInclina += ((alvoInc - this.inclina) * mola - this.velInclina * F.curva.amortece * (empinada ? 0.8 : 1)) * dt; this.inclina += this.velInclina * dt;
    let yaw = (g * F.curva.forca * Math.tan(this.inclina)) / Math.max(v, 3) + (v < 7 ? e.dir * (1 - v / 7) * 0.9 * vira : 0);
    yaw = limita(yaw, -v / F.curva.raioMinimo, v / F.curva.raioMinimo) * (this.v < 0 ? -1 : 1);
    if (this.rua !== null && !e.dir && !this.desliza && !derrapa && nivel.ajuda > 0 && v > 3 && this.v > 0) { const q = Math.PI / 2, dif = this.rua - this.rumo, falta = dif - Math.round(dif / q) * q; /* serve pra qualquer lado da rua e da que cruza */ if (Math.abs(falta) < F.curva.alinhaAte) yaw -= limita(falta * F.curva.alinha, -0.5, 0.5); }
    const queima = this.patina && this.rodaT > this.v + 3 && T.N > 0 && this.ang < 0.12;
    if (queima && v > 2) yaw *= 1.7;
    if (this.patina && this.rodaT < this.v - 2 && T.N > 0 && D.N > 0 && v > 3) yaw *= F.curva.derrapa; // freio de trás travado na curva: a traseira sai
    if (this.desliza) { /* a moto vai pra um lado e aponta pro outro: gira o rumo em volta da direção em que ela anda */
      const s = Math.hypot(this.v, this.lateral), ant = Math.atan2(this.lateral, this.v), solta = this.noAr, segura = derrapa && s > F.derrapa.minimo * 0.7; if (derrapa && e.dir && Math.sign(e.dir) !== this.desliza && Math.abs(ant) < 0.2) this.desliza = Math.sign(e.dir);
      const L = this.desliza, junto = e.dir * L, D2 = F.derrapa, alvo = segura ? -L * RAD * (junto < 0 ? 8 : D2.anguloSolto + (D2.angulo - D2.anguloSolto) * junto) * limita(s / 7, 0.4, 1) * limita(22 / s, 0.5, 1) : 0;
      const nova = solta ? ant : aproxima(ant, alvo, (segura ? D2.rapidez : D2.volta) * dt), curva = solta ? 0 : segura ? (e.dir || L * 0.3) * Math.min(D2.giro, (D2.curva * g * Math.min(1, aderChao + 0.15)) / Math.max(s, 5)) : yaw;
      const n = this.rumo - ant - curva * dt + nova; this.guina = (this.rumo - n) / dt; this.rumo = n; this.v = s * Math.cos(nova); this.lateral = s * Math.sin(nova);
      if (!segura && !solta && Math.abs(nova) < 0.03) { this.v = s; this.lateral = 0; this.desliza = 0; this.patina = false; this.rodaT = s; }
    } else if (queima && v < 2.5 && e.freioD) { /* zerinho: a traseira roda em volta da roda da frente */
      this.guina = aproxima(this.guina, e.dir * F.curva.giroZerinho, 7 * dt); const n = this.rumo - this.guina * dt, b = G.eixoDianteiro;
      this.x += b * (Math.sin(this.rumo) - Math.sin(n)); this.z += b * (Math.cos(this.rumo) - Math.cos(n)); this.rumo = n;
    } else {
      this.guina = aproxima(this.guina, yaw, 12 * dt); const d = this.guina * dt; this.rumo -= d;
      const vl = this.v * Math.cos(d) + this.lateral * Math.sin(d); this.lateral = this.lateral * Math.cos(d) - this.v * Math.sin(d); this.v = vl;
      if (T.N + D.N > 0) { const solto = this.patina && T.N > 0 && this.ang < 0.12 ? 0.42 : 1, antes = Math.hypot(this.v, this.lateral); this.lateral = aproxima(this.lateral, 0, F.pneu.aderenciaLateral * aderChao * g * solto * dt); if (solto === 1 && antes > 0.5 && Math.abs(this.lateral) < 0.3) this.v = Math.sign(this.v) * Math.sqrt(Math.max(0, antes * antes - this.lateral * this.lateral)); }
    }
    const nh = Math.sin(this.rumo), nc = Math.cos(this.rumo); /* lateral positiva = para a direita (-x quando olha +z) */
    this.x += (nh * this.v - nc * this.lateral) * dt; this.z += (nc * this.v + nh * this.lateral) * dt;

    /* ---- quedas ---- */
    if (this.ang > F.grau.anguloQueda * RAD) this.queda = 'Passou do ponto e caiu pra trás';
    else if (this.ang < -F.rl.anguloQueda * RAD) this.queda = 'Voou por cima do guidão';
    else if (v > 5 && Math.abs(Math.atan2(this.lateral, v)) > F.queda.escorregao * RAD) this.queda = 'A traseira escapou';
    else if (this.y - this.chao.altura(this.x, this.z) < 0.2) this.queda = 'Bateu forte no chão';
  }
}
