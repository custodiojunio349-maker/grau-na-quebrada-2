"""Assa a sombra dos cantos e grava public/assets/carros/carros-XXXXXXXX.js  (python exporta.py)"""
import warnings; warnings.filterwarnings('ignore')
import os, sys, json, base64, hashlib, glob, gzip, time
import carros as K
from base import *
import importlib.util
_s = importlib.util.spec_from_file_location('exp_motos', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'motos', 'exporta.py')); E = importlib.util.module_from_spec(_s); _s.loader.exec_module(E)
E.ESC = 4000 # carro é grande: passos de um quarto de milímetro
def assa(R):
    """oclusão por vértice; o que é colado na lataria não faz sombra nela. O chão entra na conta pra escurecer embaixo"""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 64; W = bpy.data.worlds.new('w'); s.world = W; W.light_settings.distance = .55; s.render.bake.target = 'VERTEX_COLORS'; A = {}; O = {}
    me = bpy.data.meshes.new('chao'); me.from_pydata([(-6, 0, -6), (-6, 0, 6), (6, 0, 6), (6, 0, -6)], [], [(0, 1, 2, 3)]); s.collection.objects.link(bpy.data.objects.new('chao', me))
    for g, (P, F, M, N) in R.items():
        if 'cola' in g: A[g] = np.ones(len(P)); continue
        me = bpy.data.meshes.new(g); me.from_pydata(P.tolist(), [], F.tolist()); me.materials.append(bpy.data.materials['preto']); me.shade_smooth(); a = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = a; o = bpy.data.objects.new(g, me); s.collection.objects.link(o); O[g] = o
    for g, o in O.items():
        for q, w in O.items(): w.select_set(q == g)
        bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO'); v = np.zeros(len(o.data.vertices) * 4, np.float32); o.data.color_attributes['ao'].data.foreach_get('color', v); A[g] = np.clip(v.reshape(-1, 4)[:, 0] * 1.12, 0, 1)
    return A
def uma(q):
    nome, nivel = q; perto = nivel == 'perto'; t = time.time(); C = K.monta('seda' if nome == 'viatura' else nome, perto, nome == 'viatura', nivel == 'mini'); R = E.junta(); A = assa(R) if nome != 'roda' else {g: np.ones(len(r[0])) for g, r in R.items()}
    if nome == 'viatura': R = {g: r for g, r in R.items() if g.startswith('extra')}
    P = []; F = []; M = []; N = []; a = []; k = 0
    for g in sorted(R): p, f, m, n = R[g]; P.append(p); F.append(f + k); M.append(m); N.append(n); a.append(A[g]); k += len(p)
    nv, ni, b = E.pacote(np.concatenate(P).astype(np.float64), np.concatenate(F), np.concatenate(M), np.concatenate(N), np.concatenate(a)); print(f'{nome} {nivel}: {ni // 3} triângulos, {nv} pontos, {len(b) // 1024} KB, {time.time() - t:.0f}s', flush=True); return nome + ('' if perto else '_' + nivel), nv, ni, b
if __name__ == '__main__':
    import pickle, subprocess, tempfile
    if len(sys.argv) > 2: pickle.dump(uma((sys.argv[1], sys.argv[2])), open(sys.argv[3], 'wb')); sys.exit()
    T = [(n, p) for n in [*K.CARROS, 'viatura', 'roda'] for p in ('perto', 'longe', 'mini') if p == 'perto' or n != 'roda']; pasta = tempfile.mkdtemp(); fila = list(T); vivos = []
    while fila or vivos: # três de cada vez, cada um no seu Blender
        while fila and len(vivos) < 3: n, p = fila.pop(0); vivos.append(subprocess.Popen([sys.executable, __file__, n, p, f'{pasta}/{n}_{p}'], stderr=subprocess.DEVNULL))
        time.sleep(.2); vivos = [v for v in vivos if v.poll() is None]
    S = [pickle.load(open(f'{pasta}/{n}_{p}', 'rb')) for n, p in T]
    bruto = b''; partes = {}
    for n, nv, ni, b in S: partes[n] = [nv, ni, len(bruto)]; bruto += b
    K.limpa(); j = dict(escala=E.ESC, partes=partes, cores=[[f'{base_c[0]:06x}', base_c[1], base_c[2]] for base_c in (MATS[n] for n in NOMES)], nomes=NOMES, medidas={n: dict(c=C['C'], l=C['L'], rr=C['rr'], eixos=C['eixos']) for n, (C, _) in K.CARROS.items()}, dados=base64.b64encode(bruto).decode())
    txt = 'window.CARROS=' + json.dumps(j, ensure_ascii=False, separators=(',', ':')) + ';\n'; sai = E.RAIZ + '/public/assets/carros'; os.makedirs(sai, exist_ok=True); [os.remove(f) for f in glob.glob(sai + '/*.js')]; h = 'carros-' + hashlib.sha256(txt.encode()).hexdigest()[:8]; open(f'{sai}/{h}.js', 'w').write(txt)
    open(E.RAIZ + '/src/modelos/listaCarros.ts', 'w').write(f"// Gerado por ferramentas/carros/exporta.py: não mexer à mão.\nexport const ARQUIVO_CARROS = '{h}';\n"); print(f'{len(txt) // 1024} KB, {len(gzip.compress(txt.encode(), 9)) // 1024} KB comprimido')
