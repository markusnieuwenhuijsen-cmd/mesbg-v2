import sys, numpy as np, trimesh, warnings
warnings.filterwarnings('ignore')
src, dst, k = sys.argv[1], sys.argv[2], float(sys.argv[3])
s = trimesh.load(src, process=False)
assert isinstance(s, trimesh.Scene), 'expects a scene with sculpt and shared_base'
name = 'sculpt'
geom_name = s.graph[name][1]
g = s.geometry[geom_name]
T = s.graph[name][0]
g = g.copy(); g.apply_transform(T)
v = g.vertices
# the disc top (the sculpt's soles) stays put; the figure scales about the centre of its base outline
lo = v[:, 1].min(); H = v[:, 1].max() - lo
sl = v[v[:, 1] < lo + 0.02 * H]
cx, cz = (sl[:, 0].min() + sl[:, 0].max()) / 2, (sl[:, 2].min() + sl[:, 2].max()) / 2
y0 = 0.06
M = np.eye(4); M[:3, :3] *= k
M[:3, 3] = [cx, y0, cz] - k * np.array([cx, y0, cz])
g.apply_transform(M)
out = trimesh.Scene()
out.add_geometry(g, node_name='sculpt', geom_name=geom_name)
for node in s.graph.nodes_geometry:
    if node == name: continue
    T2, gn = s.graph[node]
    out.add_geometry(s.geometry[gn].copy(), node_name=node, geom_name=gn, transform=T2)
out.export(dst)
print('scaled %s by %.2f, sculpt min %.3f top %.3f' % (src.split('/')[-1], k, g.vertices[:,1].min(), g.vertices[:,1].max()))
