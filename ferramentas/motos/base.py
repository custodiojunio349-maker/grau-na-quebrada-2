"""Ferramentas de modelagem das motos no Blender (bpy). Medidas em metros.
Eixos iguais aos do jogo: +x esquerda de quem pilota, +y pra cima, +z pra frente."""
import bpy, bmesh, math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt
from math import sin, cos, pi, hypot, atan2

# nome: (cor, aspereza, metal). 'cor', 'cor2' e 'aro' mudam de moto pra moto e com a oficina
MATS = {
    'cor': (0xd01a2a, .2, .0), 'cor2': (0x1b1c20, .3, .1), 'aro': (0x1b1c20, .35, .4),
    'preto': (0x17181b, .62, 0), 'brilho': (0x0d0e11, .16, .05), 'borracha': (0x131416, .88, 0), 'sulco': (0x060607, .95, 0),
    'ferro': (0x212329, .42, .55), 'motor': (0x54575d, .46, .8), 'motorPreto': (0x26282c, .42, .55), 'aluminio': (0xa4a8af, .32, .95), 'cromo': (0xd6dade, .1, 1),
    'aco': (0xb2b6bc, .26, 1), 'ouro': (0xcf9f2c, .26, .9), 'cobre': (0xa67a50, .28, .95), 'banco': (0x1d1e21, .8, 0), 'costura': (0x5c5f66, .8, 0),
    'visor': (0x0a0c10, .05, .3), 'tela': (0x25465c, .15, 0), 'espelho': (0xdfe5ea, .03, 1), 'laranja': (0xf07a18, .25, 0), 'vermelho': (0xb0101a, .18, 0), 'branco': (0xf0f1f2, .24, 0),
    'cinza': (0x6b6f77, .4, .3), 'mola': (0xc8261c, .35, .1), 'placa': (0xe6e9ec, .4, 0), 'refletor': (0xe9edf2, .08, .85), 'carbono': (0x1c1e22, .28, .3), 'titanio': (0x948d9e, .22, 1), 'fosco': (0x2b2d32, .7, .05),
    'lente': (0xffffff, .05, 0), 'led': (0xffffff, .1, 0), 'lanterna': (0xff2a14, .2, 0), 'bolha': (0x2a3038, .05, .1), 'grafite': (0x3a3d44, .3, .5), 'azul': (0x1c4fb0, .2, .05), 'letra': (0xf4f4f2, .3, 0), 'letra2': (0x15161a, .3, 0), 'letraC': (0xf4f4f2, .3, 0),
}
NOMES = list(MATS)
V = lambda *a: np.array(a, float)
LADOS = (1, -1)

PADRAO = dict(MATS)
def tinta(n):
    c, r, k = MATS[n]; b = next(x for x in bpy.data.materials[n].node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); rgb = [((c >> s) & 255) / 255 for s in (16, 8, 0)]
    b.inputs['Base Color'].default_value = (*[x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4 for x in rgb], 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = k
def limpa():
    MATS.update(PADRAO)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for n in NOMES:
        m = bpy.data.materials.new(n); c, r, k = MATS[n]
        try: m.use_nodes = True
        except Exception: pass
        b = m.node_tree.nodes.get('Principled BSDF')
        if b is None:
            b = m.node_tree.nodes.new('ShaderNodeBsdfPrincipled'); o = m.node_tree.nodes.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(b.outputs[0], o.inputs[0])
        rgb = [((c >> s) & 255) / 255 for s in (16, 8, 0)]; rgb = [x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4 for x in rgb]
        b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = k
        if n == 'bolha': b.inputs['Alpha'].default_value = .55

def objeto(verts, faces, mat, g, liso=True, ang=32, **mod):
    """Cria o objeto. mat: nome, ou lista com um nome por face. mod: sub, vincos, bisel, casca."""
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(int(i) for i in f) for f in faces]); usa = sorted(set([mat] if isinstance(mat, str) else mat))
    for n in usa: me.materials.append(bpy.data.materials[n])
    if not isinstance(mat, str): me.polygons.foreach_set('material_index', [usa.index(n) for n in mat])
    if mod.get('acerta', True):
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if mod.get('vincos'):
        a = me.attributes.new('crease_edge', 'FLOAT', 'EDGE'); P = np.array([v.co for v in me.vertices]); val = np.zeros(len(me.edges)); alvo = {}
        for (p, q, w) in mod['vincos']: alvo[frozenset((tuple(np.round(p, 4)), tuple(np.round(q, 4))))] = w
        for i, e in enumerate(me.edges): val[i] = alvo.get(frozenset(tuple(np.round(P[k], 4) + 0.0) for k in e.vertices), 0)
        a.data.foreach_set('value', val)
    o = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(o); o['g'] = g
    if mod.get('sub'): s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = mod['sub']
    if mod.get('casca'): s = o.modifiers.new('c', 'SOLIDIFY'); s.thickness = mod['casca']; s.offset = -1
    if mod.get('bisel'): b = o.modifiers.new('b', 'BEVEL'); b.width = mod['bisel']; b.segments = mod.get('seg', 1); b.limit_method = 'ANGLE'; b.angle_limit = math.radians(mod.get('angb', 38)); b.harden_normals = False
    me.polygons.foreach_set('use_smooth', [liso] * len(me.polygons)); o['ang'] = ang
    return o

def espelha(o):
    """cópia do outro lado (x -> -x)"""
    me = o.data.copy(); n = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(n); n['g'] = o['g']; n['ang'] = o['ang']; n['fino'] = o.get('fino', 0); o['par'] = n.name
    me.transform(Matrix.Scale(-1, 4, Vector((1, 0, 0)))); me.flip_normals()
    for m in o.modifiers:
        k = n.modifiers.new(m.name, m.type)
        for p in m.bl_rna.properties:
            if not p.is_readonly:
                try: setattr(k, p.identifier, getattr(m, p.identifier))
                except Exception: pass
    return n

# ---------------------------------------------------------------- curvas
def catmull(pts, n=6, fecha=False):
    P = [np.array(p, float) for p in pts]; N = len(P); R = []
    q = (lambda i: P[i % N]) if fecha else (lambda i: P[i] if 0 <= i < N else (2 * P[0] - P[1] if i < 0 else 2 * P[-1] - P[-2]))
    for i in range(N if fecha else N - 1):
        a, b, c, d = q(i - 1), q(i), q(i + 1), q(i + 2); ta = max(np.linalg.norm(b - a), 1e-6) ** .5; tb = max(np.linalg.norm(c - b), 1e-6) ** .5; tc = max(np.linalg.norm(d - c), 1e-6) ** .5
        m1 = (b - a) / ta - (c - a) / (ta + tb) + (c - b) / tb; m2 = (c - b) / tb - (d - b) / (tb + tc) + (d - c) / tc; m1 *= tb; m2 *= tb
        for k in range(n): t = k / n; R.append((2 * t**3 - 3 * t**2 + 1) * b + (t**3 - 2 * t**2 + t) * m1 + (-2 * t**3 + 3 * t**2) * c + (t**3 - t**2) * m2)
    if not fecha: R.append(P[-1])
    return R

def contorno(pts, passo=.016):
    """contorno fechado: cada ponto é (a, b) ou (a, b, raio do canto)"""
    P = [np.array(p[:2], float) for p in pts]; R = [p[2] if len(p) > 2 else .02 for p in pts]; N = len(P); O = []
    for i in range(N):
        a, p, c = P[i - 1], P[i], P[(i + 1) % N]; la, lc = np.linalg.norm(a - p), np.linalg.norm(c - p); r = R[i]
        if r <= 0: O.append(p); continue
        ra, rc = min(r, la * .499), min(r, lc * .499); u, v = p + (a - p) / la * ra, p + (c - p) / lc * rc; k = max(2, int(math.ceil((ra + rc) / passo / 1.3))); k = min(k, 9)
        for j in range(k + 1): t = j / k; O.append(u * (1 - t)**2 + 2 * p * t * (1 - t) + v * t * t)
    S = []
    for i in range(len(O)):
        a, c = O[i], O[(i + 1) % len(O)]; L = np.linalg.norm(c - a)
        if L < 1e-5: continue
        n = max(1, int(round(L / (passo * 1.9)))); S += [a + (c - a) * j / n for j in range(n)]
    A = sum(S[i][0] * S[(i + 1) % len(S)][1] - S[(i + 1) % len(S)][0] * S[i][1] for i in range(len(S)))
    return S if A > 0 else S[::-1]

def dentro(p, poly):
    r = False; j = len(poly) - 1
    for i in range(len(poly)):
        a, b = poly[i], poly[j]
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]: r = not r
        j = i
    return r

def encolhe(S, d):
    N = len(S); R = []
    for i in range(N):
        a, p, c = S[i - 1], S[i], S[(i + 1) % N]; u = p - a; v = c - p; u = u / max(np.linalg.norm(u), 1e-9); v = v / max(np.linalg.norm(v), 1e-9); n = V(-u[1] - v[1], u[0] + v[0]); L = np.linalg.norm(n)
        n = n / L if L > 1e-6 else V(-u[1], u[0]); R.append(p + n * d / max(.45, abs(n[0] * -u[1] + n[1] * u[0])))
    return R

def dist_linha(p, L):
    m = 1e9
    for a, b in zip(L, L[1:]):
        d = b - a; t = max(0, min(1, float(np.dot(p - a, d) / max(np.dot(d, d), 1e-12)))); m = min(m, float(np.linalg.norm(p - a - d * t)))
    return m

class Forma:
    """superfície lisa x(z, y) que passa por pontos de controle (placa fina)"""
    def __init__(s, pts, mole=1e-5):
        s.P = np.array([[p[0], p[1]] for p in pts], float); f = np.array([p[2] for p in pts], float); n = len(f); d = np.linalg.norm(s.P[:, None] - s.P[None], axis=2); K = s.U(d) + np.eye(n) * mole
        A = np.zeros((n + 3, n + 3)); A[:n, :n] = K; A[:n, n] = 1; A[:n, n + 1:] = s.P; A[n, :n] = 1; A[n + 1:, :n] = s.P.T; s.w = np.linalg.solve(A, np.r_[f, 0, 0, 0])
    @staticmethod
    def U(d): return np.where(d > 1e-9, d * d * np.log(np.maximum(d, 1e-9)), 0)
    def __call__(s, z, y): d = np.hypot(s.P[:, 0] - z, s.P[:, 1] - y); return float(s.U(d) @ s.w[:-3] + s.w[-3] + s.w[-2] * z + s.w[-1] * y)

def malha2d(S, extra=(), linhas=(), furos=(), grade=.035, folga=.55):
    """triângulos de um contorno com pontos no meio, linhas obrigatórias e furos"""
    pts = [tuple(p) for p in S]; ar = [(i, (i + 1) % len(S)) for i in range(len(S))]; nb = len(S)
    for F in furos: k = len(pts); pts += [tuple(p) for p in F]; ar += [(k + i, k + (i + 1) % len(F)) for i in range(len(F))]
    for L in linhas: k = len(pts); pts += [tuple(p) for p in L]; ar += [(k + i, k + i + 1) for i in range(len(L) - 1)]
    if grade:
        A = np.array(S); (x0, y0), (x1, y1) = A.min(0), A.max(0); nl = [np.array(p) for L in linhas for p in L]; j = 0; y = y0 + grade * .5
        bordas = [list(S) + [S[0]]] + [list(F) + [F[0]] for F in furos] + [list(L) for L in linhas]
        while y < y1:
            x = x0 + grade * (.5 if j % 2 else 0)
            while x < x1:
                p = V(x, y)
                if dentro(p, S) and not any(dentro(p, F) for F in furos) and all(dist_linha(p, [np.array(q) for q in B]) > grade * folga for B in bordas): pts.append((x, y))
                x += grade
            y += grade * .87; j += 1
    v, _, f, ov, _, _ = delaunay_2d_cdt([Vector(p) for p in pts], ar, [], 0, 1e-6, True); v = [V(p.x, p.y) for p in v]; T = []
    for t in f:
        c = sum(v[i] for i in t) / 3
        if dentro(c, S) and not any(dentro(c, F) for F in furos): T.append(tuple(t))
    borda = set()
    for i, o in enumerate(ov):
        if any(k < nb for k in o): borda.add(i)
    return v, T, borda

# ---------------------------------------------------------------- peças básicas
def painel(cont, forma, mat, g='body', esp=.012, borda=.004, grade=.036, vincos=(), faixas=(), furos=(), verso='preto', passo=.016, dos2=True, lado=1, dx=0.):
    """Placa de carenagem: contorno em (z, y), curva dada por forma(z, y) = x. vincos: (linha, altura, largura). faixas: (contorno, material)."""
    S = contorno(cont, passo); f = forma if callable(forma) else Forma(forma); VL = [([np.array(p, float) for p in catmull(l, 5)], h, w) for l, h, w in vincos]; FX = [(contorno(c, passo), m) for c, m in faixas]; FU = [contorno(c, passo) for c in furos]
    def X(z, y):
        x = f(z, y)
        for L, h, w in VL: x += h * max(0., 1 - dist_linha(V(z, y), L) / w)
        return x + dx
    ins = encolhe(S, borda); lin = [[p for p in L if dentro(p, ins)] for L, _, _ in VL]; lin = [l for l in lin if len(l) > 1]
    for c, _ in FX:
        k = [p for p in c]; run = []
        for p in k + [k[0]]:
            if dentro(p, ins): run.append(p)
            else:
                if len(run) > 1: lin.append(run)
                run = []
        if len(run) > 1: lin.append(run)
    v, T, _ = malha2d(ins, linhas=lin, furos=FU, grade=grade); P = [(lado * X(*p), p[1], p[0]) for p in v]; F = []; M = []
    for t in T:
        c = sum(v[i] for i in t) / 3; m = mat
        for k, mm in FX:
            if dentro(c, k): m = mm
        F.append(t); M.append(m)
    # borda arredondada e parede
    for A in [ins] + FU:
        fora = S if A is ins else encolhe(A, -borda * .6); n = len(A); i0 = len(P); P += [(lado * X(*p), p[1], p[0]) for p in A]; P += [(lado * (X(*p) - borda * .75), p[1], p[0]) for p in fora]; P += [(lado * (X(*p) - esp), p[1], p[0]) for p in fora]
        for i in range(n):
            j = (i + 1) % n
            c = (A[i] + A[j]) / 2; m = mat
            for k, mm in FX:
                if dentro(c, k): m = mm
            F += [(i0 + i, i0 + j, i0 + n + j, i0 + n + i), (i0 + n + i, i0 + n + j, i0 + 2 * n + j, i0 + 2 * n + i)]; M += [m, m]
    if verso:
        v2, T2, _ = malha2d(S, furos=[encolhe(A, -borda * .6) for A in FU], grade=grade * 2.6); i0 = len(P); P += [(lado * (X(*p) - esp), p[1], p[0]) for p in v2]
        for t in T2: F.append(tuple(i0 + i for i in t)); M.append(verso)
    # orienta: frente pra fora
    Pn = [np.array(p) for p in P]; nf = len(T)
    for i, t in enumerate(F):
        n = np.cross(Pn[t[1]] - Pn[t[0]], Pn[t[2]] - Pn[t[0]]) * lado
        if i < nf: vira = n[0] < 0
        elif verso and i >= len(F) - len(T2): vira = n[0] > 0
        else: continue
        if vira: F[i] = t[::-1]
    o = objeto(P, F, M, g, ang=40)
    if FX: o['fino'] = 1
    return (o, espelha(o)) if dos2 else (o,)

def chapa(cont, x0, x1, mat, g='body', furos=(), bisel=.003, passo=.014, seg=1, m=None, eixo='x'):
    """Extrusão de um contorno (z, y) entre x0 e x1, com furos e cantos chanfrados"""
    S = contorno(cont, passo) if len(cont[0]) != 2 or passo else [np.array(p, float) for p in cont]; FU = [contorno(c, passo) if passo else [np.array(p) for p in c] for c in furos]; x0, x1 = min(x0, x1), max(x0, x1)
    P = []; F = []; d = min(bisel, (x1 - x0) * .45)
    def anel(A, x): k = len(P); P.extend([(x, p[1], p[0]) for p in A]); return k
    ins = encolhe(S, d) if d else S
    for x, s in ((x1, 1), (x0, -1)):
        v, T, _ = malha2d(ins, furos=FU, grade=0); k = len(P); P += [(x, p[1], p[0]) for p in v]
        for t in T:
            n = np.cross(np.array(P[k + t[1]]) - P[k + t[0]], np.array(P[k + t[2]]) - P[k + t[0]]); F.append(tuple(k + i for i in (t if n[0] * s > 0 else t[::-1])))
    n = len(S); ks = [anel(ins, x1), anel(S, x1 - d), anel(S, x0 + d), anel(ins, x0)] if d else [anel(S, x1), anel(S, x0)]
    for a, b in zip(ks, ks[1:]):
        for i in range(n): j = (i + 1) % n; F.append((a + i, b + i, b + j, a + j))
    for A in FU:
        a, b = anel(A, x1), anel(A, x0); q = len(A)
        for i in range(q): j = (i + 1) % q; F.append((a + i, a + j, b + j, b + i))
    if m is not None: P = [tuple(m @ Vector(p)) for p in P]
    return objeto(P, F, mat, g, ang=30)

def torno(perfil, c, mat, g='body', n=24, eixo=(1, 0, 0), arco=None):
    """Peça girada: perfil [(raio, posição no eixo)]"""
    e = np.array(eixo, float); e /= np.linalg.norm(e); u = np.cross(e, (0, 1, 0)) if abs(e[1]) < .9 else np.cross(e, (0, 0, 1)); u /= np.linalg.norm(u); w = np.cross(e, u); c = np.array(c, float); P = []; F = []; M = []; K = len(perfil); ms = mat if isinstance(mat, (list, tuple)) else [mat] * (K - 1)
    for i in range(n):
        a = 2 * pi * i / n
        for r, h in perfil: P.append(c + e * h + (u * cos(a) + w * sin(a)) * r)
    for i in range(n):
        j = (i + 1) % n
        for k in range(K - 1):
            a, b, d, f = i * K + k, i * K + k + 1, j * K + k + 1, j * K + k
            if perfil[k][0] < 1e-6: t = (a, b, d)
            elif perfil[k + 1][0] < 1e-6: t = (a, b, f)
            else: t = (a, b, d, f)
            F.append(t); M.append(ms[k])
    # normal pra fora: perfil sobe no eixo com o lado de fora à direita
    o = objeto(P, F, M, g, ang=34); return o

def quadro_de(T, ref):
    T = T / np.linalg.norm(T); n = ref - T * np.dot(ref, T); L = np.linalg.norm(n)
    if L < 1e-6: ref = V(0, 0, 1) if abs(T[2]) < .9 else V(1, 0, 0); n = ref - T * np.dot(ref, T); L = np.linalg.norm(n)
    n /= L; return n, np.cross(T, n)

def tubo(pts, r, mat, g='body', n=8, seg=5, suave=True, tampa=True, sec=None, ref=(0, 1, 0)):
    """Tubo por uma curva. r: raio ou lista de raios; sec: (largura, altura) pra perfil achatado"""
    P0 = [np.array(p, float) for p in pts]; C = catmull(P0, seg) if suave and len(P0) > 2 else P0; k = len(C); R = np.interp(np.linspace(0, 1, k), np.linspace(0, 1, len(r)), r) if isinstance(r, (list, tuple)) else [r] * k; P = []; F = []; N = np.array(ref, float)
    for i, p in enumerate(C):
        T = C[min(i + 1, k - 1)] - C[max(i - 1, 0)]; N, B = quadro_de(T, N)
        for j in range(n):
            a = 2 * pi * j / n; ca, sa = cos(a), sin(a)
            if sec: q = 3.5; m = (abs(ca)**q + abs(sa)**q) ** (-1 / q); P.append(p + (N * sa * m * sec[1] + B * ca * m * sec[0]) * R[i])
            else: P.append(p + (N * sa + B * ca) * R[i])
    for i in range(k - 1):
        for j in range(n): h = (j + 1) % n; F.append((i * n + j, i * n + h, (i + 1) * n + h, (i + 1) * n + j))
    if tampa: F += [tuple(range(n))[::-1], tuple((k - 1) * n + j for j in range(n))]
    return objeto(P, F, mat, g, ang=50)

def caixa(c, t, mat, g='body', rot=(0, 0, 0), bisel=.004, seg=1, afina=(1, 1)):
    """Caixa chanfrada. rot em radianos (x, y, z). afina: escala do topo em x e z"""
    P = []
    for y in (-1, 1):
        for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1)): k = afina if y > 0 else (1, 1); P.append(V(x * t[0] / 2 * k[0], y * t[1] / 2, z * t[2] / 2 * k[1]))
    m = Matrix.Rotation(rot[1], 3, 'Y') @ Matrix.Rotation(rot[0], 3, 'X') @ Matrix.Rotation(rot[2], 3, 'Z'); m = np.array(m); P = [m @ p + np.array(c) for p in P]
    return objeto(P, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], mat, g, bisel=min(bisel, min(t) * .45), seg=seg)

def gaiola(est, mat, g='body', sub=2, vl=None, ve=None, tampas=True, casca=0, aberto=False):
    """Escultura por seções (subdivision surface). est: lista de seções; cada uma [(x, y, z)...] do alto (x=0) até embaixo (x=0), só o lado esquerdo.
    vl: {coluna: vinco 0..1} linhas ao longo; ve: {seção: vinco}. mat: nome ou função(seção, coluna). aberto: não fecha embaixo."""
    m = len(est[0]); n = len(est); P = []; F = []; M = []; vinc = []; mf = mat if callable(mat) else (lambda i, j: mat); W = []
    for e in est:
        e = [np.array(p, float) for p in e]; L = list(e); dir_ = [V(-p[0], p[1], p[2]) for p in e]
        volta = dir_[-1 if aberto else -2:0:-1]; W.append(L + volta)
    k = len(W[0])
    for w in W: P += w
    col = list(range(m)) + ([m - 1] if aberto else []) + list(range(m - 2, 0, -1))
    for i in range(n - 1):
        for j in range(k):
            h = (j + 1) % k
            if aberto and j == m - 1: continue
            F.append((i * k + j, i * k + h, (i + 1) * k + h, (i + 1) * k + j)); M.append(mf(i, min(col[j], col[h]) if abs(col[j] - col[h]) == 1 else col[j]))
    if tampas and not aberto:
        for i, s in ((0, 1), (n - 1, -1)): # tampa em tiras de quadriláteros
            b = i * k
            for j in range(m - 1):
                a, c = b + j, b + j + 1; a2, c2 = b + (k - j) % k, b + (k - j - 1) % k
                t = [a, c, c2, a2]; t = [x for q, x in enumerate(t) if x not in t[:q]]
                if len(t) > 2: F.append(tuple(t)); M.append(mf(min(i, n - 2), j))
    for c, w in (vl or {}).items():
        for i in range(n - 1):
            for j in range(k):
                if col[j] == c % m: vinc.append((W[i][j], W[i + 1][j], w))
    for i, w in (ve or {}).items():
        for j in range(k): vinc.append((W[i][j], W[i][(j + 1) % k], w))
    return objeto(P, F, M, g, sub=sub, vincos=vinc, casca=casca, ang=38)

def folha(grid, mat, g='body', casca=.004, sub=1, vincos=None):
    """Superfície por grade de pontos (linhas x colunas), com espessura: para-lamas, abas, bolhas"""
    n, m = len(grid), len(grid[0]); P = [p for l in grid for p in l]; F = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(n - 1) for j in range(m - 1)]
    return objeto(P, F, mat, g, sub=sub, casca=casca, ang=45, vincos=vincos)

def mola(a, b, r, fio, voltas, mat, g='body', n=5, por=9):
    a, b = np.array(a, float), np.array(b, float); T = b - a; N, B = quadro_de(T, V(1, 0, 0)); k = int(voltas * por); P = [a + T * i / k + (N * cos(2 * pi * i / por) + B * sin(2 * pi * i / por)) * r for i in range(k + 1)]
    return tubo(P, fio, mat, g, n=n, suave=False, ref=N)

def parafuso(c, e, r=.007, h=.006, mat='aco', g='body'): return torno([(r, 0), (r, h), (r * .55, h + .0005), (0, h * .55)], c, mat, g, n=6, eixo=e)

# ---------------------------------------------------------------- colar faixa e nome por cima da superfície
def _bvh(objs):
    objs = objs if isinstance(objs, (tuple, list)) else (objs,); d = bpy.context.evaluated_depsgraph_get(); P = []; F = []; _bvh.mat = MF = []
    for o in objs:
        for q in (o, bpy.data.objects.get(o.get('par', ''))):
            if q: q['fino'] = 1
        e = o.evaluated_get(d); me = e.to_mesh(); k = len(P); MF += [me.materials[p.material_index].name for p in me.polygons]; P += [tuple(o.matrix_world @ v.co) for v in me.vertices]; F += [tuple(k + i for i in p.vertices) for p in me.polygons]; e.to_mesh_clear()
    return BVHTree.FromPolygons(P, F)
def cola(alvo, cont, mat, g='body', folga=.0022, grade=.024, passo=.014, lados=LADOS, cima=False):
    """Faixa colada: contorno em (z, y) projetado de lado; com cima=True, contorno em (z, x) projetado de cima"""
    A = _bvh(alvo); S = contorno(cont, passo); v, T, _ = malha2d(S, grade=grade); R = []
    for s in ((1,) if cima else lados): R.append(_poe(A, v, T, s, mat, g, folga, cima))
    return R
def _poe(A, v, T, s, mat, g, folga, cima):
    P = []; ok = []; pint = 0; d = Vector((0, -1, 0)) if cima else Vector((-s, 0, 0))
    for p in v:
        o = Vector((p[1], 3, p[0])) if cima else Vector((s * 1.5, p[1], p[0])); h, n, fi, _ = A.ray_cast(o, d); ok.append(h is not None); pint += h is not None and _bvh.mat[fi] == 'cor'
        if h is None: h = Vector((0, 0, 0))
        else: h = h - d * folga + (n * folga * .5 if n.dot(d) < 0 else -n * folga * .5)
        P.append(tuple(h))
    F = [t for t in T if all(ok[i] for i in t)]
    if not F: raise SystemExit('faixa não achou a superfície')
    if mat.startswith('letra') and pint > len(v) / 2: mat = 'letraC' # em cima da pintura: o jogo escolhe letra clara ou escura
    q = np.array(P); t = F[0]; n = np.cross(q[t[1]] - q[t[0]], q[t[2]] - q[t[0]])
    if n @ np.array(d) > 0: F = [t[::-1] for t in F]
    usa = sorted({i for t in F for i in t}); mapa = {i: k for k, i in enumerate(usa)}
    f = objeto([P[i] for i in usa], [tuple(mapa[i] for i in t) for t in F], mat, g, acerta=False, ang=60); f['fino'] = 1; return f
FONTE = '/usr/share/fonts/opentype/inter/InterDisplay-BlackItalic.otf'
def nome(alvo, txt, z, y, alt, mat='letra', g='body', gira=0., lados=LADOS, incl=.0, esp=1.04, folga=.003):
    """Nome da moto em relevo, colado na lataria. (z, y) é o centro; alt a altura das letras; gira levanta a frente"""
    c = bpy.data.curves.new('t', 'FONT'); c.body = txt; c.size = 1; c.shear = incl; c.space_character = esp; c.resolution_u = 2; c.align_x = 'CENTER'; c.align_y = 'CENTER'
    try: c.font = bpy.data.fonts.load(FONTE, check_existing=True)
    except Exception: pass
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); bpy.data.objects.remove(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); lon = [e for e in bm.edges if e.calc_length() * alt / .73 > .022]
    if lon: bmesh.ops.subdivide_edges(bm, edges=lon, cuts=1); bmesh.ops.triangulate(bm, faces=bm.faces)
    v = [V(*q.co[:2]) * alt / .73 for q in bm.verts]; T = [tuple(q.index for q in f.verts) for f in bm.faces]; bm.free(); A = _bvh(alvo); R = []
    for s in lados: # texto lido da esquerda pra direita dos dois lados
        q = [V(z - s * p[0] * cos(gira) + (-sin(gira)) * p[1], y + p[1] * cos(gira) - s * p[0] * sin(gira)) for p in v]
        R.append(_poe(A, q, T, s, mat, g, folga, False))
    return R
