# Figure-eight three-body orbit (Chenciner-Montgomery), nudged at 21 s -> chaos -> one star ejected.
# Writes src/formats/three/traj.json: positions in the centre-of-mass frame, 120 samples per video second from t=1 s.
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__)); from threebody_sim import run
K = 6.3259 / 5.5            # sim time units per video second (one lap = 5.5 s)
SPS, NUDGE, END = 120, 21.0, 36.0
DV = (0, 0.12, -0.36)       # velocity kick on star 0 (found by search: ejection ~27 s, stays in frame before)
fr = run((END - 1) * K + 0.01, (NUDGE - 1) * K, DV, dt=4e-4, sample=K / SPS)[:int((END - 1) * SPS) + 1]
out = []
for P in fr:
    cx = sum(q[0] for q in P) / 3; cy = sum(q[1] for q in P) / 3
    out.append([round(v, 4) for q in P for v in (q[0] - cx, q[1] - cy)])
json.dump(out, open(os.path.join(os.path.dirname(__file__), '../src/formats/three/traj.json'), 'w'), separators=(',', ':'))
print(len(out))
