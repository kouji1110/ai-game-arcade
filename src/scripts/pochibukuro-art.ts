/**
 * ぽち袋の顔と下あご、お札の絵。単位は mm、原点は口（下あごの上のふち）のまん中。
 * 版画のように、太い墨の線と、少しだけずれた色。紙の白はそのまま残すので、家の印刷でもインクをあまり使わない。
 */
import {
  HEAD, NOTE_H, NOTE_W, REACH, WIDTH, addressed, chinHeight, chinOutline, headSegments, pulled, tongue,
  type Animal, type Point,
} from '../lib/pochibukuro';

type Ctx = CanvasRenderingContext2D;
export const INK = '#1d1c2a';
const WHITE = '#ffffff';
const RED = '#c2402f';
const PINK = '#f2a99b';
const YELLOW = '#ffc81f';
export const FONT = '"Hiragino Maru Gothic ProN", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", sans-serif';

/** 決まった順の、小さなゆれ（手で刷った線にする） */
const shake = (i: number, k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5 + Math.sin(i * 4.1 + k) * 0.5;

/** 点を通る、なめらかな線 */
function curve(g: Ctx, pts: readonly Point[], closed: boolean) {
  const n = pts.length;
  const at = (i: number) => pts[closed ? (i + n) % n : Math.min(n - 1, Math.max(0, i))]!;
  g.moveTo(...at(0));
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) g.closePath();
}
/** 墨の線。まん中が太く、両はしが細い */
function brush(g: Ctx, pts: readonly Point[], width: number, color = INK) {
  g.strokeStyle = color;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = width * 0.7;
  g.beginPath();
  curve(g, pts, false);
  g.stroke();
  if (pts.length > 2) {
    g.lineWidth = width;
    g.beginPath();
    curve(g, pts.slice(1, -1).length > 1 ? pts.slice(1, -1) : pts.slice(0, 2), false);
    g.stroke();
  }
}
/** 色の形。版のずれのように、少しだけ右下へ */
function blot(g: Ctx, pts: readonly Point[], color: string, off = 0.5) {
  g.fillStyle = color;
  g.beginPath();
  curve(g, pts.map(([x, y], i): Point => [x + off + shake(i, 2) * 0.25, y + off + shake(i, 5) * 0.25]), true);
  g.fill();
}
function oval(g: Ctx, x: number, y: number, rx: number, ry: number, color: string, turn = 0) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  g.fill();
}
function ring(g: Ctx, x: number, y: number, r: number, width: number, fill = WHITE) {
  const pts: Point[] = Array.from({ length: 10 }, (_, i) => {
    const t = (i / 10) * Math.PI * 2;
    const k = 1 + shake(i, x) * 0.035;
    return [x + Math.cos(t) * r * k, y + Math.sin(t) * r * k];
  });
  g.fillStyle = fill;
  g.beginPath();
  curve(g, pts, true);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = width;
  g.stroke();
}
function poly(g: Ctx, pts: readonly Point[]) {
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.closePath();
}
export function headPath(g: Ctx, a: Animal) {
  const { from, segs } = headSegments(a);
  g.beginPath();
  g.moveTo(...from);
  for (const s of segs) {
    if (s[0] === 'L') g.lineTo(s[1], s[2]);
    else g.bezierCurveTo(s[1], s[2], s[3], s[4], s[5], s[6]);
  }
  g.closePath();
}

/** にっこり閉じた目 */
const smile = (g: Ctx, x: number, y: number, r: number) => brush(g, [[x - r, y + 1.2], [x - r / 2, y - 1.4], [x, y - 2.2], [x + r / 2, y - 1.4], [x + r, y + 1.2]], 2.2);

/** 口の中。下の辺が口の線で、上の形が上くちびる */
function mouth(g: Ctx, lip: readonly Point[]) {
  const pts: Point[] = [...lip];
  const shape = () => {
    g.beginPath();
    curve(g, pts, false);
    g.lineTo(pts.at(-1)![0], 1);
    g.lineTo(pts[0]![0], 1);
    g.closePath();
  };
  g.fillStyle = RED;
  shape();
  g.fill();
  brush(g, pts, 2.4);
}

function face(g: Ctx, a: Animal, happy: boolean) {
  if (a === 'hitsuji') {
    // 耳の中と、額の毛
    for (const s of [-1, 1]) blot(g, [[s * 45, -23], [s * 40, -27.5], [s * 35, -26], [s * 39, -21]], PINK, 0.3);
    brush(g, [[-27, -36], [-22, -31], [-17, -35], [-11, -29], [-4, -34], [2, -29], [9, -35], [15, -30], [21, -35], [27, -36]], 1.8);
    brush(g, [[-33, -30], [-31, -38], [-27, -36]], 1.4);
    brush(g, [[33, -30], [31, -38], [27, -36]], 1.4);
    for (const s of [-1, 1]) {
      if (happy) smile(g, s * 14, -23, 4.5);
      else {
        oval(g, s * 14, -23, 3.3, 3.9, INK);
        oval(g, s * 14 + 1.1, -24.5, 1.2, 1.2, WHITE);
      }
      oval(g, s * 25, -16.5, 5, 3, PINK);
    }
    blot(g, [[-4.6, -19.5], [0, -20.3], [4.6, -19.5], [0, -14.5]], PINK, 0.4);
    brush(g, [[-4.6, -19.3], [-2, -17], [0, -15], [2, -17], [4.6, -19.3]], 1.5);
    brush(g, [[0, -15], [0, -11], [0, -8]], 1.5);
    mouth(g, [[-31, 0], [-24, -8], [-13, -11], [-4, -9.5], [0, -7], [4, -9.5], [13, -11], [24, -8], [31, 0]]);
  } else if (a === 'kame') {
    // 甲らが、頭のうしろからのぞく
    for (const s of [-1, 1]) {
      blot(g, [[s * 45, -2], [s * 45, -18], [s * 38, -26], [s * 34, -20], [s * 34, -2]], '#6f7a3c', 0.2);
      brush(g, [[s * 34, -27], [s * 34.5, -15], [s * 32, -2]], 1.8);
      brush(g, [[s * 45, -16], [s * 39, -14], [s * 34.5, -15]], 1.1);
      brush(g, [[s * 45, -6], [s * 39, -6], [s * 33, -5]], 1.1);
    }
    for (const [x, y, r] of [[-9, -47, 3.6], [1, -43, 2.4], [-18, -44, 2], [23, -40, 1.8], [-29, -14, 2.2], [29, -17, 2.6], [26, -10, 1.4]] as const) oval(g, x, y, r, r * 0.7, '#98a565');
    for (const s of [-1, 1]) {
      const x = s * 14;
      ring(g, x, -28, 7.6, 1.3, '#e4e2ae');
      if (happy) smile(g, x, -27, 4.8);
      else {
        g.save();
        g.beginPath();
        g.rect(x - 9, -28.5, 18, 10);
        g.clip();
        oval(g, x, -27.6, 4.2, 4.8, INK);
        oval(g, x + 1.4, -26.4, 1.2, 1.2, WHITE);
        g.restore();
        // 重いまぶた
        brush(g, [[x - 8.4, -28], [x - 4, -29], [x, -29.2], [x + 4, -29], [x + 8.4, -28]], 2.2);
      }
      brush(g, [[x - 8, -38.5], [x - 2, -39.8], [x + 5 * 1, -39]], 1.5);
      brush(g, [[x - 6, -18.5], [x, -17.4], [x + 6, -18.8]], 0.9);
    }
    oval(g, -3, -17, 1, 1.6, INK, 0.3);
    oval(g, 3, -17, 1, 1.6, INK, -0.3);
    mouth(g, [[-31, 0], [-27, -6.5], [-16, -9.5], [-6, -10], [0, -12], [6, -10], [16, -9.5], [27, -6.5], [31, 0]]);
  } else if (a === 'neko') {
    for (const s of [-1, 1]) blot(g, [[s * 31.5, -50], [s * 25, -45], [s * 21, -41.5], [s * 33, -37]], PINK, 0.3);
    // 片耳と額のぶち
    blot(g, [[16, -44], [26, -44], [30, -36], [25, -30], [18, -36], [12, -46]], '#e8892f', 0.3);
    for (const x of [-7, 0, 7]) brush(g, [[x * 0.9, -46], [x, -42], [x * 1.05, -37]], 2.2);
    for (const s of [-1, 1]) {
      const x = s * 16;
      if (happy) smile(g, x, -26, 6);
      else {
        const eye: Point[] = [[x - 7, -26], [x - 3, -31], [x + 3, -31.5], [x + 7, -28], [x + 3, -22.5], [x - 3, -22]];
        blot(g, eye, YELLOW, 0);
        g.strokeStyle = INK;
        g.lineWidth = 1.4;
        g.beginPath();
        curve(g, eye, true);
        g.stroke();
        oval(g, x, -26.5, 1.9, 4.2, INK);
        oval(g, x + 1.2, -28.5, 0.9, 0.9, WHITE);
      }
      for (const [y0, y1] of [[-17, -20], [-13.5, -13], [-10, -6]] as const) brush(g, [[s * 24, y0], [s * 33, (y0 + y1) / 2 - 0.8], [s * 43.5, y1]], 0.9);
    }
    blot(g, [[-4, -18.5], [0, -19], [4, -18.5], [0, -14]], PINK, 0.3);
    brush(g, [[-4, -18.4], [0, -18.9], [4, -18.4]], 1.4);
    brush(g, [[0, -14], [0, -11], [0, -8]], 1.3);
    mouth(g, [[-31, 0], [-23, -9], [-13, -12], [-4, -10.5], [0, -7.5], [4, -10.5], [13, -12], [23, -9], [31, 0]]);
  } else {
    for (const s of [-1, 1]) {
      const x = s * 23;
      ring(g, x, -41, 10.5, 1.8);
      if (happy) smile(g, x, -40, 6);
      else {
        oval(g, x - s * 1.5, -40.5, 5, 5.6, INK);
        oval(g, x - s * 1.5 + 1.8, -42.8, 1.8, 1.8, WHITE);
      }
      oval(g, s * 33, -20, 5.6, 3.4, PINK);
      oval(g, s * 4, -27, 1, 1.5, INK, s * -0.4);
    }
    for (const [x, y, r] of [[-12, -33, 2.2], [13, -30, 1.6], [-33, -10, 1.8]] as const) oval(g, x, y, r, r * 0.8, '#5e9e4e');
    mouth(g, [[-35, 0], [-32, -11], [-24, -16], [-12, -15], [0, -13.5], [12, -15], [24, -16], [32, -11], [35, 0]]);
  }
}

const SKINS: Record<Animal, string> = { hitsuji: WHITE, kame: '#dde3b8', neko: WHITE, kaeru: '#c9e6ae' };

/** 顔の紙（口より下は、下あごのうしろにかくれる） */
export function drawHead(g: Ctx, a: Animal, happy = false): void {
  g.save();
  headPath(g, a);
  g.fillStyle = WHITE;
  g.fill();
  g.clip();
  if (SKINS[a] !== WHITE) {
    g.fillStyle = SKINS[a];
    g.fillRect(-REACH - 2, -HEAD - 2, 2 * REACH + 4, HEAD + 3);
  }
  face(g, a, happy);
  g.beginPath();
  g.rect(-REACH - 2, -HEAD - 2, 2 * REACH + 4, HEAD + 2);
  g.clip();
  // ふちの太い墨（内がわの半分が出る。ここの外がわを切る）
  headPath(g, a);
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.lineJoin = 'round';
  g.stroke();
  g.restore();
}

function words(g: Ctx, s: string, x: number, y: number, size: number, max: number) {
  // 長い名前は、横につぶさずに、字を小さくする
  g.font = `800 ${size}px ${FONT}`;
  const wide = g.measureText(s).width;
  if (wide > max) g.font = `800 ${(size * max) / wide}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = INK;
  g.fillText(s, x, y);
}

function chinArt(g: Ctx, a: Animal, h: number) {
  if (a === 'hitsuji') {
    // 首の鈴と、下の毛
    brush(g, [[-37, 17], [-18, 22], [0, 23.5], [18, 22], [37, 17]], 2.6, RED);
    ring(g, 0, 30, 6.4, 1.5, YELLOW);
    brush(g, [[-4, 30.5], [0, 31], [4, 30.5]], 1.2);
    oval(g, 0, 34, 1.3, 1.3, INK);
    const fringe: Point[] = [];
    for (let i = 0; i <= 14; i++) fringe.push([-42 + i * 6, h - 9 - (i % 2 ? 6 : 0)]);
    brush(g, fringe, 2);
    // 名前の「へ」とまぎれないように、毛は下むきの弓に、名前の上だけ
    for (const [x, y] of [[-27, 33], [27, 33], [-16, 39], [16, 39]] as const) brush(g, [[x - 3.4, y - 1.5], [x, y + 1.5], [x + 3.4, y - 1.5]], 1.3);
  } else if (a === 'kame') {
    g.fillStyle = SKINS.kame;
    g.fillRect(-WIDTH / 2, 0, WIDTH, 17);
    brush(g, [[-24, 9], [-10, 12], [2, 11]], 1);
    // えりと、小さなネクタイ
    for (const s of [-1, 1]) {
      const collar: Point[] = [[s * 1, 20], [s * 22, 15], [s * 17, 30]];
      g.fillStyle = WHITE;
      poly(g, collar);
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 1.5;
      g.lineJoin = 'round';
      g.stroke();
      brush(g, [[s * 22, 15], [s * 31, 16], [s * 39, 20]], 1.8);
    }
    g.fillStyle = RED;
    poly(g, [[-4.4, 20], [4.4, 20], [2.6, 25.5], [6, 39], [0, 45], [-6, 39], [-2.6, 25.5]]);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1.2;
    g.stroke();
    brush(g, [[-2.8, 25.5], [0, 26], [2.8, 25.5]], 1.2);
  } else if (a === 'neko') {
    // 首に、好物の魚
    const fish: Point[] = [[-10, 26], [-4, 21.5], [4, 22], [9, 26], [15, 21.5], [14.5, 26], [15, 30.5], [9, 26], [4, 30], [-4, 30.5]];
    blot(g, fish, YELLOW, 0);
    brush(g, [...fish, fish[0]!], 1.5);
    oval(g, -5, 25, 1.2, 1.2, INK);
    for (const s of [-1, 1]) {
      const x = s * 24;
      // 下あごをつかむ前足
      const paw: Point[] = [[x - 9, h + 2], [x - 10, h - 9], [x - 5, h - 14], [x, h - 12], [x + 5, h - 14], [x + 10, h - 9], [x + 9, h + 2]];
      blot(g, paw, s > 0 ? '#e8892f' : WHITE, 0);
      brush(g, paw, 2);
      brush(g, [[x - 3.4, h - 11], [x - 3.2, h - 7]], 1.4);
      brush(g, [[x + 3.4, h - 11], [x + 3.2, h - 7]], 1.4);
    }
  } else {
    g.fillStyle = SKINS.kaeru;
    g.fillRect(-WIDTH / 2, 0, WIDTH, h + 9);
    oval(g, 0, h + 4, 27, h - 17, WHITE);
    brush(g, [[-27, h], [-23, 37], [-12, 24], [0, 20.5], [12, 24], [23, 37], [27, h]], 1.6);
    for (const s of [-1, 1]) {
      brush(g, [[s * 39, 26], [s * 34, 36], [s * 29, 44]], 2);
      for (const [x, y] of [[21, 43], [24, 50], [32, 52]] as const) {
        brush(g, [[s * 30, 43], [s * x, y]], 2);
        oval(g, s * x, y, 2.4, 2.4, INK);
      }
    }
  }
}

/** 下あごの紙。name は宛名。glued なら、のりしろを後ろに折ったあとの形（前から見たところ） */
export function drawChin(g: Ctx, a: Animal, name: string, glued = true): void {
  const h = chinHeight(a);
  const w = WIDTH / 2;
  g.save();
  g.fillStyle = WHITE;
  poly(g, glued ? [[-w, 0], [w, 0], [w, h], [-w, h]] : chinOutline(a));
  g.fill();
  g.beginPath();
  g.rect(-w, 0, WIDTH, h);
  g.clip();
  chinArt(g, a, h);
  const to = addressed(name);
  if (to) {
    const y = a === 'kame' ? h - 8 : a === 'neko' ? 44 : a === 'kaeru' ? h - 7 : h - 20;
    words(g, to, 0, y, a === 'kame' || a === 'kaeru' ? 8.6 : 9.6, a === 'neko' ? 66 : a === 'kame' ? 68 : a === 'kaeru' ? 50 : 56);
  }
  // 下くちびると、両わきの墨
  g.strokeStyle = INK;
  g.lineJoin = 'round';
  // 下くちびる。刷る紙の両わきと下は折り目なので、墨は前から見たときだけ
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-w, 0);
  g.lineTo(w, 0);
  g.stroke();
  if (glued) {
    g.lineWidth = 1.6;
    g.strokeRect(-w, 0, WIDTH, h);
  }
  g.restore();
}

/** 三つ折りのお札の外がわ。どこの国のお金の絵でもない、うすい紙と丸い模様。(0,0) はまん中 */
export function drawNote(g: Ctx): void {
  const [w, h] = [NOTE_W, NOTE_H];
  g.save();
  g.fillStyle = '#f7cfc3';
  g.fillRect(-w / 2, -h / 2, w, h);
  g.strokeStyle = '#a9655c';
  g.lineWidth = 0.35;
  g.strokeRect(-w / 2 + 2.5, -h / 2 + 2.5, w - 5, h - 5);
  g.strokeRect(-w / 2 + 3.6, -h / 2 + 3.6, w - 7.2, h - 7.2);
  // 丸い模様。上と下のはしにも半分ずつ（口から出た舌にも見える）
  const rosette = (cx: number, cy: number, r: number, petals: number) => {
    for (const [k, amp] of [[1, 0.22], [0.78, 0.18], [0.5, 0.3]] as const) {
      g.beginPath();
      for (let i = 0; i <= 240; i++) {
        const t = (i / 240) * Math.PI * 2;
        const q = r * k * (1 + amp * Math.cos(t * petals));
        g.lineTo(cx + Math.cos(t) * q, cy + Math.sin(t) * q);
      }
      g.stroke();
    }
  };
  rosette(0, 0, 15, 12);
  for (const y of [-28, 28]) rosette(0, y, 6, 8);
  for (const x of [-18, 18]) for (const y of [-28, 28]) rosette(x, y, 3.6, 6);
  g.strokeStyle = INK;
  g.lineWidth = 0.5;
  g.strokeRect(-w / 2, -h / 2, w, h);
  g.restore();
}

/** できあがった袋。p は舌をどこまで引いたか */
export function drawEnvelope(g: Ctx, a: Animal, name: string, p: number): void {
  const at = pulled(a, p);
  drawHead(g, a, at.free || p > 0.45);
  drawChin(g, a, name);
  if (at.free) {
    g.save();
    g.translate(at.x, at.y);
    g.rotate(at.turn);
    drawNote(g);
    g.restore();
    return;
  }
  const tall = at.bottom - at.top;
  if (tall < 0.2) return;
  const w = NOTE_W / 2;
  // 折って垂らしたときは、根もとが口の中へ丸くふくらみ、先がすこしたわむ
  const hang = Math.min(1, at.bottom / tongue(a));
  const arch = 4 * hang;
  const sag = 1.8 * hang;
  const shape = () => {
    g.beginPath();
    g.moveTo(-w, at.top);
    g.bezierCurveTo(-w * 0.6, at.top - arch, w * 0.6, at.top - arch, w, at.top);
    g.lineTo(w, at.bottom);
    g.bezierCurveTo(w * 0.6, at.bottom + sag, -w * 0.6, at.bottom + sag, -w, at.bottom);
    g.closePath();
  };
  g.save();
  shape();
  g.clip();
  // 舌は、お札の先を前に折ったところ。上に出るときは、そのままお札の上の方
  g.translate(0, at.bottom > 0 ? at.bottom + sag - NOTE_H / 2 : at.top + NOTE_H / 2);
  drawNote(g);
  g.restore();
  shape();
  g.strokeStyle = INK;
  g.lineWidth = at.bottom > 0 ? 1.4 : 0.5;
  g.lineJoin = 'round';
  g.stroke();
  if (hang > 0.5) {
    // 折り目の光
    brush(g, [[-w + 5, -0.6], [-w / 2, -2.2], [0, -2.7], [w / 2, -2.2], [w - 5, -0.6]], 1.4, '#fdf0ea');
  }
}
