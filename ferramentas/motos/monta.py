"""Uso: python monta.py ver NOME [angulo] arquivo.png  |  python monta.py exporta [NOME...]"""
import warnings; warnings.filterwarnings("ignore")
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
import motos
FRENTE = ('fr', 'garfo', 'fw', 'esp0', 'esp1')
def poe_rodas(c):
    """as rodas são feitas na origem: leva pro lugar"""
    for o in list(bpy.context.scene.collection.objects):
        if o['g'] == 'rw': o.matrix_world = Matrix.Translation(Vector(c.eixoR))
        elif o['g'] == 'fw': o.matrix_world = Matrix.Translation(Vector(c.eixoF))
def ver(nome, ang, arq, w=1100, h=700, amostras=24, alvo=(0, .58, 0), dist=3.0, alt=.25):
    limpa(); t = time.time(); info = motos.MOTOS[nome](); c = info['c']; poe_rodas(c); d = bpy.context.evaluated_depsgraph_get(); n = {}
    for o in bpy.context.scene.collection.objects:
        g = o['g']; o.hide_render = g in ('esc1', 'esc2', 'esp1'); m = o.evaluated_get(d).to_mesh(); m.calc_loop_triangles(); n[g] = n.get(g, 0) + len(m.loop_triangles)
    print(nome, 'triângulos', sum(n.values()), n, 'em %.1fs' % (time.time() - t))
    for o in bpy.context.scene.collection.objects:
        o.data.set_sharp_from_angle(angle=math.radians(o['ang']))
        if o.modifiers and any(m.type == 'BEVEL' for m in o.modifiers): k = o.modifiers.new('w', 'WEIGHTED_NORMAL'); k.keep_sharp = True
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = amostras; s.cycles.use_denoising = True; s.render.resolution_x, s.render.resolution_y = w, h; s.render.filepath = arq; s.view_settings.view_transform = 'Standard'
    W = bpy.data.worlds.new('w'); s.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.75, .82, .92, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .7
    def luz(p, e, t):
        L = bpy.data.lights.new('l', 'AREA'); L.energy = e; L.size = t; o = bpy.data.objects.new('l', L); s.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, .5, 0)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
    luz((2.5, 3.2, 1.8), 190, 1.6); luz((-3, 2.5, -1), 90, 2); luz((0, 3.8, -.5), 90, 2.4)
    me = bpy.data.meshes.new('chao'); me.from_pydata([(-9, 0, -9), (-9, 0, 9), (9, 0, 9), (9, 0, -9)], [], [(0, 1, 2, 3)]); mt = bpy.data.materials.new('chao'); mt.use_nodes = True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.32, .33, .35, 1); mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .7; me.materials.append(mt); o = bpy.data.objects.new('chao', me); s.collection.objects.link(o)
    for A, q, L in (ang if isinstance(ang, (list, tuple)) else ((ang, arq, w),)):
        s.render.resolution_x = L; s.render.filepath = q; C = bpy.data.cameras.new('c'); C.lens = 52 * 1100 / 900 if L < 800 else 52; C.sensor_fit = 'VERTICAL'; C.sensor_height = 24; co = bpy.data.objects.new('c', C); s.collection.objects.link(co); s.camera = co; al = Vector(alvo); p = al + Vector((cos(A) * dist, alt * dist, sin(A) * dist)); f = (al - p).normalized(); r = f.cross(Vector((0, 1, 0))).normalized(); u = r.cross(f); co.matrix_world = Matrix.Translation(p) @ Matrix((r, u, -f)).transposed().to_4x4()
        bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    if sys.argv[1] == 'ver': ver(sys.argv[2], float(sys.argv[3]), sys.argv[4], **({k: eval(v) for k, v in (a.split('=') for a in sys.argv[5:])}))
    elif sys.argv[1] == 'tres': n = sys.argv[2]; b = sys.argv[3] + '_' + n; ver(n, ((0, b + '_a.png', 900), (.85, b + '_b.png', 700), (3.85, b + '_c.png', 700)), '', h=620, amostras=10, dist=3.35, alvo=(0, .64, 0))
    else: import exporta; exporta.faz(sys.argv[2:])
