"""Shrink the textures of a far-distance GLB to a smaller size, keeping its geometry and normals byte for byte.

Usage: python3 shrink_far.py in.glb out.glb [max_side=1024]
Images are re-encoded as WebP (quality 85); every other buffer view is copied unchanged.
"""
import io, json, struct, sys
from PIL import Image

def read_glb(path):
    b = open(path, 'rb').read()
    magic, version, length = struct.unpack('<4sII', b[:12])
    assert magic == b'glTF' and version == 2
    off, j, binc = 12, None, None
    while off < length:
        clen, ctype = struct.unpack('<II', b[off:off + 8])
        chunk = b[off + 8:off + 8 + clen]
        if ctype == 0x4E4F534A: j = json.loads(chunk.decode('utf-8'))
        elif ctype == 0x004E4942: binc = chunk
        off += 8 + clen
    return j, binc

def write_glb(path, j, binc):
    js = json.dumps(j, separators=(',', ':')).encode('utf-8')
    js += b' ' * ((4 - len(js) % 4) % 4)
    binc += b'\0' * ((4 - len(binc) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(binc)
    out = struct.pack('<4sII', b'glTF', 2, total)
    out += struct.pack('<II', len(js), 0x4E4F534A) + js
    out += struct.pack('<II', len(binc), 0x004E4942) + binc
    open(path, 'wb').write(out)

def main(src, dst, max_side=1024):
    j, binc = read_glb(src)
    image_views = {im['bufferView'] for im in j.get('images', []) if 'bufferView' in im}
    new_data = {}
    for im in j.get('images', []):
        bv = j['bufferViews'][im['bufferView']]
        raw = binc[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
        img = Image.open(io.BytesIO(raw)).convert('RGB')
        if max(img.size) > max_side:
            s = max_side / max(img.size)
            img = img.resize((round(img.size[0] * s), round(img.size[1] * s)), Image.LANCZOS)
        buf = io.BytesIO(); img.save(buf, 'WEBP', quality=85, method=6)
        new_data[im['bufferView']] = buf.getvalue()
    # rebuild the binary chunk: copy every other view, replace the image views
    out = bytearray(); new_views = []
    for i, bv in enumerate(j['bufferViews']):
        data = new_data[i] if i in new_data else binc[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
        while len(out) % 4: out += b'\0'
        nv = dict(bv); nv['byteOffset'] = len(out); nv['byteLength'] = len(data); nv.pop('byteStride', None) if i in new_data else None
        out += data; new_views.append(nv)
    j['bufferViews'] = new_views
    j['buffers'][0]['byteLength'] = len(out)
    write_glb(dst, j, bytes(out))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1024)
