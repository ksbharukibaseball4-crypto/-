#!/usr/bin/env python3
"""Style test: 1931 East Asia map still (HTML -> PNG). Reads out/ea_pts.json (projected points)."""
import json, os
F = '/home/user/-/projects/gensen-220/public/fonts'; PWD = os.getcwd()
P = json.load(open('out/ea_pts.json'))
n = len([k for k in P if k.startswith('m') and k[1:].isdigit()])
m = ' '.join(f'{P[f"m{i}"][0]:.0f},{P[f"m{i}"][1]:.0f}' for i in range(n))
def lab(k, t, size, col='#3b2414', ls='0.35em', w=800, dy=0):
    return f'<text x="{P[k][0]:.0f}" y="{P[k][1]+dy:.0f}" font-size="{size}" fill="{col}" text-anchor="middle" dominant-baseline="middle" style="letter-spacing:{ls};font-weight:{w}">{t}</text>'
def city(k, t, dx=40, dy=0, anchor='start'):
    x, y = P[k]
    return (f'<circle cx="{x:.0f}" cy="{y:.0f}" r="13" fill="#5a1d10" stroke="#f1dfb8" stroke-width="4"/>'
            f'<text x="{x+dx:.0f}" y="{y+dy:.0f}" font-size="58" fill="#2e1a0e" text-anchor="{anchor}" dominant-baseline="middle" style="font-weight:800;paint-order:stroke;stroke:#e7cfa0;stroke-width:10px">{t}</text>')
html = f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:SM;src:url(file://{F}/shippori-mincho-japanese-800-normal.woff2);font-weight:800}}
@font-face{{font-family:SM;src:url(file://{F}/shippori-mincho-japanese-500-normal.woff2);font-weight:500}}
@font-face{{font-family:NS;src:url(file://{F}/noto-sans-jp-japanese-700-normal.woff2);font-weight:700}}
body{{margin:0}} svg{{font-family:SM;display:block}}</style></head><body>
<svg width="3840" height="2160" viewBox="0 0 3840 2160">
<defs><filter id="rough"><feTurbulence baseFrequency="0.02" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="14"/></filter>
<pattern id="hat" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="22" stroke="#7a1f12" stroke-width="4" opacity=".45"/></pattern></defs>
<image href="file://{PWD}/out/ea_map.png" width="3840" height="2160"/>
<g filter="url(#rough)"><polygon points="{m}" fill="#8e2a17" fill-opacity=".26" stroke="#7a1f12" stroke-width="8" stroke-linejoin="round"/><polygon points="{m}" fill="url(#hat)"/></g>
{lab('manchuria','満 州',150,'#5e1a0e','0.5em')}
{lab('manchuria','（現在の中国東北部）',54,'#5e1a0e','0.15em',500,dy=120)}
{lab('china','中 華 民 国',120,'#3b2414','0.3em')}
{lab('ussr','ソ 連',120,'#3b2414','0.5em')}
{lab('japan','日本',110,'#3b2414','0.3em')}
{lab('korea','朝鮮',72,'#3b2414','0.3em')}
{lab('taiwan','台湾',64,'#3b2414','0.2em')}
{city('tokyo','東京',36,40)}{city('beijing','北平（北京）',-36,0,'end')}{city('nanjing','南京',36,0)}{city('mukden','奉天',-36,-10,'end')}
<rect x="90" y="80" width="1060" height="190" fill="#2a1a10" fill-opacity=".82" rx="6"/>
<text x="140" y="200" font-size="104" fill="#efdcb4" style="font-weight:800;letter-spacing:.12em">1931年の東アジア</text>
<g font-family="NS" font-weight="700" font-size="40" fill="#f6efe2"><rect x="90" y="1960" width="460" height="80" fill="#a0524a" rx="8"/><text x="320" y="2002" text-anchor="middle" dominant-baseline="middle" style="letter-spacing:.15em">地図はイメージ</text></g>
</svg></body></html>'''
open('out/ea_still.html', 'w').write(html)
