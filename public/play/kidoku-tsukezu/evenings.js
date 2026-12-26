/*
 * 6つの夜と、年こしの3話の壁紙と、結果の「めくった吹き出し」。どれも、ポスターの4色（だいだい、黒、紙の白、光）だけで描く。
 * 絵は 1600×900。縦長の電話には、まん中の 420 くらいが見え、横長の画面には、左右の町も見える。
 */
const [ORANGE, BLACK, WHITE, LIGHT, BEAM, DARK] = ['#ff8a3c', '#17130f', '#fffdf8', '#ffe3bd', '#d9691f', '#53331d'];
const P = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
const L = (d, c, w, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${x}/>`;
const R = (x, y, w, h, f, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const O = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const at = (x, y, s, inner) => `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;
const each = (n, f) => Array.from({ length: n }, (_, k) => f(k)).join('');

/** ポスターの、懐中電灯の人。足もとのまん中が (0,0)、電灯の先は (100,-146)。up: 吹き出しを持ち上げる手 */
const person = (up = false, torch = ORANGE) => `<g fill="${WHITE}" stroke="${WHITE}" stroke-linecap="round" stroke-linejoin="round"><path d="M-4-92L-30-48-36-6M8-92L30-50 26-6" stroke-width="21" fill="none"/><path d="M-46-8Q-44-16-30-14L-14-4Q-10 2-18 3H-44Q-50 0-46-8zM16-10Q26-18 36-10L52-4Q56 2 48 3H20Q14 0 16-10z" stroke="none"/><path d="M-16-96L-2-164Q12-178 30-160L24-94Q4-82-16-96z" stroke-width="8"/><path d="${up ? 'M4-158L-16-196-2-242' : 'M2-156L-24-126-14-96'}M24-154L46-126 74-138" stroke-width="14" fill="none"/><path d="M22-222c16-2 27 8 28 21l6 9-7 2c-1 14-13 22-26 20-15-2-24-12-23-26 1-14 9-24 22-26z" stroke="none"/><path d="M70-137L96-145" stroke="${torch}" stroke-width="18" stroke-linecap="butt" fill="none"/></g>`;
/** 立って、右を照らす人。光は、b の四角形（照らす物の側で広がる） */
const looker = (x, y, s, b, color = BEAM, torch = BLACK) => `<g class="hito">${P(b, color) + at(x, y, s, person(false, torch))}</g>`;

const windows = (x, y, cols, rows, dx, dy, w, h, lit, off = DARK) => each(cols * rows, (k) => R(x + (k % cols) * dx, y + Math.floor(k / cols) * dy, w, h, lit.includes(k) ? LIGHT : off));
const tree = (x, y, s, f = BLACK) => at(x, y, s, L('M0 0V-90', f, 14) + O(0, -120, 52, f) + O(-38, -92, 34, f) + O(38, -92, 34, f));
const house = (x, y, s, f, win) => at(x, y, s, P('M-90 0V-92H-112L0-176 112-92H90V0Z', f) + (win ? R(-40, -76, 34, 34, LIGHT) + R(8, -76, 34, 34, LIGHT) : ''));
const stars = (n, seed, f) => each(n, (k) => O((k * 331 + seed * 97) % 1600, (k * 173 + seed * 61) % 420, 2.4 + (k % 3), f));

/** だれもいない夜の通り。左右にのびる家なみ */
const street = (f, y = 770) => each(6, (k) => { const h = [150, 210, 120, 180, 140, 230][k]; return R(-40 + k * 95, y - h, 88, h, f) + R(1090 + k * 95, y - [190, 130, 220, 150, 200, 120][k], 88, 240, f); });

/** 花火 */
const burst = (x, y, r, f) => each(16, (k) => { const [c, s] = [Math.cos((k * Math.PI) / 8), Math.sin((k * Math.PI) / 8)]; const q = k % 2 ? 0.72 : 1; return L(`M${(x + c * r * 0.3).toFixed(1)} ${(y + s * r * 0.3).toFixed(1)}L${(x + c * r * q).toFixed(1)} ${(y + s * r * q).toFixed(1)}`, f, 7, 'stroke-linecap="round"') + O((x + c * r * (q + 0.16)).toFixed(1), (y + s * r * (q + 0.16)).toFixed(1), 5, f); });
/** 忘れ物。まん中の下が (0,0)、高さは 60 くらい */
const snapTebukuro = P('M-20-14V-40Q-20-48-15-48T-10-40V-50Q-10-58-5-58T0-50V-52Q0-60 5-60T10-52V-46Q10-54 15-54T20-46V-26L28-34Q34-38 36-32T32-22L20-10V-14Z', ORANGE) + R(-22, -16, 44, 16, BLACK, 4) + R(-22, -10, 44, 4, WHITE);
const SNAPS = {
  tebukuro: snapTebukuro,
  kagi: O(-22, -30, 19, ORANGE) + O(-22, -30, 8, LIGHT) + P('M-6-36H40V-12H32V-24H24V-14H16V-24H-6Z', ORANGE) + L('M-36-42Q-52-58-40-62', BLACK, 4),
  juden: P('M-26-46H8V-14H-26Z', BLACK) + L('M-18-46V-58M0-46V-58', BLACK, 6) + L('M8-30H22Q32-30 32-20T22-8H-30Q-42-8-42 0', BLACK, 5) + P('M-6-42L-16-28H-9L-13-18 0-33H-7Z', ORANGE),
};
/** 送られてきた写真（答えたあとに見える） */
export const snap = (kind) => `<svg viewBox="0 0 160 100" aria-hidden="true">${R(0, 0, 160, 100, LIGHT) + R(0, 78, 160, 22, '#ffa35c') + at(80, 82, 1, SNAPS[kind])}</svg>`;

const EVENINGS = [
  // 1 バイトのシフト: 閉まったカフェ。青葉の看板
  { sky: ORANGE, ink: BLACK, art: street('#e2732b') + tree(330, 770, 1.5, '#b5551a') + tree(1330, 770, 1.8, '#b5551a') + R(0, 764, 1600, 140, BLACK) +
    R(838, 500, 330, 270, BLACK) + looker(690, 768, 0.92, 'M780 634L1006 540V738L784 646Z') + R(872, 590, 134, 160, DARK) + P('M872 612L1006 545V738L872 676Z', LIGHT) + each(7, (k) => L(`M872 ${604 + k * 21}H1006`, BLACK, 4)) +
    P('M820 500H1186L1168 566H838Z', WHITE) + each(4, (k) => P(`M${856 + k * 88} 500h44l-4 66h-44Z`, BLACK)) + R(1040, 600, 96, 100, DARK) + at(1090, 440, 1, O(0, 0, 46, WHITE) + P('M-24 18C-26-16-4-28 26-26 26 4 10 24-24 18Z', BLACK) + L('M-28 24L14-14', WHITE, 4)) },
  // 2 教室が変わる: 夜の大学。工事の柵
  { sky: '#e87528', ink: BLACK, art: R(150, 420, 520, 350, '#a84c17') + windows(186, 456, 8, 5, 60, 60, 34, 36, [3, 9, 22, 28], '#7a3511') + R(1000, 360, 560, 410, '#a84c17') + windows(1040, 400, 8, 6, 64, 60, 38, 36, [5, 12, 19, 33], '#7a3511') +
    R(700, 470, 230, 300, '#7a3511') + P('M684 474L815 380 946 474Z', '#7a3511') + O(815, 446, 24, LIGHT) + L('M815 446V430M815 446L826 452', BLACK, 5) + R(0, 764, 1600, 140, BLACK) + tree(80, 770, 1.7) + tree(1010, 770, 1.1) +
    R(776, 640, 78, 130, BLACK) + looker(650, 768, 0.86, 'M735 642L1000 606V764L737 654Z') + each(2, (k) => R(850 + k * 128, 668, 12, 96, BLACK)) + R(836, 676, 160, 30, WHITE) + each(4, (k) => P(`M${844 + k * 40} 676h22l-14 30h-22Z`, BLACK)) + R(836, 720, 160, 18, WHITE) },
  // 3 土曜の店: 夜おそい横丁。どの店も、のれんをしまった
  { sky: '#2a1a11', ink: WHITE, art: stars(26, 3, '#8a5a38') + O(1240, 210, 74, LIGHT) + O(1212, 192, 66, '#2a1a11') + each(9, (k) => { const x = 20 + k * 176; return R(x, 540 - (k % 3) * 36, 168, 260, k % 2 ? '#5a3420' : '#6d3f25') + P(`M${x - 10} ${540 - (k % 3) * 36}h188l-16-34H${x + 6}Z`, '#17100b') + R(x + 24, 640, 120, 130, '#3a2114'); }) +
    each(7, (k) => { const x = 210 + k * 196; return L(`M${x} 500v44`, BLACK, 4) + R(x - 20, 544, 40, 56, k === 3 ? ORANGE : '#8c3d14', 16) + R(x - 12, 538, 24, 8, BLACK) + R(x - 12, 598, 24, 8, BLACK); }) + R(0, 764, 1600, 140, BLACK) + looker(690, 768, 0.92, 'M780 634L1000 560V764L784 646Z', '#c65d1c', ORANGE) +
    at(930, 768, 1, R(-46, -104, 92, 104, LIGHT) + L('M-46-104L0-130 46-104', LIGHT, 10) + R(-32, -84, 64, 12, BLACK) + R(-32, -62, 44, 12, BLACK) + R(-32, -40, 54, 12, BLACK)) },
  // 4 スタンプの嵐: 夕焼けの家。空から、笑った顔が降ってくる
  { sky: '#ffa35c', ink: BLACK, art: O(800, 620, 230, '#e8622a') + each(9, (k) => at([120, 300, 210, 470, 1130, 1290, 1420, 1210, 1500][k], [210, 330, 520, 440, 250, 420, 240, 570, 500][k], [1, 0.8, 1.1, 0.7, 0.8, 1.1, 0.9, 0.7, 1][k], `<g transform="rotate(${(k * 47) % 60 - 30})">${R(-46, -46, 92, 92, WHITE, 22) + O(-16, -8, 6, BLACK) + O(16, -8, 6, BLACK) + L('M-20 12Q0 34 20 12', BLACK, 6, 'stroke-linecap="round"')}</g>`)) +
    house(260, 770, 1.3, '#c65d1c') + house(1330, 770, 1.4, '#c65d1c') + house(480, 770, 1, '#a84c17', true) + house(1120, 770, 1.05, '#a84c17', true) + R(0, 764, 1600, 140, BLACK) + at(880, 770, 1.15, P('M-90 0V-92H-112L0-176 112-92H90V0Z', BLACK) + R(-58, -78, 74, 50, LIGHT) + R(-50, -42, 58, 6, BLACK) + O(-34, -54, 8, BLACK) + O(-8, -54, 8, BLACK) + R(36, -72, 34, 72, DARK)) +
    looker(664, 768, 0.8, 'M744 650L862 630V716L746 662Z') },
  // 5 ふたつのグループ: 左は会社、右は飲み屋。まん中に、ひとり
  { sky: '#f07a30', ink: BLACK, art: P('M0 0H800L620 900H0Z', '#9c4615') + R(60, 210, 250, 560, BLACK) + windows(88, 246, 5, 11, 42, 46, 26, 28, [2, 7, 8, 16, 23, 24, 31, 40, 47]) + R(350, 330, 270, 440, BLACK) + windows(380, 366, 5, 8, 46, 48, 28, 30, [0, 6, 7, 13, 21, 28, 34]) +
    R(930, 480, 500, 290, BLACK) + P('M906 486H1454L1430 430H930Z', DARK) + each(5, (k) => P(`M${960 + k * 92} 486h84v70q-42 14-84 0Z`, WHITE)) + each(6, (k) => R(958 + k * 84, 590, 26, 40, ORANGE, 12)) + at(1200, 300, 1, R(-70, -80, 120, 160, LIGHT, 12) + L('M50-46h36v90h-36', LIGHT, 20) + R(-84, -106, 148, 48, WHITE, 24) + each(3, (k) => R(-48 + k * 34, -34, 14, 90, BEAM, 7))) +
    R(0, 764, 1600, 140, BLACK) + looker(720, 768, 0.92, 'M810 634L1010 590V764L814 646Z', '#a84c17') + R(948, 660, 60, 104, DARK) + P('M948 604L1008 590V764L948 728Z', LIGHT) + O(994, 700, 5, BLACK) },
  // 6 母からの長い文章: 丘の上の家に、明かりが1つ
  { sky: '#5e2c10', ink: WHITE, art: stars(40, 7, LIGHT) + O(1010, 330, 92, LIGHT) + P('M0 720Q300 560 700 660T1600 600V900H0Z', '#3b1b0a') + P('M0 800Q420 690 820 736T1600 700V900H0Z', BLACK) + P('M900 640Q1010 662 930 694T960 742 820 780 760 900H900Q910 800 1000 760T980 690 1000 640Z', '#8a4318') +
    at(946, 650, 0.8, P('M-90 0V-92H-112L0-176 112-92H90V0Z', BLACK) + R(-46, -78, 56, 48, LIGHT) + L('M-18-78V-30M-46-54H10', BLACK, 5) + R(34, -72, 34, 72, DARK)) + tree(1230, 690, 1.3) + tree(340, 740, 1.6) + tree(560, 716, 0.9) + looker(690, 780, 0.86, 'M774 656L990 560V650L776 668Z', '#8a4318', ORANGE) + at(946, 650, 0.8, R(-46, -78, 56, 48, LIGHT) + L('M-18-78V-30M-46-54H10', BLACK, 5)) },
  // 7 去年からの通知: 夜中の神社。0時になると、花火が上がる（.midnight）
  { sky: '#2a1a11', ink: WHITE, art: stars(34, 5, '#8a5a38') + `<g class="midnight">${burst(800, 210, 150, ORANGE) + burst(420, 270, 120, LIGHT) + burst(1190, 250, 130, LIGHT) + burst(130, 180, 100, BEAM) + burst(1480, 160, 110, ORANGE)}</g>` + P('M0 690Q260 560 560 660T1080 640 1600 680V900H0Z', '#3f210f') + tree(90, 770, 2, '#17100b') + tree(1520, 770, 2.1, '#17100b') +
    each(10, (k) => { const x = 60 + (k % 5) * 96 + (k > 4 ? 1080 : 0); return L(`M${x} 770V600`, BLACK, 6) + R(x - 22, 590, 44, 60, k % 3 ? ORANGE : LIGHT, 16) + R(x - 13, 584, 26, 8, BLACK) + R(x - 13, 648, 26, 8, BLACK); }) +
    R(586, 420, 36, 350, ORANGE) + R(1000, 420, 36, 350, ORANGE) + R(560, 470, 502, 28, ORANGE) + P('M508 372Q810 410 1114 372L1100 426Q810 446 522 426Z', ORANGE) + P('M500 356Q810 398 1122 356L1116 380Q810 418 506 380Z', BLACK) + R(792, 430, 38, 46, BLACK) + R(0, 764, 1600, 140, BLACK) +
    looker(690, 768, 0.86, 'M774 654L960 572V764L778 668Z', '#8c3d14', ORANGE) + R(884, 640, 10, 126, WHITE) + R(1010, 640, 10, 126, WHITE) + P('M866 646L952 588 1038 646Z', WHITE) + each(3, (k) => P(`M${878 + k * 58} 646h29v18q-14 8-29 0Z`, ORANGE)) + R(884, 716, 136, 50, DARK) + R(926, 688, 52, 30, BLACK, 6) + L('M940 680q-10-14 0-26t0-26M964 680q-10-14 0-26t0-26', LIGHT, 5, 'stroke-linecap="round"') },
  // 8 同じあいさつ: 初日の出。同じはがきで、あふれたポスト
  { sky: '#ffcf97', ink: BLACK, art: each(14, (k) => P(`M800 560L${(800 + 1300 * Math.cos((k * Math.PI) / 7)).toFixed(0)} ${(560 + 1300 * Math.sin((k * Math.PI) / 7)).toFixed(0)} ${(800 + 1300 * Math.cos((k * Math.PI) / 7 + 0.2)).toFixed(0)} ${(560 + 1300 * Math.sin((k * Math.PI) / 7 + 0.2)).toFixed(0)}Z`, LIGHT)) + O(800, 540, 215, ORANGE) + P('M0 640L260 500 420 590 640 520 800 610 980 530 1180 600 1370 490 1600 620V900H0Z', BEAM) +
    house(180, 770, 1.3, '#9c4615', true) + house(450, 770, 1, '#7a3511') + house(1230, 770, 1.1, '#7a3511') + house(1470, 770, 1.4, '#9c4615', true) + R(0, 764, 1600, 140, BLACK) + each(2, (k) => at(k ? 1090 : 560, 768, 1, P('M-34-104L-14-150V0H-34ZM-10-140L10-190V0H-10ZM14-96L34-142V0H14Z', '#53331d') + R(-44, -52, 88, 52, WHITE) + R(-44, -40, 88, 8, BLACK) + R(-44, -20, 88, 8, BLACK))) +
    looker(690, 768, 0.86, 'M774 654L960 566V764L778 668Z', '#8a4318') + at(940, 768, 1, R(-9, -80, 18, 80, BLACK) + each(6, (k) => `<g transform="rotate(${k * 21 - 54} 0 -130)">${R(-22, -216, 44, 80, k % 2 ? LIGHT : WHITE, 3) + O(0, -190, 9, ORANGE) + R(-12, -172, 24, 5, BLACK)}</g>`) + R(-56, -152, 112, 84, BLACK, 10) + R(-40, -138, 80, 10, LIGHT)) + each(4, (k) => `<g transform="translate(${880 + k * 52} ${772 + (k % 2) * 10}) rotate(${[-12, 8, -5, 14][k]})">${R(-22, -8, 44, 16, k % 2 ? LIGHT : WHITE, 2)}</g>`) },
  // 9 3つの忘れ物: 雪のホーム。ベンチに、手袋が片方
  { sky: '#7a3511', ink: WHITE, art: P('M0 560L240 380 430 500 700 340 940 480 1200 360 1600 540V900H0Z', '#5e2c10') + P('M640 380L700 340 768 380 724 372 700 392 676 370ZM190 418L240 380 296 416 246 408Z', LIGHT) + L('M0 408H1600M0 422H1600', BLACK, 3) + R(0, 480, 1600, 250, '#c65d1c') + R(0, 480, 1600, 16, LIGHT) + R(0, 640, 1600, 26, ORANGE) +
    each(12, (k) => (k % 4 === 2 ? R(20 + k * 134, 516, 104, 214, '#9c4615') + R(30 + k * 134, 530, 38, 100, BLACK) + R(76 + k * 134, 530, 38, 100, BLACK) : R(20 + k * 134, 524, 104, 90, BLACK, 10) + R(28 + k * 134, 532, 88, 74, LIGHT, 6))) + each(4, (k) => at(168 + k * 402, 606, 1, P('M-30 0Q-28-34 0-34T30 0Z', BLACK) + O(0, -48, 17, BLACK))) +
    R(0, 726, 1600, 180, BLACK) + R(0, 726, 1600, 12, WHITE) + looker(690, 792, 0.86, 'M774 678L968 590V790L778 692Z', LIGHT) + R(866, 742, 150, 14, DARK) + R(866, 700, 150, 12, DARK) + R(880, 742, 12, 48, DARK) + R(990, 742, 12, 48, DARK) + at(934, 742, 1, snapTebukuro) +
    each(70, (k) => O((k * 383 + 40) % 1600, 70 + ((k * 227) % 820), 3 + (k % 4), WHITE)) },
];
export const evening = (i) => EVENINGS[i % EVENINGS.length];
export const wallpaper = (i) => `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${evening(i).art}</svg>`;

/* ---------- めくった吹き出し（ポスターの下半分）。数が、光にうかぶ。538×322 ---------- */
const lift = (x) => { const d = x - 124; return d < 0 ? Math.exp(-((-d / 84) ** 2.6)) : 0.55 * Math.exp(-((d / 366) ** 12)) + 0.45 * Math.exp(-((d / 122) ** 2.6)); };
const hem = Array.from({ length: 90 }, (_, k) => { const x = (k * 538) / 89; return `${x.toFixed(1)} ${(312 * (1 - 0.8 * lift(x)) - 34).toFixed(1)}`; }).join('L');
let caves = 0;
export function cave(text) {
  const id = `beam${caves++}`;
  const word = (f) => `<text x="344" y="256" font-family="Futo, sans-serif" font-weight="900" font-size="132" letter-spacing="-4" text-anchor="middle" fill="${f}">${text}</text>`;
  return `<svg class="cave" viewBox="0 0 538 284" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><clipPath id="${id}"><path d="M232 128L620-54V440L236 146Z"/></clipPath><path d="M0-40H538V284H0Z" fill="${BLACK}"/>${word('#9a7350')}<g clip-path="url(#${id})"><path d="M200-60H620V440H200Z" fill="${BEAM}"/>${word(LIGHT)}</g><path d="M0-60L${hem}L538-60Z" fill="${WHITE}"/><path d="M${hem}" fill="none" stroke="#d8c3ad" stroke-width="3"/>${at(134, 276, 1, person(true))}</svg>`;
}
