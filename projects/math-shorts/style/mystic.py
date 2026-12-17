# Simple + mystical style samples for the race.
import math
exec(open('styles.py').read().split('def page(st):')[0])
F2 = 'file:///home/user/-/projects/math-shorts/public/fonts/'
def T(x, y, t, fill, s=40, fam='C', w=600, ls=4, op=1): return f'<text x="{x}" y="{y}" font-family="{fam}" font-weight="{w}" font-size="{s}" letter-spacing="{ls}" text-anchor="middle" fill="{fill}" opacity="{op}">{t}</text>'

def page(st):
    c = st['cols']
    defs = f'''<defs><filter id="g" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="{st['blur']}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="halo" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="16"/></filter>
<radialGradient id="bg" cx="50%" cy="48%" r="70%"><stop offset="0" stop-color="{st['bg'][0]}"/><stop offset="1" stop-color="{st['bg'][1]}"/></radialGradient></defs>'''
    b = '<rect width="1080" height="1920" fill="url(#bg)"/>' + st['deco']
    for i, pts in enumerate(TR):
        b += f'<path d="{d(pts)}" fill="none" stroke="{c[i]}" stroke-width="{st["lw"]}" stroke-linecap="round" opacity="{st["lop"]}"/>'
    b += f'<line x1="900" y1="1040" x2="900" y2="1190" stroke="{st["ink"]}" stroke-width="1.5" opacity="0.6"/>' + T(900, 1015, 'FINISH', st['ink'], 26, op=0.7)
    b += f'<circle cx="{S[0]}" cy="{S[1]}" r="5" fill="{st["ink"]}" opacity="0.7"/>' + T(S[0], S[1] - 34, 'START', st['ink'], 26, op=0.6)
    for i, pts in enumerate(TR):
        k = int(PROG[i] * (len(pts) - 1))
        tr = pts[max(0, k - 60):k + 1]
        b += f'<path d="{d(tr)}" fill="none" stroke="{c[i]}" stroke-width="{st["lw"]+2}" stroke-linecap="round" opacity="0.9" filter="url(#g)"/>'
        x, y = pts[k]
        b += f'<circle cx="{x}" cy="{y}" r="30" fill="{c[i]}" opacity="0.35" filter="url(#halo)"/><circle cx="{x}" cy="{y}" r="9" fill="#fff" filter="url(#g)"/>'
    lab = [(at(TR[0], .45)[0] + 40, at(TR[0], .45)[1] + 58), (560, 872), (205, 1100)]
    for i, (x, y) in enumerate(lab): b += T(x, y + 12, 'ABC'[i], c[i], 40, op=0.95)
    chips = ''.join(f'<div class="chip"><span style="color:{c[i]}">{l}</span></div>' for i, l in enumerate('ABC'))
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:C;src:url({F2}cinzel-latin-400-normal.woff2);font-weight:400}}@font-face{{font-family:C;src:url({F2}cinzel-latin-600-normal.woff2);font-weight:600}}
@font-face{{font-family:I;src:url({F2}Inter-Bold.otf);font-weight:700}}
body{{margin:0;width:1080px;height:1920px;position:relative;overflow:hidden;background:{st['bg'][1]}}}
.q{{position:absolute;top:272px;width:1080px;text-align:center;font-family:C;font-weight:400;font-size:30px;letter-spacing:12px;color:{st['ink']};opacity:.55}}
.t{{position:absolute;top:318px;width:1080px;text-align:center;font-family:C;font-weight:600;font-size:70px;letter-spacing:3px;color:{st['ink']}}}
.line{{position:absolute;top:430px;left:490px;width:100px;height:1px;background:{st['ink']};opacity:.4}}
.row{{position:absolute;top:1340px;width:1080px;display:flex;justify-content:center;gap:56px}}
.chip{{width:120px;height:120px;border-radius:60px;border:1.5px solid {st['ink']}55;display:flex;align-items:center;justify-content:center;font-family:C;font-weight:600;font-size:56px}}
.p{{position:absolute;top:1250px;width:1080px;text-align:center;font-family:C;font-size:30px;letter-spacing:8px;color:{st['ink']};opacity:.6}}
svg{{position:absolute;left:0;top:0}}</style></head><body>
<svg width="1080" height="1920">{defs}{b}</svg>
<div class="q">I · III</div><div class="t">Which ball wins?</div><div class="line"></div>
<div class="p">PAUSE &amp; GUESS · 3</div><div class="row">{chips}</div></body></html>'''

stars = ''.join(f'<circle cx="{(i*397)%1080}" cy="{(i*733)%1920}" r="{0.6+(i%4)*0.35}" fill="#fff" opacity="{0.08+(i%6)*0.05}"/>' for i in range(220))
# 1: gold, silver, moonblue on black, star dust
v1 = dict(cols=['#E8C77A', '#E9E6DF', '#9CC8E8'], bg=['#121521', '#030408'], ink='#EDE6D6', lw=2, lop=0.55, blur=6, deco=stars)
# 2: one colour family (moonlight) + faint orbit circles
orbits = ''.join(f'<circle cx="540" cy="920" r="{r}" fill="none" stroke="#C9D6FF" stroke-width="1" opacity="{0.06+0.02*(k%2)}"/>' for k, r in enumerate(range(120, 900, 95))) + stars
v2 = dict(cols=['#F4F1FF', '#B8C6FF', '#7E8FD6'], bg=['#141A33', '#04050C'], ink='#E6EAFF', lw=1.6, lop=0.5, blur=7, deco=orbits)
# 3: all gold on deep black, sacred-geometry guides
geo = '<g stroke="#C9A45C" fill="none" stroke-width="1" opacity="0.13">' + \
      '<circle cx="540" cy="920" r="380"/><circle cx="540" cy="920" r="220"/>' + \
      ''.join(f'<circle cx="{540+220*math.cos(a)}" cy="{920+220*math.sin(a)}" r="220"/>' for a in [k*math.pi/3 for k in range(6)]) + \
      '<polygon points="540,540 869,1110 211,1110"/><polygon points="540,1300 869,730 211,730"/></g>'
v3 = dict(cols=['#F2D58A', '#C9A45C', '#8E7340'], bg=['#16120B', '#040302'], ink='#EADBB8', lw=2, lop=0.6, blur=6, deco=geo)
for n, st in [('m1', v1), ('m2', v2), ('m3', v3)]: open(f'{n}.html', 'w').write(page(st))
