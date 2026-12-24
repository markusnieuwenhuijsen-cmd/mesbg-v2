# usage: recolour_hue.py src.glb dst.glb hue_lo hue_hi target_hue  -- texels with hue in [hue_lo, hue_hi] (degrees, sat>0.25) take target_hue; saturation and brightness kept. Rest of file byte-identical.
import sys, json, struct, io, subprocess, numpy as np
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]; lo, hi, tgt = float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5]); VMUL = float(sys.argv[6]) if len(sys.argv) > 6 else 1.0
b = open(src, 'rb').read(); l = struct.unpack('<I', b[12:16])[0]
j = json.loads(b[20:20 + l]); bn = b[20 + l + 8:]
tex = j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]
si = tex.get('source')
if si is None: si = tex['extensions']['EXT_texture_webp']['source']
bv = j['bufferViews'][j['images'][si]['bufferView']]
im = Image.open(io.BytesIO(bn[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGB')
a = np.asarray(im).astype(np.float32) / 255.0
mx = a.max(2); mn = a.min(2); d = mx - mn + 1e-6
r, g, bb = a[..., 0], a[..., 1], a[..., 2]
h = np.where(mx == r, ((g - bb) / d) % 6, np.where(mx == g, (bb - r) / d + 2, (r - g) / d + 4)) * 60.0
s = d / (mx + 1e-6); v = mx * VMUL
m = (h >= lo) & (h <= hi) & (s > 0.25) & (mx > 0.08) & (mx < 0.85)
print('recoloured texels %.1f %%' % (m.mean() * 100))
# hue -> rgb with the same s and v
hh = tgt / 60.0; i = int(np.floor(hh)) % 6; f = hh - np.floor(hh)
p = v * (1 - s); q = v * (1 - f * s); t = v * (1 - (1 - f) * s)
R = np.choose(i, [v, q, p, p, t, v]); G = np.choose(i, [t, v, v, q, p, p]); B = np.choose(i, [p, p, t, v, v, q])
out = a.copy()
for c, ch in enumerate([R, G, B]): out[..., c] = np.where(m, ch, a[..., c])
new = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))
buf = io.BytesIO(); new.save(buf, format='WEBP', quality=88, method=4)
tmp = dst + '.webp'; open(tmp, 'wb').write(buf.getvalue())
subprocess.check_call(['python3', '-I', '/home/user/repo/tools/base/glb_swap_basecolor.py', src, tmp, dst])
