"""Physics mockup: horse sheds grains into still air (drag) -> point vortices tear it -> grains fall into
per-grain harmonic wells on a sheep shape (spring + damping => spiral 'wool' orbits). All motion integrated."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
W, H, FPS = 1080, 1920, 60; rng = np.random.default_rng(11)
EF = ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf', 109)
def mask(ch, size, flip):
    im = Image.new('RGBA', (160, 140)); ImageDraw.Draw(im).text((10, 5), ch, font=EF, embedded_color=True)
    a = im.split()[3]; a = a.crop(a.getbbox())
    if flip: a = a.transpose(Image.FLIP_LEFT_RIGHT)
    s = size / max(a.size); return np.asarray(a.resize((int(a.size[0] * s), int(a.size[1] * s)), Image.LANCZOS), float) / 255
def sample(m, n, edge=3.0):
    gy, gx = np.gradient(m); p = (m > 0.5) * (0.5 + edge * np.clip(np.hypot(gx, gy) * 4, 0, 1)); p = p.ravel() / p.sum()
    y, x = np.divmod(rng.choice(m.size, n, p=p), m.shape[1]); return np.stack([x - m.shape[1] / 2 + rng.random(n), y - m.shape[0] / 2 + rng.random(n)], 1)

N = 22000
horse = sample(mask('🐎', 760, True), N)            # horse-relative offsets
sheep = sample(mask('🐑', 700, False), N, 2.0) + [540, 860]
rng.shuffle(sheep)
hc = np.array([-320.0, 860.0]); hv = np.array([3.2, 0.0])   # horse centre & velocity (px/frame)
pos = horse + hc; vel = np.tile(hv, (N, 1)); attached = np.ones(N, bool)
# point vortices (x, y, strength) appear at t=6s
vort = np.array([[520, 760, 2600.0], [640, 980, 2200.0], [420, 1020, -1200.0]]); vpos = vort[:, :2].copy()
hist = []; T = 20 * FPS; snaps = {int(4.5 * FPS): 'p1', int(10.5 * FPS): 'p2', int(19 * FPS): 'p3'}
def vfield(p, vp, g, core=40.0):
    u = np.zeros_like(p)
    for (x, y), G in zip(vp, g):
        d = p - [x, y]; r2 = (d ** 2).sum(1) + core ** 2
        u[:, 0] += -G * d[:, 1] / (2 * np.pi * r2) * 2.2; u[:, 1] += G * d[:, 0] / (2 * np.pi * r2) * 2.2
    return u
def ss(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)

frames = {}
for f in range(T):
    t = f / FPS
    # horse glides until 6 s, then slows
    hv[0] = 3.2 * (1 - ss((t - 5.5) / 1.5)); hc += hv
    pos[attached] = horse[attached] + hc
    vel[attached] = hv
    # shedding: grains let go of the body (rate rises after 5.5 s)
    rate = 0.004 + 0.05 * ss((t - 5.5) / 1.2)
    rel = attached & (rng.random(N) < rate); attached &= ~rel
    free = ~attached
    # forces on free grains
    acc = np.zeros((N, 2))
    acc[free] += -0.04 * vel[free]                                      # air drag
    acc[free] += rng.normal(0, 0.05, (free.sum(), 2))                   # thermal jitter
    gV = ss((t - 6) / 1.5) * (1 - ss((t - 12.5) / 2.5))                 # vortex strength envelope
    if gV > 0:
        g = vort[:, 2] * gV
        uv = vfield(pos[free], vpos, g); acc[free] += 0.08 * (uv - vel[free])   # grains are dragged by the swirling air
        vu = vfield(vpos, vpos, g, 60); vpos += vu * 0.5                      # vortices advect each other
    k = 0.05 * ss((t - 11) / 4) ** 2                                       # sheep wells switch on
    if k > 0:
        acc[free] += -k * (pos[free] - sheep[free]) - 0.02 * ss((t - 11) / 4) * vel[free] + rng.normal(0, 0.8 * ss((t - 12) / 3), (free.sum(), 2))
    vel += acc; pos += vel
    hist.append(pos.copy());
    if len(hist) > 26: hist.pop(0)
    if f in snaps: frames[snaps[f]] = (t, [h.copy() for h in hist], attached.copy())

def render(name, t, hs, att):
    cv = np.zeros((H, W, 3))
    warm = np.array((1.0, 0.75, 0.5)); rose = np.array((1.0, 0.6, 0.7)); cool = np.array((0.75, 0.85, 1.0)); white = np.array((1.0, 0.97, 0.92))
    mix = ss((t - 9) / 6)
    hue = rng.random(N)[:, None]
    col = ((warm * (1 - hue) + rose * hue) * (1 - mix) + (cool * (1 - hue) + white * hue) * mix) * (0.5 + 0.9 * rng.random((N, 1)) ** 3)
    L = len(hs)
    for j in range(1, L):
        a, b = hs[j - 1], hs[j]; w = (j / L) ** 3 * 0.4
        for s in np.linspace(0, 1, 4, endpoint=False):
            p = a + (b - a) * s; x, y = p[:, 0], p[:, 1]; m = (x >= 0) & (x < W - 1) & (y >= 0) & (y < H - 1)
            np.add.at(cv, (y[m].astype(int), x[m].astype(int)), col[m] * w)
    img = 1 - np.exp(-cv * (0.45 if name == "p3" else 1.4))
    im = Image.fromarray((img * 255).astype(np.uint8)); out = np.asarray(im, float) / 255
    for r, kk in ((2, 0.7), (10, 0.55), (45, 0.5)):
        bl = np.asarray(im.filter(ImageFilter.GaussianBlur(r)), float) / 255; out = 1 - (1 - out) * (1 - kk * bl * 1.6)
    im = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    r2 = np.random.default_rng(5)
    for _ in range(350):
        x, y = r2.uniform(0, W), r2.uniform(0, H); rr = 0.5 + 1.2 * r2.random() ** 4; v = int(80 + 130 * r2.random())
        d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(v, v, min(255, v + 20)))
    if name == 'p3':
        f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf', 110); tx = '2 0 2 7'
        d.text(((W - d.textlength(tx, font=f)) / 2, 1320), tx, font=f, fill=(235, 212, 165))
    im.save(f'pitch/{name}.png')
for k, (t, hs, att) in frames.items(): render(k, t, hs, att)
