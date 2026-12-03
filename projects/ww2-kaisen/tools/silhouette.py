#!/usr/bin/env python3
"""Silhouette figures (profile, 1930s): officer / civilian in suit. Returns SVG <g> strings.
Coordinates: feet at y=0, height ~ 1000 units, facing +x. Use transform to place / flip / scale."""


def _e(cx, cy, rx, ry, rot=0):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" transform="rotate({rot} {cx} {cy})"/>'


def _p(pts):
    return '<path d="M' + ' L'.join(f'{x},{y}' for x, y in pts) + ' Z"/>'


def _c(d):
    return f'<path d="{d}"/>'


def head(hat='cap', tilt=0, look=0):
    s = []
    # skull + face profile (facing +x)
    s.append(_c('M-38,-905 C-48,-955 -20,-990 15,-988 C48,-986 62,-958 60,-930 L68,-905 L60,-898 L63,-880 C60,-866 52,-862 40,-858 L35,-842 C10,-836 -20,-846 -32,-866 Z'))
    s.append(_e(-36, -918, 10, 16))  # ear/back of head bulge
    if hat == 'cap':  # peaked military cap
        s.append(_c('M-52,-958 C-55,-1000 -10,-1028 40,-1012 C60,-1005 66,-985 62,-968 Z'))
        s.append(_c('M30,-968 L92,-956 C90,-948 70,-946 40,-952 Z'))  # visor
    elif hat == 'fedora':
        s.append(_c('M-80,-960 C-60,-972 60,-974 98,-962 C80,-950 -60,-948 -80,-960 Z'))  # brim
        s.append(_c('M-44,-962 C-46,-1010 -20,-1030 18,-1026 C46,-1024 58,-1004 56,-962 Z'))
        s.append(_c('M-44,-990 L56,-992 L56,-978 L-44,-976 Z'))
    elif hat == 'bare':
        s.append(_c('M-44,-930 C-52,-985 -10,-1000 28,-994 C56,-990 64,-970 60,-946 C40,-972 0,-972 -44,-930 Z'))
    if hat == 'glasses':
        pass
    return f'<g transform="rotate({tilt} 0 -880)">' + ''.join(s) + '</g>'


import math


def smooth(pts, closed=True, t=0.5):
    """Catmull-Rom through pts -> cubic bezier path"""
    n = len(pts); P = pts
    d = f'M{P[0][0]:.1f},{P[0][1]:.1f}'
    rng = range(n) if closed else range(n - 1)
    for k in rng:
        p0 = P[(k - 1) % n] if closed or k > 0 else P[k]; p1 = P[k]; p2 = P[(k + 1) % n]
        p3 = P[(k + 2) % n] if closed or k + 2 < n else p2
        c1 = (p1[0] + (p2[0] - p0[0]) * t / 3, p1[1] + (p2[1] - p0[1]) * t / 3)
        c2 = (p2[0] - (p3[0] - p1[0]) * t / 3, p2[1] - (p3[1] - p1[1]) * t / 3)
        d += f' C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}'
    return f'<path d="{d}{" Z" if closed else ""}"/>'


def arm(a1, a2, hand=True, sh=(6, -790), L1=225, L2=205, w1=46, w2=34):
    """a1/a2: angle from straight-down, +forward (deg). a2 is absolute for the forearm."""
    r1, r2 = math.radians(a1), math.radians(a2)
    el = (sh[0] + L1 * math.sin(r1), sh[1] + L1 * math.cos(r1))
    wr = (el[0] + L2 * math.sin(r2), el[1] + L2 * math.cos(r2))
    out = (f'<path d="M{sh[0]},{sh[1]} L{el[0]:.1f},{el[1]:.1f}" stroke-width="{w1}" stroke-linecap="round" stroke="currentColor" fill="none"/>'
           f'<path d="M{el[0]:.1f},{el[1]:.1f} L{wr[0]:.1f},{wr[1]:.1f}" stroke-width="{w2}" stroke-linecap="round" stroke="currentColor" fill="none"/>')
    if hand:
        hx, hy = wr[0] + 16 * math.sin(r2), wr[1] + 16 * math.cos(r2)
        out += f'<ellipse cx="{hx:.1f}" cy="{hy:.1f}" rx="17" ry="24" transform="rotate({-a2:.0f} {hx:.1f} {hy:.1f})"/>'
    return out


ARMS = {'down': (6, 2), 'point': (72, 84), 'table': (30, 42), 'behind': (-12, -55, False), 'chin': (14, 170), 'read': (14, 100), 'fist': (10, 30)}

COAT = [(24, -852), (56, -800), (66, -730), (60, -620), (54, -566), (64, -440), (80, -300), (58, -286), (60, -200), (54, -90), (52, -34), (88, -10), (90, 0), (14, 0), (16, -40),
        (8, -170), (0, -280), (-10, -280), (-12, -170), (-12, -40), (0, -8), (2, 0), (-62, 0), (-56, -30), (-58, -170), (-60, -288), (-90, -300), (-74, -430),
        (-52, -566), (-56, -640), (-66, -760), (-48, -820), (-22, -852)]
SUIT = [(24, -852), (54, -802), (62, -730), (58, -620), (56, -520), (62, -450), (40, -440), (44, -300), (46, -120), (48, -30), (90, -12), (92, 0), (10, 0), (12, -40),
        (4, -200), (-2, -400), (-10, -400), (-16, -200), (-18, -40), (-6, -10), (-4, 0), (-64, 0), (-60, -40), (-56, -200), (-54, -440), (-80, -450), (-66, -560),
        (-58, -650), (-64, -760), (-46, -822), (-22, -852)]


def officer(pose='stand', arm_pose='down', lean=0):
    a = ARMS[arm_pose]
    body = smooth(COAT) + '<path d="M-60,-560 L62,-566 L63,-548 L-58,-542 Z" fill="#000" opacity=".35"/>'
    sword = '<path d="M-56,-540 L-46,-536 L-150,-190 L-162,-194 Z"/>'
    return f'<g transform="rotate({lean} 0 0)" color="currentColor">{sword}{body}{head("cap")}{arm(*a)}</g>'


def civilian(hat='bare', arm_pose='down', paper=False, lean=0):
    a = ARMS[arm_pose]
    extra = ''
    if paper:
        extra = '<path d="M120,-760 C160,-770 220,-760 240,-750 L236,-560 C200,-570 150,-572 112,-566 Z" fill="#cdb489"/>'
    return f'<g transform="rotate({lean} 0 0)">{smooth(SUIT)}{head(hat)}{arm(*a)}{extra}</g>'


def kimono_woman(arm='down'):
    s = []
    s.append(_c('M-34,-830 C-44,-876 -16,-904 14,-902 C42,-900 54,-876 52,-852 L58,-832 L52,-826 L54,-812 C50,-800 42,-796 32,-794 L28,-780 C6,-774 -20,-782 -30,-800 Z'))
    s.append(_e(-36, -868, 34, 30))  # hair bun
    s.append(_c('M-16,-790 L24,-788 L26,-760 L-18,-760 Z'))
    s.append(_c('M-62,-756 C-44,-776 40,-780 56,-756 C66,-700 64,-600 58,-520 L66,-40 L72,0 L-60,0 L-54,-40 L-64,-520 C-72,-620 -72,-700 -62,-756 Z'))
    s.append(_c('M-66,-590 L60,-590 L60,-520 L-66,-520 Z'))  # obi
    s.append(_c('M-70,-540 C-110,-560 -110,-480 -72,-480 Z'))  # obi knot
    if arm == 'down':
        s.append(_c('M20,-740 C60,-720 70,-600 60,-520 L80,-420 L40,-420 L30,-520 C24,-600 10,-700 20,-740 Z'))
    return ''.join(s)
