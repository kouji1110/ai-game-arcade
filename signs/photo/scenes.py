"""The photographed signs of となり町, built as real things and lit (called by scripts/sign-photos.mjs).
Every scene gives two cameras: `far`, the sign where it stands, and `near`, what one reads when one steps up to it."""
import math, os, random, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import kit
from kit import *

kit.WORK, OUT, modules, *ARGS = sys.argv[1:]
kit.FONTS = modules
QUICK = '--quick' in ARGS
WANT = [a for a in ARGS if not a.startswith('--')]
TALL, WIDE = (960, 1200), (1320, 880)
PI = math.pi
BLACK = 'noto-sans-jp/900Black/NotoSansJP_900Black.ttf'
BOLD = 'noto-sans-jp/700Bold/NotoSansJP_700Bold.ttf'


def horo():
    """An enamelled sign on the boards of a barn, low sun through leaves."""
    r = random.Random(4)
    x = -1.6
    while x < 1.6:
        w = r.uniform(0.15, 0.22)
        box((w - 0.006, 0.03, 4), (x + w / 2, 0.02 + r.uniform(-0.004, 0.006), 1.5), wood(seed=r.random() * 9), 0.004, (0, r.uniform(-0.003, 0.003), 0))
        for z in (0.55, 2.2):
            ball(0.006, (x + w / 2, 0.003, z), plain((0.08, 0.04, 0.02), 0.8))
        x += w
    box((4, 0.05, 0.12), (0, -0.01, 0.28), wood(seed=3.3, along='x'))
    n = [(0.03, 0.03, 0.03), (0.57, 0.03, 0.028), (0.03, 0.87, 0.034), (0.57, 0.87, 0.04), (0.3, 0.875, 0.022), (0.5, 0.36, 0.035)]
    plate = sheet(0.6, 0.9, (0, -0.0065, 0), enamel('horo', (0.6, 0.9), n, 2.0, 1.15), round_=0.02)
    back = box((0.6, 0.006, 0.9), (0, -0.003, 0), plain((0.06, 0.03, 0.02), 0.8), 0.002)
    heads = [ball(0.0085, (a - 0.3, -0.009, b - 0.45), plain((0.1, 0.045, 0.02), 0.75), (1, 0.45, 1)) for a, b, _ in n[:5]]
    group((-0.12, -0.012, 1.45), (0, math.radians(0.9), 0), plate, back, *heads)
    p2 = sheet(0.11, 0.33, (0, -0.0048, 0), enamel('banchi', (0.11, 0.33), [(0.055, 0.32, 0.012), (0.055, 0.01, 0.014)], 7.0, 0.55, 110.0), round_=0.008)
    group((0.36, -0.012, 1.6), (0, math.radians(-1.6), 0), p2, box((0.11, 0.004, 0.33), (0, -0.002, 0), plain((0.06, 0.03, 0.02), 0.8), 0.001), *[ball(0.005, (0, -0.005, z), plain((0.1, 0.045, 0.02), 0.75), (1, 0.45, 1)) for z in (0.155, -0.155)])
    tube([(-1.5, -0.03, 2.18), (0.2, -0.03, 2.1), (1.5, -0.03, 2.16)], 0.004, plain((0.03, 0.03, 0.03), 0.6))
    green = leaf()
    # Leaves between the sun and the wall: only their shadow is in the picture, and one twig.
    d = Vector((-math.sin(math.radians(-52)) * -1, -math.cos(math.radians(-52)), 0.62)).normalized()
    leaves(230, lambda q: tuple(Vector((q.gauss(0.15, 0.55), 0, q.gauss(2.15, 0.36))) + d * q.uniform(1.4, 2.4)), green, 0.13, 3)
    leaves(90, lambda q: (q.gauss(0.75, 0.16), -0.12 + q.uniform(-0.05, 0.05), q.gauss(0.72, 0.16)), green, 0.085, 5)
    sky((32, 0), 0.05, dust=1.6, disc=False)
    sun(d, 5.2, (1, 0.82, 0.6))
    return TALL, 0.35, camera((0.12, -2.35, 1.42), (0.03, 0, 1.42), 72, 4), camera((0.34, -0.75, 1.2), (0.03, 0, 1.24), 60, 4, focus=(0.0, -0.02, 1.25))


def iin():
    """The lamp of a doctor's at the corner, just after sunset."""
    box((9, 0.3, 6), (0, 1.0, 3), tiles((0.62, 0.6, 0.55), 0.235, 0.065, 0.007, rough=0.25), 0)
    warm = Mat('window')
    c = warm.mix(warm.ramp(warm.noise(0.7, at=warm.at((9, 1, 0.15)), detail=2), (0.35, 0.0), (0.65, 1.0)), (1, 0.62, 0.28), (1, 0.8, 0.5))
    win = warm.out(color=(0, 0, 0), glow=c, power=0.55)
    frame = brushed((0.5, 0.5, 0.5), 0.35)
    for x in (2.05,):
        sheet(1.5, 1.25, (x, 0.83, 1.65), win)
        for a, b, w, h in ((x, 2.29, 1.6, 0.05), (x, 1.01, 1.66, 0.07), (x - 0.77, 1.65, 0.05, 1.3), (x + 0.77, 1.65, 0.05, 1.3), (x, 1.65, 0.05, 1.3)):
            box((w, 0.09, h), (a, 0.82, b), frame)
    post = steel()
    for x in (-0.95, 0.35):
        tube([(x, 0.06, 0), (x, 0.06, 2.5)], 0.045, post, False)
        ball(0.047, (x, 0.06, 2.5), post)
    alu = brushed((0.62, 0.62, 0.62), 0.3, (260, 2, 2))
    box((1.86, 0.24, 1.26), (-0.3, -0.1, 1.75), alu, 0.008)
    sheet(1.8, 1.2, (-0.3, -0.2215, 1.75), lit('iin', 1.55, 7, 'Y', 0.9), round_=0.006)
    for a, b, w, h in ((0, 0.615, 1.86, 0.035), (0, -0.615, 1.86, 0.035), (-0.915, 0, 0.035, 1.26), (0.915, 0, 0.035, 1.26)):
        box((w, 0.02, h), (-0.3 + a, -0.228, 1.75 + b), alu, 0.003)
    box((9, 0.5, 0.5), (0, 0.25, 0.25), concrete((0.36, 0.35, 0.33)), 0.01)
    leaves(5200, lambda q: (q.uniform(-3.4, 3.4), q.uniform(0.02, 0.5), 0.5 + abs(q.gauss(0, 0.26)) + 0.1 * math.sin(q.random() * 6)), leaf((0.03, 0.075, 0.02)), 0.075, 8)
    box((40, 40, 0.1), (0, -10, -0.05), asphalt(0.0), 0)
    lamp((-3.5, -4, 5), 60, (1, 0.72, 0.42), 0.4, (0, 0, 1))
    dusk((0.02, 0.05, 0.16), (0.28, 0.2, 0.24), 1.0)
    return WIDE, 0.2, camera((-1.5, -4.3, 1.45), (0.18, 0, 1.6), 45, 3.2, focus=(-0.3, -0.22, 1.7)), camera((0.35, -1.45, 1.5), (-0.27, -0.2, 1.5), 48, 5.6)


def michi():
    """A road sign from the seat beside the driver."""
    zinc = steel()
    pole = [(3.1, 0.25, 0), (3.1, 0.25, 6.0), (2.9, 0.25, 6.45), (2.3, 0.25, 6.6), (-1.9, 0.25, 6.6)]
    tube(pole, 0.105, zinc)
    tube([(3.1, 0.25, 4.95), (-1.9, 0.25, 4.95)], 0.06, zinc, False)
    f = sheet(3.2, 2.2, (0, -0.031, 0), face('michi', 0.38, 0.3, dots=420), round_=0.09)
    b = box((3.2, 0.03, 2.2), (0, -0.0145, 0), brushed((0.6, 0.6, 0.6), 0.4), 0)
    group((-0.2, 0.06, 5.75), (math.radians(4), 0, 0), f, b)
    box((40, 60, 0.1), (0, 10, -0.05), asphalt(), 0)
    # The yellow one, on a pole of its own at the roadside.
    tube([(2.68, -3.4, 0), (2.68, -3.4, 3.25)], 0.038, zinc, False)
    y = sheet(0.78, 0.78, (0, 0, 0), face('kame', 0.35, 0.35, dots=420), (0, 0, 0), 0.06)
    y2 = box((0.78, 0.02, 0.78), (0, 0.0115, 0), brushed((0.6, 0.6, 0.6), 0.4), 0)
    group((2.68, -3.46, 2.72), (0, PI / 4, math.radians(-5)), y, y2)
    group((2.68, -3.46, 1.94), (0, 0, math.radians(-5)), sheet(0.6, 0.28, (0, 0, 0), face('jokou', 0.35, 0.4, dots=420), round_=0.02), box((0.6, 0.015, 0.28), (0, 0.009, 0), brushed((0.6, 0.6, 0.6), 0.4), 0))
    # Poles, wires, hills.
    r = random.Random(2)
    grey = concrete((0.4, 0.39, 0.37))
    for i, yy in enumerate((9, 34, 60)):
        tube([(-5.6, yy, 0), (-5.6, yy, 9.5)], 0.15, grey, False)
        for z in (8.9, 8.2):
            box((1.7, 0.08, 0.08), (-5.6, yy, z), zinc, 0)
    for x, z in ((-6.35, 8.98), (-5.7, 8.98), (-4.85, 8.98), (-6.2, 8.28), (-5.0, 8.28), (-5.5, 6.9)):
        pts = []
        for a, b in ((-14, 9), (9, 34), (34, 60)):
            pts += [(x, a + (b - a) * k / 6, z - 0.75 * 4 * (k / 6) * (1 - k / 6)) for k in range(6)]
        tube(pts, 0.012 if z > 7 else 0.03, plain((0.02, 0.02, 0.02), 0.6))
    def trees(col, depth):
        # Woods from far away: crowns lit from one side, darker folds between them.
        m = Mat('woods')
        n = m.cells(0.34 if depth < 300 else 0.24, at=m.at((1, 1, 1.5)))
        f = m.noise(0.018, at=m.at((1, 1, 0.6)), detail=8)
        c = m.mix(m.ramp(n, (0.15, 0.0), (0.75, 1.0)), tuple(c * 0.75 for c in col), tuple(c * 0.2 for c in col))
        c = m.mix(m.ramp(f, (0.4, 0.0), (0.65, 0.55)), c, tuple(c * 0.18 for c in col))
        return m.out(color=c, rough=1.0, spec=0.0, normal=m.bump(n, 1.0, 1.5))
    for depth, high, col, seed in ((420, 62, (0.12, 0.19, 0.24), 1), (240, 34, (0.055, 0.1, 0.075), 5)):
        q = random.Random(seed)
        ph = [q.uniform(0, 6.3) for _ in range(6)]
        v, fc = [], []
        for i in range(400):
            xx = -500 + i * 2.5
            hh = high * (0.55 + 0.26 * math.sin(xx / 95 + ph[0]) + 0.14 * math.sin(xx / 41 + ph[1]) + 0.05 * math.sin(xx / 13 + ph[2])) + q.uniform(0, 1.3)
            v += [(xx, depth, 0), (xx, depth + 30, max(hh, 2))]
        fc = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(399)]
        add('hill', v, fc, trees(col, depth))
    leaves(16000, lambda q: (q.gauss(6.9, 0.75), q.gauss(4, 1.4), 1.8 + min(1.5, q.gauss(0, 0.75))), leaf((0.03, 0.075, 0.015)), 0.15, 4)
    sky((36, 205), 0.085, 0.34)
    return WIDE, 0.55, camera((0.75, -9.2, 1.5), (0.75, 0, 4.6), 40, 8, focus=(0, 0, 5.7)), camera((1.93, -6.0, 1.75), (2.55, -3.46, 2.42), 52, 4)


def ginko():
    """The head office (there is no other): steel letters with light behind them on polished stone."""
    stone = granite()
    for i in range(-4, 5):
        for j in range(5):
            box((1.194, 0.04, 0.794), (i * 1.2 + 0.3, 0.02, 0.4 + j * 0.8), stone, 0.002)
    box((14, 0.02, 6), (0, 0.06, 2.5), plain((0.01, 0.01, 0.01), 0.9), 0)
    steel_ = brushed((0.8, 0.79, 0.77), 0.2)
    letter = brushed((0.36, 0.31, 0.25), 0.34)
    text = 'となり町信用金庫'
    words(text, 0.5, (0.42, -0.085, 2.05), letter, BLACK, 0.028, 0.0035, width=3.05)
    words(text, 0.5, (0.42, -0.05, 2.053), glow((1, 0.74, 0.45), 26), BLACK, width=3.03)
    # The mark: six sides, like a plate of a shell, the bridge in it.
    hexa = [(-1.42 + 0.27 * math.sin(k * PI / 3), -0.085, 2.215 + 0.27 * math.cos(k * PI / 3)) for k in range(6)]
    tube(hexa, 0.032, letter, False, True)
    tube([(x, -0.052, 2.215 + (z - 2.215)) for x, _, z in hexa], 0.02, glow((1, 0.74, 0.45), 26), False, True)
    tube([(-1.42 + 0.2 * math.cos(PI * k / 12), -0.085, 2.12 + 0.2 * math.sin(PI * k / 12)) for k in range(13)], 0.026, letter)
    tube([(-1.64, -0.085, 2.12), (-1.2, -0.085, 2.12)], 0.024, letter, False)
    # The plate by the door.
    m = Mat('ginko')
    img = m.image('ginko')
    ink = m.ramp(img, (0.35, 1.0), (0.6, 0.0))
    n = m.noise(6, at=m.at((260, 2, 2)), detail=5)
    plate = m.out(color=m.mix(ink, (0.78, 0.76, 0.72), (0.03, 0.03, 0.035)), metal=m.math('SUBTRACT', 1.0, ink), rough=m.math('ADD', m.ramp(n, (0.3, 0.2), (0.75, 0.34)), m.math('MULTIPLY', ink, 0.4)), normal=m.bump(ink, -0.3, 0.001))
    box((0.6, 0.02, 0.4), (1.5, -0.012, 1.3), steel_, 0.003)
    sheet(0.59, 0.39, (1.5, -0.0225, 1.3), plate)
    # The door: glass, light behind blinds, a rail.
    b = Mat('inside')
    slat = b.math('SINE', b.math('MULTIPLY', b.n('SeparateXYZ', {'Vector': b.n('TexCoord').node.outputs['UV']}).node.outputs[1], 330.0))
    blinds = b.out(color=(0.02, 0.02, 0.02), glow=(1, 0.72, 0.42), power=b.ramp(slat, (0.3, 0.02), (0.75, 0.3)), rough=0.05, coat=1.0)
    sheet(1.3, 2.35, (2.75, -0.004, 1.18), blinds)
    for x in (2.1, 2.75, 3.4):
        box((0.05, 0.06, 2.4), (x, -0.02, 1.2), steel_, 0.004)
    box((1.35, 0.06, 0.06), (2.75, -0.02, 2.37), steel_, 0.004)
    tube([(2.62, -0.09, 0.85), (2.62, -0.09, 1.55)], 0.014, steel_, False)
    pave = tiles((0.2, 0.195, 0.19), 0.3, 0.3, 0.005, (0.08, 0.08, 0.08), 0.3, 0.0, 0.12, 'xy')
    box((16, 8, 0.1), (0, -4, -0.05), pave, 0)
    lamp((1.5, -0.55, 2.3), 5, (1, 0.8, 0.55), 0.12, (1.5, 0, 1.25))
    lamp((0, -2.6, 6.8), 300, (1, 0.95, 0.88), 1.2, (0.2, 0, 2.1))
    # Lights of the street, seen again in the stone.
    r = random.Random(9)
    for _ in range(26):
        ball(r.uniform(0.05, 0.16), (r.uniform(-12, 12), r.uniform(-16, -10), r.uniform(0.6, 5)), glow(r.choice([(1, 0.6, 0.25), (1, 0.85, 0.6), (0.6, 0.8, 1), (1, 0.2, 0.12)]), r.uniform(6, 22)))
    dusk((0.012, 0.028, 0.09), (0.2, 0.15, 0.2), 0.8)
    return WIDE, 0.25, camera((-1.2, -4.1, 1.4), (0.1, 0, 1.76), 34, 5.6, focus=(0, -0.08, 2.1)), camera((1.18, -0.82, 1.33), (1.5, 0, 1.3), 48, 5.6)


def kissa():
    """The stand of a café on a wet pavement at night."""
    box((60, 60, 0.1), (0, 10, -0.05), asphalt(1.0), 0)
    black = plain((0.02, 0.02, 0.022), 0.4, 0.3)
    f = sheet(0.5, 1.0, (0, -0.1515, 0.66), lit('kissa', 2.5, 0, tint=(1, 0.86, 0.68)), round_=0.01)
    body = box((0.55, 0.3, 1.05), (0, 0, 0.66), black, 0.02)
    foot = box((0.6, 0.4, 0.05), (0, 0, 0.1), black, 0.01)
    wheels = [ball(0.032, (a, b, 0.036), plain((0.05, 0.05, 0.05), 0.7), (0.5, 1, 1)) for a in (-0.24, 0.24) for b in (-0.14, 0.14)]
    group((0, 0, 0), (0, 0, math.radians(14)), f, body, foot, *wheels)
    tube([(0.2, 0.15, 0.1), (0.45, 0.35, 0.012), (0.95, 0.4, 0.012), (1.25, 0.95, 0.012), (1.32, 1.5, 0.3)], 0.007, black)
    # The café behind it, out of focus: a long window with round panes.
    p = Mat('pane')
    pane = p.out(color=(0, 0, 0), glow=(1, 0.47, 0.15), power=p.ramp(p.noise(3.2, detail=2), (0.36, 0.12), (0.6, 1.3)))
    wall = tiles((0.16, 0.08, 0.055), 0.22, 0.065, 0.008, rough=0.4)
    box((9, 0.3, 5), (4.72, 1.7, 2.5), wall, 0)
    for i in range(4):
        x = 0.86 + i * 0.75
        lathe([(0.27, 0), (0.33, 0.0), (0.33, 0.05), (0.27, 0.05)], (x, 1.55, 1.45), brushed((0.6, 0.55, 0.45), 0.3), turn=(PI / 2, 0, 0))
        o = ball(0.275, (x, 1.545, 1.45), pane, (1, 0.02, 1))
    lamp((2.2, 1.0, 1.6), 12, (1, 0.62, 0.3), 0.8, (1.0, 0, 0))
    # The street going away to the left.
    r = random.Random(3)
    for i in range(46):
        y = r.uniform(9, 40)
        x = -0.32 * y + r.uniform(-4, 2.2)
        ball(r.uniform(0.05, 0.13), (x, y, r.choice([0.7, 2.6, 3.2, 4.5, 5.4]) + r.uniform(-0.3, 0.3)), glow(r.choice([(1, 0.5, 0.2), (1, 0.75, 0.45), (0.3, 0.65, 1), (1, 0.12, 0.1), (0.2, 1, 0.55)]), r.uniform(25, 90)))
    for x, y, h in ((-9, 15, 7), (-13, 28, 11), (-5.5, 30, 6), (-3, 44, 9)):
        box((5, 6, h), (x, y, h / 2), concrete((0.1, 0.1, 0.11)), 0)
    lamp((-2.2, 3.2, 4.2), 130, (1, 0.72, 0.42), 0.25, (0, 0, 0))
    lamp((-2.5, -2.5, 3), 14, (0.55, 0.7, 1), 1.5, (0, 0, 0.6))
    # Rain, as long as the shutter was open.
    drop = Mat('rain').out(color=(0.8, 0.85, 0.9), glow=(0.7, 0.8, 1), power=0.12, alpha=0.4, rough=0.1)
    for _ in range(420):
        x, y, z = r.uniform(-2.2, 2.4), r.uniform(-1.6, 5), r.uniform(0, 3.4)
        tube([(x, y, z), (x + 0.004, y, z + r.uniform(0.07, 0.15))], 0.0007, drop, False, res=0)
    dusk((0.004, 0.006, 0.014), (0.02, 0.015, 0.018), 1.0)
    return TALL, 0.3, camera((-0.35, -2.75, 0.66), (0.02, 0, 0.62), 47, 1.6, focus=(0, -0.16, 0.8)), camera((-0.28, -1.05, 0.62), (0.05, -0.1, 0.44), 50, 2.8, focus=(0.04, -0.15, 0.48))


def yu():
    """Neon over the door of the bath house."""
    box((6, 0.2, 5), (0, 0.1, 2.5), tiles((0.5, 0.58, 0.6), 0.1, 0.1, 0.005, (0.2, 0.2, 0.2), 0.12, 0.0, 0.1), 0)
    neon = lambda c, p: glow(c, p)
    z0 = 2.35
    red, blue, white = neon((1, 0.05, 0.035), 15), neon((0.04, 0.2, 1), 15), neon((1, 0.8, 0.62), 9)
    # Bent round the letter, as they are.
    o = words('ゆ', 1.12, (0, -0.1, z0 - 0.42), red, 'zen-maru-gothic/900Black/ZenMaruGothic_900Black.ttf')
    o.data.fill_mode, o.data.bevel_depth = 'NONE', 0.0085
    tube([(0.66 * math.cos(a), -0.1, z0 + 0.66 * math.sin(a)) for a in [math.radians(-84 + i * 348 / 40) for i in range(41)]], 0.0085, blue)
    for i in (-1, 0, 1):
        tube([(i * 0.2 + 0.045 * math.sin(k * 0.9), -0.1, z0 + 0.8 + k * 0.045) for k in range(9)], 0.0085, white)
    # Glass feet, black ends, the wire between them, the box that hums.
    dark = plain((0.015, 0.015, 0.015), 0.5)
    glass = plain((0.6, 0.6, 0.6), 0.15)
    for a, b in ((-0.38, 0.05), (0.36, 0.0), (0.0, 0.25), (0.1, 0.1), (0.0, 0.66), (0.66, 0), (-0.66, 0), (0.42, -0.51), (-0.42, -0.51), (-0.47, 0.47), (0.47, 0.47)):
        tube([(a, 0, z0 + b), (a, -0.092, z0 + b)], 0.006, glass, False)
    for a, b in ((-0.12, -0.47), (0.07, -0.655), (-0.07, -0.655)):
        tube([(a, -0.1, z0 + b), (a, -0.02, z0 + b)], 0.013, dark, False)
    tube([(-0.12, -0.03, z0 - 0.47), (-0.3, -0.03, z0 - 0.66), (-0.72, -0.03, z0 - 0.62), (-0.86, -0.03, z0 - 0.42)], 0.005, dark)
    box((0.24, 0.12, 0.17), (-0.88, -0.06, z0 - 0.33), plain((0.3, 0.32, 0.3), 0.5, 0.4, 0.5), 0.008)
    # The board with the prices on a nail, and the blue cloth before the door.
    group((0.66, -0.03, 1.3), (math.radians(-2), math.radians(-1.2), 0), sheet(0.36, 0.6, (0, -0.0135, 0), face('fuda', 0.6, 0.3)), box((0.362, 0.026, 0.602), (0, 0, 0), wood((0.42, 0.27, 0.15), (0.25, 0.14, 0.07)), 0.003))
    cloth = Mat('cloth')
    weave = cloth.noise(300, detail=2)
    co = cloth.out(color=cloth.mix(cloth.ramp(cloth.noise(5), (0.4, 0.0), (0.8, 0.4)), (0.012, 0.03, 0.12), (0.03, 0.06, 0.18)), rough=0.95, normal=cloth.bump(weave, 0.3, 0.001))
    tube([(-1.5, -0.13, 1.5), (0.42, -0.13, 1.5)], 0.014, wood((0.4, 0.27, 0.15), along='x'), False)
    for i in range(4):
        v, fc = [], []
        for a in range(33):
            for b in range(17):
                u, w = a / 32, b / 16
                v.append((-1.44 + i * 0.455 + u * 0.44, -0.13 + 0.03 * w * math.sin(u * 13 + i * 2) + 0.012 * w * math.sin(u * 29 + i), 1.5 - w * 0.8))
        fc = [(a * 17 + b, a * 17 + b + 1, (a + 1) * 17 + b + 1, (a + 1) * 17 + b) for a in range(32) for b in range(16)]
        add('noren', v, fc, co, smooth=True)
        words('となり湯'[i], 0.34, (-1.44 + i * 0.455 + 0.22, -0.176, 0.98), plain((0.75, 0.75, 0.72), 0.95), 'yuji-syuku/400Regular/YujiSyuku_400Regular.ttf')
    box((1.9, 0.02, 1.55), (-0.52, -0.005, 0.72), Mat('door').out(color=(0.05, 0.04, 0.03), glow=(1, 0.6, 0.26), power=0.32), 0)
    dark_wood = wood((0.2, 0.11, 0.06), (0.07, 0.035, 0.02))
    for k in range(20):
        box((0.045 if k % 5 == 0 else 0.014, 0.03, 1.55), (-1.45 + k * 1.86 / 19, -0.025, 0.72), dark_wood, 0.002)
    for z in (0.05, 0.42, 1.1):
        box((1.9, 0.034, 0.05), (-0.52, -0.025, z), dark_wood, 0.002)
    lamp((0.62, -0.42, 1.86), 1.6, (1, 0.72, 0.42), 0.08, (0.62, 0, 1.3))
    lamp((0, -0.75, z0), 9, (1, 0.12, 0.1), 0.5, (0, 0, z0))
    lamp((-0.5, -1.7, 0.9), 5, (1, 0.8, 0.6), 0.6, (-0.55, 0, 1.1))
    box((20, 20, 0.1), (0, -8, -0.05), asphalt(1.0), 0)
    lamp((-3, -4, 4), 9, (0.6, 0.72, 1), 2, (0, 0, 2))
    dusk((0.006, 0.01, 0.025), (0.03, 0.025, 0.03), 1.0)
    return TALL, 0.35, camera((-0.9, -4.3, 1.6), (-0.32, 0, 1.93), 47, 4, focus=(0, -0.1, 2.3)), camera((0.9, -1.05, 1.4), (0.6, -0.04, 1.34), 50, 4)


def kouji():
    """Before the bridge that is half green and half blue."""
    pave = asphalt(0.0, (0.085, 0.085, 0.083))
    box((40, 9, 0.2), (0, -3.6, -0.1), pave, 0)
    box((40, 0.35, 0.24), (0, 1.0, 0.12), concrete(), 0.015)
    # Paint: the same rail, one colour up to the middle, the other from there.
    green, blue = plain((0.02, 0.3, 0.16), 0.38, 0, 0.35), plain((0.02, 0.13, 0.45), 0.38, 0, 0.35)
    mid = 0.62
    for a, b, p in ((-9, mid, green), (mid, 9, blue)):
        for z, r in ((1.22, 0.045), (0.95, 0.022), (0.68, 0.022), (0.41, 0.022)):
            tube([(a, 1.0, z), (b, 1.0, z)], r, p, False)
    for i in range(-5, 6):
        x = i * 1.35 + 0.1
        box((0.09, 0.07, 1.1), (x, 1.0, 0.72), green if x < mid else blue, 0.01)
    # The board on its legs.
    alu = brushed((0.6, 0.6, 0.6), 0.35)
    obs = [sheet(1.1, 1.4, (0, -0.016, 0), face('kouji', 0.35, 0.28)), box((1.1, 0.028, 1.4), (0, 0, 0), alu, 0.002)]
    for x in (-0.57, 0.57):
        obs.append(box((0.035, 0.045, 1.72), (x, 0.0, -0.13), alu, 0.004))
    for z in (0.715, -0.715):
        obs.append(box((1.18, 0.045, 0.035), (0, 0, z), alu, 0.004))
    group((-0.25, 0.0, 1.0), (math.radians(-9), 0, math.radians(-3)), *obs)
    for x in (-0.8, 0.3):
        tube([(x, 0.12, 1.5), (x, 0.62, 0.02)], 0.015, alu, False)
    bag = plain((0.16, 0.18, 0.1), 0.95, 0, 0.5)
    for x in (-0.78, 0.33):
        ball(0.2, (x, 0.02, 0.085), bag, (1, 0.72, 0.42))
        ball(0.035, (x + 0.2, 0.0, 0.1), bag)
    # Cones with a white band, and the striped bar between two of them.
    orange, band, foot = plain((0.85, 0.09, 0.02), 0.42, 0, 0.3), plain((0.8, 0.8, 0.78), 0.3, 0, 0.25), plain((0.03, 0.03, 0.03), 0.8)
    for x, y, t in ((-1.5, -0.5, 0.0), (1.05, -0.25, 0.4), (2.5, 0.1, 0.0)):
        prof = [(0.155, 0.03), (0.14, 0.06), (0.1, 0.3), (0.071, 0.47)]
        lathe(prof[:3], (x, y, 0), orange)
        lathe([(0.1005, 0.3), (0.0715, 0.47)], (x, y, 0), band)
        lathe([(0.071, 0.47), (0.032, 0.7), (0.026, 0.715), (0, 0.717)], (x, y, 0), orange)
        box((0.38, 0.38, 0.035), (x, y, 0.018), foot, 0.02, (0, 0, t))
    st = Mat('stripes')
    ob = st.n('SeparateXYZ', {'Vector': st.at((1, 1, 1))}).node.outputs
    w = st.math('GREATER_THAN', st.math('FRACT', st.math('MULTIPLY', st.math('ADD', ob[0], st.math('MULTIPLY', ob[2], 1.0)), 5.0)), 0.5)
    bar = st.out(color=st.mix(w, (0.86, 0.55, 0.01), (0.015, 0.015, 0.015)), rough=0.4)
    tube([(1.05, -0.25, 0.63), (2.5, 0.1, 0.63)], 0.019, bar, False)
    # Water, the other bank.
    wa = Mat('water')
    rip = wa.noise(1.4, at=wa.at((1, 2.6, 1)), detail=5)
    box((400, 60, 0.1), (0, 32, -4), wa.out(color=(0.02, 0.05, 0.05), rough=0.06, normal=wa.bump(rip, 0.35, 0.12)), 0)
    r = random.Random(12)
    leaves(7000, lambda q: (q.uniform(-26, 26), q.uniform(60, 63), -3.6 + abs(q.gauss(0, 1.9)) + 1.4 * math.sin(q.random() * 3)), leaf((0.05, 0.09, 0.03)), 0.95, 6)
    for i in range(13):
        h = r.uniform(3.2, 6)
        c = r.choice([(0.5, 0.47, 0.42), (0.36, 0.32, 0.28), (0.55, 0.55, 0.55)])
        x = -26 + i * 4.3
        box((r.uniform(3, 4), 5, h), (x, 68, h / 2 - 2), plain(c, 0.9), 0)
        add('roof', [(x - 2.4, 65, h - 2), (x + 2.4, 65, h - 2), (x + 2.4, 71, h - 2), (x - 2.4, 71, h - 2), (x - 2.4, 68, h - 0.4), (x + 2.4, 68, h - 0.4)], [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)], plain(r.choice([(0.09, 0.1, 0.12), (0.2, 0.09, 0.06)]), 0.7))
    sky((24, 215), 0.085, 0.6, 2.0, disc=False)
    sun((-0.55, -1, 0.75), 3.2, (1, 0.93, 0.82), 0.03)
    return WIDE, 0.75, camera((0.62, -4.0, 1.45), (0.36, 0, 0.98), 45, 4, focus=(-0.2, 0, 1)), camera((-0.02, -1.6, 1.15), (-0.13, 0, 0.93), 44, 4)


def zakkyo():
    """Five floors of a narrow house by the station, looking up at dusk."""
    wall = tiles((0.3, 0.2, 0.15), 0.23, 0.06, 0.007, rough=0.35, axis='yz')
    box((4, 26, 22), (-2.75, 9, 11), wall, 0)
    alu = brushed((0.5, 0.5, 0.5), 0.35)
    r = random.Random(6)
    for f in range(6):
        for k in range(4):
            y, z = 1.6 + k * 2.7, 3.3 + f * 2.9
            on = r.random() < 0.55
            sheet(1.7, 1.35, (-0.745, y, z), glow(r.choice([(1, 0.72, 0.4), (0.8, 0.9, 1), (1, 0.85, 0.62)]), r.uniform(0.5, 1.5)) if on else plain((0.02, 0.025, 0.035), 0.08), (0, 0, PI / 2))
            for a, b, w, h in ((0, 0.69, 1.8, 0.05), (0, -0.69, 1.8, 0.07), (-0.87, 0, 0.05, 1.4), (0.87, 0, 0.05, 1.4), (0, 0, 0.04, 1.4)):
                box((0.07, w, h), (-0.73, y + a, z + b), alu, 0)
            if r.random() < 0.6:
                box((0.32, 0.8, 0.56), (-0.56, y + 0.3, z - 1.12), plain((0.5, 0.49, 0.45), 0.6, 0, 0.5), 0.02)
    tube([(-0.7, 0.5, 0), (-0.7, 0.5, 20)], 0.05, plain((0.3, 0.27, 0.24), 0.5), False)
    # The signs, one under the other, hung on two pipes.
    zinc = steel()
    z = 9.0
    for no, power, tubes in (('z5', 1.7, 3), ('z4', 1.75, 3), ('z3', 2.4, 3), ('z2', 0, 0), ('z1', 1.9, 3)):
        # The empty floor pays for no light.
        m = lit(no, power, tubes, 'X', 0.86) if power else face(no, 0.35, 0.4)
        sheet(0.88, 1.08, (0, -0.1415, z), m)
        box((0.94, 0.28, 1.14), (0, 0, z), alu, 0.012)
        for a in (0.3, -0.3):
            tube([(-0.75, 0, z + a), (-0.4, 0, z + a)], 0.025, zinc, False)
        z -= 1.2
    tube([(-0.62, 0.05, 2.9), (-0.62, 0.05, 9.9)], 0.03, zinc, False)
    # Across the lane.
    box((6, 30, 15), (7.6, 14, 7.5), concrete((0.16, 0.16, 0.17), 2), 0)
    for f in range(5):
        for k in range(6):
            if r.random() < 0.5:
                sheet(1.3, 1.1, (4.59, 2 + k * 3.1, 2.6 + f * 2.7), glow(r.choice([(1, 0.7, 0.38), (0.75, 0.87, 1)]), r.uniform(0.6, 1.8)), (0, 0, -PI / 2))
    black = plain((0.01, 0.01, 0.01), 0.6)
    for a, b, c in ((7.6, 8.7, 0.5), (7.9, 9.3, 0.6), (8.0, 8.3, 0.4), (6.7, 7.6, 0.7)):
        tube([(-0.75, 5 + c, a + 2), (1.8, 5.5, (a + b) / 2 - c + 2), (4.6, 6, b + 2)], 0.014, black)
    lamp((1.5, -3, 1), 25, (1, 0.75, 0.5), 1.2, (0, 0, 5))
    dusk((0.03, 0.075, 0.24), (0.75, 0.33, 0.2), 0.9)
    return TALL, 0.2, camera((1.25, -5.6, 1.55), (0.3, 0, 6.35), 47, 5.6, focus=(0, 0, 6.6)), camera((0.72, -3.1, 3.7), (-0.02, 0, 5.98), 46, 4, focus=(0, -0.14, 5.9))


def stripes(a=(0.86, 0.55, 0.01), b=(0.012, 0.012, 0.012), per=4.0, slant=0.6, rough=0.4):
    """Yellow and black, as painted on things that must be seen."""
    m = Mat('stripes')
    ob = m.n('SeparateXYZ', {'Vector': m.at((1, 1, 1))}).node.outputs
    v = m.math('ADD', ob[2], m.math('MULTIPLY', ob[0], slant))
    w = m.math('GREATER_THAN', m.math('FRACT', m.math('MULTIPLY', v, per)), 0.5)
    c = m.mix(w, a, b)
    d = m.ramp(m.noise(5, detail=10), (0.48, 0.0), (0.75, 0.7))
    return m.out(color=m.mix(d, c, (0.1, 0.075, 0.05)), rough=rough)


def rod(a, b, r, mat, n=20):
    return tube([a, b], r, mat, False, res=max(3, n // 4))


def pebbles(n, where, mat, size, seed=1):
    r = random.Random(seed)
    first = add('pebble', [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 0.7), (0, 0, -0.7)],
                [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)], mat)
    first.hide_render = True
    for _ in range(n):
        o = bpy.data.objects.new('pebble', first.data)
        o.location = where(r)
        o.rotation_euler = (r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(0, 6.3))
        o.scale = (size * r.uniform(0.6, 1.5), size * r.uniform(0.5, 1.2), size * r.uniform(0.5, 1.1))
        bpy.context.collection.objects.link(o)


def house(x, y, w, h, wall, roof, snow=False, lights=0, seed=0):
    """A house a long way off, gable to the front."""
    r = random.Random(seed)
    box((w, 4, h), (x, y, h / 2), plain(wall, 0.85), 0)
    rm = plain((0.8, 0.82, 0.86) if snow else roof, 0.8, 0, 0.1)
    v = [(x - w / 2 - 0.3, y - 2.3, h), (x + w / 2 + 0.3, y - 2.3, h), (x + w / 2 + 0.3, y + 2.3, h), (x - w / 2 - 0.3, y + 2.3, h), (x - w / 2 - 0.3, y, h + 1.1), (x + w / 2 + 0.3, y, h + 1.1)]
    add('roof', v, [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)], rm)
    for k in range(3):
        for f in range(int(h // 2.4)):
            on = r.random() < lights
            if snow:
                wx, wz = x - w / 3 + k * w / 3, 1.3 + f * 2.4
                box((0.82, 0.04, 0.92), (wx, y - 1.995, wz), plain((0.6, 0.6, 0.58), 0.5), 0.01)
                box((0.9, 0.14, 0.06), (wx, y - 2.04, wz - 0.48), plain((0.8, 0.82, 0.86), 0.7), 0.02)
                box((0.04, 0.02, 0.82), (wx, y - 2.02, wz), plain((0.6, 0.6, 0.58), 0.5), 0)
            sheet(0.7, 0.8, (x - w / 3 + k * w / 3, y - 2.017 if snow else y - 2.01, 1.3 + f * 2.4), glow((1, 0.68, 0.34), r.uniform(0.8, 2.2)) if on else plain((0.03, 0.04, 0.06), 0.1))


def tsukigime():
    """A car park by the month, the first thin snow, the sun not long up."""
    g = Mat('snowground')
    sx = g.n('SeparateXYZ', {'Vector': g.at()}).node.outputs
    cover = g.ramp(g.noise(0.9, detail=14, rough=0.72), (0.36, 0.0), (0.54, 1.0))
    for x0 in (-2.75, -1.55, 0.35, 1.5):
        off = g.math('ABSOLUTE', g.math('SUBTRACT', g.math('ADD', sx[0], g.math('MULTIPLY', g.noise(0.35, detail=1), 0.7)), x0 + 0.35))
        cover = g.math('MULTIPLY', cover, g.ramp(off, (0.07, 0.12), (0.16, 1.0)))
    cover = g.math('MAXIMUM', cover, g.ramp(g.noise(60, detail=3), (0.6, 0.0), (0.7, 0.5)))
    grain = g.noise(90, detail=8)
    ground = g.out(color=g.mix(cover, (0.035, 0.035, 0.04), (0.72, 0.75, 0.8)), rough=g.ramp(cover, (0.0, 0.55), (1.0, 0.8)),
                   normal=g.bump(g.math('ADD', cover, g.math('MULTIPLY', grain, 0.5)), 0.6, 0.012))
    box((60, 60, 0.1), (0, 20, -0.05), ground, 0)
    white = plain((0.75, 0.75, 0.7), 0.7, 0, 0.5)
    snow = plain((0.82, 0.84, 0.88), 0.75, 0, 0.04)
    for x in (-3.9, -1.55, 0.8, 3.15, 5.5):
        box((0.1, 4.6, 0.006), (x, 3.5, 0.004), white, 0)
    for x in (-2.7, -0.4, 1.95, 4.3):
        box((1.3, 0.16, 0.12), (x, 5.2, 0.06), concrete(), 0.02)
        box((1.28, 0.15, 0.035), (x, 5.2, 0.13), snow, 0.016)
    # The fence: green wire, welded in long squares.
    green = plain((0.012, 0.16, 0.09), 0.35, 0.3, 0.45)
    k = -3.3
    while k < 3.6:
        rod((k, 0.03, 0.08), (k, 0.03, 1.56), 0.0026, green, 12)
        k += 0.075
    for z in (0.1, 0.16, 0.34, 0.52, 0.7, 0.88, 1.06, 1.24, 1.42, 1.48, 1.55):
        rod((-3.3, 0.028, z), (3.6, 0.028, z), 0.0032, green, 12)
    for x in (-2.55, -0.72, 1.11, 2.94):
        rod((x, 0.07, 0), (x, 0.07, 1.62), 0.028, green)
        ball(0.031, (x, 0.07, 1.62), green, (1, 1, 0.6))
        ball(0.035, (x, 0.07, 1.64), snow, (1, 1, 0.7))
    bolt = plain((0.12, 0.07, 0.04), 0.6, 0.6)
    for name, w, h, z, seed in (('tsukigime', 1.2, 0.4267, 1.34, 3.0), ('kukaku', 0.84, 0.56, 0.77, 5.0)):
        nails = [(0.035, 0.035, 0.012), (w - 0.035, 0.035, 0.016), (0.035, h - 0.035, 0.014), (w - 0.035, h - 0.035, 0.012)]
        pl = sheet(w, h, (0, -0.0065, 0), enamel(name, (w, h), nails, seed, 0.6, 80.0), round_=0.014)
        bk = box((w, 0.006, h), (0, -0.003, 0), brushed((0.5, 0.5, 0.5), 0.4), 0.001)
        heads = [ball(0.008, (a - w / 2, -0.008, b - h / 2), bolt, (1, 0.5, 1)) for a, b, _ in nails]
        group((0.02, -0.012, z), (0, math.radians(0.8 if seed == 3 else -0.7), 0), pl, bk, *heads)
    # Snow lying along the top of the big board.
    r = random.Random(8)
    for i in range(40):
        x = -0.55 + i * 0.028 + r.uniform(-0.008, 0.008)
        ball(r.uniform(0.014, 0.024), (x, -0.012, 1.553 - x * 0.014), snow, (1.3, 0.7, r.uniform(0.45, 0.7)))
    # In the spaces: the one that was parked without asking,
    sn = plain((0.84, 0.86, 0.9), 0.7, 0, 0.03)
    coal = plain((0.015, 0.012, 0.01), 0.8)
    sx_, sy_ = 1.82, 2.0
    ball(0.34, (sx_, sy_, 0.3), sn, (1, 1, 0.9)); ball(0.22, (sx_, sy_, 0.75), sn)
    for dx in (-0.075, 0.075):
        ball(0.025, (sx_ + dx - 0.04, sy_ - 0.21, 0.8), coal)
    lathe([(0.17, 0), (0.13, 0.19), (0, 0.19)], (sx_, sy_, 0.92), plain((0.55, 0.04, 0.02), 0.4, 0.2), turn=(0.06, -0.14, 0))
    for side in (-1, 1):
        tube([(sx_ + side * 0.28, sy_, 0.42), (sx_ + side * 0.62, sy_, 0.66), (sx_ + side * 0.72, sy_, 0.8)], 0.011, wood())
    # the sled,
    wd = wood((0.45, 0.24, 0.1), (0.2, 0.09, 0.04), along='x')
    red = plain((0.45, 0.02, 0.015), 0.35, 0.3, 0.4)
    obs = [tube([(-0.62, y, 0.3), (-0.55, y, 0.08), (-0.3, y, 0.02), (0.45, y, 0.02), (0.6, y, 0.08)], 0.018, red) for y in (-0.22, 0.22)]
    obs += [box((0.85, 0.09, 0.03), (0.08, y, 0.2), wd, 0.006) for y in (-0.19, -0.065, 0.065, 0.19)]
    obs += [rod((x, y, 0.02), (x, y, 0.19), 0.014, red) for x in (-0.25, 0.4) for y in (-0.22, 0.22)]
    group((-1.18, 1.75, 0.01), (0, 0, math.radians(-22)), *obs)
    # and the pole that stands in number 2.
    rod((-0.55, 4.3, 0), (-0.55, 4.3, 7), 0.15, concrete((0.3, 0.28, 0.25)))
    lathe([(0.153, 0.3), (0.153, 1.5)], (-0.55, 4.3, 0), stripes(per=3.3, slant=0.9))
    # The wall behind and the houses.
    block = tiles((0.34, 0.33, 0.31), 0.4, 0.2, 0.012, (0.18, 0.18, 0.17), 0.85, uneven=0.08)
    box((30, 0.15, 1.0), (0, 8.0, 0.5), block, 0)
    box((30, 0.19, 0.07), (0, 8.0, 1.035), snow, 0.02)
    for i, (x, w, h) in enumerate(((-9, 4.5, 3), (-3.6, 4, 2.6), (1.2, 3.6, 3.2), (6.0, 4.4, 2.7), (11.5, 4, 3.4))):
        house(x, 13 + i % 2 * 2, w, h, ((0.55, 0.5, 0.42), (0.3, 0.33, 0.37), (0.62, 0.6, 0.56))[i % 3], (0.1, 0.1, 0.12), True, 0.0, i)
    sky((14, 135), 0.1, 0.0, 1.6, disc=False)
    d = Vector((-0.75, -0.6, 0.34)).normalized()
    sun(d, 4.2, (1, 0.74, 0.45), 0.012)
    return WIDE, -0.25, camera((-0.8, -3.3, 1.9), (0.1, 0, 0.94), 43, 2.8, focus=(0, -0.02, 1.1)), camera((-0.3, -1.3, 1.02), (0.02, 0, 0.77), 50, 2.4, focus=(0.0, -0.02, 0.77))


def fumikiri():
    """A small level crossing after the sun has gone."""
    road = asphalt(0.0, (0.06, 0.06, 0.062))
    box((30, 7.4, 0.1), (0, -2.6, -0.05), road, 0)
    box((30, 30, 0.1), (0, 19, -0.05), road, 0)
    stone = plain((0.16, 0.13, 0.11), 0.95, 0, 0.5)
    box((40, 2.8, 0.06), (0, 2.45, -0.09), stone, 0)
    pebbles(5000, lambda q: (q.uniform(-7, 7), q.uniform(1.1, 3.8), q.uniform(-0.05, -0.02)), stone, 0.035, 3)
    rail = brushed((0.45, 0.4, 0.36), 0.3, (2, 260, 2))
    rusty = plain((0.1, 0.045, 0.02), 0.7, 0.5, 0.4)
    for y in (1.9, 2.97):
        box((40, 0.035, 0.09), (0, y, 0.02), rusty, 0.004)
        box((40, 0.065, 0.035), (0, y, 0.08), rail, 0.008)
    tie = wood((0.11, 0.075, 0.05), (0.03, 0.022, 0.018), along='x')
    for i in range(-20, 21):
        box((0.2, 2.0, 0.06), (i * 0.55, 2.43, -0.035), tie, 0.008)
    plank = concrete((0.17, 0.165, 0.155))
    for y0, d in ((1.4, 0.8), (2.43, 0.9), (3.45, 0.8)):
        box((2.9, d, 0.08), (-1.45, y0, 0.035), plank, 0.01)
    white = plain((0.7, 0.7, 0.68), 0.7, 0, 0.45)
    box((2.6, 0.22, 0.004), (-1.4, -0.75, 0.003), white, 0)
    box((0.11, 9, 0.004), (0.12, -3.2, 0.003), white, 0)
    # The post: striped, the two boards crossed at its head, the two lamps.
    st = stripes(per=2.6, slant=0.8)
    black = plain((0.012, 0.012, 0.012), 0.45, 0.2, 0.3)
    px, py = 0.2, 0.0
    rod((px, py, 0), (px, py, 3.42), 0.072, st)
    box((0.34, 0.3, 0.2), (px, py, 0.08), concrete(), 0.03)
    for a in (48, -48):
        o = box((1.34, 0.035, 0.17), (px, py - 0.085 - (0.02 if a > 0 else -0.02), 3.05), stripes(per=3.4, slant=0.0 if a > 0 else 0.0), 0.012, (0, math.radians(a), 0))
        o.data.materials[0] = stripes(per=4.2, slant=1.0)
    ball(0.024, (px, py - 0.13, 3.05), brushed((0.3, 0.3, 0.3), 0.4), (1, 0.5, 1))
    # The bell on top.
    lathe([(0.13, 0), (0.125, 0.06), (0.08, 0.12), (0, 0.135)], (px, py, 3.42), brushed((0.22, 0.22, 0.22), 0.4))
    box((0.62, 0.06, 0.07), (px, py - 0.08, 2.3), black, 0.01)
    for dx, on in ((-0.27, True), (0.27, False)):
        lathe([(0, 0), (0.165, 0.0), (0.165, 0.05), (0.11, 0.09)], (px + dx, py - 0.07, 2.3), black, turn=(PI / 2, 0, 0))
        ball(0.105, (px + dx, py - 0.15, 2.3), glow((1, 0.018, 0.006), 9.0) if on else plain((0.13, 0.008, 0.006), 0.12, 0, 0.3, coat_weight=1.0) if False else plain((0.14, 0.008, 0.006), 0.1, 0, 0.3), (1, 0.34, 1))
        # The hood over it.
        v, fc = [], []
        for i in range(17):
            a = math.radians(5 + i * 170 / 16)
            for dy in (-0.15, -0.3):
                rr = 0.128
                v.append((px + dx + rr * math.cos(a), py + dy + (0.07 if dy < -0.2 and (i < 3 or i > 13) else 0), 2.3 + rr * math.sin(a)))
            if i:
                k = 2 * i
                fc.append((k - 2, k, k + 1, k - 1))
        add('hood', v, fc, black, smooth=True)
    lamp((px - 0.27, py - 0.4, 2.3), 5.0, (1, 0.03, 0.01), 0.14, (px - 0.1, 1, 2.0))
    lamp((px - 0.27, py - 0.5, 2.3), 2.5, (1, 0.03, 0.01), 0.1, (px - 0.27, 0, 2.3))
    box((0.46, 0.1, 0.22), (px, py - 0.06, 1.89), black, 0.012)
    am = Mat('yajirushi')
    img = am.image('yajirushi')
    sheet(0.4, 0.174, (px, py - 0.112, 1.89), am.out(color=(0.01, 0.01, 0.01), glow=img, power=4.0, rough=0.15))
    # The barrier, down.
    yb = plain((0.3, 0.3, 0.28), 0.5, 0.3, 0.4)
    box((0.3, 0.3, 0.95), (0.56, 0.45, 0.48), yb, 0.03)
    o = rod((0.6, 0.27, 0.94), (-2.9, 0.27, 0.98), 0.035, stripes(per=2.2, slant=1.0))
    for x in (-0.6, -1.5):
        rod((x, 0.27, 0.93), (x, 0.27, 0.62), 0.008, stripes(per=9, slant=0))
    # The button, on its own post in front.
    bx, by = 0.73, -0.62
    rod((bx, by + 0.05, 0), (bx, by + 0.05, 1.85), 0.036, st)
    orange = plain((0.75, 0.2, 0.01), 0.4, 0, 0.4)
    box((0.3, 0.15, 0.3), (bx, by - 0.04, 1.68), orange, 0.035)
    lathe([(0.088, 0), (0.088, 0.02), (0.07, 0.024)], (bx, by - 0.114, 1.68), brushed((0.5, 0.5, 0.5), 0.35), turn=(PI / 2, 0, 0))
    lathe([(0.064, 0), (0.062, 0.035), (0.045, 0.05), (0, 0.054)], (bx, by - 0.134, 1.68), plain((0.6, 0.015, 0.008), 0.25, 0, 0.3), turn=(PI / 2, 0, 0))
    nails = [(0.02, 0.45, 0.01), (0.33, 0.45, 0.012), (0.02, 0.02, 0.012), (0.33, 0.02, 0.01)]
    sheet(0.35, 0.455, (bx, by - 0.03, 1.25), enamel('hijou', (0.35, 0.455), nails, 9.0, 0.55, 110.0), round_=0.012)
    box((0.35, 0.008, 0.455), (bx, by - 0.024, 1.25), plain((0.06, 0.04, 0.03), 0.7), 0.001)
    for a, b, _ in nails:
        ball(0.007, (bx + a - 0.175, by - 0.033, 1.25 + b - 0.2275), rusty, (1, 0.5, 1))
    # The other side of the line.
    rod((-2.75, 4.3, 0), (-2.75, 4.3, 3.2), 0.07, st)
    for a in (48, -48):
        box((1.3, 0.035, 0.17), (-2.75, 4.21, 2.9), st, 0.01, (0, math.radians(a), 0))
    for dx in (-0.27, 0.27):
        ball(0.1, (-2.75 + dx, 4.2, 2.2), glow((1, 0.02, 0.008), 7) if dx > 0 else black, (1, 0.35, 1))
    grey = concrete((0.2, 0.19, 0.18))
    for x, y in ((-3.6, 8), (-4.6, 19), (-5.8, 34)):
        rod((x, y, 0), (x, y, 8), 0.13, grey)
        box((1.3, 0.07, 0.07), (x, y, 7.5), black, 0)
    lamp((-3.3, 8, 6.2), 90, (1, 0.8, 0.55), 0.15, (-3, 7, 0))
    ball(0.11, (-3.35, 7.9, 6.25), glow((1, 0.82, 0.55), 30))
    wire = plain((0.008, 0.008, 0.008), 0.6)
    for x, z in ((-0.55, 0.0), (0.55, -0.35)):
        tube([(-3.6 + x, 8, 7.55 + z), (-1.6 + x, 3, 5.6 + z), (1.4 + x, -2.5, 5.2 + z)], 0.009, wire)
    tube([(-14, 3.6, 4.9), (0, 3.7, 4.55), (14, 3.6, 4.9)], 0.012, wire)
    tube([(-14, 3.9, 4.35), (0, 4.0, 4.0), (14, 3.9, 4.35)], 0.008, wire)
    for i, (x, y, w, h) in enumerate(((-13, 26, 5, 3), (-8.5, 30, 4.4, 5), (3.9, 24, 4.6, 3.0), (9.6, 24, 5, 5.2), (-20, 40, 8, 4), (14, 36, 7, 3), (1, 48, 6, 3.5))):
        house(x, y, w, h, (0.07, 0.07, 0.085), (0.02, 0.02, 0.028), False, 0.22, i + 20)
    leaves(2600, lambda q: (q.gauss(5.2, 0.8), q.gauss(8, 0.8), max(0.0, q.gauss(0.6, 0.45))), leaf((0.02, 0.05, 0.018)), 0.14, 7)
    lamp((-3.4, -4.5, 4.5), 130, (0.62, 0.74, 1), 1.6, (0.2, 0, 1.8))
    lamp((3.5, -3.0, 3.0), 40, (1, 0.76, 0.5), 0.5, (0.5, 0, 1.4))
    dusk((0.018, 0.055, 0.19), (0.42, 0.25, 0.26), 1.0)
    return TALL, 0.25, camera((-0.35, -5.9, 1.45), (0.0, 0, 1.92), 56, 3.2, focus=(0.2, -0.1, 2.3)), camera((0.46, -2.3, 1.42), (0.72, -0.62, 1.4), 70, 2.8, focus=(0.73, -0.66, 1.3))


def juku():
    """A cram school over a shuttered shop, a long way past supper."""
    wall = tiles((0.33, 0.29, 0.24), 0.23, 0.065, 0.007, (0.2, 0.19, 0.17), 0.45)
    # The front, with the window left open: x −1.45…1.45, z 3.0…4.85.
    box((3.0, 0.2, 9), (-2.95, 0.1, 4.5), wall, 0)
    box((3.0, 0.2, 9), (2.95, 0.1, 4.5), wall, 0)
    box((2.9, 0.2, 0.42), (0, 0.1, 2.79), wall, 0)
    box((2.9, 0.2, 3.85), (0, 0.1, 7.08), wall, 0)
    alu = brushed((0.42, 0.42, 0.43), 0.35)
    for x in (-1.45, -0.483, 0.483, 1.45):
        box((0.05, 0.08, 0.92), (x, 0.03, 3.46), alu, 0.005)
    for x in (-1.45, 1.45):
        box((0.05, 0.08, 1.27), (x, 0.03, 4.53), alu, 0.005)
    for z in (3.0, 3.92, 5.15):
        box((2.95, 0.08, 0.045), (0, 0.03, z), alu, 0.005)
    box((3.05, 0.22, 0.07), (0, -0.04, 2.96), concrete(), 0.01)
    # The room: ceiling with tubes, a back wall with a board and shelves, heads bent over desks.
    room = plain((0.62, 0.6, 0.52), 0.85, 0, 0.1)
    box((4, 0.1, 3), (0, 2.6, 4.0), room, 0)
    box((4, 2.5, 0.1), (0, 1.4, 5.38), room, 0)
    box((4, 2.5, 0.1), (0, 1.4, 2.7), plain((0.2, 0.15, 0.1), 0.6), 0)
    for x in (-2.0, 2.0):
        box((0.1, 2.5, 2.5), (x, 1.4, 3.9), room, 0)
    for x in (-0.85, 0.85):
        box((1.1, 0.12, 0.03), (x, 1.0, 5.3), glow((0.92, 0.97, 1.0), 13), 0)
    box((1.7, 0.04, 0.8), (-0.45, 2.53, 3.95), plain((0.82, 0.84, 0.82), 0.2), 0.01)
    r = random.Random(5)
    for k, z0 in enumerate((3.25, 3.75, 4.25)):
        box((0.95, 0.25, 0.03), (1.15, 2.42, z0), wood((0.4, 0.27, 0.15), along='x'), 0)
        x = 0.72
        while x < 1.58:
            w, h = r.uniform(0.03, 0.065), r.uniform(0.24, 0.36)
            box((w * 0.9, 0.2, h), (x + w / 2, 2.4, z0 + 0.02 + h / 2), plain(r.choice([(0.4, 0.05, 0.03), (0.03, 0.12, 0.3), (0.05, 0.22, 0.1), (0.6, 0.45, 0.05), (0.5, 0.5, 0.46)]), 0.6), 0.004)
            x += w
    lathe([(0.17, 0), (0.17, 0.03)], (0.42, 2.5, 4.55), plain((0.82, 0.82, 0.8), 0.4), turn=(PI / 2, 0, 0))
    rod((0.42, 2.45, 4.55), (0.42, 2.45, 4.68), 0.007, plain((0.01, 0.01, 0.01)))
    rod((0.42, 2.45, 4.55), (0.5, 2.45, 4.52), 0.008, plain((0.01, 0.01, 0.01)))
    hair = plain((0.012, 0.009, 0.007), 0.6)
    for x, y, c in ((-0.95, 0.75, (0.1, 0.02, 0.02)), (0.15, 0.95, (0.03, 0.06, 0.14)), (0.95, 0.7, (0.1, 0.1, 0.1))):
        ball(0.115, (x, y, 3.27), hair, (1, 1, 1.05))
        ball(0.2, (x, y + 0.04, 2.95), plain(c, 0.8), (1.15, 0.7, 1.0))
        box((0.6, 0.35, 0.03), (x, y - 0.3, 2.98), wood((0.45, 0.3, 0.16), along='x'), 0.005)
    # Letters cut out of red film, stuck on the glass.
    film = plain((0.42, 0.012, 0.01), 0.3, 0, 0.25)
    edge = plain((0.85, 0.8, 0.7), 0.5)
    words('となり町', 0.4, (0, -0.02, 4.6), film, BLACK, width=1.9)
    words('ゼミナール', 0.45, (0, -0.02, 4.06), film, BLACK, width=2.66)
    def paper(name, w, h, x, z, power, tilt):
        m = Mat(name)
        img = m.image(name)
        mt = m.out(color=m.mix(0.62, img, (0.0, 0.0, 0.0)), glow=img, power=power, rough=0.6)
        obs = [sheet(w, h, (0, 0, 0), mt)]
        tape = plain((0.55, 0.48, 0.3), 0.25, 0, 0.1)
        for a in (-1, 1):
            obs.append(box((0.07, 0.003, 0.028), (a * (w / 2 - 0.012), -0.003, h / 2 - 0.012), tape, 0, (0, a * 0.75, 0)))
        group((x, -0.035, z), (0, math.radians(tilt), 0), *obs)
    paper('goukaku', 0.5, 0.689, -0.93, 3.43, 0.55, -1.2)
    paper('kamiA', 0.3, 0.43, 0.72, 3.33, 0.5, 2.0)
    paper('kamiB', 0.3, 0.43, 1.11, 3.32, 0.5, -1.5)
    # The sill's long stains.
    stain = Mat('stain').out(color=(0.03, 0.025, 0.02), alpha=0.3, rough=0.9)
    for x, l in ((-1.47, 0.5), (-1.3, 0.22), (1.44, 0.62), (0.6, 0.17)):
        sheet(0.035, l, (x, -0.002, 2.93 - l / 2), stain)
    # The floor below: a shutter down, the way to the stairs, its little board.
    sh = brushed((0.3, 0.31, 0.32), 0.45)
    for i in range(30):
        box((2.5, 0.035, 0.07), (-0.35, -0.01, 0.06 + i * 0.076), sh, 0.022)
    box((2.66, 0.2, 0.28), (-0.35, -0.06, 2.42), brushed((0.35, 0.33, 0.3), 0.5), 0.02)
    box((0.85, 0.02, 2.3), (1.55, -0.005, 1.15), Mat('stairs').out(color=(0.05, 0.05, 0.05), glow=(0.8, 0.9, 0.75), power=0.45), 0)
    for i in range(9):
        box((0.8, 0.14, 0.05), (1.55, -0.03, 0.14 + i * 0.2), concrete((0.25, 0.25, 0.23)), 0.008)
    rod((1.2, -0.1, 0.8), (1.9, -0.1, 2.0), 0.018, alu)
    sheet(0.36, 0.504, (2.3, -0.012, 1.7), face('kaidan', 0.3, 0.35))
    rod((-1.9, -0.07, 0), (-1.9, -0.07, 9), 0.045, plain((0.2, 0.19, 0.18), 0.5, 0.2, 0.4))
    ac = plain((0.5, 0.49, 0.45), 0.6, 0, 0.55)
    box((0.72, 0.3, 0.52), (2.2, -0.17, 3.35), ac, 0.025)
    for i in range(9):
        rod((1.98 + i * 0.04, -0.33, 3.15), (1.98 + i * 0.04, -0.33, 3.55), 0.006, plain((0.05, 0.05, 0.05), 0.5))
    tube([(1.84, -0.1, 3.2), (1.7, -0.06, 2.9), (1.72, -0.04, 2.5)], 0.016, plain((0.45, 0.43, 0.38), 0.6))
    box((12, 8, 0.1), (0, -4, -0.05), asphalt(0.6), 0)
    wire = plain((0.008, 0.008, 0.008), 0.6)
    tube([(-4, -1.6, 4.9), (0, -1.6, 5.02), (4, -1.6, 5.35)], 0.01, wire)
    tube([(-4, -1.9, 5.45), (0, -1.9, 5.3), (4, -1.9, 5.5)], 0.007, wire)
    lamp((-3.2, -2.6, 5.6), 90, (0.66, 0.78, 1), 0.3, (0, 0, 2.4))
    lamp((2.8, -2.2, 1.2), 14, (1, 0.7, 0.42), 0.4, (0.5, 0, 1.2))
    r = random.Random(31)
    soot = Mat('soot').out(color=(0.02, 0.018, 0.015), alpha=0.22, rough=0.9)
    for _ in range(26):
        x, z = r.uniform(-2.4, 2.6), r.choice([2.56, 5.2, 7.0, 2.56])
        l = r.uniform(0.15, 0.7) if abs(x) > 1.5 or z > 5 else r.uniform(0.05, 0.14)
        sheet(r.uniform(0.012, 0.05), l, (x, -0.0015, z - l / 2), soot)
    lamp((0, -0.5, 3.6), 7, (1, 0.93, 0.78), 1.6, (0, -3, 1.0))
    dusk((0.004, 0.01, 0.035), (0.04, 0.035, 0.06), 1.0)
    return TALL, 0.0, camera((0.8, -6.2, 1.5), (-0.02, 0, 3.68), 66, 2.8, focus=(0, 0, 4.2)), camera((-0.62, -2.05, 3.02), (-0.86, -0.03, 3.43), 82, 2.8, focus=(-0.93, -0.035, 3.43))


def cleaning():
    """A dry cleaner's on a grey day."""
    mortar = concrete((0.55, 0.53, 0.48), 1.4)
    box((1.6, 0.2, 3.9), (-2.95, 0.1, 1.95), mortar, 0)
    box((1.6, 0.2, 3.9), (2.95, 0.1, 1.95), mortar, 0)
    box((4.4, 0.2, 1.4), (0, 0.12, 3.2), tiles((0.36, 0.4, 0.38), 0.1, 0.1, 0.005, (0.28, 0.28, 0.26), 0.25), 0)
    f = sheet(4.3, 0.782, (0, -0.101, 2.9), face('cleaning', 0.35, 0.95, dots=300))
    box((4.34, 0.11, 0.8), (0, -0.044, 2.9), brushed((0.5, 0.5, 0.5), 0.45), 0.008)
    f.location.y = -0.102
    alu = brushed((0.6, 0.6, 0.6), 0.35)
    # Behind the glass: a pale room, a counter, a rail of washed shirts in bags.
    room = plain((0.3, 0.29, 0.23), 0.85, 0, 0.3)
    box((4.6, 0.1, 2.6), (0, 2.1, 1.2), room, 0)
    box((4.6, 2.1, 0.1), (0, 1.1, 2.45), room, 0)
    box((4.6, 2.1, 0.06), (0, 1.1, -0.02), plain((0.2, 0.18, 0.15), 0.5), 0)
    box((1.3, 0.05, 0.035), (-1.1, 0.7, 2.36), glow((0.95, 0.98, 1), 9), 0)
    box((1.3, 0.05, 0.035), (0.9, 0.9, 2.36), glow((0.95, 0.98, 1), 9), 0)
    lamp((-0.3, 0.6, 2.25), 22, (1, 0.95, 0.86), 1.0, (-0.3, 1.2, 0.5))
    for x in (-2.31, 2.31):
        box((0.06, 2.1, 2.5), (x, 1.1, 1.22), room, 0)
    rod((-2.1, 0.55, 1.93), (0.55, 0.55, 1.93), 0.014, alu)
    r = random.Random(7)
    x = -2.0
    while x < 0.45:
        c = r.choice([(0.82, 0.83, 0.84), (0.82, 0.83, 0.84), (0.35, 0.45, 0.65), (0.05, 0.06, 0.1), (0.5, 0.36, 0.22), (0.62, 0.2, 0.2)])
        t = r.uniform(-0.5, 0.5)
        long = r.uniform(0.7, 1.0)
        pts = [(-0.035, 0), (-0.2, -0.09), (-0.22, -0.3), (-0.16, -0.3), (-0.17, -long), (0.17, -long), (0.16, -0.3), (0.22, -0.3), (0.2, -0.09), (0.035, 0)]
        o = add('shirt', [(a, 0, b) for a, b in pts], [tuple(range(len(pts)))], plain(c, 0.35, 0, 0.25))
        o.location, o.rotation_euler = (x, 0.55 + r.uniform(-0.03, 0.03), 1.86), (0, 0, -0.5 + t * 0.3)
        tube([(x, 0.55, 1.86), (x, 0.55, 1.93), (x + 0.02, 0.55, 1.95)], 0.003, alu, False)
        x += r.uniform(0.15, 0.2)
    box((1.5, 0.45, 0.95), (1.2, 0.75, 0.47), wood((0.5, 0.34, 0.19), (0.3, 0.18, 0.1), along='x'), 0.01)
    box((1.56, 0.5, 0.04), (1.2, 0.75, 0.96), plain((0.6, 0.6, 0.56), 0.3), 0.006)
    for i in range(3):
        box((0.34, 0.26, 0.055), (0.8, 0.72, 1.01 + i * 0.058), plain(((0.8, 0.82, 0.84), (0.45, 0.55, 0.75), (0.82, 0.8, 0.74))[i], 0.6), 0.015)
    # On the back wall: parcels on shelves, a clock, last month's calendar.
    for z0 in (0.75, 1.3):
        box((1.3, 0.3, 0.035), (1.35, 1.93, z0), wood((0.35, 0.22, 0.12), along='x'), 0)
        x = 0.76
        while x < 1.9:
            w, h = r.uniform(0.16, 0.3), r.uniform(0.09, 0.3)
            box((w, 0.24, h), (x + w / 2, 1.9, z0 + 0.02 + h / 2), plain(r.choice([(0.42, 0.28, 0.14), (0.62, 0.64, 0.66), (0.2, 0.3, 0.45), (0.5, 0.36, 0.22)]), 0.7, 0, 0.3), 0.02)
            x += w + 0.02
    lathe([(0.16, 0), (0.16, 0.03)], (1.0, 2.04, 1.96), plain((0.8, 0.8, 0.77), 0.4), turn=(PI / 2, 0, 0))
    rod((1.0, 1.99, 1.96), (1.0, 1.99, 2.08), 0.008, plain((0.01, 0.01, 0.01)))
    rod((1.0, 1.99, 1.96), (1.09, 1.99, 1.93), 0.01, plain((0.01, 0.01, 0.01)))
    box((0.34, 0.01, 0.48), (1.75, 2.04, 1.9), plain((0.75, 0.73, 0.68), 0.7), 0)
    box((0.34, 0.012, 0.13), (1.75, 2.035, 2.075), plain((0.5, 0.03, 0.02), 0.6), 0)
    # The glass: nearly nothing, but the grey sky in it.
    g = Mat('glass')
    sheet(4.36, 2.3, (0, -0.012, 1.17), g.out(color=(0.9, 0.94, 0.95), rough=0.02, alpha=0.09, spec=1.0))
    for x in (-2.17, -0.72, 0.72, 2.17):
        box((0.065, 0.09, 2.35), (x, -0.01, 1.17), alu, 0.008)
    for z in (0.04, 2.33):
        box((4.4, 0.095, 0.08), (0, -0.01, z), alu, 0.008)
    box((1.4, 0.07, 0.05), (1.44, -0.02, 0.28), alu, 0.006)
    tube([(0.86, -0.09, 0.85), (0.86, -0.09, 1.45)], 0.017, alu, False)
    words('集配いたします', 0.15, (-1.445, -0.02, 0.36), plain((0.02, 0.1, 0.35), 0.4), BOLD, width=1.2)
    words('引く', 0.16, (1.1, -0.02, 1.2), plain((0.35, 0.02, 0.02), 0.4), BOLD)
    # The board on the pavement.
    bx, by = -0.55, -1.0
    steel_ = plain((0.05, 0.055, 0.065), 0.45, 0.6, 0.5)
    obs = [sheet(0.6, 0.767, (0, -0.014, 0), face('nedan', 0.3, 0.32)), box((0.62, 0.025, 0.79), (0, 0, 0), steel_, 0.006)]
    for x in (-0.3, 0.3):
        obs.append(rod((x, 0.0, -0.53), (x, 0.0, 0.41), 0.014, steel_))
    group((bx, by, 0.6), (math.radians(-10), 0, math.radians(-9)), *obs)
    for x in (-0.29, 0.29):
        rod((bx + x * 0.99, by + 0.36, 0.02), (bx + x * 0.99, by + 0.07, 0.95), 0.012, steel_)
    # A pot by the door, a meter box, a pipe.
    lathe([(0.14, 0), (0.2, 0.34), (0.215, 0.36), (0.18, 0.36), (0.0, 0.33)], (2.45, -0.45, 0), plain((0.4, 0.14, 0.07), 0.8, 0, 0.45))
    leaves(420, lambda q: (q.gauss(2.45, 0.11), q.gauss(-0.45, 0.09), 0.4 + abs(q.gauss(0, 0.17))), leaf((0.035, 0.09, 0.025)), 0.11, 2)
    box((0.3, 0.12, 0.4), (2.6, -0.06, 1.55), plain((0.45, 0.45, 0.42), 0.55, 0.2, 0.5), 0.02)
    tube([(2.6, -0.03, 1.75), (2.6, -0.03, 2.6), (2.35, -0.03, 3.6), (2.35, -0.03, 5)], 0.02, plain((0.3, 0.3, 0.28), 0.5, 0, 0.4), False)
    # Upstairs.
    box((7.6, 0.3, 0.16), (0, 0.06, 3.95), concrete((0.2, 0.2, 0.2)), 0.02)
    for x, w, h in ((-5.6, 3.2, 3.1), (5.4, 3.0, 4.6), (-9.0, 3.4, 4.0)):
        box((w, 2, h), (x, 1.0, h / 2), concrete(((0.3, 0.22, 0.16) if x < 0 else (0.22, 0.25, 0.28)), 2), 0)
        sheet(1.1, 0.8, (x, -0.012, h * 0.62), plain((0.035, 0.05, 0.065), 0.06))
    # The awning, rolled out a little: blue and white.
    am = Mat('awning')
    ax = am.n('SeparateXYZ', {'Vector': am.at()}).node.outputs[0]
    band_ = am.math('GREATER_THAN', am.math('FRACT', am.math('MULTIPLY', ax, 2.2)), 0.5)
    cloth = am.mix(am.ramp(am.noise(3, detail=12), (0.42, 0.0), (0.75, 0.6)), am.mix(band_, (0.62, 0.62, 0.57), (0.025, 0.11, 0.3)), (0.17, 0.15, 0.12))
    am = am.out(color=cloth, rough=0.85)
    v, fc = [], []
    n = 88
    for i in range(n + 1):
        x = -2.22 + 4.44 * i / n
        hang = 0.035 * abs(math.sin(i * math.pi / 8))
        v += [(x, -0.1, 2.48), (x, -0.62, 2.27), (x, -0.625, 2.13 - hang)]
        if i:
            k = 3 * i
            fc += [(k - 3, k, k + 1, k - 2), (k - 2, k + 1, k + 2, k - 1)]
    add('awning', v, fc, am)
    for x in (-2.2, 2.2):
        tube([(x, -0.08, 2.12), (x, -0.62, 2.27)], 0.012, alu, False)
    for x in (-1.1, 1.0):
        sheet(1.3, 0.85, (x, 0.012, 4.5), plain((0.035, 0.05, 0.065), 0.06))
        for dx in (-0.66, 0, 0.66):
            box((0.045, 0.06, 0.9), (x + dx, 0.0, 4.5), alu, 0.004)
        for dz in (-0.44, 0.44):
            box((1.37, 0.07, 0.045), (x, -0.0, 4.5 + dz), alu, 0.004)
    stain = Mat('stain').out(color=(0.05, 0.035, 0.025), alpha=0.28, rough=0.9)
    for x, l, w in ((-2.1, 0.55, 0.03), (-1.2, 0.2, 0.02), (0.4, 0.35, 0.025), (2.05, 0.7, 0.035)):
        sheet(w, l, (x, -0.0125 if False else 0.015, 2.5 - l / 2), stain)
    # Pavement and road, the gutter between.
    box((14, 2.3, 0.1), (0, -1.05, -0.05), tiles((0.26, 0.24, 0.22), 0.3, 0.3, 0.006, (0.11, 0.11, 0.1), 0.6, 0.0, 0.14, 'xy'), 0)
    box((14, 0.18, 0.1), (0, -2.28, -0.07), concrete((0.3, 0.3, 0.28)), 0.01)
    box((30, 8, 0.1), (0, -6.3, -0.09), asphalt(0.0), 0)
    box((3, 0.14, 0.003), (-2.6, -2.75, -0.038), plain((0.65, 0.65, 0.62), 0.7, 0, 0.5), 0)
    # A post of the street, too close to be sharp, and a wire.
    rod((-3.05, -2.55, 0), (-3.05, -2.55, 5), 0.09, concrete((0.3, 0.29, 0.27)))
    tube([(-6, -0.5, 3.95), (0, -0.55, 3.72), (6, -0.5, 4.05)], 0.011, plain((0.01, 0.01, 0.01), 0.6))
    box((4.4, 0.2, 1.0), (0, 0.12, 4.4), mortar, 0)
    dusk((0.36, 0.44, 0.56), (0.8, 0.8, 0.78), 1.25)
    sun((-0.3, -0.8, 0.9), 0.9, (0.93, 0.96, 1), 0.9)
    return WIDE, 0.3, camera((-2.9, -5.6, 1.45), (-0.02, 0, 1.72), 39, 2.8, focus=(-0.4, -0.1, 2.7)), camera((-1.12, -2.5, 1.08), (-0.53, -1.0, 0.6), 55, 2.4, focus=(-0.55, -1.02, 0.62))


def shutter():
    """A tofu maker's on the last morning of the year: the shutter is down, a paper on it."""
    wall = concrete((0.5, 0.45, 0.37), 1.3)
    box((3.2, 0.24, 4.2), (-3.35, 0.12, 2.1), wall, 0)
    box((3.2, 0.24, 4.2), (3.35, 0.12, 2.1), wall, 0)
    box((3.5, 0.24, 1.5), (0, 0.12, 3.45), wall, 0)
    # Slats: each a shallow curve, the name painted across all of them and worn off at their ridges.
    m = Mat('slats')
    p = m.n('SeparateXYZ', {'Vector': m.n('TexCoord').node.outputs['Object']}).node.outputs
    u = m.math('ADD', m.math('MULTIPLY', p[0], 1 / 2.1), 0.5)
    v = m.math('ADD', m.math('MULTIPLY', p[2], 1 / 1.05), 0.5 - 1.52 / 1.05)
    img = m.n('TexImage', {'Vector': m.n('CombineXYZ', {'X': u, 'Y': v})}, image=bpy.data.images.load(os.path.join(kit.WORK, 'toufu.png')), extension='CLIP').node
    ink = m.math('MULTIPLY', m.math('SUBTRACT', 1.0, m.n('SeparateColor', {'Color': img.outputs['Color']}).node.outputs[0]), img.outputs['Alpha'])
    worn = m.ramp(m.noise(13, detail=11, rough=0.72), (0.42, 1.0), (0.66, 0.25))
    base = m.mix(m.ramp(m.noise(1.4, at=m.at((4, 4, 0.5)), detail=9), (0.4, 0.0), (0.8, 0.65)), (0.42, 0.47, 0.44), (0.2, 0.2, 0.17))
    c = m.mix(m.math('MULTIPLY', ink, worn), base, (0.02, 0.055, 0.17))
    low = m.math('MULTIPLY', m.math('LESS_THAN', p[2], 0.42), m.ramp(m.noise(9, detail=10, rough=0.7), (0.5, 0.0), (0.62, 0.9)))
    c = m.mix(low, c, (0.17, 0.062, 0.022))
    slat = m.out(color=c, rough=0.5, metal=0.15)
    vv, ff = [], []
    rows, per, pitch = 32, 8, 0.082
    for i in range(rows * per + 1):
        t = (i % per) / per
        y = 0.05 - 0.017 * math.sin(math.pi * t) ** 0.6 + (0.006 if i % per == 0 else 0)
        z = 0.06 + i * pitch / per
        vv += [(-1.7, y, z), (1.7, y, z)]
        if i:
            k = 2 * i
            ff.append((k - 2, k - 1, k + 1, k))
    add('shutter', vv, ff, slat, smooth=True)
    rail = brushed((0.4, 0.4, 0.39), 0.4)
    for x in (-1.73, 1.73):
        box((0.08, 0.1, 2.75), (x, 0.01, 1.37), rail, 0.006)
    box((3.4, 0.07, 0.09), (0, 0.03, 0.045), rail, 0.01)
    box((0.13, 0.02, 0.035), (0, -0.01, 0.05), plain((0.02, 0.02, 0.02), 0.4), 0.006)
    box((3.6, 0.34, 0.32), (0, -0.05, 2.85), brushed((0.36, 0.38, 0.36), 0.45), 0.02)
    # A narrow tiled canopy over it.
    tin = plain((0.045, 0.11, 0.09), 0.45, 0.4, 0.6)
    o = box((4.0, 0.95, 0.03), (0, -0.42, 3.2), tin, 0.004, (math.radians(13), 0, 0))
    for i in range(27):
        a = -1.95 + i * 0.15
        rod((a, -0.88, 3.11), (a, 0.04, 3.325), 0.012, tin)
    # The paper, a corner loose.
    pm = Mat('nenmatsu')
    im = pm.image('nenmatsu')
    pm = pm.out(color=pm.mix(pm.ramp(pm.noise(5, detail=6), (0.5, 0.0), (0.9, 0.2)), im, (0.4, 0.36, 0.28)), rough=0.75)
    pts, uv, fc = [], [], []
    N = 14
    for a in range(N + 1):
        for b in range(N + 1):
            x, z = a / N, b / N
            curl = 0.05 * max(0, x - 0.55 + (0.4 - z)) ** 2 * 6
            pts.append(((x - 0.5) * 0.45, -0.004 - curl - 0.002 * math.sin(z * 22), (z - 0.5) * 0.62))
            uv.append((x, z))
            if a and b:
                k = a * (N + 1) + b
                fc.append((k - N - 2, k - 1, k, k - N - 1))
    sheet_ = add('nenmatsu', pts, fc, pm, uv, True)
    tape = plain((0.6, 0.53, 0.33), 0.25, 0, 0.1)
    obs = [sheet_]
    for x, z, t in ((-0.21, 0.3, -0.8), (0.21, 0.3, 0.75), (-0.21, -0.3, 0.7)):
        obs.append(box((0.085, 0.003, 0.03), (x, -0.012, z), tape, 0, (0, t, 0)))
    group((0.98, 0.026, 1.36), (0, math.radians(1.6), 0), *obs)
    # What stands in front of the shop: crates, a bicycle would be too much; a broom, a bucket.
    crate = plain((0.02, 0.13, 0.3), 0.5, 0, 0.35)
    for i in range(3):
        z = 0.02 + i * 0.29
        dx = (0.0, 0.03, -0.02)[i]
        for y in (-0.62, -0.27):
            box((0.62, 0.02, 0.05), (-2.35 + dx, y, z + 0.25), crate, 0.004)
            box((0.62, 0.02, 0.12), (-2.35 + dx, y, z + 0.08), crate, 0.004)
        for x in (-0.3, 0.3):
            box((0.02, 0.35, 0.05), (-2.35 + dx + x, -0.445, z + 0.25), crate, 0.004)
            box((0.02, 0.35, 0.12), (-2.35 + dx + x, -0.445, z + 0.08), crate, 0.004)
        for x in (-0.3, -0.1, 0.1, 0.3):
            for y in (-0.62, -0.27):
                box((0.025, 0.022, 0.28), (-2.35 + dx + x, y, z + 0.14), crate, 0.003)
        box((0.6, 0.35, 0.012), (-2.35 + dx, -0.445, z + 0.02), crate, 0)
    lathe([(0.0, 0.01), (0.13, 0.01), (0.165, 0.3), (0.172, 0.3), (0.172, 0.31), (0.158, 0.31), (0.125, 0.03), (0.0, 0.03)], (2.25, -0.4, 0), steel())
    rod((2.62, -0.34, 0.3), (2.5, -0.03, 1.55), 0.013, wood((0.42, 0.28, 0.14)))
    r = random.Random(4)
    straw = plain((0.32, 0.2, 0.08), 0.9, 0, 0.4)
    for _ in range(70):
        a, b = r.uniform(-0.13, 0.13), r.uniform(-0.05, 0.05)
        rod((2.62 + a * 0.2, -0.34 + b * 0.3, 0.42), (2.64 + a, -0.37 + b, 0.02), 0.004, straw, 6)
    box((0.26, 0.13, 0.36), (2.3, -0.06, 1.75), plain((0.44, 0.43, 0.38), 0.5, 0.2, 0.5), 0.02)
    tube([(2.3, -0.04, 1.92), (2.3, -0.04, 4.4)], 0.018, plain((0.3, 0.29, 0.26), 0.5, 0, 0.4), False)
    # Snow left in the shade, along the foot of the wall; the wet pavement.
    white = Mat('snow')
    white = white.out(color=(0.82, 0.86, 0.92), rough=0.6, normal=white.bump(white.noise(24, detail=9), 0.5, 0.01))
    for x, w, d, h in ((-3.3, 0.75, 0.3, 0.13), (3.35, 0.9, 0.36, 0.17), (2.95, 0.4, 0.2, 0.08)):
        ball(1.0, (x, -0.14, -0.01), white, (w, d, h))
    box((16, 2.5, 0.1), (0, -1.15, -0.05), concrete((0.27, 0.26, 0.245), 1.6), 0)
    for i in range(-6, 7):
        box((0.012, 2.5, 0.004), (i * 1.2, -1.15, 0.0), plain((0.05, 0.05, 0.045), 0.9), 0)
    box((16, 0.16, 0.12), (0, -2.48, -0.06), concrete((0.33, 0.32, 0.3)), 0.012)
    box((30, 8, 0.1), (0, -6.5, -0.12), asphalt(0.5), 0)
    # Upstairs and next door.
    for x in (-1.0, 1.0):
        sheet(1.4, 0.8, (x, -0.005, 4.0), plain((0.03, 0.04, 0.05), 0.06))
    for x, w, h, col in ((-6.6, 3.2, 3.6, (0.24, 0.16, 0.11)), (6.6, 3.2, 4.6, (0.36, 0.38, 0.4))):
        box((w, 2, h), (x, 1.05, h / 2), concrete(col, 2), 0)
    # Early sun, low from the right: long shadow of a pole over the shutter.
    rod((3.2, -4.6, 0), (3.2, -4.6, 7), 0.13, concrete((0.3, 0.3, 0.28)))
    sky((9, 118), 0.1, 0.2, 2.0, False)
    sun((-0.62, 0.72, -0.2), 4.2, (1, 0.74, 0.5), 0.01)
    return WIDE, 1.35, camera((-1.25, -5.4, 1.5), (0.08, 0, 1.55), 40, 3.5, focus=(0.2, 0, 1.5)), camera((0.62, -1.7, 1.42), (0.94, 0, 1.36), 58, 3.2, focus=(0.98, 0, 1.36))


def denchu():
    """A pole in a lane, late in a winter afternoon: somebody looks for the owner of a cat."""
    post = concrete((0.44, 0.43, 0.4), 0.8)
    R = 0.165
    rod((0, 0, -0.1), (0, 0, 8), R, post, 64)
    # What a pole carries: steps, bands, old staples, a grey pipe, the guard at its foot.
    iron = brushed((0.4, 0.4, 0.4), 0.45)
    for i, z in enumerate((2.55, 3.0, 3.45, 3.9)):
        a = 0.0 if i % 2 else math.pi
        rod((math.cos(a) * R, 0, z), (math.cos(a) * (R + 0.16), 0, z), 0.011, iron)
    for z in (2.42, 0.98):
        lathe([(R + 0.001, 0), (R + 0.004, 0), (R + 0.004, 0.022), (R + 0.001, 0.022)], (0, 0, z), iron, 64)
    guard = stripes(per=3.2, slant=1.0)
    v, f = [], []
    n = 40
    for i in range(n + 1):
        a = math.radians(-205 + 230 * i / n)
        for z in (0.06, 0.86):
            v.append((math.cos(a) * (R + 0.012), math.sin(a) * (R + 0.012), z))
        if i:
            k = 2 * i
            f.append((k - 2, k, k + 1, k - 1))
    add('guard', v, f, guard, smooth=True)
    pipe = plain((0.33, 0.33, 0.31), 0.5, 0, 0.4)
    rod((0.13, 0.15, 0), (0.13, 0.15, 8), 0.035, pipe)

    def bent(name, w, h, z, mat, turn=0.0, off=0.004, wave=0.0):
        """A sheet of w × h laid round the pole."""
        r = R + off
        nx, nz = 28, 20
        vs, uv, fs = [], [], []
        for i in range(nx + 1):
            for j in range(nz + 1):
                s, t = i / nx - 0.5, j / nz - 0.5
                a = -math.pi / 2 + s * w / r + turn
                lift = wave * (math.sin(j * 1.9 + i * 0.4) * 0.5 + 0.5) * (abs(s) * 2) ** 3
                vs.append((math.cos(a) * (r + lift), math.sin(a) * (r + lift), z + t * h))
                uv.append((s + 0.5, t + 0.5))
                if i and j:
                    k = i * (nz + 1) + j
                    fs.append((k - nz - 2, k - 1, k, k - nz - 1))
        return add(name, vs, fs, mat, uv, True)

    m = Mat('kainushi')
    im = m.image('kainushi')
    damp = m.ramp(m.noise(2.5, at=m.at((6, 6, 2)), detail=8), (0.45, 0.0), (0.85, 0.35))
    paper = m.out(color=m.mix(damp, im, (0.42, 0.37, 0.27)), rough=0.5, coat=0.5, coat_rough=0.12)
    bent('kainushi', 0.32, 0.4525, 1.5, paper, wave=0.006)
    film = plain((0.62, 0.58, 0.44), 0.22, 0, 0.12)
    for z in (1.715, 1.33):
        bent('tape', 0.47, 0.034, z, Mat('tape').out(color=(0.75, 0.7, 0.55), rough=0.15, alpha=0.4), off=0.012)
    # A rest of an older paper under it, and staples.
    bent('old', 0.13, 0.05, 1.235, plain((0.42, 0.35, 0.25), 0.9, 0, 0.6), 0.35, 0.002, 0.004)
    r = random.Random(12)
    pin = brushed((0.35, 0.3, 0.26), 0.5)
    for _ in range(26):
        a, z = r.uniform(-2.4, -0.7), r.uniform(1.0, 2.0)
        box((0.012, 0.003, 0.0016), (math.cos(a) * (R + 0.001), math.sin(a) * (R + 0.001), z), pin, 0, (0, r.uniform(-0.5, 0.5), a + math.pi / 2))
    bent('gaiku', 0.15, 0.6, 2.08, face('gaiku', 0.25, 0.3, coat=0.4), off=0.008)
    # The lane: a wall of blocks, a gutter, a house or two, a hedge, far poles.
    lane = asphalt(0.0, (0.075, 0.073, 0.07))
    box((40, 60, 0.1), (0, 18, -0.05), lane, 0)
    blocks = tiles((0.36, 0.35, 0.325), 0.4, 0.2, 0.01, (0.24, 0.235, 0.22), 0.9, 0.5, 0.16, 'yz')
    box((0.14, 12, 1.5), (-0.95, 6.3, 0.75), blocks, 0)
    box((0.2, 12, 0.07), (-0.95, 6.3, 1.53), concrete((0.33, 0.32, 0.3)), 0.01)
    leaves(5200, lambda q: (q.uniform(-1.75, -1.12), q.uniform(3.4, 8.5), q.uniform(0.9, 1.98) + 0.1 * math.sin(q.random() * 9)), leaf((0.03, 0.075, 0.02)), 0.07, 5)
    box((0.42, 40, 0.1), (-0.62, 12, -0.035), concrete((0.3, 0.29, 0.27)), 0.01)
    house(-4.6, 7.5, 5.0, 4.6, (0.5, 0.43, 0.33), (0.07, 0.08, 0.1), seed=2)
    house(4.9, 9.5, 5.0, 4.4, (0.42, 0.44, 0.45), (0.12, 0.05, 0.035), seed=5)
    house(-5.0, 17, 6.0, 5.4, (0.36, 0.3, 0.26), (0.05, 0.055, 0.07), seed=8)
    house(4.5, 22, 6.0, 4.8, (0.5, 0.46, 0.4), (0.06, 0.07, 0.09), seed=9)
    box((0.14, 9, 1.1), (2.35, 8.0, 0.55), blocks, 0)
    for y in (12.0, 24.0):
        rod((-0.35, y, 0), (-0.35, y, 8), 0.15, post)
    wire = plain((0.01, 0.01, 0.01), 0.6)
    for x, z in ((-0.3, 6.4), (0.1, 6.7), (0.3, 5.7)):
        tube([(x, 0, z), (x - 0.1, 6, z - 0.35), (x - 0.35, 12, z), (x - 0.35, 18, z - 0.35), (x - 0.35, 24, z)], 0.012, wire)
    white = plain((0.62, 0.62, 0.58), 0.7, 0, 0.5)
    box((0.1, 40, 0.004), (0.55, 14, 0.003), white, 0)
    # The cat itself, on the wall, not at all lost.
    fur = plain((0.55, 0.26, 0.075), 0.95, 0, 0.35)
    dark = plain((0.26, 0.1, 0.03), 0.95)
    cx, cy, cz = -0.93, 2.35, 1.56
    ball(1.0, (cx, cy + 0.06, cz + 0.13), fur, (0.12, 0.2, 0.13))
    ball(0.088, (cx + 0.02, cy - 0.17, cz + 0.2), fur, (1.05, 0.9, 0.92))
    for dx in (-0.05, 0.055):
        lathe([(0.03, 0), (0.0, 0.055)], (cx + 0.02 + dx, cy - 0.16, cz + 0.265), fur, 12)
    ball(0.034, (cx + 0.025, cy - 0.245, cz + 0.18), plain((0.8, 0.68, 0.5), 0.9), (1.1, 0.7, 0.75))
    for k in range(4):
        ball(1.0, (cx, cy - 0.03 + k * 0.06, cz + 0.2), dark, (0.1, 0.011, 0.064))
    tube([(cx + 0.05, cy + 0.24, cz + 0.06), (cx + 0.12, cy + 0.27, cz - 0.03), (cx + 0.12, cy + 0.25, cz - 0.2), (cx + 0.13, cy + 0.2, cz - 0.27)], 0.022, fur)
    for dx in (-0.045, 0.05):
        ball(0.03, (cx + dx, cy - 0.2, cz + 0.02), plain((0.75, 0.62, 0.44), 0.9), (0.8, 1.5, 0.7))
    dusk((0.2, 0.3, 0.5), (0.95, 0.66, 0.42), 0.75)
    sun((-0.55, 0.75, -0.3), 3.0, (1, 0.7, 0.43), 0.02)
    return TALL, 1.15, camera((0.27, -2.4, 1.42), (-0.2, 0, 1.56), 44, 2.8, focus=(0, -R, 1.5)), camera((0.12, -1.18, 1.5), (0.0, 0, 1.49), 60, 4.0, focus=(0, -R, 1.5))


SCENES = {f.__name__: f for f in (kissa, ginko, horo, michi, yu, kouji, zakkyo, iin, tsukigime, fumikiri, juku, cleaning, shutter, denchu)}
for name, build in SCENES.items():
    if WANT and name not in WANT:
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    (w, h), exposure, far, near = build()
    s.render.engine = 'CYCLES'
    s.cycles.samples = 16 if QUICK else 40
    s.cycles.adaptive_threshold = 0.05 if QUICK else 0.03
    s.cycles.use_denoising = True
    s.cycles.max_bounces, s.cycles.diffuse_bounces, s.cycles.glossy_bounces = 7, 3, 4
    s.cycles.sample_clamp_indirect = 6
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.render.use_persistent_data = True
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.resolution_percentage = 40 if QUICK else 100
    s.render.image_settings.file_format, s.render.image_settings.quality = 'JPEG', 93
    s.view_settings.view_transform, s.view_settings.look, s.view_settings.exposure = 'AgX', 'AgX - Punchy' if name in ('michi', 'kouji') else 'AgX - Medium High Contrast', exposure
    for kind, cam in (('', far), ('-near', near)):
        s.camera = cam
        s.render.filepath = os.path.join(OUT, f'{name}{kind}.jpg')
        t = time.time()
        bpy.ops.render.render(write_still=True)
        print(f'{name}{kind}: {time.time() - t:.0f} s', flush=True)
