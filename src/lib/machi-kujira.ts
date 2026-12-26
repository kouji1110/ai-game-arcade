/**
 * くじらのおなか on 町の地図, between 動かない客船 and 沈んだ商店街: a whale cut open, so large that it fills the whole district. On a phone the
 * picture is cut in two like every wide one: the tail half above, the head half below. No road, no bus and no snow.
 *
 * To move somebody in: take a place out of `FREE`, draw it after `at(...)` and add the place in machi.ts. Feet at y, inside x ± 90.
 * Upper floor y 196, at most 122 high; lower floor y 456, at most 150 high; the tongue (1320, 456) at most 100 high; the boat
 * at [122, 456] is outside in the water, under the tail. The heap of right boots is the answer to the left ones all over the town: no page says so.
 */
import type { Shape } from './machi-ground';
import { GLOW, INK, at, circ, land, lights, line, path, put, rect, words } from './machi-pen';

type Empty = 'yane' | 'oke' | 'kasa' | 'jihanki' | 'isu';
export const FREE: readonly (readonly [number, number, Empty])[] = [
];

const SKIN = '#2c4a6a';
const SKIN_LIGHT = '#416688';
const BELLY = '#e4ecef';
const FLESH = '#efb0a2';
const FLESH_DEEP = '#d98579';
const FLOOR = '#c4606a';
const RIB = '#fbeedd';
const MOUTH = '#8e3a49';
const BOOT = '#ffd21e';
const SEA = '#5b98b9';

/** The water round it: it begins here, under the ship, and gets no deeper before 海の底. */
export function shallows(x0: number, x1: number, shape: Shape, top: number, th: number): string {
  const waves = Math.ceil((x1 - x0) / 80);
  const wave = `M${x0} ${top - 4}q40-13 80 0${'t80 0'.repeat(waves - 1)}`;
  const rays = Array.from({ length: Math.ceil((x1 - x0) / 430) }, (_, i) => {
    const x = x0 + 150 + i * 430;
    return path(`M${x} ${top - 2}h44l-58 210h-70ZM${x + 72} ${top - 2}h18l-52 168h-30Z`, '#ffffff14');
  }).join('');
  // The chain of the ship's anchor goes on down behind the whale (wide map only, as in the districts above and below).
  let links = '';
  if (shape === 'wide') for (let y = 0; y < th; y += 22) links += `M965 ${top + y}a7 11 0 1 0 .1 0Z`;
  return path(`${wave}V${top + (shape === 'wide' ? th : th * 2)}H${x0}Z`, SEA) + line(wave, '#9fcde0', 4) + rays + (links && line(links, '#a8583a', 5));
}

/** A rubber boot for the right foot: its toe points to the right. */
function boot(x: number, y: number, turn = 0, s = 1): string {
  return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${path('M-8-26h13v15q12 0 15 7v4h-28Z', BOOT)}${line('M-8-26h13', '#c79a00', 3)}${line('M-7 0h26', '#7a5b00', 3)}</g>`;
}

function whale() {
  // Tail first, then the body over it, the pale throat, and the opening.
  put(path('M236 122C190 142 158 116 126 92 94 60 54 40 14 44 30 80 52 106 88 122 52 134 28 162 18 200 62 188 104 182 142 180 172 196 190 232 206 268Z', SKIN));
  put(line('M34 58Q70 74 104 108M34 182Q66 156 104 140', SKIN_LIGHT, 5));
  put(path('M196 130C280 66 370 22 520 18H1190C1330 20 1420 110 1430 296L1402 312Q1384 380 1398 446L1436 438Q1440 526 1310 534H480C300 536 206 430 194 260Z', SKIN));
  put(path('M330 500Q400 534 480 534H1310Q1440 526 1436 438L1398 446Q1384 500 1290 508H480Q400 510 330 500Z', BELLY));
  put(line('M470 521H1320Q1392 514 1412 470', '#b4c5ce', 3));
  // Where light falls on its back; a few barnacles.
  put(line('M330 64Q420 34 540 33H1120', SKIN_LIGHT, 6) + [[1238, 54, 7], [1254, 66, 5], [1236, 72, 4]].map(([x, y, r]) => circ(x!, y!, r!, BELLY) + circ(x!, y!, r! * 0.4, SKIN)).join(''));
  // The mouth stands open; the hall behind it is the belly.
  put(path('M1404 309Q1330 320 1230 306 1210 380 1222 470H1300Q1380 470 1398 446 1384 380 1402 312Z', MOUTH));
  put(path('M246 186C300 104 390 62 530 60H1130Q1224 62 1232 190V476Q1226 490 1200 490H500C360 490 262 400 246 260Z', FLESH));
  put(path('M246 214H1232V300Q1000 284 740 296T256 306Q246 280 246 214Z', FLESH_DEEP + '66'));
  // Ribs: one between every two rooms.
  for (const x of [482, 722, 962, 1200]) put(line(`M${x} 74q-16 62 0 122M${x} 216q-18 120 0 240`, RIB, 11));
  put(line('M490 74H1160', RIB, 13) + [530, 590, 650, 790, 850, 910, 1030, 1090].map((x) => circ(x, 74, 10, RIB)).join(''));
  // Upper floor, and the lower one that runs on into the tongue.
  put(path('M244 196Q300 190 360 197T600 196 842 197 1082 196 1234 198V214Q1160 222 1082 215T842 216 600 215 362 216 246 212Z', FLOOR));
  put(path('M302 456Q360 450 420 457T640 456 880 457 1100 456 1250 455Q1330 446 1400 452 1392 482 1300 488H500Q380 488 302 456Z', FLOOR));
  put(line('M316 226q8 8 16 0M556 228q8 8 16 0M790 228q8 8 16 0M1030 228q8 8 16 0M350 470h22M660 472h26M930 470h20M1150 472h24M1290 468q40-4 76-6', '#a94652', 3.5));
  // Baleen hangs from the upper jaw.
  put(Array.from({ length: 13 }, (_, i) => path(`M${1240 + i * 13} ${309 + (i > 8 ? (8 - i) * 0.8 : 0)}h11l-3 ${36 - Math.abs(i - 5) * 2}h-5Z`, RIB)).join(''));
  // The eye, with a lid that closes at night.
  put(circ(1300, 214, 21, SKIN_LIGHT) + circ(1300, 214, 15, '#ffffff') + circ(1304, 215, 9.500, INK) + circ(1308, 210, 3.200, '#ffffff') + line('M1276 184q24-14 48 0', SKIN_LIGHT, 6));
  put(`<g data-lid display="none">${circ(1300, 214, 21, SKIN)}${line('M1282 216q18 13 36 0M1288 222l-4 7M1300 225v8M1312 222l4 7', BELLY, 4)}</g>`);
  put(line('M1246 268q36 18 66 8', SKIN_LIGHT, 5));
  put(path('M1180 520Q1150 546 1070 546 1104 530 1112 514Z', SKIN));
}

/** Rope ladder between the two floors, on either half (a phone shows them apart). */
const ladder = (x: number) => line(`M${x - 11} 198V455M${x + 11} 198V455`, '#8a5a3c', 4) + line(Array.from({ length: 12 }, (_, i) => `M${x - 11} ${214 + i * 20}h22`).join(''), '#8a5a3c', 4);

/* ---------- empty, waiting for somebody ---------- */

const board = (x: number, y: number) => line(`M${x} ${y}v-20`, '#8a5a3c', 5) + rect(x - 23, y - 44, 46, 25, '#fffaf0', 3) + words(x, y - 26, '空き', 16, INK);
const EMPTY: Record<Empty, (x: number, y: number) => void> = {
  /** Only the roof of a house: the rest of it was not swallowed. */
  yane(x, y) {
    put(path(`M${x - 88} ${y}l28-62h92l28 62Z`, '#3f6f8f') + line(`M${x - 72} ${y - 18}H${x + 44}M${x - 63} ${y - 38}H${x + 35}M${x - 40} ${y - 60}l-10 58M${x - 14} ${y - 60}v58M${x + 12} ${y - 60}l10 58`, '#335a75', 3) + rect(x - 66, y - 69, 104, 10, '#2a4c64', 4));
    put(rect(x - 28, y - 38, 28, 38, '#5b3a2a', 2) + rect(x + 8, y - 90, 14, 24, '#a8583a') + board(x + 53, y));
  },
  /** A tub for pickles, on its side: one could stand in it. */
  oke(x, y) {
    put(path(`M${x - 34} ${y - 86}H${x + 26}Q${x + 44} ${y - 44} ${x + 26} ${y - 2}H${x - 34}Z`, '#c98d4f') + line(`M${x - 30} ${y - 66}h66M${x - 30} ${y - 44}h70M${x - 30} ${y - 22}h66`, '#a86f38', 3) + line(`M${x - 6} ${y - 86}q16 42 0 84M${x + 20} ${y - 86}q17 42 0 84`, '#3f8a4f', 6));
    put(`<ellipse cx="${x - 36}" cy="${y - 44}" rx="26" ry="43" fill="#e0aa6c"/><ellipse cx="${x - 37}" cy="${y - 44}" rx="20" ry="36" fill="#5b3a2a"/>`);
    lights.push(circ(x - 38, y - 58, 5, GLOW) + `<ellipse cx="${x - 37}" cy="${y - 44}" rx="20" ry="36" fill="#ffd45c44"/>`);
    put(line(`M${x - 38} ${y - 78}v16`, INK, 2) + circ(x - 38, y - 58, 5, '#fff1c0') + board(x + 62, y));
  },
  /** An umbrella from a beach, stuck in the floor. */
  kasa(x, y) {
    put(line(`M${x - 18} ${y}L${x - 10} ${y - 84}`, '#8a5a3c', 5) + `<g transform="rotate(6 ${x - 10} ${y - 60})">${path(`M${x - 78} ${y - 58}Q${x - 66} ${y - 108} ${x - 10} ${y - 110}T${x + 58} ${y - 58}Z`, '#ffffff')}${path(`M${x - 78} ${y - 58}Q${x - 66} ${y - 108} ${x - 10} ${y - 110}Q${x - 44} ${y - 92} ${x - 44} ${y - 58}ZM${x - 24} ${y - 58}Q${x - 22} ${y - 96} ${x - 10} ${y - 110}Q${x + 6} ${y - 96} ${x + 6} ${y - 58}ZM${x + 28} ${y - 58}Q${x + 24} ${y - 94} ${x - 10} ${y - 110}Q${x + 50} ${y - 106} ${x + 58} ${y - 58}Z`, '#2f7a9a')}</g>`);
    put(rect(x - 66, y - 9, 74, 8, '#fff6dd', 3) + line(`M${x - 60} ${y - 5}h62`, '#e0592c', 2) + board(x + 60, y));
  },
  /** A vending machine: somebody has been putting it in order, for it still works. */
  jihanki(x, y) {
    const cans = Array.from({ length: 12 }, (_, i) => rect(x - 45 + (i % 4) * 15, y - 88 + Math.floor(i / 4) * 21, 9, 15, ['#d8322b', '#2f6fde', '#3f8a4f', '#f08a2c', '#ffffff'][(i * 3) % 5]!, 2)).join('');
    put(`<g transform="rotate(-4 ${x - 20} ${y})">${rect(x - 56, y - 102, 76, 102, '#cfd6de', 5)}${rect(x - 50, y - 94, 62, 64, '#e9f4f8', 2)}${cans}${rect(x - 44, y - 22, 40, 13, INK, 2)}${rect(x + 2, y - 24, 11, 18, '#8b94a0', 2)}</g>`);
    lights.push(`<g transform="rotate(-4 ${x - 20} ${y})">${rect(x - 50, y - 94, 62, 64, '#fff3b066', 2)}</g>`);
    put(board(x + 56, y));
  },
  /** On the tongue: a deck chair, looking out of the mouth. */
  isu(x, y) {
    put(line(`M${x - 48} ${y - 1}L${x + 2} ${y - 40}M${x - 44} ${y - 46}L${x - 4} ${y - 1}`, '#8a5a3c', 5) + path(`M${x - 48} ${y - 50}Q${x - 26} ${y - 14} ${x + 2} ${y - 26}l2-6Q${x - 20} ${y - 26} ${x - 40} ${y - 54}Z`, '#ffffff') + line(`M${x - 38} ${y - 40}Q${x - 24} ${y - 22} ${x - 6} ${y - 27}`, '#2f7a9a', 4));
    put(board(x + 40, y));
  },
};

/* ---------- who lives here ---------- */

/** 深海の図鑑: 外から見に来た潜水艦。まどに人がいて、あかりは、くじらのおなかを照らしている */
function umi(x: number, y: number) {
  put(line(`M${x - 22} ${y - 72}v-30h15`, '#7a3b22', 6) + rect(x - 40, y - 82, 42, 26, '#c8562c', 6) + `<ellipse cx="${x - 12}" cy="${y - 38}" rx="70" ry="30" fill="#e87a3c"/>` + line(`M${x - 72} ${y - 28}q60 28 120 0`, '#c8562c', 5));
  put([-50, -14, 22].map((d) => circ(x + d, y - 42, 13, '#fff1dd') + circ(x + d, y - 42, 9, '#23384a')).join('') + path(`M${x - 78} ${y - 38}l-16-17v34Z`, '#c8562c') + circ(x - 14, y - 40, 5, '#f0c8a0') + path(`M${x - 20} ${y - 41}a6 6 0 0 1 12 0Z`, '#ffd21e') + circ(x + 52, y - 48, 7, '#fff3b0'));
  put(path(`M${x + 56} ${y - 54}l62-30v72Z`, '#fff3b03d'));
  lights.push([-50, 22].map((d) => circ(x + d, y - 42, 9, GLOW)).join('') + circ(x + 52, y - 48, 7, GLOW) + path(`M${x + 56} ${y - 54}l62-30v72Z`, '#ffe9a544'));
}
/** 結び目の図鑑: 太いロープを巻きあげた家。てっぺんは、ちょう結び */
function musubi(x: number, y: number) {
  const [rope, dark] = ['#ddb877', '#a87f42'];
  const coil = [[72, 8], [70, 26], [64, 44], [55, 62], [42, 79], [26, 95]] as const;
  put(coil.map(([half, up], k) => rect(x - half, y - up - 9, half * 2, 18, rope, 9) + line(Array.from({ length: Math.floor((half * 2 - 20) / 13) }, (_, i) => `M${x - half + 13 + i * 13} ${y - up - 6}l-6 12`).join(''), dark, 2.500) + (k ? '' : line(`M${x + 66} ${y - 3}h22`, rope, 12))).join(''));
  put(rect(x - 16, y - 46, 32, 46, '#5b3a2a', 14) + circ(x + 9, y - 22, 2.200, GLOW));
  put(line(`M${x} ${y - 104}C${x - 44} ${y - 140} ${x - 52} ${y - 96} ${x} ${y - 104}C${x + 44} ${y - 140} ${x + 52} ${y - 96} ${x} ${y - 104}M${x - 2} ${y - 102}l-20 24M${x + 2} ${y - 102}l20 24`, '#d8322b', 7) + circ(x, y - 104, 7, '#a8241f'));
  lights.push(rect(x - 16, y - 46, 32, 46, '#ffd45c55', 14));
}
/** ミクロの図鑑: 建物が顕微鏡。台の上には、髪の毛が1本 */
function mikuro(x: number, y: number) {
  put(path(`M${x - 58} ${y}q0-16 16-16h84q16 0 16 16Z`, INK) + path(`M${x + 20} ${y - 14}Q${x + 72} ${y - 50} ${x + 34} ${y - 98}l-14 9Q${x + 44} ${y - 52} ${x} ${y - 26}v12Z`, '#5d6b7c'));
  put(rect(x - 50, y - 42, 74, 8, INK, 3) + line(`M${x - 46} ${y - 45}q18-10 32 0t34-3`, '#ffd21e', 3));
  put(`<g transform="rotate(18 ${x} ${y - 80})">${rect(x - 13, y - 112, 28, 54, '#e9eef2', 5)}${rect(x - 17, y - 90, 36, 9, '#ffd21e', 3)}${rect(x - 7, y - 60, 16, 12, '#8b94a0', 2)}${rect(x - 9, y - 122, 20, 12, INK, 3)}</g>`);
  put(rect(x - 10, y - 30, 20, 30, '#8a5a3c', 3) + circ(x + 5, y - 15, 2, GLOW) + circ(x - 30, y - 24, 6, '#a9c4d2'));
  lights.push(circ(x - 14, y - 40, 10, '#ffe08a88') + circ(x - 30, y - 24, 6, GLOW));
}
/** 3年ぶんのおたより: ふたの閉まらない箱から、手紙があふれている。となりで、読む人がマイクの前にいる */
function otayori(x: number, y: number) {
  const letter = (lx: number, ly: number, t: number, f = '#ffffff') => `<g transform="translate(${lx} ${ly}) rotate(${t})">${rect(-13, -9, 26, 18, f, 1.500)}${line('M-13-9L0 2L13-9', '#b9c0c9', 2)}</g>`;
  put(rect(x - 82, y - 60, 96, 60, '#b9824a', 3) + rect(x - 86, y - 64, 104, 10, '#8f5f30', 2) + `<g transform="rotate(-24 ${x + 14} ${y - 62})">${rect(x - 76, y - 74, 92, 9, '#8f5f30', 2)}</g>`);
  put(letter(x - 66, y - 70, -14) + letter(x - 40, y - 76, 10, '#ffe9ec') + letter(x - 14, y - 72, -6) + letter(x - 52, y - 86, 24, '#e8f1ff') + letter(x - 24, y - 88, -18) + letter(x - 72, y - 8, 12) + letter(x - 88, y - 30, 70, '#ffe9ec') + letter(x + 22, y - 8, -10));
  put(words(x - 34, y - 22, '3年ぶん', 18, '#fffaf0'));
  put(line(`M${x + 54} ${y}v-14M${x + 62} ${y}v-14`, INK, 5) + rect(x + 48, y - 42, 22, 30, '#2f7a6d', 7) + circ(x + 59, y - 51, 10, '#f0c8a0') + path(`M${x + 48} ${y - 52}a11 11 0 0 1 22 0Z`, '#3a2a24') + line(`M${x + 53} ${y - 34}l-10 4`, '#2f7a6d', 6) + letter(x + 37, y - 34, -8) + line(`M${x + 84} ${y}v-40l-8-5`, INK, 3.500) + `<ellipse cx="${x + 75}" cy="${y - 48}" rx="5" ry="6" fill="#e39a35"/>`);
  lights.push(circ(x + 59, y - 40, 34, '#ffe08a44') + circ(x + 84, y - 2, 3, '#ff5a4a'));
}

/** まいごの係のテント。着いた子から順に、手をつないで待っている */
function maigo(x: number, y: number) {
  put(line(`M${x - 58} ${y}v-50M${x + 26} ${y}v-50`, INK, 5) + rect(x - 54, y - 50, 76, 48, '#ffffff') + path(`M${x - 74} ${y - 48}l24-42h68l24 42Z`, '#ffe14d') + line(`M${x - 74} ${y - 48}l24-42h68l24 42Z`, INK, 3) + words(x - 16, y - 60, 'まいご', 22, INK) + rect(x - 64, y - 20, 96, 18, '#fff6e2', 3) + line(`M${x - 64} ${y - 20}h96`, INK, 3));
  put(line(`M${x + 24} ${y - 90}v-26`, INK, 3.5) + path(`M${x + 24} ${y - 116}l28 4-1 17-27 1Z`, '#ffe14d') + words(x + 37, y - 99, '迷', 13, INK));
  const kid = (kx: number, hat: string) => path(`M${kx - 5} ${y - 22}h10l6 19h-22Z`, '#fff6e2') + line(`M${kx - 5} ${y - 22}h10l6 19h-22Z`, INK, 2.200) + circ(kx, y - 29, 10.500, INK) + circ(kx, y - 29, 8.500, '#fff6e2') + path(`M${kx - 9} ${y - 31}a9 9 0 0 1 18 0Z`, hat) + circ(kx - 3, y - 27, 1.200, INK) + circ(kx + 3, y - 27, 1.200, INK);
  put(line(`M${x + 50} ${y - 15}h26`, INK, 6) + line(`M${x + 50} ${y - 15}h26`, '#fff6e2', 3) + kid(x + 50, '#5cc8c0') + kid(x + 77, '#ff9db8'));
  put([-46, -28, -10, 8].map((d, i) => circ(x + d, y - 27, 7, INK) + circ(x + d, y - 27, 5, ['#ffc21a', '#9fd45a', '#f58a3c', '#5cc8c0'][i]!)).join(''));
  lights.push(rect(x - 54, y - 48, 76, 28, '#ffe08a66') + path(`M${x - 74} ${y - 48}l24-42h68l24 42Z`, '#ffe14d99'));
}

/** 道の案内板の下で止まった車。うしろの席の子の紙が、窓にはってある */
function shiritori(x: number, y: number) {
  put(line(`M${x - 62} ${y}v-104M${x + 62} ${y}v-104`, INK, 5) + rect(x - 72, y - 112, 144, 34, '#0b7a4b', 5) + `<rect x="${x - 68}" y="${y - 108}" width="136" height="26" rx="3" fill="none" stroke="#fff" stroke-width="2.500"/>` + words(x - 18, y - 88, 'しりとり', 18, '#fff') + path(`M${x + 26} ${y - 110}l42-4 2 28-42 4Z`, '#fff6e2') + words(x + 48, y - 89, 'ごっこ', 13, '#d3352b'));
  put(path(`M${x - 46} ${y - 12}v-20l14-26h52l18 26h10v20Z`, '#e4616a') + line(`M${x - 46} ${y - 12}v-20l14-26h52l18 26h10v20Z`, INK, 3) + path(`M${x - 36} ${y - 34}l10-18h18v18Z`, '#cfe6f2') + path(`M${x - 3} ${y - 34}v-18h20l12 18Z`, '#cfe6f2') + circ(x - 18, y - 38, 7, '#f6cfa8') + path(`M${x - 26} ${y - 39}a8 8 0 0 1 16 0Z`, '#33231f') + circ(x - 28, y - 10, 10, INK) + circ(x - 28, y - 10, 4, '#d9d4c4') + circ(x + 28, y - 10, 10, INK) + circ(x + 28, y - 10, 4, '#d9d4c4'));
  lights.push(path(`M${x - 36} ${y - 34}l10-18h18v18Z`, '#ffe08a99') + circ(x - 45, y - 25, 4, '#ff5a4a') + circ(x + 47, y - 25, 5, '#fff4c4'));
}

/** 鐘と、番号のくじの箱。まわりの紙は、鳴らなかったくじ */
function kiroku(x: number, y: number) {
  put(line(`M${x - 62} ${y}l12-108h100l12 108`, '#8b5a34', 9) + line(`M${x - 60} ${y - 104}h120`, '#8b5a34', 10) + line(`M${x} ${y - 100}v12`, INK, 4) + path(`M${x - 28} ${y - 42}q4-46 28-46t28 46l6 8h-68Z`, '#ffe14d') + line(`M${x - 28} ${y - 42}q4-46 28-46t28 46l6 8h-68Z`, INK, 3) + circ(x, y - 28, 6, INK));
  put(rect(x - 30, y - 20, 60, 20, '#d9534a', 3) + words(x, y - 5, 'くじ', 14, '#fff') + rect(x - 60, y - 7, 18, 7, '#fff6e2') + rect(x + 42, y - 6, 16, 6, '#fff6e2') + rect(x + 48, y - 12, 14, 6, '#fff6e2'));
  lights.push(path(`M${x - 28} ${y - 42}q4-46 28-46t28 46l6 8h-68Z`, '#ffe08a66'));
}

/** 合唱のホール: 幕のあいた舞台に、3段の人と、手を上げたままのカメ */
function hall(x: number, y: number) {
  put(path(`M${x - 84} ${y}v-84Q${x} ${y - 158} ${x + 84} ${y - 84}V${y}Z`, '#4a2350') + line(`M${x - 84} ${y}v-84Q${x} ${y - 158} ${x + 84} ${y - 84}V${y}`, INK, 3) + path(`M${x - 66} ${y - 10}v-68Q${x} ${y - 132} ${x + 66} ${y - 78}v68Z`, '#ffecc2'));
  const robe = ['#f27d72', '#f6b73c', '#4fb0a5'];
  for (let row = 2; row >= 0; row--) for (let col = 0; col < 3; col++) for (const d of [-8, 8]) {
    const [px, py] = [x + (col - 1) * 38 + d, y - 24 - row * 22];
    put(path(`M${px - 8} ${py + 17}q0-13 8-13t8 13Z`, robe[col]!) + circ(px, py, 6.5, ['#f6c79b', '#ffd9b3', '#e9b083'][(col + row + (d > 0 ? 1 : 0)) % 3]!) + path(`M${px - 6.5} ${py - 1}a6.5 6.5 0 0 1 13 0Z`, ['#2b1a24', '#8b8791', '#6b3f2a'][(col * 2 + row + (d > 0 ? 1 : 0)) % 3]!) + circ(px, py + 3.200, 1.900, '#7d1f2d'));
  }
  put(path(`M${x - 66} ${y - 6}v-74q20 0 16 26-3 30-16 48ZM${x + 66} ${y - 6}v-74q-20 0-16 26 3 30 16 48Z`, '#a13a55') + rect(x - 84, y - 9, 168, 9, '#8a4b2a'));
  put(circ(x + 74, y - 17, 11, INK) + circ(x + 74, y - 32, 6, '#86a64c') + line(`M${x + 80} ${y - 22}l7-10`, '#86a64c', 5) + line(`M${x + 87} ${y - 32}l3-16`, '#ffffff', 2.500));
  lights.push(path(`M${x - 66} ${y - 10}v-68Q${x} ${y - 132} ${x + 66} ${y - 78}v68Z`, '#ffdf9a55') + circ(x, y - 104, 5, GLOW));
}

/** 写真館の幕の前: 三脚のカメラ、いすで寝ている人、走ってくる人。写るまで、だれも動かないはずだった */
function sankyaku(x: number, y: number) {
  put(line(`M${x + 2} ${y}v-112h82v112`, INK, 4) + path(`M${x - 2} ${y - 114}h90v96q-44 14-90 0Z`, '#ffb000') + path(`M${x - 2} ${y - 114}h90v12h-90Z`, '#f58a00') + line(`M${x + 16} ${y - 100}v82M${x + 43} ${y - 100}v86M${x + 70} ${y - 100}v82`, '#e79a16', 3));
  const man = (mx: number, coat: string, hair: string, tilt = 0) => path(`M${mx - 9} ${y}v-28q9-9 18 0v28Z`, coat) + line(`M${mx - 9} ${y}v-28q9-9 18 0v28`, INK, 2.200) + `<g transform="rotate(${tilt} ${mx} ${y - 30})">${circ(mx, y - 42, 11, INK) + circ(mx, y - 42, 9, '#ffd2a8') + path(`M${mx - 9.5} ${y - 43}a9.5 9.5 0 0 1 19 0Z`, hair)}${tilt ? line(`M${mx - 5} ${y - 40}h3.500M${mx + 2} ${y - 40}h3.500`, INK, 1.600) : circ(mx - 3, y - 40, 1.300, INK) + circ(mx + 4, y - 40, 1.300, INK)}</g>`;
  put(man(x + 28, '#5b7f5e', '#e9e4da', 24) + man(x + 62, '#2f9fd0', '#2b2330'));
  // 走ってくる、赤い服の人
  put(line(`M${x - 6} ${y - 24}l-13 11-9 10M${x - 6} ${y - 24}l10 12 3 11`, '#2d3560', 6) + line(`M${x - 14} ${y - 44}l-14 9M${x - 1} ${y - 42}l13-7`, '#f2452f', 5.500) + path(`M${x - 15} ${y - 24}l5-26h13l3 26Z`, '#f2452f') + circ(x - 2, y - 59, 10, INK) + circ(x - 2, y - 59, 8, '#ffd2a8') + path(`M${x - 11} ${y - 60}a9 9 0 0 1 18 0Z`, '#2b2330'));
  // カメラと三脚
  put(line(`M${x - 62} ${y - 48}l-18 48M${x - 62} ${y - 48}v48M${x - 62} ${y - 48}l18 48`, INK, 4) + rect(x - 82, y - 78, 40, 30, INK, 4) + rect(x - 72, y - 85, 16, 9, INK, 2) + circ(x - 56, y - 63, 10, '#6a6078') + circ(x - 58, y - 66, 3, '#ffffff') + circ(x - 76, y - 71, 3, '#f2452f'));
  lights.push(circ(x - 76, y - 71, 4, '#ff5a4a') + path(`M${x - 2} ${y - 102}h90v84q-44 14-90 0Z`, '#ffe08a55'));
}

/** 知らん顔の棚: 戸のない戸棚。だるまは片目だけ白く、もちには顔がある。上の2つの窓は、つぶった目 */
function shiranKao(x: number, y: number) {
  const WOOD = '#7a4a2c';
  put(rect(x - 62, y - 92, 124, 92, WOOD, 4) + rect(x - 54, y - 62, 108, 54, '#4d625c') + rect(x - 68, y - 98, 136, 9, '#5a3420', 3));
  put(line(`M${x - 40} ${y - 80}q13 10 26 0M${x + 14} ${y - 80}q13 10 26 0`, '#fffaf0', 4) + line(`M${x - 36} ${y - 74}l-3 6M${x - 27} ${y - 73}v7M${x - 18} ${y - 74}l3 6M${x + 18} ${y - 74}l-3 6M${x + 27} ${y - 73}v7M${x + 36} ${y - 74}l3 6`, '#fffaf0', 2.4));
  put(path(`M${x - 44} ${y - 8}q-12-20 0-36 14-12 28 0 12 16 0 36Z`, '#c42f28') + `<ellipse cx="${x - 30}" cy="${y - 34}" rx="13" ry="9" fill="#f0d3ad"/>` + circ(x - 35, y - 34, 3.4, INK) + circ(x - 25, y - 34, 3.6, '#ffffff'));
  put(rect(x - 2, y - 18, 20, 10, '#e2bd86') + `<ellipse cx="${x + 8}" cy="${y - 25}" rx="14" ry="8" fill="#fffaf0"/><ellipse cx="${x + 8}" cy="${y - 37}" rx="9" ry="6" fill="#fffaf0"/>` + circ(x + 3, y - 26, 1.8, INK) + circ(x + 12, y - 26, 2.4, INK) + circ(x + 8, y - 46, 4.5, '#f08a24'));
  put(rect(x + 30, y - 32, 13, 24, '#e2b98a', 2) + circ(x + 36.5, y - 38, 8.5, '#f0cfa2') + path(`M${x + 28} ${y - 39}a8.5 8.5 0 0 1 17 0l-5-3h-7Z`, INK) + line(`M${x + 30} ${y - 20}h13`, '#c42f28', 4));
  lights.push(rect(x - 54, y - 62, 108, 5, '#ffd45c'));
}

export function drawKujira() {
  land(shallows(-720, 2160, 'wide', 0, 560));
  whale();
  put(ladder(724) + ladder(1200));
  for (const [x, y, what] of FREE) EMPTY[what](x, y);
  const homes: readonly (readonly [string, number, number, (x: number, y: number) => void])[] = [
    ['page:zukan/umi/', 122, 456, umi], ['page:radio/hako/', 600, 196, otayori], ['page:zukan/musubi/', 600, 456, musubi], ['page:zukan/mikuro/', 1082, 196, mikuro],
    ['page:lab/kiroku/', 842, 196, kiroku],
    ['game:maigo-kakari', 362, 196, maigo], ['game:shiritori', 382, 456, shiritori], ['game:shikisha-kame', 842, 456, hall], ['game:self-timer', 1082, 456, sankyaku], ['art:me-wo-tsuburu', 1320, 456, shiranKao],
  ];
  for (const [ref, x, y, draw] of homes) {
    at(ref);
    draw(x, y);
  }
  at();
  // Everything for the right foot ends up here.
  const heap: readonly (readonly [number, number, number])[] = [
    [930, 456, 0], [952, 456, -14], [976, 456, 8], [998, 456, 0], [938, 440, 34], [962, 438, -8], [986, 440, 20], [950, 421, 10], [974, 420, -26], [962, 402, 6],
    [488, 456, 0], [506, 455, 40], [276, 196, -8], [292, 196, 12],
  ];
  put(heap.map(([x, y, t]) => boot(x, y, t)).join('') + boot(1168, 300, 70, 0.9) + boot(1420, 372, -40, 0.9));
  // Lamps on the ribs.
  for (const x of [482, 722, 962, 1186]) for (const y of [96, 262]) {
    put(line(`M${x} ${y - 14}v10`, INK, 2.5) + rect(x - 7, y - 5, 14, 18, '#fff1c0', 5));
    lights.push(circ(x, y + 4, 34, '#ffe08a44') + rect(x - 7, y - 5, 14, 18, GLOW, 5));
  }
  // Small fish go in and out of the mouth as they please, and what it breathes out goes up to the ship.
  const fish = (x: number, y: number, f: string) => path(`M${x - 12} ${y}q10-10 20 0q-10 10-20 0Z`, f) + path(`M${x + 6} ${y}l9-7v14Z`, f) + circ(x - 6, y - 1.500, 1.700, INK);
  put(fish(1412, 340, '#f7a63c') + fish(1378, 366, '#f7a63c') + fish(1400, 404, '#f7a63c') + fish(1262, 384, '#d8ecf4') + [[60, 330], [92, 316], [96, 344], [130, 330], [168, 318]].map(([x, y]) => fish(x!, y!, '#d8ecf4')).join(''));
  put([[1176, 8, 6], [1192, -8, 4], [1168, -14, 3], [240, 470, 5], [252, 448, 3.500], [226, 440, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#d5eef6" stroke-width="2.500"/>`).join(''));
}
