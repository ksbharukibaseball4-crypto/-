"""Stick-figure rig: target-based poses + 2-bone IK.

Poses are in the character's LOCAL frame: x = forward, y = down, ground at y = 0,
units = "body units" (torso = 1.0). The renderer maps them to world pixels.
Because every pose is a set of targets (hip, feet, hands, sword), any two poses
can be blended linearly, so actions chain without popping.
"""
from dataclasses import dataclass, field, replace
import math
import numpy as np

SEG = dict(torso=1.0, neck=.16, head_r=.2, uarm=.6, farm=.56, thigh=.8, shin=.78, blade=1.55)
LEG = SEG['thigh'] + SEG['shin']
ARM = SEG['uarm'] + SEG['farm']
STAND_HIP = -LEG * .96


def v(x, y):
    return np.array([x, y], float)


def ang(a):
    """unit vector for angle a (screen coords, y down; 0 = forward, -pi/2 = up)"""
    return v(math.cos(a), math.sin(a))


@dataclass
class Pose:
    hip: np.ndarray = field(default_factory=lambda: v(0, STAND_HIP))
    lean: float = .04            # torso lean, rad, + = forward
    head: float = 0.0            # head tilt, + = looking down
    feet: np.ndarray = field(default_factory=lambda: np.array([[.22, 0.], [-.22, 0.]]))   # [front, back]
    hands: np.ndarray = field(default_factory=lambda: np.array([[.12, -1.35], [-.08, -1.35]]))
    knees: object = None         # optional explicit knee points (kneeling)
    sword: float = None          # blade angle (rad) or None = no sword
    blade: float = 1.0           # blade length factor (broken sword < 1)
    xscale: float = 1.0          # pseudo-3D turn: cos(rotation)
    lift: float = 0.0            # whole-body vertical offset (jumps)

    def copy(self):
        return replace(self, hip=self.hip.copy(), feet=self.feet.copy(), hands=self.hands.copy(),
                       knees=None if self.knees is None else np.array(self.knees, float))


def lerp_angle(a, b, u):
    d = (b - a + math.pi) % (2 * math.pi) - math.pi
    return a + d * u


def blend(p, q, u):
    """linear blend of two poses (u = 0 -> p, 1 -> q)"""
    if u <= 0: return p
    if u >= 1: return q
    L = lambda a, b: a + (b - a) * u
    kn = None
    if p.knees is not None or q.knees is not None:
        pk = p.knees if p.knees is not None else None
        qk = q.knees if q.knees is not None else None
        if pk is not None and qk is not None: kn = L(np.asarray(pk), np.asarray(qk))
        else: kn = pk if u < .5 else qk
    sw = None
    if p.sword is not None and q.sword is not None: sw = lerp_angle(p.sword, q.sword, u)
    else: sw = p.sword if p.sword is not None else q.sword
    return Pose(L(p.hip, q.hip), L(p.lean, q.lean), L(p.head, q.head), L(p.feet, q.feet), L(p.hands, q.hands),
                kn, sw, L(p.blade, q.blade), L(p.xscale, q.xscale), L(p.lift, q.lift))


def ik2(root, target, l1, l2, prefer):
    """2-bone IK. prefer(joint_candidate) -> score; the higher-scoring bend wins."""
    d = target - root
    dist = float(np.hypot(*d))
    dist_c = min(max(dist, 1e-4), l1 + l2 - 1e-4)
    a = math.atan2(d[1], d[0])
    c = (l1 * l1 + dist_c * dist_c - l2 * l2) / (2 * l1 * dist_c)
    t = math.acos(max(-1, min(1, c)))
    j1 = root + l1 * ang(a + t)
    j2 = root + l1 * ang(a - t)
    j = j1 if prefer(j1) >= prefer(j2) else j2
    end = root + d / max(dist, 1e-6) * dist_c if dist > l1 + l2 else target
    return j, end


def skeleton(p: Pose):
    """forward kinematics -> dict of joint positions (local units)"""
    hip = p.hip + v(0, -p.lift)
    up = ang(-math.pi / 2 + p.lean)
    chest = hip + up * SEG['torso']
    neck = chest + ang(-math.pi / 2 + p.lean * 1.2 + p.head * .5) * SEG['neck']
    head = neck + ang(-math.pi / 2 + p.lean * 1.2 + p.head) * SEG['head_r']
    J = dict(hip=hip, chest=chest, neck=neck, head=head)
    feet = p.feet + v(0, -p.lift)
    for i, f in enumerate(feet):
        if p.knees is not None:
            J[f'knee{i}'] = np.asarray(p.knees[i], float) + v(0, -p.lift); J[f'foot{i}'] = f
        else:
            mid = (hip + f) / 2
            k, e = ik2(hip, f, SEG['thigh'], SEG['shin'], lambda j: j[0] - mid[0])      # knees bend forward
            J[f'knee{i}'] = k; J[f'foot{i}'] = e
    sh = chest + up * -.05
    hands = p.hands + v(0, -p.lift)
    for i, h in enumerate(hands):
        mid = (sh + h) / 2
        e_, hh = ik2(sh, h, SEG['uarm'], SEG['farm'], lambda j: (j[1] - mid[1]) * .6 - (j[0] - mid[0]))  # elbows down/back
        J[f'elbow{i}'] = e_; J[f'hand{i}'] = hh
    J['shoulder'] = sh
    if p.sword is not None:
        grip = (J['hand0'] + J['hand1']) / 2
        J['grip'] = grip
        J['tip'] = grip + ang(p.sword) * SEG['blade'] * p.blade
        J['guard'] = grip + ang(p.sword) * .14
    return J
