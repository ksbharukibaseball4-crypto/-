import math, json, sys
EPS2 = 1e-4
def acc(p):
    a = [[0.0, 0.0] for _ in range(3)]
    for i in range(3):
        for j in range(i + 1, 3):
            dx, dy = p[j][0] - p[i][0], p[j][1] - p[i][1]; r2 = dx*dx + dy*dy + EPS2; f = r2 ** -1.5
            a[i][0] += dx*f; a[i][1] += dy*f; a[j][0] -= dx*f; a[j][1] -= dy*f
    return a
def run(T_total, nudge_t, dv, dt=2e-4, sample=None):
    p = [[0.97000436, -0.24308753], [-0.97000436, 0.24308753], [0.0, 0.0]]
    v3 = [-0.93240737, -0.86473146]; v = [[-v3[0]/2, -v3[1]/2], [-v3[0]/2, -v3[1]/2], list(v3)]
    a = acc(p); t = 0.0; out = []; nxt = 0.0; done = False
    while t < T_total:
        if not done and t >= nudge_t:
            v[dv[0]][0] += dv[1]; v[dv[0]][1] += dv[2]; done = True
        if sample and t >= nxt: out.append([[round(c, 5) for c in q] for q in p]); nxt += sample
        for i in range(3): v[i][0] += a[i][0]*dt/2; v[i][1] += a[i][1]*dt/2; p[i][0] += v[i][0]*dt; p[i][1] += v[i][1]*dt
        a = acc(p)
        for i in range(3): v[i][0] += a[i][0]*dt/2; v[i][1] += a[i][1]*dt/2
        t += dt
    return out
