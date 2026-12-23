# usage: glb_swap_basecolor.py src.glb new_texture.(webp|jpg) dst.glb
# replaces only the base colour image bytes; geometry, other textures and the rest of the file stay byte-identical
import sys, json, struct, os
src, newimg, dst = sys.argv[1:4]
b = open(src, 'rb').read()
magic, ver, total = struct.unpack('<4sII', b[:12])
off = 12; chunks = []
while off < total:
    ln, typ = struct.unpack('<II', b[off:off+8]); data = b[off+8:off+8+ln]; chunks.append((typ, data)); off += 8 + ln
j = json.loads(chunks[0][1].decode('utf8').rstrip(' \x00'))
binb = chunks[1][1]
mat = j['materials'][0]
tindex = mat['pbrMetallicRoughness']['baseColorTexture']['index']
tex = j['textures'][tindex]
src_img = tex.get('source')
if src_img is None:
    src_img = tex['extensions']['EXT_texture_webp']['source']
img = j['images'][src_img]
bvi = img['bufferView']
mime = 'image/webp' if newimg.lower().endswith('.webp') else 'image/jpeg'
newbytes = open(newimg, 'rb').read()
views = j['bufferViews']
blobs = []
for i, bv in enumerate(views):
    o = bv.get('byteOffset', 0); n = bv['byteLength']
    blobs.append(newbytes if i == bvi else binb[o:o+n])
    if i == bvi: bv['byteLength'] = len(newbytes)
img['mimeType'] = mime
# repack the binary chunk; each view 4-byte aligned
newbin = bytearray(); 
for i, bv in enumerate(views):
    while len(newbin) % 4: newbin += b'\x00'
    bv['byteOffset'] = len(newbin); newbin += blobs[i]
while len(newbin) % 4: newbin += b'\x00'
j['buffers'][0]['byteLength'] = len(newbin)
jb = json.dumps(j, separators=(',', ':')).encode('utf8')
while len(jb) % 4: jb += b' '
out = bytearray(); out += struct.pack('<4sII', b'glTF', 2, 0)
out += struct.pack('<II', len(jb), 0x4E4F534A) + jb
out += struct.pack('<II', len(newbin), 0x004E4942) + bytes(newbin)
out[8:12] = struct.pack('<I', len(out))
open(dst, 'wb').write(out)
print('ok', dst, len(out), 'bytes; base colour texture', mime, len(newbytes))
