/*
 * 「凧あげ」の絵。ポスターと同じ、冬の空と、赤と白の凧と、墨と、雪の田んぼの米つぶほどの人。
 * 白いすじは右へ吹く風、青いすじは左へ吹く風。
 */
import { INK } from './brush.js';
import { BOX, windAt } from './logic.js';

export const RED = '#d8321f';
export const PAPER = '#fbf7ec';
export const SNOW = '#fbfdfb';
export const DEEP = '#2b7fae';
export const SHADE = '#8fbfd4';
/** ポスターの「凧」と同じ筆の字（Yuji Syuku を、使う字だけに切ったもの。scripts/game-letters.mjs）。 */
export const FUDE = '"Fude","Yuji Syuku","Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';
export const SANS = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Noto Sans CJK JP","Yu Gothic UI",Meiryo,sans-serif';
/** ポスターの凧の「凧」（Yuji Syuku の字の形。1文字は 1000 の大きさ）。 */
const TAKO = 'M998 10Q987 28 969 38Q951 47 930 53Q909 59 887 68Q849 60 819 43Q789 25 767 0Q729 -44 710 -105Q691 -167 685 -236Q679 -305 679 -370Q666 -367 666 -357Q666 -348 668 -340Q669 -334 669 -332Q669 -326 665 -319Q660 -313 659 -305Q658 -296 659 -285Q659 -274 659 -262Q660 -249 661 -235Q661 -222 659 -209Q655 -172 639 -139Q623 -107 595 -100Q576 -96 564 -105Q552 -114 540 -128Q532 -137 522 -146Q512 -156 498 -161Q494 -109 491 -51Q488 6 484 51Q469 61 459 60Q448 59 440 51Q427 37 421 13Q415 -12 410 -31Q409 -36 413 -37Q417 -38 421 -38Q427 -130 428 -224Q429 -319 421 -408Q413 -408 407 -405Q401 -403 395 -401Q387 -397 378 -394Q369 -392 357 -394Q354 -392 355 -388Q356 -385 358 -382Q360 -378 360 -377Q352 -337 351 -292Q350 -248 350 -204Q350 -196 350 -188Q350 -180 350 -172Q350 -169 351 -165Q351 -161 352 -157Q353 -147 353 -137Q353 -127 343 -120Q322 -125 310 -139Q297 -153 287 -170Q277 -187 263 -199Q264 -201 265 -204Q267 -208 270 -211Q272 -215 279 -213Q284 -240 286 -264Q288 -289 288 -317Q288 -345 286 -384Q281 -394 272 -406Q263 -418 263 -418Q258 -338 247 -265Q235 -192 216 -127Q212 -115 206 -99Q200 -84 189 -79Q183 -2 133 46Q117 46 105 53Q93 59 83 59Q71 50 60 53Q49 56 49 56Q57 45 65 27Q72 9 91 -1Q99 -23 105 -37Q110 -51 125 -66Q124 -68 125 -73Q126 -80 122 -83Q130 -96 137 -121Q144 -147 152 -175Q156 -190 161 -204Q166 -219 169 -233Q178 -277 183 -327Q188 -378 189 -426Q190 -475 185 -510Q184 -516 183 -522Q181 -528 179 -533Q175 -542 173 -551Q171 -561 172 -572Q153 -586 134 -604Q114 -622 91 -640Q94 -646 94 -651Q94 -656 93 -660Q92 -664 92 -668Q91 -672 95 -675Q106 -683 123 -683Q140 -684 148 -681Q161 -695 187 -700Q212 -706 242 -707Q272 -708 301 -708Q318 -708 333 -708Q348 -708 360 -709Q368 -718 384 -720Q400 -722 407 -716Q412 -718 428 -721Q444 -724 466 -726Q487 -729 505 -729Q538 -730 570 -733Q602 -736 609 -736Q614 -736 613 -732Q612 -729 612 -729Q613 -729 619 -732Q625 -735 633 -737Q640 -739 642 -729Q655 -731 668 -733Q680 -736 692 -739Q722 -745 751 -748Q779 -752 810 -740L810 -729Q830 -729 854 -718Q877 -707 887 -688Q883 -681 883 -674Q883 -667 884 -660Q885 -653 885 -645Q885 -638 881 -630Q870 -630 867 -623Q837 -632 818 -623Q798 -614 786 -594Q773 -572 767 -540Q761 -508 760 -475Q758 -442 756 -415Q755 -405 755 -395Q754 -386 753 -376Q750 -338 749 -301Q748 -264 753 -230Q754 -221 757 -212Q760 -203 762 -194Q767 -180 770 -167Q773 -154 770 -141Q788 -112 809 -85Q830 -58 864 -45Q869 -44 873 -49Q874 -51 877 -52Q879 -54 884 -52Q895 -72 895 -99Q895 -127 892 -158Q890 -186 889 -213Q887 -240 887 -240Q899 -217 904 -185Q908 -154 921 -131Q942 -126 952 -107Q961 -89 971 -72Q974 -69 975 -72Q975 -76 975 -76Q985 -48 989 -30Q993 -13 998 10ZM696 -678Q573 -683 464 -670Q355 -657 246 -640Q245 -629 248 -623Q251 -617 255 -611Q257 -608 260 -604Q262 -601 263 -596Q259 -580 257 -554Q254 -528 256 -500Q257 -473 263 -452Q283 -460 303 -461Q323 -462 343 -461Q361 -461 379 -461Q397 -462 417 -466Q417 -504 414 -530Q410 -556 405 -582Q402 -596 400 -611Q397 -626 394 -644Q403 -651 412 -650Q420 -649 428 -646Q433 -645 439 -643Q445 -642 451 -644Q460 -623 477 -608Q493 -594 501 -575L498 -555Q499 -554 503 -554Q508 -554 508 -551Q508 -546 504 -543Q499 -540 498 -534Q497 -528 498 -521Q498 -515 500 -507Q501 -499 502 -490Q503 -482 501 -473Q521 -464 534 -471Q546 -479 557 -488Q560 -491 562 -493Q600 -494 627 -484Q654 -475 679 -462Q681 -521 685 -573Q689 -625 696 -678ZM578 -274Q574 -284 574 -299Q574 -314 574 -331Q575 -357 573 -381Q571 -406 558 -418Q550 -416 544 -416Q537 -416 532 -417Q523 -417 516 -417Q508 -417 498 -411Q495 -370 495 -318Q495 -267 491 -209Q511 -201 528 -203Q545 -205 562 -209Q573 -223 572 -241Q571 -260 578 -274Z';
let tako = null;

export function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}
const wob = (i, k = 1) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/* ---- 空 ---- */
const SKY = [[0, '#4fa6cf'], [0.42, '#a5d5ea'], [0.86, '#e2f1f2']];
/** z: はけ目の大きさ */
export function sky(c, w, h, bottom, z = 1) {
  const g = c.createLinearGradient(0, 0, 0, bottom);
  for (const [t, color] of SKY) g.addColorStop(t, color);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // ポスターと同じ、少しかたむいたはけ目
  c.save();
  c.fillStyle = '#ffffff';
  c.translate(w / 2, h / 2);
  c.rotate(-0.06);
  const many = Math.round(clampTo((w * bottom) / (z * z * 1500), 60, 420));
  for (let i = 0; i < many; i++) {
    const u = wob(i, 21);
    const x = (wob(i, 23) - 0.5) * w * 1.3;
    const y = u * (bottom + 40 * z) - h / 2 - 20 * z;
    const len = (30 + wob(i, 25) ** 2 * 260) * z;
    const wide = (0.4 + wob(i, 27) ** 3 * 3) * z;
    c.globalAlpha = (0.12 + wob(i, 29) * 0.42) * (0.55 + u * 0.45);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + len / 2, y - wide, x + len, y);
    c.quadraticCurveTo(x + len / 2, y + wide, x, y);
    c.fill();
  }
  c.restore();
}
const clampTo = (v, a, b) => Math.max(a, Math.min(b, v));
/** 横につながる、はけ目。 */
let combs = null;
const COMB = { w: 900, h: 256 };
export function comb() {
  if (combs) return combs;
  combs = ['#ffffff', DEEP].map((color, n) => {
    const cv = canvasOf(COMB.w, COMB.h);
    const c = cv.getContext('2d');
    c.fillStyle = color;
    for (let i = 0; i < 620; i++) {
      const x = wob(i, n + 2) * COMB.w;
      const y = wob(i, n + 9) * COMB.h;
      const len = 30 + wob(i, n + 4) ** 2 * 260;
      const wide = 0.5 + wob(i, n + 6) ** 3 * 3.4;
      c.globalAlpha = 0.16 + wob(i, n + 7) * 0.5;
      for (const q of [0, -COMB.w]) {
        c.beginPath();
        c.moveTo(x + q, y);
        c.quadraticCurveTo(x + q + len / 2, y - wide, x + q + len, y);
        c.quadraticCurveTo(x + q + len / 2, y + wide, x + q, y);
        c.fill();
      }
    }
    return cv;
  });
  return combs;
}
export const STEP = 10;
/** 風のうつる帯（1字ごとに1回だけかく）。空の高さ BOX の、上に hi、下に lo だけ続く。 */
export function bands(wind, hi, lo) {
  const n = Math.max(2, Math.ceil((hi + BOX + lo) / 2));
  const cv = canvasOf(1, n);
  const c = cv.getContext('2d');
  for (let i = 0; i < n; i++) {
    const u = windAt(wind, BOX + hi - i * 2 - 1);
    c.fillStyle = u > 0 ? '#ffffff' : '#2f8cbd';
    c.globalAlpha = Math.min(1, Math.abs(u) / 86) * (u > 0 ? 0.62 : 0.6);
    c.fillRect(0, i, 1, 1);
  }
  return cv;
}
/**
 * 動く風。v: 画面（s, oy, hi, lo, w）、go: 高さごとに流れた長さ（上から STEP ごと）、a: 濃さ。
 * 高さごとの帯に切って、それぞれの速さでずらす。すじは横向きなので、切れ目は見えない。
 */
export function wind(c, v, w, band, go, a, t) {
  if (a <= 0.01) return;
  const top = v.oy - v.hi * v.s;
  c.save();
  c.globalAlpha = a;
  c.drawImage(band, 0, 0, 1, band.height, 0, top, v.w, (v.hi + BOX + v.lo) * v.s);
  const [white, blue] = comb();
  const z = Math.max(0.6, v.s * 0.9);
  const rows = Math.min(go.length, Math.ceil((v.hi + BOX + v.lo) / STEP));
  for (let i = 0; i < rows; i++) {
    const u = windAt(w, BOX + v.hi - (i + 0.5) * STEP);
    c.globalAlpha = a * Math.min(1, 0.12 + Math.abs(u) / 62);
    const sy = (i * STEP * 0.9) % (COMB.h - STEP);
    const off = ((((go[i] * v.s) / z + i * 137) % COMB.w) + COMB.w) % COMB.w;
    for (let x = off * z - COMB.w * z; x < v.w; x += COMB.w * z) c.drawImage(u >= 0 ? white : blue, 0, sy, COMB.w, STEP, x, top + i * STEP * v.s, COMB.w * z, STEP * v.s + 0.6);
  }
  // 矢じりのついた、風のすじ
  const span = v.w / v.s + 160;
  for (const q of streaks(w)) {
    const u = windAt(w, q.y);
    const x = ((((q.x + go[Math.min(rows - 1, Math.floor((BOX + v.hi - q.y) / STEP))]) % span) + span) % span) - 80;
    c.globalAlpha = a * Math.min(1, Math.abs(u) / 34);
    dart(c, x * v.s, v.oy + (BOX - q.y) * v.s, (30 + Math.abs(u) * 0.72) * v.s, u > 0 ? 1 : -1, v.s * (1.7 + Math.abs(u) / 48), u > 0 ? '#ffffff' : '#17587f', Math.sin(t * 1.7 + q.x) * v.s * 1.5);
  }
  c.restore();
}
const memo = new WeakMap();
function streaks(w) {
  if (memo.has(w)) return memo.get(w);
  const out = [];
  let from = 0;
  const sign = (y) => (windAt(w, y) > 12 ? 1 : windAt(w, y) < -12 ? -1 : 0);
  for (let y = 0; y <= BOX; y += 2) {
    if (y < BOX && sign(y + 2) === sign(from + 1)) continue;
    const tall = y - from;
    if (sign(from + 1) && tall > 9) {
      const n = Math.max(1, Math.round(tall / 40));
      for (let k = 0; k < n; k++) for (let m = 0; m < 3; m++) out.push({ y: from + (tall * (k + 0.5)) / n, x: 60 + m * 170 + k * 97 + out.length * 31 });
    }
    from = y + 2;
  }
  memo.set(w, out);
  return out;
}
/** 風のすじ: うしろは細く、前へ太く、頭は矢じり。 */
export function dart(c, x, y, len, dir, wide, color, lift = 0) {
  const head = wide * 3.6;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x + dir * head, y);
  c.lineTo(x - dir * head * 0.7, y - head * 0.92);
  c.lineTo(x - dir * head * 0.25, y - wide * 0.55);
  c.quadraticCurveTo(x - dir * len * 0.5, y - wide * 0.4 + lift, x - dir * len, y + lift);
  c.quadraticCurveTo(x - dir * len * 0.5, y + wide * 0.6 + lift, x - dir * head * 0.25, y + wide * 0.55);
  c.lineTo(x - dir * head * 0.7, y + head * 0.92);
  c.closePath();
  c.fill();
}

/* ---- 雪の田んぼ ---- */
export function ground(c, w, h, y, s) {
  c.fillStyle = SNOW;
  c.beginPath();
  c.moveTo(0, y + 8 * s);
  c.quadraticCurveTo(w / 2, y - 9 * s, w, y + 3 * s);
  c.lineTo(w, h);
  c.lineTo(0, h);
  c.fill();
  // 切り株の列と、雪のくぼみ
  c.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const u = wob(i, 3);
    const py = y + (14 + u * u * Math.max(40, (h - y) / s)) * s;
    const near = 0.5 + u * 0.9;
    const px = wob(i, 5) * w;
    c.fillStyle = '#d5e8ef';
    c.beginPath();
    c.ellipse(px, py, 7 * near * s, 1.5 * near * s, 0, 0, 7);
    c.fill();
    if (i % 4) continue;
    c.strokeStyle = '#a58a5c';
    c.lineWidth = 1.1 * near * s;
    c.beginPath();
    for (const q of [-1.6, 0, 1.7]) {
      c.moveTo(px + q * near * s, py);
      c.lineTo(px + (q * 1.7 + wob(i, q + 8)) * near * s, py - 5.5 * near * s);
    }
    c.stroke();
  }
}

/* ---- 凧 ---- */
/** 下のまんなか（しっぽの付け根）が (0, 0)。w は幅。 */
export function kite(c, x, y, w, tilt, { shade = true, ghost = false } = {}) {
  tako ??= new Path2D(TAKO);
  const k = w / 300;
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(k, k);
  c.translate(0, -196);
  if (ghost) c.globalAlpha *= 0.55;
  if (shade) {
    c.fillStyle = 'rgba(28,26,28,0.14)';
    c.fillRect(-134, -176, 300, 392);
  }
  c.fillStyle = PAPER;
  c.fillRect(-150, -196, 300, 392);
  c.fillStyle = RED;
  c.fillRect(-150, -196, 300, 74);
  c.fillRect(-150, 158, 300, 38);
  c.fillStyle = INK;
  c.save();
  c.translate(-138, 122);
  c.scale(0.272, 0.272);
  c.fill(tako);
  c.restore();
  c.strokeStyle = INK;
  c.lineWidth = Math.max(8, 1.6 / k);
  c.strokeRect(-150, -196, 300, 392);
  c.restore();
}
/** 手から凧までの糸。 */
export function line(c, x0, y0, x1, y1, s, pull) {
  c.strokeStyle = 'rgba(28,26,28,0.72)';
  c.lineWidth = Math.max(1, 0.9 * s);
  c.beginPath();
  c.moveTo(x0, y0);
  const sag = (1 - pull) * 26 * s;
  c.quadraticCurveTo((x0 + x1) / 2 + sag * 0.6, (y0 + y1) / 2 + sag, x1, y1);
  c.stroke();
}

/* ---- 人（うしろから見た、米つぶの人） ---- */
const bar = (c, x0, y0, x1, y1, wide, color) => {
  c.strokeStyle = color;
  c.lineWidth = wide;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();
};
/** look: coat 服の色、hat 帽子の色、small 小さい子、stick つえ。arms: [左の角度, 右の角度]（0 は下、3.1 は上） */
export function person(c, x, y, s, { coat = RED, hat = null, hair = INK, stick = false, skirt = false } = {}, { arms = [0.3, 0.3], hop = 0, lean = 0, fall = 0 } = {}) {
  c.save();
  c.translate(x, y);
  c.lineCap = 'butt';
  c.strokeStyle = SHADE;
  c.lineWidth = 3.4 * s;
  c.beginPath();
  c.moveTo(3 * s, 0.6 * s);
  c.lineTo((26 - hop * 0.5) * s, 7 * s);
  c.stroke();
  c.translate(0, -hop * s);
  c.rotate(lean + fall * 1.5);
  c.scale(s, s);
  c.fillStyle = INK;
  if (skirt) {
    c.fillStyle = coat;
    c.beginPath();
    c.moveTo(-5, -14);
    c.lineTo(5, -14);
    c.lineTo(7.4, -2);
    c.lineTo(-7.4, -2);
    c.fill();
    c.fillStyle = INK;
    c.fillRect(-4, -3, 3, 3);
    c.fillRect(1, -3, 3, 3);
  } else {
    const kick = hop > 1 ? 0.35 : 0;
    for (const q of [-1, 1]) {
      c.save();
      c.translate(q * 2.8, -11);
      c.rotate(-q * kick);
      c.fillRect(-1.9, 0, 3.8, 11);
      c.restore();
    }
  }
  c.fillStyle = coat;
  c.beginPath();
  c.roundRect(-5.4, -24, 10.8, 14, 1.6);
  c.fill();
  for (const [i, q] of [-1, 1].entries()) {
    const a = arms[i];
    const hx = q * (4.6 + Math.sin(a) * 9.5);
    const hy = -21.6 + Math.cos(a) * 9.5;
    bar(c, q * 4.4, -21.6, hx, hy, 3.4, coat);
    c.fillStyle = INK;
    c.beginPath();
    c.arc(hx, hy, 1.9, 0, 7);
    c.fill();
  }
  c.fillStyle = hair;
  c.beginPath();
  c.arc(0, -29, 5.2, 0, 7);
  c.fill();
  if (hat) {
    c.fillStyle = hat;
    c.beginPath();
    c.arc(0, -30.2, 5.6, 3.05, 6.38);
    c.fill();
    c.beginPath();
    c.arc(0, -36.4, 1.9, 0, 7);
    c.fill();
  }
  if (stick) bar(c, 9, -13, 10.4, 0.4, 1.3, '#7a4a24');
  c.restore();
}
export function dog(c, x, y, s, t, happy = 0) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = SHADE;
  c.lineWidth = 2.6 * s;
  c.beginPath();
  c.moveTo(0, 0.6 * s);
  c.lineTo(16 * s, 4.4 * s);
  c.stroke();
  c.translate(0, -Math.abs(Math.sin(t * 9)) * happy * 5 * s);
  c.scale(s, s);
  c.fillStyle = INK;
  c.beginPath();
  c.ellipse(0, -5.4, 4.4, 5.2, 0, 0, 7);
  c.fill();
  c.beginPath();
  c.arc(0, -12, 4, 0, 7);
  c.fill();
  for (const q of [-1, 1]) {
    c.beginPath();
    c.moveTo(q * 1, -14.6);
    c.lineTo(q * 3.4, -19);
    c.lineTo(q * 4.4, -13);
    c.fill();
  }
  const a = Math.sin(t * (happy ? 26 : 7)) * (happy ? 0.8 : 0.4);
  bar(c, 0, -2, Math.sin(a) * 7, -2 - Math.cos(a) * 7, 2.2, INK);
  c.restore();
}
/** からす。flap: はばたき 0〜1（0 はとまって、つばさをたらした形。ポスターの、てんてん） */
export function crow(c, x, y, s, flap = 0, t = 0, thick = 6) {
  const up = Math.sin(t * 17) * flap;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.strokeStyle = INK;
  c.lineWidth = thick;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-15, -9 - up * 11);
  c.quadraticCurveTo(-6, -10 - up * 5, 0, 0);
  c.quadraticCurveTo(9, -9 - up * 6, 18, -5 - up * 12);
  c.stroke();
  c.restore();
}

/* ---- 指 ---- */
export function finger(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = PAPER;
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.beginPath();
  c.roundRect(-5, 0, 10, 26, 5);
  c.roundRect(-12, 16, 24, 21, 7);
  c.stroke();
  c.fill();
  c.restore();
}
const tri = (c, x, y, s, dir) => {
  c.beginPath();
  c.moveTo(x, y + dir * 11 * s);
  c.lineTo(x - 11 * s, y - dir * 5 * s);
  c.lineTo(x + 11 * s, y - dir * 5 * s);
  c.closePath();
};
/** 上と下をさす、三角。up・down（0〜1）で、そちらが赤くなる。 */
export function arrows(c, x, y, s, up, down) {
  c.lineJoin = 'round';
  for (const [dir, on] of [[-1, up], [1, down]]) {
    tri(c, x, y + dir * (24 + on * 4) * s, s, dir);
    c.strokeStyle = PAPER;
    c.lineWidth = 7 * s;
    c.stroke();
    c.fillStyle = on > 0.5 ? RED : INK;
    c.fill();
  }
}
/** お手本の上を、書く向きに進む矢じり。 */
export function along(c, x, y, a, s) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.strokeStyle = '#ffffff';
  c.lineWidth = 3.4 * s;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-3.6 * s, -5.4 * s);
  c.lineTo(2.6 * s, 0);
  c.lineTo(-3.6 * s, 5.4 * s);
  c.stroke();
  c.restore();
}
/** 点の丸。petals: 花びらの数（0 はただの丸）、u: かき終わった割合 */
export function seal(c, x, y, r, petals, u) {
  c.save();
  c.translate(x, y);
  c.fillStyle = PAPER;
  c.beginPath();
  c.arc(0, 0, r * (petals ? 1.24 : 1.06) * Math.min(1, u * 2.4), 0, 7);
  c.fill();
  c.strokeStyle = RED;
  c.lineWidth = r * 0.13;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  c.arc(0, 0, r * 0.84, -1.57, -1.57 + 6.283 * Math.min(1, u * 2));
  c.stroke();
  if (petals && u > 0.45) {
    const v = Math.min(1, (u - 0.45) / 0.55) * petals;
    c.beginPath();
    for (let i = 0; i < v; i++) {
      const q = Math.min(1, v - i);
      const a = -1.57 + (i / petals) * 6.283;
      const w = 6.283 / petals;
      if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      for (let k = 1; k <= 8 * q; k++) {
        const e = a + (w * k) / 8;
        const d = r * (1 + Math.sin((k / 8) * Math.PI) * 0.24);
        c.lineTo(Math.cos(e) * d, Math.sin(e) * d);
      }
    }
    c.stroke();
  }
  c.restore();
}
/** 筆の字。ポスターの字の太さに、すこし墨を足す。 */
export function brush(c, text, x, y, size, color = INK) {
  c.fillStyle = c.strokeStyle = color;
  c.lineJoin = 'round';
  c.lineWidth = size * 0.03;
  c.fillText(text, x, y);
  c.strokeText(text, x, y);
}
/** 凧の紙。上と下に朱、ふちに墨。 */
export function sheetOf(c, x, y, w, h, edge) {
  c.fillStyle = PAPER;
  c.fillRect(x, y, w, h);
  c.fillStyle = RED;
  c.fillRect(x, y, w, h * 0.13);
  c.fillRect(x, y + h * 0.93, w, h * 0.07);
  c.strokeStyle = INK;
  c.lineWidth = edge;
  c.lineJoin = 'miter';
  c.strokeRect(x, y, w, h);
}
/** ふちどりのある文字。 */
export function word(c, x, y, text, size, color = INK, back = PAPER, alpha = 1, tilt = 0) {
  c.save();
  c.globalAlpha = Math.max(0, Math.min(1, alpha));
  c.translate(x, y);
  c.rotate(tilt);
  c.font = `400 ${size}px ${FUDE}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = size * 0.3;
  c.strokeStyle = back;
  c.strokeText(text, 0, 0);
  brush(c, text, 0, 0, size, color);
  c.restore();
}
