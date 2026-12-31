/**
 * The one move somebody made for the mother (「正月に1手だけ」, shogi-turn.ts) as a picture of 1080×1350: the day, the move and the board.
 * It goes to people who have not read the story, so it says nothing of what was written down that day, nor of the odd silver.
 */
import type { Entry } from '../lib/shogi-itte';
import type { Piece } from '../lib/shogi';

const [W, H, SIDE] = [1080, 1350, 70];
const C = { wood: '#e2ae5c', edge: '#b27d34', line: '#3a240e', mark: '#f7e27a', piece: '#fff0cd', foot: '#c99a52', ink: '#1c130a' };

export async function movePicture(e: Pick<Entry, 'head' | 'who' | 'took' | 'name' | 'move'>, pieces: readonly Piece[], ground: string): Promise<Blob | null> {
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = canvas.getContext('2d')!;
  const css = getComputedStyle(document.documentElement);
  const [sans, mincho] = [css.getPropertyValue('--sans'), css.getPropertyValue('--mincho')];
  await document.fonts.load(`800 60px ${mincho}`, pieces.map((p) => p.kind).join('') + e.name).catch(() => []);
  const write = (text: string, x: number, y: number, font: string, fill: string, align: CanvasTextAlign = 'left') => {
    Object.assign(g, { font, fillStyle: fill, textAlign: align });
    g.fillText(text, x, y);
  };
  g.fillStyle = ground;
  g.fillRect(0, 0, W, H);
  g.textBaseline = 'middle';
  write(e.head, SIDE, 92, `700 42px ${sans}`, '#fff');
  write(`考慮 ${e.took}`, W - SIDE, 92, `700 42px ${sans}`, '#fff', 'right');
  write(e.name, SIDE, 202, `800 124px ${mincho}`, C.mark);

  // The board: nine squares of 100, the numbers in its margin.
  const [q, x0, y0] = [100, 90, 330];
  g.fillStyle = C.edge;
  g.fillRect(x0 - 48, y0 - 48, 9 * q + 96, 9 * q + 86);
  g.fillStyle = C.wood;
  g.fillRect(x0 - 48, y0 - 48, 9 * q + 96, 9 * q + 74);
  const at = (file: number, rank: number): [number, number] => [x0 + (9 - file) * q, y0 + (rank - 1) * q];
  const [f1, r1, f2, r2] = [...e.move].map(Number) as [number, number, number, number];
  for (const [f, r, a] of [[f1, r1, 0.45], [f2, r2, 1]] as const) {
    g.globalAlpha = a;
    g.fillStyle = C.mark;
    g.fillRect(...at(f, r), q, q);
  }
  g.globalAlpha = 1;
  g.fillStyle = C.line;
  for (let i = 0; i <= 9; i += 1) {
    g.fillRect(x0 + i * q - 1.5, y0, 3, 9 * q);
    g.fillRect(x0, y0 + i * q - 1.5, 9 * q, 3);
    if (i === 9) break;
    write(String(9 - i), x0 + (i + 0.5) * q, y0 - 23, `700 26px ${sans}`, C.line, 'center');
    write('一二三四五六七八九'[i]!, x0 + 9 * q + 24, y0 + (i + 0.5) * q, `700 26px ${sans}`, C.line, 'center');
  }
  for (const p of pieces) {
    const [x, y] = at(p.file, p.rank);
    g.save();
    g.translate(x + q / 2, y + q / 2);
    if (p.side === 'gote') g.rotate(Math.PI);
    g.beginPath();
    [[0, -45], [28, -32], [41, 45], [-41, 45], [-28, -32]].forEach(([a, b]) => g.lineTo(a!, b!));
    g.closePath();
    g.fillStyle = C.piece;
    g.fill();
    g.clip();
    g.fillStyle = C.foot;
    g.fillRect(-50, 37, 100, 10);
    write(p.kind, 0, 5, `800 54px ${mincho}`, C.ink, 'center');
    g.restore();
  }
  write('正月に1手だけ', SIDE, H - 48, `700 34px ${sans}`, '#fff');
  write('となり町 ai.degucha.com', W - SIDE, H - 48, `700 30px ${sans}`, '#fff', 'right');
  return new Promise((done) => canvas.toBlob(done, 'image/png'));
}
