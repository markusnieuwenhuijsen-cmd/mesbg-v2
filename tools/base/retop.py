# usage: retop.py src.glb dst.glb tex_size -- replaces the shared grass top with a more detailed grass and earth texture (speckles, pebbles, blades); sculpt and base untouched
import sys, numpy as np, trimesh, warnings
from PIL import Image, ImageDraw
warnings.filterwarnings('ignore')
src, dst, TS = sys.argv[1], sys.argv[2], int(sys.argv[3])
s = trimesh.load(src, process=False)
# keep sculpt and shared_base; the old cap is dropped
keep = {}
for name in ['sculpt', 'shared_base']:
    T, gn = s.graph[name][0], s.graph[name][1]
    g = s.geometry[gn].copy(); g.apply_transform(T); keep[name] = g
bs = keep['shared_base']
bx, bz = bs.vertices[:, 0], bs.vertices[:, 2]
cx, cz = (bx.min() + bx.max()) / 2, (bz.min() + bz.max()) / 2
R = (bx.max() - bx.min()) / 2; top = bs.vertices[:, 1].max()
rng = np.random.default_rng(11)
def octave(scale):
    n = rng.random((max(TS // scale, 2), max(TS // scale, 2))).astype(np.float32)
    return np.asarray(Image.fromarray((n * 255).astype(np.uint8)).resize((TS, TS), Image.BICUBIC)).astype(np.float32) / 255
noise = 0.35 * octave(4) + 0.3 * octave(16) + 0.2 * octave(48) + 0.15 * octave(TS // 2)
noise = (noise - noise.min()) / (noise.max() - noise.min() + 1e-6)
earth = np.array([92, 74, 46], np.float32); moss = np.array([104, 124, 48], np.float32)
light = np.array([146, 150, 72], np.float32); dark = np.array([52, 60, 28], np.float32)
t = noise[..., None]
img = np.where(t < 0.5, dark + (moss - dark) * (t / 0.5), moss + (light - moss) * ((t - 0.5) / 0.5))
# earth patches where the noise is low
patch = octave(TS // 8); mask = (patch > 0.62)[..., None]
img = np.where(mask, img * 0.45 + earth * 0.55, img)
im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
d = ImageDraw.Draw(im)
# pebbles: small grey-brown stones
for _ in range(TS // 4):
    x, y = rng.integers(0, TS), rng.integers(0, TS); r = rng.integers(1, max(2, TS // 160))
    c = int(rng.integers(90, 150)); d.ellipse([x - r, y - r, x + r, y + r], fill=(c, c - 8, c - 22))
# grass blades: short strokes in yellow-green and dark green
for _ in range(TS * 5):
    x, y = rng.integers(0, TS), rng.integers(0, TS); L = rng.integers(TS // 90 + 2, TS // 40 + 4)
    a = rng.uniform(-0.6, 0.6) + np.pi / 2
    col = (int(rng.integers(70, 150)), int(rng.integers(100, 175)), int(rng.integers(30, 70)))
    d.line([x, y, x + L * np.cos(a), y + L * np.sin(a)], fill=col, width=1)
im.format = 'JPEG'
N = 160
ang = np.linspace(0, 2 * np.pi, N, endpoint=False)
rr = 0.99 * R; yy = top + 0.0015
verts = np.array([[cx, yy, cz]] + [[cx + rr * np.cos(a), yy, cz + rr * np.sin(a)] for a in ang], np.float64)
faces = np.array([[0, 1 + (i + 1) % N, 1 + i] for i in range(N)], np.int64)
uv = np.zeros((len(verts), 2)); uv[:, 0] = (verts[:, 0] - cx) / (2 * rr) + 0.5; uv[:, 1] = (verts[:, 2] - cz) / (2 * rr) + 0.5
cap = trimesh.Trimesh(vertices=verts, faces=faces, process=False)
cap.visual = trimesh.visual.texture.TextureVisuals(uv=uv, material=trimesh.visual.material.PBRMaterial(baseColorTexture=im, roughnessFactor=0.95, metallicFactor=0.0))
keep['sculpt'].remove_unreferenced_vertices()
out = trimesh.Scene()
out.add_geometry(keep['sculpt'], node_name='sculpt', geom_name='sculpt')
out.add_geometry(bs, node_name='shared_base', geom_name='shared_base')
out.add_geometry(cap, node_name='grass_top', geom_name='grass_top')
out.export(dst, extension_webp=True)
print('retop', dst.split('/')[-1], TS)
