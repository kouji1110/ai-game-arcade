"""One picture for `/tools/tatsu/`: the thing as it has to be drawn flat on a phone to stand up for an eye at `deg`, `dist` mm."""
import bpy, math, sys, random
from mathutils import Vector, noise
item, deg, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
spp = int(sys.argv[4]) if len(sys.argv) > 4 else 64
scale = float(sys.argv[5]) if len(sys.argv) > 5 else 0.5
DIST = 450.0
W, Y0, Y1, PX = 76.0, -45.0, 125.0, 12
U = 0.1  # 1 unit = 10 mm
def srgb(h):
    c = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def mat(name, color='#ffffff', rough=.5, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(color); b.inputs['Roughness'].default_value = rough
    for k, v in kw.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m
def bump(m, scale, strength, dist=.02, detail=3, voronoi=False):
    t = m.node_tree; b = t.nodes['Principled BSDF']
    n = t.nodes.new('ShaderNodeTexVoronoi' if voronoi else 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale
    if not voronoi: n.inputs['Detail'].default_value = detail
    co = t.nodes.new('ShaderNodeTexCoord'); t.links.new(co.outputs['Object'], n.inputs['Vector'])
    bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = strength; bu.inputs['Distance'].default_value = dist
    t.links.new(n.outputs[0], bu.inputs['Height']); t.links.new(bu.outputs[0], b.inputs['Normal'])
def obj(name, verts, faces, m, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(c * U for c in v) for v in verts], [], faces); me.update()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o
def lathe(name, prof, m, n=128, at=(0, 0, 0), warp=None):
    """prof: (r, z) from the axis to the axis; warp(angle, r, z) -> (r, z)"""
    v, f = [], []
    for r, z in prof:
        for i in range(n):
            a = 2 * math.pi * i / n; rr, zz = warp(a, r, z) if warp else (r, z)
            v.append((at[0] + rr * math.cos(a), at[1] + rr * math.sin(a), at[2] + zz))
    for j in range(len(prof) - 1):
        for i in range(n):
            k = (i + 1) % n; f.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    o = obj(name, v, f, m)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    return o
def ball(name, c, r, m, sub=5, stretch=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, location=[x * U for x in c], rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = [r * U * s for s in stretch]; o.data.materials.append(m)
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o
def ground(color, hole=None):
    m = mat('ground', color, .9); m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
    S = 900
    if not hole: return obj('ground', [(-S, -S, 0), (S, -S, 0), (S, S, 0), (-S, S, 0)], [(0, 1, 2, 3)], m, False)
    x0, x1, y0, y1 = hole
    v = [(-S, -S, 0), (S, -S, 0), (S, S, 0), (-S, S, 0), (x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)]
    return obj('ground', v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, False)
sun_el, sun_az, sun_soft, sun_e, sky = 50, 125, 7, 2.6, .55
def fillet(pts, n=8):
    """A rounded polyline: pts (r, z, radius)"""
    out = []
    for i, p in enumerate(pts):
        if i in (0, len(pts) - 1) or p[2] == 0: out.append((p[0], p[1])); continue
        a, b, c = Vector(pts[i-1][:2]), Vector(p[:2]), Vector(pts[i+1][:2])
        u, w = (a - b).normalized(), (c - b).normalized(); q = min(p[2], (a-b).length * .49, (c-b).length * .49)
        s, e = b + u * q, b + w * q
        for k in range(n + 1):
            t = k / n; r = s * (1-t)**2 + b * 2*t*(1-t) + e * t*t; out.append((r.x, r.y))
    return out

if item == 'cup':
    ground('#f1f0ec'); sun_soft = 4; sun_el = 48
    g = mat('glass', '#ffffff', 0, Transmission_Weight=1, IOR=1.46)
    w = mat('water', '#f2fbff', 0, Transmission_Weight=1, IOR=1.33)
    R = lambda z: 15.5 + z * .085           # outer wall
    T = 1.5
    lathe('glass', fillet([(0, .4, 0), (13, .4, 1), (R(0), 0.0, 1.6), (R(46), 46, .7), (R(46) - T, 46, .7), (R(6) - T, 6, 3.5), (0, 5.4, 0)]), g)
    L = 39.0
    lathe('water', fillet([(0, 5.42, 0), (R(6) - T + .06, 6.02, 3.5), (R(L) - T + .06, L + .9, .2), (R(L) - T - .9, L + .1, .8), (R(L) - T - 3.5, L, 1), (0, L, 0)]), w)
elif item == 'mochi':
    ground('#c9412e'); sun_el = 52
    m = mat('mochi', '#fbf7ee', .55, Subsurface_Weight=.35, Subsurface_Scale=.25); m.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value = (1, .8, .6)
    bump(m, 1.2, .25, .05)
    def bun(r, h, z, seed, sag=.0):
        prof = [(0, 0)] + [(r * math.copysign(abs(math.cos(t)) ** .62, math.cos(t)), h * (.44 + (.56 if t > 0 else .44) * math.copysign(abs(math.sin(t)) ** .8, math.sin(t)))) for t in [(-.5 + k / 60) * math.pi for k in range(1, 60)]] + [(0, h)]
        def warp(a, rr, zz):
            d = noise.noise(Vector((math.cos(a) * .9 + seed, math.sin(a) * .9, zz * .03))) * .045
            return rr * (1 + d), zz - sag * max(0, 1 - (rr / (r * .8)) ** 2)
        lathe('bun', prof, m, 160, (0, 0, z), warp)
    p = mat('paper', '#fffdf6', .8)
    q = 22.5
    o = obj('paper', [(-q, -q, .25), (q, -q, .25), (q, q, .25), (-q, q, .25)], [(0, 1, 2, 3)], p, False); o.rotation_euler = (0, 0, math.radians(45)); o.scale = (.92, .92, 1)
    bun(21, 16, .3, 3.1, 1.2); bun(15.2, 12.4, 14.8, 8.7, 1.4)
    k = mat('mikan', '#f07d12', .38, Subsurface_Weight=.1, Subsurface_Scale=.1); bump(k, 26, .5, .02, voronoi=True)
    c = (0, 0, 25.4); r = 9.6
    lathe('mikan', [(0, 0)] + [(r * math.cos(t) ** .92, r * .82 * (1 + math.sin(t))- (1.5 * math.exp(-((math.pi/2 - t) * 3.4) ** 2))) for t in [(-.5 + k_ / 50) * math.pi for k_ in range(1, 50)]] + [(0, r * 1.64 - 1.5)], k, 128, c, lambda a, rr, zz: (rr * (1 + .012 * math.sin(a * 5) + .008 * math.sin(a * 9 + 1)), zz))
    h = mat('heta', '#5b7a34', .7); top = 25.4 + r * 1.64 - 1.6
    lathe('heta', fillet([(0, 0, 0), (2.4, .1, .2), (1.6, .9, .3), (.9, 2.6, .3), (0, 2.8, 0)]), h, 40, (0, 0, top), lambda a, rr, zz: (rr * (1 + .3 * math.cos(5 * a)), zz))
    leaf = mat('leaf', '#2f6b34', .35)
    def blade(ang, L, wd, lift):
        v, f = [], []; n, mm = 24, 8
        for i in range(n + 1):
            t = i / n; x = L * t; hw = wd * math.sin(math.pi * min(1, t * .97 + .02)) ** .8 * (1 - .35 * t)
            for j in range(mm + 1):
                s = j / mm * 2 - 1; z = lift * math.sin(t * 1.9) * 6 - t * t * 5 + abs(s) * hw * .28
                y = s * hw; v.append((x * math.cos(ang) - y * math.sin(ang), x * math.sin(ang) + y * math.cos(ang), top + 1.6 + z))
        for i in range(n):
            for j in range(mm): a = i * (mm + 1) + j; f.append((a, a + mm + 1, a + mm + 2, a + 1))
        obj('leaf', v, f, leaf)
    blade(math.radians(200), 15, 4.4, .75); blade(math.radians(-15), 12, 3.8, .95)
elif item == 'pins':
    ground('#bcd9e6'); sun_el = 40; sun_soft = 3
    st = mat('steel', '#e9e9ec', .16, Metallic=1)
    cols = {n: mat(n, c, .22, Coat_Weight=.6) for n, c in dict(red='#d23a2a', yel='#ffcb14', nav='#20325c', cre='#fff3dc', grn='#2f7a5f').items()}
    def pin(x, y, col, tilt=None):
        body = lathe('pin', fillet([(0, 0, 0), (5.6, 0, .5), (5.6, 1.7, .7), (3.2, 2.4, .8), (2.5, 6, 2), (2.9, 9.4, .8), (4.2, 10.4, .6), (4.2, 11.6, .6), (1, 12, .4), (0, 12, 0)]), cols[col], 64)
        nd = lathe('needle', [(0, 11.9), (.62, 11.9), (.6, 21), (.42, 23), (0, 25.5)], st, 32)
        for o in (body, nd):
            if tilt: o.rotation_euler = tilt
            o.location = (x * U, y * U, 0)
        if tilt:
            bpy.context.view_layer.update()
            low = min((o.matrix_world @ v.co).z for o in (body, nd) for v in o.data.vertices)
            for o in (body, nd): o.location.z -= low
    pin(-20, 2, 'red'); pin(-5, 17, 'yel'); pin(9, -3, 'nav'); pin(22, 15, 'cre'); pin(-22, 32, 'grn'); pin(7, 38, 'red')
    pin(-6, -16, 'yel', (math.radians(90), 0, math.radians(68)))
elif item == 'kame':
    x0, x1, y0, y1, D = -25, 25, -20, 36, 90
    ground('#ffd21f', (x0, x1, y0, y1)); sun_el = 58; sun_az = 118
    wall = mat('wall', '#f6ecd6', .9)
    obj('well', [(x, y, z) for z in (0, -D) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], wall, False)
    def box(a, b, m, bev=.6):
        bpy.ops.mesh.primitive_cube_add(size=1, location=[(p + q) / 2 * U for p, q in zip(a, b)]); o = bpy.context.object
        o.scale = [(q - p) * U for p, q in zip(a, b)]; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        o.data.materials.append(m); mo = o.modifiers.new('b', 'BEVEL'); mo.width = bev * U; mo.segments = 3; return o
    stone = mat('stair', '#cf6a4c', .85); bump(stone, 5, .2, .02)
    # stairs down along the far wall, from right to left
    for i in range(7): box((x1 - 7 * (i + 1), y1 - 13, -D), (x1 - 7 * i, y1, -6 - 8.5 * i), stone, .5)
    skin = mat('skin', '#8fae54', .6); bump(skin, 9, .25, .015)
    shell = mat('shell', '#2f6a45', .4, Coat_Weight=.25); shell2 = mat('shell2', '#e0b45a', .5)
    dark = mat('eye', '#141210', .15); tie = mat('tie', '#d23a2a', .5); white = mat('w', '#ffffff', .4)
    # the tortoise holds on to the near... far edge: both arms and the head over the right edge of the hole
    bx, by, bz = -3, y0 + 12, 7
    # body stands upright in the hole, belly to the eye's right, leaning on the near edge
    b = ball('belly', (bx, by + 1, bz - 6), 15, shell2, stretch=(1, .62, 1.2))
    s = ball('shell', (bx, by + 5.5, bz - 5), 17.5, shell, stretch=(1, .72, 1.22))
    for ax, az in [(0, 0), (.62, .28), (-.62, .28), (.6, -.45), (-.6, -.45), (0, .75), (0, -.8)]:
        ball('plate', (bx + ax * 13, by + 5.5 + 11.4 * math.sqrt(max(0, 1 - ax * ax * .62 - az * az * .62)), bz - 5 + az * 17), 4.6, mat('pl', '#3f8457', .4), stretch=(1, .3, 1))
    ball('neck', (bx, by - 1, bz + 15), 5.6, skin, stretch=(1, 1, 1.7))
    hx, hy, hz = bx, by - 5, bz + 26
    ball('head', (hx, hy, hz), 9.2, skin, stretch=(1, 1.08, .92)); ball('snout', (hx, hy - 6, hz - 2.6), 5.8, skin, stretch=(1.15, 1, .75))
    for sg in (-1, 1):
        ball('eye', (hx + sg * 4.9, hy - 6.2, hz + 3.2), 2.5, white); ball('pup', (hx + sg * 5.0, hy - 7.9, hz + 3.7), 1.5, dark)
        ball('nos', (hx + sg * 1.4, hy - 11.6, hz - 1.4), .45, dark)
        ball('arm', (bx + sg * 15.5, by - 8, bz + 0), 4.6, skin, stretch=(1, 1.9, 1), rot=(math.radians(20), 0, math.radians(sg * 8)))
        ball('hand', (bx + sg * 15.6, y0 - 3.5, 2.6), 5, skin, stretch=(1.1, 1, .6))
        for t in (-1, 0, 1): ball('claw', (bx + sg * 15.6 + t * 2.9, y0 - 8, 1.6), 1.1, white, stretch=(1, 1.4, .9))
    # the smile, a thin tube over the snout
    pts = []
    for k in range(17):
        a = math.radians(-58 + 116 * k / 16); v = Vector((6.0 * math.sin(a), -math.sqrt(max(0, 1 - (math.sin(a) * .9) ** 2 - .16)) * 5.95, -2.3 + 1.5 * (1 - math.cos(a)) * 1.6)); pts.append((hx + v.x, hy - 6 + v.y, hz - 2.6 + v.z))
    cu = bpy.data.curves.new('smile', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .035; pl = cu.splines.new('POLY'); pl.points.add(16)
    for p, q in zip(pl.points, pts): p.co = (q[0] * U, q[1] * U, q[2] * U, 1)
    so_ = bpy.data.objects.new('smile', cu); sc.collection.objects.link(so_); cu.materials.append(dark)
    ball('knot', (bx, by - 9.5, bz + 13), 2, tie); 
    obj('tie', [(bx - 1.6, by - 10.5, bz + 12), (bx + 1.6, by - 10.5, bz + 12), (bx + 3.4, by - 12.5, bz - 1), (bx, by - 12.8, bz - 5), (bx - 3.4, by - 12.5, bz - 1)], [(0, 1, 2, 3, 4)], tie, False)
elif item == 'cha':
    # a cup of tea with a stalk standing in it, which means luck
    ground('#a99bc9'); sun_el = 54; sun_soft = 5
    pot = mat('pot', '#f4efe2', .28, Coat_Weight=.5); ai = mat('ai', '#24407a', .28, Coat_Weight=.5)
    prof = fillet([(0, 1.6, 0), (9.6, 1.6, .3), (10, 0, .3), (11.6, 0, .4), (12, 2.4, .6), (18.4, 7, 6), (19.6, 24, 12), (19.2, 38, 1.2), (17.4, 38, 1), (17.7, 24, 10), (16, 8, 6), (0, 5, 0)])
    cup = lathe('cup', prof, pot, 144, warp=lambda a, r_, z: (r_ * (1 + .008 * math.sin(3 * a + 1)), z))
    cup.data.materials.append(ai)
    for f_ in cup.data.polygons:
        c_ = f_.center; r_ = math.hypot(c_.x, c_.y) / U; z_ = c_.z / U
        if r_ > 12 and 5 < z_ < 35.6 and math.cos(math.atan2(c_.y, c_.x) * 18) > .1 and f_.normal.x * c_.x + f_.normal.y * c_.y > 0: f_.material_index = 1
    L = 31.0
    tea = mat('tea', '#c3cf5e', .0, Transmission_Weight=.72, IOR=1.33)
    lathe('tea', [(0, 5.05), (15.4, 8.1), (17.5, 24), (17.7, L + .6), (17.2, L + .1), (14, L), (0, L)], tea, 144)
    kuki = mat('kuki', '#6d5a24', .6); bump(kuki, 14, .4, .02)
    kx, ky = -2.5, -1.0
    st = lathe('kuki', fillet([(0, 0, 0), (1.15, 0, .3), (.95, 6, 2), (1.25, 12.6, .3), (0, 13, 0)]), kuki, 24)
    st.location = (kx * U, ky * U, (L - 1) * U); st.rotation_euler = (math.radians(-4), math.radians(7), 0)
    lathe('ring', [(1.0, L + .5), (1.5, L + .18), (2.4, L + .02)], tea, 40, (kx, ky, 0))

# light: a soft sun and an even sky, so that the ground has one colour wherever no shadow falls
s = bpy.data.lights.new('sun', 'SUN'); s.energy = sun_e; s.angle = math.radians(sun_soft); so = bpy.data.objects.new('sun', s); sc.collection.objects.link(so)
el, az = math.radians(sun_el), math.radians(sun_az)
so.rotation_euler = Vector((math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el))).to_track_quat('Z', 'Y').to_euler()
wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; nt = wd.node_tree; bg = nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground')
# what glass and metal mirror: a room, light above and darker at the sides, with one bright window
tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); rp = nt.nodes.new('ShaderNodeValToRGB'); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; lp = nt.nodes.new('ShaderNodeLightPath')
nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs['Z'], rp.inputs[0])
rp.color_ramp.elements[0].color = (.34, .38, .42, 1); rp.color_ramp.elements[1].color = (1, 1, 1, 1); rp.color_ramp.elements[1].position = .75
nt.links.new(lp.outputs['Is Diffuse Ray'], mx.inputs['Factor']); nt.links.new(rp.outputs[0], mx.inputs['A']); mx.inputs['B'].default_value = (1, 1, 1, 1)
nt.links.new(mx.outputs['Result'], bg.inputs[0]); bg.inputs[1].default_value = sky
if not nt.nodes.get('World Output'): nt.nodes.new('ShaderNodeOutputWorld')
nt.links.new(bg.outputs[0], next(n for n in nt.nodes if n.type == 'OUTPUT_WORLD').inputs[0])
# the eye, and the glass of the phone as its film
th = math.radians(deg); H, d = DIST * math.sin(th), DIST * math.cos(th)
c = bpy.data.cameras.new('eye'); co = bpy.data.objects.new('eye', c); sc.collection.objects.link(co); sc.camera = co
co.location = (0, -d * U, H * U); c.sensor_fit = 'VERTICAL'; c.sensor_height = 24; Ln = Y1 - Y0
c.lens = 24 * H / Ln; c.shift_x = 0; c.shift_y = ((Y0 + Y1) / 2 + d) / Ln; c.clip_end = 1000
r = sc.render; r.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = spp; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 16; sc.cycles.transmission_bounces = 14; sc.cycles.caustics_refractive = True; sc.cycles.blur_glossy = .3; sc.cycles.sample_clamp_indirect = 8
r.resolution_x, r.resolution_y, r.resolution_percentage = int(W * PX), int(Ln * PX), int(100 * scale)
sc.view_settings.view_transform = 'Standard'; r.image_settings.file_format = 'PNG'; r.filepath = out
bpy.ops.render.render(write_still=True)
