/**
 * The pictures of あしたの人と、交換日記: what the writer drew on each page, on a 600×360 field, in the
 * page's own ink, two greys and one yellow, so they turn with the dark display. The reader's drawings come back in
 * them: the animal of page 3 gets two left boots and is seen again on pages 4, 9, 10 and 14.
 */
import { COLORS } from './nikki-pages';
import { type Answer, type Book, type Stroke } from './nikki';

const INK = 'var(--text)';
const SOFT = 'var(--surface-2)';
const PAPER = 'var(--bg)';
const HI = 'var(--hi)';
const DARK = '#0f1014';

const n = (v: number) => String(Math.round(v * 10) / 10);
const path = (d: string, fill = 'none', w = 4, stroke = INK) => `<path d="${d}" fill="${fill}" stroke="${w ? stroke : 'none'}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0, s = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${s ? INK : 'none'}" stroke-width="${s}"/>`;
const circ = (x: number, y: number, r: number, fill: string, s = 4) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${fill}" stroke="${s ? INK : 'none'}" stroke-width="${s}"/>`;
const move = (x: number, y: number, s: string, k = 1, turn = 0) => `<g transform="translate(${n(x)} ${n(y)})${turn ? ` rotate(${turn})` : ''}${k === 1 ? '' : ` scale(${k})`}">${s}</g>`;

/** A round station clock on a post; its foot stands at 0,0. Hands at `min` minutes past twelve. */
const clock = (min = 0, tall = 210) => {
  const a = (min / 60) * Math.PI * 2;
  const y = -tall;
  return path(`M0 0V${y + 44}`, 'none', 9) + circ(0, y, 46, HI, 6) +
    [0, 1, 2, 3].map((k) => path(`M${n(Math.sin((k * Math.PI) / 2) * 36)} ${n(y - Math.cos((k * Math.PI) / 2) * 36)}l${n(Math.sin((k * Math.PI) / 2) * -5)} ${n(Math.cos((k * Math.PI) / 2) * 5)}`, 'none', 4, DARK)).join('') +
    path(`M0 ${y}v-20`, 'none', 6, DARK) + path(`M0 ${y}l${n(Math.sin(a) * 31)} ${n(-Math.cos(a) * 31)}`, 'none', 4, DARK);
};
/** The bench; its middle foot line at 0,0. */
const bench = () =>
  path('M-98 0V-44M98 0V-44M-98-44V-92M98-44V-92', 'none', 7) + rect(-116, -56, 232, 14, PAPER, 4) + rect(-112, -98, 224, 13, PAPER, 4) + rect(-112, -78, 224, 13, PAPER, 4);
const book = (fill = HI) => `<g transform="rotate(-6)">${rect(-25, -9, 50, 9, fill, 2, 3.5)}</g>`;
/** A left boot; the ankle at 0,0, the toe to the right. */
const boot = (fill = SOFT) => path('M-11-4V26Q-11 33-4 33H25Q30 33 29 26 27 16 12 15L11-4Z', fill, 4) + path('M-11 3H11', 'none', 3);
const ground = (y = 322) => path(`M24 ${y}H576`, 'none', 4);
const stars = (list: readonly (readonly [number, number])[]) => list.map(([x, y]) => circ(x, y, 3, INK, 0)).join('');
/** Somebody small: a head, a coat. Feet at 0,0. */
const person = (h: number, fill = SOFT, arm = '') => path(`M-13 0V-14M13 0V-14`, 'none', 6) + path(`M-24-12Q-26 ${-h + 24} 0 ${-h + 22} 26 ${-h + 24} 24-12Z`, fill, 4) + circ(0, -h + 6, 17, PAPER, 4) + arm;

const strokesOf = (a: Answer | undefined): Stroke[] => (Array.isArray(a) ? a : []);
/** The reader's lines, through the middles of their points so that a quick hand looks smooth. */
export function strokePath(s: Stroke): string {
  if (s.length === 2) return `M${s[0]} ${s[1]}h.1`;
  let d = `M${s[0]} ${s[1]}`;
  for (let i = 2; i < s.length - 2; i += 2) d += `Q${s[i]} ${s[i + 1]} ${n((s[i] + s[i + 2]) / 2)} ${n((s[i + 1] + s[i + 3]) / 2)}`;
  return `${d}L${s.at(-2)} ${s.at(-1)}`;
}
export const inkOf = (strokes: readonly Stroke[], w = 6): string => strokes.map((s) => path(strokePath(s), 'none', w)).join('');

interface Fit { svg: string; left: number; right: number; bottom: number; feet: [number, number][] }
/** The reader's drawing moved into a box, standing on its lower edge. */
function fit(strokes: readonly Stroke[], x: number, y: number, w: number, h: number): Fit {
  const xs = strokes.flatMap((s) => s.filter((_v, i) => i % 2 === 0));
  const ys = strokes.flatMap((s) => s.filter((_v, i) => i % 2 === 1));
  if (!xs.length) return { svg: '', left: x, right: x + w, bottom: y + h, feet: [[x + w / 3, y + h], [x + (w * 2) / 3, y + h]] };
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(w / Math.max(40, x1 - x0), h / Math.max(40, y1 - y0), 1.4);
  const dx = x + w / 2 - ((x0 + x1) / 2) * k;
  const dy = y + h - y1 * k;
  // A leg hangs from the lowest line on either side of the middle.
  const mid = (x0 + x1) / 2;
  const low = (side: -1 | 1): [number, number] => {
    let best: [number, number] = [mid + (side * Math.max(40, x1 - x0)) / 4, y0];
    let found = -Infinity;
    xs.forEach((px, i) => {
      if ((px - mid) * side < (x1 - x0) * 0.08 || ys[i] <= found) return;
      found = ys[i];
      best = [px, ys[i]];
    });
    return [best[0] * k + dx, (found === -Infinity ? y1 : best[1]) * k + dy];
  };
  const feet: [number, number][] = [low(-1), low(1)];
  // Boots need room beside each other.
  const apart = 46 - (feet[1][0] - feet[0][0]);
  if (apart > 0) { feet[0][0] -= apart / 2; feet[1][0] += apart / 2; }
  return { svg: move(dx, dy, inkOf(strokes, Math.min(9, 6 / k)), k), left: x0 * k + dx, right: x1 * k + dx, bottom: y + h, feet };
}
/** ナナメ: the reader's animal in two left boots, standing on `y`. */
function naname(strokes: readonly Stroke[], x: number, y: number, w: number, h: number): string {
  const f = fit(strokes, x, y - h, w, h - 46);
  return f.svg + f.feet.map(([fx, fy]) => path(`M${n(fx)} ${n(fy)}V${y - 33}`, 'none', 5) + move(fx, y - 35, boot(HI))).join('');
}
/** Two left feet, one step after another. */
const steps = (list: readonly (readonly [number, number, number])[]) =>
  list.map(([x, y, t]) => move(x, y, path('M-9-4Q-9-9 0-8 12-7 12-1 12 5 1 5-9 5-9-4Z', INK, 0), 1, t)).join('');

const hill = () => path('M24 322H576M24 300Q120 240 210 286 300 214 420 280 500 246 576 284', 'none', 4);

export function doodle(b: Book, i: number): string {
  const animal = strokesOf(b[2]?.a);
  switch (i) {
    case 0:
      return ground() + move(430, 322, clock(0, 232)) + move(230, 322, bench()) + move(250, 266, book()) + stars([[80, 70], [150, 120], [300, 60], [530, 130], [340, 130]]);
    case 1: {
      const row = Array.from({ length: 11 }, (_v, k) => move(62 + (k % 6) * 92 + (k > 5 ? 46 : 0), k > 5 ? 256 : 128, boot(k === 10 ? HI : SOFT), 1.35));
      return path('M30 176H570M30 304H570', 'none', 5) + row.join('');
    }
    case 2: {
      const sleeper = (x: number, tilt: number, fill: string) => move(x, 262, path('M-32 0V-44Q-30-70 0-70 30-70 32-44V0Z', fill, 4) + `<g transform="rotate(${tilt} 0 -70)">${circ(0, -90, 21, PAPER)}${path('M-11-88q4 5 8 0M4-88q4 5 8 0', 'none', 3)}</g>`);
      return rect(30, 60, 540, 230, PAPER, 26, 6) + rect(62, 88, 476, 74, SOFT, 12) + path('M180 88V162M300 88V162M420 88V162', 'none', 4) +
        sleeper(120, 24, SOFT) + sleeper(222, 24, SOFT) + sleeper(324, -20, SOFT) + sleeper(470, 34, HI) + rect(48, 246, 504, 26, PAPER, 8) + path('M24 322H576M110 292v18M490 292v18', 'none', 6);
    }
    case 3:
      return ground() + naname(animal, 170, 322, 260, 262) + move(520, 322, clock(0, 150), 0.8) + path('M70 262v60M54 262h64v30H54Z', PAPER, 4) + path('M64 277h40m-10-9 11 9-11 9', 'none', 4);
    case 4:
      return hill() + `<circle cx="470" cy="196" r="46" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="3 13" stroke-linecap="round"/>` + move(76, 322, path('M-20-188L-46 0H46L20-188Z', HI, 0) + path('M-24-190H24L14-212H-14Z', INK, 4)) + move(256, 322, bench()) + move(290, 266, book(PAPER));
    case 5: {
      const c = COLORS[typeof b[4]?.a === 'number' ? (b[4].a as number) : 0] ?? COLORS[0];
      const late = c === COLORS.at(-1);
      const line = late ? '#f3f4f6' : DARK;
      return `<rect x="0" y="0" width="600" height="360" rx="18" fill="${c.hex}"/>` +
        (late ? [[90, 60], [190, 110], [320, 50], [450, 90], [540, 150]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#f3f4f6"/>`).join('') : `<path d="M352 250a68 68 0 0 1 136 0Z" fill="#fff" opacity=".85"/>`) +
        `<path d="M0 250Q120 196 230 240 330 190 440 246 520 220 600 240V360H0Z" fill="${DARK}" opacity="${late ? 0.6 : 0.28}"/>` +
        `<g style="--text:${line}">${ground() + move(220, 322, bench()) + move(220, 266, path('M-34 0V-30Q-34-36-28-36H28Q34-36 34-30V0Z', HI, 4) + path('M-15-36q0-20 15-20t15 20M-34-17H34', 'none', 4))}</g>`;
    }
    case 6:
      return move(120, 120, circ(-26, 0, 26, PAPER) + circ(36, 0, 26, PAPER) + path('M0-4q5-6 10 0M-52-4l-16-10M62-4l16-10')) +
        move(300, 110, path('M-14 44L18-46M14 44L-18-46', 'none', 7) + circ(-22, 56, 15, PAPER, 5) + circ(22, 56, 15, PAPER, 5)) +
        move(400, 250, path('M-28 0l-26-18v36ZM28 0l26-18v36Z', HI) + circ(0, 0, 30, HI) + path('M-14-12q14 10 0 26M8-24q16 20 0 46', 'none', 3, DARK)) +
        move(190, 256, path('M-14-32V-70H14V-32M-14 32V70H14V32', SOFT) + circ(0, 0, 36, PAPER) + path('M0 0V-22M0 0l8-20')) +
        path('M470 90h70M470 118h70M470 146h44', 'none', 4);
    case 7:
      return ground() + move(200, 322, bench()) + move(470, 322, person(128, SOFT, path('M20-78L48-112', 'none', 7))) +
        path('M530 200q12-8 22 0M536 220q9-5 15 0', 'none', 3) + move(140, 322, person(112, HI, '')) + path('M168 254l34 6', 'none', 6) + path('M196 250h26v20h-26Z', PAPER, 4);
    case 8:
      return naname(animal, 380, 210, 170, 176) + steps([[60, 320, -28], [104, 302, -22], [142, 276, -26], [186, 262, -20], [222, 234, -26], [268, 224, -20], [308, 200, -24]]) + steps([[330, 226, 158], [286, 252, 152], [246, 262, 158]]) + path('M24 344H576', 'none', 4) + path('M24 344V300', 'none', 4);
    case 9: {
      const sign = fit(strokesOf(b[8]?.a), 330, 40, 210, 150);
      return ground() + path('M435 322V206', 'none', 9) + rect(312, 24, 246, 182, HI, 12, 5) + `<g style="--text:${DARK}">${sign.svg}</g>` + naname(animal, 40, 322, 190, 220);
    }
    case 10:
      return circ(300, 210, 74, HI) + path('M300 104V72M206 136l-22-22M394 136l22-22M170 210h-32M430 210h32', 'none', 6) + `<rect x="14" y="246" width="572" height="110" fill="${PAPER}"/>` +
        path('M24 322H84V276H146V322H176V252L214 226 252 252V322H300V288H372V322H420V262H470V322H576', PAPER, 4) + rect(204, 270, 20, 22, SOFT, 0, 3) + rect(434, 280, 20, 18, SOFT, 0, 3);
    case 11:
      return ground() + move(390, 322, clock(0, 232)) + path('M308 322L352 92M352 322L380 112M316 280h42M324 238h38M332 196h36M340 154h34', 'none', 6) +
        move(150, 300, path('M-74 4Q-80-60 0-62 80-60 74 4 70 16 0 16-70 16-74 4Z', SOFT) + [[-24, -36], [-4, -44], [18, -38], [2, -28], [34, -24]].map(([x, y]) => circ(x, y, 2.5, INK, 0)).join('') + path('M22-74h74l14 22-14 22H22Z', HI) + `<text x="62" y="-43" text-anchor="middle" font-size="26" font-weight="800" fill="${DARK}" style="font-family:var(--display)">半額</text>`);
    case 12:
      return ground() + move(300, 322, clock(0, 232)) + path('M196 322L250 104M240 322L276 128M206 280h42M216 240h38M225 200h36M235 160h32', 'none', 6) +
        move(214, 212, person(112, SOFT, path('M18-68L50-112', 'none', 6) + path('M-9-106h-1M9-106h1', 'none', 0)) + circ(-7, -105, 7, PAPER, 3) + circ(9, -105, 7, PAPER, 3)) +
        move(470, 322, person(124, PAPER, path('M-18-76L-46-112', 'none', 6))) + move(422, 202, path('M-7-20V-36H7V-20M-7 20V36H7V20', SOFT, 3.5) + `<circle r="22" fill="${HI}" stroke="${INK}" stroke-width="4"/>` + path('M0 0V-13M0 0V-16', 'none', 4, DARK)) +
        rect(66, 262, 84, 60, PAPER, 6) + path('M66 282H150M96 262V250H120V262', 'none', 4);
    default: {
      const last = fit(strokesOf(b[12]?.a), 26, 40, 250, 270);
      return ground() + path('M300 34V306', 'none', 3) + last.svg + naname(animal, 330, 322, 150, 180) + move(526, 322, clock(0, 220)) + stars([[340, 60], [410, 90], [450, 44]]);
    }
  }
}

/** The cover: the same bench on two days, each its own 600×360 picture. */
export const cover = (night: boolean): string =>
  `<rect width="600" height="360" fill="${night ? '#1a1f36' : '#e8ebf0'}"/><g style="--text:${night ? '#f3f4f6' : DARK};--bg:${night ? '#1a1f36' : '#ffffff'}">` +
  ground() + move(400, 322, clock(0, 232)) + move(190, 322, bench()) + move(205, 266, book()) + (night ? stars([[60, 60], [140, 130], [250, 70], [320, 40], [500, 60], [540, 150]]) : '') + '</g>';
