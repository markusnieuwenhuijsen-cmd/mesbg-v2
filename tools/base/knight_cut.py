import sys, numpy as np, trimesh, warnings
warnings.filterwarnings('ignore')
src, elrond, dst = sys.argv[1], sys.argv[2], sys.argv[3]
s = trimesh.load(src, process=False)
g = s.to_geometry() if hasattr(s, 'to_geometry') else s
fc = g.triangles_center
cut = fc[:, 1] < 0.1755              # the upload's own base block: flat top at y 0.172
print('block faces cut', int(cut.sum()))
faces = g.faces[~cut]
v = g.vertices.copy()
used = np.unique(faces)
remap = -np.ones(len(v), int); remap[used] = np.arange(len(used))
v2 = v[used]; f2 = remap[faces]
lo = v2[:, 1].min()
v2 = v2 + [0, 0.044 - lo, 0]
uv2 = g.visual.uv[used]
sc = trimesh.Trimesh(vertices=v2, faces=f2, process=False, visual=trimesh.visual.texture.TextureVisuals(uv=uv2, material=g.visual.material))
sc.vertex_normals = trimesh.Trimesh(vertices=v2, faces=f2, process=False).vertex_normals
print('sculpt faces', len(f2), 'feet %.3f top %.3f' % (v2[:, 1].min(), v2[:, 1].max()))
out = trimesh.Scene(); out.add_geometry(sc, node_name='sculpt', geom_name='sculpt')
e = trimesh.load(elrond, process=False)
for name in ['shared_base', 'grass_top']:
    T, gn = e.graph[name][0], e.graph[name][1]
    gg = e.geometry[gn].copy(); gg.apply_transform(T)
    c = (gg.vertices[:, [0, 2]].max(0) + gg.vertices[:, [0, 2]].min(0)) / 2; gg.apply_translation([-c[0], 0, -c[1]])
    out.add_geometry(gg, node_name=name, geom_name=name)
out.export(dst, extension_webp=True)
print('ok', dst)
