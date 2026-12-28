/**
 * What happens at an hour, drawn before the town of 「きょう」 (scripts/home-hours.ts): it stands on our own bank of the river.
 * Each picture is drawn round x 0 with its feet at y 0, inside x ±100 and at most 165 high; whoever calls it sets the size.
 */
import type { Pen } from './radio/draw';

type P = [number, number][];
/** `lit`: the light of the hour is dark, lamps shine. */
type Draw = (pen: Pen, lit: boolean) => void;

const INK = '#17181d';
const SKIN = '#e8c3a0';

/** Somebody from in front: feet at (x, y), `h` high. The arms go to two points. */
function body({ c, shape, disc, line }: Pen, x: number, y: number, h: number, coat: string, hair: string, left: [number, number], right: [number, number]): void {
  const w = h * 0.17;
  const neck = y - h * 0.74;
  line([[x - w * 0.5, y - h * 0.36], [x - w * 0.6, y]], c('#2b2f3f'), h * 0.1);
  line([[x + w * 0.5, y - h * 0.36], [x + w * 0.6, y]], c('#2b2f3f'), h * 0.1);
  shape(c(coat), [[x - w * 1.15, y - h * 0.3], [x - w, neck], [x + w, neck], [x + w * 1.15, y - h * 0.3]]);
  for (const [hx, hy, s] of [[...left, -1], [...right, 1]] as const) {
    line([[x + s * w * 0.8, neck + h * 0.05], [hx, hy]], c(coat), h * 0.09);
    disc(hx, hy, h * 0.055, c(SKIN));
  }
  disc(x, y - h * 0.87, h * 0.125, c(hair));
  disc(x, y - h * 0.845, h * 0.105, c(SKIN));
}

/** The curtain is up: a stage with a drum, a tuba and a fiddle. */
const concert: Draw = (pen) => {
  const { rect, shape, disc, line, glow } = pen;
  const on = { ...pen, c: (x: string) => x };
  glow(0, -70, 150, '#ffdf8a', 0.55);
  rect(-100, -150, 200, 150, '#7a1f1c');
  shape('#ffe9ae', [[-64, -130], [64, -130], [78, -20], [-78, -20]]);
  body(on, -44, -20, 74, '#2d5d8a', '#3b2a22', [-52, -58], [-28, -52]);
  shape('#8a4b1f', [[-52, -62], [-40, -66], [-34, -46], [-48, -42]]);
  line([[-62, -44], [-26, -62]], INK, 2);
  body(on, 44, -20, 74, '#2f7a56', INK, [36, -52], [54, -56]);
  line([[42, -76], [40, -44], [58, -40], [60, -88]], '#e2a92c', 7);
  shape('#e2a92c', [[46, -106], [76, -106], [64, -84], [57, -84]]);
  body(on, 0, -20, 80, '#c4412d', '#ddd6cb', [-20, -58], [20, -66]);
  rect(-25, -46, 50, 26, '#f4efe2');
  rect(-25, -48, 50, 5, '#c4412d');
  rect(-25, -25, 50, 5, '#c4412d');
  line([[-20, -58], [-6, -48]], INK, 3);
  line([[20, -66], [8, -48]], INK, 3);
  rect(-100, -20, 200, 20, '#8a5a34');
  for (const s of [-1, 1]) {
    shape('#d8392b', [[s * 100, -146], [s * 52, -146], [s * 62, -96], [s * 84, -60], [s * 88, 0], [s * 100, 0]]);
    line([[s * 82, -140], [s * 86, -90], [s * 95, -40]], '#a32720', 4);
    rect(s * 86 - 9, -66, 18, 6, '#ffd23c');
  }
  shape('#d8392b', [[-100, -165], [100, -165], [100, -140], [75, -126], [50, -140], [25, -126], [0, -140], [-25, -126], [-50, -140], [-75, -126], [-100, -140]]);
  for (let x = -60; x <= 60; x += 30) disc(x, -13, 4, '#ffe9ae');
};

/** The tortoise, as large as it is to the one who reports, with a microphone held before it. */
const tortoise: Draw = ({ c, shape, disc, line, rect }) => {
  for (const x of [-46, 26]) rect(x, -20, 26, 20, c('#93a463'));
  shape(c('#93a463'), [[44, -52], [74, -72], [92, -66], [94, -46], [78, -36], [50, -26]]);
  disc(78, -57, 18, c('#93a463'));
  disc(84, -61, 4, INK);
  line([[86, -47], [95, -49]], INK, 2.5);
  const shell: P = [];
  for (let i = 0; i <= 16; i++) shell.push([-8 - Math.cos((i / 16) * Math.PI) * 66, -16 - Math.sin((i / 16) * Math.PI) * 72]);
  shape(c('#5d6b3a'), shell);
  shape(c('#7a8a4e'), [[-26, -76], [8, -76], [16, -50], [-9, -34], [-34, -50]]);
  shape(c('#7a8a4e'), [[-58, -56], [-34, -72], [-42, -48], [-56, -30], [-66, -32]]);
  shape(c('#7a8a4e'), [[40, -56], [16, -72], [24, -48], [38, -30], [48, -32]]);
  rect(-76, -20, 136, 9, c('#475229'));
  line([[100, -150], [96, -96]], c('#c9ccd6'), 5);
  shape(c('#d8392b'), [[84, -112], [106, -108], [103, -92], [82, -96]]);
  disc(92, -84, 13, INK);
};

/** Three years of letters. */
const letters: Draw = ({ c, shape, line, disc, rect }) => {
  const env = (x: number, y: number, a: number, paper: string, seal: string) => {
    const at = (dx: number, dy: number): [number, number] => [x + dx * Math.cos(a) - dy * Math.sin(a), y + dx * Math.sin(a) + dy * Math.cos(a)];
    shape(c(paper), [at(-27, -18), at(27, -18), at(27, 18), at(-27, 18)]);
    line([at(-27, -18), at(0, 5), at(27, -18)], c('#9a8f7c'), 2.4);
    disc(...at(0, 4), 4.5, c(seal));
  };
  const rows = [[-66, -34, -2, 30, 64], [-50, -18, 16, 48], [-32, 2, 34], [-14, 18], [2]];
  const papers = ['#fbf6e8', '#f3d9a4', '#d8e6ee', '#f6cfc4', '#fbf6e8'];
  rows.forEach((row, r) => row.forEach((x, i) => env(x, -32 - r * 25, Math.sin(r * 5 + i * 3.7) * 0.42, papers[(r * 2 + i) % 5]!, i % 2 ? '#2f7a56' : '#d8392b')));
  rect(-92, -36, 184, 36, c('#d8392b'));
  rect(-92, -36, 184, 7, c('#a32720'));
  rect(-26, -22, 52, 6, INK);
};

/** The lamps go out: the windows left are joined to a constellation. */
const lightsOut: Draw = ({ shape, line, disc, glow }) => {
  shape('#0a0d1c', [[-100, 0], [-100, -62], [-72, -84], [-44, -62], [-44, -46], [-34, -46], [-34, -98], [6, -98], [6, -54], [22, -54], [48, -78], [74, -54], [74, -40], [100, -40], [100, 0]]);
  const stars: P = [[-72, -52], [-14, -78], [48, -48], [84, -22], [-20, -22]];
  line([stars[0]!, stars[1]!, stars[2]!, stars[3]!], '#ffe500', 2.6);
  line([stars[1]!, stars[4]!], '#ffe500', 2.6);
  for (const [x, y] of stars) {
    glow(x, y, 26, '#ffe88a', 0.7);
    disc(x, y, 6.5, '#fff3b0');
  }
};

/** The mortar, and two who pound. */
const mochi: Draw = (pen) => {
  const { c, shape, disc, line, rect } = pen;
  body(pen, -62, 0, 118, '#d8392b', INK, [-30, -112], [-22, -104]);
  line([[-40, -112], [12, -136]], c('#a9753f'), 7);
  line([[2, -158], [22, -114]], c('#c99a5c'), 22);
  body(pen, 66, 0, 104, '#2d5d8a', '#ddd6cb', [28, -58], [40, -52]);
  shape(c('#8a5a34'), [[-34, -50], [38, -50], [30, -26], [22, -20], [32, 0], [-28, 0], [-18, -20], [-26, -26]]);
  rect(-34, -53, 72, 8, c('#6d4323'));
  disc(-8, -56, 14, '#fffaf0');
  disc(10, -57, 16, '#fffaf0');
};

/** The bell of the last night, and the beam. */
const bell: Draw = ({ c, rect, line, shape, disc }) => {
  rect(-100, -162, 200, 13, c('#7a4a2a'));
  rect(-92, -162, 13, 162, c('#7a4a2a'));
  rect(79, -162, 13, 162, c('#7a4a2a'));
  line([[14, -150], [14, -132]], c('#7a4a2a'), 6);
  shape(c('#6d9f91'), [[-26, -38], [-22, -96], [-14, -122], [4, -134], [24, -134], [42, -122], [50, -96], [54, -38]]);
  rect(-30, -42, 88, 12, c('#456d63'));
  line([[-20, -92], [48, -92]], c('#456d63'), 4);
  disc(-14, -60, 10, c('#c9a34a'));
  line([[-68, -150], [-72, -64]], c('#cbb890'), 3);
  rect(-100, -70, 66, 16, c('#b98350'));
};

/** Everybody off the ground at once. */
const jump: Draw = (pen) => {
  const { c, line, rect } = pen;
  body(pen, -58, -34, 92, '#2f7a56', INK, [-86, -132], [-34, -134]);
  body(pen, 0, -52, 100, '#d8392b', '#6a4427', [-30, -158], [30, -158]);
  body(pen, 60, -28, 72, '#e2a92c', INK, [40, -106], [84, -104]);
  for (const [x, w] of [[-58, 30], [0, 24], [60, 28]] as const) rect(x - w / 2, -5, w, 5, c('#0d1124'));
  for (const x of [-84, -30, 30, 86]) line([[x, -14], [x, -26]], c('#ffffff'), 3.5);
};

/** The telephone nobody hangs up. */
const phone: Draw = ({ c, shape, disc, line }) => {
  shape(c('#d8392b'), [[-64, 0], [-50, -58], [50, -58], [64, 0]]);
  shape(c('#a32720'), [[-68, 0], [-65, -12], [65, -12], [68, 0]]);
  disc(0, -30, 23, '#fbf6e8');
  for (let i = 0; i < 9; i++) disc(Math.cos(i * 0.62 - 2.6) * 16, -30 + Math.sin(i * 0.62 - 2.6) * 16, 3.6, INK);
  disc(0, -30, 6, c('#d8392b'));
  const cord: P = [];
  for (let i = 0; i <= 40; i++) cord.push([-62 - Math.sin(i * 1.25) * 7 - i * 0.2, -14 - i * 2.3]);
  line(cord, c('#5a5f6b'), 3);
  line([[-62, -122], [-30, -140], [30, -140], [62, -122]], c('#a32720'), 17);
  shape(c('#a32720'), [[-80, -122], [-48, -122], [-44, -94], [-84, -94]]);
  shape(c('#a32720'), [[48, -122], [80, -122], [84, -94], [44, -94]]);
  for (const x of [98, 88]) line([[x - 6, -152], [x + 2, -138]], c('#ffffff'), 4);
};

/** A lamp and a page half written. */
const diary: Draw = ({ c, shape, line, rect }) => {
  shape(c('#e2a92c'), [[-88, 0], [-76, -104], [0, -92], [76, -104], [88, 0], [0, 10 - 20]]);
  shape('#fffaf0', [[-78, -10], [-68, -98], [-1, -86], [-1, -18]]);
  shape('#f3ecd9', [[78, -10], [68, -98], [1, -86], [1, -18]]);
  for (let i = 0; i < 4; i++) line([[-60 + i * -1.5, -80 + i * 16], [-12, -72 + i * 14.5]], '#6d6a63', 3);
  line([[12, -72], [40, -76]], '#6d6a63', 3);
  line([[44, -76], [84, -142]], c('#d8392b'), 10);
  shape(SKIN, [[40, -70], [40, -82], [49, -77]]);
  rect(79, -152, 11, 10, c('#f6cfc4'));
};

/** The clock whose one right minute has come. */
const clock: Draw = ({ c, disc, line, rect }) => {
  rect(-48, -12, 20, 12, c('#8a5a34'));
  rect(28, -12, 20, 12, c('#8a5a34'));
  disc(0, -76, 70, c('#8a5a34'));
  disc(0, -76, 57, '#fffaf0');
  for (let i = 0; i < 12; i++) {
    const [s, k] = [Math.sin((i / 12) * Math.PI * 2), -Math.cos((i / 12) * Math.PI * 2)];
    line([[s * 45, -76 + k * 45], [s * 51, -76 + k * 51]], INK, i % 3 ? 2.5 : 5);
  }
  line([[0, -76], [-22, -90]], INK, 7);
  line([[0, -76], [30, -106]], INK, 5);
  disc(0, -76, 6, c('#d8392b'));
};

/** The shop that never shuts. */
const shop: Draw = ({ c, rect, glow, shape }, lit) => {
  if (lit) glow(0, -50, 140, '#fff0b8', 0.6);
  rect(-96, -112, 192, 112, c('#e9e6dc'));
  rect(-96, -132, 192, 32, '#2f7a56');
  rect(-96, -108, 192, 6, '#d8392b');
  shape('#fffaf0', [[-22, -127], [22, -127], [22, -110], [-22, -110]]);
  rect(-84, -92, 168, 88, lit ? '#fff3c4' : '#bcd9e2');
  for (const x of [-70, -46, 40, 62]) for (const y of [-72, -52, -32]) rect(x, y, 16, 12, ['#d8392b', '#2d5d8a', '#e2a92c'][Math.abs(x + y) % 3]!);
  rect(-24, -92, 48, 92, lit ? '#fffbe6' : '#d6e9ee');
  rect(-2, -92, 4, 92, '#5a5f6b');
  rect(-88, -4, 176, 4, '#5a5f6b');
};

/** The year begins somewhere else first: the earth as an alarm clock. */
const world: Draw = ({ c, disc, shape, line }) => {
  for (const s of [-1, 1]) {
    line([[s * 34, -26], [s * 48, 0]], c('#c9ccd6'), 9);
    disc(s * 44, -132, 24, c('#d8392b'));
  }
  disc(0, -78, 62, c('#c9ccd6'));
  disc(0, -78, 53, '#2d5d8a');
  shape('#5fa06a', [[-40, -98], [-18, -120], [6, -112], [0, -92], [-14, -82], [-20, -58], [-36, -72]]);
  shape('#5fa06a', [[14, -76], [40, -88], [46, -62], [28, -40], [12, -52]]);
  line([[0, -78], [0, -118]], '#fffaf0', 6);
  line([[0, -78], [-14, -104]], '#fffaf0', 7);
  disc(0, -78, 6, '#ffe500');
};

/** The song of the town, out of four horns on a pole. */
const horns: Draw = ({ c, rect, shape, line }) => {
  rect(-5, -120, 10, 120, c('#5a5f6b'));
  for (const s of [-1, 1]) {
    shape(c('#c9ccd6'), [[0, -122], [0, -104], [s * 56, -80], [s * 56, -146]]);
    shape(c('#8b909e'), [[s * 52, -146], [s * 62, -146], [s * 62, -80], [s * 52, -80]]);
    line([[s * 74, -128], [s * 80, -113], [s * 74, -98]], '#ffe500', 5);
    line([[s * 88, -138], [s * 97, -113], [s * 88, -88]], '#ffe500', 5);
  }
};

/** The lion of the first days of the year, two pairs of feet under a green cloth. */
const lion: Draw = ({ c, shape, disc, line, rect }) => {
  for (const [x, y] of [[-78, 0], [-52, 0], [6, 0], [30, 0]] as const) {
    line([[x, -40], [x, y - 6]], c('#fffaf0'), 11);
    rect(x - 7, y - 8, 20, 8, INK);
  }
  shape(c('#2f7a56'), [[-96, -30], [-92, -84], [-60, -108], [-14, -100], [30, -112], [44, -30]]);
  for (const [x, y] of [[-72, -78], [-38, -66], [-62, -46], [-12, -78], [-16, -44], [14, -60]] as const) disc(x, y, 8, c('#fffaf0'));
  line([[-92, -80], [-104 + 6, -112]], c('#fffaf0'), 9);
  shape(c('#d8392b'), [[22, -132], [48, -146], [86, -138], [98, -112], [98, -92], [30, -88]]);
  shape(c('#d8392b'), [[32, -70], [94, -76], [98, -58], [40, -46]]);
  shape(c('#e2a92c'), [[42, -90], [97, -93], [97, -84], [42, -80]]);
  shape(c('#e2a92c'), [[42, -70], [94, -76], [94, -67], [44, -61]]);
  shape(INK, [[30, -88], [42, -86], [42, -66], [32, -70]]);
  disc(66, -116, 13, c('#e2a92c'));
  disc(68, -115, 7, INK);
  shape(INK, [[48, -138], [80, -140], [78, -130], [50, -127]]);
  shape(c('#fffaf0'), [[22, -132], [44, -148], [34, -164], [26, -152], [14, -156], [16, -142], [6, -136]]);
};

/** The first sun out of the sea, and somebody who came to see it. */
const sunrise: Draw = (pen) => {
  const { c, disc, rect, line, glow } = pen;
  glow(14, -52, 120, '#ffd9a0', 0.8);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1.05 + (i * 0.9) / 8);
    line([[14 + Math.cos(a) * 68, -52 + Math.sin(a) * 68], [14 + Math.cos(a) * 88, -52 + Math.sin(a) * 88]], '#ff7a3d', 6);
  }
  disc(14, -52, 54, '#ff5a36');
  rect(-100, -46, 200, 46, c('#2d5d8a'));
  for (const [x, y, w] of [[-20, -38, 68], [-6, -28, 40], [2, -18, 24]] as const) rect(x, y, w, 5, '#ff9a6a');
  body(pen, -64, 0, 84, '#e2a92c', INK, [-52, -24], [-40, -78]);
};

/** Bank notes for the children, new ones. */
const notes: Draw = ({ shape, disc, line, rect, c }) => {
  for (let i = 4; i >= 0; i--) {
    const [x, y] = [i * 7 - 14, -18 - i * 17];
    shape(i % 2 ? '#d9e2cf' : '#f1ead2', [[x - 74, y - 28], [x + 70, y - 34], [x + 74, y + 16], [x - 70, y + 20]]);
    line([[x - 70, y - 24], [x + 66, y - 30]], '#8c8a70', 2);
    disc(x, y - 7, 15, '#b9c4a4');
  }
  rect(-84, -8, 168, 8, c('#8a5a34'));
};

/** The television of the town, switched off, and two feet that come out of it. */
const television: Draw = ({ c, disc, rect, line }) => {
  line([[-14, -112], [-44, -146]], c('#c9ccd6'), 5);
  line([[4, -112], [38, -140]], c('#c9ccd6'), 5);
  rect(-92, -114, 184, 104, c('#f4dcae'));
  rect(-70, -10, 16, 10, c('#8a5a34'));
  rect(54, -10, 16, 10, c('#8a5a34'));
  rect(-80, -102, 118, 80, INK);
  disc(65, -78, 14, '#ff5a36');
  line([[50, -46], [80, -46]], c('#c69a5a'), 4);
  line([[50, -36], [80, -36]], c('#c69a5a'), 4);
  line([[-34, -40], [54, -26]], c('#f2a7a0'), 14);
  line([[-34, -58], [56, -52]], c('#f2a7a0'), 14);
  disc(58, -30, 9, c('#8dbd55'));
  disc(60, -56, 9, c('#8dbd55'));
};

/** A tub under steam: two heads with towels in it, and the octopus outside in a blanket. */
const bath: Draw = ({ c, shape, disc, line, rect, glow }) => {
  glow(-20, -70, 110, '#ffe2c4', 0.5);
  for (const [x, y] of [[-76, -112], [-20, -122], [36, -112]] as const) line([[x, y], [x - 7, y - 12], [x + 5, y - 24], [x - 2, y - 38]], c('#ffffff'), 7);
  for (const [x, hair] of [[-58, '#3a2f2a'], [2, '#ddd6cb']] as const) {
    disc(x, -74, 23, c(hair));
    disc(x, -69, 21, c(SKIN));
    rect(x - 19, -106, 38, 14, c('#fffaf0'));
    line([[x - 13, -70], [x - 5, -70]], INK, 3);
    line([[x + 5, -70], [x + 13, -70]], INK, 3);
  }
  shape(c('#c9935a'), [[-98, -60], [44, -60], [34, 0], [-88, 0]]);
  rect(-98, -62, 142, 10, c('#79c4c3'));
  rect(-93, -34, 132, 8, c('#8a5a3c'));
  disc(76, -48, 22, c('#7f8fc0'));
  rect(54, -48, 44, 44, c('#7f8fc0'));
  shape(c('#e2a92c'), [[52, -30], [100, -30], [100, 0], [48, 0]]);
  disc(69, -48, 5, '#fffaf0');
  disc(85, -48, 5, '#fffaf0');
  disc(69, -47, 2.5, INK);
  disc(85, -47, 2.5, INK);
};

/** The end of a very long line: some lie, one falls, few still stand, and behind the last hangs the bell. */
const dominoes: Draw = ({ c, shape, rect, disc, line }) => {
  const tile = (x: number, tilt: number, col: string) => {
    // The foot stays where it is; the head goes to the right.
    const [sin, cos] = [Math.sin(tilt), Math.cos(tilt)];
    const at = (dx: number, up: number): [number, number] => [x + dx * cos + up * sin, -9 + dx * sin - up * cos];
    shape(c(col), [at(-7, 0), at(7, 0), at(7, 84), at(-7, 84)]);
    shape(c('#ffffff'), [at(-7, 0), at(-3, 0), at(-3, 84), at(-7, 84)]);
  };
  line([[44, 0], [44, -158], [98, -158]], c('#7a4a2a'), 9);
  line([[78, -156], [78, -134]], c('#d8392b'), 6);
  shape(c('#5f7a5a'), [[62, -134], [94, -134], [100, -76], [56, -76]]);
  rect(54, -80, 48, 8, c('#47604a'));
  disc(78, -98, 6, c('#e2a92c'));
  rect(-100, -9, 200, 9, c('#8a5a34'));
  const cols = ['#d8392b', '#2d5d8a', '#e2a92c', '#2f7a56'];
  [[34, 0], [12, 0.12], [-12, 0.5], [-36, 0.86], [-60, 1.1], [-84, 1.24]].forEach(([x, a], i) => tile(x!, a!, cols[i % 4]!));
};

/** The second hand is nearly at the top: twelve strokes, the last quarter still light. */
const lastMinute: Draw = ({ c, disc, line }) => {
  disc(0, -86, 84, c('#ff6a3d'));
  disc(0, -86, 66, c('#fffaf0'));
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    line([[Math.sin(a) * 50, -86 - Math.cos(a) * 50], [Math.sin(a) * 58, -86 - Math.cos(a) * 58]], INK, i % 3 ? 4 : 8);
  }
  line([[0, -86], [-14, -132]], c('#d8392b'), 8);
  disc(0, -86, 8, INK);
};

/** By the words of the programme, so that a new show needs no code to appear; without a picture the town stands alone. */
const SCENES: readonly [RegExp, Draw][] = [
  [/^町のテレビ/, television], [/音楽会/, concert], [/部長/, tortoise], [/おたより|年賀状/, letters], [/消灯/, lightsOut], [/初日の出/, sunrise], [/もちつき/, mochi], [/獅子舞/, lion], [/鐘/, bell],
  [/さいごの1分/, lastMinute], [/^ドミノ/, dominoes], [/跳ぶ/, jump], [/電話/, phone], [/日記/, diary], [/時計/, clock], [/^小説/, shop], [/2027年|年明け/, world], [/歌/, horns], [/銀行/, notes], [/温泉/, bath],
];
export const sceneOf = (title: string): Draw | undefined => SCENES.find(([words]) => words.test(title))?.[1];
