/**
 * The town as a row of shadows, for the end of every page (src/components/TownEdge.astro):
 * one outline a building, traced from its picture on 町の地図, and the places of its windows.
 *
 *   node scripts/ts.mjs scripts/machi-kage.mts      after a building was added or drawn anew
 *
 * Writes src/data/machi-kage.json (which house, and how wide) and src/data/machi-kage/N.json (the outlines, `PART`
 * houses each): the end of a page fetches the first and then only the parts that stand in its window.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { STOPS, placesAt } from '../src/lib/bus/route';
import { DISTRICTS, placeId } from '../src/lib/machi';
import { housesOf } from '../src/lib/machi-art';
import { HIGH } from '../src/lib/bus/street';
import { KAGE_PART as PART } from '../src/lib/machi-been';

const { chromium } = createRequire(import.meta.url)('playwright');
// `--fine file`: the same with rounder curves, for a large print (scripts/site-og.mjs).
const fine = process.argv.indexOf('--fine');
const OUT = fine > 0 ? process.argv[fine + 1]! : 'src/data/machi-kage.json';
const EPS = fine > 0 ? 0.25 : 0.9;
/** Half the width and the height that is looked at, in the map's units; the foot is at y = 0. */
const HALF = 140;
const UP = 198;
const DOWN = 6;
/** Canvas pixels to a unit. */
const K = process.argv.includes('--fine') ? 6 : 2;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: HALF * 2 * K, height: (UP + DOWN) * K } });

interface Shadow { id: string; l: number; r: number; d: string; w: string }
const out: Shadow[] = [];
// The way of the bus backwards; the islets, where it does not come, after the lighthouse.
const groups = STOPS.map(({ district }, i) => ({ district, places: placesAt(i) })).reverse();
const coast = groups.findIndex((g) => g.district === 'umi') + 1;
groups.splice(coast, 0, ...DISTRICTS.filter((d) => d.sea).map((d) => ({ district: d.id, places: d.places })));
for (const { district, places } of groups) {
  const art = housesOf(district);
  const seen = new Set<string>();
  for (const at of places) {
    // One house may hold two works (the bath): it stands once, and either lights it.
    const [refs, one] = [...art].find(([key]) => key.split(' ').includes(at.ref)) ?? [];
    if (!refs || !one || seen.has(refs)) continue;
    seen.add(refs);
    const both = places.filter((q) => refs.split(' ').includes(q.ref));
    const p = { ref: at.ref, y: at.y, x: both.reduce((sum, q) => sum + q.x, 0) / both.length };
    const up = Math.min(UP, HIGH[p.ref] ?? UP);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${HALF * 2 * K}" height="${(UP + DOWN) * K}" viewBox="${p.x - HALF} ${p.y - UP} ${HALF * 2} ${UP + DOWN}"><clipPath id="c"><rect x="${p.x - HALF}" y="${p.y - up}" width="${HALF * 2}" height="${up + DOWN}"/></clipPath><g clip-path="url(#c)">${one.base}</g></svg>`;
    const shape = await page.evaluate(trace, { svg, W: HALF * 2 * K, H: (UP + DOWN) * K, K, HALF, UP, EPS, ONE: fine > 0 ? 10 : 1 });
    out.push({ id: both.map((q) => placeId(q.ref)).join(' '), l: shape.l, r: shape.r, d: shape.d, w: windows(one.lights, p.x, p.y, shape, up) || lamp(shape) });
  }
}
await browser.close();
if (fine > 0) writeFileSync(OUT, JSON.stringify(out));
else {
  const dir = OUT.replace(/\.json$/, '');
  mkdirSync(dir, { recursive: true });
  for (const old of readdirSync(dir)) if (/^\d+\.json$/.test(old)) rmSync(`${dir}/${old}`);
  writeFileSync(OUT, JSON.stringify(out.map(({ id, l, r }) => ({ id, l, r }))));
  for (let i = 0; i * PART < out.length; i++) writeFileSync(`${dir}/${i}.json`, JSON.stringify(out.slice(i * PART, (i + 1) * PART).map(({ d, w }) => ({ d, w }))));
}
console.log(`${out.length} buildings, ${JSON.stringify(out).length} bytes`);

/** The windows as one path: only what shines itself, not the light it throws on the ground. */
function windows(lights: string, x0: number, y0: number, { l, r }: { l: number; r: number }, up: number): string {
  let d = '';
  const inside = (x: number, y: number) => x >= l - 4 && x <= r + 4 && y <= 0 && y >= -up;
  const n = (v: number) => String(Math.round(v * 10) / 10);
  for (const [tag, name] of lights.replace(/<g data-indoors="">.*?<\/g>/gs, '').matchAll(/<(rect|circle|path|ellipse)\b[^>]*>/g)) {
    const a = (k: string) => Number(new RegExp(`\\b${k}="(-?[\\d.]+)"`).exec(tag)?.[1] ?? 0);
    const fill = /fill="(#[0-9a-f]+)"/i.exec(tag)?.[1] ?? '';
    if (fill.length > 7 && parseInt(fill.slice(7), 16) < 0x99) continue;
    if (name === 'rect' && inside(a('x') - x0, a('y') - y0) && inside(a('x') + a('width') - x0, a('y') + a('height') - y0 - 1)) d += `M${n(a('x') - x0)} ${n(a('y') - y0)}h${n(a('width'))}v${n(a('height'))}h${n(-a('width'))}z`;
    // A shape that is itself what shines (a star, the top of a mountain): class="w", only M, L and small letters.
    if (name === 'path' && tag.includes('class="w"')) d += / d="([^"]+)"/.exec(tag)![1].replace(/[ML][^a-zA-Z]+/g, (run) => run.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${n(x - x0)} ${n(y - y0)}`));
    if (name === 'circle' && inside(a('cx') - x0, a('cy') - y0)) d += `M${n(a('cx') - a('r') - x0)} ${n(a('cy') - y0)}a${a('r')} ${a('r')} 0 1 0 ${n(a('r') * 2)} 0a${a('r')} ${a('r')} 0 1 0 ${n(-a('r') * 2)} 0`;
  }
  return d;
}

/** A house whose windows were never drawn has a lamp over its door. */
function lamp({ l, r }: { l: number; r: number }): string {
  const x = Math.round((l + r) / 2);
  return `M${x - 7} -34a7 7 0 0 1 14 0v26h-14z`;
}

/** In the page: paints the picture, takes everything that is not see-through, walks round its edge. */
async function trace({ svg, W, H, K, HALF, UP, EPS, ONE }: { svg: string; W: number; H: number; K: number; HALF: number; UP: number; EPS: number; ONE: number }) {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d')!;
  x.drawImage(img, 0, 0);
  const px = x.getImageData(0, 0, W, H).data;
  const on = (i: number, j: number) => i >= 0 && j >= 0 && i < W && j < H && px[(j * W + i) * 4 + 3] > 110;
  // Edges between inside and outside, each running with the inside on its right.
  const next = new Map<number, number[]>();
  const id = (i: number, j: number) => j * (W + 1) + i;
  const add = (a: number, b: number) => void (next.get(a) ?? next.set(a, []).get(a)!).push(b);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      if (!on(i, j)) continue;
      if (!on(i, j - 1)) add(id(i, j), id(i + 1, j));
      if (!on(i + 1, j)) add(id(i + 1, j), id(i + 1, j + 1));
      if (!on(i, j + 1)) add(id(i + 1, j + 1), id(i, j + 1));
      if (!on(i - 1, j)) add(id(i, j + 1), id(i, j));
    }
  let [l, r, d] = [1e9, -1e9, ''];
  const rings: { ring: number[][]; area: number }[] = [];
  for (const [start] of next) {
    while (next.get(start)?.length) {
      const ring: number[][] = [];
      let at = start;
      do {
        ring.push([(at % (W + 1)) / K - HALF, Math.floor(at / (W + 1)) / K - UP]);
        at = next.get(at)!.pop()!;
      } while (at !== start);
      const area = Math.abs(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
      rings.push({ ring, area });
    }
  }
  const main = Math.max(...rings.map((q) => q.area));
  for (const { ring, area } of rings) {
    // Specks, and gaps too narrow to be seen at a third of the size; and what a neighbour holds over the fence.
    if (area < 24 || (area < main && ring.some((p) => Math.abs(p[0]) > HALF - 1))) continue;
    {
      const far = ring.reduce((m, p, i) => (Math.hypot(p[0] - ring[0][0], p[1] - ring[0][1]) > Math.hypot(ring[m][0] - ring[0][0], ring[m][1] - ring[0][1]) ? i : m), 0);
      const pts = [...thin(ring.slice(0, far + 1)), ...thin([...ring.slice(far), ring[0]]).slice(1, -1)];
      for (const p of pts) [l, r] = [Math.min(l, p[0]), Math.max(r, p[0])];
      const whole = (v: number) => Math.round(v * ONE) / ONE;
      let [a, b] = [whole(pts[0][0]), whole(pts[0][1])];
      d += `M${a} ${b}l`;
      for (const p of pts.slice(1)) {
        const [e, f] = [whole(p[0]), whole(p[1])];
        if (e === a && f === b) continue;
        d += `${whole(e - a)}${f - b < 0 ? '' : ' '}${whole(f - b)}${' '}`;
        [a, b] = [e, f];
      }
      d = d.trimEnd() + 'z';
    }
  }
  return { l: Math.round(l), r: Math.round(r), d };

  function thin(p: number[][]): number[][] {
    if (p.length < 3) return p;
    const [a, b] = [p[0], p[p.length - 1]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let [m, most] = [0, 0];
    for (let i = 1; i < p.length - 1; i++) {
      const off = Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / len;
      if (off > most) [m, most] = [i, off];
    }
    return most > EPS ? [...thin(p.slice(0, m + 1)), ...thin(p.slice(m)).slice(1)] : [a, b];
  }
}
