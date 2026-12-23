# usage: match_cloak.py src.glb dst.glb target.glb  -- the cloth of src takes the target's cloak colour (hue, saturation, brightness; shading kept); rest of file byte-identical
import sys, json, struct, io, subprocess, numpy as np
from PIL import Image
sys.path.insert(0, '/home/user/scripts')
from tex_stats import base_tex, cloak_mask
src, dst, target = sys.argv[1:4]
def hsv(a):
    a = a / 255.0; mx = a.max(2); mn = a.min(2); d = mx - mn + 1e-6
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    s = d / (mx + 1e-6)
    return h, s, mx
def rgb(h, s, v):
    h = (h % 360) / 60.0; i = np.floor(h); f = h - i; i = i.astype(int) % 6
    p = v * (1 - s); q = v * (1 - f * s); t = v * (1 - (1 - f) * s)
    R = np.choose(i, [v, q, p, p, t, v]); G = np.choose(i, [t, v, v, q, p, p]); B = np.choose(i, [p, p, t, v, v, q])
    return np.stack([R, G, B], -1)
ta = np.asarray(base_tex(target)).astype(np.float32)
tm = cloak_mask(ta)
th, ts, tv = hsv(ta); TH = np.median(th[tm]); TS = np.median(ts[tm]); TV = np.median(tv[tm])
sa = np.asarray(base_tex(src)).astype(np.float32)
sm = cloak_mask(sa)
sh, ss, sv = hsv(sa); SH = np.median(sh[sm]); SS = np.median(ss[sm]); SV = np.median(sv[sm])
print('target H %.0f S %.2f V %.2f | source H %.0f S %.2f V %.2f' % (TH, TS, TV, SH, SS, SV))
H2 = (sh - SH + TH) % 360
import os
SM = float(os.environ.get('SAT_MUL', '1')); VM = float(os.environ.get('VAL_MUL', '1'))
S2 = np.clip(ss * (TS / max(SS, 1e-3)) * SM, 0, 1)
V2 = np.clip(sv * (TV / max(SV, 1e-3)) * VM, 0, 1)
out = sa / 255.0
new = hsv_rgb = rgb(H2, S2, V2)
res = sa.copy()
for c in range(3): res[..., c] = np.where(sm, new[..., c] * 255, sa[..., c])
img = Image.fromarray(np.clip(res, 0, 255).astype(np.uint8)); 
buf = io.BytesIO(); img.save(buf, format='WEBP', quality=88, method=4); open('/home/user/render/_tmp_match.webp', 'wb').write(buf.getvalue())
subprocess.check_call(['python3', '-I', '/home/user/scripts/glb_swap_basecolor.py', src, '/home/user/render/_tmp_match.webp', dst])
