import sys, numpy as np, trimesh, warnings
warnings.filterwarnings('ignore')
src, dst, hT, ringf, rb, fsc = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5]), float(sys.argv[6])
s = trimesh.load(src, process=False)
g = s.dump(concatenate=True) if isinstance(s, trimesh.Scene) else s
g = g.copy()
v = g.vertices; y = v[:, 1]; lo, hi = y.min(), y.max(); H = hi - lo
sl = v[y < lo + 0.02 * H]
cx, cz = (sl[:, 0].min() + sl[:, 0].max()) / 2, (sl[:, 2].min() + sl[:, 2].max()) / 2
rr = np.hypot(v[:, 0] - cx, v[:, 2] - cz)
R = rr[y < lo + 0.02 * H].max()
fc = v[g.faces].mean(1)
frad = np.hypot(fc[:, 0] - cx, fc[:, 2] - cz)
up = g.face_normals[:, 1] > 0.7
ring = up & (frad > 0.8 * R) & (frad < 0.95 * R)
gY = float(np.median(fc[ring, 1])) if ring.any() else lo + 0.1
cut = ((frad > ringf * R) & (fc[:, 1] < gY + 0.02)) | ((frad > rb * 1.0) & (fc[:, 1] < gY + 0.03))
below = fc[:, 1] < gY - hT
cut = cut | below
g.update_faces(~cut); g.remove_unreferenced_vertices()
vv = g.vertices.copy(); vv[:, 1] = gY + (vv[:, 1] - gY) * fsc; vv[:, 0] = cx + (vv[:, 0] - cx) * fsc; vv[:, 2] = cz + (vv[:, 2] - cz) * fsc
g.vertices = vv
base = trimesh.creation.cylinder(radius=rb, height=hT, sections=96)
base.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0]))
base.apply_translation([cx, gY - hT / 2, cz])
base.visual = trimesh.visual.color.ColorVisuals(base, vertex_colors=np.tile([16, 15, 14, 255], (len(base.vertices), 1)).astype(np.uint8))
out = trimesh.Scene()
out.add_geometry(g, node_name='sculpt', geom_name='sculpt')
out.add_geometry(base, node_name='shared_base', geom_name='shared_base')
g.remove_unreferenced_vertices()
out.export(dst)
print('R %.3f gY %.3f cut %d' % (R, gY, cut.sum()))
