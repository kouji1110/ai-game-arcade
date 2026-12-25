#!/usr/bin/env node
// Usage: node scripts/hon-covers.mjs [id ...] [--out dir]
// The covers of the collections of となり町文庫 (/stories/hon/): hon/<id>.html (a sheet of 630x888, the shape of A6)
// → hon/<id>.jpg, which scripts/hon.mts puts on the book. Fonts: scripts/lib/sheets.mjs.
import { printSheets, wanted } from './lib/sheets.mjs';

const { names, out } = wanted('hon');
const dir = out ?? 'hon';
await printSheets({ folder: 'hon', names, width: 630, height: 888, outs: (id) => [{ file: `${dir}/${id}.jpg`, width: 945, height: 1332, quality: 0.86 }] });
