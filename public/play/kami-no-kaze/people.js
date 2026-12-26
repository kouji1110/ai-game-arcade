/** 参道の人たち。足もとが (0,0)、おとなは背が 64。色は、ポスターの中の色だけ */
export const C = { ink: '#1f1a24', sky: '#b9e6d8', deep: '#5fb3a1', dark: '#2b7568', snow: '#ffffff', shade: '#dcf1ea', red: '#e2412b', skin: '#f6bf98', blush: '#ee8a6d', gold: '#f3b52e', wood: '#a4623a' };
export const LOOKS = {
  oji: { coat: '#8b5a3c', hair: 'none', brow: true, nose: 'dango', skin: '#f0b58c', heno: true },
  ko: { coat: C.red, hair: 'short', kid: true, nose: 'ko' },
  obasan: { coat: '#7d5ba6', hair: 'perm', bag: C.gold, nose: 'dango', eye: 'maru', lips: true },
  gakusei: { coat: C.ink, hair: 'short', shawl: '#ffffff', nose: 'sugu', eye: 'hoso' },
  kaisha: { coat: '#34507c', hair: 'side', tie: C.red, bag: C.ink, glasses: true, nose: 'naga' },
  unten: { coat: '#2b7568', hair: 'kari', buttons: true, nose: 'kaku', skin: '#e9b48a', eye: 'hoso', heno: true },
  mina: { coat: '#f08a3c', hair: 'long', nose: 'tsun', eye: 'matsuge' },
  ryo: { coat: '#4f8f4a', hair: 'mop', nose: 'sugu', skin: '#e9b48a', eye: 'maru' },
  mise: { coat: '#ffffff', hair: 'band', apron: C.red, nose: 'kaku' },
  yase: { coat: '#ec7fa0', hair: 'bun', wide: 1.35, nose: 'dango', eye: 'tare' },
  shiori: { coat: C.gold, hair: 'tails', kid: true, nose: 'ko' },
  jii: { coat: '#6d7d8c', hair: 'white', stick: true, brow: true, nose: 'washi', wrinkle: true, eye: 'tare' },
  taku: { coat: '#3f7fd0', hair: 'bowl', kid: true, nose: 'ko', skin: '#e9b48a', eye: 'maru' },
  haha: { coat: '#b8405e', hair: 'bun', bag: '#ffffff', nose: 'washi', eye: 'matsuge', lips: true, dye: '#8a4a2b' },
  neru: { coat: '#5c6b3f', hair: 'white', brow: true, nose: 'naga', wrinkle: true, skin: '#f0b58c', eye: 'hoso', heno: true },
  baa: { coat: '#9a78b8', hair: 'whitebun', shawl: '#ffffff', nose: 'hekomi', wrinkle: true, eye: 'tare' },
  mago: { coat: '#3aa3b8', hair: 'kari', kid: true, nose: 'ko' },
  yuka: { coat: '#f3a0b4', hair: 'bob', shawl: C.red, nose: 'tsun', eye: 'matsuge', lips: true },
  kane: { coat: C.gold, hair: 'side', tie: C.ink, moustache: true, wide: 1.2, nose: 'washi', skin: '#f0b58c', eye: 'maru' },
  kamisama: { coat: '#ffffff', hair: 'god', nose: 'dango', wrinkle: true, eye: 'hoso' },
};
const el = (c, x, y, a, b, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
const ln = (c, pts, w, s) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const shape = (c, d, f) => { c.fillStyle = f; c.fill(new Path2D(d)); };

/*
 * 横顔。人は、墨の筆でかく: 輪かくは筆の線で、うしろと あごの下が太い。鼻とあごの形が、1人ずつちがう。ほおは赤くしない。
 * 前（右）の線だけを FRONT に書く。ひたいの上 (3,-15) から始めて、のどもと (2,13) で終わる。
 */
const FRONT = {
  // 子ども: ひたいが出て、鼻は小さく上をむく
  ko: 'C11-15 15-9 14-4 13.500-2 15 0 16.500 0 18 1 16 4 14 4 15 6 14 8 13 8 13 12 8 14 2 13.500',
  // まっすぐな鼻
  sugu: 'C9-15 11-10 11-7L10.500-4Q13 0 16.500 3 16 5.500 12 5.500L13 8 11.500 9Q12 14 7 15 4 15 2 13',
  // わし鼻、あごがひっこむ
  washi: 'C8-15 10-11 11-7 15-8 20-1 18.500 6 16 5 13 5 11 6L12 8.500 9.500 9.500Q8 13 2 13',
  // だんご鼻と、まるいほお
  dango: 'C9-15 12-9 11-5 13-5 18-4 18.500 0 18 4 14 4.500 12 4L13.500 7Q15 14 8 16 4 16.500 2 14',
  // 長い顔。あごがしゃくれる
  naga: 'C8-17 10-12 10-7L10-4 15 4 11 6 12 8.500Q16 11 14 16 10 19 4 17L-3 14',
  // 四角いあご、低い鼻
  kaku: 'C10-15 12-12 12-7L11-5 15.500 1 11.500 3 12.500 6.500 12 15Q6 18 0 17L2 13',
  // つんと上をむいた鼻、ほそいあご
  tsun: 'C9-15 12-10 11.500-6 12-3 13.500-3 16-2Q16.500 1 13 3.500 13.500 6.500 11 8Q10 13 6 14 3 13.500 2 12.500',
  // 歯がなくて、口もとがへこむ。鼻がたれる
  hekomi: 'C8-15 11-11 11-7 12-3 17 1 17 6 15 7 12 5.500 10 5.500L8.500 8.500 13 11Q12 16 6 15.500L2 13',
};
const BACK = 'L-6 14Q-15 11-15.500 0-16-15 3-15Z';
const faces = {};
const outline = (f) => (faces[f] ??= new Path2D(`M3-15${FRONT[f]}${BACK}`));
/** かみ。うしろへ流れる筆あと。t は、顔より前にかく分 */
const TOPS = {
  short: 'M10-11Q6-19-4-18-17-16-17-2-17 4-13 7L-10 0-7 1-6-6Q0-6 4-11Z',
  kari: 'M9-12L10-17 6-15 5-20 1-16-2-21-5-17-9-20-10-15-15-16-14-11-18-9-15-5-18-1-14 5-9-1-6-7Q2-7 9-12Z',
  side: 'M12-9Q12-19 0-19-17-18-17-2L-14 6-10 0-8-6Q4-6 12-9Z',
  mop: 'M10-9L12-12 16-15 9-15 12-20 4-17 1-22-4-17-11-20-12-14-19-13-16-7-20-2-16 1-18 7-11 6-9 0-6-2-5-5-1-6 2-10 6-8 7-11Z',
  band: 'M9-15Q4-20-5-18-17-16-17-2-16 5-13 7L-9 1-7-6-2-8Z',
  bowl: 'M12-7Q13-19-1-19-18-18-17-1L-16 3-6 3-5-5Z',
  long: 'M11-10Q8-20-4-19-18-17-18 0-18 14-22 21-13 22-8 16-9 8-6 0-5-6Q4-6 11-10Z',
  bob: 'M12-7Q11-20-3-19-19-18-19 2L-20 11Q-12 15-5 11L-6 0-3-6Q5-5 12-7Z',
  tails: 'M11-8Q9-19-3-18-17-16-16 0L-9 2-6-5Q3-4 11-8Z',
  bun: 'M10-11Q7-19-4-18-17-17-16 0L-11 6-8 0-6-6Q3-7 10-11Z',
};
const INKED = { ...TOPS, white: 'M-6-13Q-18-14-18-2-20 3-15 9L-10 6-9 0-5-3-6-8Z', whitebun: TOPS.bun };

/** 顔。まん中が (0,0)、右むき。look は目の動き */
export function head(c, L, { eyes = 'open', mouth = '', look = 0.3, snow = false } = {}) {
  const h = L.hair;
  const pale = h === 'white' || h === 'whitebun' || h === 'god';
  const line = outline(L.nose ?? 'sugu');
  const hair = (d) => { shape(c, d, pale ? '#ffffff' : h === 'perm' ? '#5d4a7a' : L.dye ?? C.ink); if (pale) { c.strokeStyle = C.ink; c.lineWidth = 1.3; c.lineJoin = 'round'; c.stroke(new Path2D(d)); } };
  if (h === 'tails') { hair('M-13-8Q-26-14-27-2-28 6-22 10-23 0-13-2Z'); ln(c, [[-14, -8], [-13, -2]], 3, C.red); }
  if (h === 'bun' || h === 'whitebun') hair('M-8-16Q-17-14-18-21-16-28-9-26-3-24-5-17Z');
  if (h === 'god') hair('M-9-2Q-16 26 2 42 6 32 15 27 18 14 13 5Z');
  // 筆の輪かく。ずらして2度かくので、うしろの下が太くなる
  c.fillStyle = C.ink;
  c.save(); c.translate(-1.300, 1.200); c.fill(line); c.restore();
  c.strokeStyle = C.ink; c.lineWidth = 1.700; c.lineJoin = 'round'; c.stroke(line);
  c.fillStyle = L.skin ?? '#fbd9bd'; c.fill(line);
  // 耳
  if (!['long', 'bob', 'bowl', 'perm'].includes(h)) { el(c, -4, 2, 3.200, 4.200, C.ink); el(c, -3.600, 1.800, 2.200, 3.200, L.skin ?? '#fbd9bd'); }
  if (h === 'perm') { for (const [x, y, r] of [[6, -14, 5.500], [-1, -18, 6.500], [-9, -16, 7], [-15, -9, 7], [-17, 0, 7], [-13, 8, 6.500], [-7, 2, 5]]) el(c, x, y, r, r, '#5d4a7a'); c.strokeStyle = '#ffffff'; c.lineWidth = 1.100; for (const [x, y] of [[-1, -18], [-14, -9], [-15, 2]]) { c.beginPath(); c.arc(x, y, 3, 3, 6); c.stroke(); } }
  else if (h === 'none') { ln(c, [[-14, 3], [-16, 6]], 1.500, C.ink); ln(c, [[-13, 6], [-14, 9]], 1.500, C.ink); ln(c, [[-6, -11], [0, -12]], 2, '#ffffff'); }
  else if (h === 'god') shape(c, 'M-3-14Q-16-14-16 1L-9 7-8-3ZM-8-14Q-9-29 0-31 7-28 4-15Z', C.ink);
  else if (INKED[h]) hair(INKED[h]);
  if (h === 'band') { for (const [q, col] of [[2.200, C.ink], [0, '#ffffff']]) { ln(c, [[-16, -7], [-23, -11]], 3 + q, col); ln(c, [[-16, -6], [-23, -3]], 3 + q, col); ln(c, [[-16, -7], [10, -10]], 4.500 + q, col); } }
  if (h === 'bob') ln(c, [[-9, -13], [-4, -14]], 2.500, C.gold);
  if (eyes === 'blind') return;
  const x = 6 + look * 2;
  if (eyes === 'closed' || eyes === 'happy') {
    const k = eyes === 'happy' ? -1 : 1;
    c.strokeStyle = C.ink; c.lineWidth = 2.100; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - 3.500, -2); c.quadraticCurveTo(x, -2 + k * 4, x + 3.500, -2); c.stroke();
  } else if (eyes === 'wide') { el(c, x, -2, 3.600, 4.200, C.ink); el(c, x, -2, 2.500, 3.100, '#ffffff'); el(c, x + 0.800, -2, 1.300, 1.700, C.ink); }
  else if (L.eye === 'hoso') ln(c, [[x - 3.500, -2.500], [x + 3, -1.800]], 2.100, C.ink);
  else if (L.eye === 'tare') { c.strokeStyle = C.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 3.500, -0.500); c.quadraticCurveTo(x, -5, x + 3.500, -2.500); c.stroke(); el(c, x, -1.400, 1.500, 1.700, C.ink); }
  else if (L.eye === 'matsuge') { el(c, x, -1.800, 1.800, 2.600, C.ink); ln(c, [[x - 1, -4], [x - 4, -5.500]], 1.300, C.ink); ln(c, [[x - 1.500, -2.500], [x - 4.800, -3]], 1.300, C.ink); }
  else if (L.eye === 'maru') { el(c, x, -2, 3.200, 3.200, C.ink); el(c, x, -2, 2.100, 2.100, '#ffffff'); el(c, x + 0.700, -2, 1.200, 1.200, C.ink); }
  else el(c, x, -2, 1.700, 2.700, C.ink);
  if (L.brow) shape(c, 'M1-7Q6-12 13-8 7-6 1-7Z', pale ? '#ffffff' : C.ink);
  if (L.brow && pale) { c.strokeStyle = C.ink; c.lineWidth = 1; c.stroke(new Path2D('M1-7Q6-12 13-8 7-6 1-7Z')); }
  else if (!L.brow && !L.kid && h !== 'band') ln(c, [[x - 3, -7.500], [x + 3, eyes === 'wide' ? -9.500 : -7.500]], 1.500, C.ink);
  if (L.glasses) { c.strokeStyle = C.ink; c.lineWidth = 1.500; c.strokeRect(x - 4, -6, 8.500, 8); ln(c, [[x - 4, -3], [-4, -2]], 1.400, C.ink); }
  if (L.wrinkle) { ln(c, [[1, 0], [-1, 2]], 0.900, C.ink); ln(c, [[4, 5], [3, 9]], 0.900, C.ink); }
  const my = L.nose === 'naga' ? 9.500 : 8.500;
  if (L.moustache) shape(c, 'M14 4Q9 3 4 9 1 9 0 6 2 14 8 11 12 9 14 4Z', C.ink);
  else if (mouth === 'o') { el(c, 9, my + 0.500, 3, 3.500, C.ink); el(c, 9.300, my + 0.700, 1.700, 2.200, C.red); }
  else if (mouth === 'smile') { shape(c, `M4 ${my - 2}Q8 ${my + 1} 12.500 ${my - 2} 12 ${my + 5} 7 ${my + 4} 4 ${my + 2} 4 ${my - 2}Z`, C.ink); el(c, 8.500, my + 1.800, 2.300, 1.200, C.red); }
  else if (L.lips) { shape(c, `M7 ${my}Q10 ${my - 3} 13 ${my - 0.800} 12 ${my + 2.500} 7 ${my}Z`, C.red); }
  else ln(c, L.heno ? [[6.500, my + 1.800], [9, my - 0.300], [11.500, my + 0.500]] : [[7, my + 0.500], [11.500, my - 0.200]], 1.500, C.ink);
  if (snow) shape(c, 'M-18-4Q-18-25-1-24 13-24 14-9 9-13 5-8-1-12-6-6-12-9-18-4Z', '#ffffff');
}

/** 飛ぶ物。x, y は、かぶるときは頭のてっぺん、手に持つときは手 */
export function thingInAir(c, it, turn = 0) {
  c.save();
  c.rotate(turn);
  const k = it.kind;
  if (k === 'wool') { for (const [x, y, r] of [[-11, -1, 7], [-6, -8, 8], [3, -10, 8.500], [10, -4, 7.500], [0, -2, 9]]) el(c, x, y, r, r, '#17131b'); el(c, 1, -17, 4.500, 4.500, C.red); }
  if (k === 'hat') { shape(c, 'M-12 0V-13Q0-18 12-13V0Z', '#6b4a35'); shape(c, 'M-12-5H12V0H-12Z', C.red); shape(c, 'M-21 2Q0-4 21 2 0 7-21 2Z', '#6b4a35'); }
  if (k === 'cap') { shape(c, 'M-14 0Q-17-13 0-14 17-13 14 0Z', '#2b7568'); shape(c, 'M-14-3H14V1H-14Z', C.ink); shape(c, 'M4 0Q16 0 21 5 12 5 3 3Z', C.ink); el(c, 1, -8, 3, 3, C.gold); }
  if (k === 'scarf') { ln(c, [[-15, 0], [-5, -4], [5, 3], [16, -2]], 8, C.red); ln(c, [[-9, -2.500], [-7, 1]], 2, '#ffffff'); ln(c, [[8, 1], [9, 5]], 2, '#ffffff'); }
  if (k === 'paper' || k === 'news') {
    const [w, h] = k === 'news' ? [26, 19] : [17, 22];
    c.fillStyle = '#ffffff'; c.strokeStyle = C.ink; c.lineWidth = 1.6;
    c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.fill(); c.stroke();
    if (k === 'news') { ln(c, [[-9, -5], [9, -5]], 3, C.ink); for (const y of [0, 4]) ln(c, [[-9, y], [9, y]], 1.2, '#9aa'); }
    else if (it.luck) { c.fillStyle = it.luck === '凶' ? C.ink : C.red; c.font = "900 10px sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; if (it.luck.length > 1) { c.fillText('大', 0, -5); c.fillText('吉', 0, 5.500); } else { c.font = "900 13px sans-serif"; c.fillText('凶', 0, 0.500); } }
    else { c.strokeStyle = C.red; c.lineWidth = 2.6; c.beginPath(); c.ellipse(0, 0, 4.2, 6.5, 0, 0, 7); c.stroke(); }
  }
  c.restore();
}

/** pose: walk 0… 歩幅 / sit / pray / run / arms up */
export function person(c, p, L, pose, held) {
  const { step = 0, moving = false, run = false, sit = false, pray = false, eyes, mouth, snow, white } = pose;
  const k = L.kid ? 0.74 : 1;
  const w = L.wide ?? 1;
  c.save();
  c.scale(k * (p.face ?? 1), k);
  const s = moving ? Math.sin(step / 5.5) : 0;
  const bob = moving ? Math.abs(Math.cos(step / 5.5)) * (run ? 3 : 1.6) : 0;
  const low = sit ? 9 : 0;
  if (run) c.rotate(0.13);
  // あし
  if (sit) { ln(c, [[-4, -14], [9, -13], [10, -1], [14, -1]], 6, C.ink); }
  else { ln(c, [[-4, -18], [-4 - s * (run ? 11 : 7), -1 - Math.max(0, s) * 4], [-1 - s * (run ? 11 : 7), -1 - Math.max(0, s) * 4]], 6, C.ink); ln(c, [[4, -18], [4 + s * (run ? 11 : 7), -1 - Math.max(0, -s) * 4], [7 + s * (run ? 11 : 7), -1 - Math.max(0, -s) * 4]], 6, C.ink); }
  c.translate(0, -bob + low);
  const coat = white ? '#ffffff' : L.coat;
  // からだ
  c.fillStyle = coat;
  c.beginPath(); c.moveTo(-9 * w, -41); c.quadraticCurveTo(0, -45, 9 * w, -41); c.lineTo(13.5 * w, -14); c.quadraticCurveTo(0, -10, -13.5 * w, -14); c.closePath(); c.fill();
  if (coat === '#ffffff') { c.strokeStyle = C.dark; c.lineWidth = 1.6; c.stroke(); }
  if (L.apron && !white) shape(c, 'M-8-32H8L11-13Q0-10-11-13Z', L.apron);
  if (L.tie && !white) shape(c, 'M-3-42H4L2-37 4-25 1-21-2-25 0-37Z', L.tie);
  if (L.buttons) for (const y of [-34, -27, -20]) el(c, 4, y, 1.7, 1.7, C.gold);
  if (L.shawl) ln(c, [[-7, -40], [7, -40]], 6, L.shawl);
  // 手
  const dark = coat === '#ffffff' ? C.shade : coat;
  c.globalAlpha = 1;
  const arm = (x, pts) => { ln(c, pts, 6.5, dark === coat ? shadeOf(coat) : dark); const [hx, hy] = pts.at(-1); el(c, hx, hy, 3.4, 3.4, C.skin); void x; };
  if (pray) { arm(0, [[-6, -36], [3, -29], [11, -33]]); arm(0, [[5, -36], [8, -29], [12, -33]]); }
  else if (run) { arm(0, [[-7, -36], [-15, -30], [-17, -37]]); arm(0, [[6, -36], [17, -40], [23, -46]]); }
  else if (pose.up) { arm(0, [[-8, -37], [-14, -46], [-11, -56]]); arm(0, [[8, -37], [14, -46], [11, -56]]); }
  else { arm(0, [[-8, -36], [-11, -28], [-9 - s * 4, -20]]); arm(0, held ? [[7, -36], [12, -30], [17, -34]] : [[7, -36], [11, -28], [10 + s * 4, -20]]); }
  if (L.bag && !run) { c.fillStyle = L.bag; c.strokeStyle = C.ink; c.lineWidth = 1.4; c.beginPath(); c.rect(-16 - s * 4, -20, 13, 11); c.fill(); c.stroke(); }
  if (L.stick && !run) ln(c, [[14, -24], [17, 0]], 2.6, C.wood);
  c.translate(1, -55 + (pose.nod ?? 0));
  head(c, L, { eyes, mouth, look: pose.look ?? 0.45, snow });
  if (held && ['wool', 'hat', 'cap'].includes(held.kind)) { c.translate(0, -11); thingInAir(c, held); }
  else if (held?.kind === 'scarf') { ln(c, [[-9, 14], [9, 14]], 7, C.red); ln(c, [[-7, 15], [-14 - s * 3, 26]], 6, C.red); }
  else if (held) { c.translate(pose.blind ? 6 : pose.edge ? 5 : 19, pose.blind ? 0 : 19); if (p.face < 0) c.scale(-1, 1); if (pose.blind) c.scale(1.35, 1.35); thingInAir(c, held, pose.blind ? 0.1 : 0); }
  if (pose.cake) { c.translate(18, 18); cake(c); }
  c.restore();
}
function shadeOf(hex) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.round(v * 0.8).toString(16).padStart(2, '0');
  return hex === C.ink ? '#3a3342' : `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`;
}
export function cake(c) {
  shape(c, 'M-9 0Q-4-8 5-5L11-9 10 0 11 8 5 4Q-4 8-9 0Z', '#d98a3d');
  el(c, -4, -1.500, 1.300, 1.300, C.ink); ln(c, [[1, -3], [2, 0], [1, 3]], 1.4, '#9c5a20');
}
export function dog(c, p, { step, moving, wag, cakeIn }) {
  c.save();
  c.scale(p.face ?? 1, 1);
  const s = moving ? Math.sin(step / 4.5) * 7 : 0;
  for (const [x, d] of [[-13, s], [-8, -s], [9, -s], [13, s]]) ln(c, [[x, -11], [x + d, -1]], 4.500, '#d9883b');
  ln(c, [[-16, -20], [-23, -28 + Math.sin(wag) * 5], [-18, -33 + Math.sin(wag) * 5]], 5, '#d9883b');
  shape(c, 'M-18-22Q0-27 15-22L16-9Q0-5-18-10Z', '#e79a4a');
  shape(c, 'M-9-9Q2-6 14-9L15-12Q0-8-9-12Z', '#ffffff');
  shape(c, 'M9-20L8-38 14-45 18-38 25-39 26-30 35-26Q34-19 24-19L18-16Z', '#e79a4a');
  shape(c, 'M22-26L35-26Q34-19 24-19Z', '#ffffff');
  shape(c, 'M8-37L10-46 17-39Z', '#a4623a');
  el(c, 24, -32, 1.900, 2.200, C.ink); el(c, 34, -26, 2.600, 2.200, C.ink); ln(c, [[10, -19], [18, -15]], 3.500, C.red);
  if (cakeIn) { c.translate(33, -20); cake(c); }
  c.restore();
}
