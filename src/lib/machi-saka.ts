/**
 * 坂の下, between the school and 団地 on 町の地図: the hill ends in a stone wall, and the shops
 * begin. One picture of 1440 like the pass; the left half is paved, the right half green, with a
 * pond that the stream fills. Every plot is built on.
 */
import { GLOW, INK, PAVE, ROAD, SNOW, at, bare, circ, flatRoof, ground, lamp, land, light, lights, line, pane, path, pine, put, rect, shade, tree, words } from './machi-pen';
import { WALL, steep, stoneWall } from './machi-wall';

const TEAL = '#3f7f7a';
const WRAP = '#bf2a3c';
const RIBBON = '#f8ecd2';

/** The first corner is said once, the rest from corner to corner, so that five stars are the same letters five times. */
const star = (x: number, y: number, r: number, f: string) => {
  const at = Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    return [Math.cos(a) * (i % 2 ? r * 0.45 : r), Math.sin(a) * (i % 2 ? r * 0.45 : r)];
  });
  return path(`M${x} ${y - r}l${at.slice(1).map(([a, b], i) => `${(a - at[i][0]).toFixed(1)} ${(b - at[i][1]).toFixed(1)}`).join(' ')}z`, f);
};

/** A child's snowman: eyes and a scarf, nothing else. Gone in spring. */
const snowman = (x: number, y: number, s: number, scarf: string) =>
  `<g class="yuki">${circ(x, y - 12 * s, 13 * s, '#fdfeff') + circ(x, y - 31 * s, 9.5 * s, '#fdfeff') + path(`M${x + 9 * s} ${y - 21 * s}a13 13 0 0 1-6 20q12-6 6-20Z`, '#d4e0ea') + rect(x - 8.5 * s, y - 25 * s, 17 * s, 4.6 * s, scarf, 2) + rect(x + 2 * s, y - 24 * s, 5 * s, 11 * s, scarf, 1.5) + circ(x - 3.5 * s, y - 32 * s, 1.5, INK) + circ(x + 3.5 * s, y - 32 * s, 1.5, INK)}</g>`;

export function drawSaka() {
  ground(PAVE);
  land(rect(720, 0, 720, 560, '#cfe0b4') + `<rect class="yuki" x="720" width="720" height="560" fill="#ffffff" opacity=".45"/>`);
  if (!bare) {
    // 「町ができるまで」では、1段を1枚で使う。左右に、半分ずつのばす
    for (const x of [-720, 1440]) put(rect(x, 0, 720, 560, x < 0 ? PAVE : '#cfe0b4') + `<rect class="yuki" x="${x}" width="720" height="560" fill="#ffffff" opacity=".45"/>`);
    for (const x of [-494, 946, 1666]) put(rect(x, 0, 32, 560, ROAD));
    put(rect(-720, 252, 2880, 36, ROAD) + line('M-708 270H2150', '#d9d1bf', 2, ' stroke-dasharray="14 16"'));
    put(stoneWall(-720, 2160, WALL, [-478, 242, 962, 1682]) + [-478, 242, 962, 1682].map((x) => steep(x, 6, 6)).join(''));
    for (const [x, y] of [[-650, 200], [-560, 440], [-400, 200], [-250, 430], [-100, 200], [1520, 210], [1590, 420], [1790, 200], [1920, 430], [2070, 210]] as const) tree(x, y);
  }

  // 小学校の体育館: 前に、雪だるまが4つ
  at('uso:yukidaruma');
  shade(122, 196, 150);
  put(rect(64, 116, 116, 80, '#f3ead8') + rect(64, 180, 116, 16, '#c9a982') + path('M52 120Q122 40 192 120Z', TEAL) + path('M52 120Q122 52 192 120l-6 0Q122 64 58 120Z', '#2f625e'));
  put(`<path class="yuki" d="M74 99Q122 58 170 99q-10 7-20 1t-18 3-19-2-20 3-19-5Z" fill="${SNOW}"/>`);
  for (let i = 0; i < 5; i++) pane(71 + i * 21.5, 124, 16, 13);
  put(rect(100, 148, 44, 48, '#8a5a3c', 2) + line('M122 150v46', '#5b3a28', 2) + rect(92, 142, 60, 5, '#2f625e', 2));
  light(104, 154, 14, 16); light(126, 154, 14, 16);
  put(snowman(47, 200, 0.98, '#3f6fa3') + snowman(82, 203, 1.08, '#d9483b') + snowman(162, 203, 0.95, '#f2b705') + snowman(196, 200, 1.05, '#4f9a5d'));

  // デパート: 建物ごと、店の赤い紙で包んである。1階に案内のカウンター、屋上に放送のスピーカー
  at('story:otsuresama');
  shade(362, 196, 176);
  put(rect(282, 66, 160, 130, WRAP) + path('M282 92L300 74H309L282 101ZM282 124L332 74H341L282 133ZM295 142L363 74H372L304 142ZM327 142L395 74H404L336 142ZM359 142L427 74H436L368 142ZM391 142L442 91V100L400 142ZM423 142L442 123V132L432 142Z', '#d65061'));
  put(rect(277, 60, 170, 9, '#8c1a2b', 2) + `<rect class="yuki" x="279" y="54" width="166" height="8" rx="4" fill="${SNOW}"/>`);
  for (const y of [77, 116]) for (const x of [291, 315, 391, 415]) pane(x, y, 18, 17);
  put(rect(350, 60, 24, 80, RIBBON) + rect(282, 98, 160, 13, RIBBON));
  put(path('M362 48C344 6 306 4 307 30 308 54 342 60 362 48ZM362 48C380 6 418 4 417 30 416 54 382 60 362 48Z', RIBBON) + path('M353 44C340 22 320 18 320 30 321 43 338 48 353 44ZM371 44C384 22 404 18 404 30 403 43 386 48 371 44Z', '#d9c59d') + path('M356 54L334 78 344 80 364 58ZM368 54L390 78 380 80 360 58Z', RIBBON) + rect(352, 38, 20, 19, '#fffaf0', 5));
  put(`<circle cx="362" cy="104.5" r="11" fill="#f0c668" stroke="#d9a441" stroke-width="4"/><circle cx="362" cy="104.5" r="13.4" fill="none" stroke="#d9a441" stroke-width="4" stroke-dasharray="4.4 2.615"/>`);
  // スピーカー
  for (const s of [1, -1]) put(line(`M${362 + s * 73} 58V42`, '#5d6470', 4) + path(`M${362 + s * 66} 38l${s * 7}-1 ${s * 11}-8v24l${s * -11}-8 ${s * -7}-1Z`, '#9aa2ae') + rect(s > 0 ? 445 : 275, 28, 4, 26, '#6d7480', 2));
  put(rect(282, 146, 160, 50, '#fbf3e2') + rect(276, 135, 172, 17, '#8c1a2b', 2) + words(362, 149, 'デパート', 14, RIBBON));
  const counter = rect(290, 155, 78, 37, '#ffe9b8', 2) + rect(302, 176, 46, 16, WRAP, 2) + rect(299, 173, 52, 5, '#fffaf0', 1) + circ(325, 163, 5.6, '#f0c8a0') + rect(317, 168, 16, 7, '#2f4d6e', 3) + path('M318.5 162a6.5 6 0 0 1 13 0Z', '#2f4d6e') + line('M340 174v-7l-6-3', INK, 1.8) + rect(354, 178, 9, 3, '#8a5a3c') + line('M355 181v11M362 181v11M363 178v-10', '#8a5a3c', 2);
  put(counter); lights.push(counter);
  put(rect(376, 154, 58, 42, '#9db7c4', 1) + line('M405 154v42', '#fbf3e2', 3)); light(378, 156, 25, 40, 1); light(407, 156, 25, 40, 1);

  // もう飛ばない飛行機の喫茶店: 窓側の席だけ、いつも埋まっている
  at('art:madogawa-no-seki');
  shade(590, 196, 176);
  put(line('M572 170v20M640 170v20', '#5d6470', 5) + circ(572, 190, 6, '#2f333d') + circ(640, 190, 6, '#2f333d'));
  put(path('M656 128L680 74H695L690 132Z', '#b3402f') + path('M660 134L692 122 699 128 676 144Z', '#c9cfd8'));
  put(path('M508 150Q510 128 540 122H656L692 128Q690 158 648 172H540Q510 170 508 150Z', '#f3f1ea') + path('M510 157Q516 170 540 172H648Q676 164 687 147 618 160 510 157Z', '#d5d8dc') + line('M512 152Q600 160 689 142', '#b3402f', 4));
  put(path('M514 140Q520 128 536 126V138Z', '#33465e'));
  put(`<path class="yuki" d="M526 125Q560 114 600 115T668 122q-8 7-20 3t-26 3-30-3-30 3-36-3Z" fill="${SNOW}"/>`);
  for (let i = 0; i < 6; i++) pane(550 + i * 17, 132, 10, 13);
  put(path('M578 158L614 158 654 184 632 186Z', '#aeb6c0'));
  // 乗り口の階段と、看板
  put(path('M524 168h16v5h-6v6h-6v6h-6v6h-6v5h-8v-5h4v-6h4v-6h4v-6h4Z', '#8a5a3c') + rect(486, 150, 4, 46, '#5d6470') + rect(470, 138, 38, 18, '#26211d', 3) + words(489, 151, '喫茶', 12, '#ffe27a')); lights.push(rect(470, 138, 38, 18, '#ffd45c66', 3));

  // スーパー坂下店: 屋根の上に、大きななす。4つめのレジは、機械
  at('story:tantou-fujiwara');
  shade(362, 462, 196);
  put(line('M306 392v-14M400 392v-14', '#5d6470', 6));
  put(path('M284 354C284 322 324 316 362 328 386 336 408 336 420 342 428 350 424 366 412 370 388 384 356 388 324 386 298 384 284 374 284 354Z', '#4b2a68') + line('M300 350q12-16 42-11', '#8a66ab', 5));
  put(line('M420 352q14 2 26-14', '#4a7c39', 8) + path('M424 340Q432 354 420 370L408 377 409 366 392 371 402 358 388 350 404 345 402 331Z', '#5f9a4a'));
  put(`<path class="yuki" d="M297 335Q320 318 362 328 384 335 402 336q-10 9-22 4t-28 1-30-4-25-2Z" fill="${SNOW}"/>`);
  put(rect(268, 398, 188, 64, '#f7f4ea')); flatRoof(362, 398, 188, '#3f7a46');
  put(rect(268, 398, 188, 20, '#4f9a55') + words(362, 414, 'スーパー', 16, '#ffffff'));
  const tills = rect(276, 424, 112, 32, '#dcebf0', 2) + [284, 310, 336].map((x) => rect(x, 442, 18, 14, '#c9cfd8', 1) + rect(x + 5, 432, 9, 8, '#3f7fb5', 1)).join('') + rect(362, 442, 20, 14, '#4f9a55', 1) + circ(372, 431, 5.5, '#f0c8a0') + rect(366, 436, 12, 8, '#4f9a55', 2) + path('M366 430a6 6 0 0 1 12 0Z', '#4f9a55');
  put(tills); lights.push(rect(276, 424, 112, 32, '#ffe9a5', 2) + tills.replace(/^<rect[^>]*>/, ''));
  put(rect(394, 422, 28, 40, '#9db7c4', 1)); light(394, 422, 28, 40, 1);
  // 入口から、長いレシート
  put(path('M428 420h20v36l-3.3 5-3.3-5-3.4 5-3.3-5-3.4 5-3.3-5Z', '#ffffff') + line('M432 427h12M432 433h7M432 439h12M432 445h9M432 451h12', '#8b8f9a', 2));

  // 中華そばの店: 屋根に星が5つ。1つだけ、光る
  at('story:hoshi-hitotsu');
  shade(604, 462, 116);
  put(line('M556 398v-22M652 398v-22M546 376H662', '#6b4f3a', 5));
  for (let i = 1; i < 5; i++) put(star(552 + i * 26, 358, 13.5, '#7d828e') + star(552 + i * 26, 358, 8, '#a9aeb8'));
  put(star(552, 357, 16, '#ffd21e')); lights.push(circ(552, 357, 24, '#ffd45c44') + star(552, 357, 16, '#ffe14a').replace('<path', '<path class="w"'));
  put(rect(552, 398, 104, 64, '#ead7b8') + path('M542 400l12-14h100l12 14Z', '#8a3a2c') + `<path class="yuki" d="M546 394l8-8h100l8 8q-12 6-22 0t-24 2-26-2-24 2-20-2Z" fill="${SNOW}"/>`);
  put(rect(562, 414, 58, 48, '#5b3a28', 2)); lights.push(rect(562, 428, 58, 34, GLOW, 2));
  put([0, 1, 2, 3].map((i) => rect(561 + i * 15.2, 408, 14, 20, '#c8352a', 1) + words(568 + i * 15.2, 423, '中華そば'[i]!, 11.5, '#ffffff')).join(''));
  put(circ(638, 412, 8.5, '#e5482f') + rect(633, 401, 10, 3, INK) + rect(633, 420, 10, 3, INK)); lights.push(circ(638, 412, 8.5, '#ff8a4a'));
  // ぐらぐらするいすと、ならぶ人
  put(`<g transform="rotate(-9 540 462)">${line('M532 462v-15M546 462v-12M532 447h15M532 447v-14', '#8a5a3c', 4)}</g>`);
  for (const [x, f, h] of [[645, '#3f6fa3', 25], [665, '#e0a02e', 28], [685, '#5f7f5c', 24]] as const) put(rect(x - 7.5, 464 - h, 15, h, f, 5) + circ(x, 458 - h, 7, '#f0c8a0') + path(`M${x - 7.5} ${457 - h}a7.5 7.5 0 0 1 15 0Z`, INK));

  // 山の看板: 山の上にだけ、朝をぬったところ
  at('art:yama-no-asa');
  shade(1082, 196, 190);
  put(line('M1010 196V150M1066 196v-30M1112 196v-30M1160 196V150M1010 170L992 196M1160 170l18 26', '#8a5a3c', 6));
  put(path('M984 178L1000 142 1014 126 1026 132 1044 92 1056 98 1086 34 1100 60 1108 56 1126 102 1136 94 1152 126 1160 122 1184 178Z', '#40557a'));
  const lit = path('M1044 92L1056 98 1086 34 1100 60 1108 56 1126 102 1112 96 1104 108 1090 92 1078 110 1066 100 1054 112Z', '#f6a25e') + path('M1086 34L1080 66 1090 78 1084 92 1090 92 1104 108 1112 96 1126 102 1108 56 1100 60Z', '#e07a45') + path('M1086 34l-13 28 7 4 4-9 7 12 5-15ZM1056 98l10-22 4 12-6 12Z', '#fff1dc');
  put(lit); lights.push(lit.replace('<path', '<path class="w"'));
  put(path('M1014 126l12 6 10-22 4 20-10 18-8-10-12 14ZM1136 94l16 32-10 12-8-14-8 10-4-12ZM1062 126l14 14 8-16 12 20 10-14 8 20-26 4-20-6Z', '#b9c9de'));
  put(rect(986, 160, 196, 18, '#2c3f5e') + path('M1062 160L1086 176 1112 160Z', '#c47a52') + line('M996 160h176', '#dfe7ee', 4) + line('M1006 170h30M1128 170h34', '#6f86a6', 2.5) + rect(982, 176, 204, 6, '#6b4f3a', 1));
  // はしごと、朝をぬっている人
  put(line('M1140 196L1118 92M1158 196L1136 92M1137 180h18M1132 156h18M1127 132h18M1122 110h18', '#c79a5b', 4));
  put(rect(1122, 98, 16, 25, '#e9e4d8', 5) + circ(1129, 90, 7.5, '#f0c8a0') + path('M1121 89a8 8 0 0 1 16 0Z', '#2f5d8c') + line('M1125 104l-16-8', '#e9e4d8', 6) + line('M1108 96l-9-5', '#8a5a3c', 3) + rect(1090, 86, 12, 7, '#f6a25e', 2) + rect(1140, 112, 11, 11, '#f6a25e', 2));

  // 鯉の池: 上の枝はつぼみなのに、氷にうつった枝では、もう咲いている
  at('art:koori-no-shita');
  put(path('M772 464Q753 463 757 446 763 427 784 419 808 410 850 409T922 415Q941 425 945 446 948 463 930 464Z', '#a9c594') + `<path class="yuki" d="M772 464Q753 463 757 446 763 427 784 419 808 410 850 409T922 415Q941 425 945 446 948 463 930 464Z" fill="${SNOW}"/>`);
  put(path('M764 442Q770 421 812 418T898 417 936 438 906 458 824 459 764 442Z', '#2f5561') + path('M786 444Q798 426 830 424T896 424 920 438 890 452 826 453 786 444Z', '#3b6a75'));
  put(line('M786 422q34 8 62 4t54 5M834 426l10 5M868 429l14 5', '#574a4a', 3));
  const bloom = [[798, 424], [812, 428], [826, 424], [842, 432], [851, 424], [864, 429], [880, 434], [890, 426], [904, 431], [858, 434]].map(([x, y], i) => circ(x!, y!, i % 3 ? 4.2 : 5.2, i % 2 ? '#f7b9c6' : '#fcd9e0')).join('');
  put(bloom); 
  const koi = path('M824 446Q838 438 860 443L872 437 870 446 874 454 860 449Q838 454 824 446Z', '#f2612c') + path('M836 442q8 0 10 4-6 5-12 2ZM854 444l6 0 0 4-6 1Z', '#ffffff') + circ(829, 445, 1.3, INK);
  put(koi + path('M886 445q8-4 16-1l5-3-1 9-5-3q-8 2-15-2Z', '#7f97a0'));
  lights.push(path('M786 444Q798 426 830 424T896 424 920 438 890 452 826 453 786 444Z', '#ffc9d444') + koi + bloom);
  put(`<path class="yuki" d="M790 443l18-6 12 5M888 420l-6 9 10 7 14-2M882 429l-16-1" fill="none" stroke="#e3f1f5" stroke-width="2" opacity=".8"/>`);
  // 岸の梅と、氷をのぞく人
  put(line('M776 420Q772 388 786 366', '#5b463c', 11) + line('M784 372Q800 344 834 342T896 352M784 376Q766 356 762 336M812 346q10-16 26-18M856 345l18 14', '#5b463c', 5.5));
  put([[820, 341], [838, 328], [846, 342], [866, 344], [876, 360], [896, 352], [762, 336], [772, 350], [802, 350], [886, 349]].map(([x, y]) => circ(x!, y! - 1, 3.4, '#c7364f')).join(''));
  put(`<path class="yuki" d="M790 358Q804 338 834 336T892 346q-20 4-34-1t-32 3-36 10ZM814 340q10-15 24-17 2 5-6 8t-18 9Z" fill="${SNOW}"/>`);
  put(line('M926 410h-14M928 409l-4-13', '#3a4a6e', 8) + line('M922 396L912 379', '#e0a02e', 15) + line('M908 382l-9 13 1 15', '#c98a1e', 5) + circ(903, 366, 7.5, '#f0c8a0') + path('M895 366a8 8 0 0 1 14-6l2 7-7-3Z', '#d9483b') + circ(908, 357, 3, '#ffffff'));
  put(line('M944 408q4-12 8 0', '#5d6470', 2) + rect(942, 407, 12, 14, '#f2c14e', 2) + rect(940, 418, 16, 4, '#5d6470', 1)); lights.push(circ(948, 413, 20, '#ffd45c44') + rect(942, 407, 12, 11, GLOW, 2));

  // 引き出しの家: いちばん上が、あいたまま
  at('art:dareka-no-hikidashi');
  shade(1320, 462, 150);
  // 中のもの: えんぴつ、はさみ、電球、鍵、ものさし
  put(rect(1276, 304, 9, 46, '#f2b705') + path('M1276 304l4.5-12 4.5 12Z', '#e8c89a') + `<g transform="rotate(8 1360 340)">${rect(1354, 292, 13, 56, '#e3c48a', 1) + line('M1354 300h6M1354 308h4M1354 316h6M1354 324h4M1354 332h6', '#8a6236', 1.8)}</g>`);
  put(`<g fill="none" stroke="#d9483b" stroke-width="5"><circle cx="1300" cy="306" r="8"/><circle cx="1319" cy="304" r="8"/></g>` + line('M1303 314l12 34M1316 312l-10 36', '#aeb4bd', 5));
  put(circ(1339, 314, 12, '#fff3c4') + rect(1333.5, 324, 11, 14, '#8b94a0', 2)); lights.push(circ(1339, 314, 22, '#ffd45c55') + circ(1339, 314, 12, '#ffe98a'));
  put(line('M1290 452v10M1350 452v10', '#5d8478', 9) + rect(1262, 366, 116, 88, '#8fb8aa') + rect(1260, 334, 120, 12, '#4a6b60', 2) + rect(1254, 342, 132, 30, '#a3cabb', 3) + rect(1254, 366, 132, 6, '#5d8478', 2) + `<path class="yuki" d="M1252 346q0-7 6-7h124q6 0 6 7-12 7-24 1t-26 3-28-3-28 3-30-4Z" fill="${SNOW}"/>`);
  put(circ(1320, 357, 5, '#e0b04a') + line('M1262 412H1378', '#5d8478', 3) + rect(1270, 378, 46, 28, '#a3cabb', 2) + rect(1324, 378, 46, 28, '#a3cabb', 2) + rect(1270, 418, 100, 30, '#a3cabb', 2));
  pane(1280, 384, 26, 13); pane(1334, 384, 26, 13); put(circ(1293, 402, 2.6, '#e0b04a') + circ(1347, 402, 2.6, '#e0b04a'));
  put(rect(1307, 420, 26, 42, '#6b4f3a', 2) + circ(1328, 442, 2.2, '#e0b04a')); light(1311, 425, 18, 12); pane(1278, 426, 20, 14); pane(1342, 426, 20, 14);
  // サンタが下見する家: 窓の前の雪に、長ぐつのあと。中には、出しっぱなしのブロック
  at('game:santa-no-shitami');
  shade(845, 196, 150);
  put(rect(890, 84, 20, 40, '#8c4a3a') + rect(887, 80, 26, 7, '#6b3428', 2) + `<path class="yuki" d="M886 81q0-7 7-7h14q7 0 7 7Z" fill="${SNOW}"/>`);
  put(rect(780, 134, 130, 62, '#f6e6c4') + path('M766 138L845 82 924 138Z', '#23805a') + `<path class="yuki" d="M790 121L845 82 900 121q-10 6-20-2t-20 2-18-6-18 7-16-4-18 3Z" fill="${SNOW}"/>`);
  const playroom = rect(792, 148, 66, 34, '#ffe9a5', 2) + path('M842 180l-11 0 11-26 11 26Z', '#23a05a') + circ(842, 153, 2.6, '#e5402a') + rect(797, 174, 9, 7, '#e5402a', 1) + rect(809, 174, 9, 7, '#1f7fd1', 1) + rect(803, 167, 9, 7, '#f7a500', 1);
  put(playroom + line('M825 148v34', '#fbf3e2', 3)); lights.push(playroom);
  put(rect(872, 152, 24, 44, '#c4341f', 2) + circ(891, 175, 2, '#ffd21c') + circ(884, 163, 6, '#23805a') + circ(884, 163, 2.6, '#c4341f'));
  put([[776, 201], [789, 206], [802, 200], [815, 205]].map(([x, y]) => `<ellipse class="yuki" cx="${x}" cy="${y}" rx="4.4" ry="2.4" fill="#8fa3b5"/>`).join(''));

  // 柱を切る材木屋: 線の入った柱が1本、立てかけてある
  at('story:hyakunijuu-made');
  shade(130, 462, 150);
  put(rect(66, 402, 104, 60, '#a8845a') + path('M56 404L68 384H182L172 404Z', '#5f6f78') + `<path class="yuki" d="M64 392l5-9h112l-3 9q-14 5-28 0t-30 2-28-2-28 0Z" fill="${SNOW}"/>`);
  put(rect(74, 412, 58, 50, '#5b4630', 1)); light(76, 414, 54, 30, 1);
  put(line('M80 448h46M80 455h46M84 441h38', '#d9b483', 6) + rect(72, 404, 62, 11, '#f7f0df', 1) + words(103, 413, '材木', 10, INK));
  put(path('M150 462L158 366H176L170 462Z', '#d9a765') + path('M170 462L176 366H181L176 462Z', '#a97a3f') + line('M157 384h9M156 400h11M155 418h9M155 421h11M155 424h8M154 442h9', INK, 1.6));

  // だるまさんがころんだをする空き地: 鬼は塀を向いて、3人はとちゅうで止まっている。塀には、4人の影
  at('game:ugoitenaimon');
  shade(1322, 196, 156);
  put(rect(1246, 108, 150, 76, '#efe2cb') + line('M1246 133.500H1396M1246 158.500H1396M1284 108v25M1334 108v25M1384 108v25M1262 134v25M1310 134v25M1358 134v25M1284 159v25M1334 159v25M1384 159v25', '#cdbb9c', 2) + rect(1240, 100, 162, 9, '#a08d74', 2) + `<path class="yuki" d="M1240 101q0-8 8-8h146q8 0 8 8-14 5-30 0t-34 2-32-2-34 1-32-1Z" fill="${SNOW}"/>`);
  const child = (x: number, y: number, coat: string, hat: string, arms: string) => line(`M${x - 4} ${y - 12}v11M${x + 4} ${y - 12}l5 5`, INK, 4) + rect(x - 8, y - 30, 16, 20, coat, 5) + line(arms, coat, 4.5) + circ(x, y - 38, 8.5, '#f3c29c') + path(`M${x - 9} ${y - 39}a9 9 0 0 1 18 0Z`, hat);
  const cast = (x: number) => circ(x, 146, 9, '#6d5560') + path(`M${x - 11} 184q0-28 11-28t11 28Z`, '#6d5560');
  put(cast(1266) + cast(1302) + cast(1378));
  put(child(1340, 190, '#4b8b6f', '#3a2a22', 'M1333 164l-7-9 8-6M1347 164l7-9-8-6'));
  put(child(1264, 200, '#2f58b8', '#d9483b', 'M1257 175l-10-7M1271 175l10 5') + child(1303, 202, '#f2b705', '#fffaf0', 'M1296 177l-9 6M1310 177l10-7') + child(1381, 201, '#d65061', '#4a2a1c', 'M1374 176l-10 4M1388 176l10-8'));
  lamp(1412, 200);

  // 時計屋: まるい看板の時計は、3分進んでいる
  at('uso:tokei');
  shade(1084, 462, 132);
  put(rect(1024, 366, 120, 96, '#e9dcc2') + path('M1010 370L1026 344H1142L1158 370Z', '#44576f') + `<path class="yuki" d="M1021 353l6-10h114l6 10q-14 7-30 1t-30 2-32-2-34-1Z" fill="${SNOW}"/>`);
  put(rect(1016, 392, 136, 11, '#b5432f', 2) + rect(1040, 372, 88, 17, '#44576f', 2) + words(1084, 385, '時計', 13, '#f8ecd2'));
  pane(1034, 410, 48, 34);
  put(circ(1046, 424, 7, '#fffaf0') + circ(1066, 420, 5.5, '#e0b04a') + rect(1060, 430, 13, 10, '#8a5a3c', 1) + line('M1046 424v-4M1046 424h3', INK, 1.5));
  put(rect(1096, 410, 32, 52, '#6b4f3a', 2) + circ(1122, 438, 2.2, '#e0b04a')); light(1101, 415, 22, 18);
  put(rect(1081, 318, 6, 28, '#5d6470') + circ(1084, 312, 22, '#5d6470') + circ(1084, 312, 18, '#fffaf0') + line('M1084 312l5.5-12M1084 312l-10-1', INK, 2.6)); lights.push(circ(1084, 312, 18, '#ffe98a'));

  at();

  // 坂のふもとの木
  tree(34, 452, 0.9);
  pine(1204, 404, 0.9);
  lamp(216, 250); lamp(494, 250); lamp(1204, 250); lamp(496, 462); lamp(1226, 462);
}
