/*
 * 送る絵（1280×800）。どんどん遊ぶは、解いたばかりの盤で寝ているねこ。
 * 今日の問題は答えが1つなので、ねこの場所は見せず、空のひなたと時間だけにする。
 */
const FILLS = ['#f7cfae', '#bfe3c6', '#c7d8f4', '#f4c6d6', '#ebe0a8', '#d8cdf2', '#b6e3e1', '#e9c9b9', '#d9e8b4', '#c9cdd6'];
const INK = '#1b1c22';
const SANS = "-apple-system, 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', Meiryo, sans-serif";

function neko(c, x, y, size, color = INK) {
  c.save();
  c.translate(x, y);
  c.scale(size / 40, size / 40);
  c.fillStyle = color;
  c.strokeStyle = color;
  c.fill(new Path2D('M7.5 29.5c0-6.6 5.6-11.5 13-11.5 6.9 0 12 4.2 12 9.6 0 2.4-1.2 4.1-3 5H11.2c-2.2 0-3.7-1.2-3.7-3.1z'));
  c.fill(new Path2D('M6 24.6 7.3 15l5.2 4.6zM14.8 18.7l4.4-5.6 1.4 6.4z'));
  c.beginPath();
  c.arc(13.2, 24, 7, 0, 7);
  c.fill();
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  c.stroke(new Path2D('M31.6 30.8c3.2.3 4.9-1.9 3.9-4.4'));
  c.restore();
}
function board(c, p, x, y, size, cats) {
  const n = p.n;
  const s = size / n;
  for (let i = 0; i < n * n; i++) {
    c.fillStyle = FILLS[p.regions[i] % 10];
    c.fillRect(x + (i % n) * s, y + ((i / n) | 0) * s, s + 0.7, s + 0.7);
  }
  c.strokeStyle = INK;
  c.lineWidth = Math.max(3, s * 0.07);
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < n * n; i++) {
    const px = x + (i % n) * s;
    const py = y + ((i / n) | 0) * s;
    if (i % n < n - 1 && p.regions[i] !== p.regions[i + 1]) {
      c.moveTo(px + s, py);
      c.lineTo(px + s, py + s);
    }
    if (i < n * (n - 1) && p.regions[i] !== p.regions[i + n]) {
      c.moveTo(px, py + s);
      c.lineTo(px + s, py + s);
    }
  }
  c.stroke();
  c.lineWidth = Math.max(5, s * 0.1);
  c.beginPath();
  c.roundRect(x, y, size, size, 10);
  c.stroke();
  for (const i of cats || []) {
    const px = x + (i % n) * s;
    const py = y + ((i / n) | 0) * s;
    neko(c, px + s * 0.06, py + s * 0.04, s * 0.9);
    c.fillStyle = INK;
    c.font = `800 ${s * 0.26}px ${SANS}`;
    c.textAlign = 'center';
    c.fillText('z', px + s * 0.72, py + s * 0.3);
  }
}
function sheet() {
  const cv = document.createElement('canvas');
  cv.width = 1280;
  cv.height = 800;
  const c = cv.getContext('2d');
  c.fillStyle = '#fff7ad';
  c.fillRect(0, 0, 1280, 800);
  c.textBaseline = 'alphabetic';
  return [cv, c];
}

/** 解いたばかりの盤と、この回に寝かせたねこの数（1匹ずつ描く）。 */
export function photoOfBoard(p, cats, sleeping) {
  const [cv, c] = sheet();
  board(c, p, 560, 50, 700, cats);
  c.fillStyle = INK;
  c.textAlign = 'left';
  c.font = `800 150px ${SANS}`;
  const num = String(sleeping);
  c.fillText(num, 56, 200);
  const w = c.measureText(num).width;
  c.font = `800 60px ${SANS}`;
  c.fillText('匹、', 70 + w, 200);
  c.fillText('寝かせました', 60, 285);
  // 数えられるように、1匹ずつならべる
  const cols = sleeping > 60 ? 10 : sleeping > 24 ? 8 : sleeping > 12 ? 6 : 4;
  const size = Math.min(110, 460 / cols);
  const most = Math.floor(420 / (size * 0.72)) * cols;
  for (let i = 0; i < Math.min(sleeping, most); i++) neko(c, 50 + (i % cols) * size, 320 + Math.floor(i / cols) * size * 0.72, size);
  return cv.toDataURL('image/jpeg', 0.85);
}

/** 今日の3問。盤だけを見せて、ねこの場所は言わない。 */
export function photoOfDay(boards, results, clock) {
  const [cv, c] = sheet();
  const gap = 40;
  const size = 370;
  boards.slice(0, 3).forEach((p, i) => {
    const x = 45 + i * (size + gap);
    board(c, p, x, 190, size, null);
    const r = results[i];
    neko(c, x + size - 150, 72, 150);
    c.fillStyle = INK;
    c.textAlign = 'left';
    c.font = `800 40px ${SANS}`;
    c.fillText(`${i + 1}問目`, x + 4, 165);
    c.textAlign = 'center';
    c.font = `800 92px ${SANS}`;
    c.fillText(clock(r.t), x + size / 2, 668);
    c.font = `700 36px ${SANS}`;
    c.fillText(r.h ? `ヒント${r.h}回` : 'ヒントなし', x + size / 2, 722);
  });
  return cv.toDataURL('image/jpeg', 0.85);
}
