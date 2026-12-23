/*
 * 送る絵（1280×800）。詰め終えた重箱を、そのまま上から撮る。役のできた列には、名前を書いた白木の札。
 * 箱と箸と水引はおせちの格で変わる: ふだんのお弁当はアルミの弁当箱に輪ゴムと割りそこねた割り箸、
 * 家宝の重箱は黒塗りに金と祝い箸。料理は urushi.js の絵（ctx と tall を一時的に差しかえる）。
 */
'use strict';

function jubakoPhoto() {
  const cv = document.createElement('canvas');
  cv.width = 1280;
  cv.height = 800;
  const keep = { ctx, tall };
  try {
    ctx = cv.getContext('2d');
    tall = false;
    jubakoScene();
    return cv.toDataURL('image/jpeg', 0.85);
  } finally {
    ctx = keep.ctx;
    tall = keep.tall;
  }
}

// 格ごとの、敷きもの・箱のふち・箱の中・仕切り
const JUBAKO_LOOKS = [
  { cloth: '#cdd8e6', rim: '#aeb6c2', inner: '#8f98a6', cell: '#e4e8ee', line: '#e9edf3' },
  { cloth: '#e9dfc8', rim: '#a87840', inner: '#7a5128', cell: '#d9b27a', line: '#c99b5d' },
  { cloth: '#d9c8a4', rim: '#8e1218', inner: '#5e0b10', cell: '#c8262a', line: '#d8553f' },
  { cloth: '#8e1218', rim: '#140d0c', inner: '#0d0807', cell: '#a8161c', line: '#d9a441' },
  { cloth: '#140d0c', rim: '#0d0807', inner: '#0d0807', cell: '#a8161c', line: '#e9bb5a' },
];

function jubakoScene() {
  const rank = final.rank;
  const look = JUBAKO_LOOKS[rank];
  const fill = (x, y, w, h, r, color) => {
    ctx.fillStyle = color;
    rr(x, y, w, h, r);
    ctx.fill();
  };
  const edge = (x, y, w, h, r, color, line) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    rr(x, y, w, h, r);
    ctx.stroke();
  };
  ctx.fillStyle = look.cloth;
  ctx.fillRect(0, 0, 1280, 800);
  if (rank === 0) {
    // お弁当をつつむ、格子の布
    ctx.fillStyle = 'rgba(75,100,140,0.16)';
    for (let x = 0; x < 1280; x += 80) ctx.fillRect(x, 0, 40, 800);
    for (let y = 0; y < 800; y += 80) ctx.fillRect(0, y, 1280, 40);
  }

  const B = 30;
  const SIZE = 684;
  const round = rank === 0 ? 90 : 18;
  fill(B, B, SIZE, SIZE, round, look.rim);
  edge(B + 3, B + 3, SIZE - 6, SIZE - 6, round - 3, look.line, 5);
  if (rank >= 3) edge(B + 13, B + 13, SIZE - 26, SIZE - 26, round - 8, look.line, 2);
  fill(B + 20, B + 20, SIZE - 40, SIZE - 40, Math.max(6, round - 20), look.inner);

  const cell = 154;
  const pitch = 160;
  const g = B + (SIZE - (pitch * 3 + cell)) / 2;
  for (let i = 0; i < 16; i++) {
    const x = g + (i & 3) * pitch;
    const y = g + (i >> 2) * pitch;
    const r = rank === 0 ? 30 : 8;
    // 今日の札はだれでも同じ。数を見せると詰め方の写しになるので、料理だけをぎっしり詰める
    ctx.save();
    rr(x, y, cell, cell, r);
    ctx.clip();
    ctx.drawImage(uruPicture({ s: board[i].s, n: 0 }, i + 1), x, y, cell, cell);
    ctx.restore();
    edge(x, y, cell, cell, r, look.line, 3);
  }

  // 役の名前を書いた札を、箱のふちに立てる
  LINES.map((l) => evalLine(l.map((i) => board[i]))).forEach((r, li) => {
    if (!r.total) return;
    const name = r.pts ? r.name : '四色';
    const mid = g + (li % 4) * pitch + cell / 2;
    const [back, fg] = tagLook(r.total);
    ctx.font = `800 27px ${KAI}`;
    const w = li < 4 ? ctx.measureText(name).width + 34 : 150;
    const [x, y] = li < 4 ? [B + SIZE - 12, mid - 26] : [mid - 75, B + SIZE - 12];
    fill(x, y, w, 52, 4, back);
    edge(x, y, w, 52, 4, r.total >= 150 ? '#d9a441' : '#140d0c', 2.5);
    kai(name, x + w / 2, y + 36, 27, fg, 'center', w - 16);
  });

  // 右に、のし紙。格の名前と水引
  const name = RANKS[rank].name;
  const [nx, nw] = [932, 180];
  ctx.fillStyle = '#fbf4e4';
  ctx.fillRect(nx, 30, nw, 740);
  ctx.save();
  ctx.beginPath();
  ctx.rect(nx, 30, nw, 740);
  ctx.clip();
  drawNoshi(nx, 30, nw, 228, rank, 1, 0.62);
  ctx.restore();
  kai(`${final.total}`, nx + nw / 2, 118, 78, '#b3151b', 'center', nw - 24);
  const step = Math.min(82, 540 / name.length);
  const top = 494 - (name.length * step) / 2;
  [...name].forEach((ch, i) => kai(ch, nx + nw / 2, top + i * step + step * 0.82, step * 0.94, '#140d0c', 'center'));

  if (rank === 0) jubakoBrokenSticks(fill);
  else jubakoSticks(fill, rank);
}

// 割りそこねた割り箸
function jubakoBrokenSticks(fill) {
  ctx.save();
  ctx.translate(1198, 400);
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
  ctx.translate(1198, 400);
  ctx.rotate(0.1);
  const wood = rank >= 3 ? '#f1dcae' : '#c99d62';
  for (const x of [-18, 8]) fill(x, -320, 12, 640, 6, wood);
  if (rank >= 2) {
    fill(-40, -40, 80, 300, 8, '#ffffff');
    fill(-40, 66, 80, 26, 0, '#c23b32');
    fill(-40, 98, 80, rank >= 3 ? 12 : 6, 0, rank >= 3 ? '#d1a03a' : '#c23b32');
    if (rank >= 3) kai('寿', 0, 42, 52, '#c23b32', 'center');
  }
  ctx.restore();
}
