# Style samples: the same race frame drawn in three looks.
import math
F = 'file:///home/user/-/projects/math-shorts/public/fonts/'
S, E = (190, 680), (870, 1160)
def cyc():
    dx, dy = E[0]-S[0], E[1]-S[1]; lo, hi = 0.1, 6.2
    for _ in range(80):
        m = (lo+hi)/2
        if (m-math.sin(m))/(1-math.cos(m)) < dx/dy: lo = m
        else: hi = m
    a = dy/(1-math.cos(lo)); return [(S[0]+a*(u-math.sin(u)), S[1]+a*(1-math.cos(u))) for u in [lo*i/200 for i in range(201)]]
TR = [cyc(), [(S[0]+(E[0]-S[0])*i/200, S[1]+(E[1]-S[1])*i/200) for i in range(201)],
      [(S[0]+70*math.sin(i/120*math.pi/2)**2, S[1]+(E[1]-S[1])*math.sin(i/120*math.pi/2)) for i in range(121)] + [(S[0]+70+(E[0]-S[0]-70)*i/80, E[1]) for i in range(1, 81)]]
PROG = [0.72, 0.5, 0.58]
def d(pts): return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts)
def at(pts, u): return pts[int(u*(len(pts)-1))]

def page(st):
    c = st['cols']
    defs = f'''<defs>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="{st.get('blur',10)}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
<filter id="shadow" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="{st.get('shadow','#000')}" flood-opacity="0.28"/></filter>
{''.join(f'<radialGradient id="ball{i}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity="0.95"/><stop offset="0.25" stop-color="{col}"/><stop offset="1" stop-color="{st["dark"][i]}"/></radialGradient>' for i, col in enumerate(c))}
{st['bgdef']}</defs>'''
    body = st['bg']
    for i, pts in enumerate(TR):
        body += st['track'](d(pts), c[i], i)
    # finish + start
    body += st['finish']
    for i, pts in enumerate(TR):
        u = PROG[i]; k = int(u*(len(pts)-1))
        body += st['trail'](pts[max(0, k-40):k+1], c[i])
        x, y = pts[k]; body += st['ball'](x, y, c[i], i)
    lab = [(at(TR[0], .45)[0]+40, at(TR[0], .45)[1]+60), (560, 870), (200, 1100)]
    body += ''.join(st['tag'](x, y, 'ABC'[i], c[i]) for i, (x, y) in enumerate(lab))
    chips = ''.join(f'<div class="chip" style="{st["chip"](c[i], i)}">{l}</div>' for i, l in enumerate('ABC'))
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:I;src:url({F}Inter-Black.otf);font-weight:900}}@font-face{{font-family:I;src:url({F}Inter-Bold.otf);font-weight:700}}
body{{margin:0;width:1080px;height:1920px;font-family:I;position:relative;overflow:hidden;background:{st['page']}}}
.t{{position:absolute;top:300px;width:1080px;text-align:center;font-weight:900;font-size:86px;letter-spacing:-2px;color:{st['ink']};{st.get('tstyle','')}}}
.q{{position:absolute;top:262px;width:1080px;text-align:center;font-weight:900;font-size:36px;color:{st['muted']};letter-spacing:4px}}
.row{{position:absolute;top:1330px;width:1080px;display:flex;justify-content:center;gap:40px}}
.chip{{width:150px;height:110px;border-radius:30px;font-weight:900;font-size:72px;display:flex;align-items:center;justify-content:center}}
.p{{position:absolute;top:1240px;width:1080px;text-align:center;font-weight:700;font-size:44px;color:{st['muted']}}}
svg{{position:absolute;left:0;top:0}}</style></head><body>
<svg width="1080" height="1920">{defs}{body}</svg>
<div class="q">Q1 / 3</div><div class="t">Which ball wins?</div>
<div class="p">Pause &amp; guess <b style="color:{st['ink']}">3</b></div><div class="row">{chips}</div></body></html>'''

def T(x, y, t, fill, s=46, extra=''): return f'<text x="{x}" y="{y}" font-family="I" font-weight="900" font-size="{s}" text-anchor="middle" fill="{fill}" {extra}>{t}</text>'

# ---- A: neon night
neon = dict(
    cols=['#38F2FF', '#FF4FD8', '#FFC24B'], dark=['#0A7F9C', '#9C1B7E', '#A0620A'], blur=9,
    page='#060818', ink='#FFFFFF', muted='#8C93B8',
    bgdef='<radialGradient id="bg" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#1A1F4A"/><stop offset="1" stop-color="#05060F"/></radialGradient>',
    bg='<rect width="1080" height="1920" fill="url(#bg)"/>' + ''.join(f'<circle cx="{(i*137)%1080}" cy="{(i*251)%1920}" r="{1+(i%3)*0.6}" fill="#fff" opacity="{0.15+(i%5)*0.07}"/>' for i in range(140)),
    track=lambda p, c, i: f'<path d="{p}" fill="none" stroke="{c}" stroke-width="6" stroke-linecap="round" filter="url(#glow)" opacity="0.95"/>',
    trail=lambda pts, c: ''.join(f'<circle cx="{x}" cy="{y}" r="{4+14*j/len(pts)}" fill="{c}" opacity="{0.5*(j/len(pts))**2}" filter="url(#glow)"/>' for j, (x, y) in enumerate(pts[::3])),
    ball=lambda x, y, c, i: f'<circle cx="{x}" cy="{y}" r="40" fill="{c}" opacity="0.35" filter="url(#soft)"/><circle cx="{x}" cy="{y}" r="22" fill="#fff" filter="url(#glow)"/><circle cx="{x}" cy="{y}" r="22" fill="none" stroke="{c}" stroke-width="5"/>',
    finish=f'<line x1="900" y1="1000" x2="900" y2="1200" stroke="#fff" stroke-width="5" stroke-dasharray="12 10" filter="url(#glow)"/>' + T(900, 980, 'FINISH', '#fff', 36),
    tag=lambda x, y, t, c: f'<circle cx="{x}" cy="{y}" r="32" fill="none" stroke="{c}" stroke-width="4" filter="url(#glow)"/>' + T(x, y + 16, t, c, 44),
    chip=lambda c, i: f'background:transparent;border:5px solid {c};color:{c};box-shadow:0 0 24px {c}88, inset 0 0 18px {c}55;',
    tstyle='text-shadow:0 0 28px #6C7CFF88;')

# ---- B: pastel soft
pastel = dict(
    cols=['#F28C8C', '#7DB8E8', '#F2C46D'], dark=['#C25A5A', '#3F7FB5', '#C08A2A'], shadow='#7A5C3C',
    page='#F5EEE4', ink='#2E2A33', muted='#9C9089',
    bgdef='<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF6EF"/><stop offset="1" stop-color="#EFE3D3"/></linearGradient>',
    bg='<rect width="1080" height="1920" fill="url(#bg)"/>',
    track=lambda p, c, i: f'<path d="{p}" fill="none" stroke="{c}" stroke-width="22" stroke-linecap="round" filter="url(#shadow)"/><path d="{p}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.55" transform="translate(0,-5)"/>',
    trail=lambda pts, c: '',
    ball=lambda x, y, c, i: f'<circle cx="{x}" cy="{y-30}" r="30" fill="url(#ball{i})" filter="url(#shadow)"/>',
    finish='<rect x="888" y="1010" width="22" height="190" fill="#2E2A33" opacity="0.85" rx="4"/>' + ''.join(f'<rect x="{888+(k%2)*11}" y="{1010+k*19}" width="11" height="19" fill="#fff"/>' for k in range(10)) + T(899, 990, 'FINISH', '#2E2A33', 34),
    tag=lambda x, y, t, c: f'<circle cx="{x}" cy="{y}" r="32" fill="#fff" filter="url(#shadow)"/>' + T(x, y + 16, t, c, 44),
    chip=lambda c, i: f'background:{c};color:#fff;box-shadow:0 12px 24px #7A5C3C33;')

# ---- C: sunset glass
sunset = dict(
    cols=['#FFFFFF', '#FFE08A', '#9FF2E4'], dark=['#B9B2D9', '#E0A23C', '#3BB5A0'], blur=7,
    page='#2A1B4D', ink='#FFFFFF', muted='#FFD9C7',
    bgdef='<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E1440"/><stop offset="0.45" stop-color="#6B2E73"/><stop offset="0.78" stop-color="#E26D6D"/><stop offset="1" stop-color="#F7B977"/></linearGradient>',
    bg='<rect width="1080" height="1920" fill="url(#bg)"/><circle cx="540" cy="1480" r="260" fill="#FFD38A" opacity="0.55" filter="url(#soft)"/>' +
       '<path d="M0 1380 L160 1290 L300 1350 L470 1250 L640 1340 L820 1270 L1080 1360 L1080 1920 L0 1920 Z" fill="#2A1640" opacity="0.55"/>',
    track=lambda p, c, i: f'<path d="{p}" fill="none" stroke="{c}" stroke-width="7" stroke-linecap="round" filter="url(#glow)" opacity="0.9"/>',
    trail=lambda pts, c: ''.join(f'<circle cx="{x}" cy="{y}" r="{3+12*j/len(pts)}" fill="{c}" opacity="{0.45*(j/len(pts))**2}"/>' for j, (x, y) in enumerate(pts[::3])),
    ball=lambda x, y, c, i: f'<circle cx="{x}" cy="{y}" r="44" fill="{c}" opacity="0.4" filter="url(#soft)"/><circle cx="{x}" cy="{y}" r="24" fill="url(#ball{i})"/>',
    finish=f'<line x1="900" y1="1000" x2="900" y2="1200" stroke="#fff" stroke-width="5" stroke-dasharray="12 10" opacity="0.9"/>' + T(900, 980, 'FINISH', '#fff', 36),
    tag=lambda x, y, t, c: f'<circle cx="{x}" cy="{y}" r="32" fill="#ffffff22" stroke="{c}" stroke-width="3"/>' + T(x, y + 16, t, c, 44),
    chip=lambda c, i: f'background:#ffffff1f;border:3px solid {c};color:{c};backdrop-filter:blur(8px);',
    tstyle='text-shadow:0 4px 30px #00000055;')

for n, st in [('neon', neon), ('pastel', pastel), ('sunset', sunset)]:
    open(f'{n}.html', 'w').write(page(st))
