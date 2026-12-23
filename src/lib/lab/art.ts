import { SEEDS, World } from './life';
import { grow, isLess } from './friends';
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
  const run = (slope: number, wob: number) => Array.from({ length: 33 }, (_, i) => `${i ? 'L' : 'M'}${i * 10} ${(104 - slope * i + Math.sin(i * 1.7) * wob + Math.sin(i * 0.6) * wob).toFixed(1)}`).join('');
  return `${ground(PALE)}<path d="M0 104H320" stroke="#c9ccd6" stroke-width="2"/><path d="${run(-2, 3)}" fill="none" stroke="#8a8d99" stroke-width="6" stroke-linejoin="round"/><path d="${run(-1.5, 4)}" fill="none" stroke="#b9bcc6" stroke-width="6" stroke-linejoin="round"/><path d="${run(2.4, 4)}" fill="none" stroke="${INK}" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"/><path d="${run(2.4, 4)}" fill="none" stroke="${HI}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>`;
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
const ART: Record<string, () => string> = { life, 'monty-hall': doors, 'make-make': lines, tanjobi: days, bus, senkyo: vote, tomodachi: friends, michi: roads };
export const labArt = (slug: string) => ART[slug]?.() ?? ground(INK);
