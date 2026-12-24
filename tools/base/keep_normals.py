"""Put the sculpt's vertex normals back after a step that drops them (graft_ground.py exports without NORMAL).

Usage: python3 keep_normals.py with_normals.glb target.glb out.glb
The sculpt of the target must have the same vertices, in the same order, as the sculpt of with_normals.glb.
"""
import sys, warnings
import numpy as np, trimesh
warnings.filterwarnings('ignore')

def main(src, tgt, dst):
    s_src = trimesh.load(src, process=False)
    gsrc = s_src.geometry[s_src.graph['sculpt'][1]]
    vn = gsrc.vertex_normals
    assert vn is not None and len(vn) == len(gsrc.vertices), 'the source has no normals'
    s = trimesh.load(tgt, process=False)
    g = s.geometry[s.graph['sculpt'][1]]
    assert len(g.vertices) == len(vn), 'vertex counts differ: %d vs %d' % (len(g.vertices), len(vn))
    g.vertex_normals = np.asarray(vn).copy()
    print('normals set on', len(vn), 'vertices')
    s.export(dst, extension_webp=True)
    print('ok', dst)

if __name__ == '__main__':
    main(*sys.argv[1:4])
