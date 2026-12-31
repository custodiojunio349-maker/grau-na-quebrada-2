"""Carros do trânsito feitos no Blender. Desenhos inventados, sem marca. Mesmos eixos do jogo: +x esquerda, +y cima, +z frente.
Cada carro sai em dois desenhos: perto (detalhado) e longe (leve)."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'motos'))
from base import *
import base

base.PADRAO.update(visor=(0x0e141b, .07, .15), fosco=(0x1c1d21, .8, 0), titanio=(0x15796f, .5, 0), lanterna=(0xa80f0c, .16, 0), lente=(0xdfe6ec, .1, .1), refletor=(0xc9d0d6, .12, .7), azul=(0x1d3f8f, .3, 0), letra2=(0xf2b21c, .35, 0))
PERTO = True; MINI = False # mini: pra quem está a mais de 50 metros
# ---------------------------------------------------------------- lataria por seções
def secoes(L): # (z, topo, meia largura do topo, queda da borda, cintura, meia largura na cintura, na porta, embaixo)
    R = []
    for z, t, xt, q, b, xb, xm, yb in L: R.append([(0, t, z), (xt * .62, t - q * .22, z), (xt, t - q, z), (xb, b, z), (xm, b * .56 + yb * .44, z), (xm * .985, yb + .1, z), (xm * .93, yb, z), (0, yb, z)])
    return R
def lataria(L, C, vidros=(), ve=None, vl=None):
    """vidros: [(seção de trás, colunas)] que viram vidro no desenho de longe"""
    mat = 'cor' if PERTO else (lambda i, j: next((m for a, cols, m in vidros if a == i and j in cols), 'cor'))
    o = gaiola(secoes(L), mat, 'carro', sub=2 if PERTO else 1, vl=vl or {2: .35, 3: .62, 5: .45, 6: .3}, ve=ve or {})
    d = bpy.context.evaluated_depsgraph_get(); m = o.evaluated_get(d).to_mesh(); z = [v.co.z for v in m.vertices]; a, b = min(z), max(z) # a suavização encolhe: volta pro tamanho certo
    for v in o.data.vertices: v.co.z *= C / max(-a, b) if False else (C / b if v.co.z > 0 else C / -a)
    o['fino'] = 1; return o
def corta(o, cortes):
    """tira pedaços da lataria (caixa de roda, caçamba); o corte fica preto por dentro"""
    for c in cortes:
        c['g'] = '_'; b = o.modifiers.new('k', 'BOOLEAN'); b.operation = 'DIFFERENCE'; b.object = c; b.solver = 'EXACT'
        try: b.material_mode = 'TRANSFER'
        except Exception: pass
def fecha_corte(o):
    d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); o.modifiers.clear(); o.data = me; [bpy.data.objects.remove(q) for q in list(bpy.context.scene.collection.objects) if q['g'] == '_']
def cilindro(z, y, r, x0, x1, mat='fosco', n=28): return torno([(0, x0), (r, x0), (r, x1), (0, x1)], (0, y, z), mat, 'carro', n=n)
# ---------------------------------------------------------------- colar em qualquer direção
def raio(A, eixo, s, p, folga):
    if eixo == 'x': o, d = Vector((s * 2, p[1], p[0])), Vector((-s, 0, 0))
    elif eixo == 'y': o, d = Vector((p[1], 4, p[0])), Vector((0, -1, 0))
    else: o, d = Vector((p[0], p[1], s * 5)), Vector((0, 0, -s))
    h, n, _, _ = A.ray_cast(o, d)
    if h is None: return None, d
    if n.dot(d) > 0: n = -n
    return h + n * folga, d
def gruda(A, cont, mat, eixo='x', lados=(1, -1), folga=.007, grade=.13, passo=.045, liso=True):
    if folga >= .01: A = base._bvh([o for o in bpy.context.scene.collection.objects if o['g'] in ('carro', 'cola') and o.get('fino')]); folga = .005 # vai por cima do que já foi colado
    S = contorno(cont, passo); v, T, _ = malha2d(S, grade=grade)
    for s in lados:
        P = [raio(A, eixo, s, p, folga) for p in v]; ok = [q[0] is not None for q in P]; F = [t for t in T if all(ok[i] for i in t)]
        if not F: print('não achou', mat, cont[:2]); continue
        d = np.array(P[0][1]); s3 = Vector(d); q = [np.array(p[0]) if p[0] is not None else np.zeros(3) for p in P]
        for _ in range(5): # onde a lataria fura a chapinha, levanta os cantos dela
            sobe = np.zeros(len(q))
            for t in F:
                for w in ((1/3, 1/3, 1/3), (.5, .5, 0), (0, .5, .5), (.5, 0, .5)):
                    c = sum(q[i] * k for i, k in zip(t, w)); h, _, _, _ = A.ray_cast(Vector(c - d * .4), s3)
                    if h is None: continue
                    f = .4 - (h - Vector(c - d * .4)).length # quanto a lataria passou
                    if f > -.004:
                        for i, k in zip(t, w):
                            if k: sobe[i] = max(sobe[i], f + .004)
            if sobe.max() < 1e-4: break
            q = [p - d * u for p, u in zip(q, sobe)]
        q = [tuple(p) for p in q]; n = sum(np.cross(np.array(q[t[1]]) - q[t[0]], np.array(q[t[2]]) - q[t[0]]) for t in F)
        if n @ d > 0: F = [t[::-1] for t in F]
        o = objeto(q, F, mat, 'cola', acerta=False, ang=60); o['fino'] = 1
def espelhado(c): return [(-p[0], *p[1:]) for p in c][::-1]
def dos_dois(A, cont, mat, s, **k): gruda(A, cont, mat, 'z', (s,), **k); gruda(A, espelhado(cont), mat, 'z', (s,), **k)
def risco(A, pts, larg=.009, mat='fosco', eixo='x', lados=(1, -1), folga=.004, passo=.07):
    """vão entre as peças: uma fitinha escura que acompanha a lataria"""
    L = [V(*pts[0])]
    for a, b in zip(pts, pts[1:]): a, b = V(*a), V(*b); n = max(1, int(np.linalg.norm(b - a) / passo)); L += [a + (b - a) * (k + 1) / n for k in range(n)]
    for s in lados:
        P = []; 
        for i, p in enumerate(L):
            t = L[min(i + 1, len(L) - 1)] - L[max(i - 1, 0)]; t /= np.linalg.norm(t); n = V(-t[1], t[0]) * larg / 2; P.append([raio(A, eixo, s, p + n, folga), raio(A, eixo, s, p - n, folga)])
        v = []; F = []
        for a, b in P: v += [tuple(a[0]) if a[0] is not None else None, tuple(b[0]) if b[0] is not None else None]
        for i in range(len(P) - 1):
            q = (2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2)
            if all(v[k] is not None for k in q): F.append(q)
        if not F: continue
        v = [x or (0, 0, 0) for x in v]; d = np.array(P[0][0][1]); n = sum(np.cross(np.array(v[f[1]]) - v[f[0]], np.array(v[f[2]]) - v[f[0]]) for f in F)
        if n @ d > 0: F = [f[::-1] for f in F]
        o = objeto(v, F, mat, 'cola', acerta=False, ang=60); o['fino'] = 1
# ---------------------------------------------------------------- peças comuns
def espelhos(z, y, x, k=1.):
    for s in LADOS: caixa((s * (x + .085 * k), y, z), (.15 * k, .12 * k, .085), 'cor', 'carro', rot=(0, s * .12, 0), bisel=.03, seg=2 if PERTO else 1); caixa((s * (x + .085 * k), y, z - .046), (.12 * k, .09 * k, .012), 'espelho', 'carro', rot=(0, s * .12, 0)) if PERTO else 0; caixa((s * x, y - .045, z), (.08, .03, .05), 'preto', 'carro') if PERTO else 0
def macanetas(A, L):
    for z, y in L:
        for s in LADOS:
            h, _ = raio(A, 'x', s, (z, y), .012)
            if h is not None: caixa(tuple(h), (.022, .03, .16), 'cor', 'carro', bisel=.008)
def placas(yF, zF, yT, zT): caixa((0, yF, zF), (.4, .13, .014), 'placa', 'carro', bisel=.003); caixa((0, yT, zT), (.4, .13, .014), 'placa', 'carro', bisel=.003)
def frente_tras(A, z, y, s, folga=.0): h, _ = raio(A, 'z', s, (0, y), folga); return h.z if h is not None else z
def limpadores(A, zb, zt, x):
    for x0 in (x, -x * .12):
        P = [raio(A, 'y', 1, (zb + .03, x0), .014)[0], raio(A, 'y', 1, (zb - .02, x0 - .28), .016)[0], raio(A, 'y', 1, (zb - .07, x0 - .52), .016)[0]]
        if all(p is not None for p in P): tubo([tuple(p) for p in P], .008, 'fosco', 'carro', n=4, seg=2)
def teto(A, z, x, d=0.): h, _ = raio(A, 'y', 1, (z, x), 0); return h.y + d
def antena(A, z, x=0.): p = (x, teto(A, z, x, .005), z); tubo([p, (p[0], p[1] + .015, p[2] - .01), (p[0], p[1] + .07, p[2] - .09), (p[0], p[1] + .16, p[2] - .26)], [.018, .008, .006, .004], 'preto', 'carro', n=4, seg=1) if 0 else tubo([p, (p[0], p[1] + .05, p[2] - .06), (p[0], p[1] + .16, p[2] - .3)], [.012, .006, .003], 'preto', 'carro', n=4, seg=2)
def arcos(o, C):
    if PERTO: corta(o, [cilindro(z, C['rr'] + .012, C['rr'] + .062, s * (C['L'] - .3), s * (C['L'] + .3)) for z in C['eixos'] for s in LADOS]); fecha_corte(o)
    else:
        for z in C['eixos']:
            for s in LADOS: cilindro(z, C['rr'] + .012, C['rr'] + .05, s * (C['L'] - .1), s * (C['L'] - .022), n=12)
def beirada(C, larg=.05, mat='preto', x=.0):
    """moldura de plástico em volta da roda"""
    r = C['rr'] + .062; n = 14
    for z in C['eixos']:
        for s in LADOS:
            P = []; F = []
            for k in range(n + 1):
                a = -.18 + (pi + .36) * k / n; X = s * (C['L'] + x)
                for q, h in ((r - .004, -.035), (r + .004, .012), (r + larg * .75, .012), (r + larg, -.03)): P.append((X + s * h, C['rr'] + .012 + sin(a) * q, z + cos(a) * q))
            for k in range(n):
                for j in range(3): a = k * 4 + j; F.append((a, a + 1, a + 5, a + 4) if s > 0 else (a, a + 4, a + 5, a + 1))
            objeto(P, F, mat, 'carro', ang=40, acerta=False)
def traseira(A, L, z): pass
# ---------------------------------------------------------------- os cinco
W, S_ = 'visor', 'cor'
CARROS = {}
def carro(nome, **C):
    def d(f): CARROS[nome] = (C, f); return f
    return d
def luz_longe(C, yf, yt, zf=None, zt=None, x=.62, w=.26, h=.12):
    for s in LADOS: caixa((s * x, yf, (zf or C['C']) - .13), (w, h, .12), 'lente', 'carro', bisel=0); caixa((s * x, yt, -(zt or C['C']) + .1), (w, h * 1.2, .12), 'lanterna', 'carro', bisel=0)
def baixo(C, y=.26): caixa((0, y, 0), (C['L'] * 1.72, .12, C['C'] * 1.8), 'fosco', 'carro', bisel=.02)

@carro('hatch', C=1.95, L=.86, rr=.32, eixos=(1.24, -1.22))
def hatch(C):
    o = lataria([(-1.95, .76, .5, .03, .66, .64, .69, .32), (-1.9, .95, .6, .04, .82, .75, .81, .25), (-1.79, 1.02, .66, .05, .92, .79, .85, .22), (-1.4, 1.4, .575, .05, .95, .805, .865, .2), (-.95, 1.465, .59, .05, .935, .815, .865, .2), (-.4, 1.48, .595, .05, .925, .82, .865, .19), (.12, 1.44, .575, .05, .915, .82, .865, .19), (.78, 1.0, .7, .035, .91, .815, .865, .2), (1.25, .945, .68, .04, .87, .805, .865, .2), (1.66, .84, .63, .045, .78, .765, .84, .21), (1.89, .71, .54, .05, .66, .69, .74, .22), (1.95, .59, .42, .04, .55, .57, .62, .28)], C['C'],
        [(2, (0, 1), W), (6, (0, 1), W), (3, (2,), W), (4, (2,), W), (5, (2,), W)], ve={2: .3, 3: .35, 6: .45, 7: .55})
    arcos(o, C); baixo(C)
    if not PERTO: luz_longe(C, .68, .84, 1.9, 1.93, .6); espelhos(.62, .98, .82); return
    A = base._bvh(o)
    gruda(A, [(.7, -.6, .06), (.7, .6, .06), (.17, .49, .06), (.17, -.49, .06)], W, 'y', (1,)); gruda(A, [(-1.74, -.56, .07), (-1.74, .56, .07), (-1.42, .47, .06), (-1.42, -.47, .06)], W, 'y', (1,))
    gruda(A, [(.52, .97, .05), (-.36, .97, .03), (-.36, 1.36, .03), (.06, 1.35, .1)], W); gruda(A, [(-.43, .97, .03), (-1.12, .99, .03), (-1.12, 1.35, .04), (-.43, 1.36, .03)], W); gruda(A, [(-1.18, .995, .03), (-1.5, 1.05, .07), (-1.38, 1.27, .06), (-1.18, 1.32, .04)], W)
    dos_dois(A, [(.38, .67, .03), (.7, .74, .03), (.755, .7, .03), (.72, .6, .04), (.42, .59, .03)], 'brilho', 1, folga=.006); dos_dois(A, [(.44, .655, .03), (.66, .705, .03), (.69, .67, .02), (.66, .62, .03), (.47, .61, .03)], 'lente', 1, folga=.012)
    gruda(A, [(-.36, .665, .02), (.36, .665, .02), (.33, .6, .02), (-.33, .6, .02)], 'preto', 'z', (1,)); gruda(A, [(-.5, .5, .04), (.5, .5, .04), (.42, .33, .05), (-.42, .33, .05)], 'preto', 'z', (1,)); dos_dois(A, [(.55, .47, .03), (.68, .48, .03), (.67, .38, .03), (.56, .37, .03)], 'preto', 1); dos_dois(A, [(.585, .445, .02), (.645, .45, .02), (.64, .4, .02), (.59, .395, .02)], 'refletor', 1, folga=.012)
    dos_dois(A, [(.52, .93, .03), (.7, .92, .03), (.76, .74, .03), (.6, .72, .03)], 'lanterna', -1); dos_dois(A, [(.57, .83, .015), (.725, .825, .015), (.735, .79, .015), (.58, .79, .015)], 'lente', -1, folga=.012); gruda(A, [(-.5, .47, .04), (.5, .47, .04), (.46, .34, .04), (-.46, .34, .04)], 'preto', 'z', (-1,))
    risco(A, [(.7, .92), (.72, .6), (.66, .3), (-.38, .27), (-.4, .94)]); risco(A, [(-.4, .27), (-.92, .3), (-1.08, .62), (-1.15, .96)]); risco(A, [(.8, -.69), (1.3, -.66), (1.72, -.55), (1.8, -.3), (1.82, 0), (1.8, .3), (1.72, .55), (1.3, .66), (.8, .69)], eixo='y', lados=(1,)); risco(A, [(-.62, .98), (-.66, .6), (-.6, .52), (.6, .52), (.66, .6), (.62, .98)], eixo='z', lados=(-1,)); risco(A, [(1.6, .36), (-1.6, .36)], .03, 'preto', folga=.006)
    macanetas(A, [(-.24, .8), (-.98, .82)]); espelhos(.6, .99, .8); limpadores(A, .74, .2, .5); placas(.46, frente_tras(A, 0, .46, 1, .008), .6, frente_tras(A, 0, .6, -1, .008)); antena(A, -1.2); tubo([(-.5, .24, -1.8), (-.5, .24, -1.97)], .03, 'cromo', 'carro', n=8)

@carro('seda', C=2.2, L=.87, rr=.33, eixos=(1.42, -1.36))
def seda(C):
    o = lataria([(-2.2, .74, .5, .03, .66, .66, .7, .32), (-2.14, .93, .6, .035, .84, .76, .82, .25), (-2.0, .985, .66, .035, .92, .79, .85, .22), (-1.62, 1.005, .68, .035, .93, .81, .87, .2), (-1.0, 1.375, .55, .05, .93, .815, .87, .2), (-.45, 1.435, .57, .05, .92, .82, .87, .19), (.1, 1.4, .555, .05, .905, .82, .87, .19), (.86, .965, .7, .035, .89, .815, .87, .2), (1.45, .915, .67, .035, .85, .805, .87, .2), (1.9, .82, .62, .045, .76, .765, .84, .21), (2.13, .7, .54, .05, .65, .69, .75, .22), (2.2, .58, .42, .04, .54, .57, .63, .28)], C['C'],
        [(3, (0, 1), W), (6, (0, 1), W), (4, (2,), W), (5, (2,), W)], ve={2: .4, 3: .4, 4: .3, 6: .45, 7: .55})
    arcos(o, C); baixo(C)
    if not PERTO: luz_longe(C, .67, .82, 2.15, 2.18, .62); espelhos(.68, .96, .82); return
    A = base._bvh(o)
    gruda(A, [(.78, -.61, .06), (.78, .61, .06), (.16, .47, .06), (.16, -.47, .06)], W, 'y', (1,)); gruda(A, [(-1.55, -.58, .06), (-1.55, .58, .06), (-1.05, .46, .06), (-1.05, -.46, .06)], W, 'y', (1,))
    gruda(A, [(.6, .945, .05), (-.36, .955, .03), (-.36, 1.32, .03), (.04, 1.315, .1)], W); gruda(A, [(-.43, .955, .03), (-1.08, .97, .03), (-1.08, 1.25, .1), (-.9, 1.31, .08), (-.43, 1.32, .03)], W); gruda(A, [(-1.13, .975, .02), (-1.42, .99, .03), (-1.13, 1.2, .05)], W)
    risco(A, [(.62, .925), (-1.46, .955)], .018, 'cromo', folga=.008)
    dos_dois(A, [(.34, .675, .03), (.7, .73, .03), (.765, .69, .03), (.74, .62, .03), (.36, .605, .02)], 'brilho', 1, folga=.006); dos_dois(A, [(.4, .66, .02), (.68, .705, .02), (.715, .675, .02), (.69, .635, .02), (.42, .62, .02)], 'lente', 1, folga=.012)
    gruda(A, [(-.33, .69, .03), (.33, .69, .03), (.28, .55, .04), (-.28, .55, .04)], 'preto', 'z', (1,)); [gruda(A, [(-.3, y, .004), (.3, y, .004), (.3, y - .014, .004), (-.3, y - .014, .004)], 'cromo', 'z', (1,), folga=.013) for y in (.675, .635, .595)]
    gruda(A, [(-.62, .44, .04), (.62, .44, .04), (.52, .33, .04), (-.52, .33, .04)], 'preto', 'z', (1,)); dos_dois(A, [(.52, .42, .015), (.6, .425, .015), (.59, .375, .015), (.53, .37, .015)], 'refletor', 1, folga=.012)
    dos_dois(A, [(.32, .89, .02), (.72, .885, .03), (.785, .76, .03), (.55, .75, .03), (.34, .8, .03)], 'lanterna', -1); dos_dois(A, [(.36, .845, .01), (.56, .84, .01), (.55, .8, .01), (.38, .815, .01)], 'lente', -1, folga=.012); gruda(A, [(-.55, .42, .04), (.55, .42, .04), (.5, .32, .04), (-.5, .32, .04)], 'preto', 'z', (-1,))
    risco(A, [(.78, .9), (.8, .6), (.74, .3), (-.38, .27), (-.4, .94)]); risco(A, [(-.4, .27), (-.98, .3), (-1.12, .62), (-1.12, .95)]); risco(A, [(.9, -.69), (1.45, -.65), (1.95, -.55), (2.03, -.3), (2.05, 0), (2.03, .3), (1.95, .55), (1.45, .65), (.9, .69)], eixo='y', lados=(1,)); risco(A, [(-2.12, -.58), (-1.62, -.64), (-1.62, .64), (-2.12, .58)], eixo='y', lados=(1,)); risco(A, [(1.8, .33), (-1.8, .33)], .024, 'preto', folga=.006)
    macanetas(A, [(-.24, .79), (-.98, .81)]); espelhos(.66, .965, .8); limpadores(A, .82, .2, .5); placas(.47, frente_tras(A, 0, .47, 1, .008), .68, frente_tras(A, 0, .68, -1, .008)); antena(A, -.85); [tubo([(s * .55, .25, -2.05), (s * .55, .25, -2.21)], .032, 'cromo', 'carro', n=8) for s in LADOS]

@carro('picape', C=2.45, L=.92, rr=.37, eixos=(1.55, -1.5))
def picape(C):
    o = lataria([(-2.45, 1.06, .78, .02, 1.02, .84, .86, .5), (-2.41, 1.08, .8, .02, 1.04, .87, .905, .4), (-1.6, 1.08, .8, .02, 1.04, .88, .92, .36), (-.74, 1.08, .8, .02, 1.04, .88, .92, .36), (-.66, 1.6, .62, .05, 1.06, .87, .92, .36), (-.1, 1.68, .64, .05, 1.05, .875, .92, .35), (.4, 1.63, .62, .05, 1.045, .875, .92, .35), (1.0, 1.19, .74, .035, 1.03, .87, .92, .36), (1.6, 1.14, .73, .035, 1.03, .865, .92, .37), (2.15, 1.06, .7, .045, .97, .84, .905, .39), (2.39, .93, .64, .05, .86, .78, .85, .42), (2.45, .8, .55, .04, .74, .69, .76, .47)], C['C'],
        [(6, (0, 1), W), (4, (2,), W), (5, (2,), W), (3, (0, 1), W)], ve={0: .5, 1: .6, 3: .8, 4: .7, 6: .45, 7: .55})
    if PERTO: corta(o, [caixa((0, 1.0, -1.58), (1.52, .8, 1.56), 'fosco', 'carro', bisel=0)]); [caixa((s * .68, .75, -1.5), (.2, .32, .98), 'fosco', 'carro', bisel=.04) for s in LADOS]
    else: caixa((0, 1.08, -1.58), (1.5, .03, 1.56), 'fosco', 'carro', bisel=0)
    arcos(o, C); caixa((0, .42, 0), (1.5, .16, 4.3), 'fosco', 'carro', bisel=.02)
    if not PERTO: luz_longe(C, .9, .84, 2.4, 2.44, .66, .22, .16); espelhos(.86, 1.12, .87, 1.2); return
    A = base._bvh(o); beirada(C, .055, 'preto', -.012)
    gruda(A, [(.93, -.63, .06), (.93, .63, .06), (.46, .53, .06), (.46, -.53, .06)], W, 'y', (1,)); gruda(A, [(-.5, 1.52, .05), (.5, 1.52, .05), (.6, 1.18, .05), (-.6, 1.18, .05)], W, 'z', (-1,))
    gruda(A, [(.78, 1.1, .05), (.02, 1.1, .03), (.02, 1.54, .03), (.33, 1.535, .1)], W); gruda(A, [(-.05, 1.1, .03), (-.55, 1.1, .04), (-.55, 1.5, .05), (-.05, 1.54, .03)], W)
    dos_dois(A, [(.46, .96, .03), (.79, .97, .03), (.83, .8, .03), (.48, .79, .03)], 'brilho', 1, folga=.006); dos_dois(A, [(.51, .93, .02), (.75, .94, .02), (.78, .83, .02), (.53, .82, .02)], 'lente', 1, folga=.012)
    gruda(A, [(-.44, .96, .03), (.44, .96, .03), (.44, .72, .04), (-.44, .72, .04)], 'preto', 'z', (1,)); gruda(A, [(-.43, .862, .005), (.43, .862, .005), (.43, .82, .005), (-.43, .82, .005)], 'cromo', 'z', (1,), folga=.014)
    caixa((0, .56, 2.42), (1.72, .17, .12), 'preto', 'carro', bisel=.03, seg=2); caixa((0, .48, 2.45), (1.0, .05, .08), 'aluminio', 'carro', bisel=.015); caixa((0, .56, -2.47), (1.7, .14, .12), 'cromo', 'carro', bisel=.03, seg=2)
    dos_dois(A, [(.72, .98, .02), (.845, .98, .02), (.85, .66, .02), (.74, .66, .02)], 'lanterna', -1); dos_dois(A, [(.745, .82, .01), (.83, .82, .01), (.835, .76, .01), (.75, .76, .01)], 'lente', -1, folga=.012)
    risco(A, [(.93, 1.02), (.95, .7), (.92, .5), (.0, .48), (-.01, 1.08)]); risco(A, [(-.01, .48), (-.6, .5), (-.62, 1.06)]); risco(A, [(-.7, 1.05), (-.7, .46)], .012); risco(A, [(1.05, -.72), (1.6, -.71), (2.18, -.62), (2.26, 0), (2.18, .62), (1.6, .71), (1.05, .72)], eixo='y', lados=(1,)); risco(A, [(-.7, 1.02), (-.7, .64), (.7, .64), (.7, 1.02)], eixo='z', lados=(-1,)); risco(A, [(.95, .5), (-.9, .5)], .04, 'preto', folga=.008)
    for s in LADOS: tubo([(s * .74, 1.09, -.78), (s * .72, 1.42, -.92), (s * .72, 1.42, -.92), (s * .74, 1.1, -1.3)], .028, 'preto', 'carro', n=6, seg=3); caixa((s * .86, .44, -.05), (.14, .04, 1.5), 'preto', 'carro', bisel=.015)
    tubo([(-.72, 1.42, -.92), (.72, 1.42, -.92)], .028, 'preto', 'carro', n=6); macanetas(A, [(.12, .93), (-.48, .94)]); espelhos(.84, 1.13, .85, 1.25); limpadores(A, .97, .46, .52); placas(.58, 2.49, .84, frente_tras(A, 0, .84, -1, .008)); antena(A, .2, .45)

@carro('perua', C=2.3, L=.93, rr=.36, eixos=(1.46, -1.42))
def perua(C):
    o = lataria([(-2.3, .86, .6, .03, .78, .74, .78, .4), (-2.25, 1.08, .7, .04, .97, .83, .88, .32), (-2.14, 1.16, .73, .05, 1.05, .86, .915, .3), (-1.96, 1.62, .64, .06, 1.07, .87, .93, .29), (-1.2, 1.73, .665, .06, 1.05, .875, .93, .29), (-.4, 1.75, .67, .06, 1.03, .88, .93, .28), (.2, 1.7, .65, .06, 1.02, .88, .93, .28), (.86, 1.15, .75, .035, 1.0, .875, .93, .29), (1.45, 1.1, .73, .04, .98, .865, .93, .29), (1.96, 1.0, .69, .05, .9, .825, .9, .3), (2.24, .84, .6, .05, .77, .75, .82, .32), (2.3, .7, .5, .04, .64, .65, .7, .38)], C['C'],
        [(2, (0, 1), W), (6, (0, 1), W), (3, (2,), W), (4, (2,), W), (5, (2,), W)], ve={2: .35, 3: .5, 6: .45, 7: .55})
    arcos(o, C); caixa((0, .34, 0), (1.6, .12, 4.1), 'fosco', 'carro', bisel=.02)
    if not PERTO: luz_longe(C, .82, .98, 2.24, 2.28, .66, .24, .14); espelhos(.7, 1.1, .88, 1.1); [caixa((s * .6, 1.7, -.7), (.04, .04, 1.5), 'cinza', 'carro', bisel=0) for s in LADOS]; return
    A = base._bvh(o); beirada(C, .06, 'preto', -.012)
    gruda(A, [(.78, -.65, .06), (.78, .65, .06), (.26, .56, .06), (.26, -.56, .06)], W, 'y', (1,)); gruda(A, [(-.52, 1.57, .06), (.52, 1.57, .06), (.63, 1.2, .06), (-.63, 1.2, .06)], W, 'z', (-1,))
    gruda(A, [(.6, 1.07, .05), (-.3, 1.08, .03), (-.3, 1.6, .03), (.12, 1.59, .1)], W); gruda(A, [(-.37, 1.08, .03), (-1.16, 1.1, .03), (-1.16, 1.59, .04), (-.37, 1.6, .03)], W); gruda(A, [(-1.23, 1.105, .03), (-1.86, 1.14, .06), (-1.8, 1.5, .08), (-1.23, 1.58, .03)], W)
    dos_dois(A, [(.4, .84, .02), (.75, .89, .03), (.82, .84, .03), (.78, .77, .03), (.42, .775, .02)], 'brilho', 1, folga=.006); dos_dois(A, [(.46, .825, .015), (.73, .865, .02), (.77, .83, .02), (.74, .795, .02), (.48, .795, .015)], 'lente', 1, folga=.012)
    gruda(A, [(-.38, .86, .03), (.38, .86, .03), (.34, .66, .05), (-.34, .66, .05)], 'preto', 'z', (1,)); [gruda(A, [(x - .008, .845, .003), (x + .008, .845, .003), (x + .008, .68, .003), (x - .008, .68, .003)], 'cromo', 'z', (1,), folga=.013, passo=.1) for x in (-.28, -.187, -.093, 0, .093, .187, .28)]
    gruda(A, [(-.68, .55, .05), (.68, .55, .05), (.58, .42, .04), (-.58, .42, .04)], 'preto', 'z', (1,)); dos_dois(A, [(.52, .53, .02), (.62, .53, .02), (.61, .46, .02), (.53, .46, .02)], 'refletor', 1, folga=.012); caixa((0, .41, 2.24), (.9, .06, .1), 'aluminio', 'carro', bisel=.02)
    dos_dois(A, [(.66, 1.12, .02), (.8, 1.1, .03), (.86, .84, .03), (.7, .82, .03)], 'lanterna', -1); dos_dois(A, [(.7, .93, .01), (.81, .93, .01), (.82, .89, .01), (.71, .885, .01)], 'lente', -1, folga=.012); gruda(A, [(-.68, .56, .05), (.68, .56, .05), (.6, .42, .04), (-.6, .42, .04)], 'preto', 'z', (-1,)); caixa((0, .42, -2.24), (.9, .06, .1), 'aluminio', 'carro', bisel=.02)
    risco(A, [(.78, 1.0), (.8, .7), (.76, .42), (-.33, .4), (-.34, 1.05)]); risco(A, [(-.34, .4), (-.96, .42), (-1.16, .74), (-1.2, 1.07)]); risco(A, [(.92, -.73), (1.46, -.71), (2.0, -.6), (2.1, 0), (2.0, .6), (1.46, .71), (.92, .73)], eixo='y', lados=(1,)); risco(A, [(-.7, 1.1), (-.7, .64), (.7, .64), (.7, 1.1)], eixo='z', lados=(-1,)); risco(A, [(.96, .43), (-.92, .43)], .07, 'preto', folga=.008)
    for s in LADOS: tubo([(s * .57, teto(A, z, .57 * s, d), z) for z, d in ((.05, 0), (-.08, .055), (-.8, .06), (-1.5, .055), (-1.64, 0))], .019, 'aluminio', 'carro', n=6, seg=3)
    macanetas(A, [(-.18, .88), (-1.0, .9)]); espelhos(.68, 1.11, .86, 1.15); limpadores(A, .82, .3, .52); placas(.6, frente_tras(A, 0, .6, 1, .01), .76, frente_tras(A, 0, .76, -1, .008)); antena(A, -1.35); caixa((0, teto(A, -1.78, 0, .012), -1.88), (1.06, .035, .26), 'cor', 'carro', rot=(.06, 0, 0), bisel=.012); tubo([(-.55, .34, -2.15), (-.55, .34, -2.32)], .035, 'cromo', 'carro', n=8)

@carro('bau', C=2.95, L=1.02, rr=.4, eixos=(2.0, -1.72))
def bau(C):
    o = lataria([(1.02, 2.06, .8, .06, 1.2, .93, .97, .52), (1.08, 2.14, .84, .07, 1.2, .96, 1.0, .5), (1.9, 2.18, .86, .07, 1.2, .97, 1.01, .5), (2.5, 2.12, .83, .08, 1.18, .97, 1.01, .5), (2.82, 1.3, .9, .04, 1.14, .955, 1.0, .5), (2.93, 1.12, .84, .05, 1.0, .9, .94, .48), (2.95, .9, .7, .04, .8, .8, .84, .5)], C['C'],
        [(3, (0, 1), W), (2, (2,), W)], ve={0: .5, 1: .5, 3: .5, 4: .6}, vl={2: .4, 3: .5, 5: .4, 6: .3})
    for v in o.data.vertices:
        if v.co.z < 1.2: v.co.z = v.co.z / (C['C'] / 1) if False else v.co.z
    arcos(o, C); caixa((0, .62, -.6), (.9, .18, 4.5), 'fosco', 'carro', bisel=.01)
    zs, ze = -2.92, .92; caixa((0, 1.8, (zs + ze) / 2), (2.04, 1.96, ze - zs), 'branco', 'carro', bisel=.03 if PERTO else 0); caixa((0, 1.62, (zs + ze) / 2), (2.052, .42, ze - zs - .3), 'titanio', 'carro', bisel=0); caixa((0, .84, (zs + ze) / 2), (2.07, .1, ze - zs + .02), 'aluminio', 'carro', bisel=.01 if PERTO else 0); caixa((0, .56, zs + .06), (1.9, .12, .1), 'preto', 'carro', bisel=.01)
    if not PERTO: luz_longe(C, .74, .7, 2.93, 2.94, .72, .24, .14); espelhos(2.45, 1.55, .98, 1.3); return
    A = base._bvh(o)
    gruda(A, [(2.76, -.82, .06), (2.76, .82, .06), (2.54, .74, .06), (2.54, -.74, .06)], W, 'y', (1,), folga=.01); gruda(A, [(2.62, 1.26, .05), (1.72, 1.26, .05), (1.72, 1.98, .05), (2.42, 1.97, .08)], W)
    dos_dois(A, [(.56, .82, .03), (.86, .82, .04), (.86, .66, .04), (.58, .66, .03)], 'brilho', 1, folga=.006); dos_dois(A, [(.61, .8, .02), (.82, .8, .03), (.82, .69, .03), (.63, .69, .02)], 'lente', 1, folga=.014)
    gruda(A, [(-.6, 1.04, .03), (.6, 1.04, .03), (.52, .9, .04), (-.52, .9, .04)], 'preto', 'z', (1,)); [gruda(A, [(-.5, y, .003), (.5, y, .003), (.5, y - .016, .003), (-.5, y - .016, .003)], 'cinza', 'z', (1,), folga=.014) for y in (1.015, .97, .93)]
    caixa((0, .56, 2.9), (1.92, .2, .16), 'preto', 'carro', bisel=.04, seg=2); risco(A, [(2.62, 1.2), (2.66, .9), (2.55, .62)]); risco(A, [(1.64, 2.0), (1.64, .6), (1.62, .56)]); risco(A, [(2.6, 1.18), (1.66, 1.18)], .02, 'preto')
    for s in LADOS:
        caixa((s * 1.12, 1.62, 2.52), (.16, .36, .1), 'preto', 'carro', bisel=.03, seg=2); caixa((s * 1.12, 1.62, 2.466), (.12, .3, .012), 'espelho', 'carro'); [tubo([(s * (abs(raio(A, 'x', s, (2.45, y), 0)[0].x) - .03), y, 2.45), (s * 1.12, y + .02, 2.52)], .014, 'preto', 'carro', n=5) for y in (1.72, 1.5)]
        for k in range(7): caixa((s * 1.023, 1.8, -2.55 + k * .52), (.012, 1.86, .03), 'cinza', 'carro', bisel=0)
        caixa((s * .78, .7, -2.93), (.3, .14, .05), 'lanterna', 'carro', bisel=.01); caixa((s * .74, .7, -2.96), (.08, .08, .02), 'lente', 'carro', bisel=.005); [caixa((s * x, 1.8, -2.935), (.035, 1.8, .03), 'aluminio', 'carro', bisel=.006) for x in (.16, .86)]; caixa((s * 1.0, .62, -.1), (.04, .26, 1.9), 'aluminio', 'carro', bisel=.01); caixa((s * .88, .42, -2.35), (.3, .42, .02), 'preto', 'carro', bisel=.005); caixa((s * .95, .46, 2.55 - .9), (.12, .05, .4), 'preto', 'carro', bisel=.01)
    caixa((0, 1.8, -2.935), (.012, 1.84, .02), 'fosco', 'carro', bisel=0); [caixa((x, teto(A, 2.1, x, .02), 2.1), (.1, .05, .08), 'laranja', 'carro', bisel=.015) for x in (-.5, 0, .5)]; tubo([(-.62, .66, 1.1), (-.62, .66, .3)], .1, 'titanio', 'carro', n=10)
    limpadores(A, 2.76, 2.5, .62); placas(.57, 2.985, .56, -2.925)

def viatura(C):
    """o que a patrulha tem a mais que o sedã: faixa, xadrez, nome e barra de luzes"""
    A = base._bvh([o for o in bpy.context.scene.collection.objects if o['g'] == 'carro' and any(m.name == 'cor' for m in o.data.materials) and len(o.data.polygons) > 60])
    n = len(bpy.context.scene.collection.objects); antes = set(o.name for o in bpy.context.scene.collection.objects)
    gruda(A, [(.95, .72, .02), (-.92, .735, .02), (-.88, .55, .02), (.88, .54, .02)], 'azul', folga=.006, grade=.2); gruda(A, [(-1.8, .74, .02), (-1.98, .74, .02), (-1.98, .56, .02), (-1.83, .55, .02)], 'azul', folga=.006, grade=.2)
    if PERTO:
        for k in range(14): z = -1.76 + k * .19; gruda(A, [(z, .79, 0), (z + .095, .79, 0), (z + .095, .75, 0), (z, .75, 0)], 'letra2', folga=.006, grade=0, passo=.1)
        for s in LADOS: nome(next(o for o in bpy.context.scene.collection.objects if o['g'] == 'carro'), 'PATRULHA DA VILA', -.35, .64, .1, 'letra', 'cola', lados=(s,), folga=.011)
    gruda(A, [(1.18, -.52, .03), (1.18, .52, .03), (1.62, .46, .03), (1.62, -.46, .03)], 'azul', 'y', (1,), folga=.006, grade=.2)
    y = teto(A, -.26, 0); print('teto da viatura', round(y, 3)); caixa((0, y + .035, -.26), (1.04, .05, .28), 'fosco', 'carro', bisel=.012); caixa((0, y + .095, -.26), (.15, .09, .22), 'cinza', 'carro', bisel=.012)
    for o in bpy.context.scene.collection.objects:
        if o.name not in antes: o['g'] = 'extra' if o['g'] == 'carro' else 'extracola'
def roda():
    """uma roda só, do lado esquerdo (+x é o lado de fora), raio 1 de medida .32"""
    if not PERTO: n = 8 if MINI else 11; torno([(.316, -.08), (.316, .07), (.2, .09)] if not MINI else [(.316, -.08), (.316, .08), (0, .09)], (0, 0, 0), 'borracha', 'roda', n=n); (0 if MINI else torno([(.2, .091), (0, .07)], (0, 0, 0), 'aluminio', 'roda', n=n)); return
    torno([(.2, -.1), (.3, -.1), (.32, -.055), (.32, .055), (.3, .1), (.212, .1)], (0, 0, 0), 'borracha', 'roda', n=22)
    torno([(.212, .1), (.204, .107), (.194, .098), (.186, -.06)], (0, 0, 0), 'aluminio', 'roda', n=22); torno([(.19, .0), (0, .0)], (0, 0, 0), 'fosco', 'roda', n=12); torno([(.15, .03), (.07, .032)], (0, 0, 0), 'aco', 'roda', n=14)
    torno([(.052, .06), (.05, .092), (0, .098)], (0, 0, 0), 'aluminio', 'roda', n=10)
    for k in range(5):
        a = 2 * pi * k / 5
        for d in (-.2, .2):
            q = lambda r, h, w: [(h, cos(a + d * (1 if r > .1 else .55) + e * w) * r, sin(a + d * (1 if r > .1 else .55) + e * w) * r) for e in (-1, 1)]
            A, B, D = q(.045, .094, .28), q(.12, .09, .11), q(.198, .1, .075); P = A + B + D + [(x - .035, y, z) for x, y, z in A + B + D]; F = [(0, 1, 3, 2), (2, 3, 5, 4), (0, 2, 8, 6), (2, 4, 10, 8), (1, 7, 9, 3), (3, 9, 11, 5)]; objeto(P, F, 'aluminio', 'roda', ang=35)
def monta(nome, perto=True, com_viatura=False, mini=False):
    global PERTO, MINI; PERTO, MINI = perto, mini; limpa()
    if nome == 'roda': return roda()
    C, f = CARROS[nome]; f(C)
    if com_viatura: viatura(C)
    if not perto: # de longe as rodas já vão junto
        antes = list(bpy.context.scene.collection.objects); roda(); novas = [o for o in bpy.context.scene.collection.objects if o not in antes]
        for z in C['eixos']:
            for l in LADOS:
                for o in novas: q = bpy.data.objects.new('r', o.data); bpy.context.scene.collection.objects.link(q); q['g'] = 'carro'; q['ang'] = 34; q['fino'] = 1; q.matrix_world = Matrix.Translation((l * (C['L'] - .085), C['rr'], z)) @ Matrix.Rotation(pi if l < 0 else 0, 4, 'Y') @ Matrix.Scale(C['rr'] / .32, 4)
        for o in novas: bpy.data.objects.remove(o)
        bpy.context.view_layer.update()
        for o in bpy.context.scene.collection.objects:
            if len(o.data.polygons) > 60 and any(m.name == 'cor' for m in o.data.materials) and any(m.type == 'SUBSURF' for m in o.modifiers): k = o.modifiers.new('d', 'DECIMATE'); k.ratio = .34 if mini else .72
        if mini: [bpy.data.objects.remove(o) for o in list(bpy.context.scene.collection.objects) if o['g'] == 'carro' and len(o.data.polygons) < 8 and max(o.dimensions) < .2]
    return C
