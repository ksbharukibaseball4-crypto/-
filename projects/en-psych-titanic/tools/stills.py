"""Style sample stills for the history -> today psychology series (paper + ink + peg figures)."""
import os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INK = "#241f1a"; PAPER = "#efe7d6"

def peg(x, y, s=1.0, fill=INK, look=0, eye=PAPER, seated=False):
    h = 50 if seated else 74
    eyes = "" if look is None else f'<circle cx="{look*7-5}" cy="-{h+26}" r="3" fill="{eye}"/><circle cx="{look*7+5}" cy="-{h+26}" r="3" fill="{eye}"/>'
    return (f'<g transform="translate({x} {y}) scale({s})">'
            f'<path d="M-24 0 L-18 -{h-14} Q-17 -{h} -4 -{h} L4 -{h} Q17 -{h} 18 -{h-14} L24 0 Z" fill="{fill}"/>'
            f'<circle cx="0" cy="-{h+24}" r="21" fill="{fill}"/>{eyes}</g>')

def page(card, tab, caption, hl, accent, fname):
    cap = caption.replace(hl, f'<span class="hl">{hl}</span>')
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:Fr;src:url(../fonts/fraunces-latin-600-normal.woff2);font-weight:600}}
@font-face{{font-family:In;src:url(/usr/share/fonts/opentype/inter/Inter-SemiBold.otf);font-weight:600}}
html,body{{margin:0;width:1080px;height:1920px;background:{PAPER};overflow:hidden}}
.grain{{position:absolute;inset:0;opacity:.35;mix-blend-mode:multiply}}
.series{{position:absolute;top:300px;width:100%;text-align:center;font:600 30px In;letter-spacing:6px;color:#7a6f61}}
.tab{{position:absolute;left:84px;top:470px;background:{INK};color:{PAPER};font:600 34px Fr;padding:8px 26px 12px;border-radius:16px 16px 0 0}}
.card{{position:absolute;left:60px;top:520px;width:960px;height:780px;border:5px solid {INK};border-radius:26px;overflow:hidden;box-sizing:border-box}}
.cap{{position:absolute;top:1370px;left:80px;width:920px;text-align:center;font:600 60px/1.22 Fr;color:{INK}}}
.hl{{background:linear-gradient(transparent 62%, {accent} 62%, {accent} 92%, transparent 92%)}}
</style></head><body>
<svg class="grain" width="1080" height="1920"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .4  0 0 0 0 .33  0 0 0 .55 0"/></filter><rect width="1080" height="1920" filter="url(#n)"/></svg>
<div class="series">HISTORY &nbsp;×&nbsp; PSYCHOLOGY</div>
<div class="tab">{tab}</div>
<div class="card"><svg width="950" height="770" viewBox="0 0 950 770">{card}</svg></div>
<div class="cap">{cap}</div>
</body></html>'''
    p = os.path.join(ROOT, "style", fname + ".html"); open(p, "w").write(html)
    subprocess.run(["node", os.path.join(ROOT, "../ww2-kaisen/tools/html2png.cjs"), p, p.replace(".html", ".png"), "1080", "1920"], check=True, env={**os.environ, "NODE_PATH": subprocess.check_output(["npm", "root", "-g"], text=True).strip()})

# ---- 1912 ----
SEP1, SEP2, SEA = "#d8bf98", "#c3a171", "#9c7a52"
waves = "".join(f'<path d="M{x} {y} q 18 -10 36 0 t 36 0" stroke="{INK}" stroke-width="3" fill="none" opacity=".45"/>' for x, y in [(60,560),(300,600),(620,580),(820,640),(150,690),(480,720),(740,700)])
port = "".join(f'<circle cx="{x}" cy="{y}" r="6" fill="#f2c25a"/>' for y in (420, 446) for x in range(220, 800, 34))
funnels = "".join(f'<g transform="translate({x} 300) skewX(-8)"><rect x="0" y="0" width="42" height="90" fill="#c9a46a" stroke="{INK}" stroke-width="4"/><rect x="0" y="0" width="42" height="22" fill="{INK}"/></g>' for x in (300, 400, 500, 600))
seats = "".join(f'<circle cx="{x}" cy="668" r="14" fill="none" stroke="{INK}" stroke-width="3" stroke-dasharray="5 5"/>' for x in range(170, 470, 34))
card1 = f'''
<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{SEP1}"/><stop offset="1" stop-color="{SEP2}"/></linearGradient></defs>
<rect width="950" height="770" fill="url(#sk)"/>
<circle cx="140" cy="110" r="38" fill="#f1e3c4" stroke="{INK}" stroke-width="4"/>
<path d="M760 500 L800 410 L835 440 L860 380 L905 500 Z" fill="#efe6d4" stroke="{INK}" stroke-width="4"/>
<g transform="rotate(4 480 460)">
{funnels}
<rect x="230" y="370" width="470" height="30" fill="#e9dcc2" stroke="{INK}" stroke-width="4"/>
<path d="M120 400 L830 400 L790 480 L150 480 Z" fill="{INK}"/>
<path d="M150 470 L795 470" stroke="#8a2f22" stroke-width="8"/>
{port}
</g>
<rect y="500" width="950" height="270" fill="{SEA}"/>
{waves}
<path d="M140 650 L500 650 Q 490 700 440 706 L190 706 Q 150 700 140 650 Z" fill="#e6d3ad" stroke="{INK}" stroke-width="5"/>
{seats}
{peg(205, 662, .62, look=1)}{peg(290, 662, .62, look=1)}{peg(375, 662, .62, look=1)}
<path d="M160 650 L160 560 M480 650 L480 560" stroke="{INK}" stroke-width="3"/>
<g transform="translate(560 600)"><rect x="0" y="0" width="270" height="92" rx="14" fill="{PAPER}" stroke="{INK}" stroke-width="4"/>
<text x="135" y="40" text-anchor="middle" font-family="In" font-size="26" fill="#6d6253">ROOM FOR</text>
<text x="135" y="78" text-anchor="middle" font-family="Fr" font-weight="600" font-size="38" fill="{INK}">65 → under 30</text></g>
'''
page(card1, "1912", "The first lifeboat had room for 65. Fewer than thirty got in.", "Fewer than thirty", "#e8b04b", "01_1912")

# ---- TODAY ----
WALL, FLOOR, AC = "#d5dde0", "#b4c0c6", "#d9472b"
desks = "".join(f'<rect x="{x-80}" y="560" width="160" height="16" rx="4" fill="{INK}"/><rect x="{x-70}" y="576" width="10" height="110" fill="{INK}"/><rect x="{x+60}" y="576" width="10" height="110" fill="{INK}"/><rect x="{x-46}" y="520" width="58" height="40" rx="4" fill="#e9eef0" stroke="{INK}" stroke-width="4"/>' for x in (180, 470, 760))
qs = "".join(f'<g transform="translate({x} {y})"><circle r="28" fill="{PAPER}" stroke="{INK}" stroke-width="4"/><text y="12" text-anchor="middle" font-family="Fr" font-weight="600" font-size="36" fill="{INK}">?</text></g>' for x, y in ((250, 380), (540, 360), (830, 380)))
card2 = f'''
<rect width="950" height="770" fill="{WALL}"/>
<rect y="600" width="950" height="170" fill="{FLOOR}"/>
<path d="M0 600 L950 600" stroke="{INK}" stroke-width="4"/>
<g transform="translate(470 140)"><circle r="46" fill="{AC}" stroke="{INK}" stroke-width="5"/><circle r="16" fill="{INK}"/>
<path d="M-75 -30 q -18 30 0 60 M-98 -45 q -26 45 0 90 M75 -30 q 18 30 0 60 M98 -45 q 26 45 0 90" stroke="{AC}" stroke-width="6" fill="none" stroke-linecap="round"/></g>
<g transform="translate(790 70)"><rect width="120" height="56" rx="6" fill="#3f9b6b" stroke="{INK}" stroke-width="4"/><text x="60" y="38" text-anchor="middle" font-family="In" font-size="28" fill="#fff">EXIT</text></g>
{desks}
{peg(150, 600, .95, look=1, seated=True)}{peg(470, 600, .95, look=-1, seated=True)}{peg(760, 600, .95, look=-1, seated=True)}
{qs}
'''
page(card2, "TODAY", "A fire alarm goes off. Most people look around to see if anyone else is moving.", "look around", "#9cc3d5", "02_today")
print("ok")
