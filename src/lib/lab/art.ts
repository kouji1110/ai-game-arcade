import { capPerson, catPerson } from './nengajo-people';
import { Ant } from './ant';
import { fill, rings } from './boxes';
import { SEEDS, World } from './life';
import { grow, isLess } from './friends';
import { SHAPES } from './janken';
import { bucho } from './mochi-kame';
import { random } from './rng';

/** The picture on each card, on a dark ground in both themes. Where it can be, it is a real result. */
const INK = '#0f1014';
const HI = '#ffe500';
const GREY = '#5b5e6a';
const PALE = '#f3f4f6';
const ground = (f: string) => `<rect width="320" height="200" fill="${f}"/>`;

function life(): string {
  const w = new World(64, 40);
  w.put(SEEDS.find((s) => s.id === 'acorn')!.rows, 32, 20);
  for (let i = 0; i < 90; i++) w.step();
  let out = ground(INK);
  for (let y = 0; y < 40; y++) for (let x = 0; x < 64; x++) if (w.get(x, y)) out += `<rect x="${x * 5}" y="${y * 5}" width="4.4" height="4.4" fill="${(x + y * 3) % 7 ? PALE : HI}"/>`;
  return out;
}
function doors(): string {
  const door = (x: number, f: string, open = false) =>
    open
      ? `<rect x="${x}" y="42" width="70" height="128" fill="${INK}"/><path d="M${x} 42h-26v136l26-8z" fill="${PALE}"/><path d="M${x + 22} 150q0-26 14-26t14 26v14h-5v-9H${x + 27}v9h-5zM${x + 40} 124l12-10 4 12z" fill="#a2a5b1"/>`
      : `<rect x="${x}" y="42" width="70" height="128" fill="${f}"/><circle cx="${x + 58}" cy="108" r="4.500" fill="${INK}"/>`;
  return `${ground(HI)}<rect y="170" width="320" height="30" fill="${INK}"/>${door(28, INK).replace(`r="4.500" fill="${INK}"`, `r="4.500" fill="${HI}"`)}${door(136, PALE, true)}${door(228, PALE)}`;
}
function lines(): string {
  const run = (slope: number, wob: number, n = 33) => Array.from({ length: n }, (_, i) => `${i ? 'L' : 'M'}${i * 10} ${(104 - slope * i + Math.sin(i * 1.7) * wob + Math.sin(i * 0.6) * wob).toFixed(1)}`).join('');
  return `${ground(PALE)}<path d="M0 104H320" stroke="#c9ccd6" stroke-width="2"/><path d="${run(-2, 3)}" fill="none" stroke="#8a8d99" stroke-width="6" stroke-linejoin="round"/><path d="${run(-1.5, 4)}" fill="none" stroke="#b9bcc6" stroke-width="6" stroke-linejoin="round"/><path d="${run(0.4, 4, 13)}" fill="none" stroke="${INK}" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"/><path d="${run(0.4, 4, 13)}" fill="none" stroke="${HI}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><path d="M168 62q0-26 27-26t27 24q0 17-18 25-9 5-9 17" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><circle cx="195" cy="126" r="8.500" fill="${INK}"/>`;
}
function days(): string {
  const rnd = random(23);
  let out = ground('#e8e9ee');
  const hit = new Set(Array.from({ length: 22 }, () => Math.floor(rnd() * 84)));
  for (let i = 0; i < 84; i++) {
    const [x, y] = [20 + (i % 12) * 24, 16 + Math.floor(i / 12) * 25];
    out += i === 41 ? `<rect x="${x - 5}" y="${y - 5}" width="30" height="30" rx="7" fill="${INK}"/><rect x="${x}" y="${y}" width="20" height="20" rx="4" fill="${HI}"/>` : `<rect x="${x}" y="${y}" width="20" height="20" rx="4" fill="${hit.has(i) ? INK : '#fff'}"/>`;
  }
  return out;
}
function bus(): string {
  let x = 14;
  let out = `${ground(HI)}<rect y="132" width="320" height="68" fill="${INK}"/>`;
  const wait = (n: number, from: number) => Array.from({ length: n }, (_, i) => `<circle cx="${from + 9 + (i % 5) * 15}" cy="${122 - Math.floor(i / 5) * 17}" r="6.500" fill="${INK}"/>`).join('');
  for (const [w, n] of [[34, 1], [30, 0], [146, 17], [34, 1]] as const) {
    out += `<rect x="${x}" y="142" width="22" height="42" rx="5" fill="${PALE}"/><rect x="${x + 4}" y="148" width="14" height="12" rx="2" fill="${INK}"/>`;
    out += wait(n, x + 26);
    x += w + 26;
  }
  return out;
}
function vote(): string {
  const col = (x: number, h: number, f: string, crown: boolean) => `<rect x="${x}" y="${168 - h}" width="64" height="${h}" rx="8" fill="${f}"/>${crown ? `<path d="M${x + 12} ${156 - h}l4-26 12 12 4-18 4 18 12-12 4 26z" fill="${INK}"/>` : ''}`;
  return `${ground(PALE)}<rect y="168" width="320" height="32" fill="${INK}"/>${col(36, 84, HI, true)}${col(128, 84, GREY, true)}${col(220, 84, INK, true)}`;
}
function friends(): string {
  const town = grow(random(9), 26, 1);
  const at = town.of.map((f, i) => {
    const a = i * 2.4;
    const r = 26 + 16.5 * Math.sqrt(i) - f.length * 1.5;
    return [160 + Math.cos(a) * r * 1.32, 100 + Math.sin(a) * r * 0.8] as const;
  });
  return ground(INK)
    + town.links.map(([a, b]) => `<path d="M${at[a]!.map((v) => v.toFixed(0)).join(' ')}L${at[b]!.map((v) => v.toFixed(0)).join(' ')}" stroke="#3d404a" stroke-width="2"/>`).join('')
    + at.map(([x, y], i) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(4 + Math.sqrt(town.of[i]!.length) * 2.2).toFixed(1)}" fill="${isLess(town, i) ? '#a2a5b1' : HI}"/>`).join('');
}
function roads(): string {
  const cars = (list: string) => list.split(' ').map((p) => `<circle cx="${p.split(',')[0]}" cy="${p.split(',')[1]}" r="5.500" fill="${INK}"/>`).join('');
  return `${ground('#c9ccd6')}<path d="M24 100L160 34 296 100M24 100L160 166 296 100" fill="none" stroke="#fff" stroke-width="20" stroke-linejoin="round"/><path d="M160 34V166" stroke="${HI}" stroke-width="20"/>${cars('50,88 66,80 82,72 98,64 114,57 130,49 146,41 160,48 160,64 160,80 160,96 160,112 160,128 160,146 174,159 190,152 206,144 222,136 238,128 254,120 270,112')}`;
}
function boxes(): string {
  // A real filling of 40 boxes, with its longest ring drawn in
  const names = fill(random(11), 40);
  const ring = rings(names)[0]!;
  const at = (b: number) => [26 + (b % 8) * 38.3, 28 + Math.floor(b / 8) * 36] as const;
  const line = `M${ring.map((b) => at(b).map((v) => v.toFixed(0)).join(' ')).join('L')}Z`;
  return ground(PALE)
    + names.map((_, b) => `<rect x="${(at(b)[0] - 14).toFixed(1)}" y="${at(b)[1] - 14}" width="28" height="28" rx="6" fill="${ring.includes(b) ? INK : '#c9ccd6'}"/>`).join('')
    + `<path d="${line}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="${line}" fill="none" stroke="${HI}" stroke-width="4" stroke-linejoin="round"/>`;
}
function ant(): string {
  const a = new Ant('RL', 512);
  for (let i = 0; i < 8600; i++) a.step(); // before anything happens: the card must not tell
  const { x0, y0, x1, y1 } = a.box;
  const s = Math.min(320 / (x1 - x0 + 5), 200 / (y1 - y0 + 5));
  const [ox, oy] = [160 - ((x0 + x1 + 1) / 2) * s, 100 - ((y0 + y1 + 1) / 2) * s];
  let d = '';
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    // Squares side by side become one bar
    if (!a.cells[y * a.size + x]) continue;
    const from = x;
    while (a.cells[y * a.size + x + 1]) x++;
    d += `M${(ox + from * s).toFixed(1)} ${(oy + y * s).toFixed(1)}h${((x - from + 1) * s).toFixed(1)}v${s.toFixed(2)}h-${((x - from + 1) * s).toFixed(1)}z`;
  }
  const [x, y] = [ox + (a.x + 0.5) * s, oy + (a.y + 0.5) * s];
  return `${ground(HI)}<path d="${d}" fill="${INK}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="${PALE}" stroke="${INK}" stroke-width="4"/>`;
}
function press(): string {
  const key = (x: number, f: string, ink: string, t: string) => `<rect x="${x}" y="34" width="132" height="116" rx="22" fill="${f}"/><text x="${x + 66}" y="118" font-size="72" font-weight="800" text-anchor="middle" fill="${ink}">${t}</text>`;
  const row = '0110100110110100101100'.split('').map((v, i) => `<rect x="${20 + i * 12.8}" y="170" width="10" height="14" rx="3" fill="${v === '1' ? HI : GREY}"/>`).join('');
  return `${ground(INK)}${key(20, PALE, INK, '左')}${key(168, HI, INK, '右')}${row}`;
}
function capsules(): string {
  const ball = (x: number, y: number, f: string, turn: number) => `<g transform="translate(${x} ${y}) rotate(${turn})"><circle r="19" fill="#fff"/><path d="M-19 0a19 19 0 0 1 38 0z" fill="${f}"/><circle r="19" fill="none" stroke="${INK}" stroke-width="4"/></g>`;
  const heap = ([[128, 88, INK, -20], [164, 94, HI, 12], [200, 87, GREY, -35], [146, 60, GREY, 30], [184, 62, INK, 18]] as [number, number, string, number][]).map((b) => ball(...b)).join('');
  return `${ground(PALE)}<path d="M96 112V76a68 62 0 0 1 136 0v36z" fill="#c9ccd6" stroke="${INK}" stroke-width="5"/>${heap}<rect x="86" y="110" width="156" height="90" rx="18" fill="${INK}"/><circle cx="134" cy="148" r="21" fill="${PALE}"/><rect x="117" y="143" width="34" height="10" rx="5" fill="${INK}"/><rect x="172" y="152" width="50" height="34" rx="9" fill="${GREY}"/>${ball(262, 170, HI, 25)}`;
}
function swap(): string {
  /** A wrapped box with its bow. */
  const box = (x: number, y: number, s: number, f: string, tie: string, turn: number) =>
    `<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="${s / 9}" fill="${f}"/><path d="M0 ${-s / 2}v${s}M${-s / 2} 0h${s}" stroke="${tie}" stroke-width="${s / 8}"/><path d="M0 ${-s / 2}c${-s / 3} ${-s / 2.400} ${-s / 1.700} 0 0 0c${s / 1.700} 0 ${s / 3} ${-s / 2.400} 0 0" fill="none" stroke="${f}" stroke-width="${s / 11}" stroke-linejoin="round"/></g>`;
  // It goes out, round, and toward the place it left. The list and the card cut the edges: all stays in the middle.
  const path = `<path d="M118 88C130 40 236 34 244 92S194 158 148 134" fill="none" stroke="${HI}" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 14"/><path d="M164 128l-20 4 9 18" fill="none" stroke="${HI}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `${ground(INK)}${path}${box(106, 123, 56, PALE, INK, -6)}${box(184, 58, 30, GREY, PALE, 14)}${box(240, 108, 26, PALE, GREY, -16)}`;
}
function car(): string {
  const seat = (x: number, y: number, f: string, edge = '') => `<rect x="${x}" y="${y}" width="24" height="16" rx="4" fill="${f}"${edge}/>`;
  // Five rows of three and two, lying. The list and the card cut the edges: the whole car stays in the middle.
  let out = `${ground(INK)}<rect x="62" y="42" width="196" height="122" rx="20" fill="${PALE}"/>`;
  for (let col = 0; col < 5; col++) {
    const x = 76 + col * 35;
    [50, 69, 88, 121, 140].forEach((y, row) => {
      const at = col * 5 + row;
      if (at === 21) return void (out += seat(x, y, '#fff', ` stroke="${INK}" stroke-width="4"`));
      out += at === 2 || at === 13 ? seat(x, y, HI, ` stroke="${INK}" stroke-width="3"`) : seat(x, y, [6, 10, 19, 24].includes(at) ? '#fff' : '#c9ccd6');
    });
  }
  return `${out}<path d="M88 96C100 124 130 128 150 130" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M140 122l12 8-11 8" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function dice(): string {
  /** A die seen from a corner: the top, the left and the right face, pips lying on each. */
  const die = (x: number, y: number, s: number, f: string, pip: string, [top, left, right]: number[]) => {
    const spots: Record<number, number[][]> = { 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] };
    const face = (m: string, n: number) => `<g transform="matrix(${m})"><path d="M-1-1H1V1H-1z" fill="${f}" stroke="${INK}" stroke-width=".09" stroke-linejoin="round"/>${spots[n]!.map(([a, b]) => `<circle cx="${a! * 0.5}" cy="${b! * 0.5}" r=".18" fill="${pip}"/>`).join('')}</g>`;
    const [w, h] = [s * 0.866, s * 0.5];
    return face(`${w / 2} ${h / 2} ${-w / 2} ${h / 2} ${x} ${y - h}`, top!) + face(`${w / 2} ${h / 2} 0 ${s / 2} ${x - w / 2} ${y + h / 2}`, left!) + face(`${w / 2} ${-h / 2} 0 ${s / 2} ${x + w / 2} ${y + h / 2}`, right!);
  };
  return `${ground('#c9ccd6')}${die(78, 108, 42, '#2a2c34', PALE, [3, 2, 4])}${die(160, 90, 42, '#fff', INK, [5, 4, 2])}${die(242, 108, 42, HI, INK, [4, 3, 5])}`;
}
function mikans(): string {
  const mikan = (x: number, r: number) => {
    const [ry, y] = [r * 0.86, 150 - r * 0.86];
    const top = y - ry * 0.86;
    return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="#ff9412"/><ellipse cx="${x - r * 0.45}" cy="${y - ry * 0.34}" rx="${r * 0.18}" ry="${ry * 0.26}" fill="#ffb24a"/><path d="M${x} ${top}q${r * 0.25} ${-r * 0.4} ${r * 0.65} ${-r * 0.16}q${-r * 0.28} ${r * 0.28} ${-r * 0.65} ${r * 0.16}z" fill="#2f7d32"/><circle cx="${x}" cy="${top}" r="${r * 0.11}" fill="#2f7d32"/>`;
  };
  const rollers = Array.from({ length: 11 }, (_, i) => `<circle cx="${10 + i * 30}" cy="166" r="7" fill="${GREY}"/>`).join('');
  // On the belt, small and large by turns; the list and the card cut the edges.
  return `${ground(HI)}<rect x="-20" y="150" width="360" height="32" rx="16" fill="${INK}"/>${rollers}${mikan(90, 20)}${mikan(153, 40)}${mikan(224, 27)}`;
}
function umbrella(): string {
  const rnd = random(5);
  const rain = Array.from({ length: 46 }, () => `M${(rnd() * 340).toFixed(0)} ${(rnd() * 180).toFixed(0)}l-6 18`).join('');
  // One walker under one umbrella; the list and the card cut the edges, so all stays in the middle.
  return `${ground(INK)}<path d="${rain}" stroke="${GREY}" stroke-width="3" stroke-linecap="round"/><g transform="translate(160 104) scale(.68) translate(-160 -110)"><path d="M160 34v6" stroke="${PALE}" stroke-width="7" stroke-linecap="round"/><path d="M76 102a84 66 0 0 1 168 0q-21-16-42 0q-21-16-42 0q-21-16-42 0q-21-16-42 0z" fill="${HI}"/><path d="M160 96v46" stroke="${PALE}" stroke-width="6" stroke-linecap="round"/><circle cx="142" cy="116" r="13" fill="${PALE}"/><path d="M140 134v22l-14 22m14-22l15 22M140 140l20 2" fill="none" stroke="${PALE}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}
function soba(): string {
  const noodle = (d: string) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#a89c8c" stroke-width="6" stroke-linecap="round"/>`;
  // Loose ends, and two of them brought together: no loop is shown. The list and the card cut the edges.
  const heap = ['M104 70q22-10 30 8t30 6t34 8', 'M98 112q18 16 34 2t32 4t26 22', 'M122 148q4-22 24-22t22-20t34-10', 'M140 50q-6 24 14 30t10 30', 'M214 118q-22 6-26 24t-24 18'].map(noodle).join('');
  const tying = `${noodle('M118 88q16 20 36 4')}${noodle('M208 66q-30-2-34 22t-20 4')}<circle cx="154" cy="92" r="12" fill="${HI}" stroke="${INK}" stroke-width="4"/>`;
  return `${ground(HI)}<g transform="translate(160 100) scale(.76) translate(-160 -100)"><circle cx="160" cy="100" r="82" fill="${PALE}" stroke="${INK}" stroke-width="13"/>${heap}${tying}</g>`;
}
/** Three coins of each, on the two sides of a line: nothing says who does better. The edges are cut away. */
function threes(): string {
  const coin = (x: number, y: number, one: boolean) =>
    `<g transform="translate(${x} ${y})"><circle r="27" fill="${PALE}" stroke="${INK}" stroke-width="5"/>${
      one ? `<path d="M-7-6l9-8h5v28h-9V-3l-5 4z" fill="${INK}"/>` : `<path d="M10 0L5 8.7H-5L-10 0l5-8.7H5zM10 0h9M5 8.7l5 8.3M-5 8.700l-5 8.300M-10 0h-9M-5-8.700l-5-8.300M5-8.700l5-8.300" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`
    }</g>`;
  const row = (y: number, faces: number[]) => faces.map((f, i) => coin(96 + i * 64, y, !!f)).join('');
  return `${ground(HI)}<g transform="translate(160 100) scale(.8) translate(-160 -100)"><rect x="64" y="96" width="192" height="8" rx="4" fill="${INK}"/>${row(62, [0, 1, 1])}${row(138, [0, 0, 1])}</g>`;
}
/** A pack in two halves, falling into one. Where each card lands says nothing about how well it mixes. */
function pack(): string {
  const card = (x: number, y: number, turn: number, f: string) => `<rect x="-40" y="-6" width="80" height="12" rx="4" fill="${f}" stroke="${INK}" stroke-width="3" transform="translate(${x} ${y}) rotate(${turn})"/>`;
  const half = (side: 1 | -1, f: string) => Array.from({ length: 5 }, (_, i) => card(160 + side * 66, 48 + i * 11, side * (30 - i * 3), f)).join('');
  const heap = Array.from({ length: 6 }, (_, i) => card(160 + (i % 2 ? 9 : -9), 122 + i * 11, i % 2 ? -4 : 4, i % 2 ? PALE : GREY)).join('');
  return `${ground(HI)}<g transform="translate(160 100) scale(.72) translate(-160 -109)">${half(-1, GREY)}${half(1, PALE)}${heap}</g>`;
}
/** A house cut open, its lift between two floors and somebody waiting high up. No arrow: nothing says which comes first. */
function lift(): string {
  const floors = [34, 62, 90, 118, 146].map((y) => `<rect x="86" y="${y}" width="148" height="4" fill="${INK}"/>`).join('');
  const rooms = [38, 66, 94, 122].map((y, i) => `<rect x="${96 + (i % 2) * 14}" y="${y + 9}" width="28" height="15" rx="3" fill="${GREY}"/>`).join('');
  const person = `<g transform="translate(204 62)"><path d="M-4 0v-10M4 0v-10" stroke="${INK}" stroke-width="4"/><rect x="-8" y="-22" width="16" height="15" rx="6" fill="${HI}" stroke="${INK}" stroke-width="2"/><circle cy="-28" r="6" fill="${INK}"/></g>`;
  return `${ground(HI)}<rect x="86" y="14" width="148" height="168" fill="${PALE}" stroke="${INK}" stroke-width="6"/>${floors}${rooms}<rect x="142" y="17" width="44" height="162" fill="#3a3c47"/><path d="M164 17V94" stroke="${PALE}" stroke-width="3"/><rect x="146" y="94" width="36" height="42" rx="6" fill="${HI}" stroke="${INK}" stroke-width="4"/><path d="M164 100v32" stroke="${INK}" stroke-width="3"/>${person}<rect y="182" width="320" height="18" fill="${INK}"/>`;
}
/** A crowd with one hand up: nothing says whether that one is ill. The edges are cut away. */
function crowd(): string {
  const man = (x: number, y: number, k: number, f: string, edge = '') => `<g transform="translate(${x} ${y}) scale(${k})"><circle cy="-13" r="6.500" fill="${f}"${edge}/><rect x="-8" y="-5" width="16" height="22" rx="7" fill="${f}"${edge}/></g>`;
  let out = ground(INK);
  for (let row = 0; row < 6; row++) for (let col = 0; col < 14; col++) {
    const [x, y] = [8 + col * 23 + (row % 2) * 11, 22 + row * 34];
    if (Math.abs(x - 160) > 38 || Math.abs(y - 100) > 58) out += man(x, y, 0.85, GREY);
  }
  return `${out}<path d="M178 96L200 48" stroke="${HI}" stroke-width="15" stroke-linecap="round"/>${man(160, 106, 3.1, HI)}`;
}
/** A bell over a row of tickets, the ones behind it not turned yet. */
function bell(): string {
  const tickets = Array.from({ length: 9 }, (_, i) => `<rect x="${-14 + i * 40}" y="150" width="33" height="62" rx="4" fill="${i === 4 ? HI : i < 4 ? PALE : GREY}"/>`).join('');
  return `${ground('#b3261e')}<path d="M160 14v18" stroke="${INK}" stroke-width="8"/><path d="M106 118q10-14 12-44a42 42 0 0 1 84 0q2 30 12 44z" fill="${HI}"/><path d="M96 118h128" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><circle cx="160" cy="132" r="10" fill="${INK}"/><path d="M84 50q-16 22-10 48M236 50q16 22 10 48M62 40q-22 32-12 70M258 40q22 32 12 70" fill="none" stroke="${PALE}" stroke-width="6" stroke-linecap="round"/>${tickets}`;
}
/** Hands in a ring, each with one coin on it for somebody else. */
function purses(): string {
  const at = Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2 - Math.PI / 2; return [160 + Math.cos(a) * 112, 106 + Math.sin(a) * 72] as const; });
  return `${ground('#8a4b1f')}${at.map(([x, y], i) => { const [u, v] = at[(i * 3 + 2) % 7]!; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)}Q160 106 ${u.toFixed(0)} ${v.toFixed(0)}" fill="none" stroke="${PALE}" stroke-width="4" stroke-dasharray="3 11" stroke-linecap="round"/>`; }).join('')}${at.map(([x, y], i) => `<path d="M${(x - 21).toFixed(0)} ${(y + 24).toFixed(0)}v-14q0-20 21-20t21 20v14z" fill="${i % 2 ? GREY : '#fff'}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="${x.toFixed(0)}" cy="${(y - 18).toFixed(0)}" r="14" fill="#fff" stroke="${INK}" stroke-width="5"/>`).join('')}<circle cx="160" cy="112" r="30" fill="${HI}" stroke="${INK}" stroke-width="7"/><text x="160" y="124" font-size="32" font-weight="800" text-anchor="middle" fill="${INK}">10</text>`;
}
/** Two hands, about to meet, before a hall of others: nothing says whether they do it together. */
function hands(): string {
  const palm = `<path d="M-13 74V22Q-15 8-9 4l2-44q1-8 7-8t7 8l1 34 3-42q1-8 7-8t7 8l1 44 5-32q2-7 8-6t6 9l-6 54q2 22-8 36v40z" fill="${HI}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`;
  let far = '';
  for (let row = 0; row < 5; row++) for (let col = 0; col < 13; col++) {
    const [x, y, gap] = [14 + col * 25 + (row % 2) * 12, 22 + row * 40, 2 + ((col * 7 + row * 5) % 9)];
    far += `<path d="M${x - gap} ${y + 9}l-2-18M${x + gap} ${y + 9}l2-18" stroke="#4fb0a5" stroke-width="5" stroke-linecap="round"/>`;
  }
  return `${ground('#17443f')}${far}<g transform="translate(112 112) rotate(16)">${palm}</g><g transform="translate(208 112) scale(-1 1) rotate(16)">${palm}</g>`;
}
/** Nine drawers with a figure on each: nothing says which is full. */
function drawers(): string {
  let out = `${ground('#5a2a4f')}<rect x="52" y="14" width="216" height="176" rx="10" fill="${INK}"/>`;
  for (let i = 0; i < 9; i++) {
    const [x, y] = [62 + (i % 3) * 68, 24 + Math.floor(i / 3) * 54];
    const on = i === 4;
    out += `<rect x="${x - (on ? 6 : 0)}" y="${y - (on ? 2 : 0)}" width="${on ? 72 : 60}" height="${on ? 56 : 46}" rx="5" fill="${on ? HI : PALE}"/><text x="${x + 30}" y="${y + 31}" font-size="${on ? 34 : 28}" font-weight="800" text-anchor="middle" fill="${INK}">${i + 1}</text><rect x="${x + 21}" y="${y + 38}" width="18" height="${on ? 6 : 4}" rx="2" fill="${INK}"/>`;
  }
  return out;
}
function rings10(): string {
  const person = (x: number, f: string) => `<rect x="${x - 26}" y="128" width="52" height="60" rx="20" fill="${f}"/><circle cx="${x}" cy="108" r="21" fill="${f}"/>`;
  const bubble = (x: number, t: string, f: string, ink: string) => `<rect x="${x - 48}" y="24" width="96" height="46" rx="23" fill="${f}"/><path d="M${x - 10} 68l10 16 12-16z" fill="${f}"/><text x="${x}" y="56" font-size="26" font-weight="800" text-anchor="middle" fill="${ink}">${t}</text>`;
  const ring = (y: number) => `<ellipse cx="160" cy="${y}" rx="32" ry="9" fill="none" stroke="${HI}" stroke-width="7"/>`;
  return `${ground(INK)}${bubble(64, '叱る', PALE, INK)}${bubble(256, 'ほめる', HI, INK)}${person(64, GREY)}${person(256, GREY)}<rect x="154" y="84" width="12" height="104" rx="6" fill="${PALE}"/>${ring(52)}${ring(154)}${ring(176)}`;
}
/** Three hands of three kinds, meeting in the middle: nothing says how often. */
function threeHands(): string {
  const hand = (turn: number, h: number) => {
    const s = SHAPES[h]!;
    return `<g transform="translate(160 95) rotate(${turn}) translate(0 54) scale(0.95)"><rect x="-19" y="28" width="38" height="70" rx="8" fill="${GREY}" stroke="${INK}" stroke-width="5"/><g fill="${INK}" stroke="${INK}" stroke-width="9">${s.body}</g><g fill="${HI}">${s.body}</g><g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${s.lines}</g></g>`;
  };
  return `${ground('#1d3c8f')}${hand(0, 0)}${hand(120, 1)}${hand(240, 2)}`;
}
/** Daikon in a row under the eaves: nothing says what they weigh. */
function eaves(): string {
  const one = (x: number, f: string) => `<g transform="translate(${x} 62)"><path d="M0 0Q-20 -14 -22 -30M0 0V-32M0 0Q20 -14 22 -30" fill="none" stroke="#5d9440" stroke-width="10" stroke-linecap="round"/><path d="M-24 6Q0 -8 24 6C34 40 32 78 22 104Q12 120 0 132Q-12 120 -22 104C-32 78 -34 40 -24 6Z" fill="${f}"/></g>`;
  return `${ground('#34502c')}<path d="M0 0H320V14L302 28H0Z" fill="${INK}"/><path d="M0 40H320" stroke="${INK}" stroke-width="5"/>${[40, 100, 160, 220, 280].map((x) => one(x, x === 160 ? HI : PALE)).join('')}`;
}
/** A snowball on its way to two targets, one large and one small: nothing says who hits more. */
function targets(): string {
  const target = (x: number, y: number, r: number) => `<path d="M${x} ${y}V178" stroke="${INK}" stroke-width="${r / 5}"/>${[1, 0.68, 0.36].map((k, i) => `<circle cx="${x}" cy="${y}" r="${r * k}" fill="${[INK, PALE, HI][i]}"/>`).join('')}`;
  const ball = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`;
  return `${ground('#3a74ab')}${target(262, 70, 26)}${target(148, 92, 56)}<path d="M0 168Q90 146 180 164T320 156V200H0Z" fill="#fff"/>${ball(38, 124, 22)}${ball(66, 70, 13)}${ball(176, 76, 15)}${ball(214, 38, 8)}<path d="M176 56l5-15M193 64l13-9M160 62l-11-11" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`;
}
/** A straight wire and a coiled one on a wooden floor: nothing says which crosses more. */
function wires(): string {
  const wire = (d: string) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${PALE}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `${ground('#c98d4e')}<path d="M0 46H320M0 102H320M0 158H320" stroke="#6b4526" stroke-width="5"/><path d="M70 0V46M236 46V102M118 102V158M270 158V200" stroke="#6b4526" stroke-width="3"/>${wire('M34 168L150 26')}${wire('M196 62q52-34 76 4t-22 46q-52 8-40-28t50-6q34 46-6 72t-72 4q-22-22 4-32t34 12')}`;
}
/** Two walks over a row of cards, one above and one below, from different cards: where they end is left out. */
function walkers(): string {
  const cards = Array.from({ length: 8 }, (_, i) => `<rect x="${8 + i * 39}" y="72" width="33" height="56" rx="6" fill="${PALE}"/><text x="${24.5 + i * 39}" y="110" font-family="sans-serif" font-weight="800" font-size="24" text-anchor="middle" fill="${INK}">${['3', 'A', '2', '2', '3', '4', '9', '5'][i]}</text>`).join('');
  const hop = (from: number, to: number, up: boolean) => `<path d="M${24.5 + from * 39} ${up ? 68 : 132}Q${24.5 + ((from + to) / 2) * 39} ${up ? 4 : 196} ${24.5 + to * 39} ${up ? 68 : 132}" fill="none" stroke="${up ? '#fff' : INK}" stroke-width="7" stroke-linecap="round"/>`;
  const foot = (i: number, up: boolean) => `<circle cx="${24.5 + i * 39}" cy="${up ? 68 : 132}" r="9" fill="${up ? '#fff' : INK}"/>`;
  return `${ground('#5b3fa8')}${cards}${hop(0, 3, true)}${hop(3, 5, true)}${foot(0, true)}${hop(1, 2, false)}${hop(2, 4, false)}${hop(4, 7, false)}${foot(1, false)}`;
}
/** Eight uprights, ten rungs and the prize at the bottom left: no way down is traced. */
function amida(): string {
  const x = (i: number) => 34 + i * 36;
  const rungs = [3, 0, 5, 2, 6, 1, 4, 0, 3, 5].map((g, i) => `M${x(g)} ${56 + i * 9.6}h36`).join('');
  const tops = Array.from({ length: 8 }, (_, i) => `<circle cx="${x(i)}" cy="24" r="12" fill="#fff" stroke="${INK}" stroke-width="5"/>`).join('');
  return `${ground('#6fc7a0')}<path d="${Array.from({ length: 8 }, (_, i) => `M${x(i)} 40V156`).join('')}${rungs}" stroke="${INK}" stroke-width="6" stroke-linecap="round" fill="none"/>${tops}<circle cx="${x(0)}" cy="173" r="19" fill="${HI}" stroke="${INK}" stroke-width="5"/><text x="${x(0)}" y="181" font-family="sans-serif" font-weight="800" font-size="22" text-anchor="middle" fill="${INK}">当</text>`;
}
/** Two houses face each other; one card goes over, and the place of the other is only dotted. Nothing of what follows. */
function nengaCards(): string {
  const house = (x: number) => `<path d="M${x} 172V92l50-38 50 38v80z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
  const stamp = '<rect x="9" y="9" width="13" height="16" fill="#ec6a52"/>';
  return `${ground('#ec6a52')}${house(14)}${house(206)}<g transform="translate(40 100) scale(1)">${catPerson()}</g><g transform="translate(232 100)">${capPerson()}</g><g transform="translate(108 14) rotate(-8)"><rect width="58" height="84" rx="4" fill="#fff" stroke="${INK}" stroke-width="5"/>${stamp}<path d="M40 18v50M24 36v34" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></g><g transform="translate(146 100) rotate(8)"><rect width="42" height="62" rx="4" fill="none" stroke="${INK}" stroke-width="5" stroke-dasharray="11 9"/></g>`;
}
/** The earth in a cord, and the metre that is put into it still in the hand of nobody. Not how far it lifts. */
function earthCord(): string {
  const cord = (d: string, w = 1) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${15 * w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${HI}" stroke-width="${7 * w}" stroke-linecap="round"/>`;
  return `${ground('#8fbf5a')}<g transform="translate(116 104) scale(1.56)"><circle r="50" fill="#bfe3f0"/><path d="M-34-28q14-16 26-8t-4 18-4 20-12 6-16-18zM4 6q10-8 20 0t2 22-14 12-6-16-2-18zM12-34q14 0 20 12t-10 6-10-18z" fill="#4f8a3a"/></g>${cord('M38 104a78 78 0 1 1 156 0a78 78 0 1 1-156 0')}${cord('M226 132q14-26 30-8t34-10')}<text x="258" y="86" font-size="40" font-weight="800" text-anchor="middle" fill="${INK}">+1m</text>`;
}
/** One lucky slip held up before a rope full of folded ones: nothing says how many on it are lucky. */
function shrineRope(): string {
  const knot = (x: number, y: number, turn: number) => `<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="-8" y="-6" width="16" height="50" rx="3" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M-12-4L12 8M12-4L-12 8" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>`;
  const line = (y: number) => `<path d="M-6 ${y}Q160 ${y + 22} 326 ${y}" fill="none" stroke="${INK}" stroke-width="7"/>`;
  const row = (y: number, n: number) => Array.from({ length: n }, (_, i) => { const x = 18 + (i * 284) / (n - 1); const u = (x + 6) / 332; return knot(Math.round(x), Math.round(y + 44 * u * (1 - u)), [-14, 8, -4, 16][i % 4]!); }).join('');
  return `${ground('#c83c14')}${line(26)}${row(26, 9)}${line(92)}${row(92, 8)}<g transform="translate(160 122) rotate(-6)"><rect x="-30" y="-38" width="60" height="112" rx="6" fill="${HI}" stroke="${INK}" stroke-width="6"/><g font-size="40" font-weight="800" text-anchor="middle" fill="${INK}"><text y="6">大</text><text y="52">吉</text></g></g>`;
}
/** The score on the fridge door, and two hands about to throw. */
function fridge(): string {
  const tally = (x: number, y: number, n: number) => Array.from({ length: n }, (_, i) => `<path d="M${x + i * 11} ${y}v26" stroke="${INK}" stroke-width="4.500" stroke-linecap="round"/>`).join('');
  return `${ground('#0b6e75')}<rect x="62" y="18" width="196" height="164" rx="6" fill="#fff" stroke="${INK}" stroke-width="6"/><circle cx="160" cy="20" r="11" fill="${HI}" stroke="${INK}" stroke-width="5"/><path d="M160 38V166M76 78H244" stroke="${INK}" stroke-width="5"/><g font-size="30" font-weight="800" text-anchor="middle" fill="${INK}"><text x="112" y="68">兄</text><text x="208" y="68">妹</text></g>${tally(92, 94, 4)}${tally(92, 132, 3)}${tally(188, 94, 4)}${tally(188, 132, 2)}`;
}
/** The tortoise at one end of a mochi that is being pulled, the flag at the other. Nothing of how far he gets. */
function longMochi(): string {
  const mochi = `<path d="M38 128Q160 144 270 128a20 20 0 0 1 0 40Q160 152 38 168a20 20 0 0 1 0-40Z" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`;
  const pull = `<path d="M180 46h106M268 28l22 18-22 18" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `${ground('#4a6b1f')}${mochi}<g transform="translate(78 130) scale(-1.9 1.9) translate(31 0)">${bucho}</g><path d="M266 130V82" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M264 82l-36 14 36 14z" fill="${HI}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>${pull}<path d="M20 100v96" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>`;
}
const ART: Record<string, () => string> = {
  gyakuten: fridge,
  omikuji: shrineRope,
  'nobiru-mochi': longMochi,
  himo: earthCord,
  nengajo: nengaCards,
  amidakuji: amida,
  'kazoe-aruki': walkers,
  harigane: wires,
  daikon: eaves,
  yukidama: targets,
  janken: threeHands,
  shikaru: rings10,
  ichimoji: drawers,
  hakushu: hands,
  kiroku: bell,
  watasu: purses,
  kensa: crowd,
  erebeta: lift,
  kiru: pack,
  osaki: threes,
  soba,
  kasa: umbrella,
  mikan: mikans,
  saikoro: dice,
  seki: car,
  koukan: swap,
  gacha: capsules, detarame: press, hako: boxes, ari: ant, life, 'monty-hall': doors, 'make-make': lines, tanjobi: days, bus, senkyo: vote, tomodachi: friends, michi: roads };
export const labArt = (slug: string) => ART[slug]?.() ?? ground(INK);
