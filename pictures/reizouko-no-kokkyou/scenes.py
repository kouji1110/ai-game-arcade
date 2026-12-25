"""冷蔵庫の国境線: ten photographs of one fridge that two people share (called by scripts/fridge-photos.mjs).
The fridge never changes and the camera never moves; only what stands in it does. Metres; x<0 is the left one's half."""
import math, os, random, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'signs', 'photo'))
import bpy
import kit
from kit import *

kit.WORK, OUT, modules, *ARGS = sys.argv[1:]
kit.FONTS = modules
QUICK = '--quick' in ARGS
WANT = [int(a) for a in ARGS if a.isdigit()]
PI = math.pi
W, D, H = 0.6, 0.4, 0.62  # inside
S0, S1, S2 = 0.0, 0.225, 0.425  # floor and the two glass shelves (their upper sides)
FRONT = 0.05  # where a shelf begins
R = random.Random(3)


def white(rough=0.35):
    m = Mat('white')
    n = m.noise(30, detail=3)
    return m.out(color=(0.86, 0.88, 0.88), rough=rough, normal=m.bump(n, 0.04, 0.001))


def clear(color=(0.86, 0.95, 0.93), rough=0.02, alpha=0.2):
    m = Mat('clear')
    return m.out(color=color, rough=rough, alpha=alpha, spec=0.7)


def printed(name, rough=0.4, coat=0.0):
    m = Mat(name)
    return m.out(color=m.image(name), rough=rough, coat=coat)


def fridge(tape=True, cut=False, dirty=0.0):
    w = white()
    box((W, 0.02, H), (0, D + 0.01, H / 2), w, 0)
    for s in (-1, 1):
        box((0.03, D, H + 0.1), (s * (W / 2 + 0.015), D / 2, H / 2), w, 0.008)
        for z in (S1, S2):
            box((0.012, D - 0.06, 0.012), (s * (W / 2 - 0.006), D / 2 + 0.02, z - 0.014), w, 0.003)
        # Seal of the door
        box((0.16, 0.03, H + 0.5), (s * (W / 2 + 0.105), -0.012, H / 2), plain((0.6, 0.61, 0.62), 0.6, 0, 0.05), 0.008)
    for z in (-0.095, H + 0.095):
        box((W + 0.4, 0.03, 0.16), (0, -0.01, z), plain((0.6, 0.61, 0.62), 0.6, 0, 0.05), 0.008)
    box((W + 0.2, D, 0.03), (0, D / 2, -0.015), w, 0.006)
    box((W + 0.2, D, 0.03), (0, D / 2, H + 0.015), w, 0.006)
    for z in (S1, S2):
        box((W - 0.002, D - FRONT, 0.005), (0, (D + FRONT) / 2, z - 0.0025), clear((0.75, 0.92, 0.88), 0.03, 0.22), 0.001)
        box((W - 0.002, 0.012, 0.016), (0, FRONT, z - 0.006), plain((0.8, 0.83, 0.83), 0.3), 0.003)
    # Lamp in the ceiling and one in the back wall
    sheet(0.16, 0.05, (0, D - 0.005, H - 0.05), glow((0.95, 0.98, 1), 1.6), round_=0.01)
    lamp((0, 0.16, H - 0.005), 2.0, (0.96, 0.98, 1), 0.3, (0, 0.2, 0))
    lamp((0, D - 0.03, S2 - 0.03), 0.35, (0.96, 0.98, 1), 0.22, (0, 0.1, 0.2))
    lamp((0, D - 0.03, S1 - 0.03), 0.4, (0.96, 0.98, 1), 0.22, (0, 0.1, 0.05))
    for x in (-1, 1):
        for z in (-0.01, H + 0.01):
            box((0.05, 0.03, 0.05), (x * (W / 2 + 0.024), 0.006, z + (0.02 if z > 0 else -0.02)), plain((0.6, 0.61, 0.62), 0.6, 0, 0.05), 0)
    # The dark kitchen in front
    lamp((-0.7, -1.3, 1.3), 11, (1, 0.82, 0.62), 0.7, (0, 0.1, 0.3))
    if tape:
        m = Mat('tape')
        t = m.out(color=m.mix(m.ramp(m.noise(60), (0.4, 0.0), (0.7, 0.35)), (0.95, 0.68, 0.03), (0.7, 0.45, 0.02)), rough=0.6)
        for z0, z1 in ((0, S1 - 0.02), (S1, S2 - 0.02), (S2, H)):
            if cut and z0 == 0:
                continue
            box((0.018, 0.0006, z1 - z0), (0, D - 0.0004, (z0 + z1) / 2), t, 0, (0, 0.006, 0))
        for z in (S0, S1, S2):
            if cut and z == 0:
                # torn: one end curls up
                box((0.018, 0.07, 0.0006), (0.002, D - 0.04, z + 0.001), t, 0, (0, 0, 0.1))
                continue
            y0 = FRONT + 0.004 if z else 0.01
            box((0.018, D - y0, 0.0006), (0, (D + y0) / 2, z + 0.0008), t, 0, (0, 0, 0.004))
            box((0.018, 0.0008, 0.016), (0, FRONT - 0.0068 if z else 0.0, z - 0.006), t, 0)
    return camera((0.0, -1.32, 0.47), (0, 0.1, 0.298), 69, 7, focus=(0, 0.12, 0.25))


# ---- things ----
def note(name, w, h, at, turn=(0, 0, 0)):
    """Paper that leans or sticks; a little curved."""
    n = 9
    v, f, uv = [], [], []
    for i in range(n):
        a = i / (n - 1)
        for s in (0, 1):
            v.append(((s - 0.5) * w, -0.1 * w * (0.5 - a) ** 2, (a - 0.5) * h)); uv.append((s, a))
    for i in range(n - 1):
        f.append((i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2))
    o = add('note', v, f, printed(name, 0.75), uv, True)
    o.location, o.rotation_euler = at, turn
    return o


def milk(x, y, z, turn=0.0):
    side = plain((0.18, 0.4, 0.72), 0.4, 0, 0.05)
    w, h = 0.07, 0.15
    b = box((w, w, h), (0, 0, h / 2), plain((0.9, 0.9, 0.88), 0.4, 0, 0.03), 0.002)
    f = sheet(w - 0.003, h + 0.002, (0, -w / 2 - 0.0006, h / 2), printed('milk', 0.35))
    roof = add('roof', [(-w / 2, -w / 2, h), (w / 2, -w / 2, h), (w / 2, w / 2, h), (-w / 2, w / 2, h), (-w / 2, 0, h + 0.035), (w / 2, 0, h + 0.035)], [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)], side)
    fin = box((w, 0.004, 0.02), (0, 0, h + 0.042), side, 0.001)
    return group((x, y, z), (0, 0, turn), b, f, roof, fin)


def keep(x, y, z, name, inside, w=0.13, d=0.11, h=0.055, turn=0.0):
    """A plastic box with a lid and a label."""
    food = box((w - 0.008, d - 0.008, h * 0.7), (0, 0, h * 0.37), plain(inside, 0.8, 0, 0.8), 0.004)
    b = box((w, d, h), (0, 0, h / 2), clear((0.9, 0.95, 1), 0.12, 0.28), 0.006)
    lid = box((w + 0.006, d + 0.006, 0.009), (0, 0, h + 0.003), plain((0.22, 0.42, 0.72), 0.4), 0.003)
    lab = sheet(0.075, 0.028, (0, -d / 2 - 0.001, h * 0.5), printed(name, 0.7))
    return group((x, y, z), (0, 0, turn), food, b, lid, lab)


def egg(x, y, z, turn=(0, 0, 0), c=(0.82, 0.6, 0.44)):
    r = 0.022
    prof = [(max(r * math.sin(a) * (1 - 0.13 * math.cos(a)), 0.0001), r * 1.3 * (1 - math.cos(a)) * 0.98) for a in [PI * k / 22 for k in range(23)]]
    m = Mat('egg')
    return lathe(prof, (x, y, z), m.out(color=c, rough=0.55, normal=m.bump(m.noise(400), 0.12, 0.0005)), 40, turn)


def eggs(x, y, z, n):
    cup = plain((0.5, 0.5, 0.47), 0.9, 0, 0.3)
    box((0.052, 0.052 * n, 0.018), (x, y, z + 0.009), cup, 0.006)
    for k in range(n):
        egg(x, y + (k - (n - 1) / 2) * 0.05, z + 0.008)


def wrap(name, r, h, at, turn=0.0, rough=0.35, cover=1.0, coat=0.0):
    """A printed sleeve round a can or a jar; the middle of the print looks to -y."""
    n = 64
    v, f, uv = [], [], []
    for k in range(n + 1):
        a = math.tau * cover * (k / n - 0.25) - PI / 2 + turn
        for s in (0, 1):
            v.append((r * math.cos(a), r * math.sin(a), s * h)); uv.append((k / n, s))
    for k in range(n):
        f.append((k * 2, k * 2 + 2, k * 2 + 3, k * 2 + 1))
    o = add('wrap', v, f, printed(name, rough, coat), uv, True)
    o.location = at
    return o


def can(x, y, z, turn=0.0, lie=False):
    m = brushed((0.75, 0.75, 0.76), 0.25)
    a = wrap('can', 0.0302, 0.095, (0, 0, 0.012), 0.9, 0.22, 1.0, 0.4)
    b = lathe([(0.0001, 0.004), (0.024, 0.004), (0.026, 0.0), (0.03, 0.012), (0.03, 0.107), (0.0265, 0.119), (0.0255, 0.121), (0.0245, 0.118), (0.0001, 0.117)], (0, 0, 0), m)
    return group((x, y, z + (0.0305 if lie else 0)), (PI / 2 if lie else 0, 0, turn), a, b)


def jar(x, y, z, name='jam', inside=(0.45, 0.03, 0.04), full=0.8):
    lathe([(0.0001, 0.004), (0.029, 0.004), (0.031, 0.01), (0.031, 0.07 * full), (0.0001, 0.07 * full)], (x, y, z), plain(inside, 0.35, 0, 0.6))
    lathe([(0.0001, 0.0), (0.033, 0.0), (0.035, 0.006), (0.035, 0.07), (0.029, 0.08), (0.029, 0.086)], (x, y, z), clear((0.95, 0.98, 1), 0.02, 0.16))
    lathe([(0.0001, 0.103), (0.031, 0.103), (0.033, 0.1), (0.033, 0.084)], (x, y, z), plain((0.72, 0.13, 0.1), 0.35))
    wrap(name, 0.0354, 0.036, (x, y, z + 0.02), 0.95, 0.6)


def yogurt(x, y, z, turn=0.4):
    lathe([(0.0001, 0), (0.024, 0), (0.026, 0.002), (0.0315, 0.066), (0.034, 0.068), (0.034, 0.071), (0.0001, 0.0715)], (x, y, z), plain((0.92, 0.92, 0.9), 0.35, 0, 0.03))
    o = wrap('yogurt', 0.0302, 0.05, (x, y, z + 0.009), turn, 0.35)
    for v in o.data.vertices:
        k = 0.92 + 0.13 * v.co.z / 0.05
        v.co.x, v.co.y = v.co.x * k, v.co.y * k


def tofu(x, y, z, turn=0.0):
    b = box((0.1, 0.075, 0.042), (0, 0, 0.021), plain((0.9, 0.9, 0.86), 0.3, 0, 0.02), 0.006)
    t = sheet(0.098, 0.073, (0, 0, 0.0426), printed('tofu', 0.25), (-PI / 2, 0, 0))
    f = sheet(0.09, 0.036, (0, -0.0381, 0.021), printed('tofu', 0.25))
    return group((x, y, z), (0, 0, turn), b, t, f)


def natto(x, y, z, n=1, turn=0.0):
    obs = []
    for k in range(n):
        obs += [box((0.088, 0.088, 0.024), (0.002 * (k % 2), 0, 0.0125 + k * 0.026), plain((0.92, 0.9, 0.84), 0.6, 0, 0.03), 0.005), sheet(0.084, 0.02, (0.002 * (k % 2), -0.0447, 0.0125 + k * 0.026), printed('natto', 0.4))]
    obs.append(sheet(0.086, 0.086, (0, 0, 0.0002 + n * 0.026), printed('natto', 0.4), (-PI / 2, 0, 0)))
    return group((x, y, z), (0, 0, turn), *obs)


def mikan(x, y, z, r=0.028):
    m = Mat('mikan')
    s = m.cells(170)
    ball(r, (x, y, z + r * 0.84), m.out(color=m.mix(m.noise(5), (0.93, 0.33, 0.01), (0.98, 0.45, 0.03)), rough=0.38, normal=m.bump(s, 0.3, 0.001), coat=0.2), (1, 1, 0.84))
    ball(0.004, (x + 0.002, y - 0.002, z + r * 1.66), plain((0.12, 0.3, 0.05), 0.6), (1, 1, 0.5))


def daikon(a, b, r=0.038):
    """From a (leaf end) to b (tip)."""
    a, b = Vector(a), Vector(b)
    L = (b - a).length
    m = Mat('daikon')
    sx = m.n('SeparateXYZ', {'Vector': m.n('TexCoord').node.outputs['Object']}).node.outputs[2]
    c = m.mix(m.ramp(m.math('MULTIPLY', sx, 1 / L), (0.02, 1.0), (0.28, 0.0)), (0.9, 0.9, 0.85), (0.5, 0.68, 0.25))
    ring = m.noise(3, at=m.at((4, 4, 90)), detail=3)
    c = m.mix(m.ramp(ring, (0.62, 0.0), (0.74, 0.35)), c, (0.6, 0.56, 0.45))
    prof = [(0.0001, 0), (r * 0.6, 0.002), (r * 0.9, 0.012), (r, 0.04), (r * 1.02, L * 0.4), (r * 0.94, L * 0.7), (r * 0.66, L * 0.9), (r * 0.25, L * 0.98), (0.0001, L)]
    o = lathe(prof, a, m.out(color=c, rough=0.45, normal=m.bump(ring, 0.25, 0.002)))
    o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler()
    g = plain((0.35, 0.55, 0.14), 0.5)
    for k in range(9):
        t = math.tau * k / 9
        e = a - (b - a).normalized() * R.uniform(0.03, 0.05) + Vector((0, math.cos(t) * 0.016, math.sin(t) * 0.016))
        tube([a + Vector((0, math.cos(t) * 0.008, math.sin(t) * 0.008)), e], 0.0045, g, False)


def negi(a, b):
    """A leek: white, then green, then split."""
    a, b = Vector(a), Vector(b)
    d = b - a
    tube([a, a + d * 0.55], 0.0105, plain((0.88, 0.9, 0.82), 0.35, 0, 0.05), False)
    tube([a + d * 0.55, a + d * 0.72], 0.0112, plain((0.5, 0.72, 0.3), 0.4), False)
    for k in (-1, 0, 1):
        tube([a + d * 0.7, a + d * 0.86 + Vector((0, k * 0.012, 0.004 * k)), b + Vector((0, k * 0.03, 0.012 * k))], 0.0065, plain((0.09, 0.3, 0.08), 0.4))


def cheese(x, y, z, turn=0.0, w=0.05, h=0.03, d=0.03, bite=False):
    b = box((w * (0.55 if bite else 1), d, h), (0, 0, h / 2), plain((0.95, 0.6, 0.08), 0.35, 0, 0.05), 0.002)
    obs = [b]
    if not bite:
        obs.append(sheet(w - 0.002, h - 0.002, (0, -d / 2 - 0.0005, h / 2), printed('cheese', 0.3)))
        s = sheet(w - 0.002, h - 0.002, (-w / 2 - 0.0005, 0, h / 2), printed('cheese', 0.3), (0, 0, -PI / 2)); s.scale = (d / w, 1, 1); obs.append(s)
        s = sheet(w - 0.002, h - 0.002, (w / 2 + 0.0005, 0, h / 2), printed('cheese', 0.3), (0, 0, PI / 2)); s.scale = (d / w, 1, 1); obs.append(s)
    return group((x, y, z), (0, 0, turn), *obs)


def flag(x, y, z, color, h=0.09, dot=None):
    tube([(x, y, z), (x, y, z + h)], 0.0011, wood((0.7, 0.5, 0.3), (0.5, 0.33, 0.18)), False)
    n = 8
    v = [(x + 0.044 * k / n, y - 0.003 * math.sin(k * 0.9), z + h - 0.002 - s * 0.028) for k in range(n + 1) for s in (0, 1)]
    add('flag', v, [(k * 2, k * 2 + 1, k * 2 + 3, k * 2 + 2) for k in range(n)], plain(color, 0.8, 0, 0.02))
    if dot:
        o = ball(0.008, (x + 0.022, y - 0.004, z + h - 0.016), plain(dot, 0.8, 0, 0.02), (1, 0.12, 1))


def pan(x, y, z):
    m = plain((0.72, 0.1, 0.06), 0.2, 0, 0.1, coat=0.6)
    lathe([(0.0001, 0), (0.07, 0), (0.078, 0.008), (0.08, 0.08), (0.083, 0.082)], (x, y, z), m)
    lathe([(0.083, 0.084), (0.07, 0.098), (0.03, 0.108), (0.0001, 0.11)], (x, y, z), m)
    ball(0.011, (x, y, z + 0.12), plain((0.03, 0.03, 0.03), 0.4))
    for s in (-1, 1):
        tube([(x + s * 0.08, y - 0.02, z + 0.066), (x + s * 0.104, y - 0.012, z + 0.068), (x + s * 0.104, y + 0.012, z + 0.068), (x + s * 0.08, y + 0.02, z + 0.066)], 0.005, m)
    tube([(x - 0.03, y - 0.0815, z + 0.08), (x - 0.03, y - 0.083, z + 0.05), (x - 0.029, y - 0.0825, z + 0.035)], 0.004, plain((0.42, 0.2, 0.03), 0.3))


def donabe(x, y, z):
    """A clay pot for eight."""
    m = Mat('clay')
    n = m.noise(140, detail=4)
    clay = m.out(color=m.mix(m.ramp(n, (0.5, 0.0), (0.7, 0.8)), (0.75, 0.66, 0.5), (0.32, 0.2, 0.12)), rough=0.35, coat=0.3)
    dark = plain((0.07, 0.045, 0.035), 0.35, 0, 0.1, coat=0.4)
    r = 0.165
    lathe([(0.0001, 0.0), (r * 0.5, 0.0), (r * 0.56, 0.008), (r * 0.9, 0.05), (r, 0.085), (r * 1.03, 0.088)], (x, y, z), dark)
    lathe([(r * 1.0, 0.089), (r * 0.99, 0.094), (r * 0.8, 0.115), (r * 0.45, 0.13), (r * 0.18, 0.133), (r * 0.15, 0.15), (r * 0.19, 0.157), (r * 0.12, 0.159), (0.0001, 0.156)], (x, y, z), clay)
    for s in (-1, 1):
        box((0.05, 0.05, 0.018), (x + s * (r + 0.012), y, z + 0.076), dark, 0.008)
    tube([(x + math.cos(t * PI / 24) * r * 0.84, y + math.sin(t * PI / 24) * r * 0.84, z + 0.1115) for t in range(48)], 0.0022, plain((0.1, 0.2, 0.42), 0.35), True, True)


def tubes(x, y, z, turn):
    """からし, nearly used up."""
    a = box((0.105, 0.034, 0.012), (0, 0, 0.007), plain((0.93, 0.72, 0.08), 0.35), 0.005)
    b = sheet(0.1, 0.032, (0, 0, 0.0136), printed('mustard', 0.35), (-PI / 2, 0, 0))
    c = lathe([(0.0001, 0), (0.011, 0), (0.012, 0.02), (0.0001, 0.021)], (0.052, 0, 0.0095), plain((0.1, 0.35, 0.16), 0.4), 24, (0, PI / 2, 0))
    return group((x, y, z), (0, 0, turn), a, b, c)


def pudding(x, y, z):
    lathe([(0.0001, 0.002), (0.05, 0.002), (0.054, 0.006), (0.054, 0.008), (0.0001, 0.005)], (x, y, z), plain((0.93, 0.93, 0.92), 0.2))
    lathe([(0.031, 0.005), (0.026, 0.044)], (x, y, z), plain((0.95, 0.68, 0.2), 0.3, 0, 0.02, coat=0.3))
    lathe([(0.0268, 0.04), (0.0255, 0.0455), (0.0001, 0.046)], (x, y, z), plain((0.22, 0.06, 0.01), 0.12, coat=0.8))


def glass(x, y, z, c):
    lathe([(0.0001, 0.004), (0.022, 0.004), (0.026, 0.055), (0.0001, 0.055)], (x, y, z), plain(c, 0.1, 0, 0.0))
    lathe([(0.0001, 0), (0.025, 0), (0.03, 0.075)], (x, y, z), clear((1, 1, 1), 0.01, 0.15))


def gift(x, y, z, s=0.15):
    w = plain((0.93, 0.93, 0.9), 0.5, 0, 0.02)
    r = plain((0.78, 0.05, 0.07), 0.3, 0, 0.02)
    box((s, s, s * 0.72), (x, y, z + s * 0.36), w, 0.003)
    box((0.016, s + 0.002, s * 0.72 + 0.002), (x, y, z + s * 0.36), r, 0)
    box((s + 0.002, 0.016, s * 0.72 + 0.002), (x, y, z + s * 0.36), r, 0)
    for k in (-1, 1):
        tube([(x, y, z + s * 0.72), (x + k * 0.03, y - 0.01, z + s * 0.72 + 0.026), (x + k * 0.045, y - 0.01, z + s * 0.72 + 0.012), (x, y, z + s * 0.72 + 0.002)], 0.006, r)


def tidy(boxes=3, egg_n=4, m=True, z=S1):
    """The left half: everything in line."""
    if m:
        milk(-0.24, 0.2, S0)
        milk(-0.16, 0.2, S0)
    for k, (n, c) in enumerate((('goya', (0.06, 0.04, 0.03)), ('mon', (0.45, 0.2, 0.05)), ('tue', (0.4, 0.3, 0.12)))[:boxes]):
        keep(-0.2, 0.18, z + k * 0.066, n, c)
    if egg_n:
        eggs(-0.055, 0.2, S1, egg_n)


def mess(n=6):
    """The right half."""
    if n > 0: can(0.09, 0.15, S0, 0.3)
    if n > 1: can(0.155, 0.11, S0, 1.15, True)
    if n > 2: natto(0.13, 0.2, S1, 3, 0.35)
    if n > 3: yogurt(0.235, 0.13, S1)
    if n > 4: can(0.22, 0.25, S0, -0.5)
    if n > 5: tofu(0.225, 0.24, S1, -0.4)


def s1():
    fridge_cam = fridge()
    tidy(); mess()
    keep(-0.2, 0.2, S2, 'mon', (0.12, 0.25, 0.08)); keep(-0.06 - 0.005, 0.2, S2, 'goya', (0.5, 0.25, 0.1), 0.1)
    for x, y in ((0.07, 0.2), (0.12, 0.15), (0.135, 0.24), (0.2, 0.17)):
        mikan(x, y, S2)
    mikan(0.1, 0.19, S2 + 0.041); jar(0.25, 0.25, S2)
    note('n1', 0.18, 0.12, (-0.108, 0.03, S0 + 0.062), (-0.12, 0, 0.05))
    return fridge_cam


def s2():
    c = fridge()
    tidy(); mess()
    keep(-0.2, 0.22, S2, 'mon', (0.12, 0.25, 0.08))
    for x, y in ((0.07, 0.2), (0.135, 0.24), (0.2, 0.17), (0.155, 0.15)):
        mikan(x, y, S2)
    mikan(-0.075, 0.12, S2)
    # Fenced in with toothpicks
    for k in range(12):
        a = math.tau * k / 12
        tube([(-0.075 + math.cos(a) * 0.046, 0.12 + math.sin(a) * 0.046, S2), (-0.075 + math.cos(a) * 0.046, 0.12 + math.sin(a) * 0.046, S2 + 0.05)], 0.0012, wood((0.75, 0.55, 0.32), (0.5, 0.33, 0.18)), False)
    note('n2', 0.15, 0.1, (-0.21, 0.09, S2 + 0.052), (-0.15, 0, 0.12)); jar(0.25, 0.25, S2)
    return c


def s3():
    c = fridge()
    keep(-0.225, 0.24, S1, 'goya', (0.06, 0.04, 0.03), 0.12); keep(-0.225, 0.24, S1 + 0.066, 'mon', (0.45, 0.2, 0.05), 0.12)
    milk(-0.24, 0.22, S0); milk(-0.16, 0.22, S0)
    daikon((0.285, 0.2, S1 + 0.041), (-0.115, 0.17, S1 + 0.036))
    egg(-0.045, 0.085, S0, (0, 0, 0)); note('n3b', 0.11, 0.066, (0.045, 0.05, S0 + 0.034), (-0.2, 0, -0.1))
    can(0.14, 0.15, S0, 0.3); can(0.21, 0.2, S0, 1.0); natto(0.24, 0.1, S0, 1, 0.2)
    for x, y in ((0.07, 0.2), (0.135, 0.24), (0.2, 0.17)):
        mikan(x, y, S2)
    note('n3', 0.15, 0.117, (-0.21, 0.07, S1 + 0.06), (-0.15, 0, 0.1)); keep(-0.2, 0.22, S2, 'tue', (0.12, 0.25, 0.08))
    return c


def wall(eaten=False):
    n = 0
    for z in (S1,):
        for row in range(5):
            for k in range(5 if row % 2 else 6):
                y = 0.09 + k * 0.05 + (0.025 if row % 2 else 0)
                if eaten and (row > 2 or (row == 2 and k not in (4, 5)) or (row == 1 and k in (0, 1))):
                    continue
                n += 1
                cheese(R.uniform(-0.001, 0.001), y + 0.012, z + row * 0.031, PI / 2 + R.uniform(-0.04, 0.04), 0.048, 0.0305)


def s4():
    c = fridge()
    keep(-0.2, 0.22, S1, 'goya', (0.06, 0.04, 0.03)); keep(-0.2, 0.22, S1 + 0.066, 'mon', (0.45, 0.2, 0.05))
    wall(); mess(5)
    flag(-0.055, 0.12, S1, (0.13, 0.3, 0.66), 0.13); flag(0.05, 0.1, S1, (0.95, 0.5, 0.6), 0.1, (0.75, 0.05, 0.1))
    milk(-0.24, 0.22, S0); milk(-0.16, 0.22, S0)
    note('n4', 0.15, 0.1, (-0.18, 0.075, S1 + 0.049), (-0.15, 0, 0.08))
    for x, y in ((0.07, 0.2), (0.2, 0.17)):
        mikan(x, y, S2)
    keep(-0.2, 0.22, S2, 'tue', (0.12, 0.25, 0.08)); jar(0.25, 0.25, S2)
    return c


def s5():
    c = fridge()
    keep(-0.2, 0.22, S1, 'goya', (0.06, 0.04, 0.03)); keep(-0.2, 0.22, S1 + 0.066, 'mon', (0.45, 0.2, 0.05))
    wall(True)
    cheese(0.045, 0.1, S1, 0.5, bite=True); cheese(0.075, 0.075, S1, 1.4, bite=True)
    for k in range(8):
        box((0.02, 0.012, 0.0006), (0.05 + R.uniform(-0.02, 0.09), R.uniform(0.075, 0.15), S1 + 0.002), plain((0.85, 0.65, 0.2), 0.3, 0.4), 0, (R.uniform(-0.3, 0.3), 0, R.uniform(0, 3)))
    natto(0.24, 0.23, S1, 2, 0.35); can(0.09, 0.15, S0, 0.3); can(0.22, 0.25, S0, -0.5)
    flag(-0.055, 0.12, S1, (0.13, 0.3, 0.66), 0.13); flag(0.02, 0.13, S1 + 0.031, (0.95, 0.5, 0.6), 0.1, (0.75, 0.05, 0.1))
    milk(-0.24, 0.22, S0); milk(-0.16, 0.22, S0)
    note('n5', 0.16, 0.107, (0.165, 0.085, S1 + 0.049), (-0.15, 0, -0.1))
    keep(-0.2, 0.22, S2, 'tue', (0.12, 0.25, 0.08)); mikan(0.12, 0.2, S2); jar(0.25, 0.25, S2)
    return c


def s6():
    c = fridge()
    # The gate on the lowest floor: two leeks upright and one across, and those who wait
    tidy(2, 2, False)
    milk(-0.035, 0.12, S0, 0.1)
    # The bar of the gate, half up
    p, q = Vector((-0.005, 0.072, S0 + 0.05)), Vector((0.085, 0.072, S0 + 0.15))
    for k in range(8):
        tube([p + (q - p) * k / 8, p + (q - p) * (k + 1) / 8], 0.0048, plain((0.75, 0.05, 0.06) if k % 2 else (0.93, 0.92, 0.9), 0.5, 0, 0.02), False)
    natto(0.075, 0.13, S0, 1, 0.1); sheet(0.065, 0.039, (0.075, 0.062, S0 + 0.02), printed('p1', 0.7), (-0.3, 0, 0))
    yogurt(0.16, 0.14, S0); sheet(0.065, 0.039, (0.16, 0.085, S0 + 0.02), printed('p2', 0.7), (-0.3, 0, 0.05))
    mikan(0.235, 0.12, S0); mikan(0.262, 0.165, S0, 0.025); mikan(0.215, 0.175, S0, 0.022); sheet(0.068, 0.041, (0.245, 0.07, S0 + 0.022), printed('p3', 0.7), (-0.3, 0, -0.05))
    note('n6', 0.2, 0.104, (-0.18, 0.06, S0 + 0.055), (-0.12, 0, 0.1))
    can(0.09, 0.15, S1, 0.3); can(0.16, 0.2, S1, 0.3); tofu(0.235, 0.2, S1, -0.4)
    keep(-0.2, 0.22, S2, 'tue', (0.12, 0.25, 0.08)); mikan(0.12, 0.2, S2)
    flag(-0.075, 0.12, S1, (0.13, 0.3, 0.66), 0.13); flag(0.045, 0.12, S1, (0.95, 0.5, 0.6), 0.13, (0.75, 0.05, 0.1))
    return c


def s7():
    c = fridge()
    pudding(-0.04 + 0.04, 0.13, S1)
    glass(-0.085, 0.13, S1, (0.35, 0.45, 0.05)); glass(0.085, 0.13, S1, (0.45, 0.02, 0.03))
    flag(-0.13, 0.17, S1, (0.13, 0.3, 0.66), 0.13); flag(0.115, 0.17, S1, (0.95, 0.5, 0.6), 0.13, (0.75, 0.05, 0.1))
    # Who has come: eggs with the left, mikan with the right
    for k in range(3):
        egg(-0.18 - k * 0.045, 0.15 + (k % 2) * 0.03, S1); mikan(0.19 + k * 0.045, 0.15 + (k % 2) * 0.03, S1, 0.022)
    pan(0.17, 0.2, S0); milk(-0.24, 0.22, S0); milk(-0.16, 0.22, S0)
    note('n7', 0.2, 0.095, (-0.045, 0.05, S0 + 0.05), (-0.12, 0, 0.03))
    keep(-0.2, 0.22, S2, 'tue', (0.12, 0.25, 0.08)); keep(-0.2, 0.22, S2 + 0.066, 'goya', (0.12, 0.25, 0.08)); can(0.16, 0.2, S2, 0.3); can(0.23, 0.2, S2, 0.8)
    return c


def s8():
    c = fridge()
    jar(-0.17, 0.2, S1, full=0.12); tubes(0.215, 0.17, S1, 0.4)
    note('n8', 0.15, 0.087, (-0.09, 0.1, S1 + 0.045), (-0.2, 0, 0.1)); note('n8b', 0.13, 0.071, (0.085, 0.09, S1 + 0.037), (-0.2, 0, -0.12))
    keep(-0.2, 0.22, S2, 'mon', (0.86, 0.88, 0.88)); can(0.2, 0.17, S0, 0.9, True)
    return c


def s9():
    c = fridge(True, True)
    donabe(0.0, 0.215, S0)
    jar(-0.24, 0.2, S1, full=0.12); tubes(0.16, 0.2, S1, 0.2)
    note('n9', 0.15, 0.127, (0.15, 0.1, S1 + 0.065), (-0.15, 0, -0.1)); note('n9b', 0.16, 0.059, (-0.1, 0.1, S1 + 0.032), (-0.2, 0, 0.08))
    for s, col in ((-1, (0.1, 0.2, 0.5)), (1, (0.75, 0.15, 0.25))):
        for k in (0, 1):
            tube([(s * (0.215 + k * 0.012), 0.03, S0 + 0.004), (s * (0.235 + k * 0.012), 0.22, S0 + 0.004)], 0.0032, plain(col, 0.3), False)
    negi((-0.26, 0.24, S2 + 0.012), (0.24, 0.2, S2 + 0.012))
    tofu(-0.12, 0.12, S2, 0.1); tofu(0.03, 0.12, S2, -0.1)
    return c


def s10():
    c = fridge(False)
    # No line down the middle any more; everything is mixed. One across the lowest floor.
    keep(-0.02, 0.24, S1, 'goya', (0.06, 0.04, 0.03)); keep(-0.02, 0.24, S1 + 0.066, 'mon', (0.45, 0.2, 0.05))
    can(-0.22, 0.17, S1, 0.3); mikan(-0.13, 0.14, S1); mikan(-0.165, 0.21, S1); eggs(0.11, 0.18, S1, 4); yogurt(0.18, 0.13, S1); yogurt(0.25, 0.18, S1, 0.2)
    milk(-0.2, 0.2, S2 - 0.0, 0.2) if False else None
    natto(-0.2, 0.2, S2, 2, 0.2); keep(-0.05, 0.2, S2, 'tue', (0.12, 0.25, 0.08)); mikan(0.07, 0.15, S2); can(0.13, 0.2, S2, 0.6); pudding(0.225, 0.14, S2)
    m = Mat('tape')
    t = m.out(color=m.mix(m.ramp(m.noise(60), (0.4, 0.0), (0.7, 0.35)), (0.95, 0.68, 0.03), (0.7, 0.45, 0.02)), rough=0.6)
    box((W, 0.018, 0.0006), (0, 0.135, 0.0008), t, 0, (0, 0, 0.01))
    gift(0.02, 0.3, S0, 0.17); pan(-0.05, 0.215, S0); milk(0.17, 0.2, S0, -0.2); milk(-0.225, 0.22, S0, 0.1)
    note('n10', 0.15, 0.093, (0.12, 0.06, S0 + 0.049), (-0.15, 0, -0.1)); note('n10b', 0.12, 0.058, (-0.14, 0.05, S0 + 0.032), (-0.2, 0, 0.12))
    return c


for no, build in enumerate((s1, s2, s3, s4, s5, s6, s7, s8, s9, s10), 1):
    if WANT and no not in WANT:
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    R.seed(no)
    s = bpy.context.scene
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value, w.node_tree.nodes['Background'].inputs[1].default_value = (0.02, 0.024, 0.035, 1), 1
    s.camera = build()
    s.render.engine = 'CYCLES'
    s.cycles.samples = 12 if QUICK else 28
    s.cycles.adaptive_threshold = 0.06 if QUICK else 0.03
    s.cycles.use_denoising = True
    s.cycles.max_bounces, s.cycles.diffuse_bounces, s.cycles.glossy_bounces, s.cycles.transparent_max_bounces = 7, 4, 3, 12
    s.cycles.sample_clamp_indirect = 6
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.render.resolution_x = s.render.resolution_y = 1200
    s.render.resolution_percentage = 40 if QUICK else 100
    s.render.image_settings.file_format, s.render.image_settings.quality = 'JPEG', 92
    s.view_settings.view_transform, s.view_settings.look, s.view_settings.exposure = 'AgX', 'AgX - Medium High Contrast', 0.12
    s.render.filepath = os.path.join(OUT, f'{no:02d}.jpg')
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f'{no}: {time.time() - t:.0f} s', flush=True)
