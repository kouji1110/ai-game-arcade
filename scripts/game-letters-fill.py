#!/usr/bin/env python3
"""Usage: python3 scripts/game-letters-fill.py [slug/file ...]     (pip install fonttools brotli; fonts as in scripts/lib/sheets.mjs)

After `node scripts/game-letters.mjs`: that cuts one file of a font, and many fonts keep digits, Latin letters and some
kanji in others. Eight games showed their numbers in Arial until 2026-12-26. This looks for every letter a cut should
hold and does not, in all files of the same font, and puts it in. tests/game-letters.test.ts reads the font itself.
"""
import glob
import json
import os
import re
import subprocess
import sys
import tempfile

from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont

FONTS = os.path.join(os.environ.get('POSTER_FONTS', '/tmp/fonts'), 'node_modules/@fontsource')
LIST = json.loads(subprocess.check_output(['node', '-e', "import('./scripts/lib/game-letters.mjs').then((m)=>console.log(JSON.stringify(m.GAME_LETTERS.map((c)=>({...c,letters:m.lettersOf(c)})))))"]))
only = sys.argv[1:]

def small(font, codes):
    options = subset.Options()
    options.layout_features = []
    options.notdef_outline = True
    cut = subset.Subsetter(options)
    cut.populate(unicodes=codes)
    cut.subset(font)
    for table in ('GSUB', 'GPOS', 'GDEF', 'BASE', 'vhea', 'vmtx', 'VORG', 'DSIG'):
        if table in font:
            del font[table]
    font.flavor = None
    return font

for cut in LIST:
    name = f"{cut['slug']}/{cut['file']}"
    if only and name not in only and cut['slug'] not in only:
        continue
    path = f'public/play/{name}.woff2'
    font = TTFont(path)
    need = {ord(ch) for ch in cut['letters'] if not ch.isspace()} - set(font.getBestCmap())
    if not need:
        continue
    parts = []
    for file in sorted(glob.glob(f"{FONTS}/{cut['font']}/files/*-{cut['weight']}-normal*.woff2"), key=lambda f: (len(f), f)):
        if not re.search(r'normal(-\d+)?\.woff2$', file):
            continue
        here = need & set(TTFont(file, lazy=True).getBestCmap())
        if here:
            parts.append(small(TTFont(file), here))
            need -= here
        if not need:
            break
    if parts:
        with tempfile.TemporaryDirectory() as tmp:
            files = []
            for i, one in enumerate([small(font, set(font.getBestCmap())), *parts]):
                files.append(f'{tmp}/{i}.ttf')
                one.save(files[-1])
            whole = Merger().merge(files)
        whole.flavor = 'woff2'
        whole.save(path)
    print(name, f'{len(parts)} parts put in, {os.path.getsize(path) // 1024}KB; the font has no:', ''.join(map(chr, sorted(need))) or '-')
