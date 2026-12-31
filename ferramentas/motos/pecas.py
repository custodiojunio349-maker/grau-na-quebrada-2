"""Peças que as motos dividem: rodas, garfo, guidão, motores, escapamentos, corrente..."""
from base import *
WB = .72

class Chassi:
    """Medidas da moto e a frente (caixa de direção). F(x, a, b): ponto no garfo; a = metros pra baixo da mesa de cima, b = pra frente"""
    def __init__(s, yh=.95, ang=.42, off=.035, rf=.31, r=.32, lf=.11, lr=.15, sep=.1, pivo=(.42, -.16)):
        s.yh, s.ang, s.off, s.rf, s.r, s.lf, s.lr, s.sep, s.pivo = yh, ang, off, rf, r, lf, lr, sep, pivo
        s.L = (yh - rf + off * sin(ang)) / cos(ang); s.zh = WB - s.L * sin(ang) - off * cos(ang); s.eixoF = V(0, rf, WB); s.eixoR = V(0, r, -WB)
    def F(s, x, a, b=0.): c, q = cos(s.ang), sin(s.ang); return V(x, s.yh - a * c + b * q, s.zh + a * q + b * c)
    @property
    def giro(s): return (-s.ang, 0, 0)
    @property
    def dirG(s): return (0, cos(s.ang), -sin(s.ang))

# ------------------------------------------------------------------ rodas (centradas na origem)
def pneu(r, larg, g, tipo='rua', perfil=None):
    h = perfil or min(.115, larg * .62); ri = r - h; w = larg / 2; P = [(ri - .004, -w * .66), (ri + .012, -w * .74), (ri + h * .3, -w * .97), (ri + h * .55, -w)]
    k = 9
    for i in range(k): a = -1 + 2 * i / (k - 1); P.append((r - (h * .34 if tipo == 'rua' else h * .24) * abs(a) ** (2.1 if tipo == 'rua' else 2.6), a * w * .985))
    P += [(ri + h * .55, w), (ri + h * .3, w * .97), (ri + .012, w * .74), (ri - .004, w * .66)]
    torno(P, (0, 0, 0), 'borracha', g, n=48); q = (lambda a: r - (h * .34 if tipo == 'rua' else h * .24) * abs(a) ** (2.1 if tipo == 'rua' else 2.6))
    V_ = []; F = []
    if tipo == 'rua': # sulcos em curva
        N = 20
        for i in range(N):
            for s in LADOS:
                b = len(V_); t0 = 2 * pi * (i + (.5 if s > 0 else 0)) / N; K = 5
                for j in range(K + 1):
                    u = .1 + .72 * j / K; a = t0 + .2 * u ** 1.3; e = .012 * (1 - .6 * abs(2 * j / K - 1))
                    for z in (-e, e): R = q(u) + .0011; V_.append((s * u * w * .985, R * cos(a + z / r), R * sin(a + z / r)))
                for j in range(K): f = (b + 2 * j, b + 2 * j + 1, b + 2 * j + 3, b + 2 * j + 2); F.append(f if s > 0 else f[::-1])
        objeto(V_, F, 'sulco', g, acerta=False, ang=60)
    else: # cravos
        N = 34 if tipo == 'cravo' else 40; alt = .013 if tipo == 'cravo' else .006
        for i in range(N):
            for u, lu, lt in ((-.72, .3, .55), (.72, .3, .55), (-.24, .36, .5), (.24, .36, .5)) if tipo == 'misto' else ((-.78, .3, .5), (.78, .3, .5), (0, .46, .42) if i % 2 else (-.3, .3, .42), (.3, .3, .42) if not i % 2 else (0, .46, .42)):
                a = 2 * pi * (i + (.5 if abs(u) > .5 else 0) + (.25 * np.sign(u) if tipo == 'misto' else 0)) / N; dt = pi / N * lt; b = len(V_)
                for hh, c in ((-.004, 1), (alt, .86)):
                    for du, da in ((-1, -1), (1, -1), (1, 1), (-1, 1)): uu = u + du * lu / 2 * c; R = q(min(1, abs(uu))) + hh; V_.append((uu * w * .985, R * cos(a + da * dt * c), R * sin(a + da * dt * c)))
                F += [(b + 4, b + 5, b + 6, b + 7)] + [(b + k, b + (k + 1) % 4, b + 4 + (k + 1) % 4, b + 4 + k) for k in range(4)]
        o = objeto(V_, F, 'borracha', g, acerta=False, ang=25)
        for p in o.data.polygons: # normais pra fora
            c = V(*p.center); fora = V(0, c[1], c[2]); 
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        t = bm.faces[:]; 
        for f in t:
            c = f.calc_center_median()
            if len(f.verts) == 4 and f.normal.dot(Vector((0, c.y, c.z))) < -.02 * c.length: f.normal_flip()
        bm.to_mesh(o.data); bm.free()
    return ri

def disco(x, rd, g, dentro_=.62, furos=18, onda=0, cubo='motorPreto', raioc=.05):
    n = 48; fora = [(rd * (1 + onda * cos(i / n * 2 * pi * 8)) * cos(i / n * 2 * pi), rd * (1 + onda * cos(i / n * 2 * pi * 8)) * sin(i / n * 2 * pi)) for i in range(n)]; ri = rd * dentro_
    FU = [[(ri * cos(i / 32 * 2 * pi), ri * sin(i / 32 * 2 * pi)) for i in range(32)]]
    for i in range(furos):
        a = 2 * pi * i / furos; R = ri + (rd - ri) * (.32 if i % 2 else .66); FU.append([(R * cos(a) + .0045 * cos(k * 2 * pi / 5), R * sin(a) + .0045 * sin(k * 2 * pi / 5)) for k in range(5)])
    chapa(fora, x - .0022, x + .0022, 'aco', g, furos=FU, bisel=0, passo=0)
    m = 6; aranha = []
    for i in range(m * 4):
        a = 2 * pi * i / (m * 4); R = [ri + .004, ri + .004, raioc * 1.25, raioc * 1.25][i % 4]; aranha.append((R * cos(a), R * sin(a)))
    chapa(aranha, x - .003, x + .003, cubo, g, furos=[[(raioc * .7 * cos(i / 14 * 2 * pi), raioc * .7 * sin(i / 14 * 2 * pi)) for i in range(14)]], bisel=.001, passo=0)
    for i in range(m): a = 2 * pi * (i * 4 + .5) / (m * 4); torno([(.006, -.0045), (.006, .0045), (0, .0045)], (x, ri * sin(a), ri * cos(a)), 'aco', g, n=6)

def roda(r, larg, g, raios='y5', discos=(), rd=.16, coroa=0, pneu_='rua', perfil=None, cor='aro', furos=18, onda=0, filete=None):
    """Roda completa. raios: 'y5' 5 raios em Y, 'd5' 5 raios duplos, 's6' 6 raios, 'p10' 10 palitos finos, 'fio' arame"""
    ri = pneu(r, larg, g, pneu_, perfil); w = larg * .36; fio = raios == 'fio'; d = .016 if fio else .03
    fora = [(ri + .011, -w - .004), (ri + .013, -w), (ri + .003, -w + .004), (ri - d * .55, -w + .010), (ri - d, -w * .45), (ri - d, w * .45), (ri - d * .55, w - .010), (ri + .003, w - .004), (ri + .013, w), (ri + .011, w + .004)]
    # lado de dentro do aro: virado pro cubo
    o = torno([(a + (.0 if k in (0, 9) else 0), h) for k, (a, h) in enumerate(fora)], (0, 0, 0), cor, g, n=48); o.data.flip_normals()
    for s in LADOS: torno([(ri + .013, s * w), (ri + .0135, s * (w + .004)), (ri + .001, s * (w + .0045)), (ri - .004, s * (w - .001))][::s], (0, 0, 0), cor, g, n=48)
    if filete:
        for s in LADOS: torno([(ri + .0105, s * (w + .0052)), (ri + .0035, s * (w + .0052))][::s], (0, 0, 0), filete, g, n=48)
    rf = ri - d + .004; T = 2 * pi
    if fio:
        torno([(0, -.052), (.02, -.052), (.022, -.036), (.044, -.034), (.046, -.028), (.03, -.022), (.026, 0), (.03, .022), (.046, .028), (.044, .034), (.022, .036), (.02, .052), (0, .052)], (0, 0, 0), 'aluminio', g, n=18)
        for i in range(32):
            s = 1 if i % 2 else -1; a = 2 * pi * i / 32; b = a + (.42 if (i // 2) % 2 else -.42); tubo([(s * .031, .041 * cos(b), .041 * sin(b)), (s * .004, rf * cos(a), rf * sin(a))], .0019, 'aco', g, n=3, suave=False, tampa=False); 
            tubo([(s * .006, (rf - .016) * cos(a), (rf - .016) * sin(a)), (s * .004, rf * cos(a), rf * sin(a))], .0034, 'aluminio', g, n=4, suave=False, tampa=False)
    else:
        cl = min(.055, larg * .34); torno([(0, -cl), (.03, -cl), (.036, -cl + .006), (.036, -.03), (.05, -.022), (.05, .022), (.036, .03), (.036, cl - .006), (.03, cl), (0, cl)], (0, 0, 0), cor, g, n=20)
        def raio(a0, r0, a1, r1, l0, l1, e0, e1): # barra chanfrada entre dois pontos
            p, q = V(0, r0 * cos(a0), r0 * sin(a0)), V(0, r1 * cos(a1), r1 * sin(a1)); T = (q - p) / np.linalg.norm(q - p); B = V(0, -T[2], T[1]); P = []; F = []
            for t in (0, .5, 1):
                c = p + (q - p) * t; l = l0 + (l1 - l0) * t - (.12 * (l0 + l1) / 2 if t == .5 else 0); e = e0 + (e1 - e0) * t
                for y, x in ((-1, -.55), (-.5, -1), (.5, -1), (1, -.55), (1, .55), (.5, 1), (-.5, 1), (-1, .55)): P.append(c + B * y * l / 2 + V(x * e / 2, 0, 0))
            for i in range(2):
                for j in range(8): h = (j + 1) % 8; F.append((i * 8 + j, i * 8 + h, i * 8 + 8 + h, i * 8 + 8 + j))
            objeto(P, F, cor, g, ang=30)
        W = larg * .42
        if raios == 'y5':
            for i in range(5):
                a = i * T / 5; raio(a, .03, a, rf * .5, .042, .034, W, W * .8)
                for s in LADOS: raio(a + s * .02, rf * .46, a + s * .27, rf + .003, .026, .019, W * .78, W * .66)
        elif raios == 'd5':
            for i in range(5):
                for s in LADOS: a = i * T / 5; raio(a + s * .32, .034, a + s * .13, rf + .003, .024, .019, W, W * .66)
        elif raios == 's6':
            for i in range(6): a = i * T / 6; raio(a, .03, a + .12, rf + .003, .036, .026, W, W * .7)
        elif raios == 'p10':
            for i in range(10): a = i * T / 10; raio(a + (.12 if i % 2 else -.12), .034, a, rf + .003, .02, .015, W * .9, W * .6)
        elif raios == 's3':
            for i in range(3):
                a = i * T / 3
                for s in LADOS: raio(a + s * .5, .034, a + s * .2, rf + .003, .032, .024, W, W * .7)
    torno([(0, -.066 - larg * .12), (.011, -.066 - larg * .12), (.011, .066 + larg * .12), (0, .066 + larg * .12)], (0, 0, 0), 'aco', g, n=10)
    for x in discos: disco(x, rd, g, furos=furos, onda=onda)
    if coroa: # coroa do lado direito (x < 0), com dentes
        n = 36; x = -abs(coroa); f = [((.098 if i % 2 else .104) * cos(i / (2 * n) * T), (.098 if i % 2 else .104) * sin(i / (2 * n) * T)) for i in range(2 * n)]; FU = [[(.036 * cos(i / 14 * T), .036 * sin(i / 14 * T)) for i in range(14)]]
        for i in range(6): a = i * T / 6; FU.append([(.069 * cos(a) + .016 * cos(k * T / 8), .069 * sin(a) + .016 * sin(k * T / 8)) for k in range(8)])
        chapa(f, x - .003, x + .003, 'ferro', g, furos=FU, bisel=0, passo=0); torno([(.045, -.02), (.05, 0), (.045, .02)], (x + .012, 0, 0), 'motorPreto', g, n=16)
    return ri

def freio(c, x, rd, ang, g, mat='motorPreto', s=1, tam=1.):
    """Pinça de freio mordendo o disco. c: eixo da roda; ang: onde no disco (0 = pra trás, pi/2 = pra cima)"""
    p = V(x, c[1] + sin(ang) * rd * .9, c[2] - cos(ang) * rd * .9); m = Matrix.Translation(Vector(p)) @ Matrix.Rotation(ang, 4, 'X'); b = .034 * tam; 
    for q in LADOS: chapa([(-b * .75, -.05 * tam, .012), (b * .5, -.056 * tam, .016), (b * .75, 0, .03), (b * .5, .056 * tam, .016), (-b * .75, .05 * tam, .012)], q * .005, q * .027, mat, g, m=m, bisel=.005)
    for y in (-.036, 0, .036): torno([(.0125 * tam, 0), (.0125 * tam, .003), (.009 * tam, .0045), (0, .0045)], m @ Vector((s * .027, y * tam, .002)), 'aluminio' if y else mat, g, n=10, eixo=(s, 0, 0))

# ------------------------------------------------------------------ frente
def garfo(c, tipo='conv', re=.021, bainha='aluminio', tubo_='cromo', topo=.0, sanfona=False, pinca=None, mesa='motorPreto'):
    F, L, s0, o = c.F, c.L, c.sep, c.off; d = c.dirG
    def T(x, a0, a1, r, mat, g, b=o, n=16): # cilindro ao longo do garfo entre as cotas a0 e a1
        torno([(0, 0), (r * .8, 0), (r, .003), (r, a1 - a0 - .003), (r * .8, a1 - a0), (0, a1 - a0)], F(x, a1, b), mat, g, n=n, eixo=d)
    for s in LADOS:
        x = s * s0
        if tipo == 'inv':
            T(x, -.035 - topo, L * .56, re * 1.32, tubo_, 'fr'); T(x, L * .56 - .012, L * .56 + .004, re * 1.5, 'borracha', 'fr'); T(x, L * .4, L - .02, re, 'cromo', 'garfo')
            chapa([(-.03, -.045, .02), (.022, -.045, .02), (.024, .02, .01), (.016, .1, .02), (-.02, .1, .02), (-.034, .02, .02)], x - .02, x + .02, bainha, 'garfo', m=Matrix.Translation(Vector(F(0, L, o))) @ Matrix.Rotation(-c.ang, 4, 'X'), bisel=.006)
        else:
            T(x, -.02 - topo, L * .62, re, tubo_, 'fr'); a0 = L * .5
            torno([(re * 1.02, 0), (re * 1.5, .001), (re * 1.55, .02), (re * 1.36, .03), (re * 1.36, L - a0 - .06), (re * 1.25, L - a0), (re * .9, L - a0 + .022), (0, L - a0 + .024)][::-1], F(x, a0, o), bainha, 'garfo', n=16, eixo=tuple(-V(*d)))
            chapa([(-.026, -.026, .02), (.022, -.026, .02), (.02, .06, .02), (-.022, .06, .02)], x - .02, x + .02, bainha, 'garfo', m=Matrix.Translation(Vector(F(0, L, o))) @ Matrix.Rotation(-c.ang, 4, 'X'), bisel=.007)
            if sanfona:
                n = 11; torno([(re * (1.75 if i % 2 else 1.4) * (1 - .12 * i / n / 2), i * (L * .3) / (2 * n)) for i in range(2 * n)], F(x, L * .52, o), 'borracha', 'fr', n=14, eixo=d)
            else: torno([(re * 1.6, 0), (re * 1.6, .012), (re * 1.1, .018)], F(x, a0 + .004, o), 'borracha', 'garfo', n=16, eixo=d)
        torno([(re * .75, 0), (re * .75, .008), (0, .009)], F(x, -.02 - topo - (.016 if tipo == 'inv' else 0), o), 'aluminio' if tipo != 'inv' else 'azul' if False else 'aluminio', 'fr', n=6, eixo=d)
        torno([(.0, 0), (.014, 0), (.014, .01), (.008, .012), (0, .012)], c.eixoF + V(s * (s0 + .02), 0, 0), 'aco', 'garfo', n=8, eixo=(s, 0, 0))
    # mesas
    for a, e, m in ((.0, .024, mesa), (L * .27, .034, mesa)):
        M = Matrix.Translation(Vector(F(0, a, 0))) @ Matrix.Rotation(-c.ang, 4, 'X') @ Matrix.Rotation(-pi / 2, 4, 'Z'); w = s0 + re * 1.75 # chapa deitada: contorno em (frente, lado)
        chapa([(-.03, -.03, .02), (o - .03, -w, .02), (o + .034, -w, .024), (o + .03, -w * .5, .03), (o + .012, 0, .05), (o + .03, w * .5, .03), (o + .034, w, .024), (o - .03, w, .02), (-.03, .03, .02)], -e / 2, e / 2, m, 'fr', m=M, bisel=.004)
    torno([(0, 0), (.02, 0), (.02, .012), (.012, .018), (0, .018)], F(0, -.012, 0), 'aluminio', 'fr', n=8, eixo=d); torno([(.03, 0), (.034, .006), (.034, L * .27 - .04), (.03, L * .27 - .034)], F(0, L * .27 - .016, 0), 'ferro', 'body', n=16, eixo=d)

def paralama(c, a0=-.95, a1=.62, larg=.13, mat='cor', folga=.02, ponta=.5, fundo=.35, hastes='preto', n=9, g='garfo', centro=None, r=None):
    """Para-lama curto colado na roda. ângulos em radianos a partir do alto, positivos pra frente"""
    C = c.eixoF if centro is None else centro; R0 = (r or c.rf) + folga; G = []
    for i in range(n + 1):
        t = i / n; a = a0 + (a1 - a0) * t; k = 1 - (1 - ponta) * max(0, (abs(2 * t - 1) - .45) / .55) ** 2; w = larg / 2 * k; L = []
        for u in (-1, -.88, -.5, 0, .5, .88, 1): L.append(C + V(u * w, (R0 - fundo * larg * abs(u) ** 2.6 * .55 + .006 * (1 - abs(u))) * cos(a), (R0 - fundo * larg * abs(u) ** 2.6 * .55 + .006 * (1 - abs(u))) * sin(a)))
        G.append(L)
    o = folha(G, mat, g, casca=.005, sub=1)
    if hastes:
        for s in LADOS: tubo([C + V(s * larg * .47, (R0 - .03) * cos(a0 * .42), (R0 - .03) * sin(a0 * .42)), C + V(s * (c.sep - .004), (R0 * .84) * cos(a0 * .62), (R0 * .84) * sin(a0 * .62)), c.F(s * c.sep, c.L * .6, c.off)], .009, hastes, g, n=6, sec=(1.6, .7))
    return o

def guidao(c, tipo='alto', larg=.37, sobe=.09, recua=.11, avanco=0., manete='aluminio', cor='motorPreto', protetor=None, base=.0, peso=True, cabo=True, incl=0.):
    """Guidão, manoplas, manetes, comandos e cabos. Devolve onde a mão vai."""
    F = c.F; semi = tipo == 'semi'
    if semi:
        pts = {s: [F(s * c.sep, base, c.off), F(s * (c.sep + .05), base + .002 - sobe * .5, c.off - .02), F(s * larg, base - sobe, c.off - recua)] for s in LADOS}
        for s in LADOS: torno([(.034, 0), (.036, .004), (.036, .026), (.034, .03)], F(s * c.sep, base + .016, c.off), cor, 'fr', n=16, eixo=c.dirG); tubo(pts[s], .011, cor, 'fr', suave=False)
    else:
        for s in LADOS: caixa(F(s * .035, -.03, avanco * .6), (.03, .05, .036), cor, 'fr', c.giro, .006)
        pts = {s: [F(0, -.055, avanco), F(s * .075, -.055, avanco), F(s * .15, -.055 - sobe * .75, avanco - .012), F(s * .22, -.055 - sobe, avanco - recua * .25), F(s * larg, -.055 - sobe + .01 - incl, avanco - recua)] for s in LADOS}
        for s in LADOS: tubo(pts[s], .011, cor, 'fr', n=10, seg=5)
        if tipo == 'cross': tubo([F(-.155, -.055 - sobe * .78, avanco), F(.155, -.055 - sobe * .78, avanco)], .008, cor, 'fr', suave=False); tubo([F(-.09, -.055 - sobe * .78, avanco), F(.09, -.055 - sobe * .78, avanco)], .024, 'cor', 'fr', suave=False, n=10)
    mao = None
    for s in LADOS:
        q, p = V(*pts[s][-2]), V(*pts[s][-1]); d = (p - q) / np.linalg.norm(p - q); q = p - d * .135; fr = V(0, 0, 1) - d * d[2]; fr /= np.linalg.norm(fr); up = np.cross(fr, d) * s; up *= np.sign(up[1])
        torno([(.012, 0), (.022, .001), (.022, .008), (.0165, .01)] + [(.0165 + (.0012 if i % 2 else 0), .018 + i * .0115) for i in range(9)] + [(.0165, .124), (.012, .128)], q, 'borracha', 'fr', n=12, eixo=d)
        if peso: torno([(.012, 0), (.0155, .002), (.0155, .026), (.011, .032), (0, .032)], p - d * .006, 'motorPreto', 'fr', n=12, eixo=d)
        # comandos, manete e cilindro do freio
        caixa(q - d * .024 + up * .002, (.04, .04, .044), 'preto', 'fr', (0, 0, 0), .009, 2); torno([(.006, 0), (.006, .004), (0, .005)], q - d * .024 + V(0, .004, 0) - fr * .022, 'vermelho' if s < 0 else 'laranja', 'fr', n=8, eixo=-fr)
        b = q - d * .062; caixa(b, (.03, .032, .036), cor, 'fr', (0, 0, 0), .006); piv = b + fr * .03
        tubo([piv + d * .0, piv + d * .045 + fr * .022, q + d * .07 + fr * .05, q + d * .138 + fr * .042, q + d * .152 + fr * .046], [1, 1.05, .9, .75, .95], manete, 'fr', n=6, seg=3, sec=(.0062, .0046), ref=up)
        if s < 0 or semi: caixa(b + fr * .022 + up * .034 - d * .008, (.044, .026, .032), 'preto', 'fr', (0, 0, 0), .006); caixa(b + fr * .022 + up * .048 - d * .008, (.046, .006, .034), 'motorPreto', 'fr', (0, 0, 0), .002)
        if cabo:
            tubo([piv - d * .01, piv - d * .06 + fr * .05 + V(0, .005, 0), F(s * .09, .02, .085), F(s * .05, c.L * .2, .05), F(s * .045, c.L * .3, .0)], .0038, 'borracha', 'fr', n=5, seg=4, tampa=False)
        if protetor:
            tubo([p + d * .02, p + fr * .075 + d * .03, piv + fr * .055 - d * .02, b + fr * .01], .006, 'aluminio', 'fr', n=6, seg=4, sec=(1.5, .7)); G = []
            for i in range(6):
                t = i / 5; e = p + d * .035 + (piv - d * .03 - p - d * .035) * t + fr * (.07 + .03 * sin(pi * min(1, t * 1.1))); hh = .026 + .014 * sin(pi * (.15 + .75 * t)); G.append([e + up * (hh * (1 if k > 0 else 1.1) * k) - fr * (abs(k) ** 2 * .02) for k in (-1, -.5, 0, .5, 1)])
            folha(G, protetor, 'fr', casca=.004)
        if s > 0: mao = (q + p) / 2 + V(0, .0, 0)
    return mao, {s: V(*pts[s][-1]) for s in LADOS}

def espelhos(c, tipo='haste', x=.24, a=-.14, b=-.02, alto=.17, abre=.07, g='fr', cor='preto', tam=1.):
    """Retrovisores: grupo separado pra oficina poder trocar. x, a, b: base no guidão"""
    e0 = 'esp0'
    for s in LADOS:
        p = c.F(s * x, a, b); q = p + V(s * abre, alto, -.012); tubo([p, p + V(0, alto * .35, .004), p + V(s * abre * .45, alto * .8, 0), q], .0055, cor, e0, n=6, seg=4)
        G = [(-.066, .0), (-.05, .034), (.03, .036), (.07, .016), (.066, -.022), (.02, -.036), (-.05, -.03)]; m = Matrix.Translation(Vector(q + V(s * .022, .012, 0))) @ Matrix.Rotation(s * .16, 4, 'Y') @ Matrix.Rotation(.06, 4, 'X') @ Matrix.Rotation(pi / 2, 4, 'Y')
        cont = [(-s * u * tam, v * tam, .03) for u, v in G]; chapa(cont, -.004, .018, cor, e0, m=m @ Matrix.Scale(-1, 4, Vector((1, 0, 0))), bisel=.009, seg=2); chapa([(u * .9, v * .88, .024) for u, v, _ in cont], .0041, .0052, 'espelho', e0, m=m, bisel=0)

def espelhosPequenos(pontas):
    for s in LADOS:
        p = pontas[s]; tubo([p, p + V(s * .012, .022, 0), p + V(s * .03, .05, 0)], .006, 'motorPreto', 'esp1', n=6, seg=3); torno([(0, 0), (.036, 0), (.04, .004), (.038, .012), (0, .02)], p + V(s * .045, .078, -.008), 'motorPreto', 'esp1', n=20, eixo=(0, 0, 1)); torno([(.035, 0), (0, .0008)], p + V(s * .045, .078, -.0085), 'espelho', 'esp1', n=20, eixo=(0, 0, -1))

def pisca(p, s, g, comp=.05, tipo='comum', tras=False):
    p = np.array(p, float); q = p + V(s * comp, 0, 0); k = -1 if tras else 1
    if tipo == 'led': tubo([p, q + V(s * .05, .004, -.01 * k)], [1, .7], 'preto', g, n=6, sec=(.011, .007), suave=False); caixa(q + V(s * .022, .002, .0105 * k), (.05, .008, .006), 'laranja', g, bisel=.002)
    else:
        tubo([p, q], .0065, 'borracha', g, n=8, suave=False); torno([(0, 0), (.014, .002), (.02, .018), (.021, .034), (.019, .037)], q + V(s * .014, 0, -.018 * k), 'preto', g, n=12, eixo=(0, 0, k)); torno([(.02, 0), (.0185, .008), (.01, .014), (0, .0155)], q + V(s * .014, 0, .018 * k), 'laranja', g, n=12, eixo=(0, 0, k))

def placa(y, z, incl=.35, braco=None, luz=True):
    n = V(0, sin(incl), -cos(incl)); u = V(0, cos(incl), sin(incl)); c = V(0, y, z)
    if braco is not None: tubo([braco, (np.array(braco) + c + u * .06) / 2 + V(0, .012, 0), c + u * .05], [1.3, 1, .9], 'preto', 'body', n=8, seg=4, sec=(.026, .012))
    caixa(c - n * .006, (.2, .15, .006), 'preto', 'body', (incl, 0, 0), .003); caixa(c, (.186, .128, .003), 'placa', 'body', (incl, 0, 0), .001); caixa(c + n * .0022 + u * .05, (.186, .018, .001), 'azul', 'body', (incl, 0, 0), 0)
    # letras inventadas em relevo
    for i, w in enumerate((.018, .018, .018, .012, .018, .018, .018)): x = -.069 + i * .023; caixa(c + n * .0025 + u * -.012 + V(x, 0, 0), (w, .046, .001), 'letra2', 'body', (incl, 0, 0), 0) if i != 3 else caixa(c + n * .0025 + u * -.012 + V(x, 0, 0), (w, .008, .001), 'letra2', 'body', (incl, 0, 0), 0)
    torno([(.02, 0), (.02, .004), (0, .005)], c - u * .095, 'vermelho', 'body', n=12, eixo=n); caixa(c - u * .085, (.05, .05, .006), 'preto', 'body', (incl, 0, 0), .003)
    if luz: caixa(c + u * .078 + n * .012, (.05, .014, .02), 'preto', 'body', (incl, 0, 0), .004)

def relogio(c, x=0, a=-.06, b=.07, w=.13, h=.075, tipo='digital', g='fr', gira=-.55):
    p = c.F(x, a, b); m = Matrix.Translation(Vector(p)) @ Matrix.Rotation(gira, 4, 'X')
    if tipo == 'digital':
        r = (gira, 0, 0); n = V(0, 0, 0) + np.array(m.to_3x3() @ Vector((0, 0, -1))); caixa(p, (w, h, .03), 'preto', g, r, .01, 2); caixa(p + n * .0156, (w * .86, h * .78, .002), 'tela', g, r, .0008)
        u = np.array(m.to_3x3() @ Vector((0, 1, 0))); caixa(p + n * .0168 + u * h * .2, (w * .7, h * .1, .0008), 'letra', g, r, 0); caixa(p + n * .0168 - u * h * .08 + V(w * .1, 0, 0), (w * .26, h * .28, .0008), 'letra', g, r, 0)
    else:
        n = np.array(m.to_3x3() @ Vector((0, 0, -1)))
        for s in LADOS if tipo == 'dois' else (0,):
            q = p + V(s * w * .3, 0, 0); torno([(0, -.05), (.03, -.048), (.04, -.02), (.042, 0), (.044, .004), (.04, .008), (.037, .004)], q, ['cromo'] * 6 if tipo == 'dois' else 'preto', g, n=20, eixo=n); torno([(.038, .0035), (0, .0035)], q, 'letra2', g, n=20, eixo=n)
            for i in range(9): t = -2.2 + i * .55; caixa(q + n * .0042 + np.array(m.to_3x3() @ Vector((sin(t) * .031, cos(t) * .031, 0))), (.003, .008, .0008), 'letra', g, (gira, 0, 0), 0)
            tubo([q + n * .006, q + n * .006 + np.array(m.to_3x3() @ Vector((-.02, .016, 0)))], .0014, 'vermelho', g, n=4, suave=False)

# ------------------------------------------------------------------ traseira
def balanca(c, tipo='tubo', mat='aluminio', x=.105, xp=.085, alt=.04, mono=False, xc=-.09):
    yp, zp = c.pivo; r = c.r; E = V(0, r, -WB)
    for s in LADOS if not mono else (1,):
        if tipo == 'tubo': tubo([(s * xp, yp, zp), (s * (x + xp) / 2, (yp + r) / 2, (zp - WB) / 2), (s * x, r, -WB + .05)], .019, mat, 'balanca', n=10, seg=3)
        elif tipo == 'caixa': tubo([(s * xp, yp, zp), (s * x, (yp + r) / 2 + .012, (zp - WB) / 2 - .02), (s * x, r, -WB + .03)], [1, 1.05, .82], mat, 'balanca', n=12, seg=5, sec=(.015, alt * .62))
        elif tipo == 'treliça':
            tubo([(s * xp, yp, zp), (s * x, (yp + r) / 2 + .055, (zp - WB) / 2 + .04), (s * x, r + .02, -WB + .05)], [1.1, 1.05, .7], mat, 'balanca', n=12, seg=6, sec=(.016, alt * .6)); tubo([(s * xp, yp - .035, zp - .02), (s * x, (yp + r) / 2 - .012, (zp - WB) / 2), (s * x, r - .004, -WB + .04)], [1, .8, .8], mat, 'balanca', n=10, seg=5, sec=(.014, alt * .42))
        chapa([(-WB - .055, r - .024, .02), (-WB + .1, r - .03, .02), (-WB + .11, r + .028, .02), (-WB - .05, r + .026, .02)], s * x - .011, s * x + .011, mat, 'balanca', furos=[], bisel=.004); torno([(.019, 0), (.019, .008), (.011, .014), (0, .014)], (s * (x + .01), r, -WB), 'aco', 'balanca', n=6, eixo=(s, 0, 0)); caixa((s * x, r, -WB - .05), (.016, .024, .02), 'aco', 'balanca', bisel=.003)
    tubo([(-xp - .012, yp, zp), (xp + .012, yp, zp)], .028, mat, 'balanca', n=14, suave=False); torno([(.014, 0), (.014, .012), (0, .013)], (xp + .03, yp, zp), 'aco', 'body', n=6)
    tubo([(-x + .01, (yp + r) / 2 + .01, (zp - WB) / 2 + .1), (x - .01, (yp + r) / 2 + .01, (zp - WB) / 2 + .1)], .02, mat, 'balanca', n=10, suave=False)
def corrente(c, x, zp=None, rp=.034, rc=.1, protetor='preto'):
    yp, z0 = c.pivo; z0 = zp if zp is not None else z0 + .075; yp += .0; r = c.r; pts = []
    A = [(r + rc * cos(t), -WB - rc * sin(t)) for t in np.linspace(.12, pi - .12, 13)][::1]; B = [(yp + rp * cos(t), z0 + rp * sin(t)) for t in np.linspace(pi - .1, .1, 7)]
    P = [V(x, y, z) for y, z in A] ; L = [V(x, y, z) for y, z in B]; volta = P + L + [P[0]]; d = [0]
    for a, b in zip(volta, volta[1:]): d.append(d[-1] + np.linalg.norm(b - a))
    n = 74; pos = [V(*[np.interp(d[-1] * i / n, d, [q[k] for q in volta]) for k in range(3)]) for i in range(n)]; P = []; F = []; M = []
    for i in range(n):
        a, b = pos[i], pos[(i + 1) % n]; T = (b - a) / np.linalg.norm(b - a); N = V(0, -T[2], T[1]); w = .0075 if i % 2 else .0052; h = .0068 if i % 2 else .0056; k = len(P); e = T * .0015
        for q in (a - e, b + e):
            for u, v in ((-w, -h), (w, -h), (w, h), (-w, h)): P.append(q + V(u, 0, 0) + N * v)
        F += [(k + j, k + (j + 1) % 4, k + 4 + (j + 1) % 4, k + 4 + j) for j in range(4)]; M += ['ouro' if False else 'aco' if i % 2 else 'ferro'] * 4
    objeto(P, F, M, 'balanca', ang=30)
    if protetor: tubo([(x, (yp + r) / 2 + .085, (z0 - WB) / 2 + .1), (x, (yp + r) / 2 + .1, (z0 - WB) / 2 - .06), (x, r + .118, -WB + .04), (x, r + .08, -WB - .075)], [.6, 1, 1, .5], protetor, 'balanca', n=8, seg=4, sec=(.017, .012))
def amortecedor(a, b, mat='mola', r=.031, fio=.0062, voltas=6.5, corpo='ferro', g='body', reserv=None):
    a, b = np.array(a, float), np.array(b, float); T = b - a; tubo([a, b], .012, 'cromo', g, n=10, suave=False); tubo([a + T * .5, b], .021, corpo, g, n=12, suave=False)
    for t in (.12, .9): p = a + T * t; tubo([p - T / np.linalg.norm(T) * .004, p + T / np.linalg.norm(T) * .004], r * 1.2, corpo, g, n=16, suave=False)
    mola(a + T * .13, a + T * .89, r, fio, voltas, mat, g)
    for p in (a, b): tubo([p - V(.016, 0, 0), p + V(.016, 0, 0)], .015, corpo, g, n=10, suave=False)
    if reserv is not None: tubo([reserv, np.array(reserv) + V(0, -.005, -.1)], .02, 'ouro', g, n=12, suave=False)

def pedal(y, z, x=.2, xm=.11, chapa_=True, borr=True, tras=None, mat='aluminio'):
    """Pedaleiras, câmbio, freio e as do garupa"""
    for s in LADOS:
        if chapa_: chapa([(z - .07, y + .1, .02), (z - .02, y + .12, .02), (z + .03, y + .01, .02), (z + .02, y - .03, .02), (z - .02, y - .03, .02)], s * (xm - .004), s * (xm + .006), mat, bisel=.002)
        tubo([(s * xm, y, z), (s * (xm + .035), y, z)], .011, mat, n=8, suave=False); caixa((s * (xm + .035 + (x - xm) * .5), y, z), ((x - xm) + .02, .018, .034), 'borracha' if borr else 'aco', bisel=.005)
        if not borr:
            for k in range(5): caixa((s * (xm + .05 + k * .018), y + .011, z), (.004, .006, .036), 'aco', bisel=0)
        if tras:
            yt, zt = tras; tubo([(s * (xm - .03), yt + .2, zt + .06), (s * (xm - .01), yt + .07, zt + .04), (s * (xm + .02), yt, zt)], [1.3, 1.1, .9], 'motorPreto', n=8, seg=4, sec=(.007, .013)); caixa((s * (xm + .05), yt, zt), (.075, .016, .026), 'borracha', bisel=.005)
    tubo([(xm + .012, y - .02, z + .01), (xm + .016, y - .035, z + .08), (xm + .018, y - .012, z + .14)], .006, mat, n=6, seg=4); tubo([(xm + .016, y - .012, z + .14), (xm + .055, y - .012, z + .142)], .0085, 'borracha', n=8, suave=False)
    tubo([(-xm - .012, y - .02, z + .01), (-xm - .016, y - .04, z + .08), (-xm - .018, y - .02, z + .15)], .006, mat, n=6, seg=4); caixa((-xm - .034, y - .018, z + .15), (.04, .008, .026), mat, bisel=.002)
def descanso(p=(.1, .3, -.08), L=.3):
    p = np.array(p, float); tubo([p, p + V(.05, -L * .5, -.005), p + V(.115, -L * .97, -.012)], [1.1, .95, .85], 'ferro', 'descanso', n=8, seg=3, sec=(.012, .009)); chapa([(-.03, -.018, .012), (.034, -.02, .014), (.036, .022, .014), (-.026, .02, .012)], -.004, .004, 'ferro', 'descanso', m=Matrix.Translation(Vector(p + V(.122, -L, -.012))) @ Matrix.Rotation(pi / 2, 4, 'Z'), bisel=.001); caixa(p + V(-.012, .01, 0), (.024, .05, .04), 'ferro', bisel=.006)
    return p
def tampaTanque(p, n=(0, 1, 0), r=.036, mat='aluminio'): torno([(r * 1.12, 0), (r * 1.12, .004), (r, .007), (r * .96, .012), (r * .5, .0125), (r * .48, .0105), (0, .0105)], p, mat, n=22, eixo=n); q = np.array(p) + np.array(n) * .0125; caixa(q + V(.012, 0, 0), (.02, .001, .012), 'preto', bisel=0)

# ------------------------------------------------------------------ motores
def carter(cont, x, mat='motor', bisel=.016): return chapa(cont, -x, x, mat, bisel=bisel, seg=3, passo=.02)
def tampaMotor(y, z, r, x, s, mat='motor', nivel=.022, aro='aluminio', paraf=7, miolo=True):
    torno([(r * 1.06, 0), (r * 1.06, nivel * .45), (r * .97, nivel * .7), (r * .93, nivel), (r * .55, nivel * 1.25), (r * .5, nivel * 1.05), (0, nivel * 1.05)] if miolo else [(r * 1.06, 0), (r * 1.06, nivel * .45), (r * .97, nivel * .7), (r * .9, nivel), (0, nivel * 1.12)], (s * x, y, z), mat, n=28, eixo=(s, 0, 0))
    for i in range(paraf): a = 2 * pi * i / paraf + .3; torno([(r * .115, 0), (r * .115, nivel * .75), (0, nivel * .75)], (s * x, y + sin(a) * r * 1.04, z + cos(a) * r * 1.04), mat, n=8, eixo=(s, 0, 0)); parafuso((s * (x + nivel * .75), y + sin(a) * r * 1.04, z + cos(a) * r * 1.04), (s, 0, 0), r=.006, h=.005)
def cilindro(p, incl, w, d, h, aletas=9, mat='motorPreto', alet=None, cab='motor', g='body', gx=0., n=0, cabw=None, vela=True):
    """Cilindro com aletas e cabeçote. p: base; incl: inclinação pra frente; w, d, h: largura, fundo, altura"""
    M = Matrix.Translation(Vector(p)) @ Matrix.Rotation(gx, 4, 'Z') @ Matrix.Rotation(incl, 4, 'X'); D = Matrix.Rotation(pi / 2, 4, 'Z') # chapa em x -> altura
    def placa_(w_, d_, y0, y1, m, b=.002, r=.02): chapa([(-d_ / 2, -w_ / 2, r), (d_ / 2, -w_ / 2, r), (d_ / 2, w_ / 2, r), (-d_ / 2, w_ / 2, r)], y0, y1, m, g, m=M @ D, bisel=b, passo=.03)
    placa_(w * .84, d * .84, 0, h, mat); hc = h * .64; pas = hc / max(aletas, 1)
    for i in range(aletas): placa_(w, d, .008 + i * pas, .008 + i * pas + pas * .36, alet or mat, .0012, .024)
    w2 = cabw or w; placa_(w2 * 1.0, d * 1.02, hc + .006, h * .9, cab, .005, .018); placa_(w2 * .92, d * .9, h * .9, h, cab, .008, .024); placa_(w2 * .8, d * .72, h, h + .016, cab, .007, .02)
    for sx in LADOS:
        for sz in LADOS: q = M @ Vector((sx * w2 * .4, h + .001, sz * d * .37)); parafuso(q, tuple((M.to_3x3() @ Vector((0, 1, 0)))), r=.007, h=.007)
    if vela: q = M @ Vector((w2 * .5, hc + h * .12, 0)); q2 = M @ Vector((w2 * .5 + .035, hc + h * .2, 0)); tubo([q, q2], .009, 'borracha', g, n=8, suave=False); tubo([q2, V(*q2) + V(.005, .03, -.03), V(*q2) + V(-.04, .07, -.08)], .0035, 'borracha', g, n=5, seg=4)
    return M
def radiador(y, z, w, h, incl=-.2, e=.028):
    r = (incl, 0, 0); m = np.array(Matrix.Rotation(incl, 3, 'X')); caixa((0, y, z), (w, h, e), 'ferro', rot=r, bisel=.004); n = int(h / .011); 
    P = []; F = []
    for i in range(n): # aletas em zigue-zague
        yy = -h * .46 + h * .92 * (i + .5) / n
        for u, v, q in ((-w * .45, -.0035, 0), (w * .45, -.0035, 0), (w * .45, .0015, .004), (-w * .45, .0015, .004)): P.append(m @ V(u, yy + v, e / 2 + .0012 + q) + V(0, y, z))
        k = len(P) - 4; F.append((k, k + 1, k + 2, k + 3))
    objeto(P, F, 'cinza', 'body', acerta=False)
    for s in LADOS: caixa(V(s * w * .5, y, z), (.028, h * 1.02, e * 1.25), 'motorPreto', rot=r, bisel=.008); tubo([V(s * w * .5, y - s * h * .4, z - .01), V(s * w * .52, y - s * h * .45, z - .06), V(s * w * .38, y - s * h * .3 - .03, z - .13)], .015, 'borracha', n=10, seg=4)

def ponteira(kind, p, dir_, r=.05, L=.36, mat='aluminio', g='esc0', oval=1., capa='ferro', bocal='ferro', liga=.02, chanfro=0.):
    """Silenciador apontando pra dir_. p é onde entra o cano"""
    p = np.array(p, float); d = np.array(dir_, float); d /= np.linalg.norm(d); Q = lambda t: p + d * t
    def cil(perf, m, n=24): # perfil (raio, posição) com seção oval
        o = torno(perf, (0, 0, 0), m, g, n=n, eixo=(0, 0, 1))
        up = V(0, 1, 0) - d * d[1]; up /= np.linalg.norm(up); lx = np.cross(up, d)
        for v in o.data.vertices: x, y, z = v.co; v.co = Vector(p + lx * x + up * y * oval + d * z)
        return o
    if kind == 'tubo': cil([(liga, -.03), (liga * 1.1, 0), (r * .8, .012), (r, .035), (r, L - .03), (r * .86, L - .006), (r * .62, L), (r * .6, L - .03)], [mat] * 4 + [capa, bocal, 'sulco'])
    elif kind == 'esport': cil([(liga, -.03), (liga * 1.15, 0), (r * .92, .05), (r, .07), (r, L * .8), (r * .98, L * .81), (r * .84, L), (r * .66, L * .995), (r * .62, L * .85)], [capa, capa, capa, mat, bocal, bocal, bocal, 'sulco'])
    elif kind == 'megafone': cil([(liga, -.03), (liga, 0), (r * .7, L * .3), (r, L * .96), (r * 1.06, L), (r * .92, L), (r * .8, L * .9)], [mat] * 4 + [bocal, 'sulco'])
    for t in (.1, .86): cil([(r * 1.03, L * t), (r * 1.05, L * t + .003), (r * 1.05, L * t + .013), (r * 1.03, L * t + .016)], capa)
    torno([(r * .55, 0), (0, .001)], Q(L - .028), 'sulco', g, n=16, eixo=d)
def escapesOficina(p, dir_, liga=.02):
    """As duas ponteiras que a oficina vende: esportiva curta e direta"""
    ponteira('esport', p, dir_, r=.052, L=.3, mat='carbono', g='esc1', oval=1.15, bocal='aluminio', capa='mola', liga=liga); ponteira('megafone', p, dir_, r=.044, L=.27, mat='titanio', g='esc2', bocal='titanio', liga=liga)
def capaCano(pts, r, g='body', mat='cromo'): tubo(pts, r, mat, g, n=10, seg=5, sec=(.55, 1))
