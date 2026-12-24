"""Blender (bpy) stage + soft mannequin characters for the stair-climb shorts.

Characters are metaball figures driven by the 2D rig in ../stickanim (sagittal pose
+ lateral offsets), so the same motions/blends drive the 3D look.
Run with plain `python3` (bpy is installed as a module).
"""
import math, sys, os
import bpy, bmesh
from mathutils import Vector, Quaternion, Matrix
from bpy_extras.object_utils import world_to_camera_view

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from stickanim.rig import skeleton, SEG

RISE, RUN, NSTEP, SW = 0.28, 0.46, 18, 2.6      # stair: rise, run, count, width (y)
S = 0.30                                         # metres per body unit


# ------------------------------------------------------------------ materials
def mat(name, color, rough=.6, emit=None, estr=0., metal=0., coat=0., sss=0.):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    if sss:
        b.inputs['Subsurface Weight'].default_value = sss
        b.inputs['Subsurface Radius'].default_value = (.05, .04, .03)
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = estr
    return m


def concrete(name='concrete', base=(.2, .195, .19), scale=6.):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    b = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = scale; n1.inputs['Detail'].default_value = 10; n1.inputs['Roughness'].default_value = .62
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = scale * 9; n2.inputs['Detail'].default_value = 4
    L.new(tc.outputs['Object'], n1.inputs['Vector']); L.new(tc.outputs['Object'], n2.inputs['Vector'])
    ramp = N.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = .3; ramp.color_ramp.elements[0].color = (base[0] * .55, base[1] * .55, base[2] * .55, 1)
    ramp.color_ramp.elements[1].position = .75; ramp.color_ramp.elements[1].color = (base[0] * 1.25, base[1] * 1.25, base[2] * 1.22, 1)
    mix = N.new('ShaderNodeMix'); mix.data_type = 'FLOAT'; mix.inputs['Factor'].default_value = .25
    L.new(n1.outputs['Fac'], mix.inputs['A']); L.new(n2.outputs['Fac'], mix.inputs['B'])
    L.new(mix.outputs['Result'], ramp.inputs['Fac']); L.new(ramp.outputs['Color'], b.inputs['Base Color'])
    bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .25; bump.inputs['Distance'].default_value = .004
    L.new(mix.outputs['Result'], bump.inputs['Height']); L.new(bump.outputs['Normal'], b.inputs['Normal'])
    rr = N.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value = .55; rr.inputs['To Max'].default_value = .9
    L.new(n2.outputs['Fac'], rr.inputs['Value']); L.new(rr.outputs['Result'], b.inputs['Roughness'])
    return m


# ------------------------------------------------------------------ stage
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.cycles.samples = 96; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.cycles.max_bounces = 6; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
    sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (.004, .004, .005, 1)
    return sc


def box(name, x0, x1, y0, y1, z0, z1, m, bevel=.012):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v_ in bm.verts:
        v_.co.x = x0 + (v_.co.x + .5) * (x1 - x0); v_.co.y = y0 + (v_.co.y + .5) * (y1 - y0); v_.co.z = z0 + (v_.co.z + .5) * (z1 - z0)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(m)
    if bevel:
        md = o.modifiers.new('bv', 'BEVEL'); md.width = bevel; md.segments = 3
    return o


def stairs(x0=0.0, numbers=True):
    con = concrete()
    led = mat('led', (1, .9, .75), .4, emit=(1., .82, .58), estr=40.)
    for i in range(NSTEP):
        xa = x0 + i * RUN; za = (i + 1) * RISE
        box(f'step{i}', xa, xa + RUN + (3.0 if i == NSTEP - 1 else 0), -SW / 2, SW / 2, 0, za, con)
        # light strip just under the nose of each tread
        box(f'led{i}', xa - .006, xa + .004, -SW / 2 + .04, SW / 2 - .04, za - .028, za - .012, led, bevel=0)
        if numbers:
            cu = bpy.data.curves.new(f'n{i}', 'FONT'); cu.body = str(i + 1); cu.size = .12; cu.align_x = 'CENTER'
            t = bpy.data.objects.new(f'n{i}', cu); bpy.context.scene.collection.objects.link(t)
            t.location = (xa + RUN * .55, -SW / 2 - .002, za - .2); t.rotation_euler = (math.pi / 2, 0, 0)
            t.data.materials.append(mat('num', (.75, .72, .66), .6, emit=(1, .9, .75), estr=.6))


def floor_and_curtain():
    fl = concrete('floor', (.045, .045, .05), 14.)
    box('floor', -12, 16, -10, 8, -.2, 0, fl, bevel=0)
    # curtain: wide plane with vertical folds (displaced along y)
    me = bpy.data.meshes.new('curtain'); bm = bmesh.new()
    nx, nz = 420, 4
    verts = []
    for iz in range(nz + 1):
        row = []
        for ix in range(nx + 1):
            x = -10 + 26 * ix / nx; z = 9 * iz / nz
            y = 3.4 + .12 * math.sin(x * 4.1) + .07 * math.sin(x * 9.7 + 1) + .04 * math.sin(x * 17.3)
            row.append(bm.verts.new((x, y, z)))
        verts.append(row)
    for iz in range(nz):
        for ix in range(nx):
            bm.faces.new((verts[iz][ix], verts[iz][ix + 1], verts[iz + 1][ix + 1], verts[iz + 1][ix]))
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('curtain', me); bpy.context.scene.collection.objects.link(o)
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(mat('curtain', (.018, .018, .02), .9))


def lights():
    def area(name, loc, rot, size, energy, col):
        L = bpy.data.lights.new(name, 'AREA'); L.size = size; L.energy = energy; L.color = col
        o = bpy.data.objects.new(name, L); o.location = loc; o.rotation_euler = rot
        bpy.context.scene.collection.objects.link(o); return o
    area('key', (-1.5, -3.0, 5.5), (math.radians(35), math.radians(-20), math.radians(-25)), 2.2, 600, (1, .93, .85))
    area('rim', (4, 2.5, 4.5), (math.radians(-50), math.radians(30), math.radians(160)), 2.5, 500, (.75, .82, 1))
    area('fill', (-5, -6, 2), (math.radians(80), 0, math.radians(-40)), 6, 25, (.8, .85, 1))
    sp = bpy.data.lights.new('spot', 'SPOT'); sp.energy = 1400; sp.spot_size = math.radians(38); sp.spot_blend = .9; sp.color = (1, .92, .82)
    o = bpy.data.objects.new('spot', sp); o.location = (2.5, -1, 7); o.rotation_euler = (math.radians(8), math.radians(12), 0)
    bpy.context.scene.collection.objects.link(o)


def camera(loc, target, lens=32):
    cam = bpy.data.cameras.new('cam'); cam.lens = lens; cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 24 * 16 / 9 * .56
    o = bpy.data.objects.new('cam', cam); bpy.context.scene.collection.objects.link(o)
    o.location = loc
    d = Vector(target) - Vector(loc); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = o
    cam.dof.use_dof = True; cam.dof.focus_distance = d.length; cam.dof.aperture_fstop = 4.0
    return o


# ------------------------------------------------------------------ characters
STYLES = {
    # label, body white, cloth, accents ...
    'talent': dict(hair='spiky_white', top=(.025, .025, .045), collar=True, pants=(.02, .02, .035), shoes=(.03, .03, .04),
                   eyes='glow', aura=(.35, .65, 1.)),
    'effort': dict(hair='short_red', top=(.04, .04, .045), hood=True, pants=(.03, .03, .035), shoes=(.55, .06, .05), eyes='dot'),
    'discipline': dict(hair='messy_black', top=(.03, .035, .07), collar=True, buttons=True, pants=(.03, .035, .07),
                       shoes=(.25, .15, .07), eyes='dot'),
    'adapt': dict(hair=None, bulk=1.3, size=1.3, wrap=(.03, .03, .03), halo=True, eyes=None),
}


class Mannequin:
    def __init__(self, key, name=None):
        self.key = key; self.st = STYLES[key]; self.name = name or key
        self.bulk = self.st.get('bulk', 1.0)
        self.body = self._mb(f'{self.name}Body', mat('skin', (.86, .85, .83), .5, sss=.08, coat=.15))
        self.cloth = self._mb(f'{self.name}Cloth', mat(f'cloth_{key}', self.st.get('top', self.st.get('wrap', (.05, .05, .05))), .8))
        self.legc = self._mb(f'{self.name}Legs', mat(f'pants_{key}', self.st.get('pants', self.st.get('wrap', (.05, .05, .05))), .8))
        self.headm = self._mb(f'{self.name}Head', mat('skin', (.86, .85, .83), .5, sss=.08, coat=.15))
        self.shoe = self._mb(f'{self.name}Shoe', mat(f'shoe_{key}', self.st.get('shoes', (.86, .85, .83)), .55))
        self.extras = []

    def _mb(self, name, m):
        mb = bpy.data.metaballs.new(name); mb.resolution = .02; mb.render_resolution = .008; mb.threshold = .6
        o = bpy.data.objects.new(name, mb); bpy.context.scene.collection.objects.link(o); o.data.materials.append(m)
        return o

    @staticmethod
    def _cap(mbo, a, b, r, stiff=2.0):
        a, b = Vector(a), Vector(b); d = b - a; L = d.length
        el = mbo.data.elements.new(); el.co = (a + b) / 2; el.radius = r; el.stiffness = stiff
        if L > 1e-5:
            el.type = 'CAPSULE'; el.size_x = L / 2
            el.rotation = Vector((1, 0, 0)).rotation_difference(d.normalized())
        else:
            el.type = 'BALL'
        return el

    def _ball(self, mbo, p, r, stiff=2.0):
        el = mbo.data.elements.new(); el.type = 'BALL'; el.co = p; el.radius = r; el.stiffness = stiff
        return el

    def pose(self, p, base, heading=0.0, lean_side=0.0):
        """p: rig Pose (local units). base: world (x,y,z) of local origin on the ground. heading: rad around z."""
        J = skeleton(p)
        fwd = Vector((math.cos(heading), math.sin(heading), 0)); side = Vector((-math.sin(heading), math.cos(heading), 0)); up = Vector((0, 0, 1))
        B = Vector(base); k = self.bulk; Sc = S * self.st.get('size', 1.0)
        def W(pt, lat=0.0):
            return B + fwd * (pt[0] * p.xscale * Sc) + up * (-pt[1] * Sc) + side * (lat * Sc)
        for o in (self.body, self.cloth, self.legc, self.shoe, self.headm):
            o.data.elements.clear()
        st = self.st
        R = lambda u: u * Sc
        hip, chest, neck, head = W(J['hip']), W(J['chest']), W(J['neck']), W(J['head'])
        headc = head + (head - neck).normalized() * R(.12)
        # torso (pill) + head
        self._cap(self.body, hip + up * R(.02), chest - up * R(.02), R(.46 * k))
        self._ball(self.headm, headc, R(.62))
        self._cap(self.body, chest, neck + (headc - neck) * .3, R(.13 * k))
        if k > 1.1:   # muscular build: deltoids + chest
            for ls in (1, -1):
                self._ball(self.body, W(J['shoulder'], .5 * ls * k) - up * R(.02), R(.3 * k))
                pass
            self._cap(self.body, chest - up * R(.2) + fwd * R(.2) + side * R(.22), chest - up * R(.2) + fwd * R(.2) - side * R(.22), R(.26 * k), 2.5)
        side_sign = [1, -1]
        for i in (0, 1):
            ls = side_sign[i]
            hj = W(J['hip'], .22 * ls * k); kn = W(J[f'knee{i}'], .22 * ls * k); ft = W(J[f'foot{i}'], .22 * ls * k)
            self._cap(self.body, hj, kn, R(.21 * k)); self._cap(self.body, kn, ft + up * R(.06), R(.19 * k))
            toe = ft + fwd * R(.24) + up * R(.04)
            self._cap(self.shoe, ft + up * R(.09) - fwd * R(.05), toe, R(.17 * k))
            if 'pants' in st:
                self._cap(self.legc, hj + up * R(.04), kn, R(.26 * k)); self._cap(self.legc, kn, ft + up * R(.2), R(.24 * k))
            sh = W(J['shoulder'], .5 * ls * k); el = W(J[f'elbow{i}'], .56 * ls * k); hd = W(J[f'hand{i}'], .5 * ls * k)
            self._cap(self.body, sh, el, R(.18 * k)); self._cap(self.body, el, hd, R(.165 * k)); self._ball(self.body, hd, R(.21 * k))
            if 'top' in st:
                self._cap(self.cloth, sh, el, R(.235 * k)); self._cap(self.cloth, el, hd - (hd - el).normalized() * R(.14), R(.215 * k))
        if 'top' in st:
            self._cap(self.cloth, hip - up * R(.04), chest, R(.54 * k))
            self._cap(self.cloth, W(J['shoulder'], .3 * k), W(J['shoulder'], -.3 * k), R(.26 * k))
            if st.get('collar'):
                self._cap(self.cloth, chest + up * R(.02), neck + up * R(.1), R(.3), 3.0)
            if st.get('hood'):
                self._ball(self.cloth, neck - fwd * R(.3) + up * R(.04), R(.36), 2.5)
        if 'wrap' in st:   # skirt-like wrap + waist band for the big one
            self._cap(self.legc, hip + up * R(.06) + side * R(.2), hip + up * R(.06) - side * R(.2), R(.47 * k))
            self._cap(self.legc, hip - up * R(.12) + side * R(.15), hip - up * R(.12) - side * R(.15), R(.42 * k))
            for i in (0, 1):
                ls = side_sign[i]; kn = W(J[f'knee{i}'], .2 * ls * k)
                self._cap(self.legc, W(J['hip'], .22 * ls * k), kn - up * R(.16), R(.33 * k), 1.8)
        self._head = headc; self._fwd = fwd; self._side = side; self._up = up
        self._decor(headc, fwd, side, up, J, W)
        return headc

    def _decor(self, hc, fwd, side, up, J, W):
        for o in self.extras:
            bpy.data.objects.remove(o, do_unlink=True)
        self.extras = []
        Sc = S * self.st.get('size', 1.0); st = self.st; R = lambda u: u * Sc; hr = R(.62) * .62
        def cone(name, base_pt, direction, length, radius, m):
            me = bpy.data.meshes.new(name); bm = bmesh.new()
            bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=radius, radius2=radius * .05, depth=length)
            bm.to_mesh(me); bm.free()
            o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(m)
            for pg in o.data.polygons: pg.use_smooth = True
            q = Vector((0, 0, 1)).rotation_difference(direction.normalized())
            o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q
            o.location = base_pt + direction.normalized() * length / 2
            self.extras.append(o)
        import random
        rnd = random.Random(hash(self.key) & 0xffff)
        hair = st.get('hair')
        if hair:
            cfg = {'spiky_white': ((.93, .93, .99), 40, .62, .16, .75),
                   'short_red': ((.45, .12, .08), 22, .22, .13, .3),
                   'messy_black': ((.02, .02, .025), 26, .42, .17, .25)}[hair]
            col, n, ln, rad, upbias = cfg
            m = mat(f'hair_{hair}', col, .55)
            for j in range(n):
                th = rnd.uniform(0, 2 * math.pi); ph = rnd.uniform(.0, 1.05)
                if hair == 'spiky_white': ph = rnd.uniform(0, .95)
                d = (up * math.cos(ph) + (fwd * math.cos(th) * .7 + side * math.sin(th)) * math.sin(ph)).normalized()
                d = (d + up * upbias - fwd * .25).normalized()
                if (d.dot(fwd) > .55 and ph > .6): continue          # keep the face clear
                base_pt = hc + d * hr * .72
                cone(f'hair{j}', base_pt, d, R(ln) * rnd.uniform(.7, 1.15), R(rad) * rnd.uniform(.8, 1.1), m)
        eyes = st.get('eyes')
        if eyes:
            em = mat('eye_glow', (.3, .7, 1.), .3, emit=(.3, .7, 1.), estr=9.) if eyes == 'glow' else mat('eye_dot', (.01, .01, .01), .3)
            for s_ in (-1, 1):
                p = hc + fwd * hr * .93 + side * s_ * R(.13) + up * R(.04)
                bpy.ops.mesh.primitive_uv_sphere_add(radius=R(.042 if eyes == 'glow' else .045), location=p, segments=16, ring_count=8)
                o = bpy.context.object; o.data.materials.append(em); o.scale = (.6, 1, 1.35 if eyes == 'glow' else 1.2); self.extras.append(o)
        if st.get('buttons'):
            gm = mat('gold', (1., .75, .3), .3, metal=1.)
            chest = W(J['chest']); hip = W(J['hip'])
            for u in (.75, .45):
                p = hip + (chest - hip) * u + fwd * R(.36) + side * R(.08)
                bpy.ops.mesh.primitive_uv_sphere_add(radius=R(.045), location=p, segments=12, ring_count=6)
                bpy.context.object.data.materials.append(gm); self.extras.append(bpy.context.object)
        if st.get('halo'):     # vertical dial behind the head (turns one notch each time it adapts)
            gm = mat('halo', (1., .72, .3), .28, metal=1., emit=(1., .62, .25), estr=.0)
            c = hc - fwd * R(.42) + up * R(.18)
            rot = fwd.to_track_quat('Z', 'Y').to_euler()
            for rr_, mr in ((.78, .04), (.56, .025)):
                bpy.ops.mesh.primitive_torus_add(major_radius=R(rr_), minor_radius=R(mr), location=c, rotation=rot, major_segments=64, minor_segments=12)
                o = bpy.context.object; o.data.materials.append(gm); self.extras.append(o)
            ax = Vector((0, 0, 1)); q = fwd.to_track_quat('Z', 'Y')
            for j in range(12):
                a = 2 * math.pi * j / 12 + getattr(self, 'dial', 0.0)
                local = Vector((math.cos(a), math.sin(a), 0)) * R(.67)
                p = c + q @ local
                bpy.ops.mesh.primitive_cube_add(size=R(.07), location=p)
                o = bpy.context.object; o.scale = (2.2 if j % 3 == 0 else 1.2, .7, .7)
                o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q @ Quaternion((0, 0, 1), a)
                o.data.materials.append(gm); self.extras.append(o)


def label_positions(objs_world):
    sc = bpy.context.scene; cam = sc.camera
    out = []
    for p in objs_world:
        co = world_to_camera_view(sc, cam, Vector(p))
        out.append((co.x * sc.render.resolution_x, (1 - co.y) * sc.render.resolution_y))
    return out
