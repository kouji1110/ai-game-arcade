/**
 * 沖の小島, off the shore of 海のそば on 町の地図: twelve islets, one house each. No road and no bus comes here
 * (`sea: true` in machi.ts). `FREE` holds the islets nobody lives on yet: to build there, take the entry out of `FREE`,
 * draw the house after `at(...)` and `islet(x, y)` (feet at y) and add the place in machi.ts.
 */
import { GLOW, INK, SNOW, at, circ, land, light, lights, line, path, put, rect, words } from './machi-pen';

const SKIN = '#f0c8a0';
const SEA = '#6fa9c6';
const FOAM = '#b9dcea';
const PLANK = '#e3cfa8';
export const FREE: readonly (readonly [number, number])[] = [];

const n = (v: number) => Math.round(v * 10) / 10;
/** Snow lies on it in winter, and one sees it is an island: sand and a rim of foam all round. */
function islet(x: number, y: number, w = 98, grass = '#7dbb57') {
  put(`<ellipse cx="${x}" cy="${y + 2}" rx="${w + 9}" ry="17" fill="#dfeef4"/><ellipse cx="${x}" cy="${y}" rx="${w}" ry="14" fill="#ecdcb2"/>`);
  const top = (inset: number) => `M${x - w + inset} ${y - 1}q${n(w * 0.16)}-13 ${n(w * 0.5)}-11t${n(w - inset - w * 0.5)}-3 ${n(w * 0.52)} 2 ${n(w - inset - w * 0.52)} 11q-${n(w * 0.4)} 9-${w - inset} 9t-${w - inset}-8Z`;
  put(path(top(9), grass) + `<path class="yuki" d="${top(16)}" fill="${SNOW}" opacity=".8"/>`);
}
const person = (x: number, y: number, coat: string, hat: string) =>
  line(`M${x - 3.5} ${y - 11}v10M${x + 3.5} ${y - 11}v10`, INK, 4) + rect(x - 8, y - 30, 16, 21, coat, 5) + circ(x, y - 37, 7.5, SKIN) + path(`M${x - 8} ${y - 38}a8 8 0 0 1 16 0Z`, hat);
const snowOn = (d: string) => `<path class="yuki" d="${d}" fill="${SNOW}"/>`;

/** 島の1本のみかんの木: いちばん大きいのは、もう見送った（舟で流れていく） */
function mikan() {
  at('page:lab/mikan/');
  islet(122, 196);
  put(path('M112 186q8-34 2-62h16q-4 30 6 62Z', '#7a5b41') + [[88, 104, 28], [122, 84, 34], [156, 106, 28], [122, 114, 30]].map(([x, y, r]) => circ(x!, y!, r!, '#3f8a4f')).join('') + snowOn('M92 78q6-30 32-30t34 32q-14 9-28 1t-38-3Z'));
  const fruit = [[86, 100], [104, 82], [124, 72], [146, 86], [164, 104], [102, 116], [126, 104], [146, 122], [78, 118]].map(([x, y], i) => circ(x!, y!, 5 + (i % 3), '#f59a23')).join('');
  put(fruit);
  lights.push(fruit);
  put(line('M172 190L146 122M184 188L158 118M152 134l12-4M157 148l12-4M163 162l11-4M168 176l12-4', '#b98a4a', 4) + person(66, 190, '#3f7fb5', '#d8322b') + line('M60 168l-8-16M73 168l9-14', '#3f7fb5', 5));
  put(path('M186 208h52l-9 15h-34Z', '#8a5a3c') + circ(212, 200, 17, '#f59a23') + path('M209 184q8-9 15-3-6 7-15 3Z', '#3f8a4f') + line('M180 224q9-7 18 0t18 0 18 0', '#ffffff', 3));
}

/** 流れついた大きなびん。中に手紙。びんの中で、だれかが書きなおしている */
function tegami() {
  at('page:tools/tegami/');
  islet(362, 190);
  put(`<g transform="rotate(-9 362 150)">` + rect(286, 106, 116, 74, '#a9d6d0', 32) + path('M392 122q22 4 26 12h30v24h-30q-6 10-26 12Z', '#a9d6d0') + rect(444, 131, 18, 30, '#b98a4a', 4) + rect(300, 114, 74, 7, '#ffffff', 3.5) + `</g>`);
  put(`<g transform="rotate(-9 362 150)">` + rect(302, 126, 46, 46, '#fffdf6', 2) + line('M340 132v34M331 132v26M322 132v32M313 132v20', '#8b94a0', 2.4) + `</g>`);
  put(rect(354, 158, 34, 5, '#8a5a3c') + line('M358 162v14M384 162v14', '#8a5a3c', 3) + circ(372, 137, 7, SKIN) + path('M364 136a8 8 0 0 1 16 0Z', '#5d3a2a') + path('M362 158q0-14 10-14t10 14Z', '#8a56c2'));
  lights.push(`<g transform="rotate(-9 362 150)">` + rect(286, 106, 116, 74, '#ffe08a99', 32) + `</g>`);
  light(382, 146, 8, 12, 4);
}

/** 3つのドア。うしろに回ると、ぜんぶ見える。ヤギは、かくれる気がない */
function doors() {
  at('page:lab/monty-hall/');
  islet(1082, 198, 104);
  ([[1012, '#d8322b'], [1060, '#ffd21e'], [1108, '#2f6fde']] as const).forEach(([x, f], i) => {
    put(rect(x - 4, 98, 42, 92, '#fffaf0', 2) + rect(x, 102, 34, 88, f, 1) + circ(x + 28, 148, 3, '#fffaf0') + words(x + 17, 134, String(i + 1), 24, i === 1 ? INK : '#ffffff') + snowOn(`M${x - 6} 98q2-8 10-8h28q8 0 8 8-12 5-23 1t-23-1Z`));
    light(x - 4, 187, 42, 4);
    lights.push(rect(x + 10, 114, 14, 24, '#ffffff55', 2));
  });
  // ヤギ: 3番のドアのうしろから、はみ出している
  put(rect(1146, 158, 34, 20, '#fffdf6', 9) + line('M1154 176v14M1172 176v14', '#fffdf6', 5) + path('M1174 162l7-20h13l5 12-10 6-3 12Z', '#fffdf6') + line('M1183 143q-1-10-9-12M1190 143q3-9-2-14', '#8a7a5c', 3) + circ(1189, 149, 1.7, INK) + line('M1193 158v8', '#c3cad4', 3) + line('M1146 164l-6-5', '#fffdf6', 4));
}

/** お年玉の島: ぶたの貯金箱の家。背中の口に、いま1枚入る */
function buta() {
  at('page:tools/otoshidama/');
  islet(362, 464);
  put(rect(318, 430, 16, 26, '#e58fa2', 4) + rect(388, 430, 16, 26, '#e58fa2', 4) + `<ellipse cx="360" cy="404" rx="66" ry="44" fill="#f2a7b5"/>` + path('M404 366l22-12-2 28Z', '#e58fa2') + `<ellipse cx="426" cy="402" rx="13" ry="16" fill="#e58fa2"/>` + circ(425, 397, 2.6, '#8a4a58') + circ(425, 407, 2.6, '#8a4a58') + circ(405, 388, 3.4, INK) + line('M295 398q-14-4-10-14t12 2', '#e58fa2', 5));
  put(rect(338, 358, 40, 6, '#8a4a58', 3) + `<g transform="rotate(14 358 338)">${circ(358, 338, 17, '#f1c84a')}${circ(358, 338, 12, '#e0a82e')}${circ(358, 338, 4.5, '#f2a7b5')}</g>` + snowOn('M302 380q18-22 34-23 2 9-4 13t-12 4-18 6Z'));
  put(rect(334, 414, 26, 38, '#8a4a58', 12) + circ(354, 434, 2, '#f1c84a'));
  put(circ(380, 412, 11, '#a9c4d2'));
  lights.push(circ(380, 412, 11, '#ffd45c'), circ(358, 338, 17, '#ffe98a'));
  put(rect(292, 432, 12, 20, '#fffdf6', 1) + rect(292, 437, 12, 4, '#d8322b'));
}

/** 岩を、ふろしきと包み紙で包んでしまった島。紙が、少し足りない */
function tsutsumi() {
  at('page:tools/tsutsumi/');
  islet(1082, 462);
  put(path('M1012 452L1024 378 1060 350 1118 356 1150 396 1156 452Z', '#d9483b') + path('M1118 356L1150 396 1156 452H1126Z', '#8b94a0') + path('M1118 356l8 14-7 9 9 12-8 12 9 13-7 13 8 23h-24Z', '#c23a2e') + path('M1060 350L1024 378 1012 452H1036L1050 380Z', '#c23a2e'));
  put([[1064, 372], [1090, 382], [1068, 404], [1096, 418], [1066, 436], [1040, 424]].map(([x, y]) => circ(x!, y!, 4, '#ffd9b8')).join(''));
  put(line('M1082 353q-6 50 2 99M1018 412q50-12 104-4', '#fffaf0', 8) + path('M1082 352q-34-30-38-8t38 8Zq34-32 40-10t-40 10Z', '#fffaf0') + circ(1082, 350, 7, '#ffffff') + snowOn('M1026 377L1060 350l16 2q-6 12-22 12t-28 13Z'));
  put(rect(1052, 418, 22, 34, '#5d2a24', 10));
  light(1055, 422, 16, 28, 8);
  put(person(1172, 454, '#2f7a6d', '#23307f') + path('M1180 424l24-7 5 14-26 6Z', '#d9483b'));
}

/** 金でつないだ大皿の島: 立てかけた皿のうらが、直す人の仕事場 */
function sara() {
  at('game:warete-kara');
  islet(600, 204);
  put(circ(600, 118, 82, '#a98660') + circ(600, 114, 82, '#f3efda') + circ(600, 114, 60, '#e6dfc4') + circ(600, 114, 56, '#f3efda'));
  put(line('M578 194l6-34-10-28 14-26-8-30 14-42M588 106l34-14 12-26M622 92l54 6M574 132l-52 4M584 160l38 6 24-20 34 4M622 166l8 24', '#6b2f12', 7) + line('M578 194l6-34-10-28 14-26-8-30 14-42M588 106l34-14 12-26M622 92l54 6M574 132l-52 4M584 160l38 6 24-20 34 4M622 166l8 24', '#e9b93a', 4.5));
  put(path('M536 66q22-34 64-34t64 34q-14 7-30-3t-34 1-34 0-30 2Z', SNOW).replace('<path', '<path class="yuki"'));
  put(line('M532 206l14-34M668 206l-14-34', '#8a5a3c', 7) + rect(586, 170, 26, 32, '#5d2a24', 10));
  light(589, 174, 20, 26, 8);
  put(person(692, 200, '#26365c', '#f3c23c') + line('M684 178l-12-8', '#26365c', 5) + circ(669, 168, 4, '#e9b93a'));
}

/** 角だけ残った たばこ屋: まわりの町は、もうない。電話のほうを見ると、道が見える人がいる */
function tabako() {
  at('story:tabakoya-no-kado');
  islet(842, 188);
  put(rect(790, 98, 88, 86, '#fffaf0', 2) + rect(790, 160, 88, 24, '#1e6a5a') + path('M778 100l10-26h92l12 26Z', '#3d6f8f') + snowOn('M786 80q2-8 12-9h76q10 2 12 9-20 7-46 1t-54-1Z'));
  put(rect(798, 112, 72, 18, '#d8322b', 2) + words(834, 126, 'たばこ', 15, '#ffffff') + rect(800, 134, 44, 24, '#31455a', 2) + circ(822, 149, 6, SKIN) + path('M814 148a8 8 0 0 1 16 0Z', '#c9cfd6'));
  light(800, 134, 44, 24, 2);
  put(rect(850, 136, 18, 48, '#8a5a3c', 2) + rect(884, 142, 26, 42, '#e3483b', 3) + rect(888, 147, 18, 12, '#ffd9b8', 2));
  put(line('M766 186v-72', '#8b94a0', 5) + `<g transform="rotate(-6 766 112)">${rect(742, 100, 48, 18, '#2f6fde', 3)}</g>` + path('M752 109l10-6v4h16v5h-16v4Z', '#ffffff'));
  lights.push(rect(798, 112, 72, 18, '#ff8a70', 2));
}

/** 傘の島: 傘が21本。それなのに、出かけた人の手には1本もない */
function kasa() {
  at('page:lab/kasa/');
  islet(1320, 196);
  const cols = ['#d8322b', '#2f6fde', '#ffd21e', '#3f8a4f', '#8a56c2', '#f59a23', '#3fa3a0'];
  const one = (x: number, y: number, r: number, i: number) => line(`M${x} ${y}v${n(r * 1.05)}`, INK, 2.4) + path(`M${x - r} ${y}a${r} ${n(r * 0.86)} 0 0 1 ${r * 2} 0q-${n(r / 3)}-${n(r / 4)}-${n((r * 2) / 3)} 0t-${n((r * 2) / 3)} 0-${n((r * 2) / 3)} 0Z`, cols[i % 7]!) + line(`M${x} ${n(y - r * 0.86)}v-5`, INK, 2.4);
  put(rect(1284, 128, 72, 62, '#fffaf0', 2) + rect(1308, 150, 24, 40, '#5d2a24', 2));
  light(1290, 138, 13, 15, 2);
  light(1338, 138, 13, 15, 2);
  const spots = [[1268, 132, 24], [1372, 132, 24], [1296, 118, 26], [1344, 118, 26], [1320, 104, 28], [1282, 96, 22], [1358, 96, 22], [1304, 78, 22], [1338, 78, 22], [1320, 56, 24]];
  put(spots.map(([x, y, r], i) => one(x!, y!, r!, i * 3)).join('') + snowOn('M1302 47q6-13 18-14t19 13q-9 5-19 1t-18 0Z'));
  put(Array.from({ length: 11 }, (_, i) => line(`M${1232 + i * 5} ${186 - (i % 2) * 3}l${2 - (i % 3)}-30q0-6 5-5`, cols[(i * 2) % 7]!, 3.4)).join('') + rect(1229, 172, 58, 18, '#8b94a0', 2));
  put(person(1396, 190, '#3f7fb5', '#5d3a2a') + line('M1378 128l-5 10M1396 122l-5 10M1414 130l-5 10M1404 144l-4 8', '#ffffff', 3));
}

/** 知らせを待つ家: 庭に立てた大きな電話が、3時間おきに光る。いすは2つ。1つは空いている */
function shirase() {
  at('story:san-jikan-oki');
  islet(600, 462);
  put(rect(518, 396, 78, 56, '#fffaf0', 2) + path('M508 398l14-30h70l14 30Z', '#5d4a7a') + snowOn('M515 383l7-15h70l7 15q-14 8-30 1t-30 1-24-1Z') + rect(528, 414, 20, 38, '#8a5a3c', 2) + rect(560, 410, 24, 20, '#7f9db0', 2));
  light(560, 410, 24, 20, 2);
  put(`<g transform="rotate(5 648 388)">` + rect(618, 326, 62, 126, INK, 11) + rect(624, 336, 50, 104, '#141a44', 5) + rect(630, 352, 34, 16, '#ffffff', 7) + rect(630, 374, 26, 16, '#ffffff', 7) + `</g>`);
  lights.push(`<g transform="rotate(5 648 388)">` + rect(624, 336, 50, 104, '#fff3c466', 5) + rect(630, 396, 36, 16, GLOW, 7) + `</g>`);
  put(person(604, 456, '#d8322b', '#23307f') + line('M694 456v-14h20v14M694 442v-20', '#8a5a3c', 4));
}

/** つまみ食いの家: 大きなプリンが家。食べられた所が横顔の形で、口のわきにカラメルがついた人が、知らない顔で立っている */
function purin() {
  at('game:tabeta-no-wa');
  islet(842, 468);
  put(`<ellipse cx="836" cy="460" rx="84" ry="12" fill="#fff1cf"/>` + path('M784 352h100l22 108q-68 14-138 0Z', '#ffc72e') + path('M784 352h100l5 26q-10 18-22 4-12 20-26 0-14 20-28 0-12 16-34 2Z', '#6b2d0e') + `<ellipse cx="834" cy="352" rx="50" ry="8" fill="#8f4a20"/>`);
  put(path('M782 350c0 14 4 20 6 26-3 6 4 10 11 18 3 4-3 6-8 7 0 4 8 4 9 8-2 4-5 5-5 7 5 2 5 6 0 8 1 12-6 14-26 14v-88Z', SEA));
  put(snowOn('M786 350q8-10 48-10t50 10q-20 9-50 5t-48-5Z') + rect(842, 410, 24, 48, '#6b2d0e', 12) + circ(860, 436, 2.4, '#ffc72e'));
  light(812, 414, 18, 18, 9);
  light(876, 412, 18, 18, 9);
  put(person(924, 462, '#ffc72e', '#8f3a1c') + circ(918, 428, 2, '#6b2d0e'));
}

/** ろうそくの島: ろうそくが灯台のかわり。夜だけ、火がつく */
function rousoku() {
  at('art:rousoku');
  islet(1320, 456);
  put(`<ellipse cx="1320" cy="450" rx="62" ry="11" fill="#7d8f9a"/>` + path('M1288 338q30-14 64 4v106q-32 12-64 0Z', '#f3e6cb') + path('M1340 340q14-2 12 8v64q-3 8-7 0v-40q-6 6-7-4ZM1290 346q8 0 8 12v30q-5 8-8 0ZM1312 346q9 2 8 14v14q-4 7-8 0Z', '#fffaf0') + `<ellipse cx="1320" cy="339" rx="31" ry="7" fill="#dcc79c"/>` + line('M1320 338v-13', INK, 3.5));
  put(rect(1308, 412, 24, 38, '#8a5a3c', 12) + line('M1372 452v-24M1364 436h16', '#8a5a3c', 4) + person(1396, 452, '#8a56c2', '#23307f'));
  light(1300, 376, 14, 18, 7);
  lights.push(path('M1320 330q-16-12 0-38 16 26 0 38Z', '#ffd45c') + `<circle class="w" cx="1320" cy="316" r="34" fill="${GLOW}" opacity=".35"/>`);
}

/** ふとんの島: 山が1枚のふとん。車が1台、山を回って帰ってきた。寝ている子は、おぶわれている */
function futon() {
  at('game:futon-made');
  islet(122, 456);
  const hill = 'M34 450q4-86 58-96 46-6 62 34 12 30 56 34 8 14 4 28Z';
  put(path(hill, '#3d4fa0') + path('M80 358q30-12 52 8l4 84H76ZM156 392q12 26 40 29l4 29h-46Z', '#5a6cbc') + [[52, 430], [62, 408], [50, 446], [66, 386], [64, 438], [144, 424], [146, 442]].map(([x, y]) => circ(x!, y!, 2.6, '#f7ecd2')).join(''));
  put(`<path d="M42 444q6-74 50-82 38-4 54 32 14 32 56 36" fill="none" stroke="#f7ecd2" stroke-width="3" stroke-dasharray="9 7" stroke-linecap="round"/>`);
  put(rect(92, 410, 40, 42, '#fff1cf', 3) + path('M84 412l28-24 28 24Z', '#d8322b') + snowOn('M88 409l24-21 24 21q-12 5-24 1t-24-1Z'));
  light(98, 420, 12, 12);
  light(115, 424, 11, 28);
  put(rect(178, 434, 42, 13, '#fffdf6', 5) + path('M184 435q2-14 12-14h6q9 0 12 14Z', '#fffdf6') + rect(189, 425, 8, 8, '#23307f', 1.5) + rect(200, 425, 8, 8, '#23307f', 1.5) + circ(188, 448, 5, INK) + circ(210, 448, 5, INK));
  light(174, 437, 5, 5);
  put(person(156, 460, '#46608f', '#1d1828') + rect(161, 431, 12, 17, '#ffcf3a', 6) + circ(166, 426, 6, '#241a30'));
}

export function drawKojima() {
  land(rect(-720, 0, 2880, 560, SEA));
  // Water
  put(line([[40, 292], [232, 330], [470, 300], [676, 344], [770, 312], [960, 322], [1206, 300], [1400, 336], [236, 92], [486, 74], [716, 104], [950, 80], [1210, 96], [1400, 70], [250, 508], [720, 516], [960, 398], [1210, 512]].map(([x, y]) => `M${x} ${y}q9-8 18 0t18 0`).join(''), FOAM, 3));
  // Plank bridges from islet to islet
  const planks = (a: readonly [number, number], b: readonly [number, number]) => {
    const steps = 5;
    let s = '';
    for (let i = 0; i <= steps; i++) s += `M${n(a[0] + ((b[0] - a[0]) * i) / steps)} ${n(a[1] + ((b[1] - a[1]) * i) / steps + Math.sin((i / steps) * Math.PI) * 6 - 7)}v14`;
    put(line(`M${a[0]} ${a[1]}Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + 12} ${b[0]} ${b[1]}`, '#7a5b41', 3) + line(s, PLANK, 6));
  };
  planks([221, 194], [266, 192]);
  planks([456, 194], [504, 200]);
  planks([942, 190], [980, 196]);
  planks([1186, 196], [1222, 196]);
  planks([222, 458], [264, 462]);
  planks([460, 464], [502, 462]);
  planks([942, 466], [984, 464]);
  planks([1180, 460], [1222, 458]);
  for (const [x, y] of FREE) {
    islet(x, y, 96, '#93c56f');
    put(line(`M${x - 46} ${y - 8}v-26M${x + 46} ${y - 8}v-26M${x - 34} ${y + 3}v-24M${x + 34} ${y + 3}v-24`, '#8a5a3c', 5) + line(`M${x - 46} ${y - 28}H${x + 46}L${x + 34} ${y - 16}H${x - 34}Z`, '#ffffff', 2.5));
    put(line(`M${x} ${y - 8}v-34`, '#8a5a3c', 5) + rect(x - 24, y - 66, 48, 26, '#fffaf0', 3) + words(x, y - 47, '空き', 16, INK));
  }
  // 渡し船: 1日に何度も来るが、だれも時刻を知らない
  const ferry = path('M676 322H784L768 346H694Z', '#2f4d6e') + rect(676, 318, 108, 6, '#ffffff', 2) + rect(700, 292, 56, 27, '#fffaf0', 3) + rect(738, 276, 12, 17, '#d8322b', 1);
  put(ferry + [706, 723, 740].map((x) => rect(x, 299, 12, 11, '#7f9db0', 2)).join('') + snowOn('M698 293q0-7 7-7h30v7q-18 5-37 0Z') + line('M662 350q9-8 18 0t18 0 18 0 18 0 18 0 18 0 18 0', '#ffffff', 4));
  lights.push([706, 723, 740].map((x) => rect(x, 299, 12, 11, '#ffd45c', 2)).join('') + circ(780, 314, 4, '#ff5a4a'));
  sara();
  tabako();
  kasa();
  mikan();
  tegami();
  doors();
  buta();
  tsutsumi();
  shirase();
  purin();
  rousoku();
  futon();
  at();
}
