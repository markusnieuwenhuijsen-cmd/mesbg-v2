import sys, json
sys.path.insert(0, '/home/user/repo/tools/base')
from shrink_far import read_glb, write_glb
def fix(src, dst):
    j, binc = read_glb(src)
    changed = []
    for n in j['nodes']:
        s = n.get('scale')
        if s and max(abs(x) for x in s) > 1000:
            n['scale'] = [x / 32767.0 for x in s]
            changed.append((n.get('name'), round(n['scale'][0], 4)))
    write_glb(dst, j, binc)
    return changed
if __name__ == '__main__':
    print(sys.argv[1].split('/')[-1], fix(sys.argv[1], sys.argv[2]))
