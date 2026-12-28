/**
 * A 号外 as one picture, 1080×1350, to send to somebody (the button 画像で送る of scripts/gougai.ts): the front page as it
 * stands on the screen, masthead, photograph, headline and body, in day or night ink as the screen is. Drawn here in the
 * browser; nothing is sent to the server.
 */
import type { Front } from '../lib/shinbun/gougai';
import { type Photo, printPhoto } from '../lib/shinbun/photo/hang';
import { setHead } from '../lib/shinbun/set';
import { type Cell, emOf, fitBody, groupsOf, type Line } from '../lib/shinbun/tate';

const W = 1080;
const H = 1350;
const SIDE = 36;
const GAP = 16;
/** Height of masthead, headline and photograph. */
const TOP = 640;
const MAST = 116;
const DECK = 70;
export const SITE = 'https://ai.degucha.com/shinbun/gougai/';

export interface Sheet {
  /** 号外 or 続報. */
  no: string;
  date: string;
  front: Front;
  photo: Photo;
}

/** The masthead of the page itself, with the colours written into it, as a picture cannot reach the page's styles. */
async function masthead(svg: SVGElement, width: number, height: number, ink: string, paper: string): Promise<HTMLImageElement> {
  const copy = svg.cloneNode(true) as SVGElement;
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', String(width));
  copy.setAttribute('height', String(height));
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  style.textContent = `.nip-title-paper{fill:${paper}} .nip-title-boots path,path.nip-title-boots,#nip-boots path{fill:${ink};fill-opacity:.3} .nip-title-edge{fill:${paper};stroke:${paper};stroke-width:9;stroke-linejoin:round} .nip-title-ink{fill:${ink};stroke:${ink};stroke-width:1.6} .nip-title-rule{fill:none;stroke:${ink};stroke-width:2.4}`;
  copy.prepend(style);
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await image.decode();
  return image;
}

export async function gougaiSheet({ no, date, front, photo }: Sheet, title: SVGElement): Promise<Blob | undefined> {
  const root = getComputedStyle(document.documentElement);
  const value = (name: string) => root.getPropertyValue(name).trim();
  const [ink, paper] = [value('--text'), value('--bg')];
  const [display, sans, mincho] = [value('--display'), value('--sans'), value('--mincho')];
  const night = matchMedia('(prefers-color-scheme: dark)').matches;
  // The letters of our own faces come in pieces: ask for the ones this page needs before drawing.
  await Promise.allSettled([
    document.fonts.load(`800 80px ${display}`, `${front.head}${front.deck}となり町`),
    document.fonts.load(`400 30px ${mincho}`, front.body.join('')),
    document.fonts.load(`700 30px ${sans}`, `${no}${date}`),
  ]);

  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = canvas.getContext('2d')!;
  c.fillStyle = paper;
  c.fillRect(0, 0, W, H);
  c.fillStyle = ink;
  c.textAlign = 'center';
  c.textBaseline = 'middle';

  const latin = (word: string) => ((c.font = `400 100px ${mincho}`), c.measureText(word).width / 100);
  /** One letter in the square whose middle is (x, y). */
  const letter = ({ t, how, em }: Cell, x: number, y: number, size: number) => {
    c.save();
    c.translate(x, y);
    if (how === 'turn' || how === 'long') {
      c.rotate(Math.PI / 2);
      if (how === 'long') c.scale(1, -1);
    }
    if (how === 'point') c.translate(size * 0.56, -size * 0.56);
    if (how === 'small') c.translate(size * 0.1, -size * 0.1);
    // Two digits are pressed into one square.
    if (/^\d\d$/.test(t)) c.fillText(t, 0, 0, size);
    else c.fillText(t, 0, 0, how === 'turn' && em !== 1 ? em * size : undefined);
    c.restore();
  };
  /** A column, from its head at `y`, `spread` more between two letters. */
  const column = (cells: readonly Cell[], x: number, y: number, size: number, spread = 0) => {
    for (const cell of cells) {
      letter(cell, x, y + (cell.em * size) / 2, size);
      y += cell.em * size + spread;
    }
  };

  // The masthead at the right, the number and the date under it.
  const mastX = W - SIDE - MAST;
  const titleH = TOP - 66;
  c.drawImage(await masthead(title, MAST, titleH, ink, paper), mastX, SIDE, MAST, titleH);
  c.fillRect(mastX + 12, SIDE + titleH + 6, MAST - 24, 34);
  c.fillStyle = paper;
  c.font = `700 28px ${sans}`;
  c.fillText(no, mastX + MAST / 2, SIDE + titleH + 24);
  c.fillStyle = ink;
  c.font = `700 19px ${sans}`;
  c.fillText(date, mastX + MAST / 2, SIDE + titleH + 55, MAST);

  // The headline, upright, turned as the page turns it.
  const set = setHead(front.head, 240, TOP * 0.985);
  let size = Math.min(170, set.size);
  const heads = set.lines.map((s) => groupsOf(s, latin).flat());
  size = Math.min(size, TOP / Math.max(...heads.map(emOf)));
  const took = heads.length * size * 1.12;
  const headRight = mastX - GAP;
  c.font = `800 ${size}px ${display}`;
  heads.forEach((cells, i) => column(cells, headRight - size * 1.12 * (i + 0.5), SIDE, size));

  // The bar over the photograph, and the photograph.
  const picW = Math.floor(headRight - took - GAP - SIDE);
  c.fillRect(SIDE, SIDE, picW, DECK - 6);
  c.fillStyle = paper;
  c.font = `800 ${Math.min(46, (picW - 30) / [...front.deck].length)}px ${display}`;
  c.fillText(front.deck, SIDE + picW / 2, SIDE + (DECK - 6) / 2 + 1, picW - 20);
  c.fillStyle = ink;
  const print = Object.assign(document.createElement('canvas'), { width: picW, height: TOP - DECK });
  printPhoto(print, photo, 5.5, night);
  c.drawImage(print, SIDE, SIDE + DECK);

  // The story, in columns from the right.
  const top = SIDE + TOP + 30;
  const foot = 168;
  const wide = W - SIDE * 2;
  const tall = H - foot - top - 22;
  const LEAD = 1.75;
  const body = fitBody(front.body, wide, tall, [34, 32, 30, 29, 28, 27, 26, 25, 24, 22], { lead: LEAD, latin });
  const across = Math.floor(wide / (body.size * LEAD));
  const rowH = body.deep * body.size;
  c.font = `400 ${body.size}px ${mincho}`;
  body.lines.forEach((line: Line, i) => {
    const row = Math.floor(i / across);
    const x = W - SIDE - body.size * LEAD * ((i % across) + 0.5);
    // Justified, as on the page.
    const left = body.deep - line.indent - emOf(line.cells);
    const spread = !line.last && line.cells.length > 1 && left > 0 && left <= 2 ? (left * body.size) / (line.cells.length - 1) : 0;
    column(line.cells, x, top + row * (rowH + 30) + line.indent * body.size, body.size, spread);
  });
  c.globalAlpha = 0.38;
  if (body.rows > 1) c.fillRect(SIDE, top + rowH + 15, wide, 1);
  c.globalAlpha = 1;

  // Room left over gets the ground of the masthead: left boots, all but one.
  const used = body.rows > 1 ? across : body.lines.length;
  const spare = wide - used * body.size * LEAD - GAP;
  if (spare > 90) {
    const boot = (x: number, y: number, right = false) => c.fill(new Path2D(right ? `M${x} ${y}h9v11q1 3 5.500 4 4.500 1 4.500 4.500h-19z` : `M${x} ${y}h-9v11q-1 3-5.500 4-4.500 1-4.500 4.500h19z`));
    c.save();
    c.beginPath();
    c.rect(SIDE, top, spare, tall);
    c.clip();
    c.globalAlpha = 0.3;
    const odd = [Math.floor(spare / 71), Math.floor(tall / 116)] as const;
    for (let j = 0; j * 58 < tall; j++)
      for (let i = 0; i * 35.4 * 1.3 < spare + 40; i++) {
        const x = SIDE + i * 46 + (j % 2 ? 23 : 0) + 24;
        const y = top + j * 58 + 10;
        if (i === Math.min(1, odd[0]) && j === odd[1]) boot(x - 18, y, true);
        else boot(x, y);
      }
    c.restore();
    c.strokeStyle = ink;
    c.lineWidth = 2;
    c.strokeRect(SIDE + 1, top + 1, spare - 2, tall - 2);
  }

  // The foot: that it is a play 号外, whose town it is, and where to make one.
  c.fillRect(SIDE, H - foot, wide, 6);
  c.fillRect(SIDE, H - foot + 10, wide, 2);
  c.font = `700 24px ${sans}`;
  c.fillText('あそびの号外です。となり町はどこにもない町です。', W / 2, H - foot + 44, wide);
  c.font = `800 44px ${display}`;
  c.fillText('となり町', W / 2, H - foot + 94);
  c.font = `700 30px ${sans}`;
  c.fillText(SITE, W / 2, H - foot + 138, wide);
  return new Promise((done) => canvas.toBlob((blob) => done(blob ?? undefined), 'image/png'));
}
