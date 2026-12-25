/**
 * 「この返事、冷たく見えない？」の、受けとる人の絵（SVG の文字列だけ。DOM は使わない）。
 * 読み手ごとに、人と場所と持ち物がちがう。気になる度合い（0〜3）で、顔と、電話の持ち方が変わる。
 * 0 ゆるんだ笑顔 / 1 手が止まる / 2 眉が寄って、読みなおす / 3 電話を下ろして、目をそらす。
 * 絵の中の色は、明るい表示でも暗い表示でも同じ。
 */
import type { Reader, Reading } from '../lib/kado';

type Level = Reading['overall'];

interface Look {
  wall: string;
  skin: string;
  shade: string;
  hair: string;
  cloth: string;
  sleeve: string;
  lip: string;
}

export const LOOKS: Record<Reader, Look> = {
  friend: { wall: '#7c3550', skin: '#f6c7a4', shade: '#e3a684', hair: '#2e1c1c', cloth: '#f1e6d2', sleeve: '#e2d3b8', lip: '#9c3b3b' },
  coworker: { wall: '#1d5862', skin: '#eab48e', shade: '#d29470', hair: '#17181d', cloth: '#e9eef2', sleeve: '#d3dce4', lip: '#8d3a34' },
  boss: { wall: '#34503a', skin: '#e9b797', shade: '#cf9775', hair: '#c9c9c6', cloth: '#343a4d', sleeve: '#2a2f40', lip: '#854039' },
  busy: { wall: '#8f4019', skin: '#f2bd96', shade: '#da9b74', hair: '#4a2a1c', cloth: '#2f6f8f', sleeve: '#265b76', lip: '#963c35' },
  down: { wall: '#292c52', skin: '#f0c3a6', shade: '#d7a088', hair: '#3a2c3f', cloth: '#8a8fc4', sleeve: '#7a7fb4', lip: '#8f4150' },
};

const INK = '#1c1418';

const path = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
const line = (d: string, width: number, color = INK) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rect = (x: number, y: number, w: number, h: number, r: number, fill: string, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${extra}/>`;
const circle = (cx: number, cy: number, r: number, fill: string, extra = '') =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${extra}/>`;
/** 端から端まで（横にはみ出す）の帯。 */
const band = (y: number, h: number, fill: string) => rect(-3000, y, 6600, h, 0, fill);

const HEAD = 'M190 224C190 146 236 108 300 108C364 108 410 146 410 224C410 262 402 296 384 324C362 358 332 376 300 376C268 376 238 358 216 324C198 296 190 262 190 224Z';

/* ---------- 顔 ---------- */

function eyes(level: Level, look: Look): string {
  if (level === 0) return line('M236 254Q255 234 274 254M326 254Q345 234 364 254', 9);
  // 目の開き方と、ひとみの向き
  const open = [0, 17, 13, 11][level]!;
  const dx = level === 3 ? -10 : 0;
  const dy = level === 3 ? 1 : 4;
  return [255, 345]
    .map((x) => {
      const white = path(`M${x - 22} 250Q${x} ${250 - open * 1.5} ${x + 22} 250Q${x} ${250 + open * 1.15} ${x - 22} 250Z`, '#fff');
      const iris = circle(x + dx, 250 + dy, level === 1 ? 10 : 9.5, INK) + circle(x + dx + 3.5, 246 + dy, 2.8, '#fff');
      const tilt = level === 3 ? (x < 300 ? 3 : -3) : 0;
      const lid = line(`M${x - 24} ${250 + tilt}Q${x} ${250 - open * 1.6} ${x + 24} ${250 - tilt}`, 7);
      const bag = level >= 2 ? line(`M${x - 13} ${250 + open + 8}Q${x} ${250 + open + 12} ${x + 13} ${250 + open + 8}`, 3.5, look.shade) : '';
      return white + iris + lid + bag;
    })
    .join('');
}

function brows(reader: Reader, level: Level): string {
  const color = reader === 'boss' ? '#77777a' : LOOKS[reader].hair;
  const w = reader === 'boss' ? 15 : 11;
  const stern = reader === 'boss' || reader === 'busy';
  const d = [
    'M230 214Q254 200 280 212M320 212Q346 200 370 214',
    'M230 220Q254 212 280 218M320 204Q346 184 372 204',
    stern ? 'M228 208Q256 210 283 228M317 228Q344 210 372 208' : 'M230 216Q256 212 282 221M318 221Q344 212 370 216',
    stern ? 'M228 210L282 232M318 232L372 210' : 'M229 228Q256 222 280 202M320 202Q344 222 371 228',
  ][level]!;
  const crease = level >= 2 && (level === 2 || stern) ? line('M293 214L296 232M308 214L305 232', 4, LOOKS[reader].shade) : '';
  return line(d, w, color) + crease;
}

function mouth(level: Level, look: Look): string {
  if (level === 0) {
    return path('M262 318Q300 326 338 318Q330 354 300 354Q270 354 262 318Z', look.lip) + path('M270 322Q300 328 330 322L327 331Q300 336 273 331Z', '#fff');
  }
  if (level === 1) return line('M280 334Q296 330 316 334', 8, look.lip) + line('M322 330L325 327', 5, look.lip);
  if (level === 2) return line('M272 340Q286 328 300 332Q316 328 330 342', 9, look.lip);
  return line('M272 344Q298 320 326 340', 9, look.lip) + line('M288 356Q300 352 312 356', 4, look.shade);
}

function nose(look: Look): string {
  return path('M298 250C300 272 314 286 316 296C318 306 306 308 292 306C286 305 286 299 292 299C298 299 302 298 300 290C297 280 296 266 298 250Z', look.shade);
}

/* ---------- 髪とかぶりもの ---------- */

function hairBack(reader: Reader): string {
  const c = LOOKS[reader].hair;
  if (reader === 'friend') return path('M300 82C206 82 162 148 166 240C170 310 156 356 140 382C180 402 232 396 250 372L350 372C368 396 420 402 460 382C444 356 430 310 434 240C438 148 394 82 300 82Z', c);
  if (reader === 'busy') return circle(352, 96, 50, c) + path('M300 94C222 94 178 150 180 232L188 290L214 272L386 272L412 290L420 232C422 150 378 94 300 94Z', c);
  if (reader === 'down') {
    // ふとんを頭からかぶる
    return path('M300 46C170 46 122 142 126 262C130 360 98 424 40 600L560 600C502 424 470 360 474 262C478 142 430 46 300 46Z', '#e8b64c') + path('M300 76C200 76 164 152 166 250C168 332 152 384 128 440L472 440C448 384 432 332 434 250C436 152 400 76 300 76Z', '#b9842c');
  }
  return '';
}

function hairFront(reader: Reader): string {
  const c = LOOKS[reader].hair;
  switch (reader) {
    case 'friend':
      return path('M188 250C178 148 224 92 300 92C376 92 422 148 412 250C402 218 392 192 374 170C340 196 272 208 214 198C204 214 194 230 188 250Z', c);
    case 'coworker':
      return path('M188 240C172 168 190 114 240 100C248 76 292 70 312 86C352 70 408 100 414 142C428 166 420 208 410 244C402 214 394 188 380 170C356 182 330 180 314 164C290 188 246 196 214 182C200 196 194 216 188 240Z', c);
    case 'boss':
      return (
        path('M190 236C176 196 180 150 206 132C204 160 206 186 214 204C202 210 194 220 190 236Z', c) +
        path('M410 236C424 196 420 150 394 132C396 160 394 186 386 204C398 210 406 220 410 236Z', c) +
        path('M206 150C220 104 270 92 318 100C362 106 392 124 398 154C352 128 300 132 262 146C240 154 220 154 206 150Z', c)
      );
    case 'busy':
      return path('M188 234C184 144 232 100 300 100C368 100 416 144 412 234C402 196 388 172 366 160C322 166 264 160 234 150C210 170 196 196 188 234Z', c) + path('M194 168C232 120 368 120 406 168L400 148C368 98 232 98 200 148Z', '#f3c13a');
    case 'down':
      return (
        path('M190 262C180 164 224 110 302 110C380 110 420 164 410 262C404 220 390 190 368 172C366 208 350 234 324 244C338 214 336 192 322 176C290 196 240 196 218 188C204 208 194 232 190 262Z', c) +
        line('M300 112C292 90 304 76 322 80', 7, c) +
        path('M300 46C170 46 122 142 126 262C128 320 122 352 108 392C150 372 182 318 184 262C186 154 226 90 300 90C374 90 414 154 416 262C418 318 450 372 492 392C478 352 472 320 474 262C478 142 430 46 300 46Z', '#f2c65e')
      );
  }
}

/** 頭ひとつぶん（首から上）。`lit` は電話の光を当てるか。 */
function head(reader: Reader, level: Level, lit: boolean): string {
  const look = LOOKS[reader];
  const ears = [192, 408].map((x) => circle(x, 260, 24, look.skin) + circle(x, 260, 10, look.shade)).join('');
  const side = path('M366 130C396 152 410 184 410 224C410 262 402 296 384 324C364 354 340 372 312 376C356 336 376 290 376 236C378 196 376 160 366 130Z', look.shade, ' opacity=".55"');
  // 電話の光は、あごと鼻の下に細く当たる
  const glow = lit
    ? `<g opacity="${level === 3 ? 0.3 : 0.85}">${line('M246 353Q270 372 300 372Q330 372 354 353', 5, '#c4e8ff')}${line('M291 307Q300 311 309 307', 3.5, '#c4e8ff')}</g>`
    : '';
  const cheeks = level === 0 ? [232, 368].map((x) => `<ellipse cx="${x}" cy="296" rx="21" ry="12" fill="#e9746c" opacity=".45"/>`).join('') : '';
  const glasses =
    reader === 'boss'
      ? `<g fill="none" stroke="#1c1418" stroke-width="6">${rect(221, 232, 68, 44, 16, 'none')}${rect(311, 232, 68, 44, 16, 'none')}</g>` + line('M289 248Q300 242 311 248M221 248L196 244M379 248L404 244', 6)
      : '';
  const stubble = reader === 'boss' ? line('M268 368Q300 376 332 368', 4, look.shade) : '';
  return ears + path(HEAD, look.skin) + side + glow + cheeks + eyes(level, look) + nose(look) + mouth(level, look) + stubble + brows(reader, level) + glasses + hairFront(reader);
}

/* ---------- 体と手と電話 ---------- */

function torso(reader: Reader): string {
  const look = LOOKS[reader];
  const neck = path('M262 330L338 330L342 420Q300 446 258 420Z', look.skin) + path('M262 352Q300 394 338 352L338 370Q300 408 262 370Z', look.shade);
  const body = path('M300 424C250 424 226 402 214 406C156 418 120 452 110 520L96 640L504 640L490 520C480 452 444 418 386 406C374 402 350 424 300 424Z', look.cloth);
  let wear = '';
  if (reader === 'boss') {
    wear =
      path('M250 406L300 540L350 406L338 396L300 428L262 396Z', '#f4f4f1') +
      path('M288 428L312 428L306 446L320 540L300 566L280 540L294 446Z', '#a2332f') +
      path('M250 406L300 548L262 540L226 414Z', '#424a61') +
      path('M350 406L300 548L338 540L374 414Z', '#424a61');
  } else if (reader === 'coworker') {
    wear = path('M262 396L300 432L272 456L244 408Z', '#fff') + path('M338 396L300 432L328 456L356 408Z', '#fff') + line('M250 420Q262 500 290 540', 8, '#2f6fb0') + line('M350 420Q338 500 310 540', 8, '#2f6fb0') + rect(276, 534, 48, 62, 7, '#fff') + rect(284, 546, 32, 8, 3, '#2f6fb0');
  } else if (reader === 'busy') {
    wear = path('M228 470L372 470L396 640L204 640Z', '#f6efdd') + line('M232 472L252 410M368 472L348 410', 12, '#f6efdd') + rect(258, 516, 84, 46, 12, '#e6dac0');
  } else if (reader === 'friend') {
    wear = line('M258 408Q300 446 342 408', 14, look.sleeve);
  } else {
    wear = line('M260 406Q300 440 340 406', 12, look.sleeve);
  }
  return neck + body + wear;
}

/** 持っている電話（こちらには背が見える）。指が背中にまわる。dir 1 は右手、-1 は左手。 */
function phone(reader: Reader, x: number, y: number, turn: number, dir: 1 | -1): string {
  const look = LOOKS[reader];
  const fingers = [0, 1, 2, 3]
    .map((i) => {
      const w = [70, 76, 72, 56][i]!;
      const top = 70 + i * 25;
      return rect(58 - w, top, w, 23, 11.5, look.skin) + line(`M${60 - w} ${top + 23}L44 ${top + 23}`, 2.5, look.shade);
    })
    .join('');
  const body = rect(-52, 0, 104, 184, 18, '#1a1c22') + rect(-52, 0, 104, 184, 18, 'none', ' stroke="#4a4f5e" stroke-width="4"') + rect(-40, 12, 40, 44, 12, '#343845') + circle(-28, 25, 8, '#0b0c10') + circle(-12, 43, 8, '#0b0c10');
  const palm = path('M40 66C74 66 90 92 90 126C90 172 70 202 36 212L2 180Z', look.skin);
  const thumb = path('M-48 126C-68 112 -78 122 -74 140C-70 164 -58 184 -40 194L-28 168Z', look.skin);
  return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${dir} 1)">${thumb}${body}${palm}${fingers}</g>`;
}

const arm = (d: string, color: string) => line(d, 76, color);
const cuff = (x: number, y: number) => circle(x, y, 40, '#000', ' opacity=".14"');

/** 電話の場所と傾き。2 は近づけて読みなおし、3 はひざまで下ろす。 */
const PHONE: Record<Level, [x: number, y: number, turn: number]> = {
  0: [300, 440, -5],
  1: [300, 436, -2],
  2: [300, 402, 3],
  3: [334, 476, 28],
};

function hands(reader: Reader, level: Level): string {
  const look = LOOKS[reader];
  const [x, y, turn] = PHONE[level];
  if (reader === 'busy') {
    // 片手はなべ、片手は電話
    const px = x + 70;
    const ladle = line('M126 372L168 506', 15, '#d8dbe0') + circle(170, 512, 20, '#d8dbe0');
    return (
      arm(`M160 470Q92 560 146 470`, look.sleeve) +
      ladle +
      circle(136, 420, 33, look.skin) +
      line('M112 410Q132 424 158 412M114 428Q134 440 156 430', 3.5, look.shade) +
      arm(`M440 476Q520 620 ${px + 62} ${y + 190}`, look.sleeve) +
      cuff(px + 62, y + 190) +
      phone(reader, px, y, turn + 4, 1)
    );
  }
  const one = arm(`M434 480Q500 640 ${x + 62} ${y + 188}`, look.sleeve) + cuff(x + 62, y + 188);
  const other = level === 3 ? arm('M172 484Q140 600 236 586', look.sleeve) : arm(`M170 484Q112 640 ${x - 62} ${y + 196}`, look.sleeve) + circle(x - 56, y + 186, 32, look.skin);
  return other + one + phone(reader, x, y, turn, 1);
}

/* ---------- 場所 ---------- */

function behind(reader: Reader): string {
  switch (reader) {
    case 'friend':
      return (
        rect(-3000, 388, 6600, 300, 0, '#cd6a5b') +
        rect(34, 330, 250, 190, 70, '#e0806c') +
        rect(318, 342, 252, 190, 70, '#d97563') +
        `<g transform="rotate(-13 92 420)">${rect(22, 352, 138, 138, 34, '#f3c13a')}${line('M62 392L120 450M120 392L62 450', 7, '#c8911f')}</g>`
      );
    case 'coworker': {
      // 電車の窓とつり革
      const win = (x: number) => rect(x, 92, 420, 270, 40, '#c4e3e6') + path(`M${x} 300L${x + 60} 262L${x + 110} 262L${x + 110} 238L${x + 170} 238L${x + 170} 282L${x + 250} 282L${x + 250} 224L${x + 300} 224L${x + 300} 270L${x + 420} 270L${x + 420} 322Q${x + 420} 362 ${x + 380} 362L${x + 40} 362Q${x} 362 ${x} 322Z`, '#6fa9ae');
      const strap = (x: number) => line(`M${x} 30L${x} 102`, 10, '#e8e2d0') + `<circle cx="${x}" cy="128" r="27" fill="none" stroke="#e8e2d0" stroke-width="13"/>`;
      return band(30, 14, '#d9dee0') + [-830, -370, 90, 550, 1010].map(win).join('') + [-240, 56, 544, 840].map(strap).join('') + rect(-3000, 420, 6600, 260, 0, '#c6533c') + rect(-3000, 420, 6600, 18, 0, '#e2765c');
    }
    case 'boss':
      return (
        // 棚のファイルと電気スタンド
        band(196, 16, '#8a5a36') +
        [0, 34, 68, 112].map((d, i) => rect(466 + d, 104 + (i % 2) * 8, 30, 92 - (i % 2) * 8, 4, ['#d9d2bd', '#a2332f', '#d9d2bd', '#e0a83a'][i]!)).join('') +
        rect(150, 344, 300, 320, 90, '#1f2b22') +
        line('M62 520L40 372L104 306', 13, '#1c1418') +
        path('M84 262L164 318L108 364Q62 330 84 262Z', '#e0a83a') +
        circle(136, 342, 20, '#fff4c4')
      );
    case 'busy':
      return (
        // タイルと、かかった道具
        [180, 256, 332, 408, 484].map((y) => band(y, 5, '#a9552a')).join('') +
        Array.from({ length: 26 }, (_, i) => rect(-800 + i * 86, 180, 5, 420, 0, '#a9552a')).join('') +
        band(116, 12, '#3a2418') +
        line('M492 128L492 198', 9, '#e9e3d4') + circle(492, 222, 28, '#e9e3d4') +
        line('M548 128L548 188', 9, '#e9e3d4') + rect(528, 186, 40, 62, 8, '#e9e3d4') +
        circle(70, 168, 46, '#2b1a12') + circle(70, 168, 31, '#4b3122') + line('M70 122L70 128', 10, '#2b1a12')
      );
    case 'down':
      return (
        // 夜の窓
        rect(424, 60, 150, 190, 12, '#10122b') +
        rect(424, 60, 150, 190, 12, 'none', ' stroke="#8b8fb8" stroke-width="10"') +
        line('M499 60L499 250M424 156L574 156', 8, '#8b8fb8') +
        circle(538, 108, 25, '#f6e7a6') + circle(548, 100, 21, '#10122b') +
        [[450, 92], [466, 196], [528, 214]].map(([x, y]) => circle(x!, y!, 4, '#f6e7a6')).join('') +
        rect(-3000, 400, 6600, 260, 0, '#4a4e83')
      );
  }
}

/** いちばん手前。体の下の切れ目をかくして、端から端まで続く。 */
function front(reader: Reader): string {
  switch (reader) {
    case 'friend':
      return (
        band(562, 80, '#b6524a') + band(562, 12, '#e0806c') +
        rect(474, 492, 68, 76, 14, '#3f8f8a') + `<path d="M540 510Q576 512 570 534Q564 552 538 548" fill="none" stroke="#3f8f8a" stroke-width="11"/>` + line('M496 476Q486 460 498 446M522 478Q512 462 524 448', 6, '#f6d9d2')
      );
    case 'coworker':
      return band(562, 80, '#a8402e') + band(562, 12, '#e2765c') + rect(30, 496, 130, 110, 20, '#2c2f3a') + line('M62 498Q64 462 96 462Q128 462 130 498', 11, '#2c2f3a') + rect(78, 520, 34, 14, 5, '#e0a83a');
    case 'boss':
      return (
        band(548, 26, '#a56c40') + band(574, 80, '#7c4c2c') +
        rect(430, 530, 130, 18, 3, '#f4f4f1') + rect(440, 514, 118, 16, 3, '#dcd8c8') + rect(434, 498, 124, 16, 3, '#f4f4f1') +
        rect(96, 512, 46, 40, 10, '#e9e3d4') + line('M40 540L96 540', 12, '#1c1418')
      );
    case 'busy':
      return (
        band(556, 24, '#e9e3d4') + band(580, 80, '#5a3522') +
        rect(92, 494, 158, 68, 18, '#c0392f') + rect(82, 488, 178, 18, 9, '#d8584c') + rect(58, 508, 40, 18, 9, '#2b1a12') +
        line('M112 462Q94 434 114 408Q132 382 116 356M226 466Q208 440 228 414Q244 392 232 372', 11, '#f6dcc8')
      );
    case 'down':
      return (
        path('M-3000 660L-3000 556L40 556Q170 522 300 558Q440 590 560 540L3600 540L3600 660Z', '#e8b64c') +
        line('M60 582Q170 560 260 590M384 590Q470 588 540 566', 8, '#b9842c') +
        rect(478, 508, 84, 40, 14, '#f4f4f1') + path('M498 510Q490 478 508 472Q522 488 540 474Q552 492 540 510Z', '#fff')
      );
  }
}

/** 場面の人。 */
export function sceneSvg(reader: Reader, level: Level): string {
  // 頭の向き: 0 は少しかしげ、2 は画面に寄る、3 は電話からそむける
  const pose = ['rotate(-4 300 380)', 'rotate(2 300 380)', 'translate(0 10) rotate(4 300 380)', 'translate(-12 12) rotate(-11 300 380)'][level]!;
  const mark =
    level === 1
      ? line('M446 150L470 126M456 186L490 178', 9, '#fff')
      : level === 2
        ? line('M444 140L468 120M456 176L490 168M444 210L474 220', 9, '#fff')
        : '';
  return (
    behind(reader) +
    `<g transform="${pose}">${hairBack(reader)}</g>` +
    torso(reader) +
    `<g transform="${pose}">${head(reader, level, true)}</g>` +
    mark +
    hands(reader, level) +
    front(reader)
  );
}

/** 読み手をえらぶ丸の中の、小さな顔。 */
export function portraitSvg(reader: Reader, level: Level): string {
  const view = reader === 'down' ? '128 62 344 344' : '146 70 308 308';
  return `<svg viewBox="${view}" aria-hidden="true">${rect(0, 0, 600, 600, 0, LOOKS[reader].wall)}${hairBack(reader)}${torso(reader)}${head(reader, level, false)}</svg>`;
}
