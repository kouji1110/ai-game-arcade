/** Paints the old page, the letters cut out of it, and the 予告状. Everything is drawn anew at the size it is needed. */
import { BLOCKS, GLYPHS, INK, PAGE, PAPER, type Block, type Face } from './paper';
import { chance, lay, type Piece, type Placed } from './cut';

type Pen = CanvasRenderingContext2D;
const FAMILY: Record<Face, [string, number]> = { min: ['yk-min', 900], dela: ['yk-dela', 400], kaku: ['yk-kaku', 900], reg: ['yk-reg', 400], ant: ['yk-ant', 400] };
const SANS = "'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic', Meiryo, sans-serif";
const SERIF = "'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif JP', serif";
const NARROW = /[、。]/;

export async function loadFaces(base: string): Promise<void> {
  await Promise.all(
    (Object.keys(FAMILY) as Face[]).map(async (f) => {
      const [name, weight] = FAMILY[f];
      if ([...document.fonts].some((q) => q.family.replace(/["']/g, '') === name)) return;
      const face = new FontFace(name, `url(${base}fonts/yokokujou/${f}.woff2)`, { weight: String(weight) });
      document.fonts.add(await face.load());
    }),
  ).catch(() => undefined); // without them the page is set in the letters of the device
}

const sizeOf = (b: Block): [number, number] => (b.v ? [b.z, [...b.t].length * b.z] : [[...b.t].length * b.z, b.z]);
interface Box { x: number; y: number; w: number; h: number }

function paintBlock(p: Pen, b: Block): void {
  const [w, h] = sizeOf(b);
  if (b.bg) {
    p.fillStyle = b.bg;
    p.fillRect(b.x - 5, b.y - 4, w + 10, h + 8);
  }
  p.fillStyle = b.ink ?? INK;
  const [name, weight] = FAMILY[b.f];
  p.font = `${weight} ${b.z * 0.96}px ${name}, ${b.f === 'min' || b.f === 'ant' ? SERIF : SANS}`;
  p.textAlign = 'center';
  p.textBaseline = 'alphabetic';
  [...b.t].forEach((ch, i) => {
    const x = b.x + (b.v ? 0.5 : i + 0.5) * b.z;
    const y = b.y + (b.v ? i + 0.5 : 0.5) * b.z;
    if (b.v && NARROW.test(ch)) p.fillText(ch, x + b.z * 0.58, y - b.z * 0.24);
    else if (b.v && ch === 'ー') {
      p.save();
      p.translate(x, y);
      p.rotate(Math.PI / 2);
      p.scale(1, -1);
      p.fillText(ch, 0, b.z * 0.35);
      p.restore();
    } else p.fillText(ch, x, y + b.z * 0.355);
  });
}
/** The page itself, or only what lies in `near`. */
export function paintPage(p: Pen, near?: Box): void {
  p.fillStyle = PAPER;
  p.fillRect(0, 0, PAGE.w, PAGE.h);
  const hits = (x: number, y: number, w: number, h: number) => !near || (x < near.x + near.w && near.x < x + w && y < near.y + near.h && near.y < y + h);
  if (hits(0, 0, PAGE.w, 160)) {
    p.fillStyle = INK;
    p.font = `900 82px yk-min, ${SERIF}`;
    p.textAlign = 'center';
    p.textBaseline = 'alphabetic';
    [...'となり町日報'].forEach((ch, i) => p.fillText(ch, 262 + i * 95, 112));
    p.fillRect(30, 146, 940, 5);
    p.fillRect(30, 155, 940, 1.5);
    p.font = `700 17px ${SANS}`;
    p.textAlign = 'left';
    p.fillText('古新聞', 40, 74);
    p.fillText('夕方の版', 40, 100);
    p.textAlign = 'right';
    p.fillText('1部', 960, 74);
    p.fillText('切り抜き自由', 960, 100);
  }
  p.fillStyle = INK;
  for (const [x, y, w, h] of [[678, 170, 1.5, 1106], [760, 170, 1.5, 1106], [852, 830, 1.5, 446], [30, 1278, 940, 1.5]] as const) if (hits(x, y, w, h)) p.fillRect(x, y, w, h);
  for (const b of BLOCKS) {
    const [w, h] = sizeOf(b);
    if (hits(b.x - 5, b.y - 4, w + 10, h + 8)) paintBlock(p, b);
  }
}

/** Where the scissors went, round the letters `ids`: four corners and a wandering line between them. */
function edge(ids: readonly number[]): [number, number][] {
  const [a, b] = [GLYPHS[ids[0]!]!, GLYPHS[ids.at(-1)!]!];
  const z = a.z;
  const pad = (k: number) => z * (0.02 + chance(a.id, k) * 0.08);
  const [x0, y0, x1, y1] = [a.x - pad(1), a.y - pad(2), b.x + z + pad(3), b.y + z + pad(4)];
  const j = (k: number) => (chance(a.id, k + 20) - 0.5) * z * 0.09;
  return [[x0 + j(1), y0 + j(2)], [(x0 + x1) / 2, y0 + j(3)], [x1 + j(4), y0 + j(5)], [x1 + j(6), y1 + j(7)], [(x0 + x1) / 2, y1 + j(8)], [x0 + j(9), y1 + j(10)]];
}
function trace(p: Pen, line: readonly [number, number][]): void {
  p.beginPath();
  line.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
}
const shadow = (p: Pen, z: number, k: number) => {
  p.shadowColor = 'rgba(20,14,8,.42)';
  p.shadowBlur = z * 0.09 * k;
  p.shadowOffsetX = z * 0.015 * k;
  p.shadowOffsetY = z * 0.045 * k;
};

/** The letters that are not on the page, from the flyers that came with it. */
function paintFlyer(p: Pen, ch: string, look: number, z: number, k: number): void {
  const h = z / 2;
  const [bg, ink, font] = ([['#c22f22', '#fff', SANS], ['#f4c22b', '#c22f22', SANS], ['#f3a9b8', '#1d1b1a', SERIF], ['#22548f', '#fff', SANS], ['#fffdf4', '#1f7a55', SERIF]] as const)[look]!;
  p.save();
  shadow(p, z, k);
  p.fillStyle = bg;
  p.beginPath();
  if (look === 0) p.arc(0, 0, h * 1.12, 0, 7);
  else if (look === 1) for (let i = 0; i < 24; i += 1) p.lineTo(Math.cos((i * Math.PI) / 12) * h * (i % 2 ? 1.06 : 1.28), Math.sin((i * Math.PI) / 12) * h * (i % 2 ? 1.06 : 1.28));
  else [[-1.04, -1], [1, -1.08], [1.06, 1.02], [-0.98, 1.08]].forEach(([x, y]) => p.lineTo(x! * h, y! * h));
  p.fill();
  p.restore();
  p.fillStyle = ink;
  p.textAlign = 'center';
  p.textBaseline = 'alphabetic';
  p.font = `900 ${z * (look < 2 ? 0.8 : 0.92)}px ${font}`;
  p.fillText(ch, 0, z * (look < 2 ? 0.29 : 0.33));
}

function paintPiece(p: Pen, piece: Piece, at: Placed, k: number): void {
  p.save();
  p.translate(at.x, at.y);
  p.rotate(at.r);
  if (piece.kind === 'flyer') paintFlyer(p, piece.text, piece.look, at.z, k);
  else if (piece.kind === 'page') {
    const [a, b] = [GLYPHS[piece.ids[0]!]!, GLYPHS[piece.ids.at(-1)!]!];
    const s = at.z / a.z;
    const line = edge(piece.ids);
    p.scale(s, s);
    p.translate(-(a.x + b.x + a.z) / 2, -(a.y + a.z / 2));
    p.save();
    shadow(p, at.z, k);
    p.fillStyle = PAPER;
    trace(p, line);
    p.fill();
    p.restore();
    trace(p, line);
    p.clip();
    paintPage(p, { x: a.x - a.z * 0.2, y: a.y - a.z * 0.2, w: b.x - a.x + a.z * 1.4, h: a.z * 1.4 });
  }
  p.restore();
}

export const SHEET = { w: 1000, h: 1120 };
export const SHEETS = { shiro: ['白い紙', '#f7f3e8'], kuro: ['黒い紙', '#23202b'], hougan: ['方眼紙', '#eef2ec'] } as const;
export type SheetId = keyof typeof SHEETS;
export const MARKS = { tsuki: '三日月', kamen: '仮面', kame: 'カメ', neko: 'ねこ', tantei: '虫めがね', nashi: 'なし' } as const;
export type MarkId = keyof typeof MARKS;

/** The sign of the thief (the last one: of whoever answers them), 0 to 100 each way. */
const MARK: Record<Exclude<MarkId, 'nashi'>, string> = {
  tsuki: 'M62 6A46 46 0 1 0 94 66A38 38 0 1 1 62 6ZM78 14l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z',
  kamen: 'M4 30C22 20 40 26 50 36C60 26 78 20 96 30C100 58 84 76 68 74C58 73 54 62 50 58C46 62 42 73 32 74C16 76 0 58 4 30ZM20 44C26 58 38 58 44 50C38 40 28 38 20 44ZM80 44C74 58 62 58 56 50C62 40 72 38 80 44Z',
  kame: 'M18 62C18 34 36 20 54 20S88 34 88 62ZM84 50C90 40 100 42 100 52C100 60 94 63 88 63ZM26 66H40V80H26ZM68 66H82V80H68ZM18 60L4 66 18 68ZM40 28L34 58H52V24ZM58 24V58H76L68 30Z',
  neko: 'M16 92C6 60 14 44 18 38L16 8L38 24H62L84 8L82 38C88 46 94 62 84 92ZM30 46a8 8 0 1 0 16 0a8 8 0 1 0 -16 0ZM54 46a8 8 0 1 0 16 0a8 8 0 1 0 -16 0ZM45 62H55L50 69Z',
  tantei: 'M40 6A34 34 0 1 0 58 69L82 95A9 9 0 0 0 95 82L69 58A34 34 0 0 0 40 6ZM40 18A22 22 0 1 1 40 62A22 22 0 1 1 40 18ZM26 40A14 14 0 0 1 40 26V32A8 8 0 0 0 32 40Z',
};
export const markPath = (id: MarkId): string => (id === 'nashi' ? '' : MARK[id]);

export interface Letter { pieces: readonly Piece[]; sheet: SheetId; mark: MarkId; reply?: boolean }
export const placed = (pieces: readonly Piece[], mark: MarkId): Placed[] => lay(pieces, SHEET.w - 130, SHEET.h - (mark === 'nashi' ? 180 : 290)).map((q) => ({ ...q, x: q.x + 65, y: q.y + 80 }));
/** `k`: how many dots of the canvas make one of the sheet (shadows are measured in dots). `small`: the line at the foot. */
export function paintLetter(p: Pen, letter: Letter, k: number, small = true): void {
  const [, ground] = SHEETS[letter.sheet];
  const dark = letter.sheet === 'kuro';
  p.fillStyle = ground;
  p.fillRect(0, 0, SHEET.w, SHEET.h);
  if (letter.sheet === 'hougan') {
    p.fillStyle = '#b9d2c8';
    for (let i = 25; i < SHEET.h; i += 50) (p.fillRect(0, i, SHEET.w, 1.6), i < SHEET.w && p.fillRect(i, 0, 1.6, SHEET.h));
  }
  // It was folded in three to go into its envelope.
  for (const y of [SHEET.h / 3, (SHEET.h * 2) / 3]) {
    const g = p.createLinearGradient(0, y - 26, 0, y + 26);
    const [a, b] = dark ? ['rgba(255,255,255,0)', 'rgba(255,255,255,.09)'] : ['rgba(60,40,20,0)', 'rgba(60,40,20,.13)'];
    g.addColorStop(0, a);
    g.addColorStop(0.5, b);
    g.addColorStop(0.52, a);
    p.fillStyle = g;
    p.fillRect(0, y - 26, SHEET.w, 52);
  }
  for (const at of placed(letter.pieces, letter.mark)) paintPiece(p, letter.pieces[at.at]!, at, k);
  if (letter.mark !== 'nashi') {
    p.save();
    p.translate(SHEET.w - 235, SHEET.h - 206);
    p.rotate(-0.12);
    p.scale(1.5, 1.5);
    p.fillStyle = dark ? '#f4c22b' : '#c22f22';
    p.fill(new Path2D(markPath(letter.mark)), 'evenodd');
    p.restore();
  }
  if (!small) return;
  p.fillStyle = dark ? '#c9c2d6' : '#5b5348';
  p.font = `600 21px ${SANS}`;
  p.textAlign = 'left';
  p.fillText(`あそびの${letter.reply ? '予告状への返事' : '予告状'}です　となり町`, 62, SHEET.h - 46);
}

/** The page after the scissors: through every hole one sees the desk. */
export function paintHoles(p: Pen, pieces: readonly Piece[], desk: string): void {
  for (const piece of pieces) {
    if (piece.kind !== 'page') continue;
    const line = edge(piece.ids);
    p.save();
    trace(p, line);
    p.fillStyle = desk;
    p.fill();
    p.clip();
    // the thickness of the paper, at the upper edge
    p.strokeStyle = 'rgba(0,0,0,.5)';
    p.lineWidth = 9;
    trace(p, line.map(([x, y]) => [x + 1, y + 3] as [number, number]));
    p.stroke();
    p.restore();
  }
}
