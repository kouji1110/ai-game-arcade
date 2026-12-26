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
];
const SPOTS = [122, 362, 600, 842, 1082, 1320].flatMap((x) => [[x, 196], [x, 456]] as const);

const ROCK = '#533f42';
const BEDS = ['#c9695a', '#e8b58a', '#8fae9f', '#f1ddb4', '#5f7f86', '#d98a4e', '#ead0a6', '#7a5a6a'] as const;
const SKIN = ['#f0c8a0', '#a8704c'] as const;
const HOLE = 242;
/** Half the distance from crest to crest, and how high a crest stands over its trough: the slope of the roofs too. */
const [HALF, UP] = [120, 74];

export const boot = (x: number, y: number, turn: number) => `<g transform="translate(${x} ${y}) rotate(${turn})">${path('M-7-14H6V2Q6 10-2 10H-15Q-17 3-7 1Z', '#ffd21e') + rect(-8, -15, 15, 5, '#e0a800', 2) + rect(-15, 8, 20, 4, '#b98500', 2)}</g>`;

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
/** 初夢は、作れます: 屋根のない寝室。ふとんの上にねこ、頭の上に夢（のりを巻いた富士山） */
function yume(x: number, y: number) {
  put(rect(x - 78, y - 14, 156, 12, '#6f4d38', 3) + rect(x - 74, y - 26, 40, 13, '#fffdf6', 6) + circ(x - 52, y - 30, 11, '#f0c8a0') + path(`M${x - 56} ${y - 40}l5-9 5 9Z`, '#f0c8a0') + path(`M${x - 63} ${y - 32}q-2-10 8-10l-3 12Z`, INK) + line(`M${x - 50} ${y - 33}h5`, INK, 2));
  put(path(`M${x - 38} ${y - 12}q0-20 24-22 44-10 78 6 12 6 12 16Z`, '#3f6fb5') + line(`M${x - 20} ${y - 28}q40-12 84 8M${x - 26} ${y - 18}q46-10 96 2`, '#8fb0dd', 2.5));
  put(path(`M${x - 6} ${y - 36}q-2-15 16-15 20 0 24 15Z`, '#fffdf6') + path(`M${x - 14} ${y - 48}l3-7 5 5 6-1 5-4 1 8q0 9-10 9t-10-10Z`, '#fffdf6') + path(`M${x + 12} ${y - 51}q18 1 20 14-13 0-20-14Z`, '#33303f') + line(`M${x + 32} ${y - 38}q11-1 8-11`, '#33303f', 4));
  put(circ(x - 44, y - 50, 3, '#fffdf6') + circ(x - 40, y - 59, 4.5, '#fffdf6') + path(`M${x - 36} ${y - 66}q-10-22 12-24 10-16 28-6 20-4 20 14 8 12-8 17-24 8-52-1Z`, '#f7a3b4'));
  put(path(`M${x - 22} ${y - 65}q16-8 21-25 3-4 6 0 6 18 22 25Z`, '#2456b8') + path(`M${x - 6} ${y - 82}q4-6 5-8 3-4 6 0l5 8-4-1-4 4-4-4Z`, '#fffdf6') + rect(x - 5, y - 74, 14, 9, '#1c2b2a'));
  lights.push(path(`M${x - 36} ${y - 66}q-10-22 12-24 10-16 28-6 20-4 20 14 8 12-8 17-24 8-52-1Z`, '#ffd9e055'));
}
/** あと何cm切れば、安く送れる？: 背をひくく切った段ボールの家。切った分は、となりにつんである */
function hako(x: number, y: number) {
  put(rect(x - 76, y - 50, 104, 50, '#d2a062') + rect(x - 76, y - 50, 104, 10, '#b98a54') + path(`M${x - 76} ${y - 50}l-12-17h50l8 17ZM${x + 28} ${y - 50}l14-17h-50l-8 17Z`, '#e0b478') + rect(x - 32, y - 50, 15, 18, '#f1ddb4'));
  put(rect(x - 14, y - 30, 24, 30, '#7a4a2c', 2) + circ(x + 5, y - 14, 2, '#ffd21e') + rect(x - 66, y - 30, 26, 18, '#fffdf6', 2) + line(`M${x - 53} ${y - 30}v18M${x - 66} ${y - 21}h26`, '#7a4a2c', 2.5));
  put(line(`M${x - 76} ${y - 54}V${y - 88}M${x + 28} ${y - 54}V${y - 76}`, '#d8472e', 2.5).replace('<path', '<path stroke-dasharray="4 5"'));
  put(rect(x + 44, y - 9, 42, 9, '#b98a54') + rect(x + 47, y - 18, 38, 9, '#e0b478') + rect(x + 43, y - 27, 40, 9, '#c9975a'));
  put(line(`M${x + 54} ${y - 32}l16-20M${x + 70} ${y - 32}l-16-20`, INK, 4) + circ(x + 51, y - 30, 4.5, '#d8472e') + circ(x + 73, y - 30, 4.5, '#d8472e'));
  lights.push(rect(x - 66, y - 30, 26, 18, '#ffcf7a99', 2));
}

/** 足が動かないので、まわりを掃除しました: まん中の壁に穴のある、左右おなじ2部屋。片方にだけ人がいる。足もとに丸い掃除機 */
function ana(x: number, y: number) {
  put(rect(x - 84, y - 62, 168, 62, '#74442f') + rect(x - 78, y - 56, 73, 50, '#ffd3a8') + rect(x + 5, y - 56, 73, 50, '#a9d5f5') + rect(x - 6, y - 56, 12, 50, '#4f2c1d') + path(`M${x - 7} ${y - 6}v-22q7-9 14 0v22Z`, '#23140d'));
  for (const s of [-1, 1]) put(rect(x + s * 58 - 16, y - 22, 32, 16, '#fffdf6', 3) + rect(x + s * 58 - 16, y - 16, 32, 10, '#a5806c', 2) + rect(x + s * 40 - 7, y - 50, 14, 14, '#fffdf6', 1));
  put(line(`M${x - 28} ${y - 6}v-15M${x - 22} ${y - 6}v-15`, INK, 4) + rect(x - 32, y - 38, 14, 19, '#e0557a', 5) + circ(x - 25, y - 44, 7, SKIN[0]) + path(`M${x - 32} ${y - 44}a7 7 0 0 1 14 0q-7-4-14 0Z`, INK));
  put(rect(x + 14, y - 11, 22, 6, '#ffffff', 3) + circ(x + 25, y - 11, 2, '#e0341f'));
  lights.push(rect(x - 78, y - 56, 73, 50, '#ffcf7a55') + rect(x + 5, y - 56, 73, 50, '#ffcf7a22'));
}
/** うまい妹と、雪玉110球: 大きい的と小さい的、雪玉の山が2つ。妹はもう投げた */
function yukidama(x: number, y: number) {
  put(path(`M${x - 88} ${y}q20-12 60-8 50-10 116 8Z`, '#ffffff'));
  for (const [dx, h, r] of [[26, 52, 19], [70, 40, 9]] as const) put(line(`M${x + dx} ${y - 4}V${y - h}`, '#7a5b41', 4) + circ(x + dx, y - h, r, INK) + circ(x + dx, y - h, r * 0.68, '#fffdf6') + circ(x + dx, y - h, r * 0.36, '#d8472e'));
  for (const [dx, tall, coat, skin] of [[-34, 32, '#e2543a', SKIN[0]], [-70, 42, '#3f6fb5', SKIN[0]]] as const) {
    put(line(`M${x + dx - 4} ${y - 2}v-12M${x + dx + 4} ${y - 2}v-12`, INK, 5) + rect(x + dx - 9, y - tall, 18, tall - 11, coat, 7) + circ(x + dx, y - tall - 6, 8, skin) + path(`M${x + dx - 8} ${y - tall - 7}a8 8 0 0 1 16 0q-8-4-16 0Z`, INK));
  }
  put(line(`M${x - 27} ${y - 26}l13-13`, '#e2543a', 6) + circ(x + 2, y - 60, 5, '#ffffff') + line(`M${x - 9} ${y - 55}l-7 4`, '#ffffff', 2.5) + [[-56, 4], [-48, 4], [-52, 10]].map(([dx, dy]) => circ(x + dx!, y - dy!, 4.5, '#e4ebee')).join(''));
}

/** 水たまり: 立っているのは駐車場の看板だけ。足もとの水に、さかさの家が映っている */
function mizutamari(x: number, y: number) {
  put(rect(x - 48, y - 84, 5, 66, '#8b949a') + rect(x - 62, y - 92, 33, 33, '#ffd21e', 3) + path(`M${x - 51} ${y - 65}v-21h8q8 0 8 7t-8 7h-4v7Z`, INK) + rect(x + 34, y - 58, 26, 40, '#d8472e', 3) + rect(x + 38, y - 53, 18, 19, '#fffdf6', 2));
  put(path(`M${x - 84} ${y - 9}q4-13 38-12 60-5 104 1 28 1 26 11-4 9-44 9-70 5-104-1-22-1-20-8Z`, '#2456b8') + rect(x - 22, y - 19, 46, 9, '#ffcf7a') + path(`M${x - 30} ${y - 10}h62l-12 9h-38Z`, '#c8472e') + rect(x - 5, y - 19, 11, 9, '#7a4a2c') + circ(x - 56, y - 7, 4, '#fffdf6'));
  put(circ(x + 8, y - 66, 8, SKIN[1]) + path(`M${x - 1} ${y - 67}a9 9 0 0 1 18 0q-9-6-18 0Z`, INK) + path(`M${x - 1} ${y - 24}l2-33h14l3 33Z`, '#2f7d83'));
  lights.push(rect(x + 38, y - 53, 18, 19, '#dff3ff99', 2));
}
/** 向かい合って書ける紙: 1枚の大きな紙をはさんで、2人がおなじ時に書いている */
function mukai(x: number, y: number) {
  for (const [s, coat, skin] of [[-1, '#d8472e', SKIN[0]], [1, '#2f7a5f', SKIN[1]]] as const) put(rect(x + s * 64 - 13, y - 22, 26, 22, '#7a4a2c', 3) + path(`M${x + s * 78} ${y - 20}l${-s * 4}-34h${-s * 20}l${-s * 6} 34Z`, coat) + circ(x + s * 62, y - 64, 11, skin) + path(`M${x + s * 62 - 12} ${y - 65}a12 12 0 0 1 24 0q-12-8-24 0Z`, s < 0 ? INK : '#fffdf6') + line(`M${x + s * 60} ${y - 46}L${x + s * 34} ${y - 40}`, coat, 7) + line(`M${x + s * 34} ${y - 38}l${-s * 5}-14`, '#ffd21e', 4));
  put(rect(x - 44, y - 34, 88, 7, '#b98a54') + rect(x - 36, y - 27, 6, 27, '#7a4a2c') + rect(x + 30, y - 27, 6, 27, '#7a4a2c') + rect(x - 30, y - 38, 60, 4, '#fffdf6'));
  put(rect(x - 24, y - 90, 48, 30, '#fffdf6', 5) + line(`M${x - 17} ${y - 82}h20M${x - 17} ${y - 76}h13`, INK, 2.5) + line(`M${x + 17} ${y - 68}h-20`, '#2456b8', 2.5));
}
/** トマの67年: 石を積んで床を上げた家。戸口の柱に、水の来た高さの刻み。いちばん上の2本は、指2本ぶん離れている */
function toma(x: number, y: number) {
  for (const [r, n] of [5, 5, 5].entries()) for (let i = 0; i < n; i += 1) put(rect(x - 34 + i * 23 + (r % 2) * 3, y - 15 - r * 10, 21, 9, r === 2 && (i === 0 || i === n - 1) ? '#2a2b33' : (i + r) % 2 ? '#d8cba9' : '#b9a680', 3));
  put(rect(x - 38, y - 40, 122, 6, '#a9744a') + rect(x - 28, y - 68, 5, 28, '#7a5236') + rect(x + 70, y - 68, 5, 28, '#7a5236') + path(`M${x - 44} ${y - 62}L${x - 16} ${y - 92}h72l24 30Z`, '#b98548') + path(`M${x - 34} ${y - 73}h108l6 11H${x - 44}Z`, '#96683a'));
  put(rect(x - 60, y - 80, 13, 80, '#8a5f3d', 2) + line(`M${x - 60} ${y - 22}h13M${x - 60} ${y - 30}h13`, '#3a221c', 2.5) + line(`M${x - 60} ${y - 46}h13M${x - 60} ${y - 54}h13`, '#ffd21e', 3));
  put(path(`M${x + 8} ${y - 40}l3-17h12l3 17Z`, '#2c78b0') + circ(x + 17, y - 62, 7, SKIN[1]) + path(`M${x + 10} ${y - 63}a7 7 0 0 1 14 0q-7-5-14 0Z`, INK) + rect(x + 40, y - 48, 12, 8, '#d99a52', 4));
  put(path(`M${x - 92} ${y}v-9q12-6 24 0t24 0 24 0 24 0 24 0 24 0 24 0v9Z`, '#2f9c9ae6') + line(`M${x - 92} ${y - 9}q12-6 24 0t24 0 24 0 24 0 24 0 24 0 24 0`, '#f4fbf3', 3));
  lights.push(path(`M${x - 23} ${y - 40}v-28h93v28Z`, '#ffcf7a55'));
}
/** おいしかったです: ならんだ2つの玄関。左の人は容器をさし出し、右の人は頭を下げている。容器はからで、向こうが見える */
function nimono(x: number, y: number) {
  put(rect(x - 80, y - 62, 160, 62, '#d8a878') + rect(x - 80, y - 62, 160, 7, '#8a5a3c') + rect(x - 72, y - 48, 32, 48, '#17594f', 2) + rect(x + 40, y - 48, 32, 48, '#a51d2f', 2) + circ(x - 45, y - 22, 2.4, '#ffd21e') + circ(x + 45, y - 22, 2.4, '#ffd21e'));
  put(rect(x - 34, y - 44, 15, 9, '#fffdf6', 1) + words(x - 26.5, y - 37, '603', 7, INK) + rect(x + 19, y - 44, 15, 9, '#fffdf6', 1) + words(x + 26.5, y - 37, '602', 7, INK));
  for (const [s, coat, skin, tilt] of [[-1, '#3f6fb5', SKIN[1], 0], [1, '#e9c23a', SKIN[0], 4]] as const) put(rect(x + s * 24 - 8, y - 30, 16, 30, coat, 6) + circ(x + s * (23 - tilt), y - 38 + tilt, 8, skin) + path(`M${x + s * (23 - tilt) - 8} ${y - 39 + tilt}a8 8 0 0 1 16 0q-8-5-16 0Z`, INK) + line(`M${x + s * 20} ${y - 23}L${x + s * 11} ${y - 18}`, coat, 5));
  put(path(`M${x - 11} ${y - 25}h22l-3 13h-16Z`, '#ffffff99') + line(`M${x - 11} ${y - 25}h22l-3 13h-16Z`, '#fffdf6', 2) + line(`M${x - 13} ${y - 26}h26`, '#d8472e', 3.5));
  lights.push(rect(x - 34, y - 44, 15, 9, '#ffcf7aaa', 1) + rect(x + 19, y - 44, 15, 9, '#ffcf7aaa', 1));
}
/** 俺ならこうする: 腕を組んだ大きな人が、小さな受付のうしろに立っている。腕章は、台の上に置いたまま */
function orenara(x: number, y: number) {
  put(path(`M${x - 46} ${y}v-34q2-20 24-24l22-4 22 4q22 4 24 24v34Z`, '#1b2547') + circ(x, y - 74, 15, SKIN[0]) + path(`M${x - 16} ${y - 74}a16 16 0 0 1 32 0q-16-9-32 0Z`, INK) + path(`M${x - 8} ${y - 70}h16q0 9-8 9t-8-9Z`, '#7a1420'));
  put(line(`M${x - 34} ${y - 38}q0 16 34 10t28 0M${x + 34} ${y - 38}q0 16-34 10t-28 0`, '#fffdf6', 9));
  put(rect(x - 60, y - 16, 120, 16, '#c9935a') + rect(x - 60, y - 16, 120, 4, '#a8743f') + path(`M${x - 18} ${y - 21}q18-5 36 0v9q-18-5-36 0Z`, '#ffd21e'));
  put([[-78, '#e2482a'], [-68, '#2f8f6b'], [68, '#2f6fb0'], [79, '#f08a24']].map(([dx, f]) => rect(x + Number(dx) - 4, y - 14, 8, 14, String(f), 3) + circ(x + Number(dx), y - 18, 4.5, SKIN[1])).join(''));
}
/** 俺ならこうする サッカー監督編: グラウンドに出したソファ。すわった人がリモコンを向けた先で、3人がボールを追っている */
function kantoku(x: number, y: number) {
  put(rect(x - 86, y - 8, 172, 8, '#3f8a5c') + line(`M${x + 20} ${y - 4}h62`, '#fffdf6', 2) + line(`M${x + 80} ${y - 8}v-34h-20`, '#fffdf6', 3.5) + line(`M${x + 78} ${y - 34}l-14 26M${x + 70} ${y - 40}l-14 32`, '#fffdf688', 1.5));
  put(rect(x - 84, y - 46, 16, 42, '#c9694c', 6) + rect(x - 78, y - 24, 60, 16, '#e8956f', 6) + rect(x - 24, y - 32, 12, 26, '#c9694c', 5));
  put(path(`M${x - 66} ${y - 22}v-20q2-10 12-10t12 10v20Z`, '#2456b8') + rect(x - 54, y - 26, 34, 9, INK, 4) + rect(x - 28, y - 22, 8, 18, INK, 3) + circ(x - 53, y - 60, 9, SKIN[0]) + path(`M${x - 62} ${y - 61}a9 9 0 0 1 18 0q-9-5-18 0Z`, INK));
  put(line(`M${x - 48} ${y - 44}L${x - 28} ${y - 48}`, SKIN[0], 5) + `<g transform="translate(${x - 20} ${y - 51}) rotate(-12)">${rect(-9, -5, 20, 10, '#14563b', 3) + circ(6, 0, 2, '#e8492f') + circ(-1, 0, 1.6, '#f6efdd') + circ(-6, 0, 1.6, '#f6efdd')}</g>`);
  put([[14, '#fffdf6', 0], [32, '#e8492f', 1], [48, '#fffdf6', 0]].map(([dx, f, s]) => rect(x + Number(dx) - 4, y - 22, 8, 15, String(f), 3) + circ(x + Number(dx), y - 26, 4.5, SKIN[Number(s) as 0 | 1])).join('') + circ(x + 58, y - 11, 3.6, '#fffdf6') + circ(x + 58, y - 11, 1.4, INK));
}
export function drawShiwa() {
  land(`<g transform="translate(-720)">${folds('wide', 720, 0, 560)}</g><g transform="translate(1440)">${folds('wide', 720, 0, 560)}</g>${folds('wide', 1440, 0, 560)}`);
  at();
  for (const [x, y] of SPOTS) hollow(x, y);
  for (const [ref, x, y, draw] of [['game:otta-dake', 122, 196, otta], ['page:heya/', 362, 196, heya], ['game:hatsuyume', 600, 196, yume], ['page:tools/hako/', 842, 196, hako], ['story:ashi-ga-ugokanai', 1082, 196, ana], ['page:lab/yukidama/', 1320, 196, yukidama], ['art:mizutamari', 122, 456, mizutamari], ['page:lives/toma-kautu/movie/', 600, 456, toma], ['page:tools/mukai/', 362, 456, mukai], ['story:oishikatta-desu', 842, 456, nimono], ['game:ore-nara', 1082, 456, orenara], ['game:ore-kantoku', 1320, 456, kantoku]] as const) {
    at(ref);
    draw(x, y);
  }
  at();
  for (const [x, y, what] of FREE) EMPTY[what](x, y);
  // Somebody tries to press the ground flat again.
  put(line('M716 196v-14M724 196v-14', '#3a4152', 5.5) + rect(711, 160, 18, 25, '#f2c14e', 6) + line('M712 165l-7-19M728 165l7-19', '#f2c14e', 5) + circ(720, 152, 8.5, SKIN[1]) + path('M711 152a9 9 0 0 1 18 0q-9-6-18 0Z', INK));
}
