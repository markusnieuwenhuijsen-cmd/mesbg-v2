# usage: graft_ground.py target.glb source.glb out.glb [rmax] [ytop]
# Copies the sculpted ground sheet of source (up-facing faces at its feet, inside rmax of the disc centre)
# onto the target as its own node 'ground', keeping the source's texture and UVs. The grass top stays under it.
import sys, numpy as np, trimesh, warnings
from PIL import Image
warnings.filterwarnings('ignore')
tg, sr, out = sys.argv[1], sys.argv[2], sys.argv[3]
RMAX = float(sys.argv[4]) if len(sys.argv) > 4 else 0.46
YTOP = float(sys.argv[5]) if len(sys.argv) > 5 else 0.0625
def load_parts(path):
    s = trimesh.load(path, process=False)
    T, gn = s.graph['sculpt'][0], s.graph['sculpt'][1]
    m = s.geometry[gn].copy(); m.apply_transform(T)
    return s, m
s_src, src = load_parts(sr)
sb = s_src.geometry[s_src.graph['shared_base'][1]].copy(); sb.apply_transform(s_src.graph['shared_base'][0])
cx, cz = (sb.vertices[:, 0].min() + sb.vertices[:, 0].max()) / 2, (sb.vertices[:, 2].min() + sb.vertices[:, 2].max()) / 2
feet = src.vertices[:, 1].min()
fc = src.vertices[src.faces].mean(1)
rad = np.hypot(fc[:, 0] - cx, fc[:, 2] - cz)
sel = (fc[:, 1] < feet + 0.04) & (src.face_normals[:, 1] > 0.8) & (rad < RMAX)
# keep only earthy/grassy texels: drop the dark faces (they made a black slab on the base)
tex_img = np.asarray(src.visual.material.baseColorTexture.convert('RGB')).astype(np.float32)
W, H = tex_img.shape[1], tex_img.shape[0]
uvc = src.visual.uv[src.faces].mean(1)
px = np.clip((uvc[:, 0] * W).astype(int), 0, W - 1); py = np.clip(((1 - uvc[:, 1]) * H).astype(int), 0, H - 1)
lum = tex_img[py, px].mean(1)
print('lum of selected before filter %.0f' % np.median(lum[sel]) if sel.any() else 'none')
import os
sel = sel & (lum > float(os.environ.get('LUM_MIN', '85')))
if os.environ.get('RING'):
    # the stones and earth of the ground around the boots (the boots are inside radius 0.3)
    ring = (rad > 0.30) & (rad < 0.46) & (fc[:, 1] < feet + 0.06)
    sel = sel | ring
    print('ring faces added', int(ring.sum()))
print('source faces', len(src.faces), 'ground faces', int(sel.sum()), 'feet %.3f' % feet)
fidx = src.faces[sel]
used = np.unique(fidx)
remap = -np.ones(len(src.vertices), np.int64); remap[used] = np.arange(len(used))
gv = src.vertices[used].copy(); gv[:, 1] = np.maximum(gv[:, 1], YTOP)
guv = src.visual.uv[used]
gf = remap[fidx]
ground = trimesh.Trimesh(vertices=gv, faces=gf, process=False)
tex = src.visual.material.baseColorTexture
ground.visual = trimesh.visual.texture.TextureVisuals(uv=guv, material=trimesh.visual.material.PBRMaterial(baseColorTexture=tex, roughnessFactor=0.95, metallicFactor=0.0))
s_t = trimesh.load(tg, process=False)
out_s = trimesh.Scene()
for node in s_t.graph.nodes_geometry:
    T2, gg = s_t.graph[node]
    out_s.add_geometry(s_t.geometry[gg].copy(), node_name=node, geom_name=gg, transform=T2)
out_s.add_geometry(ground, node_name='ground', geom_name='ground')
out_s.export(out, extension_webp=True)
print('ground verts', len(gv), 'y range %.3f..%.3f' % (gv[:, 1].min(), gv[:, 1].max()))
