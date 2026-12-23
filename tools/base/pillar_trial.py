# usage: pillar_trial.py src_built.glb dst.glb pillar_top  -- lifts the figure onto a stone pillar (trial only)
import sys, numpy as np, trimesh, warnings
warnings.filterwarnings('ignore')
src, dst, top = sys.argv[1], sys.argv[2], float(sys.argv[3])
s = trimesh.load(src, process=False)
bs = s.geometry[s.graph['shared_base'][1]].copy(); bs.apply_transform(s.graph['shared_base'][0])
sc = s.geometry[s.graph['sculpt'][1]].copy(); sc.apply_transform(s.graph['sculpt'][0])
cx = (bs.vertices[:, 0].min() + bs.vertices[:, 0].max()) / 2; cz = (bs.vertices[:, 2].min() + bs.vertices[:, 2].max()) / 2
base_top = bs.vertices[:, 1].max()
h = top - base_top
# the figure stands on the pillar top; the feet sit at the pillar top
sc.apply_translation([0, h, 0])
pil = trimesh.creation.cylinder(radius=0.24, height=h, sections=64); pil.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0]))
pil.apply_translation([cx, base_top + h / 2, cz])
pil.visual = trimesh.visual.color.ColorVisuals(pil, vertex_colors=np.tile([120, 116, 108, 255], (len(pil.vertices), 1)).astype(np.uint8))
out = trimesh.Scene()
out.add_geometry(sc, node_name='sculpt', geom_name='sculpt')
out.add_geometry(bs, node_name='shared_base', geom_name='shared_base')
out.add_geometry(pil, node_name='pillar', geom_name='pillar')
out.export(dst)
print('pillar h %.3f on base top %.3f, figure lifted %.3f' % (h, base_top, h))
