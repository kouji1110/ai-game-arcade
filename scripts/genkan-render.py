"""The room of `/damashie/genkan/`: a heap of things, painted only where the eye at the door sees them, with a picture of the same room tidied up.

  python genkan-render.py build work/            the heap falls into place once (heap.blend)
  python genkan-render.py tidy work/ 128         what the guest sees: a room really built and lit
  python genkan-render.py depth work/            how far the eye at the door sees
  python genkan-render.py walk work/ 64 0 31     the frames (from, to), and which thing stands where (for the names)
"""
import bpy, math, random, sys, os
from mathutils import Vector, Matrix, noise
what, W = sys.argv[1], sys.argv[2]
arg = lambda i, d: type(d)(sys.argv[i]) if len(sys.argv) > i else d
FRAMES = 31
EYE = Vector((0, 0, 1.55)); PIVOT = Vector((0, 3.05, .95)); HFOV = math.radians(62)
def srgb(h):
    c = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
def look(p, at):
    return (at - p).to_track_quat('-Z', 'Y').to_matrix()
def eye_at(k):
    """The walk: from the door sideways round the heap, and up a little."""
    a = math.radians(66) * (k ** 1.15); r = 3.05 + .3 * k
    p = Vector((r * math.sin(a), PIVOT.y - r * math.cos(a), 1.55 + .72 * k * k))
    return p, PIVOT + Vector((.42 * k, .1 * k, -.42 * k))
MATS = {}
def mat(color, rough=.6, tex=None, **kw):
    key = (color, rough, tex, tuple(kw.items()))
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(color); b.inputs['Roughness'].default_value = rough
    for k, v in kw.items(): b.inputs[k.replace('_', ' ')].default_value = v
    if tex:
        co = t.nodes.new('ShaderNodeTexCoord'); kind, second, scale = tex
        ramp = t.nodes.new('ShaderNodeMix'); ramp.data_type = 'RGBA'
        ramp.inputs[6].default_value = srgb(color); ramp.inputs[7].default_value = srgb(second)
        if kind == 'stripe' or kind == 'stripez':
            n = t.nodes.new('ShaderNodeTexWave'); n.inputs['Scale'].default_value = scale; n.bands_direction = 'X' if kind == 'stripe' else 'Z'
            s = t.nodes.new('ShaderNodeMath'); s.operation = 'GREATER_THAN'; s.inputs[1].default_value = .5
            t.links.new(n.outputs['Fac'], s.inputs[0]); fac = s.outputs[0]
        elif kind == 'check':
            n = t.nodes.new('ShaderNodeTexChecker'); n.inputs['Scale'].default_value = scale; fac = n.outputs['Fac']
        elif kind == 'dots':
            n = t.nodes.new('ShaderNodeTexVoronoi'); n.inputs['Scale'].default_value = scale; n.inputs['Randomness'].default_value = .25
            s = t.nodes.new('ShaderNodeMath'); s.operation = 'LESS_THAN'; s.inputs[1].default_value = .3
            t.links.new(n.outputs['Distance'], s.inputs[0]); fac = s.outputs[0]
        else:
            n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 5; fac = n.outputs[0]
            if kind == 'wood':
                mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 14, 14); t.links.new(co.outputs['Object'], mp.inputs['Vector']); t.links.new(mp.outputs[0], n.inputs['Vector'])
        if kind != 'wood': t.links.new(co.outputs['UV' if kind in ('stripe', 'check', 'dots') else 'Object'], n.inputs['Vector'])
        t.links.new(fac, ramp.inputs[0]); t.links.new(ramp.outputs[2], b.inputs['Base Color'])
    MATS[key] = m; return m
def add(name, verts, faces, m, uv=None, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    if uv:
        l = me.uv_layers.new()
        for p in me.polygons:
            for li in p.loop_indices: l.data[li].uv = uv[me.loops[li].vertex_index]
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o
def box(name, size, at, m, rot=(0, 0, 0), bevel=.004):
    x, y, z = [s / 2 for s in size]
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    o = add(name, v, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2
    o.location = at; o.rotation_euler = [math.radians(r) for r in rot]; return o
def lathe(name, prof, m, at=(0, 0, 0), n=40, rot=(0, 0, 0)):
    v = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for r, z in prof for i in range(n)]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)]
    f += [tuple(reversed(range(n))), tuple(range((len(prof) - 1) * n, len(prof) * n))]
    o = add(name, v, f, m, smooth=True); o.location = at; o.rotation_euler = [math.radians(r) for r in rot]
    e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = math.radians(50); return o
def rod(name, a, b, r, m, n=16):
    a, b = Vector(a), Vector(b); o = lathe(name, [(r, 0), (r, (b - a).length)], m, a, n)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (b - a).to_track_quat('Z', 'Y'); return o
def ball(name, c, r, m, s=(1, 1, 1), lumps=0, seed=0, seg=48, rot=(0, 0, 0)):
    n, k = seg, seg // 2; v = []; 
    for j in range(k + 1):
        for i in range(n):
            a, b = 2 * math.pi * i / n, math.pi * j / k; d = Vector((math.sin(b) * math.cos(a), math.sin(b) * math.sin(a), math.cos(b)))
            q = 1 + (lumps * (noise.fractal(d * 2.2 + Vector((seed, 0, 0)), 1, 2, 4) + .6 * abs(noise.noise(d * 5 + Vector((0, seed, 0))))) if lumps else 0)
            v.append(tuple(d[t] * r * s[t] * q for t in range(3)))
    o = add(name, v, [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(k) for i in range(n)], m, smooth=True)
    o.location = c; o.rotation_euler = [math.radians(x) for x in rot]; return o

# ---- the room itself: the same in both ----
RX, RY, RZ = 3.3, 5.3, 2.5
def shell():
    wall = mat('#e4d9c0', .95, ('noise', '#d8cbb0', 3)); post = mat('#7a5534', .5, ('wood', '#5d3e25', 2.2))
    g = '#bdb878'; tat = mat('#c9c48a', .75, ('noise', '#b7b274', 40)); heri = mat('#2f4a3b', .8)
    # floor: mats of 0.95 x 1.9, laid in turn
    y = -.6; row = 0
    while y < RY:
        x = -RX - (.95 if row % 2 else 0)
        while x < RX:
            box('床', (1.892, .942, .04), (x + .95, y + .475, -.02), tat, bevel=0)
            for s in (-1, 1): box('床', (1.892, .035, .041), (x + .95, y + .475 + s * .452, -.0195), heri, bevel=0)
            x += 1.9
        y += .95; row += 1
    box('床', (12, 12, .02), (0, 2, -.06), mat('#4c4434', .9), bevel=0)
    # back wall with a window of paper (x -1.75..-0.05), side walls, ceiling
    x0, x1, z0, z1 = -1.62, .02, .62, 1.98
    for a, b, c, d in ((-RX, x0, 0, RZ), (x1, RX, 0, RZ), (x0, x1, 0, z0), (x0, x1, z1, RZ)):
        box('壁', (b - a, .1, d - c), ((a + b) / 2, RY + .05, (c + d) / 2), wall, bevel=0)
    for s in (-1, 1): box('壁', (.1, RY + 2, RZ), (s * (RX + .05), RY / 2 - .5, RZ / 2), wall, bevel=0)
    box('壁', (RX * 2, .1, RZ), (0, -1.25, RZ / 2), wall, bevel=0)
    box('天井', (RX * 2, RY + 2, .06), (0, RY / 2 - .5, RZ + .03), mat('#b99b70', .7, ('wood', '#a5855a', 1.2)), bevel=0)
    for i in range(-3, 4): box('天井', (.04, RY + 2, .04), (i * .92, RY / 2 - .5, RZ - .02), post)
    for x in (-RX + .05, x0 - .05, x1 + .05, RX - .05): box('柱', (.1, .12, RZ), (x, RY - .02, RZ / 2), post, bevel=0)
    for z in (z0 - .03, z1 + .04): box('柱', (x1 - x0, .11, .07), ((x0 + x1) / 2, RY - .02, z), post)
    box('柱', (RX * 2, .05, .09), (0, RY - .07, 2.16), post, bevel=0); box('柱', (RX * 2, .03, .06), (0, RY - .015, .03), post)
    m = bpy.data.materials.new('paper'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = srgb('#fff8e8'); b.inputs['Emission Color'].default_value = srgb('#fff3d8'); b.inputs['Emission Strength'].default_value = .8
    box('窓', (x1 - x0, .01, z1 - z0), ((x0 + x1) / 2, RY + .03, (z0 + z1) / 2), m, bevel=0)
    wd = mat('#a47c4f', .5)
    for i in range(9): box('窓', (.036 if i in (0, 4, 8) else .012, .03, z1 - z0), (x0 + .01 + i * (x1 - x0 - .02) / 8, RY + .01, (z0 + z1) / 2), wd, bevel=0)
    for j in range(6): box('窓', (x1 - x0, .025, .036 if j in (0, 5) else .012), ((x0 + x1) / 2, RY + .012, z0 + .01 + j * (z1 - z0 - .02) / 5), wd, bevel=0)
def light():
    sc = bpy.context.scene; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
    def area(at, to, size, e, col):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = srgb(col)[:3]; l.shape = 'RECTANGLE'; l.size, l.size_y = size
        o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = at; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y'); o.visible_camera = False
    area((-.8, RY - .12, 1.35), (-.5, 1.5, .5), (1.6, 1.3), 52, '#fff4e2')
    area((-2.4, .1, 2.35), (0, 3.4, .3), (1.6, 1.2), 118, '#fdf8f2')
    area((1.6, 2.4, 2.45), (1.2, 3.0, 0), (1.4, 1.4), 44, '#fff0dc')

# ---- what the guest sees ----
def tidy():
    wood = mat('#8a5730', .3, ('wood', '#6e4122', 1.8)); red = mat('#c8372b', .45); white = mat('#f7f2e7', .5); ink = mat('#26262c', .4)
    # table
    box('t', (1.5, .85, .05), (.1, 3.25, .36), wood, bevel=.012)
    for x in (-.55, .75):
        for y in (2.93, 3.57): box('t', (.07, .07, .34), (x, y, .17), wood)
    # kagami-mochi on its stand
    c = (.1, 3.3); hinoki = mat('#e6c48f', .5, ('wood', '#d8b27a', 2))
    box('t', (.3, .3, .02), (*c, .505), hinoki); box('t', (.2, .2, .11), (*c, .44), hinoki)
    box('t', (.25, .25, .003), (*c, .517), white, (0, 0, 45)); box('t', (.23, .23, .004), (*c, .52), red, (0, 0, 45))
    ball('t', (*c, .565), .118, white, (1, 1, .42)); ball('t', (*c, .645), .086, white, (1, 1, .43))
    ball('t', (*c, .715), .045, mat('#f07d12', .4), (1, 1, .88)); box('t', (.05, .022, .003), (c[0] + .02, c[1], .762), mat('#3c7a3a', .4), (0, -20, 30))
    for x, y in ((-.38, 3.05), (.56, 3.08)):
        lathe('t', [(.036, .387), (.05, .41), (.052, .455), (.046, .455), (.04, .415)], mat('#35566e', .25), (x, y, 0)); lathe('t', [(.066, .385), (.07, .392)], wood, (x, y, 0))
    # cushions
    for x, y, r in ((-.42, 2.62, 3), (.62, 2.62, -4), (-1.02, 3.3, 88)):
        o = box('t', (.56, .56, .075), (x, y, .045), mat('#8e2f3a', .85), (0, 0, r), .034); ball('t', (x, y, .083), .012, white)
    # chest, vase with pine and red berries
    ch = mat('#5a3420', .35, ('wood', '#43240f', 1.6))
    box('t', (.95, .42, .8), (-2.05, 4.98, .4), ch, bevel=.008)
    for z in (.16, .4, .64):
        box('t', (.89, .02, .215), (-2.05, 4.765, z), ch, bevel=.006)
        for x in (-2.28, -1.82): box('t', (.1, .02, .016), (x, 4.748, z), ink)
    lathe('t', [(.06, .8), (.1, .87), (.105, .95), (.05, 1.06), (.045, 1.1), (.055, 1.11)], mat('#3f6f7d', .2), (-2.2, 4.95, 0))
    random.seed(4); pine = mat('#2c5b38', .6); tw = mat('#5a4030', .8)
    for a, l in ((-28, .5), (8, .62), (36, .46)):
        d = Vector((math.sin(math.radians(a)), -.12, math.cos(math.radians(a)))); s = Vector((-2.2, 4.95, 1.08)); rod('t', s, s + d * l, .006, tw, 8)
        for q in range(9 if a != 36 else 0):
            p = s + d * l * (.42 + .07 * q)
            for n in range(12): rod('t', p, p + (d * .7 + Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-.3, .8)))).normalized() * .09, .0016, pine, 4)
        if a == 36:
            for n in range(26): ball('t', s + d * l * random.uniform(.55, 1) + Vector((random.uniform(-.06, .06), random.uniform(-.06, .06), random.uniform(-.06, .06))), .013, red, seg=12)
    box('t', (.24, .16, .14), (-1.8, 4.95, .87), mat('#d8b27a', .5, ('wood', '#c49a5e', 2)))
    # scroll
    box('t', (.56, .012, 1.42), (.72, RY - .06, 1.32), mat('#3e5a4c', .8), bevel=0); box('t', (.44, .012, .98), (.72, RY - .067, 1.34), mat('#f3ead3', .9), bevel=0)
    lathe('t', [(.1, 0), (.1, .003)], red, (.8, RY - .074, 1.62), 48, (90, 0, 0))
    y = RY - .0755; add('t', [(.53, y, 1.12), (.71, y, 1.42), (.755, y, 1.42), (.91, y, 1.12)], [(0, 1, 2, 3)], mat('#35566e', .9)); y -= .001
    add('t', [(.638, y, 1.3), (.71, y, 1.42), (.755, y, 1.42), (.817, y, 1.3), (.78, y, 1.335), (.75, y, 1.3), (.72, y, 1.34), (.68, y, 1.3)], [(0, 1, 2, 3, 4, 5, 6, 7)], white)
    for z in (.6, 2.04): rod('t', (.42 if z < 1 else .44, RY - .06, z), (1.02 if z < 1 else 1.0, RY - .06, z), .014, ink)
    # shelf with books in order
    x0, x1 = 1.4, 2.7; 
    for x in (x0, x1): box('t', (.03, .3, 1.5), (x, 5.12, .75), wood)
    for z in (.03, .39, .75, 1.11, 1.485): box('t', (x1 - x0, .3, .025), ((x0 + x1) / 2, 5.12, z), wood)
    pal = ['#8e2f3a', '#c8372b', '#dd8b3c', '#e6c363', '#8fa35b', '#3f7a5a', '#3f6f7d', '#35506e', '#4d4268']
    for r, z in enumerate((.045, .405, .765)):
        x = x0 + .025; i = 0
        while x < x1 - .06:
            w = random.uniform(.024, .042); box('t', (w - .002, .2, .255), (x + w / 2, 5.09, z + .128), mat(pal[min(8, int((x - x0) / (x1 - x0) * 9))], .6), bevel=.002); x += w
    for i, x in enumerate((1.6, 1.88)): ball('t', (x, 5.08, 1.2), .075, mat(('#c8372b', '#f7f2e7')[i], .3), (1, 1, 1.05)); ball('t', (x, 5.015, 1.215), .045, white, (1, .4, .9))
    lathe('t', [(.075, 1.125), (.085, 1.16), (.03, 1.3), (.03, 1.36)], mat('#e6c363', .3), (2.4, 5.08, 0))
    # paper lamp
    box('t', (.24, .24, .5), (1.12, 4.95, .3), LAMP()); 
    for x in (-.12, .12):
        for y in (-.12, .12): box('t', (.018, .018, .58), (1.12 + x, 4.95 + y, .29), ink)
def LAMP():
    m = bpy.data.materials.new('lamp'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = srgb('#ffe6b8'); b.inputs['Emission Color'].default_value = srgb('#ffcf87'); b.inputs['Emission Strength'].default_value = 1.1; return m

# ---- what is there ----
def heap():
    random.seed(11); R = random.uniform; card = [mat('#b98a56', .85, ('noise', '#a97a48', 6)), mat('#c79a66', .85, ('noise', '#b58753', 5)), mat('#a87b4a', .85, ('noise', '#96693b', 6))]
    fixed, loose, cloth = [], [], []
    def carton(size, at, rot=0, open_=False, name='去年の段ボール'):
        m = random.choice(card); o = box(name, size, (at[0], at[1], at[2] + size[2] / 2), m, (0, 0, rot), .006); fixed.append(o)
        a = math.radians(rot); 
        t = box(name, (size[0] * 1.004, .05, .002), (at[0], at[1], at[2] + size[2] + .001), mat('#dcc08c', .35), (0, 0, rot), 0); t2 = box(name, (.05, size[1] * .0 + .001, .16), (at[0], at[1], at[2]), m, bevel=0); bpy.data.objects.remove(t2)
        if open_:
            for s, tilt in ((-1, 38), (1, -25)):
                f = box(name, (size[0], size[1] * .48, .005), (0, 0, 0), m, bevel=0); f.matrix_world = Matrix.Translation((at[0], at[1], at[2] + size[2])) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((0, s * size[1] / 2, 0)) @ Matrix.Rotation(math.radians(tilt), 4, 'X') @ Matrix.Translation((0, s * size[1] * .24, 0))
        return o
    # the wall of cartons, higher to the back
    for s, at, r, op in (((.62, .45, .45), (-1.25, 3.9, 0), 8, 0), ((.55, .42, .4), (-1.2, 3.92, .45), -11, 0), ((.42, .36, .34), (-1.3, 3.85, .85), 16, 1), ((.6, .5, .5), (-.45, 4.1, 0), -4, 0), ((.5, .42, .42), (-.4, 4.08, .5), 13, 0), ((.44, .36, .3), (-.48, 4.1, .92), -8, 1),
                         ((.7, .5, .42), (.45, 4.2, 0), 5, 0), ((.6, .45, .46), (.5, 4.2, .42), -7, 0), ((.36, .36, .36), (.42, 4.16, .88), 24, 0), ((.55, .45, .52), (1.35, 4.0, 0), 12, 0), ((.46, .4, .4), (1.32, 4.02, .52), -14, 0), ((.38, .3, .26), (1.4, 4.0, .92), 6, 1),
                         ((.5, .4, .36), (-.95, 2.6, 0), 21, 1), ((.42, .34, .3), (.98, 2.45, 0), -17, 0), ((.36, .3, .24), (.96, 2.47, .3), 9, 0)): carton(s, at, r, op)
    # chair with too much on it
    ch = mat('#d9a05b', .45, ('wood', '#c4873f', 1.8)); X, Y = -.15, 2.95
    P = [box('服をかけるだけのいす', s, (X + a[0], Y + a[1], a[2]), ch) for s, a in (((.42, .42, .03), (0, 0, .45)), ((.035, .035, .45), (-.19, -.19, .225)), ((.035, .035, .45), (.19, -.19, .225)), ((.035, .035, .92), (-.19, .19, .46)), ((.035, .035, .92), (.19, .19, .46)), ((.4, .02, .09), (0, .19, .87)), ((.4, .02, .06), (0, .19, .7)))]; fixed += P
    # stepladder, wide open, near the door
    al = mat('#c9ced2', .3, Metallic=1.0); X, Y = .62, 1.92
    for s in (-1, 1):
        fixed.append(rod('出しっぱなしの脚立', (X - .2 * s, Y - .3, 0), (X - .15 * s, Y, 1.25), .016, al)); fixed.append(rod('出しっぱなしの脚立', (X - .2 * s, Y + .3, 0), (X - .15 * s, Y, 1.25), .016, al))
    for i in range(4):
        z = .28 + i * .27; w = .2 - .05 * z / 1.25; fixed.append(box('出しっぱなしの脚立', (w * 2, .07, .02), (X, Y - .3 * (1 - z / 1.25), z), al))
    fixed.append(box('出しっぱなしの脚立', (.34, .12, .025), (X, Y, 1.26), mat('#d23a2a', .4)))
    # fan, still out in winter
    fw = mat('#eef2f4', .3); fb = mat('#5aa7c8', .15, Transmission_Weight=.0, Alpha=.9); X, Y = -.98, 3.25
    fixed.append(lathe('冬なのに出ている扇風機', [(.17, 0), (.17, .02), (.1, .05), (.02, .07), (.016, .82)], fw, (X, Y, 0))); H = Vector((X, Y, 1.02))
    fixed.append(ball('冬なのに出ている扇風機', H + Vector((.05, .02, 0)), .075, fw, (1.3, 1, 1)))
    F = Matrix.Translation(H) @ Matrix.Rotation(math.radians(-35), 4, 'Z') @ Matrix.Rotation(math.radians(100), 4, 'X')
    for i in range(44):
        a = 2 * math.pi * i / 44; prev = None
        for r, z in ((.03, .1), (.12, .1), (.19, .06), (.205, 0), (.19, -.05), (.03, -.07)):
            p = F @ Vector((r * math.cos(a), r * math.sin(a), z));
            if prev: rod('冬なのに出ている扇風機', prev, p, .0017, fw, 5)
            prev = p
    for i in range(4):
        a = i * math.pi / 2; v = [F @ Vector((r * math.cos(a + q), r * math.sin(a + q), h)) for r, q, h in ((.03, -.3, .0), (.17, -.35, -.02), (.18, .0, 0), (.17, .45, .03), (.03, .5, .02))]; add('冬なのに出ている扇風機', v, [(0, 1, 2, 3, 4)], fb)
    # hanging rail
    bl = mat('#2c2f36', .4)
    for x in (-1.75, -.65): fixed.append(rod('室内の物干し', (x, 4.62, 0), (x, 4.62, 1.72), .014, bl)); fixed.append(rod('室内の物干し', (x, 4.4, .02), (x, 4.84, .02), .014, bl))
    rod('室内の物干し', (-1.8, 4.62, 1.72), (-.6, 4.62, 1.72), .013, bl)
    # Christmas tree, on the 28th
    X, Y = 1.62, 3.15; g = mat('#2f7a48', .7); fixed.append(lathe('まだあるクリスマスツリー', [(.12, 0), (.14, .16)], mat('#c8372b', .5), (X, Y, 0))); rod('まだあるクリスマスツリー', (X, Y, .1), (X, Y, 1.32), .014, mat('#5a4030', .8)); fixed.append(lathe('まだあるクリスマスツリー', [(.36, .24), (.02, 1.34)], g, (X, Y, 0))); fixed[-1].hide_render = True
    for i in range(640):
        t = R(0, 1) ** .8; z = 1.3 - t * 1.06; a = i * 2.39996; r = .05 + .34 * t; p = Vector((X, Y, z)); q = p + Vector((r * math.cos(a), r * math.sin(a), -.08 * t)); 
        d = (q - p); s = Vector((-math.sin(a), math.cos(a), 0)) * .035; up = Vector((0, 0, .02)); add('まだあるクリスマスツリー', [p, q - d * .25 - s, q, q - d * .25 + s, q - d * .3 + up], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], g)
    for i in range(26):
        t = R(.12, 1); a = R(0, 6.28); r = .07 + .33 * t; ball('まだあるクリスマスツリー', (X + r * math.cos(a), Y + r * math.sin(a), 1.22 - t * 1.02), .032, mat(('#d23a2a', '#ffcb14', '#3a72c4', '#e8e8ec')[i % 4], .15, Metallic=.6), seg=20)
    st = []; 
    for i in range(10): a = math.pi / 2 + i * math.pi / 5; rr = .095 if i % 2 == 0 else .042; st.append((X + rr * math.cos(a) * .8, Y - rr * math.cos(a) * .6, 1.4 + rr * math.sin(a)))
    add('まだあるクリスマスツリー', st, [tuple(range(10))], mat('#ffcb14', .25, Metallic=.7))
    # bin bags
    for x, y, z, r, c, s in ((-1.55, 2.95, .22, .3, '#dfe6e8', 1), (.55, 3.3, .2, .27, '#e9eef0', 5), (.15, 2.3, .17, .23, '#cfdfe6', 9), (-.55, 3.55, .2, .25, '#d9e4ea', 21), (1.0, 3.45, .22, .27, '#e2ebe6', 30)):
        o = ball('出しわすれたごみ', (x, y, z), r, mat(c, .22), (1, .95, .78), .2, s, 96); fixed.append(o); lathe('出しわすれたごみ', [(.03, 0), (.018, .03), (.05, .1), (.075, .13)], mat(c, .22), (x + .01, y, z + r * .78), 14)
    # rolled futon, and the bear
    fu = mat('#5c7fb8', .9, ('stripez', '#e9e4d6', 5)); fixed.append(ball('たたんだつもりの ふとん', (-1.62, 3.45, .62), .34, fu, (1.1, 1.15, .5), .16, 3, 80)); fixed.append(ball('たたんだつもりの ふとん', (-1.6, 3.42, .9), .3, mat('#e08a9a', .9, ('stripez', '#f5ded9', 6)), (1.1, 1.1, .48), .18, 8, 80))
    br = mat('#a8703c', .95); X, Y, Z = .5, 4.12, 1.26
    for c, r, s in (((0, 0, .17), .18, (1, .85, 1.05)), ((0, -.03, .45), .145, (1.05, .95, .95)), ((-.115, -.01, .57), .055, (1, .6, 1)), ((.115, -.01, .57), .055, (1, .6, 1)), ((-.19, -.1, .2), .065, (.9, 1.6, .9)), ((.19, -.1, .2), .065, (.9, 1.6, .9)), ((-.12, -.22, .06), .075, (.9, 1.5, .9)), ((.12, -.22, .06), .075, (.9, 1.5, .9))): fixed.append(ball('くじで当たった くま', (X + c[0], Y + c[1], Z + c[2]), r, br, s, .03, r * 90, 40))
    ball('くじで当たった くま', (X, Y - .16, Z + .42), .06, mat('#ecd2a4', .9), (1.1, .7, .8), seg=24)
    for s in (-.05, .05): ball('くじで当たった くま', (X + s, Y - .16, Z + .49), .014, bl, seg=12)
    ball('くじで当たった くま', (X, Y - .205, Z + .44), .018, bl, (1.2, .7, .8), seg=12)
    # skis against the boxes, the vacuum cleaner that was fetched and not used
    for i, dx in enumerate((0, .09)): box('1回だけ すべったスキー', (.075, .012, 1.65), (1.02 + dx, 3.72, .84), mat('#f2a51a', .3, ('stripez', '#b3264a', 1.3)), (-9, 4 - i * 5, 0), .005)
    v = mat('#d23a2a', .25); X, Y = .1, 1.95; fixed.append(ball('出しただけの そうじき', (X, Y, .13), .15, v, (.85, 1.25, .8))); [fixed.append(lathe('出しただけの そうじき', [(.09, -.03), (.09, .03)], bl, (X + s * .13, Y + .06, .09), 24, (0, 90, 0))) for s in (-1, 1)]
    prev = None
    for i in range(40): 
        t = i / 39; p = Vector((X + .02 + .34 * math.sin(t * 3.6) - t * .55, Y - .1 - .2 * math.sin(t * 5), .2 + .34 * math.sin(t * math.pi) * (1 - t * .3) - t * .1)); 
        if prev: rod('出しただけの そうじき', prev, p, .019, mat('#3a3d44', .5), 10)
        prev = p
    fixed.append(rod('出しただけの そうじき', prev, prev + Vector((-.32, .22, -.02)), .016, al)); box('出しただけの そうじき', (.26, .1, .05), prev + Vector((-.36, .25, -.055)), bl, (0, 0, -34), .012)
    # loose things that fall
    pal = ['#c8372b', '#2e6fb0', '#e6b93a', '#3f8a5a', '#f1eee4', '#7a4a86', '#e27c3a', '#35506e', '#d86a8c']
    for i in range(64): loose.append(box('読みかけの本', (R(.12, .18), R(.17, .25), R(.014, .045)), (R(-1.4, 1.5), R(2.2, 3.9), 1.5 + i * .05), mat(pal[i % 9], .55), (R(-30, 30), R(-30, 30), R(0, 180)), .002))
    for i in range(34): loose.append(lathe('飲みおわった かん', [(.026, 0), (.032, .006), (.032, .112), (.027, .12)], mat(pal[(i * 4) % 9], .25, Metallic=.6), (R(-1.4, 1.6), R(1.9, 3.7), 1.7 + i * .06), 24, (R(0, 180), R(0, 90), 0)))
    for i in range(18): loose.append(lathe('洗って出す つもりのペットボトル', [(.03, 0), (.034, .01), (.034, .15), (.014, .2), (.014, .225)], mat(('#9fd3e6', '#bfe3c0', '#e8d9a0')[i % 3], .1, Alpha=.85), (R(-1.3, 1.6), R(1.9, 3.8), 1.9 + i * .08), 20, (R(0, 180), R(0, 90), 0)))
    for i in range(16): loose.append(box('ティッシュの箱', (.115, .23, .05), (R(-1.3, 1.5), R(2.1, 3.8), 2.2 + i * .1), mat(pal[(i * 2 + 1) % 9], .6, ('dots', '#ffffff', 5)), (R(0, 60), R(0, 60), R(0, 180)), .002))
    for i in range(12): loose.append(ball('みかん', (R(-1.2, 1.4), R(2.0, 3.4), 2 + i * .1), .036, mat('#f07d12', .4), (1, 1, .85), seg=20))
    # cloths
    kinds = [('#d23a2a', ('stripe', '#ffffff', 2)), ('#2e6fb0', None), ('#ffcb14', None), ('#f7f2e7', ('stripe', '#26262c', 3)), ('#3f8a5a', ('check', '#f1eee4', 10)), ('#e08a9a', ('dots', '#ffffff', 9)), ('#7a4a86', None), ('#e27c3a', ('check', '#7a2f1c', 8)), ('#9ac8d8', ('dots', '#d23a2a', 8)), ('#f1eee4', ('stripe', '#2e6fb0', 4)), ('#35506e', ('check', '#c8372b', 7)), ('#c9d86a', None)]
    spots = [(-1.2, 3.9, 1.5), (-.15, 3.0, 1.25), (.5, 4.0, 2.1), (1.3, 4.0, 1.5), (-.9, 2.6, .8), (.95, 2.5, .95), (.62, 1.95, 1.55), (-1.55, 2.95, .85), (.3, 3.3, .9), (-.1, 3.1, 1.45), (-.4, 4.1, 1.5)]
    for i, (x, y, z) in enumerate(spots):
        n = 40; w, h = R(.62, .85), R(.62, .85); m = mat(kinds[i][0], .9, kinds[i][1])
        o = add('ぬいだ服', [((a / n - .5) * w, (b / n - .5) * h, .03 * math.sin(a * .5 + i) * math.cos(b * .4)) for b in range(n + 1) for a in range(n + 1)], [(b * (n + 1) + a, b * (n + 1) + a + 1, (b + 1) * (n + 1) + a + 1, (b + 1) * (n + 1) + a) for b in range(n) for a in range(n)], m, {b * (n + 1) + a: (a / n, b / n) for b in range(n + 1) for a in range(n + 1)}, True)
        o.location = (x, y, z); o.rotation_euler = (R(-.3, .3), R(-.3, .3), R(0, 3)); cloth.append(o)
    # shirts on the rail: hung by their upper edge
    for i in range(7):
        x = -1.62 + i * .155; n = 26; m = mat(('#f1eee4', '#2e6fb0', '#d23a2a', '#26262c', '#ffcb14', '#9ac8d8', '#3f8a5a')[i], .9, (('stripe', '#c8372b', 4), None, ('check', '#f1eee4', 9), None, None, ('dots', '#ffffff', 9), ('stripe', '#f1eee4', 3))[i])
        v, u = [], {}
        for b in range(n + 1):
            for a in range(n + 1):
                s, t = a / n - .5, b / n; w = .5 if t > .72 else .34; v.append((x + .02 * math.sin(s * 14 + i + t * 2) * (1 - t * .4), 4.62 + s * w * (1 - .55 * max(0, t - .8) / .2), .98 + t * .7 - abs(s) * .1)); u[len(v) - 1] = (a / n, t)
        add('ほしたままの シャツ', v, [(b * (n + 1) + a, b * (n + 1) + a + 1, (b + 1) * (n + 1) + a + 1, (b + 1) * (n + 1) + a) for b in range(n) for a in range(n)], m, u, True)
    # the tortoise sits behind the cartons: nobody sees it from the door
    fixed.append(tortoise(Vector((1.0, 2.8, 0))))
    fall(fixed, loose, cloth)
def tortoise(at):
    sh, sk, bl = mat('#5f7d3a', .5, ('noise', '#8aa04e', 9)), mat('#d3cc84', .6), mat('#26262c', .3); n = 'カメ（部長）。ずっと ここにいました'
    o = ball(n, at + Vector((0, 0, .12)), .15, sh, (1.15, 1, .76)); lathe(n, [(.15, .06), (.168, .08), (.15, .1)], sk, at, 40)
    h = at + Vector((.2, -.03, .17)); ball(n, h, .058, sk, (1.1, 1, .95)); rod(n, at + Vector((.1, -.04, .1)), h, .036, sk)
    for q in (-.032, .036): ball(n, h + Vector((.045 + q * .35, -.03 + q, .018)), .0095, bl, seg=12)
    for x, y in ((.12, -.11), (.13, .1), (-.12, -.1), (-.12, .1)): ball(n, at + Vector((x, y, .035)), .045, sk, (1.2, 1, .8), seg=20)
    return o
def fall(fixed, loose, cloth):
    sc = bpy.context.scene; sc.frame_start, sc.frame_end = 1, 210; bpy.ops.rigidbody.world_add(); sc.rigidbody_world.point_cache.frame_end = 210; sc.rigidbody_world.substeps_per_frame = 12
    guard = [box('guard', s, a, mat('#ffffff'), bevel=0) for s, a in (((.1, 6, 6), (-2.0, 3, 3)), ((.1, 6, 6), (2.1, 3, 3)), ((6, .1, 6), (0, 1.55, 3)), ((6, .1, 6), (0, 4.75, 3)))]
    floors = [o for o in sc.objects if o.name.startswith('床') and o.dimensions.x > 5]; base = box('guard', (12, 12, .5), (0, 2, -.25), mat('#ffffff'), bevel=0); guard.append(base)
    def body(o, kind, shape):
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.rigidbody.object_add(type=kind); o.rigid_body.collision_shape = shape; o.rigid_body.friction = .7; o.rigid_body.use_margin = True; o.rigid_body.collision_margin = .001; o.select_set(False)
    bpy.ops.object.select_all(action='DESELECT')
    for o in guard: body(o, 'PASSIVE', 'BOX')
    for o in fixed: body(o, 'PASSIVE', 'CONVEX_HULL')
    for o in loose: body(o, 'ACTIVE', 'CONVEX_HULL'); o.rigid_body.mass = .3; o.rigid_body.angular_damping = .4; o.rigid_body.linear_damping = .1
    for f in range(1, 211): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); mw = {o: o.evaluated_get(dg).matrix_world.copy() for o in loose}
    bpy.ops.rigidbody.world_remove()
    for o, m in mw.items(): o.matrix_world = m
    sc.frame_set(1)
    for o in fixed + loose + [base]: c = o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = .008; o.collision.cloth_friction = 15
    for o in cloth:
        c = o.modifiers.new('cl', 'CLOTH'); s = c.settings; s.quality = 6; s.mass = .25; s.bending_stiffness = .2; s.tension_stiffness = 12; s.compression_stiffness = 12; c.collision_settings.distance_min = .007; c.collision_settings.use_self_collision = True; c.collision_settings.self_distance_min = .006; c.point_cache.frame_end = 75
    for f in range(1, 76): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    for o in cloth:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
        so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .005; o.modifiers.new('ss', 'SUBSURF').render_levels = 1
    for o in fixed + loose:
        for m in [m for m in o.modifiers if m.type == 'COLLISION']: o.modifiers.remove(m)
    for o in guard: bpy.data.objects.remove(o)
    sc.frame_set(1)

def paint(tidy_png, depth_exr):
    """Every surface: where the eye at the door reaches it, the picture of the tidy room; elsewhere its own colour."""
    img = bpy.data.images.load(os.path.abspath(tidy_png)); dep = bpy.data.images.load(os.path.abspath(depth_exr)); dep.colorspace_settings.name = 'Non-Color'
    M = look(*eye_at(0)[:1], eye_at(0)[1]); ax = [M.col[0], M.col[1], -M.col[2]]; T = math.tan(HFOV / 2)
    g = bpy.data.node_groups.new('paint', 'ShaderNodeTree'); s = g.interface
    s.new_socket('own', in_out='INPUT', socket_type='NodeSocketShader'); s.new_socket('out', in_out='OUTPUT', socket_type='NodeSocketShader')
    N = g.nodes; L = g.links.new; gi, go = N.new('NodeGroupInput'), N.new('NodeGroupOutput'); geo = N.new('ShaderNodeNewGeometry')
    def vm(op, a, b=None):
        n = N.new('ShaderNodeVectorMath'); n.operation = op; L(a, n.inputs[0]); 
        if b is not None: n.inputs[1].default_value = b
        return n.outputs['Value' if op in ('DOT_PRODUCT', 'LENGTH') else 'Vector']
    def ma(op, a, b=None):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, x in enumerate((a, b)):
            if x is None: continue
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: L(x, n.inputs[i])
        return n.outputs[0]
    d = vm('SUBTRACT', geo.outputs['Position'], EYE); dist = vm('LENGTH', d); x, y, z = (vm('DOT_PRODUCT', d, a) for a in ax)
    u = ma('ADD', ma('DIVIDE', ma('DIVIDE', x, z), 2 * T), .5); v = ma('ADD', ma('DIVIDE', ma('DIVIDE', y, z), 2 * T * .75), .5)
    co = N.new('ShaderNodeCombineXYZ'); L(u, co.inputs[0]); L(v, co.inputs[1])
    ti = N.new('ShaderNodeTexImage'); ti.image = img; ti.extension = 'EXTEND'; L(co.outputs[0], ti.inputs[0])
    td = N.new('ShaderNodeTexImage'); td.image = dep; td.interpolation = 'Closest'; td.extension = 'CLIP'; L(co.outputs[0], td.inputs[0])
    sep = N.new('ShaderNodeSeparateColor'); L(td.outputs[0], sep.inputs[0])
    near = ma('LESS_THAN', dist, ma('ADD', ma('MULTIPLY', sep.outputs[0], 1.004), .012)); front = ma('GREATER_THAN', z, .05); on = ma('MULTIPLY', near, front)
    em = N.new('ShaderNodeEmission'); L(ti.outputs[0], em.inputs[0]); mix = N.new('ShaderNodeMixShader'); L(on, mix.inputs[0]); L(gi.outputs[0], mix.inputs[1]); L(em.outputs[0], mix.inputs[2]); L(mix.outputs[0], go.inputs[0])
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        t = m.node_tree; o = next((n for n in t.nodes if n.type == 'OUTPUT_MATERIAL'), None)
        if not o or not o.inputs[0].links: continue
        src = o.inputs[0].links[0].from_socket; n = t.nodes.new('ShaderNodeGroup'); n.node_tree = g; t.links.new(src, n.inputs[0]); t.links.new(n.outputs[0], o.inputs[0])
def camera(k):
    sc = bpy.context.scene; c = sc.camera
    if not c: c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(c); sc.camera = c; c.data.angle = HFOV; c.data.clip_start = .01
    p, at = eye_at(k); c.matrix_world = Matrix.Translation(p) @ look(p, at).to_4x4()
def setup(spp, w):
    sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = spp > 1; sc.cycles.max_bounces = 5; sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 2; sc.cycles.use_adaptive_sampling = spp > 1; sc.cycles.adaptive_threshold = .03
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, w * 3 // 4, 100; sc.view_settings.view_transform = 'Standard'; r.use_persistent_data = True; r.image_settings.file_format = 'PNG'
def data(path, w, thing=False):
    """Exact numbers of one view, as light: how far from the eye at the door (or, for `thing`, which thing)."""
    sc = bpy.context.scene; setup(1, w); sc.cycles.pixel_filter_type = 'BOX'; sc.cycles.filter_width = .01; sc.cycles.max_bounces = 0
    m = bpy.data.materials.new('data'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], o.inputs[0])
    if thing: n = t.nodes.new('ShaderNodeObjectInfo'); t.links.new(n.outputs['Object Index'], e.inputs['Strength'])
    else:
        n = t.nodes.new('ShaderNodeNewGeometry'); d = t.nodes.new('ShaderNodeVectorMath'); d.operation = 'DISTANCE'; d.inputs[1].default_value = EYE
        t.links.new(n.outputs['Position'], d.inputs[0]); t.links.new(d.outputs['Value'], e.inputs['Strength'])
    e.inputs[0].default_value = (1, 1, 1, 1); sc.view_layers[0].material_override = m
    i = sc.render.image_settings; i.file_format = 'OPEN_EXR'; i.color_depth = '32'; sc.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)
    sc.view_layers[0].material_override = None

if __name__ == '__main__':
    if what in ('build', 'tidy'):
        bpy.ops.wm.read_factory_settings(use_empty=True); shell(); light()
    if what == 'build':
        heap(); names = []
        for o in bpy.context.scene.objects:
            n = o.name.split('.')[0]
            if o.type != 'MESH': continue
            if n not in names: names.append(n)
            o.pass_index = names.index(n)
        open(f'{W}/names.json', 'w').write(__import__('json').dumps(names, ensure_ascii=False)); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(f'{W}/heap.blend'), compress=True)
    if what == 'tidy': tidy(); camera(0); setup(arg(3, 64), arg(4, 1920)); bpy.context.scene.render.filepath = os.path.abspath(f'{W}/tidy.png'); bpy.ops.render.render(write_still=True)
    if what in ('depth', 'walk', 'things', 'raw'): bpy.ops.wm.open_mainfile(filepath=os.path.abspath(f'{W}/heap.blend')); camera(0)
    if what == 'depth': data(f'{W}/depth.exr', 3200)
    if what == 'things':
        for f in range(FRAMES): camera(f / (FRAMES - 1)); data(f'{W}/thing-{f:02d}.exr', 160, True)
    if what in ('walk', 'raw'):
        if what == 'walk': paint(f'{W}/tidy.png', f'{W}/depth.exr')
        setup(arg(3, 32), arg(6, 960)); 
        for f in (range(arg(4, 0), arg(5, FRAMES)) if '-' not in arg(7, '') else [int(x) for x in arg(7, '').split('-') if x]):
            camera(f / (FRAMES - 1)); bpy.context.scene.render.filepath = os.path.abspath(f'{W}/{what}-{f:02d}.png'); bpy.ops.render.render(write_still=True)
