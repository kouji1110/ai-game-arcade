"""After genkan-render.py: python genkan-pack.py work/ [things|frames] -> public/damashie/genkan/ (needs pillow, numpy, OpenEXR)."""
import os, sys
from PIL import Image
W, what = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'damashie', 'genkan')
os.makedirs(OUT, exist_ok=True)
if what == 'things':
    import OpenEXR, numpy as np
    sheet = np.zeros((120 * 4, 160 * 8), np.uint8)
    for f in range(31):
        ch = OpenEXR.File(f'{W}/thing-{f:02d}.exr').channels(); p = next(iter(ch.values())).pixels; p = p[..., 0] if p.ndim == 3 else p
        y, x = f // 8 * 120, f % 8 * 160; sheet[y:y + 120, x:x + 160] = np.rint(p).astype(np.uint8)
    Image.fromarray(sheet).save(f'{OUT}/things.png', optimize=True); print(np.unique(sheet))
else:
    total = {'l': 0, 's': 0}
    for f in range(31):
        im = Image.open(f'{W}/walk-{f:02d}.png').convert('RGB')
        if f == 0: im = Image.open(f'{W}/tidy.png').convert('RGB').resize((960, 720), Image.LANCZOS); im.save(f'{OUT}/../genkan.jpg', quality=88)
        for n, w, q in (('l', 960, 58), ('s', 720, 52)):
            p = f'{OUT}/{n}-{f:02d}.avif'; im.resize((w, w * 3 // 4), Image.LANCZOS).save(p, quality=q, speed=4); total[n] += os.path.getsize(p)
    print(total)
