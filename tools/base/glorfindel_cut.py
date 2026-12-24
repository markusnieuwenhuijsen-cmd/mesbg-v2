"""Glorfindel on foot: the Meshy upload, cut and sized like Elrond on foot.

1) cuts the upload's own base block (a flat slab under the feet: faces below BLOCK_TOP, and its flat top)
2) scales the figure so that it is as tall as Elrond's sculpt on foot, with the feet at Elrond's height
3) keeps the upload's vertex normals (a uniform scale does not change them)
4) attaches Elrond's shared base and grass top, centred on their own centres (the 25 mm disc, black rim)

Usage: python3 glorfindel_cut.py upload.glb elrond.glb out.glb [block_top]
(elrond.glb: Elrond on foot for the foot model, Elrond mounted for the mounted one; block_top defaults to the on-foot value)
"""
import sys, numpy as np, trimesh, warnings
warnings.filterwarnings('ignore')
BLOCK_TOP = 0.1795   # the on-foot upload's block top; the mounted upload's is BLOCK_TOP_MOUNTED
BLOCK_TOP_MOUNTED = 0.2335

def main(src, elrond, dst, block_top=BLOCK_TOP):
    s = trimesh.load(src, process=False)
    g = s.to_geometry() if hasattr(s, 'to_geometry') else s
    cen = g.triangles_center
    # the block's flat top (faces that point up just above BLOCK_TOP) goes too, or it shows as a pale disc under him
    keep = (cen[:, 1] >= block_top) & ~((g.face_normals[:, 1] > 0.9) & (cen[:, 1] < block_top + 0.008))
    used = np.unique(g.faces[keep])
    remap = -np.ones(len(g.vertices), int); remap[used] = np.arange(len(used))
    f2 = remap[g.faces[keep]]
    v = g.vertices[used].copy()
    vn = g.vertex_normals[used].copy()
    uv = g.visual.uv[used]
    # Elrond's sculpt on foot: feet and top heights
    e = trimesh.load(elrond, process=False)
    T, gn = e.graph['sculpt'][0], e.graph['sculpt'][1]
    ev = e.geometry[gn].copy(); ev.apply_transform(T)
    ey0, ey1 = ev.vertices[:, 1].min(), ev.vertices[:, 1].max()
    k = (ey1 - ey0) / (v[:, 1].max() - v[:, 1].min())
    lo = v[:, 1].min()
    v = (v - [0, lo, 0]) * k + [0, ey0, 0]
    print('scale %.4f feet %.3f top %.3f (Elrond feet %.3f top %.3f)' % (k, ey0, v[:, 1].max(), ey0, ey1))
    sc = trimesh.Trimesh(vertices=v, faces=f2, vertex_normals=vn, process=False,
                         visual=trimesh.visual.texture.TextureVisuals(uv=uv, material=g.visual.material))
    out = trimesh.Scene(); out.add_geometry(sc, node_name='sculpt', geom_name='sculpt')
    for name in ['shared_base', 'grass_top']:
        T2, gn2 = e.graph[name][0], e.graph[name][1]
        gg = e.geometry[gn2].copy(); gg.apply_transform(T2)
        c = (gg.vertices[:, [0, 2]].max(0) + gg.vertices[:, [0, 2]].min(0)) / 2
        gg.apply_translation([-c[0], 0, -c[1]])
        out.add_geometry(gg, node_name=name, geom_name=name)
    out.export(dst, extension_webp=True)
    print('ok', dst)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]) if len(sys.argv) > 4 else BLOCK_TOP)
