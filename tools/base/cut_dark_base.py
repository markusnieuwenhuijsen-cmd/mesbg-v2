# usage: cut_dark_base.py src.glb dst.glb
# Removes the dark sculpted base disc inside the figure's disc (Meshy's own black plinth), which would stick above the grass top.
import sys, numpy as np, trimesh, warnings
warnings.filterwarnings('ignore')
src, dst = sys.argv[1], sys.argv[2]
s = trimesh.load(src, process=False)
T, gn = s.graph['sculpt'][0], s.graph['sculpt'][1]
g = s.geometry[gn].copy(); g.apply_transform(T)
sb = s.geometry[s.graph['shared_base'][1]].copy(); sb.apply_transform(s.graph['shared_base'][0])
cx, cz = (sb.vertices[:, 0].min() + sb.vertices[:, 0].max()) / 2, (sb.vertices[:, 2].min() + sb.vertices[:, 2].max()) / 2
v = g.vertices; f = g.faces; fc = v[f].mean(1)
feet = v[:, 1].min()
rad = np.hypot(fc[:, 0] - cx, fc[:, 2] - cz)
tex = np.asarray(g.visual.material.baseColorTexture.convert('RGB')).astype(np.float32)
H, W = tex.shape[:2]
uvc = g.visual.uv[f].mean(1)
px = np.clip((uvc[:, 0] * W).astype(int), 0, W - 1); py = np.clip(((1 - uvc[:, 1]) * H).astype(int), 0, H - 1)
lum = tex[py, px].mean(1)
cut = (rad < 0.47) & (fc[:, 1] < feet + 0.07) & (lum < 60)
print('cut', int(cut.sum()), 'of', len(f), 'dark low faces')
g.update_faces(~cut); g.remove_unreferenced_vertices()
out = trimesh.Scene()
out.add_geometry(g, node_name='sculpt', geom_name=gn)
for node in s.graph.nodes_geometry:
    if node == 'sculpt': continue
    T2, gg = s.graph[node]
    out.add_geometry(s.geometry[gg].copy(), node_name=node, geom_name=gg, transform=T2)
out.export(dst, extension_webp=True)
