"""Grava as vozes dos personagens. Só precisa rodar quando uma fala muda.

1. python3 -m venv v && v/bin/pip install kokoro-onnx soundfile
2. Baixe kokoro-v1.0.fp16.onnx e voices-v1.0.bin em
   https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0  (licença Apache 2.0)
3. v/bin/python ferramentas/vozes.py PASTA_DOS_MODELOS      (na pasta do jogo; precisa de ffmpeg)

São vozes sintéticas, misturadas e com o tom mudado: não imitam nenhuma pessoa.
Sai um arquivo por personagem em public/assets/vozes.
"""
import base64, json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
M = sys.argv[1]; SAI = 'public/assets/vozes'
# (mistura de vozes, velocidade, tom em semitons)
ELENCO = {
  'nando':    ({'pm_alex': .9, 'am_puck': .1}, 1.02, 1.0),
  'gil':      ({'pm_santa': .6, 'pm_alex': .4}, 1.08, .3),
  'bia':      ({'pf_dora': .75, 'af_bella': .25}, 1.10, .9),
  'cida':     ({'pf_dora': .85, 'bf_emma': .15}, .94, -1.8),
  'raimundo': ({'pm_santa': 1.}, .86, -1.2),
  'nogueira': ({'pm_alex': .9, 'am_onyx': .1}, .95, -2.4),
  'tico':     ({'pm_alex': .7, 'am_adam': .3}, 1.14, 2.2),
  'coruja':   ({'pm_santa': .92, 'am_onyx': .08}, .92, -2.8),
  'parafuso': ({'pm_santa': .7, 'am_fenrir': .3}, 1.0, -.6),
  'clara':    ({'pf_dora': .8, 'af_sarah': .2}, 1.0, -.6),
  'davi':     ({'pm_alex': .5, 'pm_santa': .5}, 1.02, -1.0),
}
falas = json.loads(subprocess.run(['node', '--input-type=module', '-e', """
import { build } from 'esbuild'; const r = await build({ entryPoints: ['src/falas.ts'], bundle: true, format: 'esm', write: false });
const m = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64')); console.log(JSON.stringify(m.todasAsFalas().map(([q, t]) => [q, t, m.chaveVoz(t)])));
"""], capture_output=True, text=True, check=True).stdout)
k = Kokoro(os.path.join(M, 'kokoro-v1.0.fp16.onnx'), os.path.join(M, 'voices-v1.0.bin')); os.makedirs(SAI, exist_ok=True); feito = {}; seg = 0
for q, t, chave in falas:
    mist, vel, tom = ELENCO[q]
    if chave in feito.setdefault(q, {}): continue
    r = 2 ** (tom / 12); estilo = sum(k.get_voice_style(v) * p for v, p in mist.items())
    a, sr = k.create(t, voice=estilo.astype(np.float32), speed=vel / r, lang='pt-br'); seg += len(a) / sr / r
    with tempfile.TemporaryDirectory() as d:
        sf.write(d + '/a.wav', a, sr)
        subprocess.run(['ffmpeg', '-v', 'error', '-i', d + '/a.wav', '-af', f'asetrate={round(sr * r)},aresample=24000,highpass=f=80,silenceremove=start_periods=1:start_threshold=-50dB,loudnorm=I=-17:TP=-1.5:LRA=7,aresample=24000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '32k', '-map_metadata', '-1', d + '/a.mp3'], check=True)
        feito[q][chave] = base64.b64encode(open(d + '/a.mp3', 'rb').read()).decode()
for q, f in feito.items():
    open(f'{SAI}/{q}.js', 'w').write('(window.VOZES=window.VOZES||{})[' + json.dumps(q) + ']=' + json.dumps(f, separators=(',', ':')) + ';\n')
print(sum(map(len, feito.values())), 'falas,', round(seg), 'segundos')
