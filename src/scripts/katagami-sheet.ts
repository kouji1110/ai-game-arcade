/** 切り紙の型紙の、A4の1枚。長さはすべて mm。画面の小さな絵も、印刷も、PDF も、この1つで描く。 */
import { CRESTS, hasPaper, lineOf, made } from '../../public/play/monkiri-gata/logic.js';
import { opened, wedge } from '../../public/play/monkiri-gata/draw.js';
import { A4, SIZES, STROKES, foldLines, onSheet, type FoldKind, type SizeId } from '../lib/katagami';

export type Crest = (typeof CRESTS)[number];
type Paper = ReturnType<typeof made>;

const GREY = '#cdd0d6';
const INK = '#111216';
const FONT = '"Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", sans-serif';

type Ctx = CanvasRenderingContext2D;

function stroke(g: Ctx, kind: FoldKind, from: [number, number], to: [number, number], thin = 1) {
  g.lineWidth = STROKES[kind].width * thin;
  g.setLineDash(STROKES[kind].dash.map((v) => v * thin));
  g.strokeStyle = INK;
  g.beginPath();
  g.moveTo(...from);
  g.lineTo(...to);
  g.stroke();
  g.setLineDash([]);
}

/** 模様の扇。灰色に塗ってから、のこる紙を白で重ねる。k = 1mm の画素数 */
function sector(g: Ctx, paper: Paper, cx: number, cy: number, r: number, k: number) {
  g.fillStyle = GREY;
  g.beginPath();
  g.moveTo(cx, cy);
  g.arc(cx, cy, r, -Math.PI / 2, paper.angle - Math.PI / 2);
  g.fill();
  const R = Math.round(r * k);
  const { cv } = wedge(paper, R, '#ffffff');
  g.save();
  g.translate(cx, cy);
  g.rotate(-Math.PI / 2);
  g.scale(r / R, r / R);
  g.drawImage(cv, -R, -1);
  g.restore();
}

/** はさみを入れる線。お手本の線のうち、片がわだけが灰色になる所を、線で（画素ではなく）描く */
function cutLines(g: Ctx, crest: Crest, paper: Paper, cx: number, cy: number, r: number) {
  const d = 3 / 480;
  g.strokeStyle = '#3a3d45';
  g.lineWidth = 0.35;
  g.lineCap = 'round';
  g.beginPath();
  for (const cut of crest.cuts) {
    const line = lineOf(crest.n, cut.line);
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1]!, line[i]!];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const parts = Math.ceil(long / 0.004);
      const [nx, ny] = [-(b[1] - a[1]) / (long || 1), (b[0] - a[0]) / (long || 1)];
      for (let j = 0; j < parts; j++) {
        const at = (t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const [p, q] = [at(j / parts), at((j + 1) / parts)];
        const [mx, my] = at((j + 0.5) / parts);
        const t = Math.atan2(my, mx);
        if (Math.hypot(mx, my) > 1 || t < 0 || t > paper.angle) continue;
        if (hasPaper(paper, mx + nx * d, my + ny * d) === hasPaper(paper, mx - nx * d, my - ny * d)) continue;
        g.moveTo(...onSheet(p[0], p[1], cx, cy, r));
        g.lineTo(...onSheet(q[0], q[1], cx, cy, r));
      }
    }
  }
  g.stroke();
  g.lineCap = 'butt';
}

function disc(g: Ctx, crest: Crest, paper: Paper, cx: number, cy: number, r: number, k: number) {
  sector(g, paper, cx, cy, r, k);
  cutLines(g, crest, paper, cx, cy, r);
  g.strokeStyle = INK;
  g.lineWidth = 0.35;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.stroke();
  for (const line of foldLines(crest.n)) {
    const t = (line.deg * Math.PI) / 180;
    stroke(g, line.kind, [cx, cy], [cx + Math.sin(t) * r, cy - Math.cos(t) * r], r < 60 ? 0.8 : 1);
  }
}

function text(g: Ctx, words: string, x: number, y: number, size: number, align: CanvasTextAlign = 'left', weight = 500) {
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = align;
  g.fillStyle = INK;
  g.fillText(words, x, y);
}

/** 紙の下の、線の見方 */
function legend(g: Ctx, n: number, y: number) {
  const items: [FoldKind | 'grey', string][] = [['half', '太い線で半分に'], ...(n > 1 ? ([['mountain', '山折り'], ['valley', '谷折り']] as [FoldKind, string][]) : []), ['grey', '灰色は切りとる']];
  const widths = items.map(([, words]) => 16 + words.length * 3.3);
  let x = (A4.w - widths.reduce((a, b) => a + b, 0) - 6 * (items.length - 1)) / 2;
  items.forEach(([kind, words], i) => {
    if (kind === 'grey') {
      g.fillStyle = GREY;
      g.fillRect(x + 4, y - 3.6, 9, 4.6);
    } else stroke(g, kind, [x, y - 1.2], [x + 13, y - 1.2]);
    text(g, words, x + 15, y, 3.3);
    x += widths[i]! + 6;
  });
}

/** 折り方の小さな絵。(cx, top) は、高さ32mmの絵の上のまん中 */
type Picture = (g: Ctx, cx: number, top: number) => void;

function steps(crest: Crest, paper: Paper, k: number): [Picture, string[]][] {
  const n = crest.n;
  const alpha = paper.angle;
  const line = (g: Ctx, pts: [number, number][], w = 0.4) => {
    g.lineWidth = w;
    g.strokeStyle = INK;
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
    g.stroke();
  };
  const arrow = (g: Ctx, x: number, y: number, dir: number) => {
    line(g, [[x, y], [x + 2.2 * dir, y - 1.6]]);
    line(g, [[x, y], [x + 2.6 * dir, y + 0.9]]);
  };
  const round: Picture = (g, cx, top) => {
    g.lineWidth = 0.3;
    g.strokeStyle = INK;
    g.strokeRect(cx - 14, top + 1, 28, 30);
    g.setLineDash([1.6, 1.2]);
    g.beginPath();
    g.arc(cx, top + 16, 12, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
  };
  const half: Picture = (g, cx, top) => {
    g.lineWidth = 0.3;
    g.strokeStyle = INK;
    g.setLineDash([1, 1]);
    g.beginPath();
    g.arc(cx, top + 16, 14, Math.PI / 2, -Math.PI / 2);
    g.stroke();
    g.setLineDash([]);
    g.beginPath();
    g.arc(cx, top + 16, 14, -Math.PI / 2, Math.PI / 2);
    g.stroke();
    line(g, [[cx, top + 2], [cx, top + 30]], 1.2);
    g.beginPath();
    g.lineWidth = 0.4;
    g.arc(cx, top + 16, 8, Math.PI * 1.15, Math.PI * 0.85, true);
    g.arc(cx, top + 16, 8, Math.PI * 0.85, Math.PI * 1.15, false);
    g.stroke();
    arrow(g, cx - 7.1, top + 12.4, -0.6);
  };
  // じゃばら: 扇の形と、下から見た山と谷
  const zigzag: Picture = (g, cx, top) => {
    const R = 22;
    for (let i = 2; i >= 0; i--) {
      const x = cx - (Math.sin(alpha) * R) / 2 + i * 1.3;
      const y = top + 23 - i * 0.6;
      g.fillStyle = '#fff';
      g.lineWidth = 0.35;
      g.strokeStyle = INK;
      g.beginPath();
      g.moveTo(x, y);
      g.arc(x, y, R, -Math.PI / 2, alpha - Math.PI / 2);
      g.closePath();
      g.fill();
      g.stroke();
    }
    const teeth = Math.min(n, 6);
    line(g, Array.from({ length: teeth + 1 }, (_, i): [number, number] => [cx - 10 + (20 * i) / teeth, top + (i % 2 ? 31 : 26.5)]));
  };
  const size = n === 1 ? 14 : 29;
  const cutting: Picture = (g, cx, top) => {
    const x = n === 1 ? cx - size / 2 : cx - (Math.sin(alpha) * size) / 2;
    const y = n === 1 ? top + 16 : top + 31;
    sector(g, paper, x, y, size, k);
    cutLines(g, crest, paper, x, y, size);
    g.lineWidth = 0.35;
    g.strokeStyle = INK;
    g.beginPath();
    g.moveTo(x, y);
    g.arc(x, y, size, -Math.PI / 2, alpha - Math.PI / 2);
    g.closePath();
    g.stroke();
  };
  const open: Picture = (g, cx, top) => {
    g.drawImage(opened(paper, Math.round(30 * k), { color: '#3a3d45', crease: 0.12 }), cx - 15, top + 1, 30, 30);
  };
  const list: [Picture, string[]][] = [
    [round, ['丸く', '切りぬく']],
    [half, ['太い線で半分に', '刷った面を外に']],
    ...(n > 1 ? ([[zigzag, ['線でじゃばらに', '灰色が外にくる']]] as [Picture, string[]][]) : []),
    [cutting, ['灰色を', '切りとる']],
    [open, ['そっと開いて', 'できあがり']],
  ];
  return list;
}

/** A4を1枚、k（画素/mm）の大きさで描く */
export function drawSheet(canvas: HTMLCanvasElement, crest: Crest, size: SizeId, k: number): void {
  canvas.width = Math.round(A4.w * k);
  canvas.height = Math.round(A4.h * k);
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.setTransform(canvas.width / A4.w, 0, 0, canvas.height / A4.h, 0, 0);
  g.imageSmoothingQuality = 'high';
  const paper = made(crest);
  const { r, at } = SIZES[size];
  text(g, `切り紙の型紙「${crest.name}」`, 10, 14, 5.2, 'left', 800);
  text(g, crest.to.replaceAll(' ', ''), A4.w - 10, 14, 3.6, 'right');
  for (const [cx, cy] of at) disc(g, crest, paper, cx, cy, r, k);
  legend(g, crest.n, 219);
  const list = steps(crest, paper, k);
  const step = 190 / list.length;
  list.forEach(([picture, words], i) => {
    const cx = 10 + step * (i + 0.5);
    text(g, String(i + 1), cx - step / 2 + 2, 231, 5, 'left', 800);
    picture(g, cx, 234);
    words.forEach((w, j) => text(g, w, cx, 271 + j * 4.4, 3.3, 'center'));
  });
  if (crest.n >= 6) text(g, `${2 * crest.n}枚を重ねて切るので、薄い紙（コピー用紙か折り紙）で。`, 10, 282, 3.2);
  text(g, '裏は白いので、裏を表にして貼れば白い紋になります。', 10, 287, 3.2);
  text(g, 'となり町  ai.degucha.com/tools/katagami/', A4.w - 10, 287, 2.8, 'right');
}
