import sys, numpy as np, trimesh, warnings
warnings.filterwarnings('ignore')
src, dst = sys.argv[1], sys.argv[2]
s = trimesh.load(src, process=False)
g = s.to_geometry() if hasattr(s, 'to_geometry') else s
fc = g.triangles_center
cut = fc[:, 1] < 0.145               # the upload's own rough base block (top about y 0.14)
print('block faces cut', int(cut.sum()))
faces = g.faces[~cut]
used = np.unique(faces)
remap = -np.ones(len(g.vertices), int); remap[used] = np.arange(len(used))
v = g.vertices[used].copy(); f2 = remap[faces]
lo = v[:, 1].min()
low = v[v[:, 1] < lo + 0.25]
cx, cz = (low[:, 0].min() + low[:, 0].max()) / 2, (low[:, 2].min() + low[:, 2].max()) / 2   # centre on the feet, not the flag
H = v[:, 1].max() - lo
k = 2.842 / H                        # body feet 0.044, top 2.886 as before
v = (v - [cx, lo, cz]) * k + [0, 0.044, 0]
sc = trimesh.Trimesh(vertices=v, faces=f2, process=False,
                     visual=trimesh.visual.texture.TextureVisuals(uv=g.visual.uv[used], material=g.visual.material))
sc.vertex_normals = trimesh.Trimesh(vertices=v, faces=f2, process=False).vertex_normals
out = trimesh.Scene(); out.add_geometry(sc, node_name='sculpt', geom_name='sculpt')
w = trimesh.load('/home/user/repo/models/sword_1k.glb', process=False)
for name in ['shared_base', 'grass_top']:
    T, gn = w.graph[name][0], w.graph[name][1]
    gg = w.geometry[gn].copy(); gg.apply_transform(T)
    c = (gg.vertices[:, [0, 2]].max(0) + gg.vertices[:, [0, 2]].min(0)) / 2; gg.apply_translation([-c[0], 0, -c[1]])
    out.add_geometry(gg, node_name=name, geom_name=name)
out.export(dst, extension_webp=True)
print('k %.3f faces %d top %.3f feet %.3f' % (k, len(f2), v[:, 1].max(), v[:, 1].min()))
