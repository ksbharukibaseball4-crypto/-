"""Procedural forest path as a point cloud (deterministic). Returns float32 arrays."""
import numpy as np
L = 95
xc = lambda z: 1.2 * np.sin(z / 18) + 0.6 * np.sin(z / 7.3)

def build(seed=4):
    rng = np.random.default_rng(seed); P, C = [], []
    def add(p, c):
        P.append(np.asarray(p, np.float32)); C.append(np.broadcast_to(np.asarray(c, np.float32), p.shape).astype(np.float32))
    # ground
    n = 3000000; z = rng.uniform(-3, L, n); x = xc(z) + rng.normal(0, 1, n) * np.where(rng.random(n) < 0.55, 1.3, 9)
    on = np.abs(x - xc(z)) < 1.6
    y = rng.normal(0, 0.015, n) * on + (~on) * (0.15 * np.sin(x * 0.8) * np.cos(z * 0.6) + rng.normal(0, 0.05, n))
    add(np.stack([x, y, z], 1), np.where(on, 0.85, 0.33)[:, None] * np.array([0.92, 0.95, 0.9]) * (0.6 + 0.4 * rng.random((n, 1))))
    def tree(bx, bz, h, r):
        k = int(h * r * 6500); t = rng.random(k) ** 0.9 * h; a = rng.uniform(0, 6.283, k)
        ph, amp = rng.uniform(0, 6.3, 2), rng.uniform(0.05, 0.35)
        cx = bx + amp * np.sin(t / h * 2.2 + ph[0]) * t / h; cz = bz + amp * np.sin(t / h * 1.7 + ph[1]) * t / h
        rr = r * (1 - 0.55 * t / h) * (1 + 1.4 * np.exp(-t / 0.45)) * (1 + 0.08 * np.sin(a * 7 + t * 3))   # taper + root flare + bark ridges
        add(np.stack([cx + rr * np.cos(a), t, cz + rr * np.sin(a)], 1), np.array([0.56, 0.53, 0.47]) * (0.45 + 0.55 * rng.random((k, 1))))
        toward = np.sign(xc(bz) - bx)
        for _ in range(rng.integers(5, 11)):
            y0 = h * rng.uniform(0.35, 0.95); ang = rng.uniform(0, 6.283); ln = rng.uniform(1.5, 4.5)
            d = np.array([np.cos(ang) + 1.4 * toward, 0.45 + rng.random() * 0.5, np.sin(ang)]); d /= np.linalg.norm(d)
            base = np.array([bx + amp * np.sin(y0 / h * 2.2 + ph[0]) * y0 / h, y0, bz + amp * np.sin(y0 / h * 1.7 + ph[1]) * y0 / h])
            s = rng.random(500)[:, None]; bend = np.array([0, -0.25, 0]) * (s ** 2) * ln
            add(base + s * ln * d + bend + rng.normal(0, 0.03, (500, 3)), (0.5, 0.48, 0.42))
            end = base + ln * d + np.array([0, -0.25 * ln, 0])
            rad = rng.uniform(1.0, 2.6); nc = int(rng.uniform(40, 90))
            cc = rng.normal(0, 1, (nc, 3)); cc /= np.linalg.norm(cc, axis=1, keepdims=True); cc *= rad * rng.random((nc, 1)) ** 0.5; cc[:, 1] *= 0.7
            for c0 in cc:
                m = int(rng.uniform(120, 450)); q = rng.normal(0, rng.uniform(0.06, 0.22), (m, 3))
                hue = np.array([0.50 + 0.12 * rng.random(), 0.62 + 0.1 * rng.random(), 0.42 + 0.1 * rng.random()])   # per-clump tint
                add(end + c0 + q, hue * rng.uniform(0.5, 1.1) * (0.35 + 0.65 * rng.random((m, 1))))
    for side in (-1, 1):
        zz = -3.0
        while zz < L:
            zz += rng.uniform(1.1, 2.8); off = rng.uniform(1.9, 4.2) if rng.random() < 0.7 else rng.uniform(4.2, 12)
            tree(xc(zz) + side * off, zz, rng.uniform(7, 15), rng.uniform(0.15, 0.42))
    for _ in range(650):   # undergrowth / ferns
        zz = rng.uniform(-3, L); side = rng.choice([-1, 1]); bx = xc(zz) + side * rng.uniform(1.7, 7); m = int(rng.uniform(1500, 4000))
        q = rng.normal(0, 1, (m, 3)) * [rng.uniform(0.4, 1.0), rng.uniform(0.25, 0.6), rng.uniform(0.4, 1.0)]; q[:, 1] = np.abs(q[:, 1])
        add(np.array([bx, 0, zz]) + q, np.array([0.5, 0.62, 0.45]) * (0.3 + 0.7 * rng.random((m, 1))))
    P = np.concatenate(P); C = np.concatenate(C)
    S = rng.random(len(P)).astype(np.float32)                       # reveal order
    M = 2600; motes = np.stack([rng.uniform(-9, 9, M) , rng.uniform(0.2, 8, M), rng.uniform(-2, L, M)], 1).astype(np.float32)
    mph = rng.uniform(0, 6.3, (M, 3)).astype(np.float32)
    return P, C, S, motes, mph
