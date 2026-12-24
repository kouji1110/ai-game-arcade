/**
 * 操車場のあと, between 横丁のあたり and 海べの遊園地 on 町の地図: one picture of 1440 like 朝市の通り.
 * The trains have stopped where they were, and somebody lives in every carriage. Rails run through both
 * rows from edge to edge. Twelve places; all taken since 2026-12-24. `FREE` holds ends of track waiting for the next work:
 * to build there, take its entry out of `FREE`, draw a carriage (feet at y 196 or 462) and add the place in machi.ts.
 */
import { INK, ROAD, SNOW, at, bare, circ, ground, lamp, land, lights, line, path, pine, put, rect, shade, words } from './machi-pen';

const SKIN = '#f0c8a0';
const IRON = '#3a3f4c';
const GRAVEL = '#cfcabd';
export const FREE: readonly (readonly [number, number])[] = [];

const snowOn = (d: string) => `<path class="yuki" d="${d}" fill="${SNOW}"/>`;
/** Shines at night and is there by day as well. */
const shine = (s: string) => {
  put(s);
  lights.push(s);
};
/** What stands in a lit window (scripts/machi-kage.mts passes it over). */
const indoors = (s: string) => {
  put(s);
  lights.push(`<g data-indoors="">${s}</g>`);
};
const person = (x: number, y: number, coat: string, hat: string) =>
  line(`M${x - 3.5} ${y - 11}v10M${x + 3.5} ${y - 11}v10`, INK, 4) + rect(x - 8, y - 30, 16, 21, coat, 5) + circ(x, y - 37, 7.5, SKIN) + path(`M${x - 8} ${y - 38}a8 8 0 0 1 16 0Z`, hat);
const wheels = (y: number, ...xs: number[]) => xs.map((x) => circ(x, y - 9, 9, IRON) + circ(x, y - 9, 3.6, '#aab2bd')).join('');
/** Snow along a carriage roof from x to x + w. */
const roofSnow = (x: number, y: number, w: number) => snowOn(`M${x} ${y}q0-9 10-9h${w - 20}q10 0 10 9-${w * 0.12} 7-${w * 0.25} 1t-${w * 0.25} 2-${w * 0.25}-2-${w * 0.25}-1Z`);

/** One row of rails, from edge to edge. */
function rails(y: number, from: number, to: number) {
  let ties = '';
  for (let x = from + 10; x < to; x += 24) ties += `M${x} ${y - 4}v11`;
  put(rect(from, y - 5, to - from, 14, GRAVEL) + line(ties, '#8a7460', 6, ' style="stroke-linecap:butt"') + line(`M${from} ${y}H${to}`, '#7c8592', 3.4) + line(`M${from} ${y + 6}H${to}`, '#7c8592', 2));
}

/** 寝台車: 3段の寝台に、ひとりずつ。背の高い人の足だけ、窓から出ている */
function shindaisha() {
  shade(122, 198, 190);
  put(wheels(196, 58, 80, 164, 186) + rect(30, 178, 184, 8, IRON, 2));
  put(rect(28, 92, 188, 88, '#23407f', 8) + rect(28, 116, 188, 4, '#f7f4ea') + rect(28, 170, 188, 4, '#f7f4ea') + rect(36, 84, 172, 12, '#aab2bd', 6) + roofSnow(34, 88, 176));
  for (const x of [44, 100]) {
    shine(rect(x, 124, 46, 42, '#ffe0a0', 3));
    indoors([0, 1, 2].map((i) => rect(x, 135 + i * 14, 46, 2.5, '#8a5a3c') + circ(x + 9, 131 + i * 14, 4.4, SKIN) + rect(x + 13, 128 + i * 14, 28, 7, ['#e5352b', '#fffdf6', '#3f9a6d', '#f2a7b5', '#3f7fb5', '#ffd21e'][i + (x > 50 ? 3 : 0)], 3.4)).join(''));
  }
  // 足
  put(line('M146 154h15', '#ffd21e', 7) + line('M161 154v-7M161 160v-4', SKIN, 6));
  put(rect(172, 122, 30, 56, '#1a3266', 2) + circ(196, 152, 2.4, '#f1d9a0'));
  shine(rect(177, 127, 20, 18, '#ffe0a0', 2));
}

/** 貨車: 戸口に、ソファがはさまっている。中の人と外の人が、押しあう */
function kasha() {
  shade(362, 198, 190);
  put(wheels(196, 300, 322, 402, 424) + rect(274, 178, 176, 8, IRON, 2));
  put(rect(276, 88, 172, 92, '#9a4a2c') + line('M292 92v84M308 92v84M416 92v84M432 92v84', '#7c3920', 3) + path('M270 90L286 74H438L454 90Z', '#6b3420') + roofSnow(276, 82, 172));
  put(rect(322, 98, 80, 82, '#3b1f15'));
  lights.push(rect(322, 98, 80, 82, '#ffc87a4d'));
  put(line('M318 96h132', '#d8c9ae', 3) + rect(404, 98, 40, 80, '#b45c38') + line('M410 104l28 68M438 104l-28 68', '#8a4227', 4));
  // ソファは、ななめ
  indoors(`<g transform="rotate(-24 356 146)">` + rect(314, 122, 86, 26, '#2f8f83', 9) + rect(308, 134, 98, 24, '#3fa796', 8) + rect(304, 128, 16, 30, '#2f8f83', 7) + rect(394, 128, 16, 30, '#2f8f83', 7) + line('M357 126v28', '#257268', 2.5) + line('M316 158v7M398 158v7', '#6b4f3a', 4) + `</g>`);
  put(person(296, 197, '#ffd21e', '#2b1a1c') + line('M302 172l11-7', '#ffd21e', 5) + circ(388, 124, 7, SKIN) + path('M380 123a8 8 0 0 1 16 0Z', '#c8352a'));
}

/** 食堂車: 同じ皿の前に3人。窓から、長いレシートが出ている */
function shokudousha() {
  shade(1320, 198, 196);
  put(wheels(196, 1256, 1278, 1362, 1384) + rect(1226, 178, 188, 8, IRON, 2));
  put(rect(1224, 94, 192, 86, '#fbeed2', 8) + rect(1224, 142, 192, 38, '#b3202c', 6) + rect(1224, 142, 192, 6, '#e0b04a') + rect(1232, 86, 176, 12, '#8b94a0', 6) + roofSnow(1230, 90, 180));
  put(words(1322, 168, '食堂車', 17, '#fff2cf'));
  put(path('M1392 88v-16h14v16Z', IRON) + line('M1399 66q-8-8 0-16t0-16', '#ffffff', 5, ' opacity=".8"'));
  for (const [x, coat, hair] of [[1240, '#3f7fb5', '#2b1a1c'], [1296, '#8a56c2', '#8a5a3c'], [1352, '#3f9a6d', '#5d6470']] as const) {
    shine(rect(x, 104, 44, 34, '#ffe0a0', 3));
    indoors(circ(x + 15, 119, 7, SKIN) + path(`M${x + 7} 118a8 8 0 0 1 16 0Z`, hair) + path(`M${x + 4} 138q0-12 11-12t11 12Z`, coat) + path(`M${x + 29} 124l5-9h4l5 9Z`, '#e5352b') + line(`M${x + 36} 124v13`, '#8a5a3c', 2.4));
  }
  put(path('M1390 132h14v46q-3 5-7 0t-7 0Z', '#ffffff') + line('M1393 142h8M1393 149h8M1393 156h5M1393 163h8', '#8b94a0', 1.8));
}

/** 転車台: 機関車が、まわる台の上で止まっている。ふちを、アリが1匹あるく */
function tenshadai() {
  shade(842, 200, 196);
  put(`<ellipse cx="842" cy="190" rx="98" ry="20" fill="#5d6470"/><ellipse cx="842" cy="186" rx="98" ry="20" fill="#e3cfa8"/><ellipse cx="842" cy="186" rx="86" ry="15" fill="#6e6256"/>`);
  put(rect(752, 178, 180, 9, '#a7842f', 2) + line('M752 178H932', '#dfe4ea', 3));
  // 機関車
  put(circ(806, 163, 15, IRON) + circ(838, 163, 15, IRON) + circ(866, 168, 10, IRON) + circ(890, 168, 10, IRON) + line('M806 163h32', '#c8352a', 5) + circ(806, 163, 4, '#e0b04a') + circ(838, 163, 4, '#e0b04a'));
  put(rect(818, 118, 84, 36, '#23282f', 15) + rect(782, 96, 46, 60, '#2d343d', 3) + rect(774, 88, 60, 10, '#23282f', 4) + path('M872 120l-5-32h22l-5 32Z', '#23282f') + rect(864, 84, 28, 7, '#c8352a', 3) + circ(848, 116, 8, '#e0b04a'));
  put(path('M900 154h16l10 22h-30Z', '#c8352a') + snowOn('M774 91q0-9 10-9h40q10 0 10 9-15 7-30 1t-30-1ZM834 118q10-8 24 0-12 5-24 0Z'));
  shine(rect(790, 104, 28, 22, '#ffe0a0', 3) + circ(906, 134, 7, '#ffe98a'));
  put(circ(764, 199, 5, INK) + circ(757, 199, 4, INK) + circ(772, 197, 4.5, INK) + line('M758 202l-3 6M764 203v6M770 202l3 6M775 194l5-6M775 196l7-3', INK, 2));
}

/** 信号所: 2階の窓が、ぜんぶ時計を見ている。腕木は、まだ「待て」 */
function shingou() {
  shade(122, 464, 150);
  put(rect(78, 398, 84, 64, '#a3553f') + line('M78 414h84M78 430h84M78 446h84', '#8b4433', 2) + rect(66, 348, 108, 52, '#f3ead6', 3) + rect(66, 394, 108, 6, '#8a7a5c'));
  put(path('M56 350L78 322H162L184 350Z', '#3f5b66') + snowOn('M62 343L78 322H162L178 343q-14 9-29 1t-29 3-29-2-29-2Z'));
  shine(rect(72, 356, 30, 32, '#ffe0a0', 2) + rect(138, 356, 30, 32, '#ffe0a0', 2));
  indoors(circ(87, 372, 6.5, SKIN) + path('M80 371a7 7 0 0 1 14 0Z', '#23307f') + path('M77 388q0-10 10-10t10 10Z', '#23307f') + line('M144 388v-13M152 388v-17M160 388v-11', '#c8352a', 3.4));
  shine(circ(120, 371, 15, '#fffdf6'));
  put(`<circle cx="120" cy="371" r="15" fill="none" stroke="${INK}" stroke-width="3"/>`);
  indoors(line('M120 371v-9M120 371l-7 4', INK, 2.6));
  put(rect(90, 424, 24, 38, '#5d3a2a', 2) + line('M166 462L190 402', '#8a7a5c', 4) + line('M170 452h14M175 440h12M180 426h9', '#8a7a5c', 3));
  put(line('M40 462V330', '#e9edf2', 6) + path('M40 338h38v13H40Z', '#d8322b') + rect(66, 338, 5, 13, '#ffffff') + path('M40 372l34 14-4 11-30-13Z', '#e0a02e') + snowOn('M40 338q0-5 6-5h28q5 0 4 5Z'));
  shine(circ(34, 345, 5.5, '#ff5a4a'));
}

/** 郵便車: 赤い車に、〒。羊が、あて名を読みながら積んでいる */
function yuubinsha() {
  shade(1082, 464, 192);
  put(wheels(462, 1018, 1040, 1124, 1146) + rect(990, 444, 184, 8, IRON, 2));
  put(rect(988, 358, 188, 88, '#c8272b', 7) + rect(988, 434, 188, 6, '#fffaf0') + rect(996, 350, 172, 12, '#8b94a0', 6) + roofSnow(994, 354, 176));
  put(circ(1022, 396, 22, '#fffaf0') + line('M1010 387h24M1010 396h24M1022 396v14', '#c8272b', 5));
  put(rect(1056, 374, 56, 72, '#4b1114'));
  lights.push(rect(1056, 374, 56, 72, '#ffd98acc'));
  // 棚と手紙
  indoors(line('M1058 392h52M1058 410h52', '#8a5a3c', 3) + [1062, 1072, 1090, 1100].map((x, i) => rect(x, i % 2 ? 380 : 382, 7, i % 2 ? 11 : 9, ['#fffdf6', '#ffd21e', '#a9cfe0', '#fffdf6'][i])).join(''));
  // 羊
  indoors([[1070, 428], [1082, 423], [1095, 427], [1077, 435], [1091, 436]].map(([x, y]) => circ(x, y, 10, '#fffdf6')).join('') + `<ellipse cx="1106" cy="424" rx="8" ry="10" fill="#4a4550"/>` + circ(1108, 422, 1.8, '#ffffff') + line('M1099 416l-7-3', '#4a4550', 4.5) + line('M1074 441v5M1092 441v5', '#4a4550', 4) + rect(1112, 428, 20, 13, '#fffdf6', 1.5) + line('M1112 428l10 7 10-7', '#c3cad4', 1.8));
  shine(rect(1126, 372, 38, 30, '#ffe0a0', 3));
  put(rect(1124, 416, 42, 5, '#8f171b') + rect(1186, 440, 24, 22, '#d9b98a', 2) + line('M1186 448h24M1198 440v22', '#a88455', 2.5));
}

/** 車掌車: うしろのデッキで、車掌が、声を出して読んでいる */
function shashousha() {
  shade(600, 464, 172);
  put(wheels(462, 548, 572, 636, 660) + rect(516, 444, 172, 8, IRON, 2));
  put(rect(520, 372, 110, 74, '#3d6b4a', 4) + rect(510, 362, 180, 12, '#2a4a34', 4) + rect(548, 340, 44, 24, '#3d6b4a', 3) + rect(542, 334, 56, 8, '#2a4a34', 3) + snowOn('M540 336q0-7 8-7h44q8 0 8 7-15 6-30 1t-30-1ZM508 364q0-7 8-7h24v7q-15 5-32 0ZM600 364v-7h84q8 0 8 7-23 6-46 1t-46-1Z'));
  shine(rect(532, 384, 30, 28, '#ffe0a0', 3) + rect(576, 384, 30, 28, '#ffe0a0', 3) + rect(556, 346, 28, 12, '#ffe0a0', 2));
  put(words(575, 437, '車掌', 15, '#f7f4ea'));
  put(line('M684 374v72', '#2a4a34', 5) + line('M632 414h50M632 430h50M644 414v32M658 414v32M671 414v32', '#c9a25a', 2.6));
  put(person(654, 444, '#23307f', '#23307f') + rect(645, 400, 18, 4, '#e0a02e'));
  // 声
  put(path('M661 408l14-7v13Z', '#fffdf6') + line('M697 402q6 6 0 13M704 396q11 12 0 25', '#ffd21e', 4));
  shine(circ(684, 384, 5, '#ff7a5a'));
}

/** 客車: 窓ごとに、すごろくの1コマ。先頭の窓に妹、屋根にみかん */
function kyakusha() {
  shade(600, 198, 176);
  put(wheels(196, 540, 562, 638, 660) + rect(514, 178, 172, 8, IRON, 2));
  put(rect(512, 98, 176, 82, '#c3d235', 8) + rect(512, 162, 176, 6, '#fffef4') + rect(520, 90, 160, 12, '#7f8f1c', 6) + roofSnow(518, 94, 164));
  put(line('M534 130H666', '#7f8f1c', 5));
  for (const [i, x, coat, hair] of [[0, 534, '#1c5fd0', '#2b1a1c'], [1, 578, '#8a4b1c', '#e9edf2'], [2, 622, '#d22457', '#5d3a2a'], [3, 666, '#f27a08', '#2b1a1c']] as const) {
    shine(circ(x, 130, 17, i === 3 ? '#ffe98a' : '#ffe0a0'));
    indoors(circ(x, 127, 6.5, SKIN) + path(`M${x - 7} 126a7 7 0 0 1 14 0Z`, hair) + path(`M${x - 11} 142q1-9 11-9t11 9q-11 8-22 0Z`, coat));
    put(`<circle cx="${x}" cy="130" r="17" fill="none" stroke="${INK}" stroke-width="3"/>`);
  }
  // 屋根のみかん
  put(circ(666, 74, 13, '#ff9418') + path('M666 62q3-10 15-9-3 11-15 9Z', '#3f9c35') + path('M655 70q5-7 11-7', '#ffd59a'));
}

/** 口のあいた貨車: 屋根が上あご、あゆみ板が、赤い舌 */
function pochisha() {
  shade(362, 464, 176);
  put(wheels(462, 306, 328, 400, 422) + rect(278, 444, 172, 8, IRON, 2));
  put(rect(278, 400, 172, 46, '#fffdf6', 6) + path('M270 384q92-46 188 0v8H270Z', '#fffdf6') + line('M270 392q92-54 188 0', INK, 3) + path('M280 390H448V404H280Z', '#7a1420'));
  lights.push(path('M280 390H448V404H280Z', '#ff9a5acc'));
  put(line('M278 404H450M278 404V444M450 404V444', INK, 3));
  put(path('M338 398H390V452q0 12-26 12t-26-12Z', '#e5352b') + line('M364 404v46', '#a81f1a', 3));
  put(person(436, 463, '#3f7fb5', '#ffd21e') + rect(420, 436, 12, 16, '#fffaf0', 1.5) + circ(426, 444, 3, '#e5352b') + snowOn('M284 380q78-38 160 0-20 6-40 1t-40-2-40 2-40-1Z') + circ(328, 370, 6, INK) + circ(400, 370, 6, INK) + circ(330, 368, 2, SNOW) + circ(402, 368, 2, SNOW));
}

/** サイコロを積んだ貨車: 3つとも、上の目がちがう */
function saikorosha() {
  shade(842, 464, 192);
  put(wheels(462, 778, 800, 884, 906) + rect(748, 444, 188, 8, IRON, 2) + rect(748, 428, 188, 18, '#6b4f3a', 3) + line('M762 428v18M806 428v18M880 428v18M922 428v18', '#4d3727', 3));
  const dice = [[756, 374, '#2d343d', '#ffffff', [[15, 15], [39, 15], [15, 39], [39, 39]]], [815, 374, '#ffffff', INK, [[14, 14], [27, 27], [40, 40]]], [874, 374, '#ffd21e', INK, [[27, 27]]]] as const;
  for (const [x, y, f, dot, pips] of dice) put(rect(x, y, 54, 54, f, 9) + `<rect x="${x}" y="${y}" width="54" height="54" rx="9" fill="none" stroke="${INK}" stroke-width="3"/>` + pips.map(([a, b]) => circ(x + a, y + b, pips.length === 1 ? 9 : 5, dot)).join('') + snowOn(`M${x + 3} ${y + 3}q4-8 14-6t20 0 14 6q-12 6-24 1t-24-1Z`));
  // くらべている部長
  put(path('M702 463q0-24 22-24t22 24Z', '#54803a') + circ(752, 450, 7, '#9dbb58') + circ(754, 449, 1.6, INK) + rect(708, 460, 8, 5, '#9dbb58') + rect(730, 460, 8, 5, '#9dbb58'));
}

/** ラッセル車: 黄色い除雪の車両。雪は左の、だれもいない所へ飛ばす */
function yukikaki() {
  shade(1082, 198, 190);
  put(snowOn('M960 196q4-34 24-30 6-24 26-14 10 4 12 20 10 6 10 24Z') + circ(986, 142, 5, SNOW) + circ(1004, 128, 4, SNOW) + circ(970, 120, 3.4, SNOW) + circ(1016, 112, 3, SNOW));
  put(wheels(196, 1062, 1086, 1134, 1156) + rect(1040, 178, 138, 8, IRON, 2));
  put(rect(1040, 124, 136, 56, '#ffb400', 6) + rect(1040, 160, 136, 7, INK) + rect(1092, 88, 76, 44, '#ffb400', 5) + rect(1086, 80, 88, 11, '#e08a00', 5) + roofSnow(1090, 84, 80));
  put(path('M1044 120q-6 44-42 74h44Z', '#d43b2a') + line('M1040 126q-6 38-32 62', '#ffffff', 4));
  shine(rect(1100, 98, 30, 26, '#ffe0a0', 3) + rect(1138, 98, 22, 26, '#ffe0a0', 3));
  indoors(circ(1114, 112, 6.5, SKIN) + path('M1107 111a7 7 0 0 1 14 0Z', '#23307f') + path('M1105 124q1-7 9-7t9 7Z', '#23307f'));
  shine(circ(1130, 73, 7, '#ffd21e'));
  put(rect(1124, 77, 12, 5, IRON, 1));
}

/** 文具の貨車: 屋根に大きなペンが寝ていて、横の板は、だれでも書いていい紙 */
function bungu() {
  shade(1320, 464, 192);
  put(wheels(462, 1256, 1278, 1362, 1384) + rect(1226, 444, 188, 8, IRON, 2));
  put(rect(1226, 366, 188, 80, '#cbbcf4', 5) + rect(1236, 376, 128, 60, '#fbfcf8', 2) + rect(1236, 372, 128, 9, '#1f9f86', 2));
  put(line('M1246 402q5-14 11 0t11 0 11 0 11 0 11 0', INK, 2.8) + line('M1250 422h34M1294 422h20', '#1b56c4', 2.4) + line('M1322 394q10-8 18 2M1326 408h24', '#087a4b', 3.4) + line('M1324 424h30', '#cf2577', 4));
  shine(rect(1374, 380, 30, 34, '#ffe0a0', 3));
  indoors(circ(1389, 398, 6.5, SKIN) + path('M1382 397a7 7 0 0 1 14 0Z', '#5d3a2a') + path('M1379 414q1-9 10-9t10 9Z', '#c22231'));
  put(rect(1244, 344, 124, 20, '#23282f', 9) + path('M1368 346l34 8-34 8Z', '#e0b04a') + circ(1403, 354, 3, INK) + rect(1250, 340, 48, 5, '#8b94a0', 2) + snowOn('M1246 346q6-10 26-8t34 0 30 0 24 7q-20 6-42 2t-40 1-32-2Z'));
  put(person(1232, 463, '#087a4b', '#2b1a1c'));
}

/** Track without a train: a buffer stop, and what the snow has made of it. */
function stop(x: number, y: number) {
  put(line(`M${x + 34} ${y - 1}V${y - 34}M${x + 58} ${y - 1}V${y - 34}M${x + 58} ${y - 28}L${x + 80} ${y - 1}`, '#5d6470', 6) + rect(x + 24, y - 42, 44, 14, '#d8322b', 2) + rect(x + 34, y - 42, 8, 14, '#fffdf6') + rect(x + 51, y - 42, 8, 14, '#fffdf6') + snowOn(`M${x + 23} ${y - 40}q0-7 8-7h30q8 0 8 7-12 5-23 1t-23-1Z`));
  put(snowOn(`M${x - 74} ${y - 1}q8-15 26-13t30 5 28-1 14 9Z`) + line(`M${x - 40} ${y - 10}v-26`, '#8a5a3c', 4) + rect(x - 62, y - 56, 44, 21, '#fffaf0', 3) + words(x - 40, y - 40, '空き', 14, INK));
}

export function drawSousha() {
  ground('#d6d3c4');
  land(rect(720, 0, 720, 560, '#d6d3c4') + '<rect class="yuki" x="720" width="720" height="560" fill="#ffffff" opacity=".45"/>');
  land(rect(720, 252, 720, 36, ROAD) + rect(946, 0, 32, 560, ROAD) + line('M720 270H1428', '#d9d1bf', 2, ' stroke-dasharray="14 16"'));
  if (!bare) {
    // 「町ができるまで」では、1段を1枚で使う。左右に、半分ずつのばす
    for (const x of [-720, 1440]) put(rect(x, 0, 720, 560, '#d6d3c4') + `<rect class="yuki" x="${x}" width="720" height="560" fill="#ffffff" opacity=".45"/>`);
    for (const x of [-494, 1666]) put(rect(x, 0, 32, 560, ROAD));
    put(rect(-720, 252, 2880, 36, ROAD) + line('M-708 270H2150', '#d9d1bf', 2, ' stroke-dasharray="14 16"'));
  }
  const [from, to] = bare ? [0, 1440] : [-720, 2160];
  for (const y of [196, 462]) {
    rails(y, from, to);
    // ふみきり
    for (const x of [242, 962]) put(rect(x - 17, y - 7, 34, 18, '#b9a27c', 2) + line(`M${x - 17} ${y}h34M${x - 17} ${y + 6}h34`, '#7c8592', 2.4));
  }
  at('game:imouto-sugoroku');
  kyakusha();
  at('page:tools/pochibukuro/');
  pochisha();
  at('page:lab/saikoro/');
  saikorosha();
  at('game:yuki-okanaide');
  yukikaki();
  at('story:tameshigaki');
  bungu();
  at('page:tools/futon/');
  shindaisha();
  at('page:tools/kagu/');
  kasha();
  at('page:lab/ari/');
  tenshadai();
  at('page:tools/warikan/');
  shokudousha();
  at('page:tools/gyakusan/');
  shingou();
  at('page:tools/koe-no-jikan/');
  shashousha();
  at('page:tools/aruku-nenga/');
  yuubinsha();
  at();
  for (const [x, y] of FREE) stop(x, y);
  // 警報機
  for (const [x, y] of [[272, 246], [932, 246], [272, 514], [932, 514]] as const) {
    put(line(`M${x} ${y}v-50`, '#e9edf2', 4.5) + line(`M${x - 11} ${y - 58}l22 16M${x + 11} ${y - 58}l-22 16`, '#ffd21e', 5) + line(`M${x - 9} ${y - 32}h18`, IRON, 4));
    shine(circ(x - 9, y - 32, 4.6, '#ff5a4a'));
  }
  for (const [x, y, s] of [[486, 236, 0.75], [700, 236, 0.8], [30, 240, 0.7], [1210, 238, 0.8], [1420, 240, 0.7], [486, 510, 0.75], [1224, 512, 0.75]] as const) pine(x, y, s);
  lamp(462, 246); lamp(672, 246); lamp(1000, 246); lamp(1186, 246); lamp(200, 510); lamp(700, 510); lamp(1196, 510);
}
