# "Which wins?" race series: every question is a race, no rules to read.
import math
exec(open('mock2.py').read().split('# Q2:')[0])
def T(x, y, t, c='#fff', s=40, w=900): return f'<text x="{x}" y="{y}" font-family="I" font-weight="{w}" font-size="{s}" text-anchor="middle" fill="{c}">{t}</text>'
def P(pts, c, w=8): return '<path d="M' + ' L'.join(f'{x:.0f} {y:.0f}' for x, y in pts) + f'" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def finish(x, y0, y1): return f'<line x1="{x}" y1="{y0}" x2="{x}" y2="{y1}" stroke="#fff" stroke-width="6" stroke-dasharray="14 10"/>' + T(x, y0 - 20, 'FINISH')
def start(x, y0, y1): return f'<line x1="{x}" y1="{y0}" x2="{x}" y2="{y1}" stroke="#777784" stroke-width="4"/>' + T(x, y0 - 20, 'START', '#9a9aa8', 36, 700)

# 1) flat vs hill vs valley (same start and finish height)
svg = ''
for k, (c, kind) in enumerate([(RED, 'flat'), (BLUE, 'hill'), (YEL, 'valley')]):
    y = 700 + k * 190; x0, x1 = 150, 870
    if kind == 'flat': pts = [(x0, y), (x1, y)]
    else:
        s = -1 if kind == 'hill' else 1
        pts = [(x0 + (x1 - x0) * i / 60, y + s * 90 * math.sin(math.pi * i / 60) ** 2) for i in range(61)]
    svg += P(pts, c) + f'<circle cx="{x0 + 10}" cy="{y - 26}" r="24" fill="{c}"/>' + lbl(95, y - 26, 'ABC'[k], c)
svg += start(150, 600, 1180) + finish(880, 600, 1180)
open('r1.html', 'w').write(page2('Which wins?', '', svg, ['Flat', 'Hill', 'Valley']))

# 2) heavy vs light ball dropped
svg = f'<rect x="200" y="560" width="640" height="20" fill="#3A3A46"/><line x1="80" y1="1180" x2="1000" y2="1180" stroke="#fff" stroke-width="6"/>'
svg += f'<circle cx="360" cy="640" r="60" fill="{RED}"/>' + T(360, 660, '10kg', '#0E0E12', 40) + lbl(360, 530 - 0, 'A', RED).replace('y="550"', 'y="550"')
svg += f'<circle cx="680" cy="655" r="45" fill="{BLUE}"/>' + T(680, 672, '1kg', '#0E0E12', 36) + lbl(680, 530, 'B', BLUE)
svg += f'<path d="M360 720 L360 1150 M680 720 L680 1150" stroke="#fff" stroke-width="4" stroke-dasharray="4 16" opacity="0.5"/>'
open('r2.html', 'w').write(page2('Which lands first?', '', svg, ['Heavy', 'Light', 'Tie']))

# 3) rolling ball vs sliding block vs rolling ring on the same slope (no friction for the block)
svg = ''
x0, y0, x1, y1 = 130, 620, 900, 1150
svg += f'<polygon points="{x0},{y0} {x1},{y1} {x0},{y1}" fill="#1C1C24"/>'
ang = math.atan2(y1 - y0, x1 - x0); ux, uy = math.cos(ang), math.sin(ang); nx, ny = uy, -ux
for k, (c, kind, name) in enumerate([(RED, 'ball', 'BALL'), (BLUE, 'block', 'ICE CUBE'), (YEL, 'ring', 'RING')]):
    s = 70 + k * 150; r = 46
    cx, cy = x0 + ux * s + nx * r, y0 + uy * s + ny * r
    if kind == 'ball': svg += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}"/>'
    elif kind == 'ring': svg += f'<circle cx="{cx}" cy="{cy}" r="{r - 9}" fill="none" stroke="{c}" stroke-width="18"/>'
    else: svg += f'<rect x="{cx - r}" y="{cy - r}" width="{2 * r}" height="{2 * r}" rx="10" fill="{c}" transform="rotate({math.degrees(ang)} {cx} {cy})"/>'
    svg += T(cx + nx * 80, cy + ny * 80, name, c, 36)
svg += f'<line x1="{x0}" y1="{y0}" x2="{x1}" y2="{y1}" stroke="#fff" stroke-width="7"/>'
svg += finish(860, 900, 1180)
open('r3.html', 'w').write(page2('Which wins?', '', svg, ['Ball', 'Ice cube', 'Ring']))
