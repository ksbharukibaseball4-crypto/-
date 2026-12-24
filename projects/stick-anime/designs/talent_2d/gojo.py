# Talent character, hand-built vector art. center x = 540
import random
CX = 540
LN = '#1b1c2b'
def M(pts):  # mirror list of (x,y)
    return [(2 * CX - x, y) for x, y in pts]
def path(d, fill, stroke=LN, w=5, extra=''):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'
def P(*pts): return ' '.join(f'{x:.1f},{y:.1f}' for x, y in pts)
S = []
# ---------- background
S.append('''<defs>
<radialGradient id="spot" cx="50%" cy="38%" r="65%"><stop offset="0" stop-color="#2b3350"/><stop offset=".55" stop-color="#151a2c"/><stop offset="1" stop-color="#07080f"/></radialGradient>
<radialGradient id="aura" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#6fd6ff" stop-opacity=".55"/><stop offset=".5" stop-color="#3a7dff" stop-opacity=".18"/><stop offset="1" stop-color="#3a7dff" stop-opacity="0"/></radialGradient>
<radialGradient id="iris" cx="50%" cy="60%" r="60%"><stop offset="0" stop-color="#e8fbff"/><stop offset=".35" stop-color="#6fdcff"/><stop offset=".8" stop-color="#1f7fe0"/><stop offset="1" stop-color="#14408f"/></radialGradient>
<linearGradient id="coat" x1="0" x2="1"><stop offset="0" stop-color="#2a2f4a"/><stop offset=".5" stop-color="#1d2136"/><stop offset="1" stop-color="#14172a"/></linearGradient>
<filter id="blur"><feGaussianBlur stdDeviation="18"/></filter>
</defs>
<rect width="1080" height="1920" fill="url(#spot)"/>
<ellipse cx="540" cy="700" rx="430" ry="650" fill="url(#aura)"/>
<ellipse cx="540" cy="1630" rx="230" ry="30" fill="#000" opacity=".55" filter="url(#blur)"/>''')
# ---------- legs (pants) slight contrapposto
pants, pshade = '#1a1d30', '#11131f'
L = 'M455,1000 C452,1150 458,1300 470,1450 L478,1575 L530,1575 C532,1420 536,1250 540,1080 Z'
R = 'M625,1000 C630,1150 622,1300 612,1450 L604,1575 L552,1575 C550,1420 546,1250 540,1080 Z'
S.append(path(L, pants)); S.append(path(R, pants))
S.append(path('M600,1010 C606,1150 600,1300 592,1450 L586,1572 L604,1575 L612,1450 C622,1300 630,1150 625,1000 Z', pshade, 'none'))
S.append(path('M505,1100 C508,1250 512,1380 516,1570 L530,1575 C532,1420 536,1250 540,1080 Z', pshade, 'none'))
# shoes
S.append(path('M470,1565 C455,1585 440,1605 448,1618 C470,1628 520,1628 536,1618 C538,1600 534,1580 530,1565 Z', '#0d0e15'))
S.append(path('M610,1565 C625,1585 640,1605 632,1618 C610,1628 560,1628 544,1618 C542,1600 546,1580 550,1565 Z', '#0d0e15'))
S.append(path('M458,1608 C480,1600 500,1602 520,1610', 'none', '#3a3f5c', 3))
S.append(path('M622,1608 C600,1600 580,1602 560,1610', 'none', '#3a3f5c', 3))
# ---------- coat body
coat = 'M470,505 C430,512 400,522 388,545 C380,640 392,760 400,860 C405,930 410,980 418,1035 C470,1048 610,1048 662,1035 C670,980 675,930 680,860 C688,760 700,640 692,545 C680,522 650,512 610,505 Z'
S.append(path(coat, 'url(#coat)', w=6))
# coat shading (right side, hard cel)
S.append(path('M600,520 C640,560 655,700 650,850 C648,950 652,1000 660,1032 C668,980 675,930 680,860 C688,760 700,640 692,545 C680,522 650,512 610,505 Z', '#10121f', 'none'))
# center opening + hem slit
S.append(path('M540,500 L540,1045', 'none', LN, 4)); S.append(path('M543,520 L543,1040', 'none', '#3c4363', 2))
for y in (600, 690, 780, 870):
    S.append(f'<circle cx="552" cy="{y}" r="6" fill="#c9a35a" stroke="{LN}" stroke-width="2.5"/>')
# rim light on left edge
S.append(path('M392,560 C386,650 394,760 402,860 C406,930 411,985 419,1030', 'none', '#7fc8ff', 3, 'opacity=".75"'))
# ---------- arms: hands in pockets
arm_l = 'M415,520 C384,530 368,560 362,610 C352,700 352,770 362,830 C372,880 400,905 430,915 L462,900 C445,870 432,840 430,800 C428,740 432,660 440,580 Z'
arm_r = 'M665,520 C696,530 712,560 718,610 C728,700 728,770 718,830 C708,880 680,905 650,915 L618,900 C635,870 648,840 650,800 C652,740 648,660 640,580 Z'
S.append(path(arm_l, '#22263d', w=6)); S.append(path(arm_r, '#1a1d30', w=6))
S.append(path('M690,600 C704,690 706,770 698,830 C690,872 670,895 650,908 L640,900 C665,880 680,850 684,800 C688,740 686,660 676,590 Z', '#10121f', 'none'))
S.append(path('M366,620 C358,700 358,770 366,825', 'none', '#7fc8ff', 3, 'opacity=".7"'))
# elbow folds
S.append(path('M372,760 C385,770 398,772 410,768', 'none', LN, 3)); S.append(path('M708,760 C695,770 682,772 670,768', 'none', LN, 3))
# pocket slits
S.append(path('M425,905 C440,935 455,950 470,955', 'none', LN, 4)); S.append(path('M655,905 C640,935 625,950 610,955', 'none', LN, 4))
# ---------- neck + high collar
skin, sks = '#f6e4d6', '#d9bfb3'
S.append(path('M515,410 L513,470 C530,482 550,482 567,470 L565,410 Z', skin))
S.append(path('M515,430 C530,452 552,455 565,440 L566,470 C550,482 530,482 513,470 Z', sks, 'none'))
S.append(path('M478,452 C470,480 468,508 474,530 C510,546 570,546 606,530 C612,508 610,480 602,452 C580,470 500,470 478,452 Z', '#22263d', w=6))
S.append(path('M590,462 C604,478 606,505 602,528 C590,534 578,537 566,538 C580,515 586,490 590,462 Z', '#10121f', 'none'))
S.append(path('M482,462 C478,485 478,505 482,522', 'none', '#7fc8ff', 3, 'opacity=".7"'))
S.append(path('M540,470 L540,545', 'none', LN, 4))
# ---------- head
face = 'M462,290 C460,330 466,368 482,392 C500,420 520,436 540,442 C560,436 580,420 598,392 C614,368 620,330 618,290 C616,220 580,190 540,190 C500,190 464,220 462,290 Z'
# back hair: one flame-like silhouette of clumped spikes swept upward
import math
random.seed(11)
hair, hsh, hhi = '#f4f6fd', '#c3cae2', '#ffffff'
def flame(cx, cy, n, rv, rt, a0, a1, sweep, jitter, seed, fat=.55):
    rnd = random.Random(seed)
    V = []
    for i in range(n + 1):
        ang = math.radians(a0 + (a1 - a0) * i / n); V.append((cx + math.cos(ang) * rv[0], cy - math.sin(ang) * rv[1]))
    d = f'M{V[0][0]:.1f},{V[0][1]:.1f}'
    for i in range(n):
        am = math.radians(a0 + (a1 - a0) * (i + .5) / n)
        L = rt * (1 + rnd.uniform(-jitter, jitter)) * (.6 + .4 * math.sin(am))
        dx, dy = math.cos(am) * (1 - sweep), -math.sin(am) * (1 - sweep) - sweep; nn = math.hypot(dx, dy); dx, dy = dx / nn, dy / nn
        (x0, y0), (x1, y1) = V[i], V[i + 1]; bx, by = (x0 + x0 + x1 + x1) / 4, (y0 + y1) / 2
        tx, ty = bx + dx * L + rnd.uniform(-8, 8), by + dy * L
        w = math.hypot(x1 - x0, y1 - y0) * fat
        px, py = -dy, dx      # perpendicular
        # left edge (from v_i to tip): bulge toward v_i side
        sgn = 1 if (x0 - bx) * px + (y0 - by) * py > 0 else -1
        c1 = (x0 + dx * L * .35 + px * sgn * w * .5, y0 + dy * L * .35 + py * sgn * w * .5)
        c2 = (tx - dx * L * .35 + px * sgn * w * .25, ty - dy * L * .35 + py * sgn * w * .25)
        d += f' C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {tx:.1f},{ty:.1f}'
        c3 = (tx - dx * L * .45 - px * sgn * w * .1, ty - dy * L * .45 - py * sgn * w * .1)
        c4 = (x1 + dx * L * .2 - px * sgn * w * .2, y1 + dy * L * .2 - py * sgn * w * .2)
        d += f' C{c3[0]:.1f},{c3[1]:.1f} {c4[0]:.1f},{c4[1]:.1f} {x1:.1f},{y1:.1f}'
    return d
outer = flame(540, 292, 9, (112, 116), 145, 205, -25, .3, .22, 4) + ' L626,340 C600,310 480,310 454,340 Z'
S.append(path(outer, hair, w=6))
inner = flame(552, 300, 6, (88, 96), 100, 165, 15, .35, .2, 9, .4) + ' Z'
S.append(path(inner, hsh, 'none'))
S.append(path(face, skin, w=5))
# face shade (right side + under hair)
S.append(path('M585,240 C608,270 614,320 608,360 C600,392 580,418 556,436 C578,424 596,402 604,380 C616,350 620,320 618,290 C616,262 604,246 585,240 Z', sks, 'none'))
S.append(path('M466,300 C500,318 580,318 614,300 L616,330 C580,345 500,345 464,330 Z', sks, 'none', extra='opacity=".55"'))
# ears
S.append(path('M463,318 C448,314 444,336 450,352 C455,364 464,366 468,360 Z', skin, w=4))
S.append(path('M617,318 C632,314 636,336 630,352 C625,364 616,366 612,360 Z', sks, w=4))
# eyes: sharp almond anime eyes, glowing blue
for ex, sgn in ((508, -1), (572, 1)):
    cy = 352
    o = lambda x: ex + sgn * x
    eye = f'M{o(-26)},{cy + 2} C{o(-16)},{cy - 16} {o(12)},{cy - 18} {o(28)},{cy - 8} C{o(20)},{cy + 10} {o(-6)},{cy + 14} {o(-26)},{cy + 2} Z'
    S.append(path(eye, '#fff', 'none'))
    S.append(f'<clipPath id="ec{ex}"><path d="{eye}"/></clipPath>')
    S.append(f'<g clip-path="url(#ec{ex})"><ellipse cx="{o(3)}" cy="{cy}" rx="14" ry="17" fill="url(#iris)"/><ellipse cx="{o(3)}" cy="{cy + 1}" rx="6" ry="8" fill="#0b2456"/>'
             f'<circle cx="{o(-3)}" cy="{cy - 7}" r="4.5" fill="#fff"/><circle cx="{o(9)}" cy="{cy + 6}" r="2" fill="#fff"/></g>')
    S.append(path(f'M{o(-28)},{cy + 3} C{o(-17)},{cy - 17} {o(12)},{cy - 20} {o(30)},{cy - 9}', 'none', LN, 6.5))
    S.append(path(f'M{o(28)},{cy - 8} L{o(34)},{cy - 12}', 'none', LN, 4))
    S.append(path(f'M{o(-14)},{cy + 12} C{o(-2)},{cy + 14} {o(10)},{cy + 10} {o(20)},{cy + 4}', 'none', LN, 2))
    S.append(path(f'M{o(-24)},{cy - 30} C{o(-8)},{cy - 36} {o(12)},{cy - 37} {o(30)},{cy - 30}', 'none', '#aeb7d3', 5))
# eye glow
S.append('<ellipse cx="540" cy="350" rx="85" ry="20" fill="#6fdcff" opacity=".18" filter="url(#blur)"/>')
# nose + smirk
S.append(path('M543,368 L545,372', 'none', '#b49a90', 3))
S.append(path('M526,408 C538,412 550,411 560,404', 'none', LN, 3))
S.append(path('M560,404 C563,402 566,402 568,404', 'none', LN, 2.5))
# front hair: top mass + sharp clumped bangs over the forehead
top = 'M452,318 C440,250 470,195 520,182 C560,172 610,188 628,240 C636,270 632,300 626,322 C612,300 596,285 580,280 C560,284 520,284 498,280 C478,288 462,300 452,318 Z'
S.append(path('M560,190 C600,196 624,226 626,262 C612,240 590,226 566,222 Z', hsh, 'none'))
def clump(x0, y0, x1, y1, tx, ty, bend):
    mx0, my0 = (x0 + tx) / 2 + bend, (y0 + ty) / 2; mx1, my1 = (x1 + tx) / 2 + bend, (y1 + ty) / 2
    return f'M{x0},{y0} Q{mx0},{my0} {tx},{ty} Q{mx1},{my1} {x1},{y1} Z'
bangs = [(470, 270, 510, 272, 462, 352, -10), (496, 272, 538, 274, 500, 338, -6), (522, 274, 566, 274, 548, 352, 2),
         (552, 274, 594, 272, 588, 334, 8), (578, 270, 620, 270, 622, 350, 10), (455, 290, 482, 278, 444, 336, -6), (606, 276, 632, 292, 640, 330, 6)]
for b in bangs:
    S.append(path(clump(*b), hair, 'none')); S.append(path(clump(*b).replace(' Z', ''), 'none', LN, 4.5))
S.append(path(top, hair, 'none'))
for x0, y0, x1, y1, tx, ty, bd in bangs[:5]:
    S.append(path(clump(x0 + (x1 - x0) * .55, y0 + 2, x1 - 2, y1 + 2, tx + (x1 - tx) * .3, ty - 22, bd), hsh, 'none'))
S.append(path('M486,212 C500,198 520,192 540,192', 'none', hhi, 6, 'opacity=".95"'))
S.append(path('M592,210 C604,220 612,232 616,246', 'none', hhi, 4, 'opacity=".8"'))
svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">{"".join(S)}</svg>'
open('gojo.svg', 'w').write(svg)
