# usage: finish_base.py src.glb dst.glb tex_size
# 1) cuts sculpt faces that hang outside the disc (low and beyond the rim)
# 2) adds one shared grass/earth disc top, up to the rim, above the sculpted ground
# 3) prunes unused vertices last, so nothing floats
import sys, numpy as np, trimesh, warnings
from PIL import Image
warnings.filterwarnings('ignore')
src, dst = sys.argv[1], sys.argv[2]; TS = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
KEEP_PALE = len(sys.argv) > 4 and sys.argv[4] == 'keep_pale'  # keep pale faces (hooves) past the rim
s = trimesh.load(src, process=False)
def node_mesh(name):
    T, gn = s.graph[name][0], s.graph[name][1]
    g = s.geometry[gn].copy(); g.apply_transform(T); return g
sc = node_mesh('sculpt'); bs = node_mesh('shared_base')
bx = bs.vertices[:, 0]; bz = bs.vertices[:, 2]
cx, cz = (bx.min() + bx.max()) / 2, (bz.min() + bz.max()) / 2
R = (bx.max() - bx.min()) / 2
top = bs.vertices[:, 1].max()
# 1) cut the sculpt where it sticks out past the rim near the ground
f = sc.faces; v = sc.vertices; fc = v[f].mean(1)
d = np.hypot(fc[:, 0] - cx, fc[:, 2] - cz)
import os
RIM_F = float(os.environ.get('RIM_F', '0.975')); RIM_Y = float(os.environ.get('RIM_Y', '0.03'))
out = (fc[:, 1] < top + RIM_Y) & (d > RIM_F * R)
if KEEP_PALE and out.any():
    # pale, low-saturation texels are hooves; green and brown texels are ground and leaves
    tex_img = sc.visual.material.baseColorTexture.convert('RGB'); W, H = tex_img.size
    arr = np.asarray(tex_img).astype(np.float32)
    uvf = sc.visual.uv[f].mean(1)
    px = np.clip((uvf[:, 0] * W).astype(int), 0, W - 1); py = np.clip(((1 - uvf[:, 1]) * H).astype(int), 0, H - 1)
    rgb = arr[py, px]; mx = rgb.max(1); mn = rgb.min(1)
    pale = (mn > 150) & ((mx - mn) < 45)
    print('out faces', int(out.sum()), 'pale (kept)', int((out & pale).sum()))
    out = out & ~pale
sc.update_faces(~out)
cut_n = int(out.sum())
# 2) the shared grass and earth top: procedural texture in the sculpted ground tones
rng = np.random.default_rng(7)
def octave(scale):
    n = rng.random((max(TS // scale, 2), max(TS // scale, 2))).astype(np.float32)
    return np.asarray(Image.fromarray((n * 255).astype(np.uint8)).resize((TS, TS), Image.BICUBIC)).astype(np.float32) / 255
noise = 0.5 * octave(4) + 0.3 * octave(16) + 0.2 * octave(64)
noise = (noise - noise.min()) / (noise.max() - noise.min() + 1e-6)
earth = np.array([92, 74, 46], np.float32); moss = np.array([104, 124, 48], np.float32)
light = np.array([140, 146, 66], np.float32); dark = np.array([56, 62, 30], np.float32)
t = noise[..., None]
img = np.where(t < 0.5, dark + (moss - dark) * (t / 0.5), moss + (light - moss) * ((t - 0.5) / 0.5))
img = img * 0.8 + earth * 0.2
tex = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
N = 128
ang = np.linspace(0, 2 * np.pi, N, endpoint=False)
rr = 0.99 * R; yy = top + 0.0015
verts = np.array([[cx, yy, cz]] + [[cx + rr * np.cos(a), yy, cz + rr * np.sin(a)] for a in ang], np.float64)
faces = np.array([[0, 1 + (i + 1) % N, 1 + i] for i in range(N)], np.int64)
uv = np.zeros((len(verts), 2)); uv[:, 0] = (verts[:, 0] - cx) / (2 * rr) + 0.5; uv[:, 1] = (verts[:, 2] - cz) / (2 * rr) + 0.5
cap = trimesh.Trimesh(vertices=verts, faces=faces, process=False)
cap.visual = trimesh.visual.texture.TextureVisuals(uv=uv, material=trimesh.visual.material.PBRMaterial(baseColorTexture=tex, roughnessFactor=0.95, metallicFactor=0.0))
# 3) rebuild the scene; prune unused vertices last
sc.remove_unreferenced_vertices()
out_s = trimesh.Scene()
out_s.add_geometry(sc, node_name='sculpt', geom_name='sculpt')
out_s.add_geometry(bs, node_name='shared_base', geom_name='shared_base')
out_s.add_geometry(cap, node_name='grass_top', geom_name='grass_top')
out_s.export(dst, extension_webp=True)
print('R %.3f centre %.3f,%.3f cut %d faces; grass top %dpx' % (R, cx, cz, cut_n, TS))
