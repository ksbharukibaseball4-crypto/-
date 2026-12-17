"""Colour each grain by WHERE IT LANDED (sheep picture -> white, else navy, eye -> gold). Motion is untouched."""
import numpy as np, json
from PIL import Image
o = json.load(open('scripts/uma_out.json')); N, F = o['N'], o['F']
q = np.fromfile('public/data/uma.bin', np.int16)[4:].reshape(F, N, 2) / 4.0
last = q[-1]; BX0, BX1, BT, BY = o['box']
cols = np.linspace(BX0 + 20, BX1 - 20, 26); tops = [last[np.abs(last[:, 0] - c) < 12, 1].min() for c in cols]
ytop = max(tops) + 10
a = np.asarray(Image.open('scripts/uma_sheep.png').split()[3], float) / 255
sc = min((BX1 - BX0 - 24) / a.shape[1], (BY - 6 - ytop) / a.shape[0])
ox = (BX0 + BX1) / 2 - a.shape[1] * sc / 2; oy = BY - 4 - a.shape[0] * sc
u = ((last[:, 0] - ox) / sc).astype(int); v = ((last[:, 1] - oy) / sc).astype(int)
ok = (u >= 0) & (u < a.shape[1]) & (v >= 0) & (v < a.shape[0]) & (last[:, 1] > BT)
col = np.zeros(N, int); col[ok] = (a[v[ok], u[ok]] > 0.5).astype(int)
ie = -1
# time each grain enters the box; done = 99.5th percentile
inbox = q[:, :, 1] > BT + 4
tin = np.where(inbox.any(0), inbox.argmax(0) / 60, 99)
tdone = float(np.sort(tin)[int(N * 0.995)])
hits, lastt = [], -1
for t, p in o['hits']:
    if t - lastt >= 0.03: hits.append([t, p]); lastt = t
json.dump({'N': N, 'pegs': o['pegs'], 'hits': hits, 'hitsAll': [[round(t, 3), p] for t, p in o['hits']], 'col': col.tolist(), 'box': o['box'], 'tdone': tdone, 'eye': ie}, open('src/formats/uma/uma.json', 'w'))
print('N', N, 'white', int((col == 1).sum()), 'ytop', ytop, 'scale', round(sc, 3), 'tdone', tdone, 'stuck', int((tin == 99).sum()), 'hits', len(hits))
