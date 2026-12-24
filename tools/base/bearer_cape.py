import sys, numpy as np, trimesh, warnings
from PIL import Image, ImageDraw
warnings.filterwarnings('ignore')
src, dst = sys.argv[1], sys.argv[2]
s = trimesh.load(src, process=False)
sc = s.geometry['sculpt']
T = s.graph['sculpt'][0]
v = trimesh.transform_points(sc.vertices, T)
uv = sc.visual.uv
mat = sc.visual.material
img = mat.baseColorTexture.convert('RGB')
W, H = img.size
# 1) mask of the cape: texels of faces at the back (z < -0.05), below the flag (0.05 < y < 1.55)
fc = v[sc.faces].mean(1)
sel = (fc[:, 2] < -0.05) & (fc[:, 1] > 0.05) & (fc[:, 1] < 1.55)
mask = Image.new('L', (W, H), 0)
d = ImageDraw.Draw(mask)
for f, ok in zip(sc.faces[sel], np.ones(sel.sum(), bool)):
    pts = [(float(uv[i, 0] * (W - 1)), float((1 - uv[i, 1]) * (H - 1))) for i in f]
    d.polygon(pts, fill=255)
m = np.asarray(mask) > 0
# 2) recolour the blue texels inside that mask to the Warriors' dark green
a = np.asarray(img).astype(np.float32) / 255
mx = a.max(2); mn = a.min(2); dd = mx - mn + 1e-6
r, g, b = a[..., 0], a[..., 1], a[..., 2]
h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
sa = dd / (mx + 1e-6); va = mx
blue = m & (h >= 185) & (h <= 255) & (sa > 0.22) & (va > 0.06)
print('cape texels', int(m.sum()), 'blue recoloured', int(blue.sum()))
def hsv2rgb(h, s_, v):
    hh = (h % 360) / 60.0; i = np.floor(hh).astype(int) % 6; f = hh - np.floor(hh)
    p = v * (1 - s_); q = v * (1 - f * s_); t = v * (1 - (1 - f) * s_)
    R = np.choose(i, [v, q, p, p, t, v]); G = np.choose(i, [t, v, v, q, p, p]); B = np.choose(i, [p, p, t, v, v, q])
    return np.stack([R, G, B], -1)
h2 = np.where(blue, 100.0, h); s2 = np.where(blue, np.clip(sa * 0.6, 0, 1), sa); v2 = np.where(blue, va * 0.55, va)
out = np.clip(hsv2rgb(h2, s2, v2), 0, 1)
mat.baseColorTexture = Image.fromarray((out * 255).astype(np.uint8))
s.export(dst, extension_webp=True)
print('ok', dst)
