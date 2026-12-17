# Mock-ups for clearer Q2 / Q3 (same page style as mock.py).
import math
exec(open('mock.py').read().split('# ---- 1.')[0])
def chips_words(words):
    return ''.join(f'<div style="display:flex;flex-direction:column;align-items:center;gap:10px"><div class="chip" style="background:{c}">{l}</div><div style="font-weight:700;font-size:38px;color:#cfcfd8">{w}</div></div>' for (l, c), w in zip([('A', RED), ('B', BLUE), ('C', YEL)], words))
def page2(title, note, svg, words):
    h = page(title, f'<span style="color:#9a9aa8;font-size:44px">{note}</span>', svg, [])
    return h.replace('<div class="row"></div>', f'<div class="row" style="top:1310px">{chips_words(words)}</div>').replace('top:1238px', 'top:1222px')

# Q2: two wheels, one slope, same weight
svg = ''
x0, y0, x1, y1 = 120, 640, 900, 1120
svg += f'<polygon points="{x0},{y0} {x1},{y1} {x0},{y1}" fill="#1C1C24"/><line x1="{x0}" y1="{y0}" x2="{x1}" y2="{y1}" stroke="#fff" stroke-width="7"/>'
ang = math.atan2(y1-y0, x1-x0); ux, uy = math.cos(ang), math.sin(ang); nx, ny = uy, -ux
for i, (kind, c, s) in enumerate([('hollow', RED, 120), ('solid', BLUE, 330)]):
    r = 78; cx, cy = x0+ux*s+nx*r, y0+uy*s+ny*r
    if kind == 'hollow': svg += f'<circle cx="{cx}" cy="{cy}" r="{r-11}" fill="none" stroke="{c}" stroke-width="22"/>'
    else: svg += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}"/>'
    svg += f'<text x="{cx}" y="{cy-r-24}" font-family="I" font-weight="900" font-size="46" text-anchor="middle" fill="{c}">{kind.upper()}</text>'
svg += f'<line x1="{x1-40}" y1="{y1-260}" x2="{x1-40}" y2="{y1+10}" stroke="#fff" stroke-width="6" stroke-dasharray="14 10"/><text x="{x1-40}" y="{y1-280}" font-family="I" font-weight="900" font-size="40" text-anchor="middle" fill="#fff">FINISH</text>'
open('q2b.html', 'w').write(page2('Which wins?', 'Same weight · same size', svg, ['Hollow', 'Solid', 'Tie']))

# Q3: pendulum, cut at the highest point of the swing
P = (540, 600); L = 430; a = math.radians(42)
B = (P[0]+L*math.sin(a), P[1]+L*math.cos(a))
svg = f'<rect x="{P[0]-160}" y="{P[1]-22}" width="320" height="22" fill="#3A3A46"/>'
arc = [(P[0]+L*math.sin(math.radians(d)), P[1]+L*math.cos(math.radians(d))) for d in range(-42, 43, 2)]
svg += '<path d="M' + ' L'.join(f'{x:.0f} {y:.0f}' for x, y in arc) + '" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 12" opacity="0.5"/>'
gb = (P[0]-L*math.sin(a), P[1]+L*math.cos(a))
svg += f'<line x1="{P[0]}" y1="{P[1]}" x2="{gb[0]}" y2="{gb[1]}" stroke="#fff" stroke-width="3" opacity="0.18"/><circle cx="{gb[0]}" cy="{gb[1]}" r="30" fill="#fff" opacity="0.18"/>'
svg += f'<line x1="{P[0]}" y1="{P[1]}" x2="{B[0]}" y2="{B[1]}" stroke="#fff" stroke-width="5"/>'
sx, sy = P[0]+0.45*L*math.sin(a), P[1]+0.45*L*math.cos(a)
svg += f'<g transform="translate({sx+14},{sy}) rotate(-48)"><circle cx="-24" cy="36" r="14" fill="none" stroke="#fff" stroke-width="6"/><circle cx="24" cy="36" r="14" fill="none" stroke="#fff" stroke-width="6"/><line x1="-16" y1="24" x2="20" y2="-34" stroke="#fff" stroke-width="7" stroke-linecap="round"/><line x1="16" y1="24" x2="-20" y2="-34" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g>'
opts = [[B, (B[0], B[1]+300)], [B] + [(B[0]+8*t, B[1]+ 0.9*t*t/8 - 0) for t in range(1, 26)], [B] + [(B[0]-math.cos(a)*9*t, B[1]+math.sin(a)*9*t*0.15 + 0.25*t*t) for t in range(1, 26)]]
for o, c in zip(opts, [RED, BLUE, YEL]):
    svg += '<path d="M' + ' L'.join(f'{x:.0f} {y:.0f}' for x, y in o) + f'" fill="none" stroke="{c}" stroke-width="7" stroke-dasharray="20 14" stroke-linecap="round"/>'
svg += f'<circle cx="{B[0]}" cy="{B[1]}" r="30" fill="#fff"/>'
svg += lbl(opts[0][-1][0]+50, opts[0][-1][1]-20, 'A', RED) + lbl(opts[1][-1][0]+10, opts[1][-1][1]+50, 'B', BLUE) + lbl(opts[2][-1][0]-50, opts[2][-1][1]+10, 'C', YEL)
svg += f'<text x="{B[0]+20}" y="{B[1]-60}" font-family="I" font-weight="900" font-size="38" text-anchor="middle" fill="#fff">CUT HERE</text>'
open('q3b.html', 'w').write(page2('Cut it. Where does it go?', 'Cut at the top of the swing', svg, ['Down', 'Out', 'Back']))
