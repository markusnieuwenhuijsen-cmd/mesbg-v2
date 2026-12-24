"""Replace a figure's partial 'ground' sheet with a full earth disc over the base.

Usage: python3 earth_disc.py in.glb out.glb
The new disc is a fan of triangles over the shared base (radius 0.495, at y 0.064, just above the grass top).
Its UVs sample a small patch of the earth area of the same atlas that the old ground sheet used.
"""
import sys, warnings
import numpy as np, trimesh
warnings.filterwarnings('ignore')

def main(src, dst):
    s = trimesh.load(src, process=False)
    old = s.geometry[s.graph['ground'][1]]
    sb = s.geometry[s.graph['shared_base'][1]].copy(); sb.apply_transform(s.graph['shared_base'][0])
    cx = (sb.vertices[:, 0].min() + sb.vertices[:, 0].max()) / 2
    cz = (sb.vertices[:, 2].min() + sb.vertices[:, 2].max()) / 2
    uv0 = old.visual.uv.mean(0)
    print('earth uv centre', np.round(uv0, 3).tolist())
    N = 96; R = 0.495; Y = 0.064
    ang = np.linspace(0, 2 * np.pi, N, endpoint=False)
    rim = np.stack([cx + R * np.cos(ang), np.full(N, Y), cz + R * np.sin(ang)], 1)
    verts = np.vstack([[cx, Y, cz], rim])
    uv = np.vstack([uv0, uv0 + 0.12 * np.stack([np.cos(ang), np.sin(ang)], 1)])
    faces = np.array([[0, 1 + i, 1 + (i + 1) % N] for i in range(N)])
    disc = trimesh.Trimesh(vertices=verts, faces=faces, process=False,
                           visual=trimesh.visual.texture.TextureVisuals(uv=uv, material=old.visual.material))
    disc.fix_normals()
    s.geometry[s.graph['ground'][1]] = disc
    s.export(dst, extension_webp=True)
    print('ok', dst, len(verts), 'verts')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
