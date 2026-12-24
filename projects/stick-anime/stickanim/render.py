"""Rendering: camera, stage, characters, glow FX, text, film finish."""
import math, os
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
from .rig import skeleton, SEG

W, H = 1080, 1920
FONT_DIR = os.path.join(os.path.dirname(__file__), 'fonts')


class Camera:
    def __init__(self, cx=540., cy=960., zoom=1., shake=(0., 0.), roll=0.):
        self.cx, self.cy, self.zoom, self.shake, self.roll = cx, cy, zoom, shake, roll

    def __call__(self, P):
        P = np.asarray(P, float)
        x = (P[..., 0] - self.cx) * self.zoom; y = (P[..., 1] - self.cy) * self.zoom
        if self.roll:
            c, s = math.cos(self.roll), math.sin(self.roll); x, y = x * c - y * s, x * s + y * c
        return np.stack([x + W / 2 + self.shake[0], y + H / 2 + self.shake[1]], -1)


class Character:
    def __init__(self, x, facing=1, scale=125., color=(.95, .93, .9), ground=1300.):
        self.x, self.facing, self.scale, self.color, self.ground = x, facing, scale, np.array(color, np.float32), ground

    def world(self, pose):
        """local pose -> dict of world-pixel joints"""
        J = skeleton(pose)
        out = {}
        for k, p in J.items():
            out[k] = np.array([self.x + self.facing * p[0] * pose.xscale * self.scale, self.ground + p[1] * self.scale])
        return out


LIMBS = [('hip', 'chest'), ('chest', 'neck'), ('shoulder', 'elbow0'), ('elbow0', 'hand0'), ('shoulder', 'elbow1'),
         ('elbow1', 'hand1'), ('hip', 'knee0'), ('knee0', 'foot0'), ('hip', 'knee1'), ('knee1', 'foot1')]
BACK = {('shoulder', 'elbow1'), ('elbow1', 'hand1'), ('hip', 'knee1'), ('knee1', 'foot1')}


def _pt(p):
    return (int(round(p[0] * 4)), int(round(p[1] * 4)))      # 2-bit subpixel (shift=2)


def draw_body(mask, Jw, cam, scale, back_mask=None, mirror_y=None, thick=.13):
    """draw a character into uint8 mask (screen space). mirror_y: reflect about this world y."""
    def S(p):
        q = p.copy()
        if mirror_y is not None: q[1] = 2 * mirror_y - q[1]
        return cam(q)
    th = max(1, int(round(thick * scale * cam.zoom)))
    for a, b in LIMBS:
        tgt = back_mask if (back_mask is not None and (a, b) in BACK) else mask
        cv2.line(tgt, _pt(S(Jw[a])), _pt(S(Jw[b])), 255, th, cv2.LINE_AA, 2)
    hr = int(round(SEG['head_r'] * scale * cam.zoom * 4 * 1.05))
    cv2.circle(mask, _pt(S(Jw['head'])), hr, 255, -1, cv2.LINE_AA, 2)


def draw_sword(mask, Jw, cam, scale, width=.035, mirror_y=None):
    if 'tip' not in Jw: return
    def S(p):
        q = p.copy()
        if mirror_y is not None: q[1] = 2 * mirror_y - q[1]
        return cam(q)
    th = max(1, int(round(width * scale * cam.zoom)))
    cv2.line(mask, _pt(S(Jw['grip'])), _pt(S(Jw['tip'])), 255, th, cv2.LINE_AA, 2)
    g = Jw['guard']; d = Jw['tip'] - Jw['grip']; n = np.array([-d[1], d[0]]) / (np.hypot(*d) + 1e-6) * .09 * scale
    cv2.line(mask, _pt(S(g + n)), _pt(S(g - n)), 255, th + 2, cv2.LINE_AA, 2)


def ribbon(layer, pts_a, pts_b, col, alpha):
    """filled ribbon between two polylines (screen px), per-segment alpha, additive into float layer"""
    m = np.zeros(layer.shape[:2], np.float32)
    for i in range(len(pts_a) - 1):
        quad = np.array([pts_a[i], pts_a[i + 1], pts_b[i + 1], pts_b[i]], np.float32)
        tmp = np.zeros_like(m)
        cv2.fillConvexPoly(tmp, (quad * 4).astype(np.int32), float(alpha[i]), cv2.LINE_AA, 2)
        np.maximum(m, tmp, out=m)
    layer += m[..., None] * np.asarray(col, np.float32)


def glow(layer, sigmas=((2, .8), (8, .6), (24, .45), (70, .3))):
    out = layer.copy()
    small = cv2.resize(layer, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    acc = np.zeros_like(small)
    for s, k in sigmas:
        if s <= 3: out += cv2.GaussianBlur(layer, (0, 0), s) * k
        else: acc += cv2.GaussianBlur(small, (0, 0), s / 4) * k
    return out + cv2.resize(acc, (W, H), interpolation=cv2.INTER_LINEAR)


_fonts = {}


def font(name, size):
    key = (name, size)
    if key not in _fonts: _fonts[key] = ImageFont.truetype(os.path.join(FONT_DIR, name), size)
    return _fonts[key]


def text_mask(lines):
    """lines: list of (text, fontfile, size, center_x, y, tracking, alpha). returns float HxWx1"""
    lay = Image.new('L', (W, H), 0); d = ImageDraw.Draw(lay)
    for s, fn, sz, cx, y, tr, a in lines:
        if a <= 0: continue
        f = font(fn, sz); ws = [d.textlength(ch, font=f) for ch in s]; tot = sum(ws) + tr * (len(s) - 1)
        x = cx - tot / 2
        for ch, cw in zip(s, ws): d.text((x, y), ch, font=f, fill=int(255 * a)); x += cw + tr
    return np.asarray(lay, np.float32)[..., None] / 255


_yy, _xx = np.mgrid[0:H, 0:W].astype(np.float32)


def vignette(strength=.55, cx=W / 2, cy=H * .46):
    d = ((_xx - cx) / (W * .75)) ** 2 + ((_yy - cy) / (H * .62)) ** 2
    return (1 - strength * np.clip(d, 0, 1.6) / 1.6)[..., None]


def finish(img, seed, grain=.012, exposure=1.0):
    c = 1 - np.exp(-np.clip(img, 0, None) * exposure * 1.6)
    c += np.random.default_rng(seed).normal(0, grain, (H // 2, W // 2, 1)).astype(np.float32).repeat(2, 0).repeat(2, 1)
    return (np.clip(c, 0, 1) * 255).astype(np.uint8)
