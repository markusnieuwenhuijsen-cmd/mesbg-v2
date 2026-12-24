import sys, numpy as np, trimesh, warnings
warnings.filterwarnings('ignore')
src, dst, mode, target = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4])
s = trimesh.load(src, process=False)
g = (s.dump(concatenate=True) if isinstance(s, trimesh.Scene) else s).copy()
v = g.vertices.copy(); y = v[:, 1]; lo, hi = y.min(), y.max(); H = hi - lo
if mode == 'base':          # scale so the lowest slice (the base) has radius target
    sl = v[y < lo + 0.02 * H]
    cx, cz = (sl[:, 0].min() + sl[:, 0].max()) / 2, (sl[:, 2].min() + sl[:, 2].max()) / 2
    R = np.hypot(sl[:, 0] - cx, sl[:, 2] - cz).max()
    k = target / R
else:                        # scale so the total height is target
    k = target / H
    sl = v[y < lo + 0.02 * H]
    cx, cz = (sl[:, 0].min() + sl[:, 0].max()) / 2, (sl[:, 2].min() + sl[:, 2].max()) / 2
v = (v - [cx, lo, cz]) * k
g.vertices = v
g.export(dst)
print('k %.3f  H %.3f  R_out %.3f' % (k, H * k, np.hypot(v[:, 0], v[:, 2]).max()))
