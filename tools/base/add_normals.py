import sys, numpy as np, trimesh, warnings
warnings.filterwarnings('ignore')
src, dst = sys.argv[1], sys.argv[2]
s = trimesh.load(src, process=False)
for name in s.geometry:
    g = s.geometry[name]
    if name == 'sculpt' and hasattr(g.visual, 'uv'):
        g.vertex_normals  # compute from faces
        g.vertices = g.vertices.copy()
        nrm = trimesh.Trimesh(vertices=g.vertices, faces=g.faces, process=False).vertex_normals
        g.vertex_normals = nrm
        print('sculpt normals', nrm.shape)
s.export(dst, extension_webp=True)
print('ok', dst)
