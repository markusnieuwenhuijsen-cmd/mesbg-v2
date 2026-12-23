# usage: recolour_glb_blue.py src.glb dst.glb  -- dark green cloth in the base colour texture goes blue; rest of file byte-identical
import sys, json, struct, io, subprocess, numpy as np
from PIL import Image
src, dst = sys.argv[1:3]
b = open(src, 'rb').read()
off = 12; chunks = []
while off < len(b):
    ln, typ = struct.unpack('<II', b[off:off+8]); chunks.append(b[off+8:off+8+ln]); off += 8 + ln
j = json.loads(chunks[0].decode('utf8').rstrip(' \x00')); binb = chunks[1]
tex = j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]
si = tex.get('source')
if si is None: si = tex['extensions']['EXT_texture_webp']['source']
bv = j['bufferViews'][j['images'][si]['bufferView']]
raw = binb[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
im = Image.open(io.BytesIO(raw)).convert('RGB')
print('base colour texture', im.size)
a = np.asarray(im).astype(np.float32) / 255.0
mx = a.max(2); mn = a.min(2); d = mx - mn + 1e-6
r, g, bb = a[..., 0], a[..., 1], a[..., 2]
h = np.where(mx == r, ((g - bb) / d) % 6, np.where(mx == g, (bb - r) / d + 2, (r - g) / d + 4)) * 60.0
sat = np.where(mx > 0, d / (mx + 1e-6), 0); val = mx
m = (h > 95) & (h < 170) & (sat > 0.15) & (val > 0.025) & (val < 0.58)
print('cloth texels', round(m.mean() * 100, 1), '%')
nh = 234.0 / 360.0
nv = np.clip(val * 1.75, 0, 1); ns = np.clip(sat * 1.0 + 0.3, 0, 1)
i = int(np.floor(nh * 6)) % 6; f = nh * 6 - np.floor(nh * 6)
p = nv * (1 - ns); q = nv * (1 - f * ns); t = nv * (1 - (1 - f) * ns)
R, G, B = [(nv, q, p, p, t, nv), (t, nv, nv, q, p, p), (p, p, t, nv, nv, q)][0][0], None, None  # placeholder
ch = {0: ([nv, q, p, p, t, nv][i], [t, nv, nv, q, p, p][i], [p, p, t, nv, nv, q][i])}[0]
out = a.copy()
for c in range(3): out[..., c] = np.where(m, ch[c], a[..., c])
new = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))
buf = io.BytesIO(); new.save(buf, format='WEBP', quality=88, method=4)
open('/home/user/render/_tmp_blue.webp', 'wb').write(buf.getvalue())
subprocess.check_call(['python3', '-I', '/home/user/scripts/glb_swap_basecolor.py', src, '/home/user/render/_tmp_blue.webp', dst])
