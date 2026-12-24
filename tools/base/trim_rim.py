"""Remove the sculpt's faces that stick out past the base's rim near the ground (the stray specks by the feet).

Usage: python3 trim_rim.py in.glb out.glb [rmax=0.47] [ytop=0.12]
Faces whose centre is below ytop and farther than rmax from the disc centre are dropped; the vertices,
UVs and normals of the rest are kept as they were.
"""
import sys, warnings
import numpy as np, trimesh
warnings.filterwarnings('ignore')

def main(src, dst, rmax=0.47, ytop=0.12):
    s = trimesh.load(src, process=False)
    gn = s.graph['sculpt'][1]; g = s.geometry[gn]
    # the disc centre: the centre of shared_base
    sb = s.geometry[s.graph['shared_base'][1]].copy(); sb.apply_transform(s.graph['shared_base'][0])
    cx = (sb.vertices[:, 0].min() + sb.vertices[:, 0].max()) / 2
    cz = (sb.vertices[:, 2].min() + sb.vertices[:, 2].max()) / 2
    c = g.triangles_center
    r = np.hypot(c[:, 0] - cx, c[:, 2] - cz)
    drop = (c[:, 1] < ytop) & (r > rmax)
    print('faces dropped', int(drop.sum()), 'of', len(g.faces))
    faces = g.faces[~drop]
    used = np.unique(faces)
    remap = -np.ones(len(g.vertices), int); remap[used] = np.arange(len(used))
    f2 = remap[faces]
    vn = g.vertex_normals[used] if g.vertex_normals is not None and len(g.vertex_normals) == len(g.vertices) else None
    uv = g.visual.uv[used]
    new = trimesh.Trimesh(vertices=g.vertices[used], faces=f2, vertex_normals=vn, process=False,
                          visual=trimesh.visual.texture.TextureVisuals(uv=uv, material=g.visual.material))
    s.geometry[gn] = new
    s.export(dst, extension_webp=True)
    print('ok', dst, 'sculpt verts', len(used))

if __name__ == '__main__':
    a = sys.argv
    main(a[1], a[2], float(a[3]) if len(a) > 3 else 0.47, float(a[4]) if len(a) > 4 else 0.12)
