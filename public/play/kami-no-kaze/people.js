/** 参道の人たち。足もとが (0,0)、おとなは背が 64。色は、ポスターの中の色だけ */
export const C = { ink: '#1f1a24', sky: '#b9e6d8', deep: '#5fb3a1', dark: '#2b7568', snow: '#ffffff', shade: '#dcf1ea', red: '#e2412b', skin: '#f6bf98', blush: '#ee8a6d', gold: '#f3b52e', wood: '#a4623a' };
export const LOOKS = {
  oji: { coat: '#8b5a3c', hair: 'none', brow: true },
  ko: { coat: C.red, hair: 'short', kid: true },
  obasan: { coat: '#7d5ba6', hair: 'perm', bag: C.gold },
  gakusei: { coat: C.ink, hair: 'short', shawl: '#ffffff' },
  kaisha: { coat: '#34507c', hair: 'side', tie: C.red, bag: C.ink, glasses: true },
  unten: { coat: '#2b7568', hair: 'short', buttons: true },
  mina: { coat: '#f08a3c', hair: 'long' },
  ryo: { coat: '#4f8f4a', hair: 'mop' },
  mise: { coat: '#ffffff', hair: 'band', apron: C.red },
  yase: { coat: '#ec7fa0', hair: 'bun', wide: 1.35 },
  shiori: { coat: C.gold, hair: 'tails', kid: true },
  jii: { coat: '#6d7d8c', hair: 'white', stick: true, brow: true },
  taku: { coat: '#3f7fd0', hair: 'bowl', kid: true },
  haha: { coat: '#b8405e', hair: 'bun', bag: '#ffffff' },
  neru: { coat: '#5c6b3f', hair: 'white', brow: true },
  baa: { coat: '#9a78b8', hair: 'whitebun', shawl: '#ffffff' },
  mago: { coat: '#3aa3b8', hair: 'short', kid: true },
  yuka: { coat: '#f3a0b4', hair: 'bob', shawl: C.red },
  kane: { coat: C.gold, hair: 'side', tie: C.ink, moustache: true, wide: 1.2 },
  kamisama: { coat: '#ffffff', hair: 'god' },
};
const HAIR = { white: '#ffffff', whitebun: '#f3eef7', god: '#ffffff' };
const el = (c, x, y, a, b, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
const ln = (c, pts, w, s) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const shape = (c, d, f) => { c.fillStyle = f; c.fill(new Path2D(d)); };

/** 顔。まん中が (0,0)、半径 15。look は右向き */
export function head(c, L, { eyes = 'open', mouth = '', look = 0.3, snow = false } = {}) {
  const hair = HAIR[L.hair] ?? '#3a2a2a';
  const h = L.hair;
  if (h === 'long') shape(c, 'M-17-4Q-18-19 0-19T17-4V16Q12 20 8 14H-8Q-14 20-17 16Z', hair);
  if (h === 'bob') shape(c, 'M-18-3Q-18-19 0-19T18-3V10H-18Z', hair);
  if (h === 'tails') { el(c, -18, 2, 5.5, 9, hair); el(c, 18, 2, 5.5, 9, hair); }
  if (h === 'bun' || h === 'whitebun') el(c, -4, -19, 7.5, 6.5, hair);
  if (h === 'god') shape(c, 'M-13 2Q-22 26-2 38 20 26 13 2Z', '#ffffff');
  if (h === 'perm') for (let i = 0; i < 8; i++) el(c, Math.cos(2.7 + i * 0.52) * 14, Math.sin(2.7 + i * 0.52) * 14 - 1, 7.5, 7.5, '#5d4a7a');
  el(c, 0, 0, 15, 15, C.skin);
  el(c, -15 + look * 3, 1, 3, 4, C.skin);
  if (h === 'none') { el(c, 3, -9, 5, 2.4, '#ffe3cd'); }
  else if (h === 'perm') shape(c, 'M-15-3Q-13-16 0-16T15-3Q8-9 0-9T-15-3Z', '#5d4a7a');
  else if (h === 'bowl') shape(c, 'M-16-2Q-16-17 0-17T16-2L-16-4Z', hair);
  else if (h === 'side') shape(c, 'M-16 0Q-17-17 1-17 16-16 15-3 9-10-6-11-13-8-13 1Z', hair);
  else if (h === 'mop') shape(c, 'M-16 1L-18-8-13-10-14-18-6-15 0-20 5-15 13-17 12-9 17-7 15-1Q8-8-2-7L-12-5Z', hair);
  else if (h === 'band') { shape(c, 'M-15-4Q-14-17 0-17T15-4Z', hair); shape(c, 'M-16-9H16V-3H-16Z', '#ffffff'); }
  else if (h === 'god') shape(c, 'M-8-13Q-12-26 0-32 12-26 8-13Z', C.ink);
  else shape(c, 'M-15.500 0Q-17-17 0-17T15.500 0Q10-8 0-8T-15.500 0Z', hair);
  const x = look * 5;
  if (eyes === 'blind') return;
  if (eyes === 'closed' || eyes === 'happy') {
    const k = eyes === 'happy' ? -1 : 1;
    c.strokeStyle = C.ink; c.lineWidth = 2; c.lineCap = 'round';
    for (const s of [-5.5, 5.5]) { c.beginPath(); c.arc(x + s, 1 - k * 1.5, 3, k > 0 ? 0.2 : 3.3, k > 0 ? 2.94 : 6.1); c.stroke(); }
  } else {
    const r = eyes === 'wide' ? 3 : 2;
    el(c, x - 5.5, 0, r, r * 1.2, C.ink); el(c, x + 5.5, 0, r, r * 1.2, C.ink);
  }
  if (L.brow) { ln(c, [[x - 9, -6], [x - 3, -5]], 2.6, h === 'none' ? C.ink : '#cfd6d6'); ln(c, [[x + 3, -5], [x + 9, -6]], 2.6, h === 'none' ? C.ink : '#cfd6d6'); }
  if (L.glasses) { c.strokeStyle = C.ink; c.lineWidth = 1.3; for (const s of [-5.5, 5.5]) c.strokeRect(x + s - 4, -4, 8, 7.5); }
  el(c, x - 9.500, 5.500, 2.700, 1.800, C.blush); el(c, x + 9.500, 5.500, 2.700, 1.800, C.blush);
  if (L.moustache) shape(c, `M${x} 5q-8-3-9 3 6 1 9-1 3 2 9 1-1-6-9-3Z`, C.ink);
  if (mouth === 'o') el(c, x, 9, 3, 3.6, '#7a2418');
  else if (mouth === 'smile') { c.fillStyle = '#7a2418'; c.beginPath(); c.arc(x, 6.5, 4.6, 0, Math.PI); c.fill(); }
  else if (!L.moustache) ln(c, [[x - 2, 8.5], [x + 2, 8.5]], 1.8, C.ink);
  if (snow) shape(c, 'M-17-5Q-14-25 0-24T17-5Q12-10 7-6 1-11-5-6-11-10-17-5Z', '#ffffff');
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
