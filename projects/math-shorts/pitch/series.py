# Mock-ups for three new series (same page style).
import math
exec(open('mock2.py').read().split('# Q2:')[0])
def T(x, y, t, c='#fff', s=40, w=900): return f'<text x="{x}" y="{y}" font-family="I" font-weight="{w}" font-size="{s}" text-anchor="middle" fill="{c}">{t}</text>'
def shape(kind, x, y, s=34):
    if kind == 'c': return f'<circle cx="{x}" cy="{y-s}" r="{s}" fill="{RED}"/>'
    if kind == 's': return f'<rect x="{x-s}" y="{y-2*s}" width="{2*s}" height="{2*s}" rx="6" fill="{BLUE}"/>'
    return f'<polygon points="{x-s*1.1},{y} {x+s*1.1},{y} {x},{y-2*s}" fill="{YEL}"/>'
def scale(cx, by, left, right, tilt=0, w=300, q=False):
    o = f'<polygon points="{cx-40},{by} {cx+40},{by} {cx},{by-170}" fill="#3A3A46"/>'
    dy = math.tan(tilt) * w/2
    lx, ly, rx, ry = cx-w/2, by-170+dy, cx+w/2, by-170-dy
    o += f'<line x1="{lx}" y1="{ly}" x2="{rx}" y2="{ry}" stroke="#fff" stroke-width="8" stroke-linecap="round"/>'
    for (px, py, items) in [(lx, ly, left), (rx, ry, right)]:
        o += f'<line x1="{px}" y1="{py}" x2="{px}" y2="{py+90}" stroke="#fff" stroke-width="3"/><line x1="{px-90}" y1="{py+90}" x2="{px+90}" y2="{py+90}" stroke="#fff" stroke-width="6"/>'
        n = len(items)
        for i, k in enumerate(items): o += shape(k, px + (i-(n-1)/2)*62, py+86, 26)
    if q: o += T(cx, by-210, '?', '#fff', 70)
    return o

# 1) balance scales (visual algebra)
svg = scale(270, 830, ['c', 'c'], ['s'], w=230) + scale(740, 830, ['s'], ['t', 't'], w=230)
svg += '<line x1="80" y1="880" x2="1000" y2="880" stroke="#2A2A34" stroke-width="4"/>'
svg += scale(540, 1170, ['t', 't', 't'], ['s'], q=True, w=360)
open('s1.html', 'w').write(page2('Which side goes down?', 'Read the top two', svg, ['Left', 'Even', 'Right']))

# 2) pipes: which glass fills first?
svg = ''
P = '#9A9AA8'
def pipe(pts, c=P, w=22): return '<path d="M' + ' L'.join(f'{x} {y}' for x, y in pts) + f'" fill="none" stroke="{c}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>'
svg += f'<path d="M500 560 L580 560 L560 610 L520 610 Z" fill="{P}"/>'      # funnel
svg += pipe([(540, 610), (540, 680)]) + pipe([(220, 680), (860, 680)])
svg += pipe([(220, 680), (220, 900), (360, 900), (360, 990)])               # to A (long)
svg += pipe([(540, 680), (540, 800), (700, 800), (700, 990)])               # to C? via
svg += pipe([(860, 680), (860, 990)])
svg += f'<line x1="660" y1="780" x2="700" y2="820" stroke="{RED}" stroke-width="10"/><line x1="700" y1="780" x2="660" y2="820" stroke="{RED}" stroke-width="10"/>'   # blocked
for x, l, c in [(360, 'A', RED), (700, 'B', BLUE), (860, 'C', YEL)]:
    svg += f'<path d="M{x-60} 1000 L{x-46} 1140 L{x+46} 1140 L{x+60} 1000" fill="none" stroke="#fff" stroke-width="6"/>' + lbl(x, 1185, l, c).replace('y="1179"', 'y="1179"')
svg += f'<path d="M548 470 Q560 520 540 560" fill="none" stroke="#7FD8FF" stroke-width="14" stroke-linecap="round"/>'
open('s2.html', 'w').write(page2('Which glass fills first?', 'X = blocked', svg, ['A', 'B', 'C']).replace('top:1222px', 'top:1252px').replace('top:1310px', 'top:1330px'))

# 3) gears: which way does the last one turn?
def gear(cx, cy, r, teeth, c, rot=0):
    pts = []
    for i in range(teeth*2):
        a = rot + i * math.pi / teeth
        rr = r + 16 if i % 2 == 0 else r - 4
        pts += [(cx + rr*math.cos(a - math.pi/teeth/2.2), cy + rr*math.sin(a - math.pi/teeth/2.2)), (cx + rr*math.cos(a + math.pi/teeth/2.2), cy + rr*math.sin(a + math.pi/teeth/2.2))]
    return '<polygon points="' + ' '.join(f'{x:.0f},{y:.0f}' for x, y in pts) + f'" fill="{c}"/><circle cx="{cx}" cy="{cy}" r="{r*0.28}" fill="#0E0E12"/>'
svg = gear(250, 700, 100, 12, '#5A5A68') + gear(363, 835, 70, 9, '#5A5A68', 0.2) + gear(538, 771, 110, 13, '#5A5A68', 0.1) + gear(636, 941, 80, 10, '#C8C8D2', 0.3)
arc = [(250 + 150*math.cos(math.radians(d)), 700 + 150*math.sin(math.radians(d))) for d in range(-150, -40, 5)]
svg += '<path d="M' + ' L'.join(f'{x:.0f} {y:.0f}' for x, y in arc) + f'" fill="none" stroke="{GRN}" stroke-width="8"/>'
e = arc[-1]; svg += f'<polygon points="{e[0]+18},{e[1]+8} {e[0]-14},{e[1]+12} {e[0]+4},{e[1]-20}" fill="{GRN}"/>'
svg += T(636, 941 + 20, '?', '#0E0E12', 60)
open('s3.html', 'w').write(page2('Which way does it spin?', 'Gray = turning gears', svg, ['↻', '↺', 'Stuck']))
