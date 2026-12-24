"""2D anime-style (line art + flat colour + one cel shade) character renderer.

Drives off the same rig poses (stickanim.rig). Draws with PIL at 2x and downsamples.
Characters are side / three-quarter view, facing +x (mirror with facing=-1).
"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageChops, ImageFilter
from .rig import skeleton, SEG

LINE = (22, 22, 34)


def shade(c, k=.72, cool=True):
    r, g, b = c
    return (int(r * k * (.95 if cool else 1)), int(g * k * (.97 if cool else 1)), int(min(255, b * k * 1.08 if cool else b * k)))


def capsule(a, b, ra, rb, n=14):
    """polygon of a tapered capsule from a (radius ra) to b (radius rb)"""
    a = np.asarray(a, float); b = np.asarray(b, float); d = b - a; L = np.hypot(*d) + 1e-9; u = d / L; nrm = np.array([-u[1], u[0]])
    pts = []
    base = math.atan2(nrm[1], nrm[0])
    for i in range(n + 1):                                   # cap around b
        t = base - math.pi * i / n
        pts.append(b + rb * np.array([math.cos(t), math.sin(t)]))
    for i in range(n + 1):                                   # cap around a
        t = base + math.pi - math.pi * i / n
        pts.append(a + ra * np.array([math.cos(t), math.sin(t)]))
    return [tuple(p) for p in pts]


class Canvas:
    def __init__(self, w, h, ss=2):
        self.ss = ss; self.w, self.h = w * ss, h * ss
        self.img = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))

    def S(self, p):
        return (p[0] * self.ss, p[1] * self.ss)

    def part(self, poly, fill, lw, shade_poly=None, shade_col=None, hi_poly=None, hi_col=None):
        """outlined filled shape with optional cel-shade region clipped to it"""
        P = np.array([self.S(p) for p in poly])
        L = max(1, int(lw * self.ss))
        x0 = int(max(0, P[:, 0].min() - L - 2)); y0 = int(max(0, P[:, 1].min() - L - 2))
        x1 = int(min(self.w, P[:, 0].max() + L + 3)); y1 = int(min(self.h, P[:, 1].max() + L + 3))
        if x1 <= x0 or y1 <= y0: return
        bw, bh = x1 - x0, y1 - y0
        loc = [tuple(q) for q in P - (x0, y0)]
        m = Image.new('L', (bw, bh), 0); ImageDraw.Draw(m).polygon(loc, fill=255)
        tile = self.img.crop((x0, y0, x1, y1))
        if lw > 0:
            o = m.copy(); ImageDraw.Draw(o).line(loc + [loc[0]], fill=255, width=L * 2, joint='curve')
            tile.paste(LINE + (255,), (0, 0), o)
        tile.paste(fill + (255,), (0, 0), m)
        for sp, col in ((shade_poly, shade_col), (hi_poly, hi_col)):
            if sp is None: continue
            sm = Image.new('L', (bw, bh), 0); ImageDraw.Draw(sm).polygon([(a - x0, b - y0) for a, b in (self.S(p) for p in sp)], fill=255)
            tile.paste(col + (255,), (0, 0), ImageChops.multiply(sm, m))
        self.img.paste(tile, (x0, y0))

    def line(self, pts, w, col=LINE):
        ImageDraw.Draw(self.img).line([self.S(p) for p in pts], fill=col + (255,), width=max(1, int(w * self.ss)), joint='curve')

    def ellipse(self, c, rx, ry, fill, outline=None, lw=0):
        x, y = self.S(c); rx *= self.ss; ry *= self.ss
        ImageDraw.Draw(self.img).ellipse([x - rx, y - ry, x + rx, y + ry], fill=fill + (255,) if fill else None,
                                         outline=(outline + (255,)) if outline else None, width=int(lw * self.ss))

    def result(self, w, h):
        return self.img.resize((w, h), Image.LANCZOS)


# ---------------------------------------------------------------- styles
SKIN = (246, 226, 208)
STYLES = {
    'talent': dict(hair='spiky_up', hair_col=(240, 243, 252), top=(30, 32, 52), pants=(30, 32, 52), shoes=(24, 24, 30),
                   collar=True, glasses=True, eye_col=(110, 190, 255)),
    'effort': dict(hair='short_spiky', hair_col=(236, 150, 150), hair_dark=(70, 40, 40), top=(36, 36, 40), pants=(36, 36, 40),
                   shoes=(200, 60, 50), hood=True, eye_col=(120, 70, 50)),
    'discipline': dict(hair='messy', hair_col=(28, 30, 40), top=(34, 38, 66), pants=(34, 38, 66), shoes=(140, 100, 60),
                       collar=True, buttons=True, eye_col=(40, 70, 90)),
    'adapt': dict(hair=None, skin=(238, 238, 236), top=None, pants=(40, 40, 44), shoes=None, bulk=1.45, size=1.35,
                  dial=True, eye_col=None),
}


def _hair_polys(kind, hc, R, f):
    """list of (polygon, shade?) in screen px. hc = head centre, R = head radius, f = facing sign.
    shapes are defined with x forward, y up in units of R."""
    def T(pts):
        return [(hc[0] + f * x * R, hc[1] - y * R) for x, y in pts]
    out = []
    if kind == 'spiky_up':          # tall white spikes swept up and back, bangs over the brow
        cap = [(-1.05, -.15), (-1.12, .35), (-.95, .85), (-.55, 1.12), (0, 1.15), (.55, 1.0), (.95, .55), (1.06, .15), (.9, .25), (.6, .45), (.1, .5), (-.4, .3), (-.75, -.25)]
        out.append((T(cap), False))
        spikes = [((-.95, .7), (-1.75, 1.55), (-.6, 1.0)), ((-.6, 1.0), (-1.15, 2.15), (-.15, 1.15)), ((-.2, 1.1), (-.35, 2.45), (.25, 1.12)),
                  ((.15, 1.1), (.55, 2.2), (.55, .98)), ((.5, .95), (1.15, 1.75), (.85, .7)), ((-1.05, .2), (-1.7, .65), (-1.0, .6)),
                  ((.8, .6), (1.5, 1.05), (1.0, .3))]
        for a, tip, b in spikes:
            mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .15)
            out.append((T([a, tip, b, mid]), False))
        bangs = [((.35, .55), (.95, -.25), (.75, .5)), ((.6, .5), (1.12, -.05), (.95, .45)), ((.05, .55), (.62, -.05), (.45, .55))]
        for a, tip, b in bangs: out.append((T([a, tip, b]), True))
    elif kind == 'short_spiky':
        cap = [(-1.08, -.2), (-1.1, .4), (-.85, .9), (-.35, 1.12), (.3, 1.1), (.8, .8), (1.05, .35), (.85, .3), (.4, .5), (-.3, .45), (-.8, -.15)]
        out.append((T(cap), False))
        for a, tip, b in (((-.9, .8), (-1.35, 1.3), (-.55, 1.05)), ((-.5, 1.05), (-.6, 1.6), (-.05, 1.12)), ((0, 1.12), (.3, 1.65), (.4, 1.05)),
                          ((.4, 1.0), (.95, 1.4), (.8, .75)), ((.75, .7), (1.35, .75), (1.0, .35))):
            out.append((T([a, tip, b]), False))
        for a, tip, b in (((.3, .55), (.85, .05), (.65, .55)), ((.65, .5), (1.12, .15), (.95, .45))):
            out.append((T([a, tip, b]), True))
    elif kind == 'messy':
        cap = [(-1.1, -.35), (-1.15, .4), (-.9, .95), (-.35, 1.18), (.35, 1.12), (.85, .8), (1.08, .3), (.85, .25), (.4, .45), (-.35, .4), (-.85, -.3)]
        out.append((T(cap), False))
        for a, tip, b in (((-1.0, .5), (-1.9, .9), (-1.05, .9)), ((-.95, .9), (-1.55, 1.75), (-.5, 1.15)), ((-.5, 1.15), (-.45, 2.0), (0, 1.18)),
                          ((0, 1.18), (.55, 1.95), (.45, 1.08)), ((.45, 1.05), (1.25, 1.55), (.85, .78)), ((.85, .75), (1.6, .8), (1.05, .35)),
                          ((-1.1, -.1), (-1.75, -.1), (-1.1, .35)), ((-1.08, -.35), (-1.45, -.75), (-.9, -.25))):
            out.append((T([a, tip, b]), False))
        for a, tip, b in (((.25, .5), (.8, -.2), (.6, .5)), ((.6, .45), (1.15, 0), (.95, .4)), ((-.05, .5), (.4, -.05), (.3, .5))):
            out.append((T([a, tip, b]), True))
    return out


def draw_character(cv, pose, x0, ground, scale, key, facing=1, extra=None):
    """draw one character onto Canvas cv. pose: rig Pose. returns dict of useful screen points."""
    st = STYLES[key]; k = st.get('bulk', 1.0); sc = scale * st.get('size', 1.0)
    J = skeleton(pose)
    def P(n, lat=0.0):
        p = J[n]; return (x0 + facing * p[0] * pose.xscale * sc + lat * sc, ground + p[1] * sc)
    lw = max(1.6, .028 * sc)
    skin = st.get('skin', SKIN)
    sh = lambda c: shade(c, .74)
    back_tint = lambda c: shade(c, .82, cool=True)
    def limb(a, b, ra, rb, col, back=False):
        c = back_tint(col) if back else col
        poly = capsule(a, b, ra * sc, rb * sc)
        # shade = same limb offset toward the back side (away from facing / light)
        off = np.array([-facing * .45 * ra * sc, .15 * ra * sc])
        sp = capsule(np.add(a, off), np.add(b, off), ra * sc * .9, rb * sc * .9)
        sp2 = capsule(np.add(a, off * 2.2), np.add(b, off * 2.2), ra * sc * 1.6, rb * sc * 1.6)
        cv.part(poly, c, lw, shade_poly=sp2, shade_col=sh(c))
    # ---- back limbs
    def leg(i, back):
        hip, kn, ft = P('hip'), P(f'knee{i}'), P(f'foot{i}')
        pc = st.get('pants') or skin
        limb(hip, kn, .19 * k, .155 * k, pc, back); limb(kn, ft, .155 * k, .12 * k, pc, back)
        shoe = st.get('shoes') or skin
        toe = (ft[0] + facing * .26 * sc, ft[1] - .02 * sc)
        limb((ft[0] - facing * .05 * sc, ft[1] - .06 * sc), toe, .105 * k, .085 * k, shoe, back)
    def arm(i, back):
        sh_, el, hd = P('shoulder'), P(f'elbow{i}'), P(f'hand{i}')
        tc = st.get('top') or skin
        limb(sh_, el, .15 * k, .13 * k, tc, back)
        d = np.subtract(hd, el); L = np.hypot(*d) + 1e-6; cuff = tuple(np.subtract(hd, d / L * .07 * sc))
        limb(el, cuff, .13 * k, .12 * k, tc, back)
        cv.part(capsule(cuff, hd, .085 * k * sc, .095 * k * sc), back_tint(skin) if back else skin, lw)
    leg(1, True); arm(1, True)
    # ---- torso
    hip, chest, neck = P('hip'), P('chest'), P('neck')
    tc = st.get('top') or skin
    up = np.subtract(chest, hip); L = np.hypot(*up) + 1e-6; u = up / L; n = np.array([-u[1], u[0]]) * facing
    wb, wt = .27 * k * sc, .33 * k * sc
    fr = lambda p, w: tuple(np.add(p, n * w * -1))
    bk = lambda p, w: tuple(np.add(p, n * w))
    torso = [fr(hip, wb), fr(np.add(hip, up * .5), wb * 1.02), fr(chest, wt), tuple(np.add(chest, u * .1 * sc)), bk(chest, wt * .95), bk(np.add(hip, up * .5), wb * .95), bk(hip, wb)]
    hipcap = capsule(tuple(np.add(hip, n * wb * .6)), tuple(np.subtract(hip, n * wb * .6)), .2 * k * sc, .2 * k * sc)
    if st.get('pants'):
        cv.part(hipcap, st['pants'], lw)
    shade_t = [bk(hip, wb * .15), bk(chest, wt * .2), bk(chest, wt * 1.5), bk(hip, wb * 1.5)]
    cv.part(torso, tc, lw, shade_poly=shade_t, shade_col=sh(tc))
    if st.get('buttons'):
        for t_ in (.35, .62):
            c = np.add(hip, up * t_) - n * wb * .55
            cv.ellipse(tuple(c), .035 * sc, .035 * sc, (230, 185, 80), LINE, lw * .5)
    if key == 'adapt':     # pecs / ab lines
        cv.line([tuple(np.add(chest, -n * wt * .9) - u * .28 * sc), tuple(np.add(chest, -n * wt * .1) - u * .34 * sc)], lw * .6, sh(skin))
        cv.line([tuple(np.add(hip, -n * wb * .8) + u * .45 * sc), tuple(np.add(hip, -n * wb * .3) + u * .42 * sc)], lw * .5, sh(skin))
    # ---- neck, collar, head
    hc = P('head'); R = .33 * sc
    hc = (hc[0] + facing * .02 * sc, hc[1] - .1 * sc)
    cv.part(capsule(chest, (hc[0], hc[1] + R * .6), .075 * sc, .07 * sc), skin, lw)
    if st.get('collar'):
        cv.part(capsule(tuple(np.add(chest, u * .02 * sc)), tuple(np.add(chest, u * .3 * sc)), .15 * sc, .14 * sc), tc, lw,
                shade_poly=capsule(tuple(np.add(chest, u * .02 * sc + n * .08 * sc)), tuple(np.add(chest, u * .3 * sc + n * .08 * sc)), .15 * sc, .14 * sc), shade_col=sh(tc))
    if st.get('hood'):
        cv.part(capsule(tuple(np.add(chest, n * .22 * sc + u * .05 * sc)), tuple(np.add(chest, n * .26 * sc + u * .25 * sc)), .16 * sc, .14 * sc), tc, lw,
                shade_poly=capsule(tuple(np.add(chest, n * .32 * sc)), tuple(np.add(chest, n * .36 * sc + u * .25 * sc)), .16 * sc, .14 * sc), shade_col=sh(tc))
    if st.get('dial'):
        dc = (hc[0] - facing * .38 * sc, hc[1] - .05 * sc)
        for rr, ww in ((.95, .07), (.7, .045)):
            cv.ellipse(dc, rr * sc * .62, rr * sc, None, (200, 150, 60), ww * sc)
        for j in range(12):
            a = 2 * math.pi * j / 12 + (extra or {}).get('dial', 0)
            p = (dc[0] + math.cos(a) * .82 * sc * .62, dc[1] + math.sin(a) * .82 * sc)
            cv.ellipse(p, .05 * sc, .05 * sc, (235, 185, 80), LINE, lw * .5)
    # head: rounded skull + jaw toward the front
    head = []
    for i in range(40):
        t = 2 * math.pi * i / 40
        x = math.cos(t); y = math.sin(t)
        if y > 0: x = x * (1 - .18 * y) + .12 * y * (1 if x > 0 else .4); y *= 1.12
        head.append((hc[0] + facing * x * R, hc[1] + y * R))
    shade_h = [(hc[0] - facing * R * .1, hc[1] - R * 2), (hc[0] - facing * R * 2, hc[1] - R * 2), (hc[0] - facing * R * 2, hc[1] + R * 2), (hc[0] - facing * R * .25, hc[1] + R * 2)]
    hair = st.get('hair')
    if hair:   # back hair behind the head
        for poly, front in _hair_polys(hair, hc, R, facing):
            if not front: cv.part(poly, st['hair_col'], lw, shade_poly=[(hc[0] - facing * 3 * R, hc[1] - 4 * R), (hc[0] - facing * .2 * R, hc[1] - 4 * R), (hc[0] - facing * .5 * R, hc[1] + R), (hc[0] - facing * 3 * R, hc[1] + R)], shade_col=shade(st['hair_col'], .82))
    cv.part(head, skin, lw, shade_poly=shade_h, shade_col=sh(skin))
    # ear
    cv.part(capsule((hc[0] - facing * .05 * R, hc[1] + .1 * R), (hc[0] - facing * .1 * R, hc[1] + .3 * R), .14 * R, .12 * R), sh(skin), lw * .8)
    # face
    ex, ey = hc[0] + facing * .55 * R, hc[1] + .12 * R
    if st.get('glasses'):
        cv.ellipse((ex, ey), .24 * R, .21 * R, (16, 16, 22), LINE, lw * .6)
        cv.ellipse((ex - facing * .05 * R, ey - .07 * R), .06 * R, .04 * R, (90, 95, 120))
        cv.line([(ex - facing * .24 * R, ey - .02 * R), (hc[0] - facing * .05 * R, ey - .05 * R)], lw * .55)
    elif st.get('eye_col'):
        cv.ellipse((ex, ey), .1 * R, .17 * R, (255, 255, 255), LINE, lw * .5)
        cv.ellipse((ex + facing * .03 * R, ey + .02 * R), .07 * R, .13 * R, st['eye_col'])
        cv.ellipse((ex + facing * .04 * R, ey + .03 * R), .035 * R, .07 * R, (15, 15, 20))
        cv.ellipse((ex + facing * .0 * R, ey - .06 * R), .025 * R, .03 * R, (255, 255, 255))
        cv.line([(ex - facing * .14 * R, ey - .24 * R), (ex + facing * .14 * R, ey - .3 * R)], lw * .8)       # brow
    # mouth
    cv.line([(hc[0] + facing * .62 * R, hc[1] + .62 * R), (hc[0] + facing * .78 * R, hc[1] + .6 * R)], lw * .55)
    if hair:
        for poly, front in _hair_polys(hair, hc, R, facing):
            if front: cv.part(poly, st['hair_col'], lw)
    # ---- front limbs
    leg(0, False); arm(0, False)
    return dict(head=hc, R=R, hand=P('hand0'))
