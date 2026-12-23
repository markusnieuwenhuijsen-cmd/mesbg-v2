# usage: lift_base.py src.glb dst.glb [sculpt_feet]
# Moves the whole model so its shared_base sits on the table (bottom at y=0).
# The sculpt, grass top and base move together, except the sculpt feet can be set to sculpt_feet.
# Only POSITION data changes; textures and other bytes are copied as they are.
import sys, json, struct
import numpy as np
src, dst = sys.argv[1], sys.argv[2]
feet = float(sys.argv[3]) if len(sys.argv) > 3 else None
b = open(src, 'rb').read()
jl = struct.unpack('<I', b[12:16])[0]
j = json.loads(b[20:20 + jl])
binary = bytearray(b[20 + jl + 8:])
def pos_accessors(mesh_name):
    out = []
    for m in j['meshes']:
        if m.get('name') != mesh_name: continue
        for p in m['primitives']:
            out.append(p['attributes']['POSITION'])
    return out
def ys(acc):
    a = j['accessors'][acc]; bv = j['bufferViews'][a['bufferView']]
    stride = bv.get('byteStride', 12); off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    vals = [struct.unpack_from('<f', binary, off + i * stride + 4)[0] for i in range(a['count'])]
    return off, stride, a, vals
def shift(acc, dy):
    off, stride, a, vals = ys(acc)
    for i in range(a['count']):
        o = off + i * stride + 4
        struct.pack_into('<f', binary, o, struct.unpack_from('<f', binary, o)[0] + dy)
    a['min'][1] += dy; a['max'][1] += dy
base_acc = pos_accessors('shared_base')
base_min = min(min(ys(x)[3]) for x in base_acc)
sculpt_acc = pos_accessors('sculpt')
sculpt_min = min(min(ys(x)[3]) for x in sculpt_acc)
for x in base_acc + pos_accessors('grass_top'):
    shift(x, -base_min)
target = sculpt_min - base_min if feet is None else feet
dy_s = (target) - (sculpt_min - base_min)
for x in sculpt_acc:
    shift(x, -base_min + dy_s)
print('base_min', round(base_min, 4), 'sculpt_min before', round(sculpt_min, 4), 'sculpt feet now', round(target, 4))
jb = json.dumps(j, separators=(',', ':')).encode()
jb += b' ' * ((4 - len(jb) % 4) % 4)
bb = bytes(binary); bb += b'\0' * ((4 - len(bb) % 4) % 4)
out = b'glTF' + struct.pack('<I', 2) + struct.pack('<I', 12 + 8 + len(jb) + 8 + len(bb))
out += struct.pack('<I', len(jb)) + b'JSON' + jb + struct.pack('<I', len(bb)) + b'BIN\0' + bb
open(dst, 'wb').write(out)
