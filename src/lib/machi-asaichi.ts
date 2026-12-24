/**
 * 朝市の通り, above 商店街 on 町の地図: one picture of 1440 like 坂の下, with twelve places for a
 * stall. Eleven are built; the last is a pitch the market has not filled yet (chalk, a hand cart). It is land,
 * not a building: a new work takes it over.
 */
import { INK, PAVE, ROAD, SNOW, at, bare, circ, ground, lamp, lights, line, path, put, rect, shade, tree, words } from './machi-pen';

const WOOD = '#8a5a3c';
const SKIN = '#f0c8a0';

const snowOn = (d: string) => `<path class="yuki" d="${d}" fill="${SNOW}"/>`;
/** A shape that shines at night, and stays in the daytime picture as it is. */
const shine = (s: string) => {
  put(s);
  lights.push(s);
};
/** Somebody standing: feet at y. */
const person = (x: number, y: number, coat: string, hat: string) =>
  line(`M${x - 3.5} ${y - 11}v10M${x + 3.5} ${y - 11}v10`, INK, 4) + rect(x - 8, y - 30, 16, 21, coat, 5) + circ(x, y - 37, 7.5, SKIN) + path(`M${x - 8} ${y - 38}a8 8 0 0 1 16 0Z`, hat);

/* ---------- the pitches nobody has taken yet ---------- */

/** A swept place with its corners marked in chalk. */
function pitch(x: number, y: number) {
  put(path(`M${x - 66} ${y - 52}H${x + 66}L${x + 78} ${y + 2}H${x - 78}Z`, '#1c24300d'));
  put(line(`M${x - 66} ${y - 36}v-16h20M${x + 46} ${y - 52}h20v16M${x + 76} ${y - 14}l2 16h-22M${x - 56} ${y + 2}h-22l3-16`, '#ffffff', 4));
}
/** A tarpaulin folded and tied, lying flat. */
const tarp = (x: number, y: number, f: string, dark: string) =>
  path(`M${x - 32} ${y - 16}L${x + 24} ${y - 20} ${x + 34} ${y - 2} ${x - 26} ${y + 2}Z`, dark) + path(`M${x - 32} ${y - 23}L${x + 24} ${y - 27} ${x + 34} ${y - 9} ${x - 26} ${y - 5}Z`, f) +
  line(`M${x - 8} ${y - 25}l6 19M${x + 10} ${y - 26}l7 18`, '#e3cfa8', 2.5) + snowOn(`M${x - 30} ${y - 23}l26-2q-4 8-13 6t-11 2Z`);
/** A white fish box; `open` shows the ice. */
const box = (x: number, y: number) =>
  rect(x - 19, y - 15, 38, 15, '#f7f7f2', 2) + rect(x - 21, y - 19, 42, 6, '#dfe4e6', 2) + line(`M${x - 9} ${y - 7}h18`, '#3f7fb5', 3);
const crate = (x: number, y: number) =>
  rect(x - 17, y - 22, 34, 22, '#c79a5b', 2) + line(`M${x - 15} ${y - 15}h30M${x - 15} ${y - 7}h30`, '#8a6236', 2.5) + line(`M${x - 11} ${y - 20}v18M${x + 11} ${y - 20}v18`, '#a97a3f', 3);
const cart = (x: number, y: number) =>
  line(`M${x + 26} ${y - 22}L${x + 56} ${y - 34}M${x + 52} ${y - 38}l8 8`, WOOD, 4.5) + rect(x - 36, y - 28, 66, 9, '#b08050', 2) + line(`M${x - 34} ${y - 28}v-10M${x + 28} ${y - 28}v-10M${x - 34} ${y - 37}h62`, WOOD, 3) +
  `<circle cx="${x - 8}" cy="${y - 13}" r="12.5" fill="none" stroke="${INK}" stroke-width="4"/>` + line(`M${x - 8} ${y - 24}v22M${x - 19} ${y - 13}h22`, '#6d7480', 2) + line(`M${x + 24} ${y - 19}v17`, WOOD, 4) +
  snowOn(`M${x - 34} ${y - 28}q8-9 19-4t17-2 14 6Z`);
const gull = (x: number, y: number) =>
  line(`M${x - 2} ${y - 5}v5M${x + 3} ${y - 5}v5`, '#e0a02e', 2) + path(`M${x - 11} ${y - 12}q2 8 12 8t9-10l6-2-6-4q-6-2-8 5Z`, '#ffffff') + path(`M${x - 11} ${y - 12}l14 0q-4 7-10 4Z`, '#9aa2ae') + circ(x + 9, y - 16, 1.2, INK);

function pitches() {
  pitch(1320, 462);
  put(cart(1296, 458) + crate(1372, 450) + box(1365, 428) + tarp(1346, 468, '#3f7f7a', '#2f625e'));
}

/* ---------- the ones that are open ---------- */

/** ケーキ屋: 店が、持ち手のついたケーキの箱。窓に、サンタの鼻 */
function cakeya() {
  shade(122, 196, 158);
  put(line('M92 62C92 36 104 28 122 28S152 36 152 62', '#8c1c3a', 11));
  put(rect(50, 60, 144, 136, '#fffaf0', 3) + rect(50, 60, 144, 44, '#f3dfc7', 3) + rect(50, 101, 144, 4, '#dcc4a6'));
  put(snowOn('M48 62q0-8 9-8h22q9 4 18 0h48q10 5 20 0h22q9 0 9 8-15 7-30 1t-34 2-36-2-30 3-18-4Z'));
  put(words(122, 90, 'ケーキ', 22, '#8c1c3a'));
  shine(rect(60, 112, 76, 60, '#ffd98a', 5));
  put(`<g>` + path('M60 172v-22q12-14 24-6t22-4 30 6v26Z', '#fffdf6') + path('M76 138q4-24 26-22 16 2 20 16Z', '#d9483b') + circ(124, 134, 5, '#ffffff') + rect(74, 134, 48, 8, '#ffffff', 4) + `<ellipse cx="98" cy="149" rx="20" ry="10" fill="#f0c8a0"/>` + circ(98, 151, 5, '#ec8b74') + circ(88, 147, 1.8, INK) + circ(108, 147, 1.8, INK) + path('M77 151q4 18 21 18t21-18q-8 7-21 6t-21-6Z', '#ffffff') + `</g>`);
  put(rect(146, 112, 38, 84, '#8c1c3a', 3) + circ(177, 156, 2.6, '#ffc23d'));
  shine(rect(152, 119, 26, 32, '#ffd98a', 2));
  put(rect(50, 180, 92, 16, '#e2cbb0'));
  put(person(214, 197, '#2f5d52', '#2b1a1c') + rect(220, 171, 17, 14, '#fffaf0', 1.5) + rect(227, 171, 3, 14, '#d9483b'));
}

/** 雪の観測小屋: 屋根に風見と風速計。庭に、足の長い白い百葉箱。戸口の布に、大きな結晶 */
function yukigoya() {
  shade(600, 196, 170);
  put(line('M566 74V22M552 34h28', '#5d6470', 3) + circ(552, 34, 5, '#d9483b') + circ(580, 34, 5, '#d9483b') + path('M566 14l16 6-16 6Z', '#e0a02e'));
  put(rect(530, 92, 104, 104, '#3f6f86') + line('M530 118h104M530 144h104M530 170h104', '#345d71', 2.5));
  put(path('M520 94L582 54 644 94Z', '#2d4555') + snowOn('M518 94L582 50 646 94h-14L582 64 532 94Z'));
  shine(rect(540, 106, 36, 34, '#ffd98a', 3));
  put(line('M558 106v34M540 123h36', '#f7f4ea', 3));
  put(rect(588, 108, 36, 88, '#1f3240', 2));
  const [x, y] = [606, 142];
  put(Array.from({ length: 6 }, (_, i) => `<g transform="rotate(${i * 60} ${x} ${y})">` + line(`M${x} ${y}v-15M${x} ${y - 7}l-5-5M${x} ${y - 7}l5-5`, '#ffffff', 2.4) + `</g>`).join(''));
  // 百葉箱
  put(line('M660 196v-42M688 196v-42M660 176h28', '#dfe4e6', 4) + rect(652, 118, 44, 38, '#ffffff', 2) + line('M657 127h34M657 134h34M657 141h34M657 148h34', '#c3cbd1', 2.4) + path('M646 119l28-13 28 13Z', '#dfe4e6') + snowOn('M645 119l29-16 29 16q-14 4-29 0t-29 0Z'));
}

/** 空き地: 土管と、1本のほそい木。立っている子の影だけが、ありえないほど長い */
function akichi() {
  shade(1082, 196, 150);
  put(path('M1000 172Q1040 150 1090 154T1166 176L1158 200Q1080 210 1006 198Z', '#c4b03a'));
  put(path('M1034 194L1048 188 1152 146 1168 152 1160 164 1052 196Z', '#221c4c'));
  for (const [x, y] of [[1096, 118], [1126, 118], [1111, 94]] as const) put(rect(x - 14, y - 26, 28, 30, '#cfcabf', 4) + circ(x, y + 4, 14.5, '#d9d3c6') + circ(x, y + 4, 9, '#4a4150'));
  put(snowOn('M1096 70q15-9 30 0v6q-15 5-30 0Z'));
  put(line('M1034 180l-7 14M1040 180l8 12', '#2f4f9e', 5) + path('M1026 154q11-6 22 0l5 28h-32Z', '#ffe100') + line('M1026 158l-12-8M1048 158l12 6', '#ffe100', 5) + circ(1037, 142, 13, '#ffe100') + path('M1030 132l7-11 7 11Z', '#ffe100') + circ(1036, 143, 9, SKIN) + circ(1033, 142, 1.4, INK) + circ(1040, 142, 1.4, INK));
}

/** 写真館: 店が、三脚にのった古いカメラ。レンズの中に、ならんだ家族 */
function shashinkan() {
  shade(842, 462, 150);
  put(line('M800 392L778 462M884 392L906 462M842 392v70', WOOD, 8));
  put(rect(776, 316, 132, 88, '#2b2f3a', 6) + rect(784, 324, 116, 72, '#3b4150', 4) + rect(806, 292, 72, 26, '#8c5a3c', 3) + words(842, 311, '写真', 17, '#fff6dc'));
  put(snowOn('M772 318q2-10 14-10h20v8h72v-8h18q14 1 16 10-18 6-34 1t-40 2-38-1Z'));
  put(circ(842, 362, 37, '#c9a25a') + circ(842, 362, 31, '#1c2430'));
  shine(circ(842, 362, 27, '#ffd98a'));
  put([[826, 366, 5.5, '#2f5d8c'], [842, 360, 6, '#8a5bb5'], [858, 366, 5.5, '#3f7f7a']].map(([x, y, r, f]) => path(`M${Number(x) - 8} ${Number(y) + 19}q0-14 8-14t8 14Z`, String(f)) + circ(Number(x), Number(y), Number(r), SKIN)).join('') + path('M833 387q0-12 9-12t9 12Z', '#d9483b') + circ(842, 372, 4.6, SKIN));
  put(path('M908 330q34 4 30 44t-14 58q-12-30-8-60t-8-34Z', '#221c2c'));
  put(person(930, 462, '#6b4a34', '#22202a'));
}

/** 小ホール: 大屋根が、あいたままのグランドピアノのふた。入口の両わきは、鳴る前の手 */
function shoHall() {
  shade(362, 462, 168);
  put(path('M290 352L434 290 444 304 304 368Z', '#20242c') + line('M418 304v56', '#20242c', 5));
  put(snowOn('M288 351L432 287q6 1 7 7L296 356Z'));
  put(rect(282, 358, 160, 104, '#7f8f5e', 4) + rect(282, 358, 160, 14, '#20242c', 3));
  shine(rect(330, 384, 64, 78, '#ffe3a0'));
  put(path('M330 462v-30q-12-26-9-44t9 2 9 26 3 46Z', SKIN) + path('M394 462v-30q12-26 9-44t-9 2-9 26-3 46Z', SKIN));
  put(circ(354, 432, 4.5, '#20242c') + path('M349 438h9l2 10h10v3h-9v11h-3v-8h-9Z', '#20242c') + path('M364 440l20-8v18h-20Z', '#20242c') + line('M368 449v13M381 449v13', '#20242c', 2.4));
  put(words(362, 402, 'ホール', 12, '#20242c'));
}

/** 電器屋: テレビが壁いっぱい。屋根には、大きなアンテナ */
function denkiya() {
  shade(362, 196, 176);
  put(line('M320 76V24M306 30h28M310 41h20M314 52h12M307 30v-7M333 30v-7', '#5d6470', 3.5));
  put(`<g transform="rotate(-24 404 56)">` + `<ellipse cx="404" cy="52" rx="25" ry="11" fill="#c9cfd8"/>` + line('M404 52v-15', '#5d6470', 3) + circ(404, 36, 3.5, '#d9483b') + `</g>` + line('M404 58v18', '#5d6470', 5));
  put(rect(282, 82, 160, 114, '#f1e4c8') + rect(276, 72, 172, 12, '#2f4d6e', 2) + snowOn('M280 73q0-7 8-7h148q8 0 8 7-13 6-28 0t-32 2-30-2-34 2-32-2Z'));
  put(rect(288, 88, 148, 22, '#d9483b', 3) + words(362, 105, 'でんき', 16, '#fff6e4'));
  put(rect(288, 114, 104, 76, '#2a2c36', 4));
  const set = (i: number, j: number, sky: string, inside: (x: number, y: number) => string) => {
    const [x, y] = [293 + i * 32.5, 119 + j * 23.5];
    shine(rect(x, y, 29, 20, sky, 3) + inside(x, y));
  };
  set(0, 0, '#8fc0d8', (x, y) => path(`M${x + 2} ${y + 20}L${x + 12} ${y + 6} ${x + 22} ${y + 20}Z`, '#40557a'));
  set(1, 0, '#ffd45c', (x, y) => circ(x + 14, y + 12, 6, '#f2612c') + rect(x, y + 13, 29, 7, '#3f7fb5'));
  set(2, 0, '#b9d2a1', (x, y) => path(`M${x + 6} ${y + 15}q8-14 16 0Z`, '#7a5530') + circ(x + 23, y + 13, 3, '#8d9d48'));
  set(0, 1, '#f2b7c4', (x, y) => circ(x + 14, y + 9, 5, SKIN) + path(`M${x + 6} ${y + 20}q8-12 16 0Z`, '#2f4d6e'));
  set(1, 1, '#eef2f4', (x, y) => ['#f2b705', '#3f7f7a', '#d65061', '#3f7fb5'].map((f, k) => rect(x + 2 + k * 6.3, y + 2, 6.3, 16, f)).join(''));
  set(2, 1, '#2f3a6a', (x, y) => circ(x + 20, y + 7, 4, '#fff3c4') + rect(x + 4, y + 11, 8, 9, '#ffd45c'));
  set(0, 2, '#9fd0b0', (x, y) => rect(x + 5, y + 5, 19, 12, '#ffffff', 2) + rect(x + 8, y + 8, 13, 2.5, INK));
  set(1, 2, '#8fc0d8', (x, y) => path(`M${x + 5} ${y + 10}q8-8 16 0l5-4v9l-5-4q-8 8-16-1Z`, '#f2612c'));
  set(2, 2, '#f6a25e', (x, y) => path(`M${x + 8} ${y + 17}v-7l7-6 7 6v7Z`, '#8a3a2c'));
  put(rect(400, 122, 34, 74, WOOD, 2)); shine(rect(405, 128, 24, 34, '#ffe9a5', 2));
  put(circ(405, 170, 2.5, '#e0b04a') + rect(396, 110, 42, 8, '#2f4d6e', 2));
  // 店の前に、1台だけ
  put(line('M453 196l4-10M475 196l-4-10', WOOD, 3) + rect(447, 164, 34, 24, '#8a5a3c', 4));
  shine(rect(451, 168, 21, 16, '#cfe8f2', 3));
  put(circ(477, 172, 1.8, '#f7f0df') + circ(477, 179, 1.8, '#f7f0df') + line('M458 164l-6-12M466 164l8-13', '#5d6470', 2));
}

/** 印刷所: のこぎりの形の屋根。刷りあがった大きな紙が、ひもに干してある */
function insatsu() {
  shade(842, 196, 186);
  put(rect(768, 96, 118, 100, '#c96f4a') + line('M768 112h118M768 130h118M768 148h118M768 166h118M768 184h118', '#b55f3d', 2));
  for (let i = 0; i < 3; i++) {
    const x = 764 + i * 42;
    put(path(`M${x} 98V60L${x + 42} 98Z`, '#4a5568') + snowOn(`M${x} 66V59L${x + 36} 92q-8 3-12-4t-12-8Z`));
    shine(path(`M${x + 4} 94V72L${x + 12} 79V94Z`, '#a9c4d2'));
  }
  put(rect(776, 106, 66, 20, '#f7f0df', 2) + words(809, 121, '印刷', 14, INK));
  shine(rect(778, 138, 40, 28, '#a9c4d2', 2)); put(line('M798 138v28M778 152h40', '#f7f0df', 2.5));
  put(rect(832, 136, 38, 60, '#5b3a28', 2)); shine(rect(837, 141, 28, 22, '#ffe9a5', 2));
  // 刷った紙の山
  put(rect(748, 178, 30, 18, '#fffaf0', 1) + line('M748 183h30M748 188h30', '#d9d1bf', 1.6) + rect(752, 171, 22, 8, '#fffaf0', 1));
  // ひもと、紙
  put(line('M936 196V84M934 86h6', WOOD, 6));
  put(line('M884 100Q910 112 936 94M884 148Q910 160 936 142', '#6b4f3a', 2));
  const sheet = (x: number, y: number, tilt: number, head: string) => {
    let grid = '';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) grid += rect(x + 3.5 + c * 5.2, y + 16 + r * 6, 3.4, 3.4, c === 0 ? '#d9483b' : '#8b8f9a');
    put(`<g transform="rotate(${tilt} ${x + 13} ${y})">` + rect(x, y, 26, 36, '#fffdf6', 1) + rect(x, y + 3, 26, 9, head) + grid + rect(x + 4, y - 3, 3.5, 7, '#e0a02e') + rect(x + 18.5, y - 3, 3.5, 7, '#e0a02e') + '</g>');
  };
  sheet(887, 104, 6, '#3f7fb5');
  sheet(913, 101, -8, '#d65061');
  sheet(888, 152, 5, '#5f9a4a');
  sheet(911, 150, -6, '#e0a02e');
}

/** 町の本屋: ひらいた本の形の、ひさし */
function honya() {
  shade(1320, 196, 184);
  put(rect(1254, 58, 132, 138, '#e9dcc2') + path('M1244 60L1262 40H1378L1396 60Z', '#5b4a6e') + snowOn('M1255 48l7-9h116l7 9q-13 6-27 0t-32 2-30-2-30 1Z'));
  shine(rect(1270, 68, 36, 24, '#a9c4d2', 2)); shine(rect(1334, 68, 36, 24, '#a9c4d2', 2));
  put(line('M1288 68v24M1352 68v24', '#e9dcc2', 2.5));
  // 本の背がならぶ窓
  put(rect(1262, 140, 76, 56, '#5b3a28', 2)); put(rect(1266, 144, 68, 48, '#ffe9b8', 1)); lights.push(rect(1266, 144, 68, 48, '#ffd45c99', 1));
  const spines = ['#d9483b', '#3f7fb5', '#5f9a4a', '#f2b705', '#8c4a6e', '#3f7f7a', '#c96f4a', '#2f4d6e'];
  for (let row = 0; row < 2; row++) {
    for (let i = 0, x = 1269; x < 1326; i++) {
      const [w, h] = [5 + ((i * 3 + row) % 4), 15 + ((i * 5 + row * 2) % 6)];
      put(rect(x, 167 + row * 23 - h, w, h, spines[(i + row * 3) % 8]!));
      x += w + 1.2;
    }
    put(rect(1266, 167 + row * 23, 68, 2.5, WOOD));
  }
  put(rect(1346, 140, 30, 56, '#6b4f3a', 2)); shine(rect(1350, 145, 22, 26, '#ffe9a5', 2));
  // ひさし: 表紙の上に、左右のページ
  put(path('M1226 146L1244 106Q1282 90 1320 112 1358 90 1396 106L1414 146Q1366 130 1320 150 1274 130 1226 146Z', '#a8323f'));
  put(path('M1234 138L1249 106Q1284 92 1320 112V144Q1278 126 1234 138Z', '#fffaf0') + path('M1406 138L1391 106Q1356 92 1320 112V144Q1362 126 1406 138Z', '#f3ecdc'));
  put(line('M1256 112q26-7 52 4M1252 120q28-7 56 5M1248 128q30-7 60 6M1332 116q26-11 52-4M1332 125q28-12 56-5M1332 134q30-13 60-6', '#9a94a0', 2.4));
  put(line('M1320 112v34', '#c9bfa8', 3) + path('M1340 100v40l6-6 6 4v-40Z', '#f2b705'));
  // 立ち読み
  put(person(1400, 197, '#3f7f7a', INK) + path('M1388 174l8 3 8-3v10l-8 3-8-3Z', '#d9483b') + line('M1396 177v10', '#fffaf0', 1.4));
  put(rect(1232, 182, 30, 14, WOOD, 1) + rect(1235, 176, 24, 6, '#3f7fb5') + rect(1238, 170, 22, 6, '#f2b705') + rect(1234, 164, 24, 6, '#5f9a4a'));
}

/** 交換ノートの家: 戸の差し入れ口に、大きなノート。となりに、長いえんぴつ */
function noteHouse() {
  shade(122, 462, 160);
  put(rect(160, 318, 17, 40, '#8c4a3a') + rect(157, 314, 23, 7, '#6b3428', 2));
  put(rect(66, 382, 112, 80, '#f6ead2') + path('M50 390L122 312 194 390Z', '#3f6fa3') + path('M50 390L122 312 194 390h-10L122 324 60 390Z', '#2f547e'));
  put(snowOn('M86 351L122 312 158 351q-8 6-16-2t-18 3-18-2-20 2Z'));
  shine(circ(122, 366, 12, '#a9c4d2')); put(line('M122 354v24M110 366h24', '#f6ead2', 2.5));
  put(rect(76, 390, 60, 72, WOOD, 3) + rect(82, 398, 48, 20, '#a3714e', 2) + rect(82, 446, 48, 12, '#a3714e', 2) + circ(128, 440, 2.8, '#f1d9a0'));
  // 差し入れ口と、つきでたノート
  put(rect(78, 428, 56, 11, '#e0b04a', 3) + rect(84, 431.5, 44, 4, INK, 2));
  put(`<g transform="translate(106 433) rotate(-13) scale(1.28) translate(-106 -433)">` + rect(88, 402, 38, 32, '#d9483b', 2) + rect(91, 405, 38, 29, '#fffdf6', 1) + line('M96 412h27M96 418h27M96 424h22', '#7f9db0', 2) + rect(88, 402, 7, 32, '#a8323f', 1) + '</g>' + rect(82, 434, 48, 5, '#c9962f', 1));
  shine(rect(144, 404, 26, 28, '#ffe9a5', 2)); put(line('M157 404v28M144 418h26', '#f6ead2', 2.5) + rect(141, 432, 32, 5, WOOD, 1));
  // えんぴつ
  put(`<g transform="rotate(9 196 462)">` + rect(190, 378, 13, 76, '#f2b705') + line('M196.500 380v72', '#d99a04', 3) + path('M190 378l6.500-17 6.500 17Z', '#e8c89a') + path('M194 368l2.500-7 2.500 7Z', INK) + rect(190, 452, 13, 6, '#c9cfd8') + rect(190, 457, 13, 7, '#e58a96', 3) + '</g>');
  // ポスト
  put(line('M40 462v-30', '#5d6470', 5) + rect(28, 414, 26, 20, '#d9483b', 4) + rect(33, 420, 16, 3, INK) + snowOn('M28 418q0-7 7-7h12q7 0 7 7Z'));
}

/** 待合所: 建物ごと、大きな時計。文字盤が1切れ、ぬいてある */
function machiai() {
  shade(600, 462, 168);
  const [cx, cy, r] = [600, 384, 76];
  const p = (min: number, d: number) => `${(cx + Math.sin((min * Math.PI) / 30) * d).toFixed(1)} ${(cy - Math.cos((min * Math.PI) / 30) * d).toFixed(1)}`;
  // 輪郭: 5分から15分までを切りとった丸と、下の壁
  const shape = `M${cx} ${cy}L${p(15, r)}A${r} ${r} 0 0 1 ${p(22.5, r)}L${cx + 54} 462H${cx - 54}L${p(37.5, r)}A${r} ${r} 0 1 1 ${p(5, r)}Z`;
  put(path(shape, '#2f625e'));
  put(path(`M${cx} ${cy}L${p(15, 64)}A64 64 0 1 1 ${p(5, 64)}Z`, '#fffaf0'));
  lights.push(path(`M${cx} ${cy}L${p(15, 64)}A64 64 0 1 1 ${p(5, 64)}Z`, '#ffe9a5'));
  let ticks = '';
  for (let m = 20; m <= 60; m += 5) ticks += line(`M${p(m, 56)}L${p(m, 61)}`, INK, m % 15 ? 2.5 : 5);
  put(ticks);
  lights.push(ticks);
  // ぬいた1切れは、少し外へ
  put(`<g transform="translate(7 -12)">` + path(`M${cx} ${cy}L${p(5, r)}A${r} ${r} 0 0 1 ${p(15, r)}Z`, '#2f625e') + path(`M${cx + 6} ${cy - 5}L${p(5.9, 64)}A64 64 0 0 1 ${p(14, 64)}Z`, '#ffd21e') + '</g>');
  put(snowOn(`M${p(48, r + 1)}A${r + 1} ${r + 1} 0 0 1 ${p(3.5, r + 1)}Q${p(1, 62)} ${p(57, 72)}T${p(52, 71)}T${p(48, r + 1)}Z`));
  // 中の待合所
  put(path('M560 462V420Q560 404 576 404H624Q640 404 640 420V462Z', '#3a2f28'));
  lights.push(path('M560 462V420Q560 404 576 404H624Q640 404 640 420V462Z', '#ffd45c55'));
  put(rect(566, 442, 68, 6, '#c79a5b', 2) + line('M572 448v12M628 448v12', '#c79a5b', 4));
  put(rect(572, 424, 17, 20, '#d9483b', 5) + circ(580.5, 418, 7, SKIN) + path('M573 417a7.500 7.500 0 0 1 15 0Z', INK) + rect(605, 428, 15, 16, '#e0a02e', 5) + circ(612.5, 422, 6.5, SKIN) + path('M606 421a6.500 6.500 0 0 1 13 0Z', '#3f6fa3'));
  put(line('M578 444l8 3v12M610 444l8 3v12', INK, 4));
  // 針は、夜も見える
  shine(line(`M${cx} ${cy}L${p(5, 52)}`, INK, 4.5) + line(`M${cx} ${cy}L${p(50, 36)}`, INK, 6.5) + circ(cx, cy, 6, '#d9483b'));
}

/** 魚市場: あいた破風の中を、日の出がのぼる */
function ichiba() {
  shade(1082, 462, 208);
  put(path('M966 386L1082 298 1198 386Z', '#4a5568'));
  put(path('M990 380L1082 311 1174 380Z', '#ffd9a0'));
  lights.push(path('M990 380L1082 311 1174 380Z', '#ffe9a566'));
  put(line('M1082 362L1040 343M1082 362l-27-32M1082 362v-44M1082 362l27-32M1082 362l42-19', '#f6a25e', 5));
  shine(path('M1050 364a32 32 0 0 1 64 0Z', '#e5482f'));
  put(rect(1008, 362, 148, 18, '#3f7fb5') + line('M1022 369q6-5 12 0t12 0M1066 374q6-5 12 0t12 0M1112 368q6-5 12 0t12 0', '#b9dcea', 2.5));
  put(snowOn('M966 386L1082 298 1198 386h-12L1082 309 978 386Z'));
  put(rect(982, 386, 200, 76, '#3a4658')); lights.push(rect(982, 386, 200, 56, '#ffd45c55'));
  put(rect(974, 378, 216, 14, '#8a3a2c', 2) + rect(1042, 374, 80, 22, '#f7f0df', 3) + words(1082, 391, '魚市場', 15, INK));
  for (const x of [986, 1052, 1112, 1178]) put(rect(x - 4, 392, 8, 70, '#a97a3f'));
  // つるした大きな魚
  put(line('M1150 392v12', '#c9cfd8', 2) + path('M1150 404l-9-8h18l-9 8q17 14 9 34l-9 8-9-8q-8-20 9-34Z', '#7f97a0') + path('M1150 412q10 12 5 26l-5 5Z', '#dfe7ee') + circ(1145, 436, 2.2, INK));
  put(person(1090, 455, '#2f4d6e', '#d9483b') + rect(1081, 433, 18, 17, '#f7f4ea', 2));
  // 氷の箱
  for (const [x, y] of [[1014, 462], [1016, 444], [1124, 462]] as const) {
    put(box(x, y) + path(`M${x - 14} ${y - 20}q7-8 15-1l8-5v11l-8-4q-8 7-15-1Z`, y < 450 ? '#f2612c' : '#8fa9b8'));
  }
  put(box(1056, 464) + gull(1176, 340));
}

export function drawAsaichi() {
  ground(PAVE);
  if (!bare) {
    put(rect(720, 0, 720, 560, PAVE) + `<rect class="yuki" x="720" width="720" height="560" fill="#ffffff" opacity=".45"/>`);
    // 「町ができるまで」では、1段を1枚で使う。左右に、半分ずつのばす
    for (const x of [-720, 1440]) put(rect(x, 0, 720, 560, PAVE) + `<rect class="yuki" x="${x}" width="720" height="560" fill="#ffffff" opacity=".45"/>`);
    for (const x of [-494, 226, 946, 1666]) put(rect(x, 0, 32, 560, ROAD));
    put(rect(-720, 252, 2880, 36, ROAD) + line('M-708 270H2150', '#d9d1bf', 2, ' stroke-dasharray="14 16"'));
    for (const [x, y] of [[-650, 200], [-520, 440], [-300, 200], [-120, 440], [1520, 210], [1650, 440], [1860, 200], [2040, 430]] as const) tree(x, y);
  }
  pitches();
  at('game:cake-wa-buji');
  cakeya();
  at('art:yuki-no-michi');
  yukigoya();
  at('game:kagefumi');
  akichi();
  at('page:tools/shugo-shashin/');
  shashinkan();
  at('story:saisho-no-hakushu');
  shoHall();
  at('page:bangumi/');
  denkiya();
  at('page:tools/calendar/');
  insatsu();
  at('page:lives/tanpen/');
  honya();
  at('page:nikki/');
  noteHouse();
  at('page:nanpun/');
  machiai();
  at('page:tools/hatsuhinode/');
  ichiba();
  at();
  // 朝市の、のぼり
  for (const [x, y, f] of [[214, 250, '#d9483b'], [488, 250, '#3f7f7a'], [934, 250, '#3f7f7a'], [1208, 250, '#d9483b']] as const)
    put(line(`M${x} ${y}v-72h24`, '#6b7080', 3) + rect(x + 3, y - 70, 20, 48, f, 2) + words(x + 13, y - 51, '朝', 14, '#fffaf0') + words(x + 13, y - 32, '市', 14, '#fffaf0'));
  lamp(486, 462); lamp(1222, 462);
}
