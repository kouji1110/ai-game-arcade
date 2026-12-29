#!/usr/bin/env python3
"""Usage: python3 scripts/heading-palt.py      (pip install fonttools brotli)

The heading font (fonts/m-plus-1-800.woff2, SIL OFL) came without `palt`, so 「 」 、 。 stood in a full square and every
large heading had half-empty holes around them, although the site asks for `palt`. This writes that feature into the
file, measured from the drawings of the marks themselves. Run again only when the font file is replaced.
"""
from fontTools.otlLib.builder import SinglePosBuilder, buildValue
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables

PATH = 'fonts/m-plus-1-800.woff2'
GAP = 110  # what stays on each side, of 1000
BREATH = 230  # after 、 and 。: a sentence still needs its pause (70 was tried: the words stuck together)
OPEN, CLOSE, MIDDLE = '「『（【〈《［｛', '」』）】〉》］｝、。，．', '・：；！？'

font = TTFont(PATH)
if any(r.FeatureTag == 'palt' for r in font['GPOS'].table.FeatureList.FeatureRecord):
    raise SystemExit('palt is already there')
names, glyphs, widths = font.getBestCmap(), font.getGlyphSet(), font['hmtx']
one = SinglePosBuilder(font, None)
for ch in OPEN + CLOSE + MIDDLE:
    name = names.get(ord(ch))
    if not name or widths[name][0] != 1000:
        continue
    pen = BoundsPen(glyphs)
    glyphs[name].draw(pen)
    left, _, right, _ = pen.bounds
    # An opening mark keeps its place against what follows, a closing one against what stands before it.
    before = 0 if ch in CLOSE else round(left - GAP)
    after = 0 if ch in OPEN else round(1000 - right - (BREATH if ch in '、。，．' else GAP))
    if before + after > 0:
        one.add_pos(None, name, buildValue({'XPlacement': -before, 'XAdvance': -before - after}))

# Added behind what is there: the font keeps its own kerning.
table = font['GPOS'].table
table.LookupList.Lookup.append(one.build())
table.LookupList.LookupCount = len(table.LookupList.Lookup)
record = otTables.FeatureRecord()
record.FeatureTag = 'palt'
record.Feature = otTables.Feature()
record.Feature.FeatureParams = None
record.Feature.LookupListIndex = [table.LookupList.LookupCount - 1]
record.Feature.LookupCount = 1
table.FeatureList.FeatureRecord.append(record)
table.FeatureList.FeatureCount = len(table.FeatureList.FeatureRecord)
for script in table.ScriptList.ScriptRecord:
    for lang in [script.Script.DefaultLangSys, *[r.LangSys for r in script.Script.LangSysRecord]]:
        if lang:
            lang.FeatureIndex.append(table.FeatureList.FeatureCount - 1)
            lang.FeatureCount = len(lang.FeatureIndex)
font.save(PATH)
