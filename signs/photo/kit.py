"""What the photographed signs are built from (signs/photo/scenes.py): materials, solids, lamps and the camera. Metres; a face looks to -y."""
import math, os, random
import bpy
from mathutils import Vector

WORK = FONTS = ''


def link(m, a, b):
    m.node_tree.links.new(a, b)


class Mat:
    """A material written as sums: `m.noise(...)`, `m.mix(...)` give sockets, `m.out(...)` closes it."""

    def __init__(self, name):
        self.m = bpy.data.materials.new(name)
        self.m.use_nodes = True
        self.t = self.m.node_tree
        self.b = self.t.nodes['Principled BSDF']

    def n(self, kind, inputs=None, out=0, **props):
        node = self.t.nodes.new('ShaderNode' + kind)
        for k, v in props.items():
            setattr(node, k, v)
        for k, v in (inputs or {}).items():
            self.put(node.inputs[k], v)
        return node.outputs[out]

    def put(self, socket, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.t.links.new(v, socket)
        elif isinstance(v, (tuple, list)) and len(v) == 3 and socket.type == 'RGBA':
            socket.default_value = (*v, 1)
        else:
            socket.default_value = v

    def at(self, scale=(1, 1, 1), kind='Object', turn=(0, 0, 0)):
        c = self.n('TexCoord')
        c = c.node.outputs[kind]
        return self.n('Mapping', {'Vector': c, 'Scale': scale, 'Rotation': turn})

    def noise(self, scale=5, at=None, detail=6, rough=0.6, warp=0):
        return self.n('TexNoise', {'Vector': at or self.at(), 'Scale': scale, 'Detail': detail, 'Roughness': rough, 'Distortion': warp})

    def cells(self, scale=5, at=None, out='Distance', **k):
        v = self.n('TexVoronoi', {'Vector': at or self.at(), 'Scale': scale}, **k)
        return v.node.outputs[out]

    def ramp(self, f, *stops):
        r = self.n('ValToRGB', {'Fac': f}).node
        e = r.color_ramp.elements
        while len(e) < len(stops):
            e.new(0.5)
        for el, (p, c) in zip(e, stops):
            el.position = p
            el.color = (c, c, c, 1) if isinstance(c, (int, float)) else (*c, 1)
        return r.outputs[0]

    def math(self, op, a, b=0.0, c=0.0, clamp=False):
        return self.n('Math', {0: a, 1: b, 2: c}, operation=op, use_clamp=clamp)

    def mix(self, f, a, b, how='MIX'):
        r = self.n('Mix', data_type='RGBA', blend_type=how).node
        ins = [s for s in r.inputs if s.enabled]
        self.put(ins[0], f); self.put(ins[1], a); self.put(ins[2], b)
        return [s for s in r.outputs if s.enabled][0]

    def image(self, name, at=None):
        i = self.n('TexImage', image=bpy.data.images.load(os.path.join(WORK, f'{name}.png'), check_existing=True), interpolation='Cubic')
        self.put(i.node.inputs['Vector'], at or self.at(kind='UV'))
        return i

    def bump(self, h, strength=0.3, dist=0.01, under=None):
        k = {'Height': h, 'Strength': strength, 'Distance': dist}
        if under:
            k['Normal'] = under
        return self.n('Bump', k)

    def out(self, **k):
        names = {'color': 'Base Color', 'rough': 'Roughness', 'metal': 'Metallic', 'normal': 'Normal', 'glow': 'Emission Color', 'power': 'Emission Strength', 'coat': 'Coat Weight', 'coat_rough': 'Coat Roughness', 'glass': 'Transmission Weight', 'ior': 'IOR', 'alpha': 'Alpha', 'spec': 'Specular IOR Level', 'aniso': 'Anisotropic'}
        for a, v in k.items():
            self.put(self.b.inputs[names[a]], v)
        return self.m


def plain(color, rough=0.5, metal=0.0, wear=0.15, **k):
    m = Mat('plain')
    n = m.noise(7, detail=8)
    c = m.mix(m.ramp(n, (0.4, 0.0), (0.8, wear)), color, tuple(v * 0.35 for v in color))
    return m.out(color=c, rough=m.ramp(m.noise(18), (0.2, max(rough - 0.12, 0)), (0.8, min(rough + 0.12, 1))), metal=metal, **k)


def glow(color, power):
    m = Mat('glow')
    return m.out(color=(0, 0, 0), glow=color, power=power, rough=0.4)


def steel(rough=0.32):
    """Galvanised: large grey crystals, dull."""
    m = Mat('steel')
    v = m.cells(38, out='Color')
    return m.out(color=m.mix(0.25, (0.55, 0.57, 0.58), v, 'SOFT_LIGHT'), metal=0.85, rough=m.ramp(m.noise(9), (0.3, rough), (0.8, rough + 0.25)))


def brushed(color=(0.72, 0.71, 0.69), rough=0.24, along=(2, 2, 260)):
    m = Mat('brushed')
    n = m.noise(6, at=m.at(along), detail=5)
    return m.out(color=color, metal=1.0, rough=m.ramp(n, (0.3, rough - 0.06), (0.75, rough + 0.12)), normal=m.bump(n, 0.08, 0.002))


def concrete(color=(0.42, 0.41, 0.39), size=1.0):
    m = Mat('concrete')
    a = m.noise(1.3 / size, detail=10)
    b = m.noise(0.9, at=m.at((5 / size, 5 / size, 0.5 / size)), detail=6)
    c = m.mix(m.ramp(a, (0.3, 0.0), (0.75, 0.55)), color, tuple(v * 0.55 for v in color))
    c = m.mix(m.ramp(b, (0.5, 0.0), (0.8, 0.5)), c, (0.1, 0.095, 0.085))
    f = m.noise(60, detail=10, rough=0.7)
    return m.out(color=m.mix(0.35, c, m.ramp(f, (0.3, 0.2), (0.75, 0.8)), 'OVERLAY'), rough=0.9, normal=m.bump(f, 0.35, 0.004))


def tiles(color, w=0.2, h=0.06, gap=0.006, joint=(0.33, 0.32, 0.3), rough=0.16, shift=0.5, uneven=0.12, axis='xz'):
    """Glazed tiles on a wall; every one a little different and a little askew."""
    m = Mat('tiles')
    turn = {'xz': (math.pi / 2, 0, 0), 'yz': (math.pi / 2, 0, math.pi / 2), 'xy': (0, 0, 0)}[axis]
    p = m.n('TexCoord').node.outputs['Object']
    sx = m.n('SeparateXYZ', {'Vector': p}).node.outputs
    u, v = {'xz': (sx[0], sx[2]), 'yz': (sx[1], sx[2]), 'xy': (sx[0], sx[1])}[axis]
    at = m.n('CombineXYZ', {'X': u, 'Y': v})
    br = m.n('TexBrick', {'Vector': at, 'Scale': 1.0, 'Mortar Size': gap, 'Mortar Smooth': 0.15, 'Brick Width': w, 'Row Height': h, 'Color1': tuple(c * (1 - uneven) for c in color), 'Color2': tuple(min(c * (1 + uneven), 1) for c in color), 'Mortar': joint}, offset=shift).node
    dirt = m.ramp(m.noise(1.1, at=m.at((2.5, 2.5, 0.35)), detail=9), (0.48, 0.0), (0.85, 0.55))
    c = m.mix(dirt, br.outputs['Color'], tuple(c * 0.3 for c in color))
    fac = br.outputs['Fac']
    wave = m.noise(9, detail=2)
    h2 = m.math('ADD', m.math('MULTIPLY', fac, -1.0), m.math('MULTIPLY', wave, 0.25))
    return m.out(color=c, rough=m.mix(fac, (rough,) * 3, (0.9,) * 3), normal=m.bump(h2, 0.5, 0.004))


def granite(color=(0.055, 0.055, 0.06), rough=0.12):
    m = Mat('granite')
    a = m.cells(330, out='Color')
    b = m.noise(260, detail=3)
    c = m.mix(m.ramp(b, (0.52, 0.0), (0.66, 0.75)), color, (0.36, 0.34, 0.33))
    c = m.mix(m.ramp(m.n('SeparateColor', {'Color': a}), (0.86, 0.0), (0.93, 0.6)), c, (0.55, 0.5, 0.48))
    return m.out(color=c, rough=m.ramp(m.noise(3), (0.3, rough), (0.8, rough + 0.12)), coat=0.3, coat_rough=0.05)


def wood(color=(0.2, 0.15, 0.11), dark=(0.045, 0.036, 0.03), rough=0.75, seed=0.0, along='z'):
    m = Mat('wood')
    s = {'z': (22, 22, 0.9), 'x': (0.9, 22, 22)}[along]
    at = m.n('VectorMath', {0: m.at(s), 1: (seed * 7.1, seed * 3.3, seed * 5.7)}, operation='ADD')
    g = m.noise(1.5, at=at, detail=12, rough=0.68, warp=0.5)
    fine = m.noise(9, at=at, detail=6, rough=0.7)
    c = m.mix(m.ramp(g, (0.36, 0.0), (0.66, 1.0)), dark, color)
    c = m.mix(m.ramp(m.noise(0.8, at=m.at((3, 3, 1.2)), detail=8), (0.42, 0.0), (0.8, 0.6)), c, (0.3, 0.29, 0.27))
    h = m.math('ADD', g, m.math('MULTIPLY', fine, 0.6))
    return m.out(color=c, rough=rough, normal=m.bump(h, 0.75, 0.006))


def asphalt(wet=0.0, color=(0.05, 0.05, 0.053)):
    m = Mat('asphalt')
    s = m.cells(140)
    big = m.noise(0.8, detail=7, rough=0.55)
    pool = m.ramp(big, (0.4, 0.0), (0.5, 1.0))
    c = m.mix(m.ramp(s, (0.1, 0.9), (0.55, 0.0)), color, tuple(v * 3.2 for v in color))
    if not wet:
        return m.out(color=m.mix(m.ramp(big, (0.4, 0.0), (0.7, 0.4)), c, (0.02, 0.02, 0.02)), rough=0.88, normal=m.bump(s, 0.7, 0.006))
    c = m.mix(m.math('MULTIPLY', pool, 0.8), c, (0.008, 0.008, 0.01))
    r = m.math('SUBTRACT', 0.34, m.math('MULTIPLY', pool, 0.31))
    k = m.math('SUBTRACT', 0.85, m.math('MULTIPLY', pool, 0.84))
    drops = m.noise(26, detail=2)
    b = m.n('Bump', {'Height': s, 'Strength': k, 'Distance': 0.005})
    return m.out(color=c, rough=r, normal=m.bump(drops, 0.03, 0.01, b), spec=0.6)


def face(name, rough=0.3, grime=0.35, coat=0.0, streaks=True, dots=0.0):
    """A printed or painted sheet that has hung outside for some years."""
    m = Mat(name)
    c = m.image(name)
    d = m.ramp(m.noise(1.6, at=m.at((7, 7, 0.55)), detail=3), (0.45, 0.0), (0.8, grime))
    f = m.ramp(m.noise(4, detail=10, rough=0.7), (0.45, 0.0), (0.8, grime * 0.7))
    c = m.mix(d if streaks else 0.0, c, (0.09, 0.08, 0.065))
    c = m.mix(f, c, (0.17, 0.155, 0.13))
    k = {}
    if dots:
        k['normal'] = m.bump(m.cells(dots), 0.12, 0.002)
    return m.out(color=c, rough=m.math('ADD', rough, m.math('MULTIPLY', d, 0.5)), coat=coat, coat_rough=0.06, **k)


def lit(name, power, tubes=0, axis='X', low=0.72, rough=0.25, tint=(1, 1, 1)):
    """Acrylic with lamps behind it: bright where a tube stands, duller at the rim, dust on the outside."""
    m = Mat(name)
    img = m.image(name)
    uv = m.n('SeparateXYZ', {'Vector': m.n('TexCoord').node.outputs['UV']}).node.outputs
    rim = None
    for s in (uv[0], uv[1]):
        e = m.math('MULTIPLY', m.math('MULTIPLY', s, m.math('SUBTRACT', 1.0, s)), 4.0)
        e = m.math('POWER', e, 0.22)
        rim = e if rim is None else m.math('MULTIPLY', rim, e)
    p = m.math('MULTIPLY', rim, power)
    if tubes:
        w = m.math('SINE', m.math('MULTIPLY', uv[0 if axis == 'X' else 1], math.tau * tubes))
        p = m.math('MULTIPLY', p, m.math('ADD', m.math('MULTIPLY', w, (1 - low) / 2), (1 + low) / 2))
    dust = m.ramp(m.noise(3, at=m.at((4, 4, 0.7)), detail=9), (0.45, 1.0), (0.85, 0.72))
    p = m.math('MULTIPLY', p, dust)
    return m.out(color=m.mix(0.5, img, (0.5, 0.5, 0.5), 'MULTIPLY'), glow=m.mix(1.0, img, tint, 'MULTIPLY'), power=p, rough=rough, coat=0.4, coat_rough=0.04)


def enamel(name, size, nails, seed=1.0, eaten=1.0, rim=24.0):
    """ほうろう: glass on iron. It rusts from the rim, from the nails and from a few blows, and the rust runs down."""
    w, h = size
    m = Mat(name)
    img = m.image(name)
    uv = m.n('SeparateXYZ', {'Vector': m.n('TexCoord').node.outputs['UV']}).node.outputs
    x, y = m.math('MULTIPLY', uv[0], w), m.math('MULTIPLY', uv[1], h)
    here = m.n('CombineXYZ', {'X': x, 'Y': y, 'Z': seed})
    n = m.noise(24, at=here, detail=9, rough=0.62)
    big = m.noise(4.2, at=here, detail=3)
    d = m.math('MINIMUM', m.math('MINIMUM', x, m.math('SUBTRACT', w, x)), m.math('MINIMUM', y, m.math('SUBTRACT', h, y)))
    near = m.math('MULTIPLY', d, rim)
    run = 0.0
    for nx, ny, r in nails:
        p = m.n('CombineXYZ', {'X': nx, 'Y': ny, 'Z': seed})
        q = m.n('VectorMath', {0: here, 1: p}, out=1, operation='DISTANCE')
        near = m.math('MINIMUM', near, m.math('MULTIPLY', q, 1.0 / r))
        # What has run down from there: narrow, fading with the way.
        side = m.math('ABSOLUTE', m.math('SUBTRACT', m.math('ADD', x, m.math('MULTIPLY', m.math('SUBTRACT', n, 0.5), 0.012)), nx))
        fall = m.math('SUBTRACT', ny, y)
        a = m.math('SUBTRACT', 1.0, m.math('MULTIPLY', side, 1 / (r * 0.75)), clamp=True)
        b = m.math('MULTIPLY', m.math('GREATER_THAN', fall, 0.0), m.math('SUBTRACT', 1.0, m.math('MULTIPLY', fall, 1 / (r * 11)), clamp=True))
        run = m.math('MAXIMUM', run, m.math('MULTIPLY', a, b))
    edge = m.math('ADD', near, m.math('MULTIPLY', m.math('SUBTRACT', n, 0.5), 2.4))
    edge = m.math('ADD', edge, m.math('MULTIPLY', m.math('SUBTRACT', 0.56, big), 3.0 / eaten))
    rust = m.ramp(edge, (0.40, 1.0), (0.46, 0.0))
    lip = m.ramp(edge, (0.44, 1.0), (0.56, 0.0))
    deep = m.mix(m.ramp(m.noise(70, at=here, detail=8), (0.35, 0.0), (0.7, 1.0)), (0.035, 0.014, 0.008), (0.26, 0.085, 0.025))
    c = m.mix(m.math('MULTIPLY', run, 0.62), img, (0.22, 0.075, 0.02))
    c = m.mix(m.ramp(m.noise(3, at=here, detail=10), (0.45, 0.0), (0.85, 0.3)), c, (0.16, 0.14, 0.11))
    c = m.mix(m.math('MULTIPLY', lip, 0.85), c, (0.02, 0.016, 0.02))
    c = m.mix(rust, c, deep)
    grit = m.math('MULTIPLY', m.math('MULTIPLY', m.noise(120, at=here), rust), 0.6)
    hgt = m.math('SUBTRACT', grit, m.math('MULTIPLY', rust, 1.0))
    waves = m.noise(5, at=here, detail=1)
    return m.out(color=c, rough=m.mix(rust, (0.1,) * 3, (0.92,) * 3), normal=m.bump(hgt, 0.7, 0.0016, m.bump(waves, 0.1, 0.02)), spec=0.6)


def leaf(color=(0.05, 0.12, 0.025)):
    m = Mat('leaf')
    r = m.n('ObjectInfo').node.outputs['Random']
    return m.out(color=m.mix(r, color, tuple(min(1, c * 2.4) for c in color)), rough=0.38, spec=0.4)


# ---- solids ----
def add(name, verts, faces, mat=None, uvs=None, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    if uvs:
        layer = me.uv_layers.new()
        for loop in me.loops:
            layer.data[loop.index].uv = uvs[loop.vertex_index]
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    if mat:
        me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = smooth
    return ob


def box(size, at, mat, bevel=0.004, turn=(0, 0, 0)):
    x, y, z = (s / 2 for s in size)
    v = [(a * x, b * y, c * z) for c in (-1, 1) for b in (-1, 1) for a in (-1, 1)]
    ob = add('box', v, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], mat)
    ob.location, ob.rotation_euler = at, turn
    if bevel:
        b = ob.modifiers.new('b', 'BEVEL')
        b.width, b.segments = bevel, 3
        ob.modifiers.new('w', 'WEIGHTED_NORMAL')
        for p in ob.data.polygons:
            p.use_smooth = True
    return ob


def sheet(w, h, at, mat, turn=(0, 0, 0), round_=0.0):
    """A flat picture of w × h looking to -y; `round_` = radius of its corners."""
    pts = []
    if round_:
        for cx, cz, a0 in ((w / 2 - round_, h / 2 - round_, 0), (-w / 2 + round_, h / 2 - round_, 90), (-w / 2 + round_, -h / 2 + round_, 180), (w / 2 - round_, -h / 2 + round_, 270)):
            pts += [(cx + round_ * math.cos(math.radians(a0 + k * 9)), 0, cz + round_ * math.sin(math.radians(a0 + k * 9))) for k in range(11)]
    else:
        pts = [(w / 2, 0, h / 2), (-w / 2, 0, h / 2), (-w / 2, 0, -h / 2), (w / 2, 0, -h / 2)]
    pts.reverse()
    ob = add('sheet', pts, [tuple(range(len(pts)))], mat, [(p[0] / w + 0.5, p[2] / h + 0.5) for p in pts])
    ob.location, ob.rotation_euler = at, turn
    return ob


def under(parent, *obs):
    for o in obs:
        o.parent = parent
    return parent


def group(at, turn=(0, 0, 0), *obs):
    e = bpy.data.objects.new('group', None)
    bpy.context.collection.objects.link(e)
    e.location, e.rotation_euler = at, turn
    return under(e, *obs)


def tube(points, r, mat, smooth=True, closed=False, res=6):
    """A pipe, a cable or a glass tube through the points."""
    cu = bpy.data.curves.new('tube', 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = '3D', r, res, True
    if smooth and len(points) > 2:
        s = cu.splines.new('BEZIER')
        s.bezier_points.add(len(points) - 1)
        for p, c in zip(s.bezier_points, points):
            p.co = c
            p.handle_left_type = p.handle_right_type = 'AUTO'
        s.resolution_u = 16
    else:
        s = cu.splines.new('POLY')
        s.points.add(len(points) - 1)
        for p, c in zip(s.points, points):
            p.co = (*c, 1)
    s.use_cyclic_u = closed
    ob = bpy.data.objects.new('tube', cu)
    bpy.context.collection.objects.link(ob)
    cu.materials.append(mat)
    return ob


def ball(r, at, mat, squash=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=at, segments=32, ring_count=18)
    ob = bpy.context.object
    ob.scale = squash
    ob.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return ob


def lathe(profile, at, mat, n=48, turn=(0, 0, 0)):
    """Turned on a wheel: (radius, height) pairs."""
    v, f = [], []
    for r, z in profile:
        v += [(r * math.cos(math.tau * k / n), r * math.sin(math.tau * k / n), z) for k in range(n)]
    for i in range(len(profile) - 1):
        f += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    ob = add('lathe', v, f, mat, smooth=True)
    ob.location, ob.rotation_euler = at, turn
    return ob


def words(text, size, at, mat, font, depth=0.0, bevel=0.0, turn=(math.pi / 2, 0, 0), align='CENTER', space=1.0, width=0.0):
    # `width`: how wide the whole line is to be (how large `size` comes out differs from font to font).
    cu = bpy.data.curves.new('words', 'FONT')
    cu.body, cu.size, cu.extrude, cu.bevel_depth, cu.align_x, cu.space_character = text, size, depth, bevel, align, space
    cu.font = bpy.data.fonts.load(os.path.join(FONTS, '@expo-google-fonts', font), check_existing=True)
    cu.materials.append(mat)
    ob = bpy.data.objects.new('words', cu)
    bpy.context.collection.objects.link(ob)
    if width:
        bpy.context.view_layer.update()
        cu.size *= width / ob.dimensions.x
    ob.location, ob.rotation_euler = at, turn
    return ob


def leaves(n, where, mat, size=0.05, seed=1):
    """n small leaves; where(rng) gives the place of each."""
    r = random.Random(seed)
    first = add('leaf', [(0, 0, 0), (0.28, 0.05, 0.35), (0.2, 0.02, 0.75), (0, 0, 1), (-0.2, 0.02, 0.75), (-0.28, 0.05, 0.35)], [(0, 1, 2, 3), (0, 3, 4, 5)], mat)
    first.hide_render = True
    me = first.data
    for _ in range(n):
        o = bpy.data.objects.new('leaf', me)
        o.location = where(r)
        o.rotation_euler = (r.uniform(-1.6, 1.6), r.uniform(-1.6, 1.6), r.uniform(0, 6.3))
        o.scale = (size * r.uniform(0.6, 1.3),) * 3
        bpy.context.collection.objects.link(o)


# ---- light and camera ----
def sky(sun=(30, 140), strength=0.12, clouds=0.0, dust=1.0, disc=True):
    """The sun `sun` = (height, direction) in degrees; clouds 0…1."""
    w = bpy.data.worlds.new('sky')
    bpy.context.scene.world = w
    w.use_nodes = True
    t = w.node_tree
    s = t.nodes.new('ShaderNodeTexSky')
    s.sky_type = 'SINGLE_SCATTERING'
    s.sun_elevation, s.sun_rotation = math.radians(sun[0]), math.radians(sun[1])
    s.aerosol_density, s.sun_disc = dust, disc
    bg = t.nodes['Background']
    bg.inputs[1].default_value = strength
    last = s.outputs[0]
    if clouds:
        g = t.nodes.new('ShaderNodeTexCoord')
        mp = t.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = (1, 1, 3.2)
        n = t.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Roughness'].default_value = 1.7, 12, 0.6
        r = t.nodes.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.62 - clouds * 0.4, 0.86 - clouds * 0.4
        x = t.nodes.new('ShaderNodeMix')
        x.data_type = 'RGBA'
        ins = [i for i in x.inputs if i.enabled]
        t.links.new(g.outputs['Generated'], mp.inputs[0]); t.links.new(mp.outputs[0], n.inputs['Vector']); t.links.new(n.outputs[0], r.inputs[0])
        t.links.new(r.outputs[0], ins[0]); t.links.new(last, ins[1])
        ins[2].default_value = (6.5, 6.8, 7.2, 1)
        last = [o for o in x.outputs if o.enabled][0]
    t.links.new(last, bg.inputs[0])


def dusk(top=(0.012, 0.03, 0.1), low=(0.32, 0.17, 0.16), strength=1.0, turn=0.0):
    """After sunset: dark blue above, the last light at the foot."""
    w = bpy.data.worlds.new('dusk')
    bpy.context.scene.world = w
    w.use_nodes = True
    t = w.node_tree
    g = t.nodes.new('ShaderNodeTexCoord')
    x = t.nodes.new('ShaderNodeSeparateXYZ')
    r = t.nodes.new('ShaderNodeValToRGB')
    e = r.color_ramp.elements
    e[0].position, e[0].color = 0.0, (*low, 1)
    e[1].position, e[1].color = 0.75, (*top, 1)
    m = e.new(0.25)
    m.color = (*((a * 0.45 + b * 0.9) for a, b in zip(low, top)), 1)
    t.links.new(g.outputs['Generated'], x.inputs[0]); t.links.new(x.outputs[2], r.inputs[0]); t.links.new(r.outputs[0], t.nodes['Background'].inputs[0])
    t.nodes['Background'].inputs[1].default_value = strength


def lamp(at, power, color=(1, 1, 1), size=0.3, to=None, kind='AREA'):
    l = bpy.data.lights.new('lamp', kind)
    l.energy, l.color = power, color
    if kind == 'AREA':
        l.size = size
    else:
        l.shadow_soft_size = size
    o = bpy.data.objects.new('lamp', l)
    bpy.context.collection.objects.link(o)
    o.location = at
    if to is not None:
        o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    return o


def sun(to, power, color=(1, 1, 1), soft=0.012):
    """Straight light out of the direction `to`."""
    l = bpy.data.lights.new('sun', 'SUN')
    l.energy, l.color, l.angle = power, color, soft
    o = bpy.data.objects.new('sun', l)
    bpy.context.collection.objects.link(o)
    o.rotation_euler = Vector(to).to_track_quat('Z', 'Y').to_euler()


def camera(at, to, lens=50, stop=5.6, focus=None, shift=(0, 0), roll=0.0):
    c = bpy.data.cameras.new('camera')
    c.lens, c.shift_x, c.shift_y = lens, *shift
    c.sensor_fit = 'HORIZONTAL'
    c.dof.use_dof, c.dof.aperture_fstop = True, stop
    c.dof.focus_distance = (Vector(focus if focus is not None else to) - Vector(at)).length
    c.dof.aperture_blades = 7
    o = bpy.data.objects.new('camera', c)
    bpy.context.collection.objects.link(o)
    o.location = at
    q = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    q.rotate_axis('Z', math.radians(roll))
    o.rotation_euler = q
    return o
