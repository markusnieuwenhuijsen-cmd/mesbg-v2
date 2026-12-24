# usage: bearer_build.py src.glb dst.glb mode   (mode: 'close' or 'far')
# Galadhrim banner bearer, from the scaled-ready sculpt (h4 = after the base is centred):
#  1) cut the raised dark plinth (flat, dark, just above the base) inside the disc, on the original texture
#  2) recolour the gold armour to silver, the red tabard to dark green
#  3) match the green cloak and flag to the Galadhrim Warriors' cloak (hue, saturation, brightness)
#  4) scale the figure 1.45 about its feet (the base is not scaled)
import sys, numpy as np, trimesh, warnings
from PIL import Image
warnings.filterwarnings('ignore')
src, dst = sys.argv[1], sys.argv[2]
SCALE = 1.45
s = trimesh.load(src, process=False)
T, gn = s.graph['sculpt'][0], s.graph['sculpt'][1]
g = s.geometry[gn].copy(); g.apply_transform(T)
v = g.vertices.copy(); f = g.faces
fc = v[f].mean(1); fn = g.face_normals
feet = v[:, 1].min()
rad = np.hypot(fc[:, 0], fc[:, 2])
img = g.visual.material.baseColorTexture.convert('RGB')
tex = np.asarray(img).astype(np.float32) / 255
H, W = tex.shape[:2]
uvc = g.visual.uv[f].mean(1)
px = np.clip((uvc[:, 0] * W).astype(int), 0, W - 1); py = np.clip(((1 - uvc[:, 1]) * H).astype(int), 0, H - 1)
lum255 = tex[py, px].mean(1) * 255
# 1) the plinth: faces inside the disc, between 0.09 and 0.14 above the table, dark
cut = ((rad < 0.52) & (fc[:, 1] > 0.09) & (fc[:, 1] < 0.14) & (lum255 < 90)) | ((rad > 0.27) & (rad < 0.40) & (fc[:, 1] > 0.07) & (fc[:, 1] < 0.115))  # raised disc, by position (this runs before the 1.45 scale: final radius 0.36 to 0.58)
print('plinth faces cut', int(cut.sum()))
g.update_faces(~cut); g.remove_unreferenced_vertices()
# texture work
def rgb2hsv(a):
    mx = a.max(2); mn = a.min(2); d = mx - mn + 1e-6
    r, gg, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, ((gg - b) / d) % 6, np.where(mx == gg, (b - r) / d + 2, (r - gg) / d + 4)) * 60
    s = d / (mx + 1e-6); return h, s, mx
def hsv2rgb(h, s, v):
    hh = (h % 360) / 60.0; i = np.floor(hh).astype(int) % 6; f_ = hh - np.floor(hh)
    p = v * (1 - s); q = v * (1 - f_ * s); t = v * (1 - (1 - f_) * s)
    R = np.choose(i, [v, q, p, p, t, v]); G = np.choose(i, [t, v, v, q, p, p]); B = np.choose(i, [p, p, t, v, v, q])
    return np.stack([R, G, B], -1)
h, sa, va = rgb2hsv(tex)
# 2a) gold armour -> silver (keep the brightness)
from scipy.ndimage import binary_dilation
blue0 = (h >= 190) & (h <= 250) & (sa > 0.25) & (va > 0.08) & (va < 0.85)
near_blue = binary_dilation(blue0, iterations=14)
# the gold flag emblem sits inside the flag, so it is kept gold: no recolour, no cloak match
emb = (h >= 15) & (h <= 55) & (sa > 0.2) & (va > 0.25) & near_blue
gold = (h >= 20) & (h <= 55) & (sa > 0.45) & (va > 0.35) & ~near_blue
sa = np.where(gold, sa * 0.22, sa); va = np.where(gold, va * 0.85, va)
# steel armour: low saturation, bright -> darker steel (skin and hair are excluded by hue)
steel = (sa < 0.5) & (va > 0.42) & (h >= 30) & (h <= 65) & ~near_blue & ~emb
va = np.where(steel, va * 0.6, va); sa = np.where(steel, sa * 0.5, sa)
# 2b) red tabard -> dark green
red = ((h < 15) | (h > 335)) & (sa > 0.35) & (va > 0.15) & ~emb
h = np.where(red, 100.0, h); sa = np.where(red, 0.40, sa); va = np.where(red, va * 0.5, va)
# 2c) the blue cloth and flag (the original colour) -> green, as the Galadhrim set
# pale white-green tabard and skirt -> dark green
pale = (h >= 60) & (h <= 150) & (sa < 0.35) & (va > 0.45) & ~near_blue & ~emb
h = np.where(pale, 100.0, h); sa = np.where(pale, 0.45, sa); va = np.where(pale, va * 0.5, va)
blue = (h >= 190) & (h <= 250) & (sa > 0.25) & (va > 0.08) & (va < 0.85)
h = np.where(blue, 100.0, h)
# 3) cloak and flag: match the Warriors' cloak (their median hue 100, mean saturation 0.37, mean brightness 0.30)
cm = (h >= 80) & (h <= 175) & (sa > 0.12) & (va > 0.08) & (va < 0.8) & ~emb
mh = np.median(h[cm]); ms = sa[cm].mean(); mv = va[cm].mean()
print('cloak before: H %.0f S %.2f V %.2f' % (mh, ms, mv))
h = np.where(cm, h + (100.0 - mh), h)
sa = np.where(cm, np.clip(sa * (0.37 / ms), 0, 1), sa)
va = np.where(cm, np.clip(va * (0.30 / mv), 0, 1), va)
out = np.clip(hsv2rgb(h, sa, va), 0, 1)
newimg = Image.fromarray((out * 255).astype(np.uint8))
g.visual.material.baseColorTexture = newimg
# 4) scale about the feet (x, z about the base centre)
vv = g.vertices.copy()
vv[:, 0] *= SCALE; vv[:, 2] *= SCALE; vv[:, 1] = feet + (vv[:, 1] - feet) * SCALE
g.vertices = vv
out_s = trimesh.Scene()
out_s.add_geometry(g, node_name='sculpt', geom_name=gn)
for node in s.graph.nodes_geometry:
    if node == 'sculpt': continue
    T2, gg = s.graph[node]
    out_s.add_geometry(s.geometry[gg].copy(), node_name=node, geom_name=gg, transform=T2)
out_s.export(dst, extension_webp=True)
print('feet %.3f top %.3f' % (feet, vv[:, 1].max()))
