# usage: mirror_rim.py src.glb dst.glb rim_target  -- lowers the Mirror's carved basin so its top rim sits at rim_target (uniform height scale of the sculpt, base untouched)
import sys, numpy as np, trimesh, warnings
warnings.filterwarnings('ignore')
src, dst, target = sys.argv[1], sys.argv[2], float(sys.argv[3])
s = trimesh.load(src, process=False)
T, gn = s.graph['sculpt'][0], s.graph['sculpt'][1]
g = s.geometry[gn].copy(); g.apply_transform(T)
v = g.vertices.copy()
r = np.hypot(v[:, 0], v[:, 2])
rim = float(np.percentile(v[r < 0.5, 1], 99.5))
k = target / rim
print('basin rim %.3f -> %.3f (scale %.3f)' % (rim, target, k))
v[:, 1] = v[:, 1] * k
g.vertices = v
g.apply_transform(np.linalg.inv(T))
s.geometry[gn] = g
s.export(dst)
