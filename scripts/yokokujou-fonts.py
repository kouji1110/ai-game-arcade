"""The five faces of the newspaper of 「予告状を作る」, each with only the letters its own headlines use.

    python3 scripts/yokokujou-fonts.py        (pip install fonttools brotli; fonts: see scripts/lib/sheets.mjs)

After changing a headline in src/lib/yokokujou/paper.ts. Writes public/fonts/yokokujou/*.woff2.
"""
import re
import shutil
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path('/tmp/fonts/node_modules/@fontsource')
OUT = Path('public/fonts/yokokujou')
FACES = {'min': ('noto-serif-jp', 900), 'dela': ('dela-gothic-one', 400), 'kaku': ('zen-kaku-gothic-new', 900), 'reg': ('reggae-one', 400), 'ant': ('zen-antique', 400)}
text = Path('src/lib/yokokujou/paper.ts').read_text()
for face, (name, weight) in FACES.items():
    need = set(''.join(re.findall(rf"t: '([^']*)'[^}}]*f: '{face}'", text)))
    if face == 'min':
        need |= set('となり町日報')
    font = TTFont(ROOT / name / 'files' / f'{name}-japanese-{weight}-normal.woff2')
    lost = need - {chr(c) for c in font.getBestCmap()}
    options = subset.Options(flavor='woff2', layout_features=['vert'], hinting=False)
    cutter = subset.Subsetter(options)
    cutter.populate(text=''.join(need))
    cutter.subset(font)
    font.flavor = 'woff2'
    font.save(OUT / f'{face}.woff2')
    shutil.copy(ROOT / name / 'LICENSE', OUT / f'{face}-LICENSE.txt')
    print(face, len(need), 'letters', (OUT / f'{face}.woff2').stat().st_size, 'bytes; not in the font:', ''.join(lost) or '-')
