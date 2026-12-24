import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nd, bpy
from stickanim import motions as M
from stickanim.rig import v
import numpy as np
key, out = sys.argv[1], sys.argv[2]; q = sys.argv[3] if len(sys.argv) > 3 else 'draft'
sc = nd.reset(); nd.floor_and_curtain(); nd.lights()
if q == 'draft': sc.render.resolution_percentage = 50; sc.cycles.samples = 24
else: sc.cycles.samples = 160
P = {'talent': lambda: (lambda p: (setattr(p, 'hands', np.array([[.05, -1.5], [-.12, -1.48]])), setattr(p, 'feet', np.array([[.12, 0.], [-.05, 0.]])), p)[-1])(M.stand(0)),
     'effort': lambda: (lambda p: (setattr(p, 'feet', np.array([[.35, 0.], [-.32, 0.]])), setattr(p, 'hip', v(0, -1.4)),
                                    setattr(p, 'hands', np.array([[.5, -2.1], [.3, -1.85]])), setattr(p, 'lean', .12), p)[-1])(M.stand(1)),
     'discipline': lambda: (lambda p: (setattr(p, 'feet', np.array([[.08, 0.], [-.02, 0.]])), p)[-1])(M.stand(2)),
     'adapt': lambda: (lambda p: (setattr(p, 'feet', np.array([[.1, 0.], [-.05, 0.]])), setattr(p, 'hands', np.array([[.15, -1.3], [-.05, -1.3]])), p)[-1])(M.stand(3))}
c = nd.Mannequin(key)
h = c.pose(P[key](), (0, 0, 0), heading=-math.pi / 2 + .55)
size = nd.STYLES[key].get('size', 1.0)
nd.camera((.9 * size, -3.3 * size, 1.0 * size), (0, 0, .62 * size), lens=40)
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
json.dump({'head': nd.label_positions([h])[0]}, open(out + '.json', 'w'))
