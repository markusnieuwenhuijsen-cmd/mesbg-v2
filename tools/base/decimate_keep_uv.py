# usage: decimate_keep_uv.py src.glb dst_sculpt.glb target_faces
# Decimates the sculpt of a scene (with shared_base), keeping the texture; UVs are sampled from the full mesh.
import sys, numpy as np, trimesh, fast_simplification, warnings
from trimesh.proximity import closest_point
from trimesh.triangles import points_to_barycentric
warnings.filterwarnings('ignore')
src, dst, tgt = sys.argv[1], sys.argv[2], int(sys.argv[3])
s = trimesh.load(src, process=False)
T, gn = s.graph['sculpt'][0], s.graph['sculpt'][1]
full = s.geometry[gn].copy(); full.apply_transform(T)
v, f = full.vertices, full.faces
uv = full.visual.uv
tex = full.visual.material.baseColorTexture
red = 1 - tgt / len(f)
nv, nf = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_reduction=red)
nv = nv.astype(np.float64)
cp, dist, tid = closest_point(full, nv)
tri = v[f[tid]]
bary = points_to_barycentric(tri, cp)
nuv = np.einsum('ij,ijk->ik', bary, uv[f[tid]])
mesh = trimesh.Trimesh(vertices=nv, faces=nf, process=False)
mesh.visual = trimesh.visual.texture.TextureVisuals(uv=nuv, material=trimesh.visual.material.PBRMaterial(baseColorTexture=tex, roughnessFactor=0.9, metallicFactor=0.0))
out = trimesh.Scene()
out.add_geometry(mesh, node_name='sculpt', geom_name='sculpt')
for node in s.graph.nodes_geometry:
    if node == 'sculpt': continue
    T2, gg = s.graph[node]
    out.add_geometry(s.geometry[gg].copy(), node_name=node, geom_name=gg, transform=T2)
out.export(dst, extension_webp=True)
print('faces', len(nf), 'max dist %.4f' % dist.max())
