"""Render the forest walk: python3 render.py <first> <last> <out.mp4> (frames at 60fps, 1080x1920)."""
import sys, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, __import__('os').path.dirname(__file__))
from scene import build, xc
W, H, FPS, DUR = 1080, 1920, 60, 20
P, C, S, MO, MPH = build()
X0, Y0, Z0 = P[:, 0].copy(), P[:, 1].copy(), P[:, 2].copy(); del P
ss = lambda u: np.clip(u, 0, 1) ** 2 * (3 - 2 * np.clip(u, 0, 1))
def camz(t): return 1.75 * t + 0.6 * max(0, t - 17) ** 2
def frame(f):
    t = f / FPS; cz = camz(t); cx = xc(cz); cy = 1.6 + 0.025 * np.sin(t * 2 * np.pi * 0.9)
    yaw = np.arctan2(xc(cz + 10) - cx, 10); c, s = np.cos(yaw), -np.sin(yaw); fl = 820
    dx, dz = X0 - cx, Z0 - cz
    Z = dx * s + dz * c; m = (Z > 0.25) & (Z < 70)
    Zm = Z[m]; X = (dx[m] * c - dz[m] * s); Y = Y0[m] - cy
    u = (W / 2 + fl * X / Zm).astype(np.int32); v = (H * 0.52 - fl * Y / Zm).astype(np.int32)
    ok = (u >= 0) & (u < W) & (v >= 0) & (v < H)
    u, v, Zm = u[ok], v[ok], Zm[ok]; col = C[m][ok]; sd = S[m][ok]
    reveal = np.clip((ss(t / 3.2) * 1.15 - sd) * 8, 0, 1)                   # the forest materialises in the first seconds
    end = ss((t - 17.5) / 2.3)                                                # walking into the light
    w = reveal * np.exp(-Zm / 30) * np.clip(3.0 / Zm, 0.25, 1.6)
    far = np.exp(-((u - W / 2) ** 2 + (v - H * 0.55) ** 2) / (2 * (170 + 500 * end) ** 2)) * np.exp(-((Zm - 30) / 18) ** 2)
    w = w + reveal * far * (0.2 + 1.2 * end)
    idx = v * W + u; img = np.empty((H * W, 3), np.float32)
    for k in range(3): img[:, k] = np.bincount(idx, weights=col[:, k] * w * 0.55, minlength=H * W)
    img = 1 - np.exp(-img.reshape(H, W, 3) * (1.1 + 1.5 * end))
    im = Image.fromarray((img * 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    # floating motes: slow drift, square glints
    mp = MO + 0.35 * np.sin(t * np.array([0.3, 0.45, 0.25], np.float32) + MPH)
    mdx, mdz = mp[:, 0] - cx, mp[:, 2] - cz; mZ = mdx * s + mdz * c; mX = mdx * c - mdz * s; mY = mp[:, 1] - cy
    for xm, ym, zm, ph in zip(mX, mY, mZ, MPH[:, 0]):
        if zm < 0.4 or zm > 45: continue
        uu, vv = W / 2 + fl * xm / zm, H * 0.52 - fl * ym / zm; sz = min(9, 10 / zm)
        b = int(255 * min(1, 3.5 / zm) * np.exp(-zm / 35) * (0.6 + 0.4 * np.sin(t * 2 + ph * 3)) * ss(t / 2.5))
        if 0 <= uu < W and 0 <= vv < H and b > 18: d.rectangle([uu - sz / 2, vv - sz / 2, uu + sz / 2, vv + sz / 2], fill=(b, b, b))
    a = np.asarray(im, np.float32) / 255; bl = np.asarray(im.filter(ImageFilter.GaussianBlur(10)), np.float32) / 255
    out = 1 - (1 - a) * (1 - 0.35 * bl)
    wo = ss((t - 19.0) / 1.0)                                                # final white-out
    out = out * (1 - wo) + wo * np.array([0.96, 0.97, 0.93], np.float32)
    return (np.clip(out, 0, 1) * 255).astype(np.uint8)
if __name__ == '__main__':
    a, b, outp = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
    if outp.endswith('.png'):
        Image.fromarray(frame(a)).save(outp); sys.exit()
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-pix_fmt', 'yuv420p', outp], stdin=subprocess.PIPE)
    for f in range(a, b):
        ff.stdin.write(frame(f).tobytes())
        if f % 50 == 0: print(outp, f, flush=True)
    ff.stdin.close(); ff.wait()
