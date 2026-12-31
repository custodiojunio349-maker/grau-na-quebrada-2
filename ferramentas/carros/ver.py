"""python ver.py NOME|todos arquivo.png [longe]  — foto de conferência"""
import sys, warnings; warnings.filterwarnings('ignore')
import carros as K
from base import *
def cena(nome, arq, longe=False, angs=((.75, 760), (3.9, 760)), amostras=14):
    C = K.monta('seda' if nome == 'viatura' else nome, not longe, nome == 'viatura', 'mini' in sys.argv); d = bpy.context.evaluated_depsgraph_get(); s = bpy.context.scene; n = {}
    for o in s.collection.objects:
        m = o.evaluated_get(d).to_mesh(); m.calc_loop_triangles(); n[o['g']] = n.get(o['g'], 0) + len(m.loop_triangles); o.data.set_sharp_from_angle(angle=math.radians(o['ang']))
    print(nome, 'longe' if longe else 'perto', n, flush=True)
    if nome != 'roda' and not longe:
        L = list(s.collection.objects); K.PERTO = not longe; K.roda(); R = [o for o in s.collection.objects if o not in L]
        for o in R: o.data.set_sharp_from_angle(angle=math.radians(o['ang'])); o.hide_render = True
        for z in C['eixos']:
            for l in (1, -1):
                for o in R: q = bpy.data.objects.new('r', o.data); s.collection.objects.link(q); q.matrix_world = Matrix.Translation((l * (C['L'] - .125), C['rr'], z)) @ (Matrix.Rotation(pi if l < 0 else 0, 4, 'Y')) @ Matrix.Scale(C['rr'] / .32, 4)
    c = bpy.data.materials['cor'].node_tree.nodes['Principled BSDF']; c.inputs['Base Color'].default_value = {'hatch': (.45, .02, .02, 1), 'seda': (.35, .37, .4, 1), 'picape': (.03, .1, .3, 1), 'perua': (.05, .16, .1, 1), 'bau': (.7, .7, .68, 1)}.get(nome, (.8, .8, .78, 1)); c.inputs['Roughness'].default_value = .22
    s.render.engine = 'CYCLES'; s.cycles.samples = amostras; s.cycles.use_denoising = True; s.view_settings.view_transform = 'Standard'; W = bpy.data.worlds.new('w'); s.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.75, .82, .92, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .7
    for p, e, t in (((4, 5, 3), 230, 3), ((-5, 4, -2), 120, 3), ((0, 6, 0), 90, 4)): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = t; o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, .6, 0)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
    me = bpy.data.meshes.new('chao'); me.from_pydata([(-19, 0, -19), (-19, 0, 19), (19, 0, 19), (19, 0, -19)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new('chao', me); s.collection.objects.link(o)
    for i, (A, L) in enumerate(angs):
        s.render.resolution_x, s.render.resolution_y = L, 480; s.render.filepath = arq.replace('.png', f'{i}.png'); k = bpy.data.cameras.new('c'); k.lens = 40; o = bpy.data.objects.new('c', k); s.collection.objects.link(o); s.camera = o; t = Vector((0, .75 if nome != 'bau' else 1.2, 0)); D = 6.4 if nome != 'bau' else 8.4; D = 1.4 if nome == 'roda' else D; t = Vector((0, 0, 0)) if nome == 'roda' else t; p = t + Vector((sin(A) * D, D * .24, cos(A) * D)); f = (t - p).normalized(); r = f.cross(Vector((0, 1, 0))).normalized(); u = r.cross(f); o.matrix_world = Matrix.Translation(p) @ Matrix((r, u, -f)).transposed().to_4x4(); bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    for n in (['hatch', 'seda', 'picape', 'perua', 'bau'] if sys.argv[1] == 'todos' else sys.argv[1].split(',')): cena(n, sys.argv[2].replace('.png', f'_{n}.png'), 'longe' in sys.argv or 'mini' in sys.argv)
