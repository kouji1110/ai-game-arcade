/**
 * 海べの遊園地, between 横丁のあたり and 海のそば on 町の地図: one picture of 1440 like 朝市の通り.
 * The wheel turns (styles/machi-light.css); one can ride it at /machi/kanransha/. All of its
 * twelve places are built since 2026-12-24.
 */
import { INK, ROAD, SNOW, at, bare, circ, ground, lamp, land, lights, line, path, pine, put, rect, shade, words } from './machi-pen';

const SKIN = '#f0c8a0';
/** The colours of the gondolas, from the top clockwise. Also those of the ride. */
export const GONDOLAS = ['#e5352b', '#f08a2c', '#ffd21e', '#7fb24a', '#3f9a6d', '#3fa7a0', '#3f7fb5', '#5a5fb0', '#8a56c2', '#c9546a', '#f2a7b5', '#fffdf6'] as const;
/** The middle of the wheel and how long its spokes are. */
export const WHEEL = { x: 478, y: 92, r: 76 } as const;

const snowOn = (d: string) => `<path class="yuki" d="${d}" fill="${SNOW}"/>`;
const shine = (s: string) => {
  put(s);
  lights.push(s);
};
const person = (x: number, y: number, coat: string, hat: string) =>
  line(`M${x - 3.5} ${y - 11}v10M${x + 3.5} ${y - 11}v10`, INK, 4) + rect(x - 8, y - 30, 16, 21, coat, 5) + circ(x, y - 37, 7.5, SKIN) + path(`M${x - 8} ${y - 38}a8 8 0 0 1 16 0Z`, hat);
/** A row of small lamps from one point to another, hanging a little. */
const bulbs = (x: number, y: number, w: number, dip: number, n: number) => {
  put(line(`M${x} ${y}q${w / 2} ${dip * 2} ${w} 0`, '#5d6470', 1.6));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    shine(circ(Math.round(x + w * t), Math.round(y + dip * 4 * t * (1 - t)) + 3, 3, ['#ffe36b', '#ff9a7a', '#fffdf6'][i % 3]));
  }
};

/** 観覧車: turns once in two minutes; every gondola stays upright. */
function kanransha() {
  const { x, y, r } = WHEEL;
  shade(x, 196, 176);
  put(line(`M${x} ${y}L${x - 52} 194M${x} ${y}L${x + 52} 194M${x - 30} 150H${x + 30}`, '#5d6470', 6.5));
  const spokes = GONDOLAS.map((_, i) => {
    const a = (i / GONDOLAS.length) * Math.PI * 2;
    return `M0 0L${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
  }).join('');
  // The unseen circles make the box of each turning part round about its own middle.
  const turn = (inside: string) => `<g transform="translate(${x} ${y})"><g class="kan-wheel"><circle r="104" fill="none"/>${inside}</g></g>`;
  const hung = (i: number, s: string) => {
    const a = (i / GONDOLAS.length) * Math.PI * 2;
    return `<g transform="translate(${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)})"><g class="kan-gon"><circle r="26" fill="none"/>${s}</g></g>`;
  };
  put(turn(
    line(spokes, '#aeb7c2', 2) + `<circle r="${r}" fill="none" stroke="#e9edf2" stroke-width="5"/><circle r="${r - 12}" fill="none" stroke="#c3cad4" stroke-width="2.5"/>` +
    GONDOLAS.map((f, i) => hung(i, line('M0 0v6', '#5d6470', 2.5) + rect(-10, 5, 20, 18, f, 5) + rect(-7, 9, 14, 7, '#a9cfe0', 2) + snowOn('M-10 9q0-5 5-5h10q5 0 5 5-5 2-10 0t-10 0Z'))).join('') +
    circ(0, 0, 9, '#e5352b') + circ(0, 0, 4, '#fffdf6'),
  ));
  lights.push(turn(
    GONDOLAS.map((f, i) => {
      const a = ((i + 0.5) / GONDOLAS.length) * Math.PI * 2;
      return circ(Number((Math.sin(a) * r).toFixed(1)), Number((-Math.cos(a) * r).toFixed(1)), 3.4, f) + hung(i, circ(0, 0, 3.4, '#ffe36b') + rect(-7, 9, 14, 7, '#ffd98a', 2));
    }).join('') + circ(0, 0, 6, '#ffe36b'),
  ));
  put(rect(x - 24, 176, 62, 20, '#c8352a', 3) + rect(x - 78, 150, 38, 46, '#fffaf0', 3) + rect(x - 82, 143, 46, 10, '#3f7fb5', 3) + snowOn(`M${x - 83} 145q0-6 7-6h34q7 0 7 6-12 5-24 0t-24 0Z`));
  shine(rect(x - 71, 158, 24, 16, '#ffd98a', 2));
  put(person(x - 59, 190, '#2f4d6e', '#c8352a') + rect(x - 78, 176, 38, 20, '#e2cbb0', 2) + words(x + 7, 191, 'のりば', 13, '#fff6e4'));
}

/** ガチャの小屋: 建物が、大きなガチャ。中はカプセルでいっぱい */
function gachaya() {
  shade(122, 196, 142);
  put(path('M62 122V84a60 58 0 0 1 120 0v38Z', '#d4e8f0') + snowOn('M76 48Q94 26 122 26t46 22q-14 8-28 1t-32 2-32-3Z'));
  for (const [cx, cy, f] of [[78, 110, '#e5352b'], [104, 112, '#ffd21e'], [130, 111, '#3f7fb5'], [156, 111, '#3f9a6d'], [90, 90, '#8a56c2'], [117, 91, '#f08a2c'], [144, 90, '#e5352b'], [168, 95, '#ffd21e'], [104, 71, '#3f9a6d'], [132, 71, '#c9546a']] as const)
    put(circ(cx, cy, 12, '#fffdf6') + path(`M${cx - 12} ${cy}a12 12 0 0 1 24 0Z`, f));
  lights.push(`<path d="M62 122V84a60 58 0 0 1 120 0v38Z" fill="#ffe9a566"/>`);
  put(rect(56, 120, 132, 76, '#c8352a', 5) + rect(56, 120, 132, 8, '#a32920'));
  put(circ(92, 156, 18, '#fffaf0') + rect(76, 151, 32, 10, '#5d6470', 4));
  shine(rect(126, 142, 42, 54, '#ffd98a', 3));
  put(person(147, 194, '#3f9a6d', '#5b3e2b') + circ(160, 178, 6, '#fffdf6') + path('M154 178a6 6 0 0 1 12 0Z', '#ffd21e'));
}

/** 福引所: 八角形の、がらがら。玉はまだ出ていない */
function kujiba() {
  shade(122, 462, 158);
  put(rect(50, 384, 6, 78, '#8a5a3c') + rect(188, 384, 6, 78, '#8a5a3c') + rect(56, 390, 132, 44, '#fbe9c8'));
  put(path('M36 388L54 344H190L208 388Z', '#fffaf0') + [0, 1, 2, 3].map((i) => path(`M${36 + i * 43} 388L${54 + i * 34} 344h17l${4.5 + 0} 44Z`, '#e5352b')).join('') + snowOn('M50 352l4-9H190l4 9q-18 8-36 0t-36 1-36-1-36 0Z'));
  put(rect(44, 428, 156, 34, '#e5352b', 3) + words(122, 451, 'くじ', 19, '#fffaf0'));
  put(line('M98 428V400M146 428V400', '#6b4f3a', 6) + path('M104 384l10-10h16l10 10v16l-10 10h-16l-10-10Z', '#b98a4e') + line('M104 392h36M122 374v36', '#8a6236', 2.5) + line('M140 392h12v12', '#5d6470', 4));
  lights.push(rect(56, 390, 132, 38, '#ffd98a55'));
  put(person(218, 462, '#8a56c2', '#2b1a1c'));
  shine(circ(48, 392, 6, '#ff8a5a') + circ(196, 392, 6, '#ff8a5a'));
}

/** コーヒーカップ: 2人が、べつべつのほうを見て、おなじカップで回っている */
function cups() {
  shade(362, 462, 190);
  put(`<ellipse cx="362" cy="448" rx="104" ry="17" fill="#6d5aa8"/><ellipse cx="362" cy="443" rx="104" ry="17" fill="#9a86d0"/>`);
  put(line('M264 442V350M378 432V322M466 442V320', '#5d6470', 4) + circ(378, 318, 5, '#ffd21e') + circ(264, 348, 4, '#ffd21e') + circ(466, 318, 4, '#ffd21e'));
  bulbs(264, 350, 114, 2, 7);
  bulbs(378, 320, 88, 8, 6);
  const cup = (x: number, y: number, s: number, f: string, inside: string) =>
    `<ellipse cx="${x}" cy="${y}" rx="${38 * s}" ry="${9 * s}" fill="#fffaf0"/>` + inside +
    path(`M${x - 31 * s} ${y - 34 * s}H${x + 31 * s}Q${x + 29 * s} ${y - 3 * s} ${x + 12 * s} ${y - 1 * s}H${x - 12 * s}Q${x - 29 * s} ${y - 3 * s} ${x - 31 * s} ${y - 34 * s}Z`, f) +
    line(`M${x + 30 * s} ${y - 27 * s}q${15 * s} 0 ${11 * s} ${11 * s}t${-17 * s} ${7 * s}`, f, 5 * s) + rect(x - 31 * s, y - 27 * s, 62 * s, 5 * s, '#ffffff88');
  const head = (x: number, y: number, hair: string, look: number, coat: string) => rect(x - 9, y + 6, 18, 20, coat, 6) + circ(x, y, 10, SKIN) + path(`M${x - 11} ${y}a11 11 0 0 1 22 0q-11-7-22 0Z`, hair) + circ(x + look, y + 2, 1.5, INK);
  put(cup(424, 432, 0.72, '#ffd21e', ''));
  put(cup(334, 446, 1.3, '#e88fa0', head(316, 382, '#2b1a1c', -6, '#3f7fb5') + head(352, 380, '#8a5a3c', 6, '#3f9a6d')));
  lights.push(`<ellipse cx="362" cy="443" rx="104" ry="17" fill="#ffe08a44"/>`);
}

/** ゲームコーナー: 大きな左と右のボタン。機械の目が、先に見ている */
function gamecorner() {
  shade(842, 196, 164);
  put(rect(766, 92, 152, 104, '#2b2f4a', 4) + rect(760, 84, 164, 12, '#1c2036', 3) + snowOn('M758 87q0-8 9-8h150q9 0 9 8-14 7-30 1t-34 2-36-2-34 2-34-3Z'));
  shine(rect(778, 104, 128, 40, '#8fe0c4', 5));
  shine(circ(822, 124, 11, '#fffdf6') + circ(862, 124, 11, '#fffdf6') + circ(818, 125, 5, INK) + circ(858, 125, 5, INK));
  shine(circ(806, 170, 16, '#e5352b') + circ(878, 170, 16, '#3f7fb5'));
  put(path('M799 170l11-8v16Z', '#fffdf6') + path('M885 170l-11-8v16Z', '#fffdf6') + person(842, 196, '#ffd21e', '#2b1a1c'));
}

/** 占いの館: 紫のテント。とびらのかわりに、開いた本が2冊かさなっている */
function uranai() {
  shade(1082, 196, 168);
  put(path('M1006 196Q1020 118 1082 60 1144 118 1158 196Z', '#5a3f8f') + path('M1040 196Q1052 118 1082 60 1112 118 1124 196Z', '#7357ad') + snowOn('M1058 88Q1072 70 1082 58q10 12 24 30-8 8-16 1t-16 1-16-2Z'));
  put(path('M1062 196q2-44 20-62 18 18 20 62Z', '#20163a'));
  lights.push('<path class="w" d="M1062 196q2-44 20-62 18 18 20 62Z" fill="#ffd98a"/>');
  put(line('M1082 60V40', '#c9a25a', 4));
  shine('<path class="w" d="M1082 22l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1Z" fill="#ffd21e"/>');
  shine([[1034, 160], [1130, 160], [1044, 130], [1120, 130]].map(([a, b]) => `<path class="w" d="M${a} ${b - 6}l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z" fill="#ffe98a"/>`).join(''));
  put(rect(1068, 178, 28, 6, '#c9a25a', 2));
  shine(circ(1082, 168, 10, '#d7ecff'));
}

/** 顔出しパネル: 目も口も、ちがう所にはってある。うしろから、のぞいている人の足 */
function panel() {
  shade(1320, 196, 150);
  put(line('M1262 196V120M1378 196V120', '#8a5a3c', 7) + line('M1306 196v-22M1334 196v-22', INK, 8));
  put(rect(1246, 46, 148, 132, '#5b2a86', 5) + snowOn('M1243 50q0-8 9-8h136q9 0 9 8-14 7-30 1t-31 2-33-2-30 2-30-3Z'));
  put(path('M1320 56c-44 0-58 34-58 66 0 22-3 38 1 48 8 6 20 3 24-6h66c4 9 16 12 24 6 4-10 1-26 1-48 0-32-14-66-58-66Z', '#1d1420') + `<ellipse cx="1320" cy="126" rx="44" ry="40" fill="#fffaf0"/>` + path('M1320 78c-8 20-34 22-46 48l-4-24 50-34 50 34-4 24c-12-26-38-28-46-48Z', '#1d1420') + circ(1290, 142, 8, '#f2a7a0') + circ(1350, 142, 8, '#f2a7a0'));
  const eye = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="8" fill="#ffffff" stroke="${INK}" stroke-width="2.5"/>` + circ(x, y, 3.6, INK);
  put(eye(1294, 114) + eye(1338, 134) + rect(1296, 90, 22, 8, INK, 4) + rect(1344, 110, 20, 8, INK, 4) + path('M1308 156q8-9 15-3 8-6 15 3-15 13-30 0Z', '#d8322b') + path('M1312 128q-6 12 4 12t4-12Z', '#e8c8a8'));
  lights.push(rect(1246, 46, 148, 132, '#ffd98a22', 5));
  shine(circ(1262, 40, 4, '#ffe36b') + circ(1320, 36, 4, '#ffe36b') + circ(1378, 40, 4, '#ffe36b'));
}

/** ゴーカート乗り場: 広い屋根の明かりと、柱が1本。桃色の車が、入ってくるところ */
function gokart() {
  shade(1082, 462, 190);
  put(rect(1132, 366, 12, 96, '#fffdf6') + rect(1132, 424, 12, 9, '#c3cad4') + rect(1028, 366, 10, 78, '#dfe4ea'));
  shine(rect(1006, 362, 156, 7, '#fff3c4'));
  put(rect(996, 334, 176, 28, '#23307f', 4) + rect(996, 354, 176, 5, '#ee8468') + words(1084, 351, 'ゴーカート', 14, '#fffaf0') + snowOn('M993 337q0-8 9-8h164q9 0 9 8-16 7-34 1t-36 2-38-2-36 2-38-3Z'));
  lights.push('<path d="M1006 369H1162L1186 462H982Z" fill="#fff0b055"/>');
  put(rect(1040, 402, 24, 42, '#3f9a6d', 4) + rect(1044, 408, 16, 11, '#fffdf6', 2) + rect(998, 440, 60, 6, '#c3cad4', 2));
  // 車
  put(path('M1070 448q0-18 14-19l11-14h26l10 15q9 2 9 18Z', '#ee8468') + path('M1090 429l8-10h9v10ZM1111 419h7l7 10h-14Z', '#a9cfe0') + circ(1086, 450, 8, INK) + circ(1126, 450, 8, INK) + circ(1086, 450, 3, '#c3cad4') + circ(1126, 450, 3, '#c3cad4'));
  shine(circ(1073, 441, 3.4, '#ffe98a'));
  put(person(1158, 460, '#3f7fb5', '#ee8468'));
}

/** 切り紙の屋台: 紅の屋根に、丸い紋の看板。ひもに、開いた星がならぶ */
function kirigami() {
  shade(842, 462, 164);
  put(rect(770, 384, 6, 78, '#6b4f3a') + rect(908, 384, 6, 78, '#6b4f3a') + rect(776, 390, 132, 44, '#7d0a1c'));
  put(path('M756 390L774 350H910L928 390Z', '#c4122f') + snowOn('M770 358l4-10H910l4 10q-18 7-36 0t-36 1-36-1-36 0Z'));
  put(circ(842, 338, 30, '#fffdf8') + circ(842, 338, 25, '#c4122f'));
  const star = (x: number, y: number, r: number) => {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const k = i % 2 ? r * 0.42 : r;
      d += `${i ? 'L' : 'M'}${(x + Math.sin(a) * k).toFixed(1)} ${(y - Math.cos(a) * k).toFixed(1)}`;
    }
    return path(`${d}Z`, '#fffdf8');
  };
  put(star(842, 340, 20));
  put(line('M776 396q66 14 132 0', '#fffdf8', 1.6) + star(796, 411, 9) + star(826, 415, 9) + star(858, 415, 9) + star(888, 411, 9));
  put(rect(764, 432, 156, 30, '#c4122f', 3) + words(842, 453, '切り紙', 17, '#fffdf8'));
  lights.push(rect(776, 390, 132, 42, '#ffd98a66'));
  put(circ(766, 396, 5, '#ff9a7a') + circ(918, 396, 5, '#ff9a7a'));
}

/** 休けい所: 大きな窓いっぱいに、切った紋がはってある */
function yasumi() {
  shade(600, 462, 150);
  put(rect(530, 372, 140, 90, '#dfe9e6', 3) + rect(522, 360, 156, 14, '#3f7f86', 3) + snowOn('M520 363q0-8 9-8h142q9 0 9 8-14 7-30 1t-32 2-34-2-32 2-32-3Z'));
  put(rect(540, 384, 84, 60, '#7fb0c0', 2));
  lights.push(rect(540, 384, 84, 60, '#ffd98a', 2));
  // 紋は、明かりがつくと、影になる
  const dot = (x: number, y: number, r: number) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const flower = (x: number, y: number, n: number, r: number, f: string) =>
    path(Array.from({ length: n }, (_, i) => dot(x + Math.sin((i / n) * Math.PI * 2) * r, y - Math.cos((i / n) * Math.PI * 2) * r, 4)).join('') + dot(x, y, 6), f);
  const all = (f: string) => flower(561, 403, 5, 8, f) + flower(603, 402, 6, 8, f) + flower(582, 428, 8, 8, f);
  put(all('#fffdf8'));
  lights.push(all('#a8642c'));
  put(line('M582 384v60', '#fffdf8', 2.5));
  shine(rect(636, 396, 24, 66, '#ffe0a0', 2));
  put(rect(540, 450, 70, 6, '#8a5a3c', 2) + line('M548 456v6M602 456v6', '#8a5a3c', 4));
}

/** 豆新幹線: 子どもの乗る大きさ。きっぷをなくした人が、まだホームにいる */
function mametetsu() {
  shade(1320, 462, 196);
  put(line('M1212 460H1428', '#8b93a0', 5) + line('M1226 456v8M1258 456v8M1290 456v8M1322 456v8M1354 456v8M1386 456v8M1416 456v8', '#6b5a4a', 5));
  put(path('M1226 452V404q0-10 10-10H1366c30 0 46 26 56 44 5 9 0 14-9 14Z', '#fffdf8') + path('M1226 438H1422q4 14-9 14H1226Z', '#2f5fa8') + path('M1376 402c14 5 24 15 31 26h-31Z', '#2b2f4a'));
  put(rect(1284, 394, 3, 58, '#c3cad4') + rect(1340, 394, 3, 58, '#c3cad4'));
  shine([1238, 1260, 1294, 1316, 1350].map((x) => rect(x, 408, 15, 16, '#ffe0a0')).join('') + circ(1414, 436, 4, '#ffe36b'));
  put([1245, 1301, 1324].map((x) => circ(x, 418, 5.5, SKIN) + path(`M${x - 6} 418a6 6 0 0 1 12 0Z`, '#2b1a1c')).join(''));
  put(rect(1232, 352, 90, 24, '#23307f', 4) + words(1277, 369, 'まめ新幹線', 13, '#fffaf0') + line('M1277 376v18', '#5d6470', 4));
  put(person(1214, 462, '#ffd21e', '#5a3f8f') + words(1214, 414, '？', 17, '#c8352a'));
}

export function drawYuen() {
  ground('#cbdcae');
  land(rect(720, 0, 720, 560, '#cbdcae') + '<rect class="yuki" x="720" width="720" height="560" fill="#ffffff" opacity=".45"/>');
  land(rect(720, 252, 720, 36, ROAD) + rect(946, 0, 32, 560, ROAD) + line('M720 270H1428', '#d9d1bf', 2, ' stroke-dasharray="14 16"'));
  if (!bare) {
    // 「町ができるまで」では、1段を1枚で使う。左右に、半分ずつのばす
    for (const x of [-720, 1440]) put(rect(x, 0, 720, 560, '#cbdcae') + `<rect class="yuki" x="${x}" width="720" height="560" fill="#ffffff" opacity=".45"/>`);
    for (const x of [-494, 1666]) put(rect(x, 0, 32, 560, ROAD));
    put(rect(-720, 252, 2880, 36, ROAD) + line('M-708 270H2150', '#d9d1bf', 2, ' stroke-dasharray="14 16"'));
    for (const [x, y] of [[-650, 200], [-520, 440], [-300, 200], [-120, 440], [1520, 210], [1650, 440], [1860, 200], [2040, 430]] as const) pine(x, y);
  }
  at('page:lab/gacha/');
  gachaya();
  at('page:machi/kanransha/');
  kanransha();
  at('page:tools/kuji/');
  kujiba();
  at('page:lives/futari/');
  cups();
  at('page:lab/detarame/');
  gamecorner();
  at('page:lives/shitteiru/');
  uranai();
  at('game:fukuwarai');
  panel();
  at('story:mokutekichi');
  gokart();
  at('game:monkiri-gata');
  kirigami();
  at('page:tools/katagami/');
  yasumi();
  at('page:lab/seki/');
  mametetsu();
  at();
  for (const [x, y, s] of [[30, 214, 0.75], [292, 206, 0.8], [340, 176, 0.65], [636, 196, 0.9], [690, 226, 0.75], [742, 214, 0.7], [1000, 222, 0.7], [1210, 206, 0.95], [1412, 226, 0.8], [30, 480, 0.8], [496, 486, 0.75], [700, 492, 0.85], [742, 470, 0.9], [1196, 512, 0.75], [1428, 516, 0.8]] as const) pine(x, y, s);
  lamp(286, 250); lamp(700, 250); lamp(1000, 250); lamp(1220, 250); lamp(270, 470); lamp(990, 470);
}
