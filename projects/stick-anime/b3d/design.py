import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nd, bpy
from stickanim import motions as M
from stickanim.rig import Pose, v
import numpy as np
out = sys.argv[1]; q = sys.argv[2] if len(sys.argv) > 2 else 'draft'
sc = nd.reset(); nd.stairs(); nd.floor_and_curtain(); nd.lights()
if q == 'draft':
    sc.render.resolution_percentage = 50; sc.cycles.samples = 24
def on_step(k): return ((k + .5) * nd.RUN, None, (k + 1) * nd.RISE if k >= 0 else 0.0)
def climb_pose(t=0):
    p = M.stand(t); r = nd.RISE / nd.S; run = nd.RUN / nd.S
    p.feet = np.array([[run * .75, -r], [-.15, 0.]]); p.hip = v(.25, -1.42); p.lean = .22
    p.hands[0] = v(-.3, -1.5); p.hands[1] = v(.55, -1.6)
    return p
cast = [('talent', 4, -.7, M.stand(0)), ('discipline', 3, -.15, M.stand(1)), ('effort', 2, .45, climb_pose()), ('adapt', 1, -.55, M.stand(2))]
heads = {}
for key, k, y, p in cast:
    c = nd.Mannequin(key)
    x = (k + .45) * nd.RUN; z = (k + 1) * nd.RISE
    heads[key] = c.pose(p, (x, y, z), heading=-0.75)
nd.camera((-1.6, -3.6, 1.9), (1.35, .0, 1.3), lens=30)
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
import json
pos = nd.label_positions([heads[k] for k in heads])
json.dump({k: p for k, p in zip(heads, pos)}, open(out + '.json', 'w'))
