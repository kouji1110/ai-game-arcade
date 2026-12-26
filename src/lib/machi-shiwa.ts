/**
 * 折れまがった地層, between 地面の下 and 地球のまん中 on 町の地図: beds of rock pushed from both sides until they folded like paper
 * (chevron folds are real). Each of the twelve hollows lies under a crest, so its roof is the fold itself. The hole that somebody
 * dug passes down one of the troughs. No road, no bus, no snow; the lamps burn day and night.
 * `FREE` holds hollows waiting for a tenant: take one out, draw the house after `at(...)` (feet at y, inside x ± 88, at most 100
 * high, and the corners above 62 are cut off by the roof), add the place in machi.ts (y 196 or 456).
 */
import type { Shape } from './machi-ground';
import { GLOW, INK, at, circ, land, line, lights, path, put, rect, words } from './machi-pen';

type Empty = 'sakana' | 'tsuru' | 'mogura';
export const FREE: readonly (readonly [number, number, Empty])[] = [
  [600, 196, 'sakana'], [842, 196, 'mogura'], [1082, 196, 'tsuru'], [1320, 196, 'sakana'],
  [122, 456, 'tsuru'], [362, 456, 'sakana'], [600, 456, 'mogura'], [842, 456, 'tsuru'], [1082, 456, 'mogura'], [1320, 456, 'sakana'],
];
const SPOTS = [122, 362, 600, 842, 1082, 1320].flatMap((x) => [[x, 196], [x, 456]] as const);

const ROCK = '#533f42';
const BEDS = ['#c9695a', '#e8b58a', '#8fae9f', '#f1ddb4', '#5f7f86', '#d98a4e', '#ead0a6', '#7a5a6a'] as const;
const SKIN = ['#f0c8a0', '#a8704c'] as const;
const HOLE = 242;
/** Half the distance from crest to crest, and how high a crest stands over its trough: the slope of the roofs too. */
const [HALF, UP] = [120, 74];

const boot = (x: number, y: number, turn: number) => `<g transform="translate(${x} ${y}) rotate(${turn})">${path('M-7-14H6V2Q6 10-2 10H-15Q-17 3-7 1Z', '#ffd21e') + rect(-8, -15, 15, 5, '#e0a800', 2) + rect(-15, 8, 20, 4, '#b98500', 2)}</g>`;

/** The folded beds, `top` being where the district begins. On a phone the right half lies under the left one. */
export function folds(shape: Shape, w: number, top: number, th: number): string {
  const end = shape === 'wide' ? th : th * 2;
  const n = Math.ceil((w + 200) / (HALF * 2)) + 1;
  // Crest, trough, crest … from left to right; the first crest stands left of the map.
  const from = 122 - HALF * 2;
  const zig = (y: number) => `M${from} ${y - UP}${`l${HALF} ${UP} ${HALF} ${-UP}`.repeat(n)}`;
  const zag = `${`l${-HALF} ${UP} ${-HALF} ${-UP}`.repeat(n)}Z`;
  const out = [rect(-80, top - 4, w + 160, end + 8, ROCK)];
  const thick = [30, 17, 38, 12, 26, 34, 15, 30];
  const first = top + 92;
  const last = top + end - 16;
  let y = first;
  for (let i = 0; y < last; i += 1) {
    const h = Math.min(thick[i % thick.length]!, last - y);
    out.push(path(`${zig(y)}v${h}${zag}`, BEDS[i % BEDS.length]!));
    y += h;
  }
  // One side of every fold lies in the shade, as in a pleated sheet.
  let shade = '';
  for (let i = 0; i < n; i += 1) shade += `M${from + i * HALF * 2} ${first - UP}l${HALF} ${UP}V${last}l${-HALF} ${-UP}Z`;
  out.push(path(shade, '#2a1c2433'));
  // The hole, from 地面の下 down to the core.
  const [t0, t1] = [top - 6, top + end + 8];
  out.push(rect(HOLE - 26, t0, 52, t1 - t0, '#2a2c36') + line(`M${HOLE - 26} ${t0}V${t1}M${HOLE + 26} ${t0}V${t1}`, '#d9a05a', 4));
  out.push(line(`M${HOLE - 11} ${t0}V${t1}M${HOLE + 9} ${t0}V${t1}`, '#b98a55', 3.5) + line(Array.from({ length: Math.floor((t1 - t0 - 20) / 20) }, (_, i) => `M${HOLE - 11} ${t0 + 18 + i * 20}h20`).join(''), '#b98a55', 3));
  for (const [dy, turn] of [[120, 24], [392, -50], ...(shape === 'tall' ? [[700, 80], [930, 10]] : [])] as const) out.push(boot(HOLE, top + dy, turn));
  return out.join('');
}

/** A hollow under a crest, its floor at y. */
function hollow(x: number, y: number) {
  const gap = (g: number) => `M${x - 99 - g} ${y + 5 + g}V${y - 66 - g * 0.6}L${x} ${y - 127 - g * 1.25}L${x + 99 + g} ${y - 66 - g * 0.6}V${y + 5 + g}Z`;
  put(path(gap(7), '#3a2a30') + path(gap(0), '#fbeccb') + path(`M${x} ${y - 127}L${x + 99} ${y - 66}V${y + 5}H${x}Z`, '#f3dfb6') + rect(x - 99, y - 3, 198, 8, '#c79a68'));
  put(line(`M${x} ${y - 126}v9`, INK, 2) + circ(x, y - 113, 4.5, '#fff3c4'));
  lights.push(path(gap(0), '#ffcf7a2e') + circ(x, y - 113, 15, '#ffe9a544') + circ(x, y - 113, 5, '#fff3c4'));
}
const board = (x: number, y: number) => put(line(`M${x} ${y}v-18`, '#7a5b41', 5) + rect(x - 23, y - 42, 46, 25, '#fffdf6', 3) + words(x, y - 24, '空き', 16, INK));

const EMPTY: Record<Empty, (x: number, y: number) => void> = {
  /** A fish in the stone, folded in three with the beds it lies in. */
  sakana(x, y) {
    put(path(`M${x - 80} ${y - 26}l26-20 28 20 28-20 22 16-22 16-28-14-28 18-26-16Z`, '#b98d68'));
    put(line(`M${x - 76} ${y - 26}l22-9 28 14 28-14 14 6`, '#fff6e0', 3.5) + line([[-64, -31], [-54, -35], [-44, -30], [-26, -21], [-14, -27], [2, -35]].map(([dx, dy]) => `M${x + dx!} ${y + dy! - 8}v16`).join(''), '#fff6e0', 2.5) + circ(x + 15, y - 32, 3.4, INK));
    put(path(`M${x - 78} ${y - 26}l-10-13v26Z`, '#fff6e0'));
    board(x + 62, y);
  },
  /** A paper crane, as large as a dog. */
  tsuru(x, y) {
    put(path(`M${x - 34} ${y - 10}L${x - 66} ${y - 58}L${x - 14} ${y - 26}Z`, '#fffdf6') + path(`M${x - 34} ${y - 10}L${x - 40} ${y - 74}L${x + 6} ${y - 18}Z`, '#d8472e') + path(`M${x - 34} ${y - 10}L${x + 2} ${y - 66}L${x + 6} ${y - 18}Z`, '#f08a72') + path(`M${x + 6} ${y - 18}L${x + 30} ${y - 56}l12 5-10 3-14 34Z`, '#d8472e') + path(`M${x - 34} ${y - 10}L${x + 6} ${y - 18}L${x - 10} ${y}Z`, '#b83c27'));
    board(x + 64, y);
  },
  /** A mole reads the map the wrong way round. */
  mogura(x, y) {
    put(path(`M${x - 58} ${y}v-30q0-22 20-22t20 22v30Z`, '#5b4a52') + path(`M${x - 30} ${y - 34}l15 5-13 6Z`, '#f0a0b0') + circ(x - 34, y - 38, 2.4, '#fff6e0') + circ(x - 47, y - 38, 2.4, '#fff6e0') + line(`M${x - 52} ${y - 38}h22`, '#fff6e0', 1.6));
    put(path(`M${x - 20} ${y - 34}l12 5 12-5 12 5v24l-12-5-12 5-12-5Z`, '#cfe3b4') + path(`M${x - 8} ${y - 29}l12-5v24l-12 5Z`, '#a9c79a') + line(`M${x - 16} ${y - 18}l10 2 8-8 10 4`, '#d8472e', 2.5));
    board(x + 62, y);
  },
};

/* ---------- who lives here ---------- */

/** 折っただけです: 手紙を屏風に折った店。裏は朱色。看板の字は、折り目で1字足りない */
function otta(x: number, y: number) {
  const [a, b] = [y - 78, y - 66];
  // Four panels, now to the front, now to the back.
  for (const [i, x0] of [-84, -47, -10, 27].entries()) {
    const [l, r] = i % 2 ? [b, a] : [a, b];
    put(path(`M${x + x0} ${l}L${x + x0 + 37} ${r}V${y + (i % 2 ? 0 : -5)}L${x + x0} ${y + (i % 2 ? -5 : 0)}Z`, i % 2 ? '#dcd8c8' : '#fffef8'));
    if (i !== 2) put(line(Array.from({ length: 3 }, (_, j) => `M${x + x0 + 9 + j * 9.5} ${y - 57}v${[38, 30, 42][(i + j) % 3]}`).join(''), i % 2 ? '#8d9089' : '#4d5c58', 3.2));
  }
  put(path(`M${x + 64} ${y - 66}l18-15v69l-18 7Z`, '#d8472e') + path(`M${x - 84} ${y - 78}l37 12 37-12 37 12 37 0-6-9-31-4-37-12-37 12-34-11Z`, '#d8472e'));
  put(rect(x - 6, y - 45, 29, 45, '#2b3f3a', 2) + circ(x + 17, y - 21, 2, '#f1d9a0') + rect(x - 11, y - 60, 39, 14, '#fffdf6', 2) + words(x + 8, y - 49, '折ル', 12, '#c23a22'));
  // A customer, folded out of coloured paper like all of them.
  put(path(`M${x + 58} ${y}l15-24 15 24Z`, '#3f6fb5') + path(`M${x + 58} ${y}l15-24v24Z`, '#2b528d') + path(`M${x + 73} ${y - 53}l14 16-14 17-14-17Z`, '#fff3e6') + path(`M${x + 73} ${y - 53}l14 16-14-5-14 5Z`, '#e2543a') + line(`M${x + 67} ${y - 35}h3M${x + 76} ${y - 35}h3`, INK, 2.4));
  lights.push(rect(x - 6, y - 45, 29, 45, '#ffcf7a55', 2) + path(`M${x - 84} ${y - 78}l37 12V${y - 5}l-37 5ZM${x - 10} ${y - 78}l37 12V${y - 5}l-37 5Z`, '#fff3c433'));
}
/** あなたの部屋: 壁の1枚ない家。机に開いた本、壁にポスター、ひもの付いた電灯。中にはだれもいない */
function heya(x: number, y: number) {
  put(path(`M${x - 84} ${y - 62}L${x} ${y - 104}L${x + 84} ${y - 62}Z`, '#3a4152') + rect(x - 74, y - 64, 148, 65, '#8a5a3c') + rect(x - 68, y - 60, 136, 56, '#e9cfa4') + rect(x - 68, y - 12, 136, 9, '#a9744a'));
  for (const [dx, f, g] of [[-60, '#d8472e', '#ffffff'], [-40, '#2f7d83', '#ffd21e'], [-20, '#22365a', '#f0c8a0']] as const) put(rect(x + dx, y - 54, 16, 21, f, 1) + circ(x + dx + 8, y - 43, 5, g));
  put(rect(x + 30, y - 55, 30, 24, '#fffdf6', 2) + rect(x + 33, y - 52, 24, 18, '#22365a') + circ(x + 50, y - 45, 4, '#fff3c4') + line(`M${x + 45} ${y - 52}v18`, '#fffdf6', 2));
  put(line(`M${x - 48} ${y - 22}h48M${x - 44} ${y - 21}v14M${x - 4} ${y - 21}v14`, '#5b3a2a', 4) + path(`M${x - 36} ${y - 26}q7-5 13 0 6-5 13 0v4q-7-4-13 0-6-4-13 0Z`, '#ffffff'));
  put(rect(x + 18, y - 18, 46, 12, '#fffdf6', 3) + rect(x + 34, y - 20, 32, 14, '#4a7fb5', 4) + rect(x + 20, y - 21, 13, 7, '#ffffff', 3));
  put(line(`M${x + 8} ${y - 60}v11M${x + 14} ${y - 49}v14`, INK, 1.8) + path(`M${x - 4} ${y - 44}l5-7h14l5 7Z`, '#ffd21e'));
  lights.push(path(`M${x - 4} ${y - 44}h24l26 40H${x - 30}Z`, '#fff3c455') + path(`M${x - 4} ${y - 44}l5-7h14l5 7Z`, GLOW));
}

export function drawShiwa() {
  land(`<g transform="translate(-720)">${folds('wide', 720, 0, 560)}</g><g transform="translate(1440)">${folds('wide', 720, 0, 560)}</g>${folds('wide', 1440, 0, 560)}`);
  at();
  for (const [x, y] of SPOTS) hollow(x, y);
  for (const [ref, x, y, draw] of [['game:otta-dake', 122, 196, otta], ['page:heya/', 362, 196, heya]] as const) {
    at(ref);
    draw(x, y);
  }
  at();
  for (const [x, y, what] of FREE) EMPTY[what](x, y);
  // Somebody tries to press the ground flat again.
  put(line('M716 196v-14M724 196v-14', '#3a4152', 5.5) + rect(711, 160, 18, 25, '#f2c14e', 6) + line('M712 165l-7-19M728 165l7-19', '#f2c14e', 5) + circ(720, 152, 8.5, SKIN[1]) + path('M711 152a9 9 0 0 1 18 0q-9-6-18 0Z', INK));
}
