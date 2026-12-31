"""Junta as peças de cada moto, assa a sombra dos cantos (oclusão) e grava public/assets/motos-XXXXXXXX.js"""
import gzip, json, base64, hashlib, glob, re, os, time, subprocess, sys
import meshoptimizer
from base import *
import motos
RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); ESC = 8000
FRENTE = ('fr', 'garfo', 'esp0', 'esp1', 'luzF', 'vidroF'); BASE = ('body', 'balanca', 'fr', 'garfo', 'rw', 'fw', 'descanso', 'esc0', 'esp0', 'espb0', 'luzF', 'luzFb', 'luzT')
def enxuga(o):
    """tira triângulos que quase não mudam a forma, só das peças com bastante"""
    d = bpy.context.evaluated_depsgraph_get(); m = o.evaluated_get(d).to_mesh(); m.calc_loop_triangles(); n = len(m.loop_triangles)
    if o['g'] in ('luzF', 'luzFb', 'luzT', 'vidro', 'vidroF') or n < 130 or o.get('fino') or len(o.data.materials) > 1: return # lataria com adesivo fica inteira, senão a faixa afunda
    k = o.modifiers.new('d', 'DECIMATE'); k.ratio = .5 if n > 900 else .6 if n > 350 else .72
def junta():
    G = {}; d = bpy.context.evaluated_depsgraph_get()
    for o in list(bpy.context.scene.collection.objects): enxuga(o)
    d = bpy.context.evaluated_depsgraph_get()
    for o in list(bpy.context.scene.collection.objects):
        me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); me.transform(o.matrix_world); me.shade_smooth() if hasattr(me, 'shade_smooth') else None; me.set_sharp_from_angle(angle=math.radians(o['ang'])); chanfro = any(m.type == 'BEVEL' for m in o.modifiers); q = bpy.data.objects.new('q', me); q['g'] = o['g']; q['ch'] = chanfro; G.setdefault(o['g'], []).append(q)
    for o in list(bpy.context.scene.collection.objects): bpy.data.objects.remove(o)
    R = {}
    for g, L in G.items():
        P = []; F = []; M = []; N = []
        for q in L:
            bpy.context.scene.collection.objects.link(q)
            if q['ch']: w = q.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True
        dg = bpy.context.evaluated_depsgraph_get()
        for q in L:
            e = q.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); k = len(P); P += [tuple(v.co) for v in me.vertices]; cn = me.corner_normals; nm = [NOMES.index(m.name) for m in me.materials]
            for t in me.loop_triangles: F.append(tuple(k + i for i in t.vertices)); M.append(nm[t.material_index]); N += [tuple(cn[l].vector) for l in t.loops]
            e.to_mesh_clear()
        for q in L: bpy.data.objects.remove(q)
        R[g] = (np.array(P, np.float32), np.array(F, np.int32), np.array(M, np.uint8), np.array(N, np.float32).reshape(-1, 3, 3))
    return R
def assa(R, c):
    """oclusão por vértice com o Cycles"""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 96; s.cycles.use_denoising = False; W = bpy.data.worlds.new('w'); s.world = W; W.light_settings.distance = .22; s.render.bake.target = 'VERTEX_COLORS'; O = {}; A = {}
    for g, (P, F, M, N) in R.items():
        me = bpy.data.meshes.new(g); me.from_pydata(P.tolist(), [], F.tolist()); me.materials.append(bpy.data.materials['preto']); me.shade_smooth(); a = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = a; o = bpy.data.objects.new(g, me); s.collection.objects.link(o); O[g] = o
    def passo(alvos, junto):
        for g, o in O.items(): o.hide_render = g not in junto and g not in alvos; o.select_set(g in alvos)
        bpy.context.view_layer.objects.active = O[alvos[0]]; bpy.ops.object.bake(type='AO')
        for g in alvos: v = np.zeros(len(O[g].data.vertices) * 4, np.float32); O[g].data.color_attributes['ao'].data.foreach_get('color', v); A[g] = v.reshape(-1, 4)[:, 0]
    fixo = [g for g in BASE if g in O and g not in ('rw', 'fw')]; passo(fixo, fixo + [g for g in ('rw', 'fw')])
    for g in ('rw', 'fw'): passo([g], [])
    for g in ('esc1', 'esc2', 'esp1'): passo([g], [x for x in fixo if x not in ('esc0', 'esp0')])
    for g in O: A.setdefault(g, np.ones(len(O[g].data.vertices)))
    return A
def zig(a): a = a.astype(np.int32); return ((a << 1) ^ (a >> 31)).astype(np.uint32)
def octa(n): # normal em dois bytes
    n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-9); x, y, z = n.T; d = z < 0; sx, sy = np.where(x >= 0, 1, -1), np.where(y >= 0, 1, -1); return np.round(np.c_[np.where(d, (1 - abs(y)) * sx, x), np.where(d, (1 - abs(x)) * sy, y)] * 127).astype(np.int32)
def pacote(P, F, M, N, A):
    """vértices únicos por posição, normal e material; tudo em bytes, guardando só a diferença pro anterior"""
    p = np.round(P * ESC).astype(np.int32)[F].reshape(-1, 3); n = octa(N.reshape(-1, 3)); m = np.repeat(M.astype(np.int32), 3); a = np.round(np.clip(A, 0, 1)[F].reshape(-1) * 40).astype(np.int32)
    _, prim, inv = np.unique(np.c_[p, m, n], axis=0, return_index=True, return_inverse=True); t = inv.reshape(-1, 3); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    f = t.reshape(-1).astype(np.uint32); g = np.zeros_like(f); meshoptimizer.optimize_vertex_cache(g, f, len(f), len(prim)); f = g.astype(np.int64)
    u, pr = np.unique(f, return_index=True); ordem = u[np.argsort(pr)]; novo = np.full(len(prim), -1); novo[ordem] = np.arange(len(ordem)); f = novo[f]; k = prim[ordem]; p, n, m, a = p[k], n[k], m[k], a[k]; nv = len(k)
    alto = np.maximum.accumulate(np.r_[-1, f])[:-1]; d = np.where(f > alto, 0, alto + 1 - f) # 0 = vértice novo
    dp = zig(np.diff(np.r_[np.zeros((1, 3), int), p], axis=0)); dn = np.diff(np.r_[np.zeros((1, 2), int), n], axis=0) & 255; da = np.diff(np.r_[0, a]) & 255; B = [dp[:, i] & 255 for i in range(3)] + [dp[:, i] >> 8 for i in range(3)] + [dn[:, 0], dn[:, 1], m, da, d & 255, d >> 8]
    assert all(b.max() < 256 for b in B), [int(b.max()) for b in B]; return nv, len(f), b''.join(b.astype(np.uint8).tobytes() for b in B)
def uma(nome):
    t = time.time(); limpa(); info = motos.MOTOS[nome](); c = info['c']
    for o in bpy.context.scene.collection.objects:
        if o['g'] == 'rw': o.matrix_world = Matrix.Translation(Vector(c.eixoR))
        elif o['g'] == 'fw': o.matrix_world = Matrix.Translation(Vector(c.eixoF))
    bpy.context.view_layer.update(); cores = {i: MATS[n] for i, n in enumerate(NOMES)}; R = junta(); A = assa(R, c); H = V(0, c.yh, c.zh); rot = np.array(Matrix.Rotation(c.ang, 3, 'X')); piv = V(0, *c.pivo); ds = V(*info['descanso']); partes = {}; bruto = b''; tri = {}
    for g, (P, F, M, N) in sorted(R.items()):
        if g in FRENTE: P = (P - H) @ rot.T; N = N @ rot.T
        elif g == 'fw': P = P - c.eixoF
        elif g == 'rw': P = P - c.eixoR
        elif g == 'balanca': P = P - piv
        elif g == 'descanso': P = P - ds
        nv, ni, b = pacote(P.astype(np.float64), F, M, N, A[g]); partes[g] = [nv, ni, len(bruto)]; bruto += b; tri[g] = ni // 3
    r4 = lambda v: [round(float(x), 4) for x in v]; j = dict(yh=round(c.yh, 4), zh=round(c.zh, 4), ang=c.ang, L=round(c.L, 4), off=c.off, r=c.r, rf=c.rf, pivo=r4(piv), ds=r4(ds), seat=r4(info['seat']), hand=r4(info['hand']), peg=r4(info['peg']), lean=info['lean'], carga=r4(info['carga']), farol=r4((info['farol'] - H) @ rot.T if 'luzF' in R else info['farol']), farolNoCorpo='luzF' not in R, tras=r4(info['tras']), partes=partes, cores=[[f'{v[0]:06x}', v[1], v[2]] for v in cores.values()], dados=base64.b64encode(bruto).decode())
    vis = sum(v for k, v in tri.items() if k not in ('esc1', 'esc2', 'esp1')); print(f'{nome}: {vis} triângulos na tela, {len(bruto) // 1024} KB, {time.time() - t:.0f}s', flush=True); return j
def faz(nomes, tmp='/tmp'):
    pasta = os.environ.get('PARTES', os.path.join(tmp, 'motos-partes')); os.makedirs(pasta, exist_ok=True)
    if nomes and nomes[0] == 'junta': return grava(pasta)
    for n in nomes or list(motos.MOTOS): json.dump(uma(n), open(f'{pasta}/{n}.json', 'w'))
def grava(pasta):
    """um arquivo por moto; o nome leva um código do conteúdo pra o navegador nunca usar um velho"""
    sai = RAIZ + '/public/assets/motos'; os.makedirs(sai, exist_ok=True); [os.remove(f) for f in glob.glob(sai + '/*.js')]; L = {}; b = z = 0
    for n in motos.MOTOS:
        txt = f'(window.MOTOS=window.MOTOS||{{}}).{n}=' + open(f'{pasta}/{n}.json').read().replace(', ', ',').replace(': ', ':') + ';\n'; L[n] = f'{n}-{hashlib.sha256(txt.encode()).hexdigest()[:8]}'; open(f'{sai}/{L[n]}.js', 'w').write(txt); b += len(txt); z += len(gzip.compress(txt.encode(), 9))
    open(RAIZ + '/src/modelos/lista.ts', 'w').write('// Gerado por ferramentas/motos/exporta.py: não mexer à mão.\nexport const ESCALA = %d;\nexport const MATERIAIS = %s;\nexport const ARQUIVOS: Record<string, string> = %s;\n' % (ESC, json.dumps(NOMES), json.dumps(L))); print(f'{len(L)} motos: {b // 1024} KB, {z // 1024} KB comprimido'); import leve; leve.todas()
