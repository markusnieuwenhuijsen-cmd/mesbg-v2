import sys, json, struct, io, numpy as np
from PIL import Image
def base_tex(path):
    b=open(path,'rb').read(); off=12; ch=[]
    while off < len(b):
        ln,typ=struct.unpack('<II',b[off:off+8]); ch.append(b[off+8:off+8+ln]); off+=8+ln
    j=json.loads(ch[0].decode('utf8').rstrip(' \x00')); binb=ch[1]
    tex=j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]
    si=tex.get('source')
    if si is None: si=tex['extensions']['EXT_texture_webp']['source']
    bv=j['bufferViews'][j['images'][si]['bufferView']]
    raw=binb[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
    return Image.open(io.BytesIO(raw)).convert('RGB')
def cloak_mask(a):
    a=a/255.0; mx=a.max(2); mn=a.min(2); d=mx-mn+1e-6
    r,g,b=a[...,0],a[...,1],a[...,2]
    h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))*60
    sat=d/(mx+1e-6)
    return (h>80)&(h<175)&(sat>0.12)&(mx>0.08)&(mx<0.8)
if __name__=='__main__':
    for p in sys.argv[1:]:
        im=np.asarray(base_tex(p)).astype(np.float32)
        m=cloak_mask(im)
        px=im[m]
        print(p.split('/')[-1], 'cloak px %.1f%%'%(m.mean()*100), 'mean rgb', px.mean(0).round(1) if len(px) else '-')
