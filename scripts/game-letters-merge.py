#!/usr/bin/env python3
"""Usage: python3 scripts/game-letters-merge.py self-timer/rock [ato-go-miri/lip ...]     (pip install fonttools brotli)

After `node scripts/game-letters.mjs <slug>`: some fonts keep digits and Latin letters in another file than the
Japanese ones, and a new cut silently loses those the old cut had (daiya, self-timer and sumimasen on 2026-12-26).
Takes the font as it is in the last commit, adds only the letters the new cut has more, and writes the two as one.
"""
import io
import subprocess
import sys
import tempfile
from pathlib import Path

from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont

for name in sys.argv[1:]:
    path = Path('public/play') / f'{name}.woff2'
    old = TTFont(io.BytesIO(subprocess.check_output(['git', 'show', f'HEAD:{path}'])))
    new = TTFont(path)
    had, has = set(old.getBestCmap()), set(new.getBestCmap())
    lost, more = had - has, has - had
    if not lost:
        print(name, 'lost nothing')
        continue
    options = subset.Options()
    options.layout_features = []
    options.notdef_outline = True
    cut = subset.Subsetter(options)
    cut.populate(unicodes=more)
    cut.subset(new)
    with tempfile.TemporaryDirectory() as tmp:
        files = []
        for i, font in enumerate((old, new)):
            for table in ('GSUB', 'GPOS', 'GDEF', 'BASE', 'vhea', 'vmtx', 'VORG', 'DSIG'):
                if table in font:
                    del font[table]
            font.flavor = None
            files.append(f'{tmp}/{i}.ttf')
            font.save(files[-1])
        both = Merger().merge(files)
    both.flavor = 'woff2'
    both.save(path)
    now = set(TTFont(path).getBestCmap())
    print(name, len(now), 'letters; still lost:', ''.join(map(chr, sorted((had | has) - now))) or 'none')
