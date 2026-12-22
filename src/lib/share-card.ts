/**
 * "画像にする" on the game detail page: the round just played (or the best record)
 * drawn as one picture to send, with the game's own thumbnail on top.
 * Text alone ("3問解きました・4:12") was the review's "nothing worth sending".
 *
 * The layout is pure (tested); drawing needs a real canvas and lives in drawShareCard.
 */

export const CARD_W = 1080;
/** Tall enough for a two-line title and five lines of result, so the address is never cut off. */
export const CARD_H = 1520;
const PAD = 64;
const INNER = CARD_W - PAD * 2;

/* The light theme of src/styles/tokens.css. The picture leaves the site, so it does not follow dark mode. */
export const CARD_COLORS = {
  bg: '#ffffff',
  surface: '#f3f4f6',
  text: '#0f1014',
  muted: '#5b5e6a',
  hi: '#ffe500',
} as const;

/** Splits text into lines no wider than `max`, measuring with `measure`. Japanese has no spaces, so it breaks between any two characters, but keeps 、。」 off the start of a line. */
export function wrapLines(text: string, max: number, measure: (s: string) => number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const chars = [...para.trim()];
    if (!chars.length) continue;
    let line = '';
    for (const ch of chars) {
      if (line && measure(line + ch) > max && !/^[、。，．・」』）)!?！？ー]$/.test(ch)) {
        out.push(line);
        line = ch;
      } else {
        line += ch;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

/** Cuts the list to `max` lines, ending the last kept one with …. */
export function clampLines(lines: string[], max: number): string[] {
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  kept[max - 1] = kept[max - 1].replace(/.$/u, '') + '…';
  return kept;
}

/** "2026年12月21日" in Japan time. */
export function cardDate(now: Date): string {
  const jst = new Date(now.getTime() + 9 * 3600_000);
  return `${jst.getUTCFullYear()}年${jst.getUTCMonth() + 1}月${jst.getUTCDate()}日`;
}

/** "ai.degucha.com/games/hinata-neko/" from a full URL. */
export function cardAddress(url: string): string {
  try {
    const u = new URL(url);
    return u.host + u.pathname;
  } catch {
    return url;
  }
}

/** The file name offered when saving. */
export function cardFileName(slug: string, now: Date): string {
  const jst = new Date(now.getTime() + 9 * 3600_000);
  const ymd = jst.toISOString().slice(0, 10).replace(/-/g, '');
  return `${slug}-${ymd}.png`;
}

export interface CardInput {
  title: string;
  /** The result lines (the game's own text, or 「あなたの記録：…」). */
  body: string;
  url: string;
  now: Date;
  /** The game's picture, already loaded. Drawn at 16:10 on top. */
  image?: CanvasImageSource | null;
  display: string;
  sans: string;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Where everything goes. The card is as tall as its text needs (at most CARD_H), so a short result leaves no empty band. */
export function planCard(ctx: CanvasRenderingContext2D, input: CardInput) {
  const picH = Math.round(INNER / 1.6);
  ctx.font = `800 72px ${input.display}`;
  const titleLines = clampLines(wrapLines(input.title, INNER, (s) => ctx.measureText(s).width), 2);
  ctx.font = `700 44px ${input.sans}`;
  const bodyLines = clampLines(wrapLines(input.body, INNER - 80, (s) => ctx.measureText(s).width), 5);
  const dateY = PAD + picH + 76;
  const titleY = dateY + 84;
  const panelTop = titleY + titleLines.length * 86 - 20;
  const panelH = bodyLines.length * LINE_H + 52;
  const footTop = panelTop + panelH + 48;
  const height = Math.min(CARD_H, footTop + 72 + PAD);
  return { picH, titleLines, bodyLines, dateY, titleY, panelTop, panelH, footTop, height };
}

const LINE_H = 62;

/** Draws the card, first setting the canvas height to what the text needs. */
export function drawShareCard(ctx: CanvasRenderingContext2D, input: CardInput): number {
  const c = CARD_COLORS;
  const plan = planCard(ctx, input);
  if (ctx.canvas && ctx.canvas.height !== plan.height) ctx.canvas.height = plan.height;
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, CARD_W, plan.height);

  // The game's picture, 16:10, rounded like the cards on the site.
  const picH = plan.picH;
  ctx.save();
  roundRect(ctx, PAD, PAD, INNER, picH, 36);
  ctx.fillStyle = c.surface;
  ctx.fill();
  ctx.clip();
  const img = input.image as (CanvasImageSource & { width?: number; height?: number }) | null | undefined;
  if (img && img.width && img.height) {
    // cover
    const s = Math.max(INNER / Number(img.width), picH / Number(img.height));
    const w = Number(img.width) * s;
    const h = Number(img.height) * s;
    ctx.drawImage(img, PAD + (INNER - w) / 2, PAD + (picH - h) / 2, w, h);
  }
  ctx.restore();

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = c.muted;
  ctx.font = `700 34px ${input.sans}`;
  ctx.fillText(cardDate(input.now), PAD, plan.dateY);

  ctx.fillStyle = c.text;
  ctx.font = `800 72px ${input.display}`;
  let y = plan.titleY;
  for (const line of plan.titleLines) {
    ctx.fillText(line, PAD, y);
    y += 86;
  }

  // The result on a soft grey panel, big enough to read in a chat thumbnail.
  roundRect(ctx, PAD, plan.panelTop, INNER, plan.panelH, 28);
  ctx.fillStyle = c.surface;
  ctx.fill();
  ctx.fillStyle = c.text;
  ctx.font = `700 44px ${input.sans}`;
  let ly = plan.panelTop + 26 + 46;
  for (const line of plan.bodyLines) {
    ctx.fillText(line, PAD + 40, ly);
    ly += LINE_H;
  }

  // Where it came from: the highlighter pill, the one accent colour.
  ctx.font = `800 34px ${input.display}`;
  const addr = cardAddress(input.url);
  const addrW = Math.min(INNER, ctx.measureText(addr).width + 56);
  roundRect(ctx, PAD, plan.footTop, addrW, 72, 36);
  ctx.fillStyle = c.hi;
  ctx.fill();
  ctx.fillStyle = c.text;
  ctx.fillText(addr, PAD + 28, plan.footTop + 48, INNER - 56);
  return plan.height;
}

/** The result text without the game's name at its start: the card prints the name in big letters above it. */
export function cardBody(title: string, body: string): string {
  const [first, ...rest] = body.split('\n');
  const head = first.startsWith(title) ? first.slice(title.length).trim() : first;
  return [head, ...rest].filter((l) => l.trim()).join('\n') || body;
}
