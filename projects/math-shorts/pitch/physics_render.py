import json, math
exec(open('gravity.py').read().split('# ---------- 1.')[0])
D = json.load(open('physics_ideas.json'))
# 1 galton
g = D['galton']; b = ''
for x, y, r in g['pegs']: b += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r+1:.1f}" fill="{INK}" opacity="0.55"/>'
for x, y0, y1 in g['walls']: b += f'<line x1="{x:.1f}" y1="{y0:.1f}" x2="{x:.1f}" y2="{y1:.1f}" stroke="{INK}" stroke-width="1" opacity="0.25"/>'
for x0, y0, x1, y1 in g['funnel']: b += f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{INK}" stroke-width="1.5" opacity="0.4"/>'
xs = [w[0] for w in g['walls']]
b += f'<line x1="{xs[0]:.1f}" y1="{g["floor"]:.1f}" x2="{xs[-1]:.1f}" y2="{g["floor"]:.1f}" stroke="{INK}" stroke-width="1.5" opacity="0.4"/>'
for x, y, v in g['balls']:
    u = (x - 540) / 260 * 0.5 + 0.5; moving = v > 1
    b += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{g["R"]:.1f}" fill="{"#fff" if moving else flow(u)}" opacity="{0.95 if moving else 0.85}"' + (' filter="url(#g)"' if moving else '') + '/>'
open('ph1.html', 'w').write(page(b, 'Bounce', 'REAL COLLISIONS · SAME SHAPE').replace('top:1420px', 'top:1500px'))
# 2 three balls
t = D['three']; b = ''
for x, y, r in t['pegs']: b += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r+1:.1f}" fill="{INK}" opacity="0.5"/>'
for x in t['walls']: b += f'<line x1="{x:.1f}" y1="{t["binTop"]:.1f}" x2="{x:.1f}" y2="{t["floor"]:.1f}" stroke="{INK}" stroke-width="1" opacity="0.25"/>'
b += f'<path d="M{t["side"][0]} 400 L{t["side"][0]} {t["floor"]} L{t["side"][1]} {t["floor"]} L{t["side"][1]} 400" fill="none" stroke="{INK}" stroke-width="1.5" opacity="0.35"/>'
cols = [flow(0), flow(.5), flow(1)]
for k, run in enumerate(t['runs']):
    b += f'<path d="{path(run)}" fill="none" stroke="{cols[k]}" stroke-width="2.4" opacity="0.75" filter="url(#g)"/>'
for k, run in enumerate(t['runs']): b += star(*run[-1], cols[k], t['R'], 30)
b += star(*t['runs'][0][0], '#fff', 6, 26)
open('ph2.html', 'w').write(page(b, 'Same drop', 'THREE BALLS · 0.0001 APART').replace('top:1420px', 'top:1460px'))
# 3 drum
d = D['drum']; b = ''
cx, cy, R, a = d['cx'], d['cy'], d['R'], d['ang']
a0, a1 = a + d['gap'], a + 2 * math.pi - d['gap']
b += f'<path d="M{cx+R*math.cos(a0):.1f} {cy+R*math.sin(a0):.1f} A{R} {R} 0 1 1 {cx+R*math.cos(a1):.1f} {cy+R*math.sin(a1):.1f}" fill="none" stroke="{INK}" stroke-width="2.5" opacity="0.6"/>'
b += f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="{flow(.5)}" opacity="0.05"/>'
for q in d['baffles']: aa = a + q; b += f'<line x1="{cx+R*math.cos(aa):.1f}" y1="{cy+R*math.sin(aa):.1f}" x2="{cx+d["inner"]*math.cos(aa):.1f}" y2="{cy+d["inner"]*math.sin(aa):.1f}" stroke="{INK}" stroke-width="2" opacity="0.5"/>'
f = d['funnel']; b += f'<path d="M{f[0]} {f[1]} L{f[2]} {f[3]} L{f[2]} {d["tube"][3]} L{f[4]} {d["tube"][3]} L{f[4]} {f[5]} L{f[6]} {f[1]}" fill="none" stroke="{INK}" stroke-width="1.8" opacity="0.5"/>'
pal = [flow(0), flow(.5), flow(1)]
for x, y, c in d['balls']: b += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{d["br"]-1:.1f}" fill="{pal[c]}" opacity="0.9" filter="url(#g)"/>'
open('ph3.html', 'w').write(page(b, 'Which comes out?', 'EVERY COLOUR · EQUAL CHANCE').replace('top:1420px', 'top:1560px'))
