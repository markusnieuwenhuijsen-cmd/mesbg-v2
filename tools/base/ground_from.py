"""Put another figure's sculpted ground sheet on a base, scaled to the target's disc.

Usage: python3 ground_from.py target.glb source.glb out.glb scale
Takes the source's 'ground' node (Haldir's, which came from Orophin's sheet), scales it about the target's
disc centre by `scale` in x and z, keeps only faces inside the scaled disc (radius 0.5*scale), and replaces
the target's 'ground' node with it. The target's sculpt, normals and grass top are untouched.
"""
import sys, warnings
import numpy as np, trimesh
warnings.filterwarnings('ignore')

def main(tg, sr, out, scale):
    t = trimesh.load(tg, process=False)
    sb = t.geometry[t.graph['shared_base'][1]].copy(); sb.apply_transform(t.graph['shared_base'][0])
    cx = (sb.vertices[:, 0].min() + sb.vertices[:, 0].max()) / 2
    cz = (sb.vertices[:, 2].min() + sb.vertices[:, 2].max()) / 2
    s = trimesh.load(sr, process=False)
    g = s.geometry[s.graph['ground'][1]].copy(); g.apply_transform(s.graph['ground'][0])
    v = g.vertices.copy()
    gc = v[:, [0, 2]].mean(0)
    v[:, 0] = cx + (v[:, 0] - gc[0]) * scale
    v[:, 2] = cz + (v[:, 2] - gc[1]) * scale
    fc = v[g.faces].mean(1)
    keep = np.hypot(fc[:, 0] - cx, fc[:, 2] - cz) <= 0.5 * scale
    faces = g.faces[keep]
    used = np.unique(faces); remap = -np.ones(len(v), int); remap[used] = np.arange(len(used))
    uv = g.visual.uv[used]
    new = trimesh.Trimesh(vertices=v[used], faces=remap[faces], process=False,
                          visual=trimesh.visual.texture.TextureVisuals(uv=uv, material=g.visual.material))
    print('kept faces', int(keep.sum()), 'of', len(g.faces), 'bounds', new.bounds.round(3).tolist())
    t.geometry[t.graph['ground'][1]] = new
    t.export(out, extension_webp=True)

if __name__ == '__main__':
    a = sys.argv
    main(a[1], a[2], a[3], float(a[4]))
