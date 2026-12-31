"""Põe em cada moto pronta uma lista de triângulos menor, usada nos gráficos leves.

Os vértices são os mesmos: só muda quais triângulos são desenhados. Pode rodar de novo à vontade.
Uso: python leve.py   (o exporta.py já chama este no final)"""
import base64, ctypes, glob, hashlib, json, os, re
import meshoptimizer
import numpy as np
from meshoptimizer.simplifier import lib
RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); PASTA = RAIZ + '/public/assets/motos'
SEMPRE = ('luzF', 'luzFb', 'luzT', 'vidro', 'vidroF')
def abre(b, nv, ni, o):
    """posições, normais (aproximadas) e triângulos de uma parte: o contrário do pacote() do exporta.py"""
    B = np.frombuffer(b, np.uint8); f = lambda k, n: B[k:k + n].astype(np.int64)
    z = np.stack([f(o + nv * e, nv) | f(o + nv * (e + 3), nv) << 8 for e in range(3)], 1); p = np.cumsum((z >> 1) ^ -(z & 1), 0)
    n = np.stack([((np.cumsum(f(o + nv * k, nv)) + 128) & 255) - 128 for k in (6, 7)], 1) / 127.; m = f(o + nv * 8, nv); d = f(o + nv * 10, ni) | f(o + nv * 10 + ni, ni) << 8; i = np.zeros(ni, np.int64); novo = 0
    for k in range(ni):
        if d[k]: i[k] = novo - d[k]
        else: i[k] = novo; novo += 1
    return p, n, m, i
def reduz(p, n, i, alvo):
    v = (p / 8000).astype(np.float32); a = np.ascontiguousarray(n.astype(np.float32)); s = np.zeros(len(i), np.uint32)
    # a versão em Python desta função vem com um tipo faltando, então chamo a biblioteca direto
    pt = lambda x, t: x.ctypes.data_as(ctypes.POINTER(t)); f = i.astype(np.uint32); v = np.ascontiguousarray(v); w = np.array([.35, .35], np.float32); Z = ctypes.c_size_t
    q = lib.meshopt_simplifyWithAttributes(pt(s, ctypes.c_uint), pt(f, ctypes.c_uint), Z(len(f)), pt(v, ctypes.c_float), Z(len(v)), Z(12), pt(a, ctypes.c_float), Z(8), pt(w, ctypes.c_float), Z(2), None, Z(int(len(i) * alvo) // 3 * 3), ctypes.c_float(.02), ctypes.c_uint(0), None)
    s = s[:q].copy(); g = np.zeros_like(s); meshoptimizer.optimize_vertex_cache(g, s, len(s), len(v)); return g.astype(np.int64)
def grava(i):
    d = np.diff(np.r_[0, i]); z = ((d << 1) ^ (d >> 63)); assert z.max() < 1 << 17; z = z.astype(np.int64); return b''.join((z >> s & 255).astype(np.uint8).tobytes() for s in (0, 8, 16))
def uma(txt, alvo=.3):
    cab, corpo = txt[:txt.index('={"') + 1], txt[txt.index('={"') + 1:].rstrip().rstrip(';'); j = json.loads(corpo); b = base64.b64decode(j['dados']); fim = max(o + nv * 10 + ni * 2 for nv, ni, o in j['partes'].values()); b = b[:fim]; j['leves'] = {}; T = [0, 0]
    for g, (nv, ni, o) in j['partes'].items():
        if g in SEMPRE or ni < 300: continue
        p, n, _, i = abre(b, nv, ni, o); q = reduz(p, n, i, alvo)
        if len(q) > ni * .85: continue
        j['leves'][g] = [len(q), len(b)]; b += grava(q)
        if g not in ('esc1', 'esc2', 'esp1'): T[0] += ni // 3; T[1] += len(q) // 3
    dados = base64.b64encode(b).decode(); j.pop('dados'); j['dados'] = dados; return cab + json.dumps(j, separators=(',', ':'), ensure_ascii=False) + ';\n', T
def todas():
    L = {}
    for a in sorted(glob.glob(PASTA + '/*.js')):
        n = os.path.basename(a).split('-')[0]; velho = open(a).read(); txt, T = uma(velho); os.remove(a); L[n] = f'{n}-{hashlib.sha256(txt.encode()).hexdigest()[:8]}'; open(f'{PASTA}/{L[n]}.js', 'w').write(txt); print(f'{n}: {T[0]} -> {T[1]} triângulos, {len(velho) // 1024} -> {len(txt) // 1024} KB')
    lista = RAIZ + '/src/modelos/lista.ts'; s = open(lista).read(); ordem = json.loads(re.search(r'ARQUIVOS: Record<string, string> = (\{.*?\});', s).group(1)); novo = {n: L[n] for n in ordem}; open(lista, 'w').write(re.sub(r'(ARQUIVOS: Record<string, string> = )\{.*?\};', lambda m: m.group(1) + json.dumps(novo) + ';', s))
if __name__ == '__main__': todas()
