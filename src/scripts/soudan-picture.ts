/**
 * A talk in the street as one picture, 1080×1350 (taller when the words need it), to send to somebody (the button 画像で送る of scripts/soudan-you.ts):
 * the trouble as the headline, who answered what, and what came of it. Drawn here in the browser; the colours are
 * those of the talk on the page (scripts/soudan.css, soudan-you.css).
 */
import { drawnOf, FRIEND_BODY } from '../lib/soudan-bodies';
import { fitLines, type Measure } from '../lib/soudan-picture';
import { THEN, THEN_FRIEND, isGrave, type Case } from '../lib/soudan-you';

const W = 1080;
const H = 1350;
/** Nothing in the picture is written smaller: it is read on a phone, about a third of its size. */
const SMALL = 34;
const SIDE = 60;
const C = { ground: '#0f1014', dim: '#2b2e37', paper: '#ffffff', ink: '#14181a', light: '#f3f4f6', quiet: '#b6b9c4', name: '#5d6270' };

/** A figure cut out of paper, looking to the right: a white edge round it, as on the black ground of the page. */
async function figure(body: string, size: number): Promise<HTMLCanvasElement> {
  // A little wider than on the page, where flags and hats may stick out of the box.
  const box = { x: -48, y: -92, w: 96, h: 96 };
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.w} ${box.h}" width="${size}" height="${size}">${body}</svg>`)}`;
  await image.decode();
  const canvas = () => Object.assign(document.createElement('canvas'), { width: size, height: size });
  const white = canvas();
  const w = white.getContext('2d')!;
  w.drawImage(image, 0, 0, size, size);
  w.globalCompositeOperation = 'source-in';
  w.fillStyle = C.paper;
  w.fillRect(0, 0, size, size);
  const out = canvas();
  const g = out.getContext('2d')!;
  g.translate(size, 0);
  g.scale(-1, 1);
  const edge = size / 60;
  for (let i = 0; i < 16; i++) g.drawImage(white, Math.cos((i * Math.PI) / 8) * edge, Math.sin((i * Math.PI) / 8) * edge);
  g.drawImage(image, 0, 0, size, size);
  return out;
}

interface Row {
  name: string;
  words: string;
  body: string;
  chosen: boolean;
}

/** Undefined for words nobody jokes about: they never become a picture. */
export async function talkPicture(talk: Case, followed = false): Promise<Blob | undefined> {
  if (isGrave(talk.trouble) || isGrave(talk.friend ?? '')) return undefined;
  const canvas = Object.assign(document.createElement('canvas'), { width: W });
  const g = canvas.getContext('2d')!;
  const family = getComputedStyle(document.documentElement).getPropertyValue('--sans');
  const font = (size: number, weight = 700) => `${weight} ${size}px ${family}`;
  const measure = (weight: number) => (size: number): Measure => (text) => ((g.font = font(size, weight)), g.measureText(text).width);
  const wide = W - SIDE * 2;

  const rows: Row[] = talk.who.map((p) => ({ name: p.name, words: p.say, body: drawnOf(p.id), chosen: p.id === talk.took?.id }));
  // Their answer stands out until the asker has chosen somebody else's.
  if (talk.friend) rows.push({ name: '友だち', words: talk.friend, body: FRIEND_BODY, chosen: followed });
  const decided = rows.some((r) => r.chosen);
  // What came of it, once a word has been followed.
  const after = talk.took ? THEN[talk.took.id] : followed ? THEN_FRIEND : undefined;

  const foot = 112;
  /** The parts with the headline no larger than `cap`, and the talk at `k` of its size. */
  const lay = (cap: number, k: number) => {
    const px = (size: number) => Math.round(size * k);
    const type = (size: number) => Math.max(SMALL, px(size));
    const sizes = [156, 140, 124, 112, 100, 90, 82, 74, 66].filter((size) => size <= cap);
    const head = fitLines(talk.trouble, sizes, wide, 3, measure(800));
    const punch = after ? fitLines(after, [52, 48, 44].map(type), wide, 3, measure(800)) : undefined;
    const face = px(rows.length > 3 ? 172 : 200);
    const bubbleX = SIDE + face + 14;
    const bubbleW = W - SIDE - bubbleX;
    const laid = rows.map((r) => {
      const said = fitLines(r.words, (rows.length > 3 ? [37, 34] : [42, 39]).map(type), bubbleW - 64, 3, measure(700));
      return { ...r, said, h: Math.max(face * 0.78, 80 + said.lines.length * said.size * 1.42) };
    });
    const headH = 100 + head.lines.length * head.size * 1.25;
    const rowsH = laid.reduce((sum, r) => sum + r.h, 0);
    const punchH = punch ? 58 + punch.lines.length * punch.size * 1.45 : 0;
    // The least air: between the rows, above the headline's foot and above the end.
    const spare = H - headH - rowsH - punchH - foot - 16 * (laid.length + 1);
    return { head, punch, face, bubbleX, bubbleW, laid, headH, rowsH, punchH, spare };
  };
  // The talk gives way a little before the headline does.
  const tries = [[156, 1.1], [156, 1], [140, 1], [124, 1], [124, 0.92], [112, 0.92], [100, 0.92], [100, 0.84], [90, 0.84], [82, 0.8], [74, 0.76], [66, 0.7]] as const;
  let laidOut = lay(tries[0][0], tries[0][1]);
  for (const t of tries.slice(1)) {
    if (laidOut.spare >= 0) break;
    laidOut = lay(t[0], t[1]);
  }
  const { head, punch, face, bubbleX, bubbleW, laid, headH, rowsH, punchH } = laidOut;
  // A talk that does not fit even so makes a taller picture: nothing is left out. (Setting the height clears the canvas.)
  const least = headH + rowsH + punchH + foot + 16 * (laid.length + 1);
  const height = Math.max(H, Math.ceil(least));
  canvas.height = height;
  // What room is left goes between the parts.
  const spare = Math.max(0, height - headH - rowsH - punchH - foot);
  const gap = Math.min(34, spare / (laid.length + 1));
  const lead = Math.max(0, spare - gap * (laid.length + 1)) / 2;

  g.fillStyle = C.ground;
  g.fillRect(0, 0, W, height);
  g.textBaseline = 'middle';
  const write = (text: string, x: number, y: number, size: number, weight: number, fill: string) => {
    g.font = font(size, weight);
    g.fillStyle = fill;
    g.fillText(text, x, y);
  };
  const block = (x: number, y: number, w: number, h: number, r: number, fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  };

  let y = lead;
  write('町の人に相談しました', SIDE, y + 64, 34, 700, C.quiet);
  y += 100;
  for (const line of head.lines) {
    write(line, SIDE, y + head.size * 0.625, head.size, 800, C.paper);
    y += head.size * 1.25;
  }
  y += gap;

  for (const r of laid) {
    const on = r.chosen || !decided;
    const fill = on ? C.paper : C.dim;
    block(bubbleX, y, bubbleW, r.h, 30, fill);
    g.beginPath();
    g.moveTo(bubbleX + 2, y + r.h / 2 - 16);
    g.lineTo(bubbleX - 18, y + r.h / 2);
    g.lineTo(bubbleX + 2, y + r.h / 2 + 16);
    g.fillStyle = fill;
    g.fill();
    g.globalAlpha = on ? 1 : 0.55;
    g.drawImage(await figure(r.body, face), SIDE - 10, y + r.h / 2 - face * 0.61);
    g.globalAlpha = 1;
    const textH = 48 + r.said.lines.length * r.said.size * 1.42;
    let ty = y + (r.h - textH) / 2 + 6;
    write(r.name, bubbleX + 34, ty + 16, SMALL, 700, on ? C.name : C.quiet);
    if (r.chosen) {
      g.font = font(SMALL, 700);
      const tag = 'これにした';
      const tw = g.measureText(tag).width + 36;
      block(bubbleX + bubbleW - tw - 20, ty - 8, tw, 50, 25, C.ground);
      write(tag, bubbleX + bubbleW - tw - 2, ty + 18, SMALL, 700, C.paper);
    }
    ty += 48;
    // In ( ) nobody speaks: it is what one sees.
    const seen = r.words.startsWith('（');
    for (const line of r.said.lines) {
      write(line, bubbleX + 34, ty + r.said.size * 0.71, r.said.size, seen ? 500 : 700, on ? C.ink : C.light);
      ty += r.said.size * 1.42;
    }
    y += r.h + gap;
  }

  if (punch) {
    write('それから', SIDE, y + 22, SMALL, 700, C.quiet);
    y += 58;
    for (const line of punch.lines) {
      write(line, SIDE, y + punch.size * 0.72, punch.size, 800, C.paper);
      y += punch.size * 1.45;
    }
  }

  block(SIDE, height - foot + 10, wide, 2, 1, C.dim);
  write('となり町', SIDE, height - 52, 36, 800, C.paper);
  g.textAlign = 'right';
  write('ai.degucha.com', W - SIDE, height - 52, SMALL, 700, C.quiet);
  return new Promise((done) => canvas.toBlob((blob) => done(blob ?? undefined), 'image/png'));
}
