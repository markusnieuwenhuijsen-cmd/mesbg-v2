import sys, numpy as np, trimesh, warnings
warnings.filterwarnings('ignore')
# usage: rim10.py src dst rb mode target
#   mode 'base': scale so the lowest slice (base) has radius target; mode 'height': total height target; mode 'none'
src, dst, rb, mode, target = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4], float(sys.argv[5])
HT, RINGF = 0.06, 0.92
s = trimesh.load(src, process=False)
parts = []
if isinstance(s, trimesh.Scene):
    for node in s.graph.nodes_geometry:
        T, gname = s.graph[node]
        geo = s.geometry[gname].copy(); geo.apply_transform(T); parts.append(geo)
else:
    parts = [s.copy()]
# the sculpt is the part with the texture (the old shared base, if any, is plain colour)
tex = [p for p in parts if isinstance(p.visual, trimesh.visual.texture.TextureVisuals)]
g = max(tex or parts, key=lambda p: len(p.faces)).copy()
def sl_info(v):
    y = v[:, 1]; lo, hi = y.min(), y.max(); H = hi - lo
    sl = v[y < lo + 0.02 * H]
    cx, cz = (sl[:, 0].min() + sl[:, 0].max()) / 2, (sl[:, 2].min() + sl[:, 2].max()) / 2
    return lo, H, cx, cz, np.hypot(sl[:, 0] - cx, sl[:, 2] - cz).max()
lo, H, cx, cz, R = sl_info(g.vertices)
k = {'base': target / R, 'height': target / H, 'none': 1.0}[mode]
M = np.eye(4); M[:3, :3] *= k
M[:3, 3] = [cx, lo, cz] - k * np.array([cx, lo, cz])
g.apply_transform(M)
lo, H, cx, cz, R = sl_info(g.vertices)
v = g.vertices; y = v[:, 1]
fc = v[g.faces].mean(1); frad = np.hypot(fc[:, 0] - cx, fc[:, 2] - cz)
up = g.face_normals[:, 1] > 0.7
ring = up & (frad > 0.8 * R) & (frad < 0.95 * R) & (fc[:, 1] < lo + 0.15 * H)
gY = float(np.median(fc[ring, 1])) if ring.any() else lo + 0.1
cut = ((frad > RINGF * R) & (fc[:, 1] < gY + 0.02)) | ((frad > rb * 1.0) & (fc[:, 1] < gY + 0.03))
cut = cut | (fc[:, 1] < gY - HT)
g.update_faces(~cut); g.remove_unreferenced_vertices()
base = trimesh.creation.cylinder(radius=rb, height=HT, sections=96)
base.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0]))
base.apply_translation([cx, gY - HT / 2, cz])
base.visual = trimesh.visual.color.ColorVisuals(base, vertex_colors=np.tile([16, 15, 14, 255], (len(base.vertices), 1)).astype(np.uint8))
# lift so the lowest point is on the table
dy = -min(g.vertices[:, 1].min(), base.vertices[:, 1].min())
g.apply_translation([0, dy, 0]); base.apply_translation([0, dy, 0])
out = trimesh.Scene()
out.add_geometry(g, node_name='sculpt', geom_name='sculpt')
out.add_geometry(base, node_name='shared_base', geom_name='shared_base')
out.export(dst)
print('k %.3f R %.3f gY %.3f textured %s' % (k, R, gY, bool(tex)))
