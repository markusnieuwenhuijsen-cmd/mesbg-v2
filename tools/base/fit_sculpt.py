# usage: fit_sculpt.py src.glb dst.glb target_height
# Scales the sculpt uniformly about its feet so it reaches target_height, then centres it on the disc (x,z).
import sys, numpy as np, trimesh, warnings
warnings.filterwarnings('ignore')
src, dst, H = sys.argv[1], sys.argv[2], float(sys.argv[3])
s = trimesh.load(src, process=False)
T, gn = s.graph['sculpt'][0], s.graph['sculpt'][1]
g = s.geometry[gn].copy(); g.apply_transform(T)
v = g.vertices; feet = v[:, 1].min(); h = v[:, 1].max() - feet
k = H / h
cx, cz = (v[:, 0].min() + v[:, 0].max()) / 2, (v[:, 2].min() + v[:, 2].max()) / 2
v = v.copy(); v[:, 0] = (v[:, 0] - cx) * k; v[:, 2] = (v[:, 2] - cz) * k; v[:, 1] = feet + (v[:, 1] - feet) * k
g.vertices = v
out = trimesh.Scene()
out.add_geometry(g, node_name='sculpt', geom_name=gn)
for node in s.graph.nodes_geometry:
    if node == 'sculpt': continue
    T2, gg = s.graph[node]
    out.add_geometry(s.geometry[gg].copy(), node_name=node, geom_name=gg, transform=T2)
out.export(dst, extension_webp=True)
print('k %.3f feet %.3f top %.3f x %.3f..%.3f' % (k, feet, v[:, 1].max(), v[:, 0].min(), v[:, 0].max()))
