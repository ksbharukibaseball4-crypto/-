"""Reusable motions. Each returns a Pose in the local frame for a progress/time value.

Gait uses planted footprints (no foot sliding): a stance foot stays fixed on the
ground while the hip travels; the swing foot arcs to the next footprint.
"""
import math
import numpy as np
from .rig import Pose, v, ang, STAND_HIP, LEG, ARM, blend


def ss(u):  # smoothstep
    u = min(max(u, 0.0), 1.0); return u * u * (3 - 2 * u)


def ease_out(u, k=3):
    u = min(max(u, 0.0), 1.0); return 1 - (1 - u) ** k


def ease_in(u, k=2):
    u = min(max(u, 0.0), 1.0); return u ** k


def seg(u, a, b):
    return min(max((u - a) / (b - a), 0.0), 1.0)


# ---------------------------------------------------------------- locomotion
def gait(d, stride=.62, stance=.62, lift=.22, bob=.04, lean=.08, arm=.55, hip_h=.95):
    """pose after walking distance d (body units). Returns pose with hip at x = d.
    stance > .5 = walk, < .5 = run (flight phase)."""
    S = stride
    P = Pose()
    feet = []
    phase0 = None
    for i, off in enumerate((0.0, S)):
        u = (d - off) / (2 * S); k = math.floor(u); f = u - k
        X = off + 2 * S * k + 2 * S * stance / 2
        if f < stance:
            fx, fy = X, 0.0
        else:
            s = (f - stance) / (1 - stance); s2 = ss(s)
            fx = X + 2 * S * s2; fy = -lift * math.sin(math.pi * s)
        feet.append((fx, fy))
        if i == 0: phase0 = u
    ph = 2 * math.pi * phase0
    flight = max(0.0, .5 - stance) * 2
    hip_y = -LEG * hip_h - bob * math.cos(2 * ph) - flight * .1 * max(0, math.sin(2 * ph))
    P.hip = v(d, hip_y)
    P.feet = np.array(feet)
    P.lean = lean
    sh = P.hip + ang(-math.pi / 2 + lean) * 1.0
    for i, sgn in enumerate((1, -1)):
        a = math.pi / 2 - sgn * arm * math.sin(ph)                 # arm swings opposite the same-side leg
        bend = .25 + .55 * flight + .2 * max(0, sgn * math.sin(ph))
        P.hands[i] = sh + ang(a - bend * .5) * ARM * (.93 - .25 * bend)
    return P


def walk(d):
    return gait(d)


def run(d):
    return gait(d, stride=1.0, stance=.36, lift=.42, bob=.06, lean=.32, arm=1.0, hip_h=.9)


def trudge(d):
    """tired walk"""
    p = gait(d, stride=.42, stance=.7, lift=.1, bob=.05, lean=.38, arm=.15, hip_h=.9)
    p.head = .5
    return p


# ---------------------------------------------------------------- standing / sword
def stand(t=0.0):
    p = Pose()
    p.hip = v(0, STAND_HIP + .012 * math.sin(t * 2.2))
    return p


def kamae(t=0.0, q=1.0):
    """sword stance. q = skill (0 = shaky beginner, 1 = master)"""
    p = Pose()
    wob = (1 - q) * .05 * math.sin(t * 7.3)
    p.hip = v(.02, -LEG * .9 + .01 * math.sin(t * 2.0))
    p.feet = np.array([[.5, 0.], [-.42, 0.]])
    p.lean = .08 + wob
    p.hands = np.array([[.58, -2.08 + wob], [.46, -2.0 + wob]])
    p.sword = -0.85 + wob * 2
    return p


def _circle_hand(p, phi, r=.92):
    sh = p.hip + ang(-math.pi / 2 + p.lean) * 1.0
    c = sh + ang(phi) * ARM * r
    return np.array([c + v(.06, .02), c - v(.06, -.02)])


def cut(s, q=1.0, t=0.0):
    """overhead vertical cut. s: 0..1 progress. q: skill.
    raise 0-.45, strike .45-.62, follow .62-1"""
    base = kamae(t, q)
    p = base.copy()
    r = ss(seg(s, 0, .45)); k = ease_out(seg(s, .45, .62), 4); back = ss(seg(s, .72, 1))
    phi = -1.0 + (-1.75 + 1.0) * r                  # raise hands overhead
    phi = phi + (.45 - phi) * k                     # strike down-forward
    phi = phi + (-1.0 - phi) * back
    sw = -0.85 + (-2.6 + .85) * r
    sw = sw + (0.35 - sw) * k
    sw = sw + (-0.85 - sw) * back
    p.lean = .08 - .1 * r + .42 * k * (1 - back)
    step = k * (1 - back)
    p.feet = np.array([[.5 + .35 * step, 0.], [-.42 + .05 * step, 0.]])
    p.hip = v(.02 + .28 * step, -LEG * (.9 - .06 * step) + .03 * r)
    p.hands = _circle_hand(p, phi)
    p.sword = sw
    p.head = .15 * k
    return p


def spin_slash(s, t=0.0):
    """horizontal 360 spin. pseudo-3D turn via xscale."""
    p = kamae(t)
    a = 2 * math.pi * ss(s)
    p.xscale = math.cos(a)
    p.lean = .2
    p.hip = v(.1 * math.sin(a), -LEG * .86)
    p.feet = np.array([[.45, 0.], [-.45, 0.]])
    phi = -.4 + .1 * math.sin(a)
    p.hands = _circle_hand(p, phi, .95)
    p.sword = -.15 + .35 * math.sin(a * 1.0)
    return p


def jump_slash(s, t=0.0):
    p = kamae(t)
    h = 4 * s * (1 - s)                              # parabola
    p.lift = 1.1 * h
    tuck = math.sin(math.pi * s)
    p.feet = np.array([[.35, -.55 * tuck], [-.3, -.35 * tuck]])
    p.hip = v(.3 * s, -LEG * .88)
    r = ss(seg(s, 0, .5)); k = ease_out(seg(s, .55, .8), 3)
    phi = -1.0 - .8 * r; phi = phi + (.5 - phi) * k
    sw = -.85 - 1.9 * r; sw = sw + (.5 - sw) * k
    p.hands = _circle_hand(p, phi)
    p.sword = sw
    p.lean = .1 + .4 * k
    return p


def thrust(s, t=0.0):
    p = kamae(t)
    k = ease_out(seg(s, .25, .45), 4) * (1 - ss(seg(s, .7, 1)))
    w = ss(seg(s, 0, .25)) * (1 - k)
    p.feet = np.array([[.5 + .75 * k, 0.], [-.42 - .1 * k, 0.]])
    p.hip = v(.02 + .5 * k - .15 * w, -LEG * (.9 - .1 * k))
    p.lean = .08 + .35 * k - .1 * w
    reach = .55 + .5 * k - .2 * w
    sh = p.hip + ang(-math.pi / 2 + p.lean)
    c = sh + v(reach, .25 - .1 * k)
    p.hands = np.array([c + v(.05, 0), c - v(.05, 0)])
    p.sword = -.1 * (1 - k) + .02
    return p


def double_slash(s, t=0.0):
    """two diagonal cuts (X)"""
    p = kamae(t)
    if s < .5:
        u = s / .5; a0, a1, f0, f1 = -2.3, .6, -1.5, .3
    else:
        u = (s - .5) / .5; a0, a1, f0, f1 = .6, -2.2, .3, -1.3
    k = ease_out(seg(u, .15, .55), 3)
    p.sword = a0 + (a1 - a0) * k
    p.hands = _circle_hand(p, f0 + (f1 - f0) * k)
    p.lean = .15 + .2 * math.sin(math.pi * k)
    p.hip = v(.1 * k, -LEG * .88)
    return p


def kneel(t=0.0):
    """exhausted: one knee down, sword planted like a cane, head bowed, heavy breathing"""
    p = Pose()
    br = .03 * math.sin(t * 5.5)
    p.hip = v(-.12, -.82 + br * .3)
    p.feet = np.array([[.55, 0.], [-.92, -.04]])
    p.knees = np.array([[.5, -.74], [-.16, -.02]])
    p.lean = .62 + br
    p.head = .7 + br
    p.hands = np.array([[.78, -1.12], [.7, -1.08]])
    p.sword = math.pi / 2 - .05
    return p


def collapse(t=0.0):
    """on both knees, sword dropped"""
    p = kneel(t)
    p.sword = None
    p.hands = np.array([[.55, -.05], [.4, -.05]])
    p.lean = .95
    return p


def aura_stand(t=0.0):
    p = kamae(t, 1.0)
    p.lean = .02
    p.head = -.05
    return p
