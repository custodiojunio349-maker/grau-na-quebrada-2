"""Tira o ronco da Gavião 1000 de um vídeo e gera src/som/gravado.ts.
Uso: ffmpeg -i video.mp4 -vn -ac 1 -ar 44100 a.wav && python3 ferramentas/ronco_do_video.py a.wav
Os tempos abaixo valem só para o vídeo usado em 25/12/2026. Trechos com voz ficam de fora."""
import sys, wave, base64
import numpy as np
w = wave.open(sys.argv[1]); x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768.; sr = 44100; rng = np.random.default_rng(7)
corta = lambda a, b: x[int(a * sr):int(b * sr)].copy()

def fecha(s, ciclo, cola=.045):
    """fecha o laço num número inteiro de ciclos, com emenda no ponto em que as ondas mais combinam"""
    n = int(cola * sr); melhor = None
    for k in range(int((len(s) - n) / ciclo), max(1, int((len(s) - n) / ciclo) - 6), -1):
        for d in range(int(k * ciclo - ciclo / 8), min(len(s) - n, int(k * ciclo + ciclo / 8))):
            a, b = s[:n], s[d:d + n]; c = a @ b / np.sqrt((a @ a) * (b @ b) + 1e-9)
            if melhor is None or c > melhor[0]: melhor = (c, d)
    c, d = melhor; r = np.linspace(0, 1, n); o = s[:d].copy(); o[:n] = s[:n] * r + s[d:d + n] * (1 - r); return o, c

def alisa(s, t=.05):
    e = np.sqrt(np.convolve(s * s, np.hanning(int(t * sr)) / np.hanning(int(t * sr)).sum(), 'same')) + 1e-4; return s / e

# giro na descida, medido no próprio som (tempo, explosões por segundo)
T = np.array([6.50, 6.55, 6.60, 6.65, 6.70, 6.75, 6.80, 6.85, 6.90, 7.00, 7.05, 7.15, 7.20]); Fq = np.array([354, 337, 315, 298, 281, 263, 245, 223, 207, 178, 166, 138, 127]); pol = np.polyfit(T - 6.8, Fq, 4)

def daDescida(rpm, meio, dur=1.1):
    """estica o tempo até o giro ficar parado em rpm e espalha pedacinhos alinhados pelo ciclo do motor"""
    a, b = 6.5, 7.22; t = np.arange(int(a * sr), int(b * sr)) / sr; f = np.polyval(pol, t - 6.8) / 4; fase = np.cumsum(f) / sr; alvo = rpm / 120; ph = np.arange(0, fase[-1], alvo / sr)
    s = np.interp(np.interp(ph, fase, t), np.arange(len(x)) / sr, x); s = alisa(s); i0 = np.interp(np.interp(meio, t, fase), ph, np.arange(len(ph)))
    ciclo = sr / alvo; g = int(ciclo * round(.085 / (ciclo / sr))); h = g // 2; g = 2 * h; N = int(round(dur * sr / h)); o = np.zeros(N * h); jan = .5 - .5 * np.cos(2 * np.pi * np.arange(g) / g); folga = max(1, int(.035 * sr / ciclo)); ant = 0
    for k in range(N):
        q = ant
        while q == ant and folga: q = int(rng.integers(-folga, folga + 1))
        ant = q; # cada pedaço entra na mesma fase do motor
        ini = i0 - h + q * ciclo; ini += ((k * h - ini) % ciclo); ini = int(round(ini)); ini = max(0, min(len(s) - g, ini)); o[(k * h + np.arange(g)) % len(o)] += s[ini:ini + g] * jan
    # número inteiro de ciclos no laço
    n = len(o); certo = round(n / ciclo) * ciclo; return np.interp(np.linspace(0, n, int(round(certo)), endpoint=False), np.arange(n + 1), np.append(o, o[0]))

def brilho(s, db):
    """reforça o agudo que some quando o gás está fechado"""
    S = np.fft.rfft(s); f = np.fft.rfftfreq(len(s), 1 / sr); r = np.clip(np.log2(np.maximum(f, 1) / 700) / 2, 0, 1); return np.fft.irfft(S * 10 ** (db * r / 20), len(s))

def pronto(s, força, rms=.42):
    s = s - s.mean(); s = np.tanh(s / np.sqrt((s * s).mean()) * força); s = s / np.sqrt((s * s).mean()) * rms; return np.clip(s, -.98, .98)

lenta, c1 = fecha(alisa(corta(11.06, 11.89), .2), sr / (2616 / 120)); firme, c2 = fecha(alisa(corta(5.66, 6.49), .12), sr / (10638 / 120)); corte, c3 = fecha(alisa(corta(1.92, 4.88), .25), sr / 88.)
print('emendas', [round(float(c), 2) for c in (c1, c2, c3)])
C = [(2616, pronto(lenta, .8)), (5200, pronto(brilho(daDescida(5200, 7.0), 9), .8)), (7000, pronto(brilho(daDescida(7000, 6.84), 6), .8)), (8900, pronto(brilho(daDescida(8900, 6.655), 3), .8)), (10638, pronto(firme, .8)), (0, pronto(corte, .95))]
def metade(s):
    """44100 -> 22050, fechando o laço"""
    n = len(s) // 2 * 2; S = np.fft.rfft(np.interp(np.linspace(0, len(s), n, endpoint=False), np.arange(len(s) + 1), np.append(s, s[0]))); return np.fft.irfft(S[:n // 4 + 1], n // 2) / 2
linhas = []
for i, (rpm, s) in enumerate(C):
    m = np.clip(metade(s), -.99, .99); linhas.append(f"  {{ giro: {rpm}, som: '{base64.b64encode((m * 32767).astype('<i2').tobytes()).decode()}' }},"); print(rpm, round(len(m) / 22050, 2), 's rms', round(float(np.sqrt((m * m).mean())), 2), 'pico', round(float(abs(m).max()), 2))
    if len(sys.argv) > 2:
        o = wave.open(f'{sys.argv[2]}/c{i}.wav', 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(22050); o.writeframes((np.tile(m, 3) * 32767).astype('<i2').tobytes()); o.close()
open('src/som/gravado.ts', 'w').write("/** Ronco gravado de uma moto de verdade, tirado do vídeo enviado pelo dono do projeto.\n * Gerado por ferramentas/ronco_do_video.py. Som de 16 bits, 22050 Hz. giro 0 = corte de giro. */\nexport const TAXA = 22050;\nexport const GRAVADO: { giro: number; som: string }[] = [\n" + '\n'.join(linhas) + '\n];\n')
