import sys, numpy as np, trimesh, warnings
warnings.filterwarnings('ignore')
src, dst = sys.argv[1], sys.argv[2]
s = trimesh.load(src, process=False)
for k, g in s.geometry.items():
    uv = getattr(g.visual, 'uv', None)
    if uv is None: continue
    bad = ~np.isfinite(uv).all(1)
    if bad.any():
        uv = uv.copy(); uv[bad] = 0.5; g.visual.uv = uv
        print(k, 'fixed uv', int(bad.sum()))
    mat = g.visual.material
    if hasattr(mat, 'doubleSided'):
        mat.doubleSided = True
s.export(dst, extension_webp=True)
print('ok', dst)
