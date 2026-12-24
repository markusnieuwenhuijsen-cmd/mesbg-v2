"""Give a model's mesh the normals of the Meshy upload it came from.

Each vertex of the model takes the normal of the nearest vertex of the upload (a KD-tree lookup), so a
decimated or re-topologised file keeps the upload's shading instead of the flat facets that a mesh
without NORMAL shows. Only the sculpt (the mesh with a UV map) is changed; textures are kept.

Usage: python3 transfer_normals.py upload.glb model.glb out.glb
"""
import sys, warnings
import numpy as np, trimesh
from scipy.spatial import cKDTree
warnings.filterwarnings('ignore')

def main(upload, src, dst):
    up = trimesh.load(upload, process=False).to_geometry()
    up_vn = up.vertex_normals if up.vertex_normals is not None and len(up.vertex_normals) == len(up.vertices) else None
    assert up_vn is not None, 'the upload has no normals'
    tree = cKDTree(up.vertices)
    s = trimesh.load(src, process=False)
    for name in list(s.geometry):
        g = s.geometry[name]
        if not hasattr(g.visual, 'uv') or g.visual.uv is None:
            continue
        dist, idx = tree.query(g.vertices)
        g.vertex_normals = up_vn[idx]
        print(name, len(g.vertices), 'nearest distance max %.4f mean %.4f' % (dist.max(), dist.mean()))
    s.export(dst, extension_webp=True)
    print('ok', dst)

if __name__ == '__main__':
    main(*sys.argv[1:4])
