import sys, numpy as np, trimesh, warnings
from PIL import Image
warnings.filterwarnings('ignore')
src, dst = sys.argv[1], sys.argv[2]
s = trimesh.load(src, process=False)
def rgb2hsv(a):
    mx = a.max(2); mn = a.min(2); d = mx - mn + 1e-6
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return h, d / (mx + 1e-6), mx
def hsv2rgb(h, s_, v):
    hh = (h % 360) / 60.0; i = np.floor(hh).astype(int) % 6; f = hh - np.floor(hh)
    p = v * (1 - s_); q = v * (1 - f * s_); t = v * (1 - (1 - f) * s_)
    R = np.choose(i, [v, q, p, p, t, v]); G = np.choose(i, [t, v, v, q, p, p]); B = np.choose(i, [p, p, t, v, v, q])
    return np.stack([R, G, B], -1)
n = 0
for k in s.geometry:
    g = s.geometry[k]
    if k != 'sculpt': continue
    mat = g.visual.material
    img = mat.baseColorTexture.convert('RGB')
    a = np.asarray(img).astype(np.float32) / 255
    h, sa, va = rgb2hsv(a)
    blue = (h >= 185) & (h <= 255) & (sa > 0.22) & (va > 0.06)
    n += int(blue.sum())
    h = np.where(blue, 100.0, h); sa = np.where(blue, np.clip(sa * 0.6, 0, 1), sa); va = np.where(blue, va * 0.55, va)
    out = np.clip(hsv2rgb(h, sa, va), 0, 1)
    mat.baseColorTexture = Image.fromarray((out * 255).astype(np.uint8))
    # the vertex normals the upload had (lost in the export): recompute from the faces
    g.vertex_normals = trimesh.Trimesh(vertices=g.vertices, faces=g.faces, process=False).vertex_normals
print('blue texels recoloured', n)
s.export(dst, extension_webp=True)
print('ok', dst)
