/* Contas da passada, separadas do desenho. */
export const suave = (v: number) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }, mix = (a: number, b: number, k: number) => a + (b - a) * k, VOLTA = Math.PI * 2;
/** 0 andando, 1 correndo; entre um e outro mistura, sem trocar de pose de repente */
export const corrida = (v: number) => suave((v - 2.5) / 1.7), metros = (v: number) => mix(.55 + v * .36, 3.05, corrida(v));
/** quanto o passo anda por metro: é isto que faz o pé que está no chão não escorregar */
export const passada = (v: number) => VOLTA / metros(v);
