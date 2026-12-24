import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nd, bpy
from stickanim import motions as M
from stickanim.rig import v
import numpy as np
out = sys.argv[1]; q = sys.argv[2] if len(sys.argv) > 2 else 'draft'
sc = nd.reset(); nd.floor_and_curtain(); nd.lights()
if q == 'draft': sc.render.resolution_percentage = 50; sc.cycles.samples = 24
else: sc.cycles.samples = 128
def hands_pocket(p):
    p.hands = np.array([[.05, -1.45], [-.1, -1.45]]); return p
def ready(p):
    p.feet = np.array([[.35, 0.], [-.3, 0.]]); p.hip = v(0, -1.4); p.hands = np.array([[.45, -2.05], [.35, -1.75]]); p.lean = .12; return p
cast = [('effort', -1.05, ready(M.stand(1))), ('talent', -.35, hands_pocket(M.stand(0))), ('discipline', .35, M.stand(2)), ('adapt', 1.15, M.stand(3))]
heads = {}
for key, x, p in cast:
    c = nd.Mannequin(key)
    heads[key] = c.pose(p, (x, 0.0, 0.0), heading=-math.pi / 2 - .35)
nd.camera((.05, -5.6, 1.15), (.05, 0, .78), lens=30)
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
pos = nd.label_positions([heads[k] for k in heads])
json.dump({k: p for k, p in zip(heads, pos)}, open(out + '.json', 'w'))
