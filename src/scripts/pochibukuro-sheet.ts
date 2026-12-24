/** ぽち袋の A4 の1枚と、作り方の小さな絵。長さは mm。画面の小さな絵も、印刷も、PDF も、この1つで描く。 */
import {
  A4, FLAP, FOOT, RULER, WIDTH, chinHeight, chinOutline, foldLinesOf, glueAreas, place,
  type Animal, type Point,
} from '../lib/pochibukuro';
import { FONT, INK, drawChin, drawEnvelope, drawHead, headPath } from './pochibukuro-art';

type Ctx = CanvasRenderingContext2D;
export interface Envelope {
  animal: Animal;
  name: string;
}

function outline(g: Ctx, pts: readonly Point[]) {
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.closePath();
}
function line(g: Ctx, pts: readonly Point[], width = 0.3, dash: number[] = [], color = INK) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.setLineDash(dash);
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.stroke();
  g.setLineDash([]);
}
function text(g: Ctx, words: string, x: number, y: number, size: number, align: CanvasTextAlign = 'left', weight = 500, color = INK) {
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  g.fillStyle = color;
  g.fillText(words, x, y);
}

/** 顔の紙。口より下は白いまま */
function headPiece(g: Ctx, a: Animal) {
  drawHead(g, a);
  g.strokeStyle = INK;
  g.lineWidth = 0.3;
  headPath(g, a);
  g.stroke();
}

/** 下あごの紙。のりしろを広げたまま */
function chinPiece(g: Ctx, e: Envelope) {
  const pts = chinOutline(e.animal);
  drawChin(g, e.animal, e.name, false);
  for (const area of glueAreas(e.animal)) {
    g.save();
    outline(g, area);
    g.clip();
    for (let x = -130; x < 60; x += 2.6) line(g, [[x, -2], [x + 90, 88]], 0.2, [], '#9a9ca6');
    g.restore();
  }
  const h = chinHeight(e.animal);
  for (const [x, y, turn] of [[-WIDTH / 2 - FLAP / 2, h / 2 - 6, -Math.PI / 2], [WIDTH / 2 + FLAP / 2, h / 2 - 6, Math.PI / 2], [0, h + FLAP / 2, 0]] as const) {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.fillStyle = '#fff';
    g.fillRect(-6, -2.3, 12, 4.6);
    text(g, 'のり', 0, 1.3, 3.8, 'center', 800);
    g.restore();
  }
  outline(g, pts);
  g.strokeStyle = INK;
  g.lineWidth = 0.3;
  g.stroke();
  for (const fold of foldLinesOf(e.animal)) line(g, fold, 0.35, [2.2, 1.6]);
}

function arrow(g: Ctx, from: Point, to: Point, bend = 0) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const len = Math.hypot(dx, dy);
  const mid: Point = [(from[0] + to[0]) / 2 - (dy / len) * bend, (from[1] + to[1]) / 2 + (dx / len) * bend];
  const t = Math.atan2(to[1] - mid[1], to[0] - mid[0]);
  const paint = (color: string, width: number) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(...from);
    g.quadraticCurveTo(...mid, ...to);
    g.moveTo(to[0] - 2.6 * Math.cos(t - 0.6), to[1] - 2.6 * Math.sin(t - 0.6));
    g.lineTo(...to);
    g.lineTo(to[0] - 2.6 * Math.cos(t + 0.6), to[1] - 2.6 * Math.sin(t + 0.6));
    g.stroke();
  };
  paint('#fff', 2.6);
  paint(INK, 0.9);
  g.lineCap = 'butt';
}

export const STEPS: readonly [string, string][] = [
  ['2枚を外の線で切る', '点線は切らない'],
  ['下あごののりしろ3つを', '後ろへ折る'],
  ['のりをぬって顔にはる', '下のはしをそろえる'],
  ['三つ折りのお札を底まで', '出た先を前へ折ると舌'],
];
/** 作り方の絵1つの大きさ（mm） */
export const STEP_BOX = { w: 46, h: 38 } as const;

/** 作り方の絵。(0,0) は STEP_BOX の左上 */
export function drawStep(g: Ctx, n: number, e: Envelope): void {
  const a = e.animal;
  const blank = { animal: a, name: '' };
  g.save();
  const at = (x: number, y: number, k: number, draw: () => void) => {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    draw();
    g.restore();
  };
  if (n === 0) {
    at(12, 17, 0.2, () => headPiece(g, a));
    at(33, 10, 0.2, () => chinPiece(g, blank));
    // はさみ
    g.strokeStyle = INK;
    g.lineWidth = 0.9;
    for (const [x, y] of [[29, 34], [37, 34]] as const) {
      g.beginPath();
      g.arc(x, y, 2.3, 0, Math.PI * 2);
      g.stroke();
    }
    line(g, [[30.4, 32.2], [37.5, 25.5]], 1.1);
    line(g, [[35.6, 32.2], [28.5, 25.5]], 1.1);
  } else if (n === 1) {
    at(23, 7, 0.3, () => chinPiece(g, blank));
    arrow(g, [6, 16], [15, 17], -4);
    arrow(g, [40, 16], [31, 17], 4);
    arrow(g, [23, 36], [23, 28], 0);
  } else if (n === 2) {
    at(17, 18, 0.23, () => headPiece(g, a));
    at(31, 15, 0.23, () => drawChin(g, a, '', true));
    g.strokeStyle = INK;
    arrow(g, [41, 33], [27, 34], -4);
  } else {
    at(20, 18, 0.24, () => drawEnvelope(g, a, '', 0));
    arrow(g, [39, 7], [31, 19], -4);
    arrow(g, [38, 30], [31, 22.5], 3);
    text(g, '舌', 39, 34.5, 4.5, 'left', 800);
  }
  g.restore();
}

/** A4を1枚、k（画素/mm）の大きさで描く */
export function drawSheet(canvas: HTMLCanvasElement, two: readonly [Envelope, Envelope], k: number): void {
  canvas.width = Math.round(A4.w * k);
  canvas.height = Math.round(A4.h * k);
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.setTransform(canvas.width / A4.w, 0, 0, canvas.height / A4.h, 0, 0);
  text(g, 'お札が舌になるぽち袋', 8, 13, 5.6, 'left', 800);
  text(g, '実際の大きさ（100%）で印刷', A4.w - 8, 13, 3.4, 'right');
  two.forEach((e, i) => {
    const column = i as 0 | 1;
    const top = place(column, 'head');
    g.save();
    g.translate(top.x, top.y);
    headPiece(g, e.animal);
    text(g, 'ここに下あごをはる', 0, chinHeight(e.animal) / 2, 3.2, 'center', 500, '#9a9ca6');
    g.restore();
    const under = place(column, 'chin');
    g.save();
    g.translate(under.x, under.y);
    chinPiece(g, e);
    g.restore();
  });
  line(g, [[8, FOOT + 1], [A4.w - 8, FOOT + 1]], 0.2, [], '#c8c9cf');
  STEPS.forEach((words, i) => {
    const x = 8 + i * 48.5;
    text(g, String(i + 1), x, FOOT + 8, 5.4, 'left', 800);
    g.save();
    g.translate(x + 2, FOOT + 0.5);
    drawStep(g, i, two[0]);
    g.restore();
    words.forEach((w, j) => text(g, w, x + 23, FOOT + 39.5 + j * 4, 3.1, 'center'));
  });
  // 物さし
  const { x, y, length } = RULER;
  line(g, [[x, y], [x + length, y]], 0.35);
  for (let i = 0; i <= length; i += 5) line(g, [[x + i, y], [x + i, y - (i % 10 ? 1.4 : 2.6)]], 0.35);
  text(g, 'この線が5cmなら正しい大きさ', x + length + 3, y, 2.9);
  text(g, 'となり町  ai.degucha.com/tools/pochibukuro/', A4.w - 8, y, 2.8, 'right');
}

