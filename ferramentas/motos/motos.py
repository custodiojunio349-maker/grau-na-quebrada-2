"""As 16 motos do jogo. Todas inventadas: o jeito de cada tipo vem da vida real, mas nome, desenho e adesivos são nossos."""
from pecas import *
MOTOS = {}
def moto(f): MOTOS[f.__name__] = f; return f
def S(z, *xy): return [(x, y, z) for x, y in xy]
def cores(**k):
    for n, v in k.items(): MATS[n] = v; tinta(n)

def G(z, topo, w, yw, base, k=.48): return S(z, (0, topo), (w * k, topo - .008), (w * .86, topo - (topo - yw) * .38), (w, yw), (w * .86, base + (yw - base) * .35), (w * .4, base), (0, base))
def tanque(est, mat='cor', vl=None, **k): return gaiola([G(*e) for e in est], mat, vl=vl if vl is not None else {2: .3, 3: .45}, **k)
def banco(est, mat='banco', vinco=.85, **k): return gaiola([S(z, (0, t), (w * .62, t - .001), (w, t - .022), (w * .93, b + .006), (0, b)) for z, t, w, b in est], mat, vl={2: .3, 3: vinco}, **k)
def noGarfo(c, a, b, secs, mat, g='fr', **k): # seções (z, [(x, y)...]) em volta de um ponto da frente
    q = c if a is None else c.F(0, a, b); return gaiola([[(x, y + q[1], z + q[2]) for x, y in p] for z, p in secs], mat, g, **k)
def escala(p, k, dy=0): return [(x * k, y * k + dy) for x, y in p]
def farol(c, a, b, cont, prof=.13, mat='cor', aba=1.12, lente=.8, luz=.5, g='fr', gl='luzF', dy=0, traz=.6, luzes=None, canto=None):
    """Farol: caixa pintada, bloco óptico espelhado e lente acesa. cont: meia silhueta de frente [(x, y)...]"""
    noGarfo(c, a, b, [(-prof, escala(cont, traz * .8)), (-prof * .8, escala(cont, traz * 1.05)), (-prof * .3, escala(cont, aba)), (.0, escala(cont, aba)), (.008, escala(cont, aba * .93))], mat, g, ve={2: .2, 3: .75, 4: .6}, vl=canto)
    noGarfo(c, a, b, [(-.03, escala(cont, lente * 1.08)), (.008, escala(cont, lente * 1.08)), (.024, escala(cont, lente * .72))], 'refletor', g, ve={1: .5}, vl=canto); 
    if luzes: luzes(c.F(0, a, b))
    else: noGarfo(c, a, b, [(.012, escala(cont, luz, dy)), (.03, escala(cont, luz * .9, dy)), (.036, escala(cont, luz * .4, dy))], 'lente', gl, sub=1)
    return c + V(0, 0, .06) if a is None else c.F(0, a, b + .06)
def lanterna(y, z, w=.045, h=.022, mat='lanterna', incl=0): caixa((0, y, z), (w * 2, h * 1.5, .03), 'preto', bisel=.006); caixa((0, y, z - .012), (w * 1.86, h, .022), mat, 'luzT', bisel=.007, seg=2, rot=(incl, 0, 0)); return (0, y, z - .04)
def rabicho(pts, w=.07, mat='preto'): folha([[(x * k, y - abs(x / w) ** 2 * .014, z) for x in (-w, -w * .6, 0, w * .6, w)] for y, z, k in pts], mat, casca=.005)
def berco(c, yb=.29, x=.09, ys=.86, zs=-.74, ye=.84, esp=.013, mat='ferro', zf=.2, rab=.8):
    """Quadro de berço: espinha, tubos da frente passando por baixo do motor e o rabo que segura o banco"""
    yp, zp = c.pivo; h = c.F(0, c.L * .1, -.01); h2 = c.F(0, c.L * .24, -.012)
    for s in LADOS:
        tubo([h + V(s * .02, 0, 0), (s * x * .85, ye, .14), (s * x, ye - .09, -.08), (s * x, (ye + yp) / 2 - .02, zp - .02), (s * x * .96, yp - .02, zp - .015), (s * x * .9, yb + .015, zp + .08)], esp * 1.2, mat, n=10)
        tubo([h2 + V(s * .02, 0, 0), (s * .045, (h2[1] + yb) / 2 + .06, zf + .075), (s * .07, yb + .07, zf + .02), (s * .078, yb, zf - .06), (s * .08, yb - .004, 0), (s * x * .9, yb + .015, zp + .08)], esp, mat, n=8, seg=6)
        tubo([(s * x, ye - .1, -.1), (s * x, (ye + ys) / 2 - .02, -.36), (s * x * rab, ys, zs)], esp * .95, mat); tubo([(s * x, (ye + yp) / 2, zp - .02), (s * x * .95, ys - .06, -.46)], esp * .85, mat)
    tubo([h, (0, ye + .02, .1), (0, ye - .08, -.1)], esp * 1.5, mat, n=10)
def tampas(y, z, x, r1=.082, r2=.05, m1='motor', m2='motor'):
    for s in LADOS: tampaMotor(y, z, r1, x, s, m1, .03); tampaMotor(y + .025, z - .165, r2, x, s, m2, .022, paraf=5)
CARTER = [(-.2, .33, .05), (-.215, .43, .05), (-.12, .5, .04), (.03, .5, .03), (.13, .47, .05), (.17, .38, .06), (.13, .28, .05), (.03, .245, .04), (-.12, .255, .05)]
def desloca(p, dy=0, dz=0, k=1): return [(a[0] * k + dz, (a[1] - .37) * k + .37 + dy, *a[2:]) for a in p]
def monoAgua(y=.0, x=.095, incl=.16, alt=.3, corBloco='motor', w=.125):
    """Motor de um cilindro refrigerado a água, com comando duplo"""
    carter(desloca(CARTER, y), x, corBloco); tampas(.375 + y, .05, x - .003, .088, .05, 'motor', 'motor'); tampaMotor(.36 + y, .12, .035, x + .004, -1, 'motorPreto', .02, paraf=3)
    M = cilindro((0, .475 + y, .06), incl, w, .15, alt, 3, 'motorPreto', cab='motor', cabw=w * 1.12); tubo([M @ Vector((.045, alt * .55, .06)), V(.06, .64 + y, .2), V(.08, .66 + y, .26)], .014, 'borracha', n=9)
    tubo([M @ Vector((0, alt * .8, -.06)), M @ Vector((0, alt * .86, -.15))], .026, 'borracha', n=12, suave=False); caixa(M @ Vector((0, alt * .88, -.19)), (.08, .08, .08), 'motorPreto', rot=(.1, 0, 0), bisel=.014, seg=2); return M
def protetorCarter(yb=.27, z0=-.12, z1=.22, w=.1, mat='aluminio', alto=.2):
    folha([[(-k * w * 1.05, y + .035, z), (-k * w * .8, y, z), (0, y - .006, z), (k * w * .8, y, z), (k * w * 1.05, y + .035, z)] for y, z, k in ((yb + .015, z0, .9), (yb, z0 + .06, 1), (yb, z1 - .1, 1), (yb + .03, z1, 1), (yb + alto * .6, z1 + .075, .85), (yb + alto, z1 + .105, .7))], mat, casca=.004)
def malaAlu(x, y, z, w, h, p, mat='aluminio', canto='preto', g='body'):
    caixa((x, y, z), (w, h, p), mat, g, bisel=.012, seg=2); f = np.sign(x); caixa((x, y + h * .3, z), (w + .006, .007, p + .006), 'cinza', g, bisel=.002)
    for i in LADOS:
        for j in LADOS:
            for k in LADOS: caixa((x + i * (w / 2 - .014), y + j * (h / 2 - .018), z + k * (p / 2 - .014)), (.036, .044, .036), canto, g, bisel=.008)
    if f: 
        for k in LADOS: caixa((x + f * (w / 2 + .004), y + h * .3, z + k * p * .28), (.012, .05, .034), canto, g, bisel=.004)
        for k in (-.16, 0, .16): caixa((x + f * (w / 2 + .001), y - h * .12, z + k * p), (.004, h * .5, .012), mat, g, bisel=.0015)
    else: caixa((x, y + h * .28, z - p / 2 - .004), (.06, .05, .012), canto, g, bisel=.004); caixa((x, y + h * .5 + .006, z), (.09, .014, .024), canto, g, bisel=.004)
def bagageiro(y, z0, z1, w=.09, mat='ferro', sobe=.02):
    for s in LADOS: tubo([(s * w * .8, y - .06, z0 + .02), (s * w, y, z0 - .03), (s * w, y + sobe, z1 + .06), (s * w * .6, y + sobe, z1), (0, y + sobe, z1 - .008)], .009, mat, seg=4)
    for t in (.25, .55, .85): z = z0 + (z1 - z0) * t; tubo([(-w, y + sobe * t, z), (w, y + sobe * t, z)], .007, mat, n=6, suave=False)
def bolha(est, mat='bolha', g='vidro', casca=.003):
    """Para-brisa: est = [(y, z, meia largura, curva pra trás nas pontas)]"""
    return folha([[(u * w, y - abs(u) ** 2 * w * .14, z - u * u * cv) for u in (-1, -.72, -.36, 0, .36, .72, 1)] for y, z, w, cv in est], mat, g, casca=casca)
def paralamaAlto(c, a, est, mat='cor', g='fr'): # bico de trilha: est = [(distância pra frente, altura, meia largura, queda da borda)]
    q = c.F(0, a, c.off); return folha([[(u * w, q[1] + y - abs(u) ** 2.2 * d, q[2] + z) for u in (-1, -.8, -.4, 0, .4, .8, 1)] for z, y, w, d in est], mat, g, casca=.005)
def coletores(xs, y0, z0, desce, junta, r=.018, mat='cobre', yb=.24):
    for x in xs: tubo([(x, y0, z0), (x, y0 - .035, z0 + .065), (x * .97, y0 - .16, z0 + .085), (x * .9, yb + .05, z0 + .03), (x * .55, yb, z0 - .09), (junta[0] + x * .22, junta[1], junta[2])], r, mat, n=9, seg=5); torno([(r * 1.7, 0), (r * 1.7, .008), (r * 1.2, .012)], (x, y0 + .004, z0 - .006), 'motor', n=10, eixo=(0, -.4, 1))

# ------------------------------------------------------------------ 160 de rua
def rua160(num, titulo, azul=False):
    c = Chassi(yh=.93, ang=.45, off=.036, rf=.312, r=.312, lf=.092, lr=.108, sep=.092, pivo=(.4, -.17))
    roda(c.rf, .088, 'fw', 'd5', discos=[.058], rd=.12, perfil=.074, furos=16); roda(c.r, .108, 'rw', 'd5', coroa=.092, perfil=.084); torno([(0, .0), (.068, .0), (.074, .01), (.074, .03), (.066, .036), (0, .036)], (.026, 0, 0), 'aluminio', 'rw', n=28)
    garfo(c, 're' and 'conv', re=.0165, bainha='motorPreto', tubo_='cromo'); freio(c.eixoF, .058, .12, .35, 'garfo'); paralama(c, -1.25, .72, .118, 'cor', ponta=.55, fundo=.42)
    tubo([c.eixoF + V(.075, .04, -.1), c.F(.1, c.L * .6, .0), c.F(.07, c.L * .25, .02), c.F(.1, .02, .05)], .0035, 'borracha', 'fr', n=5)
    mao, pt = guidao(c, 'alto', larg=.36, sobe=.075, recua=.13, avanco=.0); espelhos(c, x=.245, a=-.14, b=-.04, alto=.16, abre=.06); espelhosPequenos(pt)
    relogio(c, a=-.05, b=.085, w=.15, h=.08)
    # quadro: berço simples com tubos à mostra
    for s in LADOS:
        tubo([(s * .03, .88, .33), (s * .085, .8, .16), (s * .1, .72, -.08), (s * .098, .58, -.19), (s * .09, .38, -.18), (s * .085, .28, -.1)], .015, 'ferro', n=10); tubo([(s * .1, .73, -.1), (s * .1, .77, -.4), (s * .085, .8, -.74)], .012, 'ferro'); tubo([(s * .1, .56, -.19), (s * .098, .7, -.42)], .011, 'ferro')
        amortecedor((s * .118, c.r + .055, -WB + .08), (s * .112, .74, -.5), 'cor' if azul else 'ferro', r=.0265, fio=.005, voltas=8.5, corpo='ferro')
    tubo([(0, .84, .335), (0, .62, .29), (0, .4, .235), (0, .3, .19)], .018, 'ferro', n=10); tubo([(0, .9, .33), (0, .84, .1), (0, .76, -.12)], .022, 'ferro', n=10)
    balanca(c, 'tubo', 'ferro', x=.09, xp=.072); corrente(c, -.092)
    # motor: carter, tampas, cilindro com aletas, carburador e partida
    carter([(-.2, .33, .05), (-.215, .43, .05), (-.12, .5, .04), (.03, .5, .03), (.13, .47, .05), (.17, .38, .06), (.13, .28, .05), (.03, .245, .04), (-.12, .255, .05)], .082); tampaMotor(.375, .055, .082, .078, 1, 'motor', .03); tampaMotor(.37, .05, .088, .078, -1, 'motor', .03); tampaMotor(.4, -.115, .05, .078, 1, 'motorPreto', .02, paraf=4); tampaMotor(.395, -.105, .058, .078, -1, 'motor', .024, paraf=5)
    torno([(0, 0), (.03, 0), (.034, .006), (.034, .09), (.028, .1), (0, .1)], (-.05, .515, -.06), 'motorPreto', n=16)
    cilindro((0, .475, .085), .3, .128, .13, .235, 8, 'motorPreto', 'aluminio' if not azul else 'motorPreto', cab='motor')
    tubo([(0, .64, .1), (.0, .655, .03), (0, .66, -.03)], .021, 'borracha', n=10); caixa((0, .665, -.05), (.07, .075, .06), 'motor', bisel=.012, seg=2); tubo([(0, .665, -.08), (0, .68, -.16)], .028, 'borracha', n=12, suave=False)
    caixa((0, .66, -.21), (.17, .17, .16), 'preto', bisel=.03, seg=2); caixa((.0, .7, -.36), (.15, .13, .18), 'preto', bisel=.025, seg=2)
    # escapamento
    tubo([(0, .62, .2), (-.01, .585, .27), (-.05, .46, .295), (-.085, .31, .235), (-.105, .262, .08), (-.115, .262, -.1), (-.13, .285, -.24)], .0165, 'motorPreto', n=12, seg=6); torno([(.027, 0), (.027, .01), (.02, .014)], (0, .628, .186), 'aluminio', n=10, eixo=(0, -.35, 1))
    d = (-.02, .16, -1); p = (-.13, .287, -.25); ponteira('tubo', p, d, r=.05, L=.47, mat='motorPreto', oval=1.2, capa='ferro', bocal='aluminio', liga=.02); capaCano([(-.187, .335, -.33), (-.196, .362, -.46), (-.196, .385, -.6)], .034, 'esc0', 'cromo'); escapesOficina(p, d, .02)
    pedal(.315, -.02, x=.21, xm=.1, chapa_=False, tras=(.4, -.36)); chapa([(-.42, .38, .02), (-.36, .36, .02), (-.33, .42, .02), (-.36, .6, .03), (-.4, .6, .03)], .102, .11, 'aluminio', bisel=.002); chapa([(-.42, .38, .02), (-.36, .36, .02), (-.33, .42, .02), (-.36, .6, .03), (-.4, .6, .03)], -.11, -.102, 'aluminio', bisel=.002)
    ds = descanso((.09, .3, -.14), .29)
    # tanque musculoso com vinco
    tq = gaiola([S(-.14, (0, .84), (.035, .838), (.06, .82), (.07, .79), (.062, .755), (.03, .745), (0, .745)), S(-.07, (0, .895), (.05, .89), (.088, .865), (.098, .82), (.088, .765), (.04, .745), (0, .745)), S(.04, (0, .955), (.07, .948), (.122, .915), (.14, .86), (.125, .785), (.05, .75), (0, .75)), S(.16, (0, .985), (.08, .977), (.142, .94), (.165, .878), (.14, .79), (.05, .755), (0, .755)), S(.27, (0, .975), (.075, .965), (.128, .93), (.15, .87), (.122, .795), (.045, .765), (0, .765)), S(.345, (0, .935), (.045, .93), (.08, .905), (.09, .865), (.075, .82), (.035, .79), (0, .79))], 'cor', vl={2: .35, 3: .5})
    tampaTanque((0, .968, .17), (0, .995, -.08))
    # abas do tanque: placa pintada por cima, preta por baixo
    f = Forma([(-.05, .8, .118), (.1, .8, .168), (.25, .8, .192), (.36, .8, .172), (.1, .68, .128), (.25, .66, .168), (.38, .7, .165), (.3, .58, .13), (.0, .72, .115), (.2, .9, .165), (.05, .88, .145), (.42, .78, .15)])
    ab = painel([(-.02, .815, .03), (.12, .875, .06), (.27, .895, .05), (.385, .84, .03), (.43, .765, .025), (.36, .7, .03), (.2, .735, .06), (.08, .775, .05)], f, 'cor', vincos=[([(-.02, .81), (.15, .83), (.3, .82), (.42, .765)], .009, .05)], faixas=[([(.14, .765, .01), (.25, .79, .02), (.4, .745, .01), (.36, .7, .02), (.22, .728, .02)], 'cor2')] if azul else ())
    f2 = lambda z, y: f(z, y) - .018
    painel([(.06, .765, .03), (.2, .74, .04), (.36, .71, .02), (.4, .72, .01), (.35, .6, .03), (.27, .555, .02), (.22, .62, .04), (.12, .7, .04)], f2, 'preto' if not azul else 'cor2', furos=[[(.24, .66, .01), (.32, .665, .01), (.3, .62, .01)]])
    # laterais, rabeta, banco
    fl = Forma([(-.05, .7, .1), (-.2, .7, .126), (-.4, .7, .128), (-.55, .75, .122), (-.05, .55, .1), (-.25, .55, .12), (-.4, .6, .122)])
    la = painel([(-.07, .745, .02), (-.3, .765, .05), (-.44, .775, .02), (-.41, .67, .03), (-.29, .555, .03), (-.14, .54, .04), (-.09, .62, .04)], fl, 'cor2' if not azul else 'cor', vincos=[([(-.09, .7), (-.25, .69), (-.42, .74)], .007, .045)])
    fr_ = Forma([(-.4, .8, .126), (-.55, .82, .124), (-.7, .85, .1), (-.86, .885, .055), (-.4, .74, .128), (-.7, .8, .098), (-.86, .86, .05), (-.55, .77, .124)])
    ra = painel([(-.36, .79, .015), (-.62, .84, .05), (-.86, .905, .02), (-.875, .875, .02), (-.7, .79, .04), (-.5, .74, .04), (-.42, .74, .02)], fr_, 'cor', vincos=[([(-.38, .775), (-.6, .8), (-.87, .885)], .007, .035)])
    gaiola([S(-.875, (0, .9), (.03, .898), (.048, .885), (.04, .862), (0, .858)), S(-.8, (0, .888), (.05, .885), (.07, .868), (.06, .835), (0, .825)), S(-.6, (0, .84), (.07, .838), (.1, .82), (.09, .775), (0, .765)), S(-.4, (0, .8), (.08, .8), (.105, .78), (.09, .74), (0, .74))], 'preto', sub=1)
    bc = gaiola([S(-.8, (0, .905), (.055, .902), (.085, .888), (.08, .872), (0, .87)), S(-.72, (0, .915), (.08, .91), (.12, .89), (.108, .862), (0, .858)), S(-.5, (0, .885), (.09, .882), (.138, .858), (.125, .82), (0, .815)), S(-.38, (0, .855), (.09, .855), (.14, .83), (.13, .79), (0, .785)), S(-.2, (0, .835), (.08, .838), (.128, .815), (.12, .768), (0, .765)), S(-.08, (0, .85), (.05, .85), (.085, .825), (.085, .775), (0, .77)), S(-.045, (0, .85), (.03, .85), (.055, .83), (.055, .785), (0, .78))], 'banco', vl={2: .3, 3: .8})
    cola(bc, [(-.37, .845, .003), (-.365, .845, .003), (-.35, .8, .003), (-.355, .8, .003)], 'costura') if False else None
    # alça, lanterna, para-lama traseiro, placa
    for s in LADOS: tubo([(s * .085, .845, -.56), (s * .135, .875, -.66), (s * .13, .905, -.8), (s * .05, .925, -.875), (0, .927, -.885)], .012, 'ferro' if not azul else 'cinza', n=8, sec=(.75, 1.2))
    torno([(0, 0), (.036, .0), (.04, .008), (.036, .022), (.02, .028), (0, .028)], (0, .872, -.872), 'lanterna', 'luzT', n=16, eixo=(0, 0, -1)); 
    folha([[(x * k, y - abs(x) * 6 * .02, z) for x in (-.07, -.04, 0, .04, .07)] for y, z, k in ((.84, -.62, 1), (.82, -.78, 1), (.77, -.88, .95), (.68, -.945, .9), (.58, -.98, .9))], 'preto', casca=.005); placa(.7, -.985, .3)
    for s in LADOS: pisca((s * .045, .8, -.875), s, 'body', .055, tras=True); pisca(c.F(s * .1, .1, .06), s, 'fr', .04)
    if azul: # bagageiro com rede elástica
        bagageiro(.955, -.52, -.93, .1, 'ferro', .015)
        for i in range(6): t = i / 5; tubo([(-.1 + .2 * t, .974, -.5), (.1 - .2 * t if i % 2 else -.1 + .2 * t, .984, -.93)], .0032, 'vermelho', n=5, suave=False); tubo([(-.105, .976, -.52 - .4 * t), (.105, .976, -.52 - .4 * (1 - t))], .0032, 'vermelho', n=5, suave=False)
    q = farol(c, .085, .175, [(0, .088), (.045, .084), (.088, .052), (.082, -.01), (.045, -.075), (0, -.098)], .13, 'cor', lente=.84, luz=.42, dy=-.006)
    noGarfo(c, -.02, .15, [(-.06, [(0, .03), (.05, .026), (.07, -.01), (.05, -.03), (0, -.03)]), (-.02, [(0, .035), (.06, .028), (.085, -.02), (.06, -.04), (0, -.04)]), (.02, [(0, .0), (.045, -.004), (.066, -.03), (.05, -.045), (0, -.045)])], 'preto')
    nome(tq, titulo, .16, .905 - .0, .03, 'letra', gira=.02); nome(la, num, -.24, .655, .036, 'letra' if not azul else 'letra', gira=.03)
    return dict(c=c, seat=(0, .885, -.24), hand=mao, peg=(.2, .33, -.02), lean=.18, carga=(0, .9, -.72), farol=q, tras=(0, .872, -.93), descanso=ds)
@moto
def curio(): cores(cor=(0xb3121f, .16, .15), cor2=(0x15161a, .3, .1), aro=(0x15161a, .35, .4)); return rua160('160', 'CURIÓ')

@moto
def azulao(): cores(cor=(0x1b36c4, .16, .2), cor2=(0xb9bfc8, .28, .5), aro=(0x15161a, .35, .4)); return rua160('160', 'AZULÃO', True)

# ------------------------------------------------------------------ 125 clássica
@moto
def sabia():
    cores(cor=(0x1b5fae, .14, .15), cor2=(0xe9e9e6, .3, .1), aro=(0xd2d6db, .14, 1)); c = Chassi(yh=.92, ang=.46, off=.034, rf=.318, r=.314, sep=.088, pivo=(.4, -.17))
    roda(c.rf, .078, 'fw', 'fio', perfil=.066); roda(c.r, .09, 'rw', 'fio', coroa=.088, perfil=.074)
    for g in ('fw', 'rw'): torno([(0, -.036), (.07, -.036), (.078, -.028), (.078, .03), (.07, .036), (.03, .04), (0, .04)], (0, 0, 0), 'aluminio', g, n=28)
    garfo(c, 'conv', re=.0165, bainha='aluminio', mesa='aluminio', sanfona=True); paralama(c, -1.35, .95, .112, 'cor', ponta=.7, fundo=.55, hastes='cromo')
    mao, pt = guidao(c, 'alto', larg=.36, sobe=.1, recua=.15, cor='cromo'); espelhos(c, x=.245, a=-.165, b=-.05, alto=.15, abre=.05, cor='cromo'); espelhosPequenos(pt); relogio(c, a=-.05, b=.085, w=.17, h=.09, tipo='dois', gira=-.7)
    berco(c, yb=.275, x=.092, ys=.79, zs=-.76, ye=.83, esp=.012)
    for s in LADOS: amortecedor((s * .115, c.r + .05, -WB + .06), (s * .112, .76, -.52), 'cromo', r=.0265, fio=.005, voltas=9, corpo='cromo')
    balanca(c, 'tubo', 'ferro', x=.088, xp=.072); corrente(c, -.088, protetor='cromo')
    carter(CARTER, .08, 'aluminio'); tampas(.375, .05, .077, .084, .05, 'aluminio', 'aluminio'); cilindro((0, .475, .085), .26, .13, .135, .24, 9, 'motor', 'aluminio', cab='aluminio')
    tubo([(0, .65, .09), (0, .66, -.0)], .02, 'motor', n=10, suave=False); caixa((0, .655, -.04), (.07, .09, .06), 'aluminio', bisel=.012, seg=2); tubo([(0, .66, -.07), (0, .67, -.16)], .027, 'borracha', n=12, suave=False); caixa((0, .66, -.24), (.17, .2, .22), 'preto', bisel=.03, seg=2)
    tubo([(0, .62, .19), (-.01, .585, .265), (-.05, .46, .3), (-.085, .32, .24), (-.108, .262, .09), (-.118, .26, -.1), (-.13, .285, -.22)], .0175, 'cromo', n=12, seg=6); d = (-.015, .1, -1); p = (-.13, .287, -.23); ponteira('tubo', p, d, r=.042, L=.6, mat='cromo', capa='cromo', bocal='cromo'); escapesOficina(p, d, .02)
    capaCano([(-.176, .305, -.34), (-.18, .32, -.46), (-.178, .333, -.58)], .024, 'esc0', 'preto')
    pedal(.315, -.02, x=.21, xm=.1, chapa_=False, tras=(.4, -.36), mat='cromo'); 
    for s in LADOS: tubo([(s * .1, .31, -.12), (s * .11, .37, -.28), (s * .11, .4, -.36), (s * .105, .56, -.42)], .009, 'ferro')
    ds = descanso((.09, .3, -.14), .29)
    tq = tanque([(-.12, .84, .05, .8, .755), (-.06, .9, .085, .83, .752), (.05, .952, .125, .862, .752), (.17, .972, .14, .872, .76), (.27, .958, .128, .872, .775), (.335, .915, .08, .868, .8)], 'cor', vl={}); tampaTanque((0, .957, .18), r=.034, mat='cromo')
    cola(tq, [(-.05, .845, .02), (.08, .862, .03), (.22, .872, .03), (.3, .862, .01), (.22, .853, .03), (.08, .843, .03), (-.05, .834, .02)], 'cor2')
    f = Forma([(-.12, .72, .11), (-.3, .72, .132), (-.45, .73, .122), (-.12, .58, .108), (-.3, .56, .125), (-.44, .6, .118)]); la = painel([(-.1, .755, .03), (-.46, .77, .03), (-.47, .68, .06), (-.36, .56, .06), (-.18, .54, .06), (-.09, .62, .05)], f, 'cor', borda=.007)
    banco([(-.8, .885, .1, .84), (-.74, .905, .118, .825), (-.52, .888, .13, .8), (-.3, .866, .13, .785), (-.13, .862, .105, .78), (-.075, .855, .07, .785)]); 
    for z, y in ((-.36, .875), (-.44, .882), (-.52, .892), (-.6, .9)): pass
    for s in LADOS: tubo([(s * .128, .815, -.12), (s * .137, .818, -.4), (s * .125, .845, -.76), (s * .05, .86, -.81), (0, .861, -.815)], .005, 'cromo', n=6)
    for s in LADOS: tubo([(s * .1, .8, -.55), (s * .125, .87, -.68), (s * .11, .925, -.82), (0, .935, -.875)], .009, 'cromo')
    paralama(c, -1.75, .25, .125, 'cor', ponta=.85, fundo=.6, hastes=None, g='body', centro=V(0, c.r + .075, -WB), r=c.r + .05, n=11); caixa((0, .79, -.86), (.1, .05, .16), 'preto', bisel=.012)
    q = lanterna(.83, -.965, .045, .04, 'lanterna'); caixa((0, .83, -.93), (.06, .05, .06), 'cromo', bisel=.012, seg=2); placa(.68, -1.03, .25)
    for s in LADOS: pisca((s * .05, .82, -.93), s, 'body', .06, tras=True); pisca(c.F(s * .105, .1, .06), s, 'fr', .035)
    n = 9; cir = [(.086 * sin(i * pi / n), .086 * cos(i * pi / n)) for i in range(n + 1)]; cir[0] = (0, .086); cir[-1] = (0, -.086); qf = c.F(0, .1, .13)
    torno([(0, -.1), (.035, -.095), (.07, -.06), (.088, -.01), (.09, .0)], qf, 'cor', 'fr', n=28, eixo=(0, 0, 1)); torno([(.09, 0), (.095, .004), (.094, .014), (.086, .017), (.082, .008)], qf, 'cromo', 'fr', n=28, eixo=(0, 0, 1)); torno([(.083, .01), (.075, .022), (.05, .031), (0, .035)], qf, 'refletor', 'fr', n=24, eixo=(0, 0, 1)); torno([(.048, .032), (.03, .037), (0, .039)], qf, 'lente', 'luzF', n=20, eixo=(0, 0, 1))
    for s in LADOS: caixa(c.F(s * .09, .1, .07), (.012, .07, .1), 'cromo', 'fr', c.giro, .004)
    nome(tq, 'SABIÁ', .14, .9, .03); nome(la, '125', -.28, .665, .036)
    return dict(c=c, seat=(0, .89, -.24), hand=mao, peg=(.2, .33, -.02), lean=.14, carga=(0, .92, -.74), farol=qf + V(0, 0, .06), tras=q, descanso=ds)

# ------------------------------------------------------------------ popular de 110, sem tanque
@moto
def pardal():
    cores(cor=(0xd01a2a, .16, .05), cor2=(0xf0f0ee, .25, 0), aro=(0xc8ccd2, .2, 1), banco=(0x1a1b1e, .78, 0)); c = Chassi(yh=.9, ang=.47, off=.034, rf=.302, r=.302, sep=.078, pivo=(.4, -.18))
    roda(c.rf, .072, 'fw', 'fio', perfil=.062); roda(c.r, .084, 'rw', 'fio', coroa=.084, perfil=.07)
    for g in ('fw', 'rw'): torno([(0, -.034), (.062, -.034), (.07, -.026), (.07, .028), (.062, .034), (0, .036)], (0, 0, 0), 'aluminio', g, n=26)
    garfo(c, 'conv', re=.0145, bainha='motorPreto', mesa='ferro'); paralama(c, -1.4, .95, .108, 'cor', ponta=.6, fundo=.8, hastes=None)
    mao, pt = guidao(c, 'alto', larg=.345, sobe=.12, recua=.13, cor='ferro'); espelhos(c, x=.24, a=-.18, b=-.05, alto=.14, abre=.05); espelhosPequenos(pt)
    for s in LADOS: amortecedor((s * .108, c.r + .045, -WB + .06), (s * .105, .7, -.56), 'cromo', r=.025, fio=.0048, voltas=8.5, corpo='ferro'); tubo([(s * .06, .56, -.02), (s * .09, .66, -.3), (s * .085, .74, -.78)], .013, 'ferro')
    tubo([c.F(0, .08, 0), (0, .68, .27), (0, .57, .1), (0, .56, -.1), (0, .42, -.18)], .028, 'ferro', n=10); balanca(c, 'tubo', 'ferro', x=.082, xp=.066); corrente(c, -.084)
    # motor deitado
    carter(desloca([(-.2, .33, .05), (-.2, .43, .05), (-.1, .475, .04), (.04, .47, .03), (.1, .44, .04), (.1, .32, .05), (.03, .265, .04), (-.12, .265, .05)], .02), .078, 'aluminio'); tampas(.385, .0, .075, .08, .048, 'aluminio', 'aluminio'); cilindro((0, .405, .09), 1.42, .112, .118, .2, 8, 'motor', 'aluminio', cab='aluminio', vela=True)
    tubo([(0, .46, .24), (0, .52, .2), (0, .54, .1)], .017, 'motor'); caixa((0, .55, .06), (.06, .06, .06), 'motor', bisel=.01, seg=2)
    tubo([(0, .37, .26), (-.03, .31, .27), (-.085, .262, .2), (-.105, .25, .04), (-.115, .26, -.16)], .0155, 'motorPreto', n=10, seg=6); d = (-.02, .13, -1); p = (-.118, .264, -.18); ponteira('tubo', p, d, r=.044, L=.5, mat='motorPreto', capa='ferro', bocal='cromo', oval=1.12); capaCano([(-.168, .3, -.3), (-.175, .318, -.42), (-.174, .332, -.54)], .028, 'esc0', 'cromo'); escapesOficina(p, d, .02)
    pedal(.3, .03, x=.21, xm=.09, chapa_=False, tras=(.39, -.36)); 
    for s in LADOS: tubo([(s * .09, .4, -.18), (s * .1, .385, -.3), (s * .1, .39, -.36), (s * .1, .6, -.44)], .009, 'ferro')
    ds = descanso((.085, .3, -.13), .29)
    # carenagem: escudo da frente que desce e vira lateral, tampa central e rabeta
    f = Forma([(.42, .86, .04), (.36, .74, .1), (.36, .6, .12), (.26, .72, .1), (.2, .56, .118), (.05, .6, .105), (-.1, .64, .1), (-.3, .7, .12), (-.5, .76, .12), (-.75, .83, .085), (-.88, .86, .045), (.1, .7, .09), (-.3, .8, .11), (.4, .7, .1), (-.55, .68, .115)])
    pv = [(.405, .88, .02), (.44, .76, .06), (.41, .56, .05), (.33, .42, .04), (.24, .45, .05), (.17, .55, .08), (.02, .58, .08), (-.08, .55, .05), (-.24, .56, .05), (-.36, .68, .06), (-.6, .73, .06), (-.87, .845, .02), (-.875, .885, .015), (-.6, .825, .06), (-.3, .775, .06), (-.08, .74, .08), (.1, .72, .1), (.25, .78, .06), (.34, .89, .02)]
    lt = painel(pv, f, 'cor', vincos=[([(.4, .72), (.28, .62), (.1, .64), (-.2, .69), (-.55, .78), (-.86, .865)], .01, .05)], faixas=[([(.4, .6, .01), (.3, .5, .02), (.22, .55, .03), (.12, .6, .03), (.28, .64, .02), (.4, .68, .01)], 'cor2')], borda=.006)
    gaiola([S(.37, (0, .9), (.03, .898), (.05, .88), (.045, .8), (0, .79)), S(.25, (0, .8), (.06, .795), (.092, .77), (.09, .68), (0, .66)), S(.1, (0, .73), (.06, .725), (.086, .7), (.088, .6), (0, .58)), S(-.08, (0, .745), (.06, .742), (.09, .72), (.09, .6), (0, .58)), S(-.2, (0, .79), (.06, .785), (.09, .76), (.09, .65), (0, .63))], 'cor')
    folha([[(x, y - (x / .1) ** 2 * .0, z - (x / .12) ** 2 * .05) for x in (-.115, -.08, -.03, .03, .08, .115)] for y, z in ((.88, .44), (.76, .49), (.62, .475), (.5, .43))], 'cor', casca=.006); 
    gaiola([S(-.875, (0, .885), (.03, .883), (.045, .875), (.04, .85), (0, .845)), S(-.7, (0, .85), (.06, .85), (.09, .83), (.08, .8), (0, .79)), S(-.4, (0, .78), (.07, .78), (.1, .76), (.09, .7), (0, .69))], 'preto', sub=1)
    banco([(-.8, .9, .085, .86), (-.72, .912, .115, .845), (-.5, .88, .132, .81), (-.3, .845, .13, .775), (-.16, .825, .1, .755), (-.09, .81, .06, .75)])
    for s in LADOS: tubo([(s * .09, .845, -.6), (s * .13, .88, -.7), (s * .115, .915, -.84), (s * .04, .925, -.895), (0, .926, -.9)], .011, 'preto')
    q = lanterna(.862, -.895, .045, .035); rabicho([(.84, -.62, 1), (.81, -.8, 1), (.74, -.9, .95), (.64, -.96, .9), (.55, -.985, .9)], .06); placa(.69, -.995, .28)
    for s in LADOS: pisca((s * .045, .8, -.88), s, 'body', .05, tras=True)
    qf = farol(c, -.05, .12, [(0, .062), (.06, .06), (.1, .03), (.085, -.03), (.05, -.066), (0, -.076)], .13, 'cor', lente=.84, luz=.5); noGarfo(c, -.1, .06, [(-.1, [(0, .02), (.05, .018), (.08, -.0), (.07, -.04), (0, -.05)]), (-.02, [(0, .045), (.07, .04), (.12, .0), (.1, -.05), (0, -.06)]), (.05, [(0, .03), (.06, .025), (.1, -.01), (.09, -.04), (0, -.05)])], 'cor'); relogio(c, a=-.13, b=.03, w=.1, h=.06, tipo='um', gira=-.6)
    for s in LADOS: pisca(c.F(s * .1, -.05, .1), s, 'fr', .012)
    nome(lt, 'PARDAL', -.3, .722, .026, gira=-.2); nome(lt, '110', .31, .572, .034, 'cor' if False else 'letra2')
    return dict(c=c, seat=(0, .885, -.24), hand=mao, peg=(.2, .315, .03), lean=.12, carga=(0, .91, -.72), farol=qf, tras=q, descanso=ds)

# ------------------------------------------------------------------ trilha 250 e supermoto 450
def trilha(titulo, num, asfalto):
    c = Chassi(yh=1.0, ang=.45, off=.034, rf=.302 if asfalto else .352, r=.32 if asfalto else .338, sep=.1, pivo=(.44, -.16))
    if asfalto: roda(c.rf, .12, 'fw', 'fio', discos=[.068], rd=.16, onda=.03); roda(c.r, .16, 'rw', 'fio', discos=[.078], rd=.11, coroa=.1, onda=.03)
    else: roda(c.rf, .084, 'fw', 'fio', discos=[.058], rd=.13, pneu_='cravo', perfil=.082, onda=.03); roda(c.r, .11, 'rw', 'fio', discos=[.066], rd=.11, coroa=.094, pneu_='cravo', perfil=.105, onda=.03)
    garfo(c, 'inv', re=.022, bainha='motorPreto', tubo_='ouro' if asfalto else 'motorPreto', mesa='aluminio'); freio(c.eixoF, .068 if asfalto else .058, .16 if asfalto else .13, .3, 'garfo'); freio(c.eixoR, .078 if asfalto else .066, .11, 1.2, 'balanca', tam=.75)
    for s in LADOS: folha([[c.F(s * c.sep + s * x, c.L * a, c.off + b) for x, b in ((-.02, .036), (.012, .04), (.032, .018), (.032, -.016), (.018, -.03))][::s] for a in (.5, .7, .9, 1.02)], 'branco' if not asfalto else 'preto', 'garfo', casca=.003)
    paralamaAlto(c, c.L * .3, [(-.3, -.06, .04, .02), (-.18, -.012, .07, .03), (0, .022, .095, .035), (.2, .03, .1, .035), (.36, .004, .08, .025), (.5, -.045, .042, .01), (.53, -.058, .025, .004)], 'cor')
    mao, pt = guidao(c, 'cross', larg=.4, sobe=.09, recua=.07, avanco=.02, cor='aluminio', protetor='cor' if not asfalto else 'preto'); espelhos(c, x=.27, a=-.15, b=-.0, alto=.17, abre=.05); espelhosPequenos(pt); relogio(c, a=-.05, b=.09, w=.09, h=.05)
    berco(c, yb=.31, x=.085, ys=.9, zs=-.7, ye=.88, esp=.014, mat='motorPreto' if not asfalto else 'aluminio', rab=.6); balanca(c, 'caixa', 'aluminio', x=.092, xp=.076, alt=.046); corrente(c, -.095, rp=.03); amortecedor((0, .46, -.27), (0, .82, -.17), 'mola', r=.036, fio=.0075, voltas=6, corpo='ouro', reserv=(.05, .8, -.14))
    monoAgua(.03, .09, .1, .31, 'motorPreto' if asfalto else 'motor', .12); protetorCarter(.285, -.12, .19, .095, 'aluminio' if not asfalto else 'preto', .17)
    for s in LADOS: 
        caixa((s * .1, .74, .27), (.09, .24, .03), 'aluminio', rot=(-.2, 0, 0), bisel=.005)
        for i in range(8): caixa((s * .1, .645 + i * .027, .296 - i * .0055), (.088, .006, .012), 'preto', rot=(-.35, 0, 0), bisel=0)
    tubo([(0, .69, .2), (-.02, .655, .27), (-.075, .52, .285), (-.12, .42, .19), (-.135, .44, .02), (-.13, .55, -.14), (-.125, .67, -.28)], .021, 'titanio' if asfalto else 'aco', n=12, seg=7); d = (-.06, .24, -1); p = (-.128, .69, -.31); ponteira('esport', p, d, r=.05, L=.4, mat='aluminio', oval=1.15, bocal='carbono', capa='aluminio', liga=.024); escapesOficina(p, d, .024)
    capaCano([(-.168, .47, -.0), (-.166, .55, -.12), (-.165, .64, -.23)], .024, 'body', 'carbono')
    pedal(.385, -.06, x=.22, xm=.1, chapa_=False, borr=False, mat='aco'); ds = descanso((.09, .36, -.12), .35)
    # corpo estreito: tanque baixo, banco reto e abas pontudas
    tq = tanque([(-.12, .93, .05, .88, .82), (0, .965, .085, .9, .81), (.12, .995, .11, .91, .81), (.23, .995, .1, .92, .83), (.31, .965, .06, .92, .87)], 'cor', vl={}); torno([(.04, -.01), (.042, .012), (.036, .02), (.03, .022), (0, .022)], (0, .985, .17), 'preto', n=18, eixo=(0, 1, .05)); tubo([(0, 1.0, .17), (0, 1.03, .22), c.F(0, -.03, .02)], .005, 'borracha', n=6)
    bc = banco([(-.72, .985, .05, .95), (-.66, .985, .085, .935), (-.45, .965, .105, .905), (-.22, .955, .108, .885), (0, .965, .092, .89), (.1, .992, .06, .93), (.14, 1.0, .035, .96)])
    f = Forma([(-.1, .84, .1), (.1, .84, .13), (.3, .84, .18), (.42, .86, .185), (.1, .7, .13), (.28, .66, .16), (.38, .74, .18), (.0, .92, .1), (.2, .94, .13), (.3, .56, .15)])
    ab = painel([(-.1, .885, .02), (.06, .945, .06), (.22, .95, .04), (.4, .905, .03), (.47, .85, .015), (.38, .74, .05), (.33, .58, .03), (.27, .56, .02), (.22, .68, .06), (.1, .79, .05)], f, 'cor', vincos=[([(-.08, .87), (.14, .86), (.44, .85)], .012, .06)], faixas=[([(.45, .84, .01), (.24, .83, .02), (.1, .845, .01), (.2, .78, .02), (.29, .63, .02), (.34, .66, .02), (.37, .75, .02)], 'cor2')], borda=.004)
    fl = Forma([(-.05, .8, .09), (-.25, .82, .125), (-.5, .86, .12), (-.7, .93, .08), (-.1, .7, .1), (-.3, .7, .13), (-.45, .76, .128)])
    la = painel([(-.02, .87, .02), (-.3, .885, .05), (-.7, .95, .02), (-.74, .925, .02), (-.55, .82, .06), (-.38, .7, .04), (-.2, .665, .04), (-.08, .72, .05)], fl, 'cor2', vincos=[([(-.04, .8), (-.3, .8), (-.7, .93)], .006, .04)])
    paralamaT = folha([[(u * w, y - abs(u) ** 2.2 * .03, z) for u in (-1, -.8, -.4, 0, .4, .8, 1)] for y, z, w in ((.92, -.5, .07), (.935, -.66, .085), (.955, -.82, .085), (.985, -.96, .065), (.998, -1.02, .04))], 'cor', casca=.005)
    q = lanterna(.955, -.93, .035, .018); placa(.8, -.965, .3, braco=(0, .93, -.86))
    for s in LADOS: pisca((s * .03, .905, -.9), s, 'body', .05, 'led', tras=True); pisca(c.F(s * .1, .04, .07), s, 'fr', .02, 'led')
    qm = c.F(0, .06, .13); folha([[(u * w, qm[1] + y - abs(u) ** 3 * .012, qm[2] + z - u * u * cv) for u in (-1, -.85, -.45, 0, .45, .85, 1)] for y, z, w, cv in ((.165, -.075, .045, .02), (.13, -.05, .08, .035), (.05, -.012, .1, .05), (-.04, .012, .098, .055), (-.11, .008, .078, .045), (-.15, -.012, .045, .02))], 'cor2' if not asfalto else 'cor', 'fr', casca=.005, sub=2); ql = [(0, .042), (.045, .04), (.07, .01), (.055, -.03), (.03, -.045), (0, -.048)]; noGarfo(c, .1, .16, [(-.03, escala(ql, 1.25)), (.02, escala(ql, 1.25)), (.03, escala(ql, 1.1))], 'preto', ve={1: .6}); noGarfo(c, .1, .16, [(.0, escala(ql, 1)), (.034, escala(ql, 1)), (.044, escala(ql, .6))], 'refletor', sub=1); noGarfo(c, .1, .16, [(.0, escala(ql, .6)), (.046, escala(ql, .55)), (.05, escala(ql, .3))], 'lente', 'luzF', sub=1)
    nome(la, num, -.27, .77, .085, 'letra2' if not asfalto else 'letra', gira=-.08); nome(ab, titulo, .2, .895, .026, 'letra' if not asfalto else 'letra2')
    return dict(c=c, seat=(0, .975, -.2), hand=mao, peg=(.21, .4, -.06), lean=.28, carga=(0, 1.0, -.72), farol=c.F(0, .1, .26), tras=q, descanso=ds)
@moto
def carcara(): cores(cor=(0xe0481a, .2, 0), cor2=(0xf4f4f2, .26, 0), aro=(0x15161a, .3, .5), mola=(0xe0481a, .35, .1)); return trilha('CARCARÁ', '27', False)
@moto
def tucano(): cores(cor=(0xf2b21c, .18, 0), cor2=(0x15161a, .26, .05), aro=(0x15161a, .3, .5), mola=(0xf2b21c, .35, .1)); return trilha('TUCANO', '45', True)

# ------------------------------------------------------------------ motores e quadros das grandes
def multi(n, w, y=0, incl=.22, x=.125, mat='motor', coletor='cobre', junta=(-.03, .25, -.06), r=.018, alt=.27, bloco='motorPreto', zc=.055, capas=True):
    """Motor em linha de n cilindros, com água"""
    carter(desloca(CARTER, y, 0, 1.06), x, mat)
    if capas: tampas(.38 + y, .04, x - .002, .088, .055, mat, mat); tampaMotor(.36 + y, .135, .034, x + .004, -1, 'motorPreto', .02, paraf=3)
    chapa([(-.13, .235 + y, .03), (.1, .235 + y, .03), (.09, .285 + y, .02), (-.12, .285 + y, .02)], -.085, .085, 'motorPreto', bisel=.012)
    M = cilindro((0, .475 + y, zc), incl, w * 2, .16, alt, 0, bloco, cab=mat, cabw=w * 2.06, vela=False); ps = [(-w + w * 2 * (i + .5) / n) for i in range(n)]
    for px in ps: q = M @ Vector((px, alt + .012, 0)); torno([(.017, 0), (.017, .012), (.012, .016), (0, .016)], q, 'preto', n=10, eixo=tuple(M.to_3x3() @ Vector((0, 1, 0)))); tubo([M @ Vector((px, alt * .72, -.07)), M @ Vector((px, alt * .85, -.17))], .024, 'motorPreto', n=10, suave=False)
    for s_ in LADOS: # linhas de aleta e parafusos no bloco
        for k in range(3): caixa(M @ Vector((s_ * (w + .001), alt * (.16 + .13 * k), 0)), (.006, .008, .12), bloco, rot=(incl, 0, 0), bisel=.002)
        tampaMotor(*(M @ Vector((0, alt * .8, 0)))[1:], .032, w * 1.03, s_, mat, .012, paraf=3)
    q = M @ Vector((0, alt * .74, .078)); coletores(ps, q[1], q[2], 0, junta, r, coletor, yb=.23 + y); return M
def perim(c, mat='aluminio', ye=.86, x=.13, esp=.036, zs=-.72, ys=.88, sub='ferro', yb=0, xt=.075):
    """Quadro de alumínio em volta do motor"""
    yp, zp = c.pivo; h = c.F(0, c.L * .13, -.02)
    for s in LADOS:
        tubo([h + V(s * .03, 0, 0), (s * x * .8, ye - .015, .2), (s * x, ye - .12, .0), (s * x * .92, yp + .12, zp + .01), (s * x * .84, yp - .05, zp - .005)], [.8, 1.1, 1.15, 1.1, .9], mat, n=14, seg=6, sec=(.013, esp))
        chapa([(zp - .035, yp - .07, .02), (zp + .035, yp - .07, .02), (zp + .045, yp + .1, .03), (zp - .03, yp + .1, .03)], s * (x * .84 - .008), s * (x * .84 + .012), mat, bisel=.005); torno([(.024, 0), (.024, .006), (.014, .01), (0, .01)], (s * (x * .84 + .012), yp, zp), 'motorPreto', n=12, eixo=(s, 0, 0))
        tubo([(s * x * .9, ye - .12, -.04), (s * x * .85, (ye + ys) / 2 - .04, -.36), (s * xt, ys, zs)], .0125, sub); tubo([(s * x * .9, yp + .13, zp - .01), (s * x * .8, ys - .08, -.5)], .0115, sub)
def trelica(c, mat='mola', ye=.88, x=.125, ys=.9, zs=-.72, yb=0):
    """Quadro de treliça de tubos"""
    yp, zp = c.pivo; h = c.F(0, c.L * .06, -.02); h2 = c.F(0, c.L * .3, -.02)
    for s in LADOS:
        A = [h + V(s * .03, 0, 0), V(s * x * .85, ye, .16), V(s * x, ye - .08, -.06), V(s * x * .9, yp + .13, zp)]; B = [h2 + V(s * .03, 0, 0), V(s * x * .95, ye - .16, .17), V(s * x * 1.02, ye - .27, .0), V(s * x * .9, yp + .05, zp)]
        tubo(A, .0145, mat, n=9); tubo(B, .0145, mat, n=9)
        for a, b in ((A[0] * .5 + A[1] * .5, B[1]), (B[1], A[1] * .45 + A[2] * .55), (A[1] * .3 + A[2] * .7, B[2])): tubo([a, b], .011, mat, n=8, suave=False)
        tubo([A[2], (s * x * .85, (ye + ys) / 2 - .03, -.36), (s * .07, ys, zs)], .0125, 'ferro'); tubo([(s * x * .9, yp + .14, zp), (s * x * .8, ys - .08, -.5)], .0115, 'ferro'); chapa([(zp - .035, yp - .07, .02), (zp + .035, yp - .07, .02), (zp + .04, yp + .13, .03), (zp - .03, yp + .13, .03)], s * (x * .84 - .008), s * (x * .84 + .012), 'motorPreto', bisel=.005)
def miolo(y0=.6, y1=.84, x=.095, z0=-.42, z1=.1): # caixa de ar e bateria: fecha o meio da moto
    chapa([(z0, y1 - .06, .04), (z0 + .1, y0 + .06, .06), (-.14, y0, .05), (z1 - .04, y0 + .06, .05), (z1, y1, .04), (z0 + .05, y1, .04)], -x, x, 'preto', bisel=.012, seg=2)
def protetorMotor(mat='ferro', x=.23, y0=.34, y1=.78):
    for s in LADOS:
        tubo([(s * .1, y0, .03), (s * x * .85, y0 + .02, .12), (s * x, (y0 + y1) / 2 - .02, .24), (s * x * .9, y1 - .03, .28), (s * .13, y1, .22)], .0125, mat, n=10, seg=6); tubo([(s * x * .97, (y0 + y1) / 2 + .06, .265), (s * .13, (y0 + y1) / 2 + .1, .3)], .011, mat, n=8, suave=False); tubo([(s * x * .9, y0 + .06, .16), (s * .11, y0 - .02, .19)], .011, mat, n=8, suave=False)

# ------------------------------------------------------------------ 300 alta com bico, simples e com malas
def alta300(titulo, malas):
    c = Chassi(yh=1.0, ang=.45, off=.035, rf=.345, r=.33, sep=.096, pivo=(.42, -.17)); roda(c.rf, .092, 'fw', 'fio', discos=[.06], rd=.13, pneu_='misto', perfil=.08); roda(c.r, .122, 'rw', 'fio', discos=[.07], rd=.11, coroa=.094, pneu_='misto', perfil=.095)
    garfo(c, 'conv', re=.0205, bainha='motorPreto', mesa='motorPreto', sanfona=True); freio(c.eixoF, .06, .13, .35, 'garfo'); freio(c.eixoR, .07, .11, 1.2, 'balanca', tam=.75)
    paralamaAlto(c, c.L * .31, [(-.28, -.07, .045, .02), (-.16, -.015, .075, .03), (0, .02, .1, .035), (.18, .018, .095, .035), (.32, -.02, .065, .025), (.42, -.065, .03, .008)], 'cor')
    mao, pt = guidao(c, 'alto', larg=.4, sobe=.09, recua=.1, avanco=.01, protetor='preto' if malas else None); espelhos(c, x=.26, a=-.155, b=-.02, alto=.17, abre=.055); espelhosPequenos(pt); relogio(c, a=-.07, b=.1, w=.14, h=.075)
    berco(c, yb=.29, x=.092, ys=.87, zs=-.74, ye=.86, esp=.014); balanca(c, 'caixa', 'aluminio', x=.094, xp=.078, alt=.042); corrente(c, -.095); amortecedor((0, .45, -.28), (0, .8, -.18), 'mola', r=.035, fio=.0072, voltas=6)
    carter(desloca(CARTER, .02), .086, 'motorPreto'); tampas(.395, .05, .082, .088, .052, 'motor', 'motorPreto'); cilindro((0, .495, .07), .2, .136, .145, .29, 9, 'motorPreto', 'motorPreto', cab='motor'); protetorCarter(.262, -.1, .19, .09, 'motorPreto', .15); caixa((0, .68, -.08), (.075, .09, .07), 'motor', bisel=.014, seg=2); tubo([(0, .69, .06), (0, .69, -.05)], .022, 'borracha', suave=False); miolo(.58, .84, .085, -.4, -.12)
    tubo([(0, .69, .19), (-.015, .655, .265), (-.07, .52, .3), (-.105, .37, .23), (-.118, .33, .06), (-.125, .37, -.13), (-.132, .52, -.28)], .0195, 'aco', n=12, seg=7); d = (-.05, .4, -1); p = (-.138, .555, -.315); ponteira('tubo', p, d, r=.054, L=.46, mat='motorPreto', oval=1.1, bocal='aluminio', liga=.022); capaCano([(-.196, .645, -.42), (-.205, .7, -.55), (-.206, .74, -.65)], .036, 'esc0', 'aluminio'); escapesOficina(p, d, .022)
    pedal(.35, -.04, x=.215, xm=.1, tras=(.45, -.36)); ds = descanso((.09, .34, -.13), .33)
    tq = tanque([(-.12, .925, .055, .885, .82), (-.04, .975, .095, .9, .81), (.08, 1.025, .135, .925, .81), (.2, 1.045, .145, .94, .82), (.3, 1.02, .115, .94, .85), (.36, .98, .06, .93, .88)], 'cor'); tampaTanque((0, 1.03, .19))
    f = Forma([(-.1, .85, .11), (.1, .87, .165), (.3, .87, .2), (.44, .87, .185), (.1, .74, .135), (.28, .7, .165), (.4, .74, .175), (.05, .95, .13), (.25, .97, .165), (.3, .58, .14)])
    ab = painel([(-.1, .885, .02), (.04, .955, .06), (.2, .985, .05), (.36, .95, .03), (.485, .87, .012), (.42, .77, .04), (.33, .72, .04), (.24, .74, .05), (.1, .8, .05)], f, 'cor', vincos=[([(-.08, .875), (.15, .885), (.46, .87)], .013, .055)], borda=.005)
    painel([(.12, .79, .02), (.26, .735, .03), (.37, .735, .02), (.43, .78, .01), (.41, .69, .03), (.33, .56, .03), (.27, .55, .02), (.23, .67, .04)], lambda z, y: f(z, y) - .014, 'cor2', furos=[[(.27, .69, .01), (.36, .7, .01), (.33, .63, .01)]])
    fl = Forma([(-.05, .8, .09), (-.25, .82, .122), (-.5, .86, .125), (-.72, .91, .09), (-.1, .7, .095), (-.3, .68, .124), (-.45, .75, .13)]); la = painel([(-.05, .84, .02), (-.3, .86, .05), (-.5, .885, .02), (-.44, .77, .04), (-.33, .66, .04), (-.18, .63, .04), (-.09, .7, .05)], fl, 'cor2', vincos=[([(-.07, .77), (-.25, .77), (-.47, .86)], .008, .045)])
    ra = painel([(-.36, .885, .015), (-.6, .92, .05), (-.86, .985, .015), (-.875, .955, .015), (-.68, .87, .05), (-.47, .815, .03)], Forma([(-.38, .87, .124), (-.6, .9, .118), (-.86, .97, .055), (-.45, .82, .13), (-.7, .88, .1)]), 'cor', vincos=[([(-.38, .86), (-.6, .885), (-.87, .968)], .007, .03)])
    gaiola([S(-.88, (0, .975), (.03, .973), (.05, .965), (.04, .94), (0, .935)), S(-.65, (0, .93), (.07, .928), (.1, .91), (.085, .87), (0, .86)), S(-.38, (0, .87), (.08, .87), (.11, .85), (.09, .81), (0, .8))], 'preto', sub=1)
    banco([(-.84, .995, .07, .955), (-.76, 1.01, .11, .945), (-.52, .99, .13, .905), (-.42, .955, .135, .885), (-.24, .93, .13, .86), (-.1, .935, .095, .855), (-.05, .945, .06, .87)])
    bagageiro(1.0, -.6, -.98, .105, 'ferro', .025); q = lanterna(.94, -.885, .045, .03); rabicho([(.9, -.66, 1), (.88, -.84, 1), (.82, -.94, .95), (.72, -1.0, .9), (.62, -1.03, .9)]); placa(.75, -1.045, .28)
    for s in LADOS: pisca((s * .045, .87, -.89), s, 'body', .055, tras=True); pisca(c.F(s * .1, .08, .05), s, 'fr', .035)
    ct = [(0, .078), (.06, .076), (.108, .048), (.088, -.03), (.045, -.084), (0, -.088)]; qf = farol(c, .1, .17, ct, .13, 'cor', lente=.86, luz=.45, canto={1: .3, 2: .6, 4: .4}); b1 = c.F(0, -.02, .165); folha([[(u * w, b1[1] + y - abs(u) ** 2.5 * w * .2, b1[2] + z - u * u * cv) for u in (-1, -.8, -.4, 0, .4, .8, 1)] for y, z, w, cv in ((-.045, .03, .112, .05), (-.0, .015, .118, .055), (.05, -.02, .1, .045), (.085, -.055, .065, .025))], 'cor' if not malas else 'cor2', 'fr', casca=.006)
    nome(ab, titulo, .2, .925, .028); nome(la, '300', -.27, .765, .036)
    if malas:
        b0 = c.F(0, -.1, .16); folha([[(u * w, b0[1] + y - abs(u) ** 2 * w * .16, b0[2] + z - u * u * cv) for u in (-1, -.7, -.35, 0, .35, .7, 1)] for y, z, w, cv in ((-.02, .04, .1, .05), (.06, .0, .125, .06), (.15, -.05, .12, .06), (.235, -.1, .085, .045))], 'bolha', 'vidroF', casca=.003)
        for s in LADOS: malaAlu(s * .3, .7, -.6, .2, .3, .38); tubo([(s * .1, .9, -.4), (s * .195, .84, -.44), (s * .195, .56, -.46), (s * .195, .56, -.76), (s * .195, .84, -.8), (s * .1, .96, -.82)], .009, 'ferro', n=8)
        malaAlu(0, 1.17, -.82, .4, .26, .3)
        # estepe amarrado no topo
        torno([(.2 + .045 * cos(a), .045 * sin(a)) for a in np.linspace(pi, -pi, 11)], (0, 1.345, -.82), 'borracha', n=28, eixo=(0, 1, 0))
        for z in (-.12, .12): tubo([(-.2, 1.24, -.82 + z), (-.17, 1.39, -.82 + z), (0, 1.396, -.82 + z), (.17, 1.39, -.82 + z), (.2, 1.24, -.82 + z)], .006, 'vermelho', n=6, seg=3, sec=(2, .5))
    return dict(c=c, seat=(0, .945, -.24), hand=mao, peg=(.205, .368, -.04), lean=.2, carga=(0, 1.03, -.76) if not malas else (0, 1.39, -.82), farol=qf, tras=q, descanso=ds)
@moto
def siriema(): cores(cor=(0xcf141e, .16, .05), cor2=(0x17181c, .4, .05), aro=(0x2a2c31, .3, .6), banco=(0x8e1720, .72, 0)); return alta300('SIRIEMA', False)
@moto
def jaburu(): cores(cor=(0xc21326, .16, .1), cor2=(0xb9bfc8, .3, .5), aro=(0x15161a, .3, .5)); return alta300('JABURU', True)

# ------------------------------------------------------------------ 660 de um cilindro
@moto
def garca():
    cores(cor=(0xf1f1ef, .15, 0), cor2=(0x1a1b1f, .3, .1), aro=(0x15161a, .3, .5), mola=(0xd8b020, .35, .1)); c = Chassi(yh=1.01, ang=.45, off=.036, rf=.345, r=.335, sep=.1, pivo=(.42, -.16)); roda(c.rf, .098, 'fw', 'fio', discos=[.066], rd=.15, pneu_='misto', perfil=.084); roda(c.r, .142, 'rw', 'fio', discos=[.08], rd=.12, coroa=.105, pneu_='misto', perfil=.1)
    garfo(c, 'conv', re=.022, bainha='motorPreto'); freio(c.eixoF, .066, .15, .35, 'garfo'); freio(c.eixoR, .08, .12, 1.2, 'balanca', tam=.8); paralamaAlto(c, c.L * .31, [(-.28, -.07, .05, .02), (-.16, -.015, .08, .03), (0, .02, .105, .035), (.2, .022, .1, .035), (.36, -.015, .07, .025), (.47, -.06, .035, .008)], 'cor')
    mao, pt = guidao(c, 'alto', larg=.41, sobe=.09, recua=.1, avanco=.01); espelhos(c, x=.27, a=-.155, b=-.02, alto=.17, abre=.055); espelhosPequenos(pt); relogio(c, a=-.07, b=.1, w=.13, h=.08); berco(c, yb=.285, x=.1, ys=.88, zs=-.74, ye=.87, esp=.016); balanca(c, 'caixa', 'aluminio', x=.108, xp=.088, alt=.052); corrente(c, -.106); amortecedor((0, .45, -.28), (0, .82, -.17), 'mola', r=.038, fio=.008, voltas=6)
    monoAgua(.02, .102, .16, .33, 'motor', .15); radiador(.68, .335, .26, .24, -.2); protetorCarter(.27, -.12, .2, .1, 'aluminio', .17); miolo(.58, .85, .095, -.4, -.12)
    for s in LADOS:
        tubo([(s * .035, .72, .19), (s * .04, .67, .275), (s * .06, .5, .3), (s * .085, .35, .22), (s * .115, .315, .04), (s * .125, .38, -.16), (s * .13, .6, -.32)], .019, 'aco', n=11, seg=7)
    d = (.02, .36, -1); pe = [(s * .137, .665, -.365) for s in LADOS]
    for s, p in zip(LADOS, pe):
        dd = (s * .05, .36, -1); ponteira('tubo', p, dd, r=.05, L=.47, mat='aluminio', oval=1.25, bocal='motorPreto', liga=.021); capaCano([(s * .192, .74, -.46), (s * .203, .785, -.58), (s * .208, .815, -.68)], .034, 'esc0', 'motorPreto'); escapesOficina(p, dd, .021)
    pedal(.35, -.05, x=.22, xm=.11, tras=(.46, -.36)); ds = descanso((.1, .34, -.12), .33)
    tq = tanque([(-.12, .93, .06, .885, .82), (-.04, .985, .1, .905, .81), (.08, 1.035, .14, .93, .81), (.2, 1.055, .155, .945, .82), (.3, 1.035, .13, .945, .85), (.37, .99, .07, .935, .88)], 'cor'); tampaTanque((0, 1.04, .19))
    f = Forma([(-.1, .85, .11), (.1, .87, .17), (.3, .87, .21), (.44, .87, .195), (.1, .74, .14), (.28, .7, .175), (.4, .74, .18), (.05, .95, .14), (.25, .97, .175), (.3, .56, .15)])
    ab = painel([(-.08, .88, .02), (.05, .95, .06), (.22, .985, .05), (.4, .965, .03), (.49, .895, .02), (.46, .77, .05), (.4, .62, .04), (.33, .56, .02), (.27, .62, .04), (.2, .74, .06), (.07, .8, .05)], f, 'cor', vincos=[([(-.06, .87), (.18, .87), (.47, .86)], .013, .055), ([(.12, .8), (.3, .75), (.42, .72)], .009, .04)], faixas=[([(.44, .74, .01), (.3, .72, .02), (.22, .73, .01), (.29, .62, .02), (.34, .575, .01), (.4, .63, .02)], 'cor2')], borda=.005)
    fl = Forma([(-.05, .8, .095), (-.25, .82, .125), (-.5, .87, .13), (-.75, .93, .09), (-.1, .7, .1), (-.3, .7, .128), (-.45, .78, .134)]); la = painel([(-.05, .85, .02), (-.35, .885, .05), (-.68, .95, .04), (-.88, 1.0, .015), (-.885, .965, .015), (-.62, .87, .05), (-.4, .74, .05), (-.2, .66, .04), (-.09, .71, .05)], fl, 'cor', vincos=[([(-.07, .79), (-.3, .8), (-.6, .89), (-.87, .98)], .008, .045)], faixas=[([(-.1, .76, .02), (-.28, .77, .02), (-.42, .81, .01), (-.36, .74, .02), (-.2, .685, .02), (-.12, .71, .02)], 'cor2')])
    gaiola([S(-.9, (0, .99), (.03, .988), (.05, .98), (.04, .955), (0, .95)), S(-.65, (0, .94), (.07, .938), (.1, .92), (.085, .88), (0, .87)), S(-.38, (0, .88), (.08, .88), (.11, .86), (.09, .82), (0, .81))], 'preto', sub=1); banco([(-.84, 1.005, .07, .965), (-.76, 1.02, .115, .955), (-.5, .995, .135, .91), (-.4, .96, .14, .89), (-.24, .94, .135, .865), (-.1, .945, .1, .86), (-.05, .955, .065, .875)])
    bagageiro(1.01, -.6, -.98, .11, 'ferro', .025); malaAlu(0, 1.18, -.83, .38, .26, .32, 'preto', 'cinza'); q = lanterna(.955, -.905, .05, .03); rabicho([(.91, -.68, 1), (.89, -.86, 1), (.83, -.96, .95), (.73, -1.02, .9), (.63, -1.05, .9)]); placa(.76, -1.065, .28)
    for s in LADOS: pisca((s * .05, .885, -.91), s, 'body', .055, tras=True); pisca(c.F(s * .1, .09, .06), s, 'fr', .04)
    ct = [(0, .1), (.065, .098), (.115, .06), (.092, -.03), (.045, -.1), (0, -.104)]; qf = farol(c, .1, .175, ct, .13, 'cor', lente=.84, luz=.42, dy=.01, canto={1: .3, 2: .6, 4: .4}); b0 = c.F(0, -.03, .16)
    folha([[(u * w, b0[1] + y - abs(u) ** 2 * w * .16, b0[2] + z - u * u * cv) for u in (-1, -.7, -.35, 0, .35, .7, 1)] for y, z, w, cv in ((-.02, .035, .1, .05), (.05, .005, .115, .06), (.13, -.04, .105, .055), (.19, -.075, .07, .04))], 'bolha', 'vidroF', casca=.003)
    nome(ab, 'GARÇA', .22, .925, .032, 'letra2'); nome(la, '660', -.3, .855, .03, 'letra2', gira=-.08)
    return dict(c=c, seat=(0, .955, -.24), hand=mao, peg=(.21, .368, -.05), lean=.24, carga=(0, 1.33, -.83), farol=qf, tras=q, descanso=ds)

# ------------------------------------------------------------------ naked de quatro cilindros
@moto
def harpia():
    cores(cor=(0x15834c, .14, .3), cor2=(0x15161a, .3, .1), aro=(0x15161a, .3, .4)); c = Chassi(yh=.93, ang=.43, off=.032, rf=.302, r=.32, sep=.104, pivo=(.42, -.18)); roda(c.rf, .12, 'fw', 'd5', discos=[-.068, .068], rd=.155, cor='aro', filete='cor'); roda(c.r, .18, 'rw', 'd5', discos=[.092], rd=.115, coroa=.118, filete='cor')
    garfo(c, 'inv', re=.0215, bainha='motorPreto', tubo_='ouro', mesa='motorPreto'); 
    for s in LADOS: freio(c.eixoF, s * .068, .155, .3, 'garfo', 'motorPreto', s)
    freio(c.eixoR, .092, .115, 1.2, 'balanca', tam=.75); paralama(c, -.95, .5, .135, 'cor', ponta=.55, fundo=.34); mao, pt = guidao(c, 'alto', larg=.375, sobe=.05, recua=.09, avanco=.01); espelhos(c, x=.25, a=-.12, b=-.02, alto=.15, abre=.07); espelhosPequenos(pt); relogio(c, a=-.05, b=.09, w=.14, h=.075)
    perim(c, 'motorPreto', ye=.84, x=.135, zs=-.62, ys=.86); balanca(c, 'caixa', 'motorPreto', x=.122, xp=.094, alt=.056); corrente(c, -.122); amortecedor((0, .46, -.3), (0, .78, -.2), 'mola', r=.038, fio=.008, voltas=5.5); multi(4, .17, .01, .3, .13, 'motor', 'cobre'); radiador(.62, .345, .34, .26, -.2); miolo(.62, .82, .095, -.36, -.08)
    tubo([(-.03, .26, -.06), (-.06, .255, -.14), (-.12, .28, -.2), (-.145, .31, -.25)], .028, 'aco', n=12); caixa((-.02, .25, -.13), (.2, .07, .16), 'motorPreto', bisel=.02, seg=2); d = (-.12, .22, -1); p = (-.15, .315, -.25); ponteira('esport', p, d, r=.052, L=.3, mat='aluminio', oval=1.3, bocal='carbono', capa='motorPreto', liga=.028); escapesOficina(p, d, .028)
    pedal(.4, -.17, x=.215, xm=.118, tras=(.56, -.46)); ds = descanso((.1, .33, -.13), .32)
    tq = tanque([(-.14, .83, .065, .79, .73), (-.06, .89, .1, .82, .73), (.05, .96, .155, .87, .75), (.17, .995, .185, .89, .77), (.27, .985, .165, .885, .79), (.345, .94, .1, .87, .81)], 'cor', vl={2: .5, 3: .6}); tampaTanque((0, .98, .17), (0, .995, -.06))
    f = Forma([(-.02, .82, .13), (.15, .82, .185), (.32, .83, .205), (.45, .8, .17), (.1, .72, .15), (.28, .68, .185), (.38, .7, .18), (.1, .9, .165), (.3, .9, .175), (.3, .56, .16)]); ab = painel([(.02, .83, .02), (.16, .87, .05), (.34, .9, .03), (.46, .82, .015), (.4, .71, .04), (.33, .6, .03), (.28, .585, .02), (.24, .69, .05), (.12, .76, .04)], f, 'cor2', vincos=[([(.04, .82), (.2, .8), (.44, .8)], .012, .05)], faixas=[([(.44, .815, .01), (.34, .88, .02), (.18, .855, .02), (.27, .815, .02)], 'cor')], borda=.005)
    fl = Forma([(-.2, .78, .12), (-.4, .82, .125), (-.6, .89, .095), (-.8, .96, .045), (-.3, .72, .12), (-.5, .8, .12)]); ra = painel([(-.24, .79, .02), (-.42, .845, .04), (-.62, .925, .04), (-.83, 1.0, .012), (-.84, .97, .012), (-.62, .84, .05), (-.4, .755, .04)], fl, 'cor', vincos=[([(-.26, .78), (-.5, .83), (-.83, .985)], .009, .035)])
    painel([(-.1, .78, .02), (-.28, .775, .02), (-.36, .75, .02), (-.27, .66, .03), (-.17, .64, .03)], Forma([(-.1, .75, .108), (-.3, .75, .12), (-.2, .65, .11), (-.3, .68, .115)]), 'preto'); gaiola([S(-.85, (0, .995), (.02, .993), (.035, .985), (.03, .965), (0, .96)), S(-.62, (0, .92), (.05, .918), (.08, .9), (.07, .85), (0, .84)), S(-.35, (0, .82), (.08, .82), (.105, .8), (.09, .75), (0, .74))], 'preto', sub=1)
    banco([(-.43, .885, .11, .8), (-.4, .865, .13, .79), (-.27, .835, .14, .765), (-.12, .84, .095, .76), (-.07, .85, .06, .77)]); banco([(-.72, .985, .04, .95), (-.66, .985, .07, .925), (-.5, .935, .095, .86), (-.42, .905, .085, .84)])
    q = lanterna(.975, -.85, .035, .014); placa(.78, -.94, .32, braco=(0, .94, -.74))
    for s in LADOS: pisca((s * .035, .86, -.86), s, 'body', .035, 'led', tras=True); pisca(c.F(s * .11, .12, .05), s, 'fr', .02, 'led')
    ct = [(0, .075), (.06, .07), (.115, .045), (.1, -.02), (.05, -.08), (0, -.095)]; qf = farol(c, .09, .16, ct, .12, 'cor', lente=.88, luz=.4, dy=.012, canto={2: .6, 4: .4}); noGarfo(c, .03, .17, [(-.08, [(0, .03), (.05, .025), (.08, -.01), (.06, -.03), (0, -.03)]), (.0, [(0, .025), (.055, .02), (.088, -.01), (.06, -.03), (0, -.03)]), (.03, [(0, -.005), (.045, -.008), (.07, -.02), (.05, -.034), (0, -.034)])], 'brilho')
    chapa([(.24, .33, .03), (.16, .225, .03), (-.1, .215, .03), (-.13, .25, .02), (.1, .275, .04), (.2, .36, .03)], -.12, .12, 'cor', bisel=.02, seg=2); nome(tq, 'HARPIA', .12, .915, .034, gira=.04)
    return dict(c=c, seat=(0, .885, -.27), hand=mao, peg=(.215, .418, -.17), lean=.42, carga=(0, .99, -.62), farol=qf, tras=q, descanso=ds)

# ------------------------------------------------------------------ as grandes: tronco comum
def bico(est, mat='cor', casca=.006, **k): # aba por cima da roda, presa na carenagem: (z, y, meia largura, queda da borda)
    return folha([[(u * w, y - abs(u) ** 2.2 * d, z) for u in (-1, -.8, -.4, 0, .4, .8, 1)] for z, y, w, d in est], mat, 'body', casca=casca, **k)
def nariz(est, mat, vl=None, **k): return gaiola([G(*e) for e in est], mat, vl=vl or {3: .6}, **k)
def grande(c, raioR, larg, pneuR, disc, quadro, mot, cano, banc, gar='ouro', bain='motorPreto', filete=None, prot=None, larguraG=.42, sobe=.08, mono=False, corr=True, mola_='mola', pedaly=.37, rab=.9, quadroMat='motorPreto', fend='cor', bal='caixa', reta='cromo', pinca='motorPreto'):
    """Rodas, garfo, quadro, motor, escape, banco e pedais das motos grandes"""
    lf, lr = larg; pf = .084 if pneuR != 'rua' else None; roda(c.rf, lf, 'fw', raioR, discos=[-.07, .07], rd=disc, pneu_=pneuR, perfil=pf, filete=filete); roda(c.r, lr, 'rw', raioR, discos=[.088] if not mono else [-.07], rd=.12, coroa=.118 if corr else 0, pneu_=pneuR, perfil=.1 if pf else None, filete=filete)
    garfo(c, 'inv', re=.0225, bainha=bain, tubo_=gar)
    for s in LADOS: freio(c.eixoF, s * .07, disc, .3, 'garfo', pinca, s)
    if fend: paralama(c, -1.05, .55, lf * 1.22, fend, ponta=.55, fundo=.36)
    mao, pt = guidao(c, 'alto', larg=larguraG, sobe=sobe, recua=.1, avanco=.015, protetor=prot); espelhos(c, x=.27, a=-.06 - sobe, b=-.01, alto=.16, abre=.07); espelhosPequenos(pt); relogio(c, a=-.05, b=.1, w=.17, h=.1)
    quadro(); balanca(c, bal, 'motorPreto' if quadroMat != 'aluminio' else 'aluminio', x=.12, xp=.094, alt=.058, mono=mono)
    if corr: corrente(c, -.12)
    amortecedor((0, .47, -.3), (0, .82, -.19), mola_, r=.04, fio=.0085, voltas=5.5, reserv=(.07, .8, -.16)); freio(c.eixoR, .088 if not mono else -.07, .12, 1.2, 'balanca', tam=.8, s=1 if not mono else -1); mot(); 
    if cano: p, d, kw = cano; ponteira(p=p, dir_=d, **kw); escapesOficina(p, d, .028)
    pedal(pedaly, -.1, x=.22, xm=.118, tras=(.5, -.42)); banco(banc); return mao, pt, descanso((.1, .33, -.12), .32)
def caudaGrande(y, z, py=.74, rack=True, larg=.11, mat='ferro'):
    gaiola([S(z + .02, (0, y + .03), (.035, y + .028), (.055, y + .018), (.045, y - .01), (0, y - .015)), S(-.66, (0, y - .02), (.07, y - .022), (.1, y - .04), (.085, y - .085), (0, y - .1)), S(-.38, (0, .87), (.085, .87), (.115, .85), (.095, .8), (0, .79))], 'preto', sub=1)
    if rack: bagageiro(y + .055, -.6, z - .1, larg, mat, .02)
    rabicho([(y - .05, -.68, 1), (y - .07, z + .02, 1), (y - .13, z - .07, .95), (y - .23, z - .12, .9), (y - .32, z - .145, .9)], .075); placa(py, z - .16, .28); q = lanterna(y + .008, z, .06, .024)
    for s in LADOS: pisca((s * .05, y - .06, z - .0), s, 'body', .05, 'led', tras=True)
    return q
def retoPara(y, zc, x=-.03): tubo([(x, .24, -.06), (x - .04, .245, -.14), (-.14, .3, -.23), (-.165, y, zc)], .029, 'aco', n=12, seg=6); caixa((x + .01, .24, -.11), (.2, .07, .14), 'motorPreto', bisel=.02, seg=2)

# ------------------------------------------------------------------ esportiva de viagem, três cilindros
@moto
def cardeal():
    cores(cor=(0xc4121f, .13, .25), cor2=(0x17181c, .3, .1), aro=(0x15161a, .3, .4), bolha=(0x3a4450, .05, .1)); c = Chassi(yh=.97, ang=.43, off=.034, rf=.302, r=.322, sep=.106, pivo=(.42, -.18)); p = (-.17, .36, -.27); d = (-.07, .42, -1)
    mao, pt, ds = grande(c, 'd5', (.122, .182), 'rua', .158, lambda: perim(c, 'motorPreto', ye=.88, x=.138, zs=-.7, ys=.92), lambda: (multi(3, .15, .01, .28, .13, 'motor', 'aco'), radiador(.64, .35, .32, .28, -.2), miolo(.6, .86, .1, -.4, -.08)), (p, d, dict(kind='esport', r=.056, L=.34, mat='motorPreto', oval=1.3, bocal='aluminio', capa='ferro', liga=.029)),
        [(-.84, 1.03, .06, .99), (-.76, 1.035, .11, .975), (-.5, .995, .13, .92), (-.42, .945, .14, .88), (-.26, .92, .145, .85), (-.12, .925, .1, .84), (-.07, .935, .065, .85)], filete='cor', larguraG=.4, sobe=.075); retoPara(.36, -.27)
    tq = tanque([(-.13, .91, .065, .865, .8), (-.05, .97, .105, .89, .8), (.07, 1.035, .16, .925, .8), (.2, 1.06, .18, .94, .82), (.3, 1.045, .15, .94, .85), (.37, 1.0, .09, .935, .88)], 'cor', vl={2: .5, 3: .6}); tampaTanque((0, 1.044, .2))
    f = Forma([(-.05, .86, .12), (.1, .86, .18), (.3, .86, .22), (.5, .88, .195), (.66, .9, .13), (.1, .74, .15), (.3, .68, .2), (.48, .74, .19), (.25, .95, .2), (.5, .97, .17), (.36, .5, .17), (.62, .82, .13)])
    painel([(.02, .87, .02), (.14, .82, .05), (.26, .7, .05), (.32, .52, .03), (.4, .5, .02), (.47, .62, .05), (.55, .74, .04), (.6, .84, .03), (.42, .92, .05), (.2, .92, .05)], lambda z, y: f(z, y) - .016, 'cor2', furos=[[(.36, .72, .015), (.46, .755, .015), (.42, .66, .015)], [(.355, .64, .012), (.42, .62, .012), (.385, .56, .012)]])
    ab = painel([(-.03, .885, .02), (.1, .95, .05), (.28, 1.0, .05), (.46, 1.0, .03), (.6, .955, .03), (.67, .895, .015), (.52, .85, .05), (.36, .77, .05), (.26, .745, .03), (.16, .8, .06)], f, 'cor', vincos=[([(0, .885), (.25, .875), (.5, .9), (.66, .905)], .014, .055)], borda=.005)
    nariz([(.34, 1.0, .15, .94, .86), (.5, 1.015, .165, .93, .85), (.64, .985, .13, .915, .845), (.75, .94, .075, .9, .855), (.8, .905, .03, .89, .868)], lambda i, j: 'cor' if j in (0, 1, 2) and i > 0 else 'brilho', vl={3: .8, 1: .3})
    for s in LADOS: tubo([(s * .035, .888, .792), (s * .085, .9, .742), (s * .135, .922, .65), (s * .155, .94, .57)], [.6, 1, 1, .5], 'led', 'luzFb', n=6, seg=4, sec=(.006, .009)); torno([(.024, -.02), (.026, 0), (.02, .006), (0, .008)], (s * .045, .862, .755), 'refletor', n=14, eixo=(0, 0, 1)); torno([(.015, .005), (0, .0095)], (s * .045, .862, .755), 'lente', 'luzFb', n=12, eixo=(0, 0, 1)); pisca((s * .185, .86, .52), s, 'body', .01, 'led')
    bolha([(.985, .63, .115, .06), (1.06, .54, .15, .085), (1.16, .455, .155, .085), (1.255, .395, .13, .06), (1.3, .37, .095, .035)]); gaiola([S(.34, (0, 1.04), (.1, 1.03), (.14, 1.0), (.1, .96), (0, .95)), S(.55, (0, 1.03), (.09, 1.02), (.125, .99), (.1, .95), (0, .94))], 'preto', sub=1)
    fl = Forma([(-.08, .84, .11), (-.3, .85, .13), (-.55, .92, .13), (-.85, 1.0, .06), (-.15, .74, .11), (-.35, .76, .13), (-.6, .87, .125)]); la = painel([(-.1, .87, .02), (-.36, .885, .05), (-.6, .97, .05), (-.86, 1.02, .015), (-.87, .985, .015), (-.62, .89, .05), (-.4, .78, .05), (-.24, .71, .03), (-.14, .74, .04)], fl, 'cor', vincos=[([(-.12, .82), (-.35, .84), (-.6, .925), (-.86, 1.0)], .009, .04)], faixas=[([(-.12, .82, .01), (-.3, .815, .02), (-.42, .82, .01), (-.36, .765, .02), (-.24, .72, .01), (-.15, .75, .02)], 'cor2')])
    q = caudaGrande(.975, -.87, .77); nome(ab, 'CARDEAL', .3, .945, .03, gira=.05); nome(la, '660', -.45, .885, .028, gira=-.3)
    return dict(c=c, seat=(0, .935, -.27), hand=mao, peg=(.215, .388, -.1), lean=.28, carga=(0, 1.06, -.76), farol=V(0, .9, .84), tras=q, descanso=ds)

# ------------------------------------------------------------------ aventureira de dois faróis redondos
@moto
def albatroz():
    cores(cor=(0xf2f2f0, .14, 0), cor2=(0x3b3f47, .3, .4), aro=(0x15161a, .3, .4), bolha=(0x9fb4c8, .05, .05)); c = Chassi(yh=1.0, ang=.43, off=.036, rf=.332, r=.328, sep=.106, pivo=(.42, -.18)); p = (-.155, .62, -.36); d = (-.06, .42, -1)
    mao, pt, ds = grande(c, 'p10', (.104, .15), 'misto', .155, lambda: trelica(c, 'ferro', ye=.9, x=.13, ys=.94, zs=-.72), lambda: (multi(3, .145, .01, .24, .125, 'motor', 'aco'), radiador(.66, .36, .3, .28, -.2), miolo(.6, .87, .1, -.4, -.08), protetorCarter(.225, -.12, .2, .12, 'aluminio', .17)), (p, d, dict(kind='tubo', r=.058, L=.44, mat='aluminio', oval=1.25, bocal='motorPreto', liga=.028)),
        [(-.84, 1.04, .07, 1.0), (-.76, 1.045, .115, .985), (-.5, 1.01, .135, .93), (-.41, .965, .142, .9), (-.25, .945, .14, .87), (-.12, .95, .1, .865), (-.07, .96, .065, .88)], gar='motorPreto', prot='preto', larguraG=.42, sobe=.09, fend='cor')
    tubo([(-.03, .24, -.06), (-.07, .245, -.14), (-.135, .3, -.2), (-.145, .45, -.26), (-.15, .6, -.34)], .026, 'aco', n=12, seg=6)
    tq = tanque([(-.13, .935, .065, .89, .82), (-.05, .995, .11, .915, .82), (.07, 1.06, .165, .95, .82), (.2, 1.085, .185, .965, .84), (.3, 1.07, .155, .965, .87), (.37, 1.02, .09, .955, .9)], 'cor', vl={2: .3, 3: .5}); tampaTanque((0, 1.069, .2))
    f = Forma([(-.05, .87, .12), (.1, .88, .185), (.3, .88, .225), (.46, .88, .2), (.1, .76, .15), (.3, .7, .2), (.42, .74, .195), (.25, 1.0, .19), (.45, .98, .17), (.33, .56, .17)])
    painel([(.1, .8, .03), (.25, .74, .04), (.42, .76, .02), (.44, .7, .02), (.38, .54, .03), (.32, .53, .02), (.27, .65, .04), (.16, .72, .04)], lambda z, y: f(z, y) - .016, 'cor2', furos=[[(.3, .7, .012), (.4, .71, .012), (.36, .61, .012)]])
    ab = painel([(-.03, .9, .02), (.1, .965, .05), (.28, .995, .06), (.44, .985, .03), (.5, .92, .025), (.46, .8, .04), (.38, .7, .04), (.3, .71, .04), (.2, .78, .05), (.06, .84, .05)], f, 'cor', vincos=[([(0, .895), (.22, .89), (.48, .9)], .014, .055)], faixas=[([(.48, .885, .01), (.3, .86, .02), (.12, .85, .01), (.24, .815, .02), (.44, .82, .01)], 'cor2')], borda=.005)
    # cabeça: máscara preta com os dois faróis redondos
    nariz([(.36, 1.06, .14, .99, .9), (.5, 1.07, .165, .99, .9), (.58, 1.055, .16, .985, .905), (.61, 1.035, .14, .98, .915)], lambda i, j: 'cor' if j in (0, 1) else 'preto', vl={2: .6}, ve={2: .5})
    for s in LADOS:
        q0 = V(s * .07, .978, .585); torno([(.066, -.05), (.07, .0), (.07, .022), (.062, .026), (.058, .016)], q0, 'brilho', n=26, eixo=(0, 0, 1)); torno([(.059, .016), (.05, .03), (.03, .038), (0, .041)], q0, 'refletor', n=22, eixo=(0, 0, 1)); torno([(.034, .036), (.02, .0425), (0, .045)], q0, 'lente', 'luzFb', n=18, eixo=(0, 0, 1)); pisca((s * .165, .93, .5), s, 'body', .03)
    bico([(.36, .89, .1, .04), (.5, .905, .11, .045), (.66, .9, .095, .035), (.8, .872, .062, .02), (.9, .838, .03, .006)], 'cor'); bico([(.4, .872, .075, .02), (.6, .885, .08, .02), (.74, .868, .06, .015)], 'preto')
    bolha([(1.05, .6, .115, .06), (1.12, .53, .14, .075), (1.21, .455, .145, .075), (1.3, .4, .12, .055), (1.345, .375, .085, .03)])
    fl = Forma([(-.08, .86, .11), (-.3, .87, .13), (-.55, .94, .13), (-.85, 1.0, .07), (-.15, .74, .11), (-.35, .77, .13), (-.6, .88, .125)]); la = painel([(-.1, .895, .02), (-.36, .905, .05), (-.6, .975, .05), (-.84, 1.015, .02), (-.85, .975, .02), (-.6, .885, .05), (-.4, .78, .05), (-.24, .71, .03), (-.14, .74, .04)], fl, 'cor2', vincos=[([(-.12, .83), (-.35, .84), (-.6, .925), (-.84, .995)], .009, .04)])
    q = caudaGrande(.98, -.87, .77); nome(ab, 'ALBATROZ', .27, .945, .028, 'letra2', gira=.03); nome(la, '800', -.4, .855, .034, gira=-.2)
    return dict(c=c, seat=(0, .96, -.27), hand=mao, peg=(.215, .388, -.1), lean=.22, carga=(0, 1.08, -.76), farol=V(0, .978, .67), tras=q, descanso=ds)

# ------------------------------------------------------------------ gigante de rali: branca, azul e vermelha
@moto
def guara():
    cores(cor=(0xf2f3f4, .16, 0), cor2=(0x202226, .5, .1), azul=(0x1b5cb4, .2, .1), vermelho=(0xc81a2c, .2, 0), aro=(0xc99a2a, .24, .9), ouro=(0xc58a2e, .25, .85), cobre=(0x8a6a50, .4, .75), costura=(0x24467e, .75, 0), bolha=(0xb4c0cb, .05, .05)); c = Chassi(yh=1.04, ang=.45, off=.036, rf=.35, r=.336, sep=.108, pivo=(.43, -.18)); p = (-.165, .46, -.31); d = (-.05, .66, -1)
    def mot():
        M = multi(2, .12, .02, .2, .125, 'motor', 'cobre', capas=False); radiador(.68, .365, .3, .28, -.2); miolo(.62, .88, .1, -.4, -.1)
        for s in LADOS: tampaMotor(.4, .045, .092, .13, s, 'cobre', .034); tampaMotor(.43, -.125, .054, .128, s, 'cobre', .026, paraf=5); caixa((s * .168, .4, .045), (.012, .03, .07), 'motorPreto', bisel=.005, seg=2); q = M @ Vector((s * .128, .2, 0)); caixa(q, (.03, .1, .13), 'cobre', rot=(.2, 0, 0), bisel=.01, seg=2)
        # protetor de alumínio: placa de baixo e as duas abas dobradas na frente
        chapa([(-.17, .215, .03), (.14, .2, .04), (.27, .3, .05), (.3, .37, .03), (.22, .345, .04), (.1, .262, .04), (-.16, .262, .02)], -.115, .115, 'aluminio', bisel=.014)
        for s in LADOS: chapa([(-.12, .235, .02), (.12, .215, .03), (.275, .315, .03), (.325, .47, .025), (.27, .53, .025), (.17, .46, .04), (.05, .32, .05), (-.1, .285, .02)], s * .118, s * .168, 'aluminio', furos=[[(.13, .335, .01), (.19, .39, .01), (.205, .37, .01), (.145, .315, .01)], [(.215, .41, .008), (.255, .455, .008), (.268, .435, .008), (.23, .392, .008)]], bisel=.012); parafuso((s * .168, .49, .275), (s, 0, 0), .011, .006); parafuso((s * .168, .26, -.06), (s, 0, 0), .009, .006)
    mao, pt, ds = grande(c, 'fio', (.1, .15), 'misto', .158, lambda: berco(c, .27, .112, .95, -.74, .89, .019, 'branco', rab=.9), mot, None,
        [(-.44, .985, .16, .9), (-.39, .955, .168, .88), (-.27, .95, .165, .86), (-.15, .985, .125, .87), (-.075, 1.03, .085, .9)], gar='ouro', bain='motorPreto', prot='cor', larguraG=.44, sobe=.1, fend=None, quadroMat='aluminio', bal='caixa')
    banco([(-.86, 1.085, .09, 1.02), (-.78, 1.092, .135, 1.01), (-.58, 1.075, .152, .97), (-.46, 1.04, .15, .945), (-.42, 1.0, .12, .94)], 'costura')
    # escapamento alto: cano, protetor preto e silenciador prateado
    escapesOficina(p, d, .028); e = V(*d) / np.linalg.norm(d); P = V(*p); sq = (.058, .078); tubo([(-.03, .24, -.06), (-.07, .245, -.14), (-.14, .3, -.215), (-.16, .4, -.275), P + e * .03], .029, 'aco', n=12, seg=6)
    tubo([P + V(.0, -.1, .06), P + V(-.004, -.045, .035), P + e * .04, P + e * .13, P + e * .17], [.6, .78, .92, 1.02, 1.0], 'preto', 'esc0', n=18, seg=3, sec=sq); tubo([P + e * k for k in (.165, .175, .44, .452)], [.97, 1, 1.05, 1.02], 'aluminio', 'esc0', n=20, suave=False, sec=sq); tubo([P + e * k for k in (.45, .46, .485, .5)], [1.0, 1.02, .9, .72], 'motorPreto', 'esc0', n=20, suave=False, sec=sq); tubo([P + e * .49, P + e * .505], .03, 'sulco', 'esc0', n=14, suave=False); tubo([P + e * .24 + V(.05, 0, 0), (-.11, .7, -.42), (-.1, .8, -.36)], .009, 'ferro', n=6, suave=False)
    # para-lama da frente e protetores do garfo
    pl = paralama(c, -1.0, .62, .15, 'cor', ponta=.62, fundo=.42, folga=.03)
    for s in LADOS: cola(pl, [(.76, s * .028, .004), (1.0, s * .03, .004), (.99, s * .045, .004), (.8, s * .058, .004)], 'azul', g='garfo', cima=True, folga=.0045, grade=.014); cola(pl, [(.6, s * .03, .004), (.735, s * .026, .004), (.775, s * .06, .004), (.66, s * .062, .004)], 'vermelho', g='garfo', cima=True, folga=.0045, grade=.014)
    K = lambda a, b_: tuple(c.F(0, a, c.off + b_)[[2, 1]]); L = c.L; gd = chapa([(*K(L * .53, .045), .02), (*K(L * .5, -.035), .02), (*K(L * .72, -.05), .03), (*K(L * .96, -.035), .02), (*K(L * .98, .02), .02), (*K(L * .8, .05), .03)], .128, .142, 'cor', 'garfo', bisel=.005, seg=2); ge = espelha(gd)
    cola((gd, ge), [(*K(L * .54, .03), .004), (*K(L * .56, -.03), .004), (*K(L * .72, -.038), .004), (*K(L * .9, -.012), .004), (*K(L * .7, .012), .004)], 'vermelho', g='garfo'); cola((gd, ge), [(*K(L * .66, .04), .003), (*K(L * .7, -.045), .003), (*K(L * .715, -.045), .003), (*K(L * .675, .04), .003)], 'branco', g='garfo', folga=.0035)
    # tanque branco
    tq = tanque([(-.13, .965, .075, .9, .83), (-.05, 1.03, .125, .93, .82), (.07, 1.1, .16, .965, .82), (.2, 1.125, .172, .98, .84), (.3, 1.11, .15, .98, .87), (.38, 1.06, .09, .97, .91)], 'cor', vl={2: .4, 3: .5}); tampaTanque((0, 1.109, .2))
    f = Forma([(-.14, .93, .12), (0, .95, .172), (.15, .95, .212), (.3, .95, .226), (.45, .98, .208), (.6, 1.03, .15), (.69, 1.05, .1), (-.04, .84, .15), (.13, .8, .188), (.3, .75, .2), (.4, .8, .192), (.3, .58, .168), (.1, 1.05, .165), (.3, 1.07, .178), (.48, 1.15, .138), (.58, 1.2, .098), (.45, .88, .2), (.6, .93, .13), (.2, .62, .165)])
    ab = painel([(-.03, .96, .02), (.04, 1.04, .03), (.16, 1.082, .04), (.34, 1.09, .05), (.46, 1.17, .05), (.545, 1.235, .02), (.6, 1.17, .02), (.635, 1.09, .01), (.66, .985, .012), (.655, .925, .02), (.56, .915, .05), (.475, .865, .05), (.42, .73, .05), (.35, .54, .02), (.3, .52, .02), (.24, .62, .04), (.15, .74, .05), (.04, .85, .05)], f, 'cor', grade=.052, borda=.005, vincos=[([(.36, 1.075), (.5, 1.055), (.63, 1.075)], .01, .04), ([(.4, .9), (.52, .945), (.65, .95)], .01, .045)],
        faixas=[([(.13, 1.076, .004), (.33, 1.083, .02), (.5, 1.045, .01), (.585, .985, .004), (.5, .985, .01), (.25, 1.0, .02), (.1, 1.0, .01)], 'azul'), ([(.175, .9, .004), (.2, .9, .004), (.3, .885, .004), (.405, .868, .006), (.365, .805, .01), (.27, .64, .004), (.2, .66, .01), (.17, .76, .01)], 'vermelho'), ([(.2, .8, .002), (.36, .845, .002), (.36, .838, .002), (.2, .79, .002)], 'cor'), ([(.21, .7, .002), (.33, .815, .002), (.336, .808, .002), (.215, .69, .002)], 'cor'),
            ([(.5, 1.18, .004), (.545, 1.215, .004), (.59, 1.14, .006), (.6, 1.085, .004), (.545, 1.12, .006)], 'vermelho'), ([(.52, 1.155, .002), (.582, 1.165, .002), (.584, 1.157, .002), (.523, 1.147, .002)], 'cor'), ([(.4, .8, .003), (.418, .795, .003), (.35, .59, .003), (.335, .6, .003)], 'preto')])
    # peça preta em gancho: entrada de ar em cima, desce até o motor
    ga = painel([(.56, .985, .012), (.42, 1.035, .03), (.2, 1.055, .04), (.06, 1.035, .03), (.035, .94, .04), (.065, .8, .05), (.17, .655, .04), (.28, .545, .012), (.3, .575, .012), (.225, .69, .04), (.155, .8, .04), (.135, .9, .03), (.155, .955, .03), (.25, .97, .03), (.42, .955, .03), (.54, .955, .012)], lambda z, y: f(z, y) + .013, 'preto', grade=.055, faixas=[([(.53, .972, .006), (.42, 1.0, .01), (.3, 1.005, .01), (.4, .972, .01)], 'sulco')], vincos=[([(.07, .8), (.09, .96), (.2, 1.015), (.5, .985)], .008, .035)], borda=.005)
    for s in LADOS: # emblema próprio: cara de lobo-guará num disco vermelho
        x = f(.1, .985) + .02; n_ = V(s, .3, 0); n_ /= np.linalg.norm(n_); q = V(s * x, .985, .1); torno([(.03, -.006), (.03, .003), (.0265, .0052), (.0255, .0035), (0, .0035)], q, ['cromo', 'cromo', 'cromo', 'vermelho'], n=18, eixo=n_); h = q + n_ * .0048; u = np.cross(n_, (0, 0, 1)); u = u * np.sign(u[1])
        objeto([h + u * a_ + V(0, 0, b_) for a_, b_ in ((.019, -.013), (.006, -.004), (.006, .004), (.019, .013), (.002, .014), (-.017, 0), (.002, -.014))], [(0, 1, 6), (3, 4, 2), (1, 2, 4, 5, 6)], 'branco', 'body', acerta=False)['fino'] = 1
        pisca((s * .235, .985, .43), s, 'body', .015, 'led')
    cola(tq, [(-.105, .925, .004), (-.03, .945, .004), (.03, .945, .004), (.05, .87, .004), (-.02, .872, .004), (-.075, .885, .004)], 'vermelho', folga=.006); tq['fino'] = 0 # só esse adesivo, com folga: o tanque pode ser enxugado
    # cara: dois faróis de LED inclinados, ponta azul no meio e queixo branco
    nariz([(.4, 1.16, .1, 1.05, .93), (.52, 1.165, .12, 1.04, .915), (.62, 1.12, .125, 1.02, .915), (.675, 1.055, .1, .99, .92), (.7, 1.0, .06, .965, .93)], 'cor', vl={2: .5, 3: .4}, ve={3: .3})
    for s in LADOS:
        A = Matrix.Translation(Vector((s * .068, 1.055, .672))) @ Matrix.Rotation(s * .42, 4, 'Y') @ Matrix.Rotation(-.5, 4, 'X') @ Matrix.Rotation(s * .3, 4, 'Z'); W = lambda q_, z_: [A @ Vector((s * x_, y_, z_)) for x_, y_ in q_]
        def bloco(q_, z0, z1, mat, g='body', k=.86): G_ = W(q_, z0) + W([(x_ * k, y_ * k) for x_, y_ in q_], z1); n0 = len(q_); objeto(G_, [tuple(range(n0)), tuple(range(n0, 2 * n0))] + [(i_, (i_ + 1) % n0, n0 + (i_ + 1) % n0, n0 + i_) for i_ in range(n0)], mat, g, bisel=.003, seg=2)
        oc = [(-.052, -.022), (-.04, -.036), (.03, -.03), (.052, .012), (.05, .04), (.02, .036), (-.045, .008)]; bloco([(a_ * 1.13, b_ * 1.16) for a_, b_ in oc], -.05, .002, 'preto', k=1); bloco(oc, -.02, .01, 'refletor'); bloco([(a_ * .5 + .01, b_ * .42 + .004) for a_, b_ in oc], .004, .0145, 'lente', 'luzFb'); tubo([A @ Vector((s * a_, b_, .009)) for a_, b_ in ((-.044, -.03), (.03, -.026), (.046, .012), (.045, .034))], .0032, 'led', 'luzFb', n=5, suave=False)
        caixa((s * .075, .955, .668), (.062, .026, .03), 'preto', rot=(.15, s * .5, s * .18), bisel=.006, seg=2); caixa((s * .075, .955, .676), (.046, .013, .026), 'refletor', rot=(.15, s * .5, s * .18), bisel=.004)
        q0 = V(s * .2, 1.125, .47); torno([(0, -.022), (.018, -.02), (.027, -.004), (.028, .012), (.022, .02), (0, .022)], q0, ['preto', 'preto', 'preto', 'laranja', 'laranja'], n=12, eixo=(0, 0, 1)); tubo([q0 + V(0, -.02, -.01), (s * .15, 1.09, .44)], .007, 'ferro', n=6, suave=False)
    folha([[(u * w, y - abs(u) ** 2 * q_, z - u * u * .03) for u in (-1, -.6, 0, .6, 1)] for z, y, w, q_ in ((.605, 1.2, .098, .0), (.655, 1.13, .085, .0), (.697, 1.065, .05, .0), (.712, 1.02, .018, .0))], 'azul', casca=.006)
    bolha([(1.175, .605, .088, .045), (1.24, .558, .122, .07), (1.33, .5, .13, .072), (1.42, .45, .11, .052), (1.465, .425, .078, .028)]); bolha([(1.16, .622, .07, .03), (1.21, .59, .098, .048), (1.265, .552, .106, .056), (1.29, .535, .1, .05)], 'preto', 'body'); gaiola([S(.44, (0, 1.17), (.08, 1.165), (.1, 1.14), (.08, 1.09), (0, 1.08)), S(.57, (0, 1.2), (.075, 1.195), (.09, 1.17), (.07, 1.11), (0, 1.1))], 'preto', sub=1)
    # laterais e rabeta
    fl = Forma([(-.12, .9, .135), (-.3, .9, .16), (-.55, .95, .155), (-.85, 1.03, .09), (-.15, .78, .13), (-.35, .79, .148), (-.6, .88, .145), (-.75, .97, .125)]); la = painel([(-.085, .945, .02), (-.2, .9, .04), (-.38, .905, .05), (-.5, .965, .04), (-.7, 1.035, .04), (-.89, 1.07, .015), (-.905, 1.035, .015), (-.74, .935, .04), (-.56, .84, .04), (-.42, .765, .03), (-.3, .76, .04), (-.16, .8, .04), (-.09, .87, .03)], fl, 'cor', grade=.052, borda=.005, vincos=[([(-.1, .9), (-.35, .85), (-.6, .925), (-.88, 1.04)], .009, .04)],
        faixas=[([(-.55, .985, .004), (-.72, 1.043, .01), (-.9, 1.075, .004), (-.91, 1.03, .004), (-.74, .97, .01), (-.62, .915, .004)], 'azul'), ([(-.43, .81, .004), (-.5, .89, .006), (-.64, .945, .004), (-.72, .945, .004), (-.6, .865, .004), (-.45, .775, .004)], 'vermelho'), ([(-.46, .86, .002), (-.58, .845, .002), (-.58, .837, .002), (-.455, .85, .002)], 'cor'), ([(-.52, .91, .002), (-.68, .92, .002), (-.68, .912, .002), (-.515, .9, .002)], 'cor')])
    q = caudaGrande(1.02, -.885, .78, rack=False); 
    for s in LADOS: tubo([(s * .13, .985, -.5), (s * .172, 1.05, -.57), (s * .172, 1.105, -.72), (s * .145, 1.13, -.92), (s * .09, 1.132, -1.0), (0, 1.132, -1.012)], .0125, 'ferro', n=8, seg=4); tubo([(s * .15, 1.125, -.88), (s * .1, 1.04, -.86)], .009, 'ferro', n=6, suave=False)
    chapa([(-.87, -.1, .02), (-.87, .1, .02), (-1.0, .085, .03), (-1.0, -.085, .03)], -.005, .005, 'preto', furos=[[(-.9, s * .02, .01), (-.9, s * .07, .01), (-.97, s * .06, .01), (-.97, s * .02, .01)][::s] for s in LADOS], bisel=.003, m=Matrix.Translation(Vector((0, 1.13, 0))) @ Matrix.Rotation(pi / 2, 4, 'Z'))
    nome(ab, 'GUARÁ', .345, .925, .05, 'letra2', gira=-.06); nome(la, '1100', -.3, .855, .034, 'letra2', gira=0)
    return dict(c=c, seat=(0, .965, -.27), hand=mao, peg=(.215, .388, -.1), lean=.2, carga=(0, 1.145, -.86), farol=V(0, 1.05, .74), tras=q, descanso=ds)

# ------------------------------------------------------------------ dois cilindros deitados, um pra cada lado
@moto
def condor():
    cores(cor=(0xf1f2f3, .16, 0), cor2=(0x202226, .5, .1), azul=(0x1567b8, .2, .1), aro=(0x17181c, .35, .4), bolha=(0xb4c0cb, .05, .05), mola=(0xe8e9ea, .3, .1), cinza=(0x5d626a, .5, .1), grafite=(0x4a4e55, .42, .5)); c = Chassi(yh=1.0, ang=.43, off=.036, rf=.342, r=.335, sep=.108, pivo=(.42, -.2)); p = (-.165, .43, -.3); d = (-.07, .56, -1)
    def mot():
        carter(desloca([(-.22, .33, .05), (-.22, .5, .05), (-.1, .57, .05), (.1, .57, .05), (.2, .5, .06), (.21, .36, .06), (.13, .27, .05), (-.12, .255, .05)], .02), .115, 'motorPreto'); torno([(.1, 0), (.1, .012), (.085, .03), (.05, .034), (0, .034)], (0, .43, .215), 'motor', n=24, eixo=(0, 0, 1)); chapa([(-.14, .225, .03), (.14, .225, .03), (.13, .29, .02), (-.13, .29, .02)], -.1, .1, 'motorPreto', bisel=.014)
        for s in LADOS: # cilindros deitados com a tampa facetada
            dz = .018 if s > 0 else -.018; M = cilindro((s * .1, .45, .1 + dz), 0, .15, .17, .2, 7, 'motorPreto', 'motorPreto', cab='grafite', gx=-s * 1.47, vela=False); q = V(*(M @ Vector((0, .205, 0)))); zc = q[2]
            chapa([(zc - .12, .43, .02), (zc - .1, .52, .025), (zc + .07, .535, .03), (zc + .115, .47, .03), (zc + .09, .395, .025), (zc - .07, .38, .03)], q[0] - s * .012, q[0] + s * .03, 'grafite', bisel=.014, seg=2); chapa([(zc - .085, .438, .015), (zc - .07, .497, .02), (zc + .05, .51, .02), (zc + .082, .465, .02), (zc + .06, .415, .02), (zc - .045, .405, .02)], q[0] + s * .024, q[0] + s * .043, 'motor', bisel=.007, seg=2)
            for k in (-.05, -.018, .014): caixa((q[0] + s * .044, .458, zc + k), (.004, .05, .009), 'motorPreto', rot=(.25, 0, 0), bisel=.0015)
            for z, y in ((-.1, .45), (.09, .48), (-.05, .39), (.055, .4)): parafuso((q[0] + s * .029, y, zc + z), (s, 0, 0), .0085, .006)
            tubo([(s * .27, .4, .19), (s * .265, .34, .25), (s * .2, .27, .24), (s * .1, .235, .12), (s * .02 - .02, .235, -.03)], .021, 'aco', n=9, seg=4); tubo([(s * .22, .53, .04), (s * .17, .6, -.03), (s * .09, .64, -.09)], .03, 'motorPreto', n=12)
            caixa((s * .165, .81, .37), (.11, .2, .03), 'ferro', rot=(-.2, s * -.25, 0), bisel=.005)
        miolo(.6, .87, .1, -.42, -.05); protetorCarter(.225, -.14, .22, .13, 'aluminio', .2)
    mao, pt, ds = grande(c, 'fio', (.11, .17), 'misto', .158, lambda: trelica(c, 'ferro', ye=.9, x=.13, ys=.95, zs=-.74), mot, None,
        [(-.86, 1.055, .11, .99), (-.78, 1.07, .152, .97), (-.52, 1.048, .172, .925), (-.42, .978, .176, .88), (-.27, .948, .176, .845), (-.13, .958, .13, .85), (-.065, .985, .08, .875)], gar='motorPreto', bain='aluminio', prot='preto', larguraG=.44, sobe=.11, mono=True, corr=False, fend='preto', bal='caixa', pinca='ouro'); retoPara(.43, -.3); escapesOficina(p, d, .028)
    e = V(*d) / np.linalg.norm(d); P = V(*p); sq = (.056, .083); ref = (0, 1, 0) # silenciador quadradão, cromado, com as pontas pretas
    tubo([P - e * .03, P + e * .05], .03, 'aco', 'esc0', n=12, suave=False); tubo([P + e * k for k in (.03, .05, .1, .14)], [.62, .84, 1.02, 1.03], 'motorPreto', 'esc0', n=20, suave=False, sec=sq); tubo([P + e * k for k in (.135, .145, .36, .37)], [.97, 1, 1, .97], 'cromo', 'esc0', n=20, suave=False, sec=sq)
    tubo([P + e * k for k in (.36, .37, .42, .465, .48)], [1.02, 1.05, 1.03, .88, .7], 'motorPreto', 'esc0', n=20, suave=False, sec=sq); tubo([P + e * .47, P + e * .487], .03, 'sulco', 'esc0', n=14, suave=False); tubo([P + e * .2 + V(.05, 0, 0), P + e * .2 + V(.075, .06, .02), (-.13, .62, -.4)], .008, 'ferro', n=6, suave=False)
    tubo([(.1, .42, -.2), (.105, .4, -.42), (.1, .345, -.64)], [1, 1, 1.1], 'motorPreto', 'balanca', n=14, seg=4, sec=(.034, .036)); torno([(0, -.05), (.07, -.05), (.082, -.03), (.082, .02), (.06, .034), (0, .036)], (.1, c.r, -WB), 'motorPreto', 'balanca', n=22)
    tubo([c.F(-.04, c.L * .42, .03), (0, .66, .2), c.F(.04, c.L * .42, .03)], .016, 'motorPreto', n=10)
    tq = tanque([(-.13, .935, .07, .89, .82), (-.05, 1.0, .125, .915, .82), (.07, 1.075, .165, .95, .82), (.2, 1.108, .18, .97, .84), (.3, 1.095, .16, .97, .87), (.38, 1.05, .1, .96, .9)], 'cor', vl={2: .5, 3: .4}); tampaTanque((0, 1.092, .2))
    f = Forma([(-.1, .9, .135), (0, .9, .18), (.1, .9, .212), (.25, .9, .24), (.42, .92, .215), (.58, .95, .155), (-.05, .8, .15), (.1, .76, .19), (.25, .74, .222), (.4, .78, .205), (.05, 1.04, .165), (.2, 1.06, .185), (.4, 1.04, .175), (.6, 1.02, .125), (.3, .62, .195), (.74, .965, .085)])
    lado = painel([(-.115, .915, .015), (-.04, .985, .04), (.05, 1.035, .04), (.135, 1.05, .015), (.15, .95, .04), (.12, .84, .04), (.07, .765, .02), (-.02, .795, .03), (-.09, .85, .03)], f, 'azul', grade=.055, faixas=[([(-.085, .925, .004), (-.05, .957, .004), (.03, .872, .004), (.03, .8, .004), (.0, .8, .004), (-.005, .845, .004)], 'branco'), ([(-.012, .99, .004), (.04, 1.015, .004), (.105, .945, .004), (.092, .86, .004), (.066, .81, .004), (.052, .835, .004), (.06, .925, .004)], 'branco')], borda=.004)
    fp = lambda z, y: f(z, y) + .007; capa = painel([(.13, 1.055, .02), (.26, 1.045, .03), (.38, .985, .03), (.44, .92, .03), (.43, .81, .04), (.37, .69, .03), (.29, .635, .025), (.21, .68, .04), (.1, .755, .03), (.14, .85, .04), (.155, .95, .04)], fp, 'cor2', grade=.05, vincos=[([(.16, .98), (.27, .95), (.42, .9)], .013, .05), ([(.15, .78), (.28, .8), (.42, .84)], .012, .045)], borda=.005)
    # emblema próprio: asas de condor num disco azul
    for s in LADOS:
        x = fp(.205, .985) + .008; e = V(s, .28, 0); e /= np.linalg.norm(e); q = V(s * x, .985, .205); torno([(.027, -.004), (.027, .004), (.0235, .0062), (.0225, .0045), (0, .0045)], q, ['cromo', 'cromo', 'cromo', 'azul'], n=24, eixo=e); h = q + e * .0056; u = np.cross(e, (0, 0, 1)); u = u * np.sign(u[1])
        for dy in (.006, -.006): objeto([h + u * (dy + a) + V(0, 0, b) for a, b in ((.007, -.018), (.002, -.018), (-.007, 0), (-.001, 0), (.002, .018), (.007, .018))], [(0, 1, 2, 3), (3, 2, 4, 5)], 'branco', 'body', acerta=False)['fino'] = 1
    # faixa branca que sai do tanque e vira o bico
    ft = lambda z, y: f(z, y) + .016; faixa = painel([(.17, 1.075, .012), (.36, 1.075, .03), (.52, 1.05, .03), (.7, 1.0, .02), (.76, .975, .008), (.68, .955, .02), (.52, .962, .03), (.4, .99, .03), (.28, 1.035, .03)], ft, 'cor', vincos=[([(.3, 1.055), (.5, 1.0), (.73, .975)], .006, .035)], borda=.005)
    painel([(.4, .985, .015), (.56, .955, .03), (.67, .935, .015), (.58, .865, .03), (.47, .82, .03), (.42, .85, .02)], lambda z, y: f(z, y) + .001, 'preto', faixas=[([(.445, .945, .012), (.56, .925, .015), (.585, .895, .012), (.5, .86, .015), (.455, .87, .012)], 'sulco')])
    for s in LADOS:
        for k in range(4): z = .465 + k * .028; x = f(z, .9) + .004; tubo([(s * x, .938 - k * .006, z - .012), (s * (f(z + .02, .885) + .004), .872 + k * .004, z + .012)], .0032, 'motorPreto', n=4, suave=False)
    nariz([(.36, 1.1, .11, 1.05, .96), (.5, 1.125, .125, 1.055, .965), (.6, 1.1, .125, 1.045, .972), (.64, 1.07, .11, 1.03, .98)], 'preto', vl={2: .7}, ve={2: .5})
    folha([[(u * w, y - abs(u) ** 3 * q, z) for u in (-1, -.8, -.4, 0, .4, .8, 1)] for z, y, w, q in ((.5, 1.13, .118, .03), (.59, 1.118, .126, .045), (.675, 1.1, .118, .05))], 'preto', casca=.006) # aba por cima dos faróis
    for s in LADOS: tubo([(s * .125, 1.115, .43), (s * .15, 1.08, .55), (s * .14, 1.025, .66), (s * .095, .975, .77)], [.8, 1.1, 1, .55], 'cinza', n=8, seg=4, sec=(.011, .03), ref=(s, .3, 0))
    for x, r, y in ((-.052, .05, 1.032), (.058, .038, 1.038)): # farol grande de um lado, menor do outro
        q0 = V(x, y, .622); torno([(r * 1.12, -.05), (r * 1.18, .0), (r * 1.18, .022), (r * 1.05, .026), (r, .016)], q0, 'motorPreto', n=26, eixo=(0, 0, 1)); torno([(r, .016), (r * .85, .028), (r * .5, .037), (0, .04)], q0, ['visor', 'visor', 'refletor'], n=22, eixo=(0, 0, 1)); torno([(r * .42, .038), (r * .28, .042), (0, .045)], q0, 'lente', 'luzFb', n=18, eixo=(0, 0, 1)); torno([(r * 1.0, .02), (r * .98, .028), (r * .88, .028)], q0, 'led', 'luzFb', n=26, eixo=(0, 0, 1))
    bico([(.44, .962, .1, .03), (.56, .974, .128, .04), (.68, .966, .118, .042), (.79, .935, .088, .03), (.87, .9, .052, .01)], 'cor'); bico([(.46, .932, .115, .02), (.6, .938, .132, .034), (.72, .926, .128, .038), (.83, .888, .104, .032), (.92, .842, .066, .014)], 'preto')
    bolha([(1.1, .635, .11, .05), (1.17, .575, .14, .075), (1.27, .505, .152, .085), (1.37, .445, .138, .065), (1.43, .41, .1, .035)])
    for s in LADOS: folha([[(s * (.122 + .032 * t + .02 * k), 1.1 + .2 * t - .01 * k, .575 - .1 * t - .055 * k * sin(pi * (.15 + .7 * t))) for k in (0, .5, 1)] for t in (0, .2, .5, .8, 1)], 'preto', casca=.004); tubo([(s * .1, 1.1, .5), (s * .125, 1.17, .5), (s * .13, 1.24, .47)], .007, 'ferro', n=6)
    # rabeta branca, bagageiro e alças
    fl = Forma([(-.2, .88, .15), (-.4, .9, .168), (-.6, .97, .166), (-.9, 1.02, .1), (-.3, .8, .14), (-.5, .88, .148), (-.8, .97, .115)]); la = painel([(-.39, .915, .02), (-.52, .965, .04), (-.7, 1.015, .04), (-.92, 1.05, .015), (-.935, 1.015, .015), (-.76, .955, .05), (-.6, .895, .04), (-.47, .862, .02), (-.4, .875, .02)], fl, 'cor', vincos=[([(-.4, .895), (-.6, .94), (-.92, 1.035)], .008, .03)])
    painel([(-.13, .885, .02), (-.34, .885, .03), (-.4, .84, .03), (-.34, .74, .03), (-.24, .7, .03), (-.15, .75, .03)], lambda z, y: fl(z, y) - .012, 'preto', vincos=[([(-.14, .82), (-.38, .82)], .008, .04)])
    q = caudaGrande(1.0, -.88, .77, rack=False); R = Matrix.Translation(Vector((0, 1.068, 0))) @ Matrix.Rotation(pi / 2, 4, 'Z')
    chapa([(-.8, -.085, .02), (-.8, .085, .02), (-1.0, .105, .04), (-1.045, .06, .03), (-1.045, -.06, .03), (-1.0, -.105, .04)], -.008, .008, 'cor', furos=[[(-.84, s * .02, .01), (-.84, s * .065, .01), (-.99, s * .08, .015), (-.99, s * .02, .01)][::s] for s in LADOS], bisel=.004, seg=2, m=R)
    for s in LADOS: tubo([(s * .15, 1.0, -.56), (s * .172, 1.035, -.63), (s * .168, 1.066, -.76), (s * .14, 1.075, -.91), (s * .1, 1.07, -.98)], [.8, 1.1, 1.1, 1.1, .8], 'cor', n=10, seg=5, sec=(.012, .013)); caixa((s * .1, 1.045, -.9), (.03, .05, .05), 'preto', bisel=.008)
    # quadro azul à mostra e apoio do pé
    for s in LADOS:
        tubo([(s * .15, .845, -.3), (s * .16, .79, -.12), (s * .165, .755, .06), (s * .15, .74, .2)], .0155, 'azul', n=12); tubo([(s * .15, .845, -.3), (s * .15, .87, -.36)], .0195, 'azul', n=12, suave=False); torno([(.02, 0), (.02, .012), (.012, .014), (0, .012)], (s * .165, .82, -.2), 'azul', n=14, eixo=(s, 0, 0))
        chapa([(-.04, .345, .015), (-.1, .43, .02), (-.17, .52, .02), (-.225, .5, .02), (-.22, .4, .03), (-.15, .345, .02)], s * .118, s * .132, 'azul', furos=[[(-.11, .38, .01), (-.145, .44, .01), (-.18, .42, .01), (-.16, .375, .01)]], bisel=.004)
        # protetor de aço: laço de cima no tanque e laço de baixo em volta do cilindro
        tubo([(s * .19, .985, .31), (s * .262, .972, .335), (s * .288, .925, .385), (s * .29, .86, .425), (s * .29, .818, .41), (s * .293, .795, .33), (s * .3, .765, .25), (s * .322, .69, .225), (s * .345, .6, .215), (s * .355, .568, .16), (s * .35, .562, .02), (s * .33, .56, -.1), (s * .24, .555, -.15), (s * .125, .55, -.165)], .0128, 'aco', n=9, seg=4)
        tubo([(s * .335, .561, -.075), (s * .345, .535, -.118), (s * .35, .49, -.1), (s * .355, .4, .06), (s * .34, .335, .17), (s * .27, .305, .225), (s * .14, .3, .24), (s * .1, .3, .24)], .0128, 'aco', n=9, seg=4); tubo([(s * .29, .312, .215), (s * .25, .44, .29), (s * .235, .6, .335), (s * .262, .75, .36), (s * .291, .806, .37)], .0118, 'aco', n=9, seg=4)
        torno([(.02, 0), (.022, .004), (.022, .018), (.015, .022), (0, .02)], (s * .183, .985, .31), 'aco', n=16, eixo=(s, 0, 0)); caixa((s * .292, .818, .39), (.03, .024, .05), 'aco', bisel=.004)
        # farol de milha preso no protetor
        q0 = V(s * .272, .715, .34); torno([(0, -.06), (.026, -.055), (.036, -.03), (.038, .02), (.034, .024), (.032, .014)], q0, 'motorPreto', n=20, eixo=(0, 0, 1)); torno([(.032, .014), (.02, .02), (0, .022)], q0, 'refletor', n=18, eixo=(0, 0, 1)); tubo([q0 + V(0, .03, -.02), q0 + V(s * .01, .075, .0)], .008, 'ferro', n=6, suave=False)
        pisca((s * .2, .905, .52), s, 'body', .035, 'led'); caixa(c.F(s * (c.sep + .032), c.L * .5, .03), (.008, .05, .026), 'laranja', 'fr', rot=(-c.ang, 0, 0), bisel=.003)
    nome(faixa, 'CONDOR 1200', .45, 1.022, .034, 'letra2', gira=-.17)
    return dict(c=c, seat=(0, .955, -.27), hand=mao, peg=(.215, .388, -.1), lean=.2, carga=(0, 1.095, -.84), farol=V(0, 1.033, .7), tras=q, descanso=ds)

# ------------------------------------------------------------------ V4 de viagem
@moto
def arara():
    cores(cor=(0x7fb6d2, .13, .3), cor2=(0x17181c, .28, .15), aro=(0xc99a2a, .22, .85), mola=(0xcf9f2c, .3, .3), bolha=(0x20262e, .05, .1)); c = Chassi(yh=.98, ang=.42, off=.034, rf=.315, r=.325, sep=.108, pivo=(.42, -.19)); p = (-.165, .36, -.28); d = (-.08, .46, -1)
    def mot():
        carter(desloca(CARTER, .01, 0, 1.08), .13, 'motor'); tampas(.39, .03, .127, .092, .055, 'motor', 'motor'); chapa([(-.14, .235, .03), (.12, .235, .03), (.1, .29, .02), (-.13, .29, .02)], -.09, .09, 'motorPreto', bisel=.014)
        M = cilindro((0, .47, .1), .92, .29, .15, .23, 0, 'motorPreto', cab='motor', vela=False); N = cilindro((0, .5, -.05), -.3, .26, .15, .24, 0, 'motorPreto', cab='motor', vela=False)
        for s in LADOS:
            for A, w in ((M, .15), (N, .135)): q = A @ Vector((s * w, .16, 0)); tampaMotor(q[1], q[2], .045, w + .002, s, 'motorPreto', .014, paraf=4)
        for x in (-.09, .09): q = V(*(M @ Vector((x, .17, .078)))); tubo([q, q + V(0, -.05, .03), (x, .3, .26), (x * .7, .245, .12), (x * .3 - .02, .24, -.06)], .022, 'cobre', n=10, seg=6)
        radiador(.7, .36, .34, .24, -.25); miolo(.62, .86, .1, -.42, -.12)
    mao, pt, ds = grande(c, 'y5', (.122, .178), 'rua', .164, lambda: perim(c, 'motorPreto', ye=.89, x=.14, zs=-.72, ys=.93), mot, (p, d, dict(kind='esport', r=.06, L=.34, mat='motorPreto', oval=1.35, bocal='aluminio', capa='ferro', liga=.029)),
        [(-.84, 1.035, .07, .995), (-.76, 1.04, .12, .98), (-.5, 1.0, .14, .925), (-.41, .95, .148, .89), (-.25, .93, .145, .86), (-.12, .94, .1, .855), (-.07, .95, .064, .865)], gar='motorPreto', prot='preto', larguraG=.42, sobe=.08); retoPara(.36, -.28)
    tq = tanque([(-.13, .92, .07, .875, .81), (-.05, .98, .115, .9, .81), (.07, 1.05, .17, .935, .81), (.2, 1.08, .19, .955, .83), (.3, 1.065, .16, .955, .86), (.38, 1.01, .095, .945, .89)], 'cor', vl={2: .5, 3: .6}); tampaTanque((0, 1.063, .2))
    f = Forma([(-.05, .87, .125), (.1, .87, .195), (.3, .87, .245), (.5, .89, .215), (.68, .9, .13), (.1, .75, .16), (.3, .69, .22), (.48, .75, .205), (.25, .99, .205), (.5, .99, .175), (.36, .52, .185), (.64, .82, .13)])
    painel([(.06, .82, .03), (.2, .74, .05), (.28, .6, .04), (.34, .5, .03), (.42, .52, .02), (.48, .66, .05), (.53, .78, .03), (.3, .86, .05)], lambda z, y: f(z, y) - .02, 'cor2', furos=[[(.32, .72, .012), (.45, .74, .012), (.44, .705, .012), (.325, .685, .012)], [(.335, .655, .012), (.435, .675, .012), (.42, .635, .012), (.345, .615, .012)]])
    ab = painel([(-.03, .895, .02), (.1, .955, .05), (.28, 1.01, .06), (.46, 1.02, .04), (.62, .97, .03), (.72, .9, .012), (.56, .855, .05), (.5, .77, .03), (.46, .755, .02), (.3, .765, .05), (.14, .8, .06), (.03, .85, .04)], f, 'cor', vincos=[([(0, .89), (.24, .88), (.5, .905), (.7, .905)], .016, .055)], faixas=[([(.53, .845, .01), (.34, .825, .02), (.17, .83, .01), (.3, .775, .02), (.48, .77, .01)], 'branco')], borda=.005)
    nariz([(.36, 1.02, .16, .95, .86), (.5, 1.035, .175, .94, .85), (.66, .995, .135, .925, .845), (.79, .935, .075, .9, .855), (.87, .89, .028, .875, .858)], lambda i, j: 'cor' if j in (0, 1, 2) and i > 0 else 'brilho', vl={3: .85, 1: .4})
    for s in LADOS: tubo([(s * .03, .872, .862), (s * .085, .888, .785), (s * .14, .915, .665), (s * .165, .94, .57)], [.7, 1.1, 1.1, .4], 'led', 'luzFb', n=6, seg=4, sec=(.007, .011)); caixa((s * .05, .858, .79), (.05, .026, .05), 'refletor', rot=(.1, s * .45, 0), bisel=.009, seg=2); caixa((s * .05, .858, .802), (.03, .014, .036), 'lente', 'luzFb', rot=(.1, s * .45, 0), bisel=.005); pisca((s * .2, .87, .5), s, 'body', .01, 'led')
    bico([(.46, .855, .11, .02), (.64, .852, .1, .02), (.8, .85, .062, .014), (.9, .846, .026, .004)], 'cor2')
    bolha([(1.0, .67, .115, .065), (1.075, .575, .15, .085), (1.175, .485, .155, .085), (1.27, .425, .13, .06), (1.31, .4, .095, .035)])
    fl = Forma([(-.08, .85, .12), (-.3, .86, .135), (-.55, .93, .135), (-.85, 1.0, .075), (-.15, .73, .115), (-.35, .76, .135), (-.6, .87, .13)]); la = painel([(-.12, .88, .02), (-.36, .89, .05), (-.6, .97, .05), (-.84, 1.01, .02), (-.85, .97, .02), (-.6, .88, .05), (-.4, .77, .05), (-.26, .7, .03), (-.16, .73, .04)], fl, 'cor2', vincos=[([(-.13, .82), (-.35, .83), (-.6, .915), (-.84, .99)], .009, .04)])
    for s in LADOS: # malas da cor da moto
        caixa((s * .285, .75, -.62), (.2, .3, .44), 'cor', bisel=.055, seg=4, afina=(1, 1.04)); caixa((s * .288, .75, -.62), (.2, .05, .445), 'cor2', bisel=.02, seg=2); caixa((s * .392, .75, -.55), (.012, .03, .1), 'aluminio', bisel=.004); caixa((s * .19, .8, -.6), (.1, .05, .3), 'preto', bisel=.01)
    q = caudaGrande(.975, -.87, .77); nome(ab, 'ARARA', .3, .945, .034, 'letra2', gira=.06); nome(la, 'V4', -.3, .84, .036)
    return dict(c=c, seat=(0, .945, -.27), hand=mao, peg=(.215, .388, -.1), lean=.24, carga=(0, 1.07, -.76), farol=V(0, .87, .9), tras=q, descanso=ds)

# ------------------------------------------------------------------ esportiva de 1000
@moto
def gaviao():
    cores(cor=(0xf3f3f2, .12, 0), cor2=(0x15161a, .25, .2), aro=(0x15161a, .28, .4), mola=(0xc8261c, .3, .1), bolha=(0x1a2028, .04, .15)); c = Chassi(yh=.86, ang=.42, off=.03, rf=.3, r=.324, sep=.106, pivo=(.41, -.2))
    roda(c.rf, .122, 'fw', 'd5', discos=[-.07, .07], rd=.16, filete='vermelho'); roda(c.r, .192, 'rw', 'd5', discos=[.098], rd=.11, coroa=.126, filete='vermelho'); garfo(c, 'inv', re=.0225, bainha='motorPreto', tubo_='ouro', mesa='motorPreto')
    for s in LADOS: freio(c.eixoF, s * .07, .16, .35, 'garfo', 'motorPreto', s, 1.05)
    freio(c.eixoR, .098, .11, 1.2, 'balanca', tam=.75); paralama(c, -1.0, .55, .14, 'cor', ponta=.5, fundo=.36); mao, pt = guidao(c, 'semi', larg=.325, sobe=.035, recua=.085, base=.02); relogio(c, a=-.045, b=.1, w=.15, h=.085); espelhosPequenos(pt)
    perim(c, 'aluminio', ye=.8, x=.142, esp=.046, zs=-.58, ys=.88); balanca(c, 'treliça', 'aluminio', x=.128, xp=.1, alt=.075); corrente(c, -.128, protetor='carbono'); amortecedor((0, .44, -.31), (0, .74, -.22), 'mola', r=.038, fio=.0085, voltas=5.5, corpo='ouro'); multi(4, .16, 0, .42, .108, 'motor', 'aco', junta=(-.03, .24, -.08), alt=.25, zc=.03); radiador(.56, .36, .34, .28, -.2); miolo(.58, .78, .1, -.32, -.1)
    p = (-.165, .36, -.3); d = (-.1, .42, -1); tubo([(-.03, .24, -.08), (-.07, .245, -.15), (-.135, .29, -.23), (-.162, .345, -.285)], .031, 'aco', n=12, seg=6); caixa((-.02, .235, -.14), (.2, .07, .16), 'motorPreto', bisel=.02, seg=2); ponteira('esport', p, d, r=.058, L=.29, mat='aco', oval=1.35, bocal='carbono', capa='carbono', liga=.03); escapesOficina(p, d, .03)
    pedal(.43, -.24, x=.215, xm=.125, tras=(.6, -.52), borr=False); ds = descanso((.11, .3, -.14), .29)
    tq = tanque([(-.18, .82, .075, .78, .72), (-.1, .885, .12, .81, .72), (.02, .955, .18, .86, .73), (.13, .985, .205, .875, .75), (.23, .97, .175, .865, .77), (.31, .92, .1, .85, .79)], 'cor', vl={2: .6, 3: .7}); tampaTanque((0, .969, .14), (0, .99, -.05), mat='motorPreto')
    cola(tq, [(-.12, .83, .01), (.02, .9, .04), (.18, .91, .03), (.25, .895, .01), (.18, .888, .03), (.03, .872, .04), (-.1, .812, .01)], 'azul', folga=.002)
    # lateral em duas camadas, com guelras
    f = Forma([(-.15, .32, .15), (-.1, .45, .175), (.05, .27, .165), (.05, .4, .205), (.05, .58, .19), (.25, .3, .17), (.25, .45, .226), (.25, .65, .24), (.25, .8, .2), (.4, .45, .2), (.42, .62, .24), (.42, .8, .215), (.42, .92, .175), (.6, .8, .16), (.6, .92, .13), (.72, .84, .085), (.55, .68, .19), (.15, .75, .19)])
    ba = painel([(-.19, .4, .02), (-.13, .29, .05), (.06, .232, .07), (.26, .25, .06), (.37, .34, .06), (.455, .485, .02), (.375, .53, .03), (.35, .6, .03), (.24, .565, .06), (.1, .54, .05), (-.01, .575, .04), (-.12, .52, .05)], lambda z, y: f(z, y) + .001, 'cor', vincos=[([(-.17, .43), (.05, .42), (.25, .44), (.43, .5)], .012, .05)], faixas=[([(.46, .5, .01), (.4, .43, .03), (.27, .36, .03), (.02, .335, .02), (-.17, .38, .01), (-.13, .33, .02), (.05, .285, .03), (.27, .3, .03), (.38, .39, .02)], 'azul'), ([(.33, .315, .01), (.24, .275, .02), (.05, .262, .02), (-.1, .295, .01), (.04, .245, .02), (.26, .255, .03)], 'vermelho')], borda=.005)
    painel([(.02, .56, .03), (.1, .47, .03), (.26, .5, .03), (.42, .56, .03), (.42, .72, .03), (.28, .74, .03), (.12, .7, .04)], lambda z, y: f(z, y) - .026, 'cor2', furos=[[(.16, .55, .012), (.3, .6, .012), (.29, .56, .012), (.17, .515, .012)], [(.13, .62, .012), (.29, .66, .012), (.29, .625, .012), (.14, .583, .012)]])
    ab = painel([(.1, .73, .03), (.24, .79, .05), (.4, .9, .05), (.52, .935, .03), (.66, .875, .02), (.735, .825, .012), (.62, .755, .05), (.54, .64, .05), (.46, .52, .03), (.38, .555, .03), (.37, .64, .04), (.26, .68, .04), (.13, .665, .03)], f, 'cor', vincos=[([(.12, .72), (.3, .75), (.5, .81), (.72, .835)], .014, .055), ([(.44, .55), (.48, .68), (.6, .78)], .009, .045)], faixas=[([(.12, .7, .01), (.28, .715, .03), (.4, .7, .02), (.43, .57, .02), (.47, .55, .01), (.5, .66, .03), (.46, .75, .04), (.3, .75, .03)], 'azul')], borda=.005)
    chapa([(.2, .25, .04), (.05, .2, .03), (-.14, .235, .03), (-.12, .28, .02), (.18, .3, .02)], -.13, .13, 'cor2', bisel=.03, seg=2)
    # bico com os dois olhos de LED
    nz = nariz([(.32, .93, .15, .88, .8), (.46, .95, .18, .885, .785), (.6, .93, .155, .87, .775), (.72, .89, .1, .848, .775), (.81, .845, .035, .825, .785)], lambda i, j: 'cor' if j in (0, 1, 2) else 'brilho', vl={3: .8, 1: .3})
    for s in LADOS:
        tubo([(s * .036, .826, .795), (s * .078, .843, .745), (s * .12, .862, .665), (s * .148, .885, .585)], [.7, 1.2, 1.1, .4], 'brilho', n=8, seg=4, sec=(.012, .021)); tubo([(s * .042, .835, .798), (s * .084, .854, .744), (s * .124, .874, .666), (s * .15, .895, .594)], [.6, 1, 1, .4], 'led', 'luzFb', n=6, seg=4, sec=(.0055, .006)); torno([(.02, -.03), (.021, 0), (.015, .006), (0, .008)], (s * .066, .838, .757), 'refletor', n=14, eixo=(s * .5, 0, 1)); torno([(.012, .005), (0, .0095)], (s * .066, .838, .757), 'lente', 'luzFb', n=12, eixo=(s * .5, 0, 1))
        caixa((s * .045, .792, .765), (.06, .026, .05), 'sulco', rot=(.1, s * .6, 0), bisel=.008, seg=2)
        tubo([(s * .13, .955, .5), (s * .2, 1.0, .485), (s * .25, 1.02, .47)], [1.2, 1, .9], 'preto', 'espb0', n=8, sec=(.013, .008)); gaiola([[(s_ + 0, y, z) for s_, y, z in ((0, .026, 0), (.03, .024, 0), (.052, .01, 0), (.045, -.02, 0), (0, -.026, 0))]] * 2, 'preto', 'espb0') if False else caixa((s * .295, 1.03, .455), (.13, .06, .05), 'cor', 'espb0', rot=(.1, s * -.25, 0), bisel=.018, seg=3); caixa((s * .293, 1.03, .4285), (.112, .044, .004), 'espelho', 'espb0', rot=(.1, s * -.25, 0), bisel=.001); caixa((s * .32, 1.012, .474), (.05, .008, .02), 'laranja', 'espb0', rot=(.1, s * -.25, 0), bisel=.002)
    bolha([(.92, .665, .085, .05), (.985, .575, .12, .075), (1.045, .48, .135, .085), (1.09, .4, .125, .07), (1.105, .36, .1, .045)]); gaiola([S(.3, (0, .94), (.09, .935), (.13, .91), (.1, .86), (0, .85)), S(.5, (0, .96), (.09, .955), (.12, .93), (.1, .88), (0, .87))], 'preto', sub=1)
    # banco e rabeta empinada
    banco([(-.45, .875, .1, .8), (-.42, .86, .125, .79), (-.3, .83, .138, .765), (-.18, .825, .11, .755), (-.12, .835, .07, .76)]); fl = Forma([(-.25, .76, .125), (-.45, .82, .135), (-.65, .92, .1), (-.88, 1.0, .04), (-.35, .7, .12), (-.55, .8, .12), (-.75, .92, .075)])
    ra = painel([(-.22, .775, .02), (-.42, .855, .04), (-.6, .95, .04), (-.88, 1.035, .012), (-.89, 1.005, .012), (-.7, .9, .05), (-.52, .79, .05), (-.34, .71, .04), (-.25, .72, .03)], fl, 'cor', vincos=[([(-.24, .76), (-.5, .84), (-.89, 1.02)], .01, .035)], faixas=[([(-.24, .755, .01), (-.44, .81, .02), (-.68, .92, .01), (-.52, .81, .02), (-.36, .73, .02), (-.27, .73, .01)], 'azul')])
    gaiola([S(-.9, (0, 1.035), (.015, 1.034), (.03, 1.028), (.025, 1.005), (0, 1.0)), S(-.7, (0, 1.0), (.05, .998), (.075, .98), (.06, .92), (0, .91)), S(-.5, (0, .93), (.08, .925), (.11, .9), (.09, .82), (0, .81)), S(-.34, (0, .8), (.09, .8), (.115, .78), (.09, .72), (0, .71))], lambda i, j: 'cor' if j < 2 else 'preto', sub=2); banco([(-.74, 1.03, .04, .99), (-.68, 1.03, .07, .97), (-.54, .98, .09, .91), (-.47, .945, .07, .88)])
    q = lanterna(1.012, -.895, .032, .012); placa(.79, -.97, .34, braco=(0, .95, -.76))
    for s in LADOS: pisca((s * .035, .87, -.89), s, 'body', .035, 'led', tras=True)
    nome(ba, 'GAVIÃO', .13, .465, .052, 'letra2', gira=.05); nome(ra, '1000', -.55, .87, .032, 'letra2', gira=-.42)
    return dict(c=c, seat=(0, .865, -.3), hand=mao, peg=(.215, .448, -.24), lean=.68, carga=(0, 1.04, -.64), farol=V(0, .84, .86), tras=q, descanso=ds)
