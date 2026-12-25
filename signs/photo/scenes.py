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


SCENES = {f.__name__: f for f in (kissa, ginko, horo, michi, yu, kouji, zakkyo, iin)}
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
