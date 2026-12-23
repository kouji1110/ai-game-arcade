/*
 * 送る絵（1280×800）。ポスターと同じ板の間に、ななめに落ちた窓の光。
 * どんどん遊ぶは、解いたばかりの盤で、ねこがひなたの形に寝ているところ。
 * 今日の問題は答えが1つなので、ねこの場所は見せず、3枚の光と時間だけにする。
 */
import { BAR, CAT, FACE, GOLD, LIGHTS, floor, meltOf } from './hinata.js';

const FONT = "Maru, 'Hiragino Maru Gothic ProN', 'Hiragino Sans', 'Noto Sans JP', sans-serif";
const PINK = '#d97a55';
const LINE = '#ffc44d';

function sheet() {
  const cv = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const c = cv.getContext('2d');
  floor(c, 1280, 800, 150, -0.12);
  c.lineCap = c.lineJoin = 'round';
  return [cv, c];
}
function face(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s / 40, s / 40);
  c.fillStyle = CAT;
  c.fill(new Path2D(FACE.ears));
  c.fillStyle = PINK;
  c.fill(new Path2D(FACE.inner));
  c.fill(new Path2D(FACE.nose));
  c.strokeStyle = LINE;
  c.lineWidth = 1.7;
  for (const k of ['eyes', 'mouth', 'whisk']) c.stroke(new Path2D(FACE[k]));
  c.restore();
}
/** 盤。cats があれば、その形に伸びたねこも描く。 */
function board(c, p, s, cats) {
  const n = p.n;
  const at = (i) => [(i % n) * s, ((i / n) | 0) * s];
  for (let i = 0; i < n * n; i++) {
    c.fillStyle = LIGHTS[p.regions[i] % 10];
    c.fillRect(...at(i), s + 0.7, s + 0.7);
  }
  c.strokeStyle = BAR;
  c.lineWidth = Math.max(4, s * 0.12);
  c.beginPath();
  for (let i = 0; i < n * n; i++) {
    const [x, y] = at(i);
    if (i % n < n - 1 && p.regions[i] !== p.regions[i + 1]) {
      c.moveTo(x + s, y);
      c.lineTo(x + s, y + s);
    }
    if (i < n * (n - 1) && p.regions[i] !== p.regions[i + n]) {
      c.moveTo(x, y + s);
      c.lineTo(x + s, y + s);
    }
  }
  c.stroke();
  for (const cell of cats || []) {
    const mid = (i) => at(i).map((v) => v + s / 2);
    const m = meltOf(p.regions, n, cell);
    c.strokeStyle = c.fillStyle = CAT;
    c.lineWidth = s * 0.77;
    c.beginPath();
    c.moveTo(...mid(cell));
    c.lineTo(mid(cell)[0] + 0.1, mid(cell)[1]);
    for (const [a, b] of m.line) {
      c.moveTo(...mid(a));
      c.lineTo(...mid(b));
    }
    c.stroke();
    for (const [i] of m.fill) c.fillRect(...mid(i), s, s);
    if (m.tail.length) {
      c.strokeStyle = '#4a3830';
      c.lineWidth = s * 0.07;
      c.beginPath();
      m.tail.forEach((i) => c.lineTo(mid(i)[0], mid(i)[1] + s * 0.18));
      c.stroke();
    }
    face(c, ...at(cell), s);
  }
}
/** 床にななめに落ちた形にして描く。 */
function slant(c, x, y, draw) {
  c.save();
  c.transform(1, -0.12, -0.15, 1, x, y);
  draw();
  c.restore();
}
function write(c, t, x, y, size, color = GOLD, align = 'left') {
  c.font = `900 ${size}px ${FONT}`;
  c.textAlign = align;
  c.fillStyle = color;
  c.fillText(t, x, y);
  return c.measureText(t).width;
}

/** 解いたばかりの盤と、この回に寝かせたねこの数。 */
export function photoOfBoard(p, cats, sleeping) {
  const [cv, c] = sheet();
  slant(c, 600, 148, () => board(c, p, 600 / p.n, cats));
  const w = write(c, String(sleeping), 56, 236, 200);
  write(c, '匹', 66 + w, 236, 84);
  write(c, '寝ました', 62, 344, 84);
  return cv.toDataURL('image/jpeg', 0.86);
}

/** 今日の3問。盤だけを見せて、ねこの場所は言わない。 */
export function photoOfDay(boards, results, clock) {
  const [cv, c] = sheet();
  boards.slice(0, 3).forEach((p, i) => {
    const x = 92 + i * 400;
    slant(c, x, 252, () => board(c, p, 330 / p.n, null));
    write(c, clock(results[i].t), x + 128, 700, 96, GOLD, 'center');
    write(c, results[i].h ? `ヒント${results[i].h}回` : `${p.n}匹`, x + 128, 756, 38, GOLD, 'center');
  });
  write(c, '今日の3問', 56, 130, 100);
  return cv.toDataURL('image/jpeg', 0.86);
}
