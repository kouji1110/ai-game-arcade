/*
 * 送る絵（1280×800）。詰め終えた重箱を、そのまま上から撮る。
 * 役のできた列には黄色い帯。箱と箸はおせちの格で変わる:
 * ふだんのお弁当はアルミの弁当箱と割りそこねた割り箸、家宝の重箱は黒塗りに金と祝い箸。
 * ゲームの皿の絵（DISH）を使うので、本体の ctx・C・tall を一時的に差しかえる。
 */
'use strict';

function jubakoPhoto() {
  const cv = document.createElement('canvas');
  cv.width = 1280;
  cv.height = 800;
  const keep = { ctx, tall, C: Object.assign({}, C) };
  try {
    ctx = cv.getContext('2d');
    tall = false;
    Object.assign(C, THEMES.light);
    jubakoScene();
    return cv.toDataURL('image/jpeg', 0.85);
  } finally {
    ctx = keep.ctx;
    tall = keep.tall;
    Object.assign(C, keep.C);
  }
}

// 格ごとの、敷きもの・箱のふち・箱の中・仕切り
const JUBAKO_LOOKS = [
  { cloth: '#e3e9f2', rim: '#aeb6c2', inner: '#c9d0da', cell: '#eef1f5', line: '#8f98a6' },
  { cloth: '#e6e8ec', rim: '#b98d58', inner: '#d6b07c', cell: '#f8ecd6', line: '#8a6437' },
  { cloth: '#f3f4f6', rim: '#9e2f2a', inner: '#c0443b', cell: '#fff8f0', line: '#6f1f1c' },
  { cloth: '#f3e9e7', rim: '#1d1a1f', inner: '#a5302b', cell: '#fffaf2', line: '#d1a03a' },
  { cloth: '#a8302b', rim: '#141216', inner: '#211d22', cell: '#fffaf0', line: '#e3b54a' },
];

function jubakoScene() {
  const rank = final.rank;
  const look = JUBAKO_LOOKS[rank];
  const fill = (x, y, w, h, r, color) => {
    ctx.fillStyle = color;
    rr(x, y, w, h, r);
    ctx.fill();
  };
  ctx.fillStyle = look.cloth;
  ctx.fillRect(0, 0, 1280, 800);
  if (rank === 0) {
    // お弁当をつつむ、格子の布
    ctx.fillStyle = 'rgba(75,100,140,0.14)';
    for (let x = 0; x < 1280; x += 80) ctx.fillRect(x, 0, 40, 800);
    for (let y = 0; y < 800; y += 80) ctx.fillRect(0, y, 1280, 40);
  }

  const B = 36;
  const SIZE = 674;
  const round = rank === 0 ? 96 : 34;
  fill(B, B, SIZE, SIZE, round, look.rim);
  if (rank >= 3) {
    ctx.strokeStyle = look.line;
    ctx.lineWidth = 4;
    rr(B + 7, B + 7, SIZE - 14, SIZE - 14, round - 6);
    ctx.stroke();
  }
  fill(B + 14, B + 14, SIZE - 28, SIZE - 28, round - 12, look.inner);

  const cell = 148;
  const pitch = 156;
  const g = B + (SIZE - (pitch * 3 + cell)) / 2;

  // 役のできた列は、箱の外まで黄色い帯
  const res = LINES.map((l) => evalLine(l.map((i) => board[i])));
  res.forEach((r, li) => {
    if (!r.total) return;
    const k = li % 4;
    const thick = r.total >= 50 ? 64 : 30;
    const at = g + k * pitch + cell / 2 - thick / 2;
    if (li < 4) fill(B - 14, at, SIZE + 44, thick, thick / 2, '#ffe500');
    else fill(at, B - 14, thick, SIZE + 38, thick / 2, '#ffe500');
  });

  for (let i = 0; i < 16; i++) {
    const x = g + (i & 3) * pitch;
    const y = g + (i >> 2) * pitch;
    fill(x, y, cell, cell, rank === 0 ? 34 : 18, look.cell);
    // 今日の札はだれでも同じ。数を見せると詰め方の写しになるので、色ごとに料理を1つだけ盛る
    const { s: suit, n } = board[i];
    fill(x + 5, y + 5, cell - 10, cell - 10, rank === 0 ? 30 : 15, C.suits[suit].soft);
    SU = C.suits[suit];
    DISH[suit](x + cell / 2, y + cell / 2, cell * 0.27, hash(suit * 97 + n * 13));
  }

  // 役の名前（帯の先）
  res.forEach((r, li) => {
    if (!r.total) return;
    const name = r.pts ? r.name : '四色';
    const k = li % 4;
    const mid = g + k * pitch + cell / 2;
    ctx.font = `800 24px ${SANS}`;
    if (li < 4) {
      const w = ctx.measureText(name).width + 28;
      fill(B + SIZE + 12, mid - 22, w, 44, 22, '#ffe500');
      txt(name, B + SIZE + 12 + w / 2, mid + 9, 24, '#0f1014', 'center');
    } else {
      fill(mid - 74, B + SIZE + 14, 148, 44, 22, '#ffe500');
      txt(name, mid, B + SIZE + 45, 24, '#0f1014', 'center', 'bold', 134);
    }
  });

  // 格の名前を、たての札に
  const name = RANKS[rank].name;
  const step = Math.min(84, 640 / name.length);
  const size = step * 0.9;
  const top = 400 - (name.length * step) / 2;
  fill(946, top - 34, 140, name.length * step + 68, 24, '#ffffff');
  [...name].forEach((ch, i) => txt(ch, 1016, top + i * step + size * 0.88, size, '#0f1014', 'center'));

  if (rank === 0) jubakoBrokenSticks(fill);
  else jubakoSticks(fill, rank);
}

// 割りそこねた割り箸
function jubakoBrokenSticks(fill) {
  ctx.save();
  ctx.translate(1175, 400);
  ctx.rotate(0.14);
  ctx.fillStyle = '#d9b77f';
  ctx.beginPath();
  // 左の1本は、太いところを持っていかれた
  ctx.moveTo(-34, -300);
  ctx.lineTo(2, -300);
  ctx.lineTo(1, -170);
  ctx.lineTo(-10, -190);
  ctx.lineTo(-14, -120);
  ctx.lineTo(-18, 300);
  ctx.lineTo(-28, 300);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, -238);
  ctx.lineTo(26, -252);
  ctx.lineTo(30, 300);
  ctx.lineTo(19, 300);
  ctx.lineTo(10, -170);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// 箸と箸袋。家宝の重箱は、紅白に金の祝い箸
function jubakoSticks(fill, rank) {
  ctx.save();
  ctx.translate(1175, 400);
  ctx.rotate(0.1);
  const wood = rank >= 3 ? '#f1dcae' : '#c99d62';
  for (const x of [-18, 8]) fill(x, -320, 12, 640, 6, wood);
  if (rank >= 2) {
    fill(-40, -40, 80, 300, 8, '#ffffff');
    fill(-40, 66, 80, 26, 0, '#c23b32');
    fill(-40, 98, 80, rank >= 3 ? 12 : 6, 0, rank >= 3 ? '#d1a03a' : '#c23b32');
    if (rank >= 3) txt('寿', 0, 40, 48, '#c23b32', 'center');
  }
  ctx.restore();
}
