# Three new candidates for Q2/Q3: as easy to read at a glance as Q1.
import math
exec(open('mock2.py').read().split('# Q2:')[0])
def T(x, y, t, c='#fff', s=40, w=900): return f'<text x="{x}" y="{y}" font-family="I" font-weight="{w}" font-size="{s}" text-anchor="middle" fill="{c}">{t}</text>'

# --- X: dropped vs shot sideways: which lands first?
svg = f'<rect x="120" y="700" width="420" height="24" fill="#3A3A46"/><rect x="140" y="724" width="20" height="460" fill="#3A3A46"/><rect x="500" y="724" width="20" height="460" fill="#3A3A46"/>'
svg += '<line x1="80" y1="1184" x2="960" y2="1184" stroke="#fff" stroke-width="6"/>'
svg += f'<circle cx="510" cy="672" r="28" fill="{RED}"/><line x1="420" y1="672" x2="468" y2="672" stroke="{RED}" stroke-width="7"/><polygon points="476,672 458,660 458,684" fill="{RED}"/>'
svg += T(440, 630, 'SHOT', RED, 40)
svg += f'<circle cx="600" cy="672" r="28" fill="{BLUE}"/>' + T(690, 630, 'DROPPED', BLUE, 40)
svg += f'<path d="M600 710 L600 1150" stroke="{BLUE}" stroke-width="5" stroke-dasharray="4 16" opacity="0.6"/>'
open('x1.html', 'w').write(page2('Which lands first?', 'Same height · same moment', svg, ['Shot', 'Dropped', 'Tie']))

# --- Y: bottle with 3 holes: which jet goes farthest?
bx, by, bw, bh = 220, 600, 240, 560
svg = f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" rx="26" fill="none" stroke="#fff" stroke-width="6"/>'
svg += f'<rect x="{bx+6}" y="{by+40}" width="{bw-12}" height="{bh-46}" rx="20" fill="#2EC4FF" opacity="0.28"/>'
svg += '<line x1="80" y1="1166" x2="960" y2="1166" stroke="#fff" stroke-width="6"/>'
for i, (c, l) in enumerate([(RED, 'A'), (BLUE, 'B'), (YEL, 'C')]):
    y = by + 40 + (bh-46) * (i+1) / 4
    svg += f'<circle cx="{bx+bw}" cy="{y}" r="11" fill="#0E0E12" stroke="#fff" stroke-width="4"/><rect x="{bx+bw+4}" y="{y-9}" width="34" height="18" rx="6" fill="#C8A27A"/>'
    svg += lbl(bx+bw+90, y, l, c)
svg += T(700, 900, '?', '#3A3A46', 220)
open('y1.html', 'w').write(page2('Which shoots farthest?', 'Pull the plugs', svg, ['Top', 'Middle', 'Bottom']))

# --- Z: three block towers: which one falls?
svg = '<line x1="60" y1="1180" x2="1000" y2="1180" stroke="#fff" stroke-width="6"/>'
BW, BH = 150, 70
towers = [[0, 40, 70, 85], [0, 75, 110, 30], [0, -45, 30, -20]]     # x offsets of each block (bottom to top)
for k, (offs, c) in enumerate(zip(towers, [RED, BLUE, YEL])):
    cx = 210 + k * 300
    for j, o in enumerate(offs):
        svg += f'<rect x="{cx-BW/2+o}" y="{1180-BH*(j+1)}" width="{BW}" height="{BH-4}" rx="8" fill="{c}" opacity="{0.55+0.15*j}"/>'
    svg += lbl(cx, 1180 - BH*len(offs) - 70, 'ABC'[k], c)
open('z1.html', 'w').write(page2('Which one falls?', 'Same blocks', svg, ['', '', '']))
