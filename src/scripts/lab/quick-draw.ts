/** Lets one whole experiment (src/lib/lab/quick.ts) fall into place on a canvas, slowly at first and then in a rush. */
import { mean, middle, type Quick, type Rows, type Split, type Spread } from '../../lib/lab/quick';
import { GUESTS, gap } from '../../lib/lab/himo';
import { GUEST, cord } from './himo-draw';
import { span, timeAt } from '../../lib/lab/nobiru-mochi';
import { mochiScene } from './mochi-draw';
import { font, hiLine, loop, onLook, pen, reduced, type Tones } from './kit';

type Pen = ReturnType<typeof pen>;
const LONG = 4.2;
/** Seconds a dot is in the air. */
const FALL = 0.4;
const HEAD = 34;

/** How many of `n` have been let go at `s` (0 to 1): the first ones one at a time, so that it can be seen what a dot is. */
const gone = (n: number, s: number) => (s >= 1 ? n : Math.min(n, Math.floor(n * (0.012 * s + 0.988 * s ** 3))));
/** And back: when the i-th was let go. */
function whenOf(n: number): number[] {
  const at: number[] = [];
  for (let s = 0; at.length < n && s <= 1; s += 0.002) while (at.length < gone(n, s)) at.push(s);
  while (at.length < n) at.push(1);
  return at;
}
const head = ({ c, t }: Pen, words: string, count = '') => {
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  c.font = font(14);
  c.fillStyle = t.text;
  c.fillText(words, 14, 24);
  if (!count) return;
  const wide = c.measureText(words).width;
  if (14 + wide + 70 > c.canvas.clientWidth) return;
  c.textAlign = 'right';
  c.fillStyle = t.muted;
  c.fillText(count, c.canvas.clientWidth - 14, 24);
};
/** Words centred at x that never leave the picture. */
const within = (c: CanvasRenderingContext2D, words: string, x: number, y: number, w: number) => {
  const half = c.measureText(words).width / 2 + 6;
  c.textAlign = 'center';
  c.fillText(words, Math.max(half, Math.min(w - half, x)), y);
};

function split(p: Pen, q: Split, when: number[], s: number) {
  const { c, w, h, t } = p;
  const n = q.bins.length;
  const out = gone(q.falls.length, s);
  const sums = q.bins.map((_, i) => q.falls.reduce((a, f) => a + (f === i ? 1 : 0), 0));
  const [left, gap] = [14, 14];
  const bw = (w - left * 2 - gap * (n - 1)) / n;
  const top = HEAD + 54;
  const low = h - 34;
  let size = Math.min(22, bw / 5);
  while (size > 2 && Math.ceil(Math.max(...sums) / Math.floor(bw / size)) * size > low - top) size *= 0.97;
  const cols = Math.floor(bw / size);
  const inset = (bw - cols * size) / 2;
  // A row fills here and there, not from the left: dots in the air stood like stairs, and that looked broken.
  let hop = Math.max(1, Math.round(cols * 0.38));
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  while (gcd(cols, hop) > 1) hop++;
  const now = new Array<number>(n).fill(0);
  c.fillStyle = t.surface;
  for (let i = 0; i < n; i++) (c.beginPath(), c.roundRect(left + i * (bw + gap), top - 6, bw, low - top + 6, 8), c.fill());
  c.fillStyle = t.text;
  for (let i = 0; i < out; i++) {
    const bin = q.falls[i]!;
    const k = now[bin]!++;
    const y = low - (Math.floor(k / cols) + 1) * size;
    const air = Math.min(1, ((s - when[i]!) * LONG) / FALL);
    c.fillRect(left + bin * (bw + gap) + inset + ((k * hop) % cols) * size, s >= 1 ? y : top + (y - top) * air * air, size - 1, size - 1);
  }
  const part = (i: number) => Math.round((now[i]! / Math.max(1, out)) * 100);
  // Two shares make a hundred, whatever the rounding.
  const share = (i: number) => (n === 2 && i === 1 ? 100 - part(0) : part(i));
  q.bins.forEach((name, i) => {
    const x = left + i * (bw + gap) + bw / 2;
    c.textAlign = 'center';
    c.fillStyle = t.text;
    c.font = font(26);
    if (out) c.fillText(`${share(i)}%`, x, HEAD + 36);
    c.font = font(name.length * 13 > bw ? 12 : 14);
    c.fillText(name, x, h - 12);
  });
  head(p, q.head, `${out}`);
}

function spread(p: Pen, q: Spread, when: number[], s: number, flag: number | null) {
  const { c, w, h, t } = p;
  const out = gone(q.falls.length, s);
  const cols = Math.ceil(q.to / q.step);
  const [left, low, top] = [12, h - 30, HEAD + 62];
  const cw = (w - left * 2) / cols;
  const colOf = (v: number) => Math.min(cols - 1, Math.floor(v / q.step));
  const x = (v: number) => left + Math.min(q.to, v + (q.step === 1 ? 0.5 : 0)) / q.to * (w - left * 2);
  const most = new Array<number>(cols).fill(0);
  for (const f of q.falls) most[colOf(f)]!++;
  const ch = Math.min(cw, (low - top) / Math.max(...most));
  const now = new Array<number>(cols).fill(0);
  c.fillStyle = t.text;
  for (let i = 0; i < out; i++) {
    const col = colOf(q.falls[i]!);
    const y = low - ++now[col]! * ch;
    const air = Math.min(1, ((s - when[i]!) * LONG) / FALL);
    c.fillRect(left + col * cw + 0.5, s >= 1 ? y : top + (y - top) * air * air, Math.max(1.5, cw - 1), Math.max(0.9, ch - (ch > 3 ? 1 : 0)));
  }
  c.fillStyle = t.line;
  c.fillRect(left, low, w - left * 2, 1.5);
  c.font = font(13);
  c.fillStyle = t.muted;
  for (const k of q.ticks) within(c, `${k}${q.unit}`, x(k), h - 10, w);
  // The visitor's own guess stands there from the start; what came out joins it at the end.
  const v = q.end === 'mean' ? mean(q.falls) : middle(q.falls);
  if (flag !== null && (s < 1 || Math.abs(x(flag) - x(v)) > 6)) {
    c.fillStyle = t.muted;
    c.fillRect(x(flag) - 1, HEAD + 32, 2, low - HEAD - 32);
  }
  if (s >= 1) {
    hiLine(c, t, 4, () => { c.moveTo(x(v), HEAD + 20); c.lineTo(x(v), low); });
    c.fillStyle = t.text;
    c.font = font(18);
    within(c, `${q.end === 'mean' ? '平均' : 'まん中'} ${v < 20 ? v.toFixed(1).replace(/\.0$/, '') : Math.round(v)}${q.unit}`, x(v), HEAD + 14, w);
  }
  if (flag !== null && (s < 1 || Math.abs(x(flag) - x(v)) > 6)) {
    c.font = font(13);
    // Away from where the result will stand, unless there is no room on that side.
    // A guess past the end of the line stands at the end, with an arrow.
    const words = `あなた ${flag}${q.unit}${flag > q.to ? ' →' : ''}`;
    const room = c.measureText(words).width + 8;
    const leftward = x(flag) < x(v) ? x(flag) > room : x(flag) + room > w;
    c.textAlign = leftward ? 'right' : 'left';
    const [tx, ty] = [x(flag) + (leftward ? -6 : 6), HEAD + (leftward === x(flag) < x(v) ? 42 : 58)];
    c.strokeStyle = t.bg;
    c.lineWidth = 5;
    c.strokeText(words, tx, ty);
    c.fillStyle = t.muted;
    c.fillText(words, tx, ty);
  }
  head(p, q.head, `${out}`);
}

function rows(p: Pen, q: Rows, s: number) {
  const { c, w, h, t } = p;
  const step = (h - HEAD - 34) / q.rows.length;
  const from = 14;
  const wide = w - 28;
  const out = Math.max(1, gone(q.rows[0]!.hits.length, Math.max(0.12, s)));
  q.rows.forEach((r, i) => {
    let n = 0;
    for (let k = 0; k < out; k++) n += r.hits[k]!;
    const share = n / out;
    const y = HEAD + 6 + i * step;
    const thick = Math.min(34, step - 28);
    c.textAlign = 'left';
    c.font = font(14);
    c.fillStyle = t.text;
    c.fillText(r.name, from, y + 16);
    c.fillStyle = t.surface;
    c.beginPath();
    c.roundRect(from, y + 22, wide, thick, 6);
    c.fill();
    c.fillStyle = t.text;
    c.beginPath();
    c.roundRect(from, y + 22, Math.max(3, Math.min(1, share / q.full) * wide), thick, 6);
    c.fill();
    c.textAlign = 'right';
    c.font = font(17);
    c.fillText(`${q.full < 0.2 ? (share * 100).toFixed(1) : Math.round(share * 100)}%`, w - 14, y + 16);
  });
  const foot = q.line ? `${q.per}（線は、${q.lineName}）` : q.per;
  if (q.line) hiLine(c, t, 3, () => {
    const x = from + (q.line / q.full) * wide;
    // Across the bars only: the names between them stay readable.
    q.rows.forEach((_, i) => { const y = HEAD + 6 + i * step + 22; c.moveTo(x, y - 1); c.lineTo(x, y + Math.min(34, step - 28) + 1); });
  });
  c.font = font(13);
  c.fillStyle = t.muted;
  within(c, foot, w / 2, h - 8, w);
  head(p, q.head);
}

function years(p: Pen, q: Extract<Quick, { kind: 'years' }>, s: number) {
  const { c, w, h, t } = p;
  const top = HEAD + 22;
  const step = (h - top - 4) / q.rows.length;
  const half = Math.min(150, w / 2 - 44);
  const tall = step - 5;
  c.font = font(13);
  c.fillStyle = t.text;
  q.names.forEach((name, i) => within(c, name, w / 2 + (i ? 1 : -1) * (30 + half / 2), HEAD + 14, w));
  q.rows.forEach((row, at) => {
    const on = Math.max(0, Math.min(1, s * q.rows.length * 1.05 - at));
    if (!on) return;
    const y = top + at * step;
    c.textAlign = 'center';
    c.font = font(13);
    c.fillStyle = t.muted;
    c.fillText(`${at + 1}年め`, w / 2, y + tall / 2 + 5);
    for (const who of [0, 1] as const) {
      const x = who ? w / 2 + 30 : w / 2 - 30 - half;
      c.beginPath();
      c.roundRect(x + (row.sent[who] ? (who ? 1 : -1) * (1 - on) * half * 0.8 : 0), y, half, tall, 4);
      if (row.sent[who]) {
        c.fillStyle = t.text;
        c.fill();
      } else {
        c.setLineDash([5, 4]);
        c.lineWidth = row.forgot[who] ? 2.5 : 1.5;
        c.strokeStyle = row.forgot[who] ? t.text : t.muted;
        c.stroke();
        c.setLineDash([]);
      }
      c.textAlign = 'center';
      c.fillStyle = row.sent[who] ? t.bg : row.forgot[who] ? t.text : t.muted;
      c.fillText(row.sent[who] ? (who ? '← 年賀状' : '年賀状 →') : row.forgot[who] ? '忘れた' : '出さない', x + half / 2 + (row.sent[who] ? (who ? 1 : -1) * (1 - on) * half * 0.8 : 0), y + tall / 2 + 5);
    }
  });
  head(p, q.head);
}

/** Close to the ground: the rope rises as it gets longer, and whoever fits comes through under it. */
function rope(p: Pen, q: Extract<Quick, { kind: 'rope' }>, s: number) {
  const { c, w, h, t } = p;
  const more = q.more * Math.min(1, s * 1.05);
  const cm = gap(more) * 100;
  const low = h - 40;
  const u = Math.min((low - HEAD - 12) / 17.5, w / 44);
  c.fillStyle = t.soft;
  c.fillRect(0, low, w, h - low);
  const [from, wide] = [Math.max(0, (w - 46 * u) / 2), 42 * u];
  const at = { ari: from + 3 * u, mikan: from + 10 * u, neko: from + wide - 13.5 * u };
  for (const g of GUESTS) {
    GUEST[g.id](c, t, at[g.id], low, u, g.needs * 100 <= cm + 1e-9);
    c.font = font(13);
    c.fillStyle = t.text;
    within(c, g.name, at[g.id], h - 14, w);
  }
  cord(c, t, 0, w, low - cm * u - 2);
  head(p, q.head, `＋${Math.round(more * 100)}cm`);
  c.font = font(16);
  c.fillStyle = t.text;
  // Over the mandarin there is room for it, once the rope is high enough.
  if (cm > 10) within(c, `${cm.toFixed(1)}cm`, at.mikan, low - cm * u + 24, w);
}

/** The share of the way goes evenly, so the clock runs faster and faster. */
function walk(p: Pen, q: Extract<Quick, { kind: 'mochi' }>, s: number) {
  const time = timeAt(s, q.grow);
  mochiScene(p.c, p.t, p.w, p.h, HEAD, time, q.grow, true);
  head(p, q.head, span(time));
}

/** Runs `q`, and calls `end` once when everything has come down. Pressing the picture goes straight there. */
export function show(canvas: HTMLCanvasElement, q: Quick, flag: number | null, signal: AbortSignal, end: () => void): void {
  let s = 0;
  let over = false;
  let done = 0;
  const when = 'falls' in q ? whenOf(q.falls.length) : [];
  const long = q.kind === 'ant' ? 6.5 : q.kind === 'worlds' ? 6 : q.kind === 'votes' ? 3.2 : q.kind === 'mochi' ? 8 : LONG;
  const draw = () => {
    if (!canvas.clientWidth) return;
    const p = pen(canvas);
    const { c, w, h, t } = p;
    if (q.kind === 'split') split(p, q, when, s);
    else if (q.kind === 'rope') rope(p, q, s);
    else if (q.kind === 'mochi') walk(p, q, s);
    else if (q.kind === 'years') years(p, q, s);
    else if (q.kind === 'spread') spread(p, q, when, s, flag);
    else if (q.kind === 'rows') rows(p, q, s);
    else if (q.kind === 'digits') {
      const out = gone(q.falls.length, s);
      const sums = new Array<number>(10).fill(0);
      for (let i = 0; i < out; i++) sums[q.falls[i]!]!++;
      const most = Math.max(5, ...sums);
      const cols = q.cols ?? 9;
      const cw = (w - 24) / cols;
      const under = q.foot ? 54 : 34;
      for (let d = 1; d <= cols; d++) {
        const tall = (sums[d]! / most) * (h - HEAD - 32 - under);
        const x = 12 + (d - 1) * cw;
        c.fillStyle = t.text;
        c.beginPath();
        c.roundRect(x + 2, h - under - tall, cw - 4, tall, 4);
        c.fill();
        c.textAlign = 'center';
        c.font = font(20);
        c.fillText(String(d), x + cw / 2, h - under + 23);
        c.font = font(13);
        if (out) c.fillText(`${Math.round((sums[d]! / out) * 100)}%`, x + cw / 2, h - under - 7 - tall);
      }
      if (q.foot) {
        c.fillStyle = t.muted;
        within(c, q.foot, w / 2, h - 8, w);
      }
      head(p, q.head);
    } else if (q.kind === 'lines') lines(p, q, s);
    else if (q.kind === 'votes') votes(p, q, s);
    else if (q.kind === 'ant') ant(p, q);
    else worlds(p, q, t);
  };
  const run = loop(signal, (dt) => {
    s = Math.min(1, s + dt / long);
    advance();
    draw();
    if (s < 1) return true;
    finish();
    return false;
  });
  const advance = () => {
    if (q.kind === 'ant') for (const to = gone(q.steps, Math.min(1, s * 1.02)); done < to; done++) q.ant.step();
    if (q.kind === 'worlds') for (const to = Math.floor(q.turns * s); done < to; done++) (q.a.step(), q.b.step());
  };
  const finish = () => {
    if (over) return;
    over = true;
    end();
  };
  const jump = () => {
    run.stop();
    s = 1;
    advance();
    draw();
    finish();
  };
  canvas.addEventListener('click', jump, { signal });
  onLook(canvas, signal, draw);
  if (reduced()) jump();
  else run.start();
}

function lines(p: Pen, q: Extract<Quick, { kind: 'lines' }>, s: number) {
  const { c, w, h, t } = p;
  const [left, top, low] = [14, HEAD + 20, h - 32];
  // Names stand at the right ends of the lines.
  c.font = font(14);
  const right = Math.max(...q.lines.map((l) => c.measureText(`${l.name} 00${q.unit}`).width)) + 22;
  const y = (v: number) => low - ((v - q.from) / (q.to - q.from)) * (low - top);
  const count = q.lines[0]!.at.length - 1;
  const x = (i: number) => left + (i / count) * (w - left - right);
  if (q.mark) {
    c.fillStyle = t.line;
    c.fillRect(left, y(q.mark.at), w - left * 2, 1.5);
    c.font = font(13);
    c.fillStyle = t.muted;
    c.textAlign = 'right';
    c.fillText(q.mark.name, w - left, y(q.mark.at) - 7);
  }
  const upto = count * s;
  const whole = Math.floor(upto);
  const trace = (at: readonly number[]) => {
    c.moveTo(x(0), y(at[0]!));
    for (let i = 1; i <= whole; i++) c.lineTo(x(i), y(at[i]!));
    if (whole < count) c.lineTo(x(upto), y(at[whole]! + (at[whole + 1]! - at[whole]!) * (upto - whole)));
  };
  const ends = q.lines.map((l) => y(l.at[Math.min(count, whole)]!));
  q.lines.forEach((l, k) => {
    if (l.main) hiLine(c, t, 6, () => trace(l.at));
    else {
      c.beginPath();
      trace(l.at);
      c.setLineDash(k ? [6, 5] : []);
      c.strokeStyle = t.text;
      c.lineWidth = 2.5;
      c.stroke();
      c.setLineDash([]);
    }
    // Two that end close together are told apart.
    const near = ends.findIndex((e, o) => o !== k && !q.lines[o]!.main && !l.main && Math.abs(e - ends[k]!) < 18);
    const shift = near < 0 ? 0 : (ends[k]! < ends[near]! || (ends[k] === ends[near] && k < near) ? -1 : 1) * (10 - Math.abs(ends[k]! - ends[near]!) / 2);
    c.font = font(14);
    c.fillStyle = t.text;
    c.textAlign = 'left';
    const v = Math.round(l.at[Math.min(count, whole)]!);
    c.fillText(`${l.name} ${v}${q.unit}`, x(upto) + 10, ends[k]! + shift + 5);
  });
  c.font = font(13);
  c.fillStyle = t.muted;
  c.textAlign = 'left';
  c.fillText(q.left, left, h - 9);
  c.textAlign = 'center';
  c.fillText(q.right, Math.min(x(count), w - 36), h - 9);
  head(p, q.head);
}

function votes(p: Pen, q: Extract<Quick, { kind: 'votes' }>, s: number) {
  const { c, w, h, t } = p;
  const step = (h - HEAD - 10) / q.ways.length;
  q.ways.forEach((way, i) => {
    const on = Math.max(0, Math.min(1, s * q.ways.length - i));
    const y = HEAD + 4 + i * step;
    c.textAlign = 'left';
    c.font = font(16);
    c.fillStyle = t.text;
    c.fillText(way.name, 14, y + step / 2 + 5);
    const from = 90;
    const thick = (step - 16) / q.foods.length;
    const most = Math.max(...way.score.map((v) => v ?? 0));
    way.score.forEach((v, k) => {
      const at = y + 6 + k * thick;
      const wide = ((v ?? 0) / most) * (w - from - 142) * on;
      c.fillStyle = k === way.win && on === 1 ? t.text : t.soft;
      c.beginPath();
      c.roundRect(from, at, Math.max(2, wide), thick - 3, 4);
      c.fill();
      c.font = font(k === way.win && on === 1 ? 14 : 13);
      c.fillStyle = k === way.win && on === 1 ? t.text : t.muted;
      if (on > 0) c.fillText(v === null ? `${q.foods[k]} 外す` : `${q.foods[k]} ${Math.round(v * on)}${way.unit}${k === way.win && on === 1 ? ' 勝ち' : ''}`, from + Math.max(2, wide) + 8, at + thick / 2 + 4);
    });
  });
  head(p, q.head);
}

function ant(p: Pen, q: Extract<Quick, { kind: 'ant' }>) {
  const { c, w, h, t } = p;
  const { box, cells, size } = q.ant;
  const [bw, bh] = [box.x1 - box.x0 + 3, box.y1 - box.y0 + 3];
  const u = Math.min(12, (w - 20) / bw, (h - HEAD - 14) / bh);
  const [ox, oy] = [(w - bw * u) / 2, HEAD + 4 + (h - HEAD - 14 - bh * u) / 2];
  c.fillStyle = t.text;
  for (let y = box.y0; y <= box.y1; y++) for (let x = box.x0; x <= box.x1; x++) if (cells[y * size + x]) c.fillRect(ox + (x - box.x0 + 1) * u, oy + (y - box.y0 + 1) * u, u + 0.3, u + 0.3);
  c.beginPath();
  c.arc(ox + (q.ant.x - box.x0 + 1.5) * u, oy + (q.ant.y - box.y0 + 1.5) * u, Math.max(5, u * 0.7), 0, 7);
  c.fillStyle = t.hi;
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = t.text;
  c.stroke();
  head(p, q.head, `${q.ant.steps.toLocaleString('ja-JP')}歩`);
}

function worlds({ c, w, h, ...rest }: Pen, q: Extract<Quick, { kind: 'worlds' }>, t: Tones) {
  // One picture: what is alive in the first, and in yellow every cell that is different in the second.
  const u = Math.min((w - 20) / q.a.w, (h - HEAD - 14) / q.a.h);
  const [ox, oy] = [(w - q.a.w * u) / 2, HEAD + 4 + (h - HEAD - 14 - q.a.h * u) / 2];
  c.fillStyle = t.surface;
  c.fillRect(ox, oy, q.a.w * u, q.a.h * u);
  let n = 0;
  for (let y = 0; y < q.a.h; y++) for (let x = 0; x < q.a.w; x++) {
    const i = y * q.a.w + x;
    const [a, b] = [q.a.cells[i]!, q.b.cells[i]!];
    if (a !== b) {
      n++;
      c.fillStyle = t.text;
      c.fillRect(ox + x * u - 0.5, oy + y * u - 0.5, u + 1, u + 1);
      c.fillStyle = t.hi;
      c.fillRect(ox + x * u + 0.5, oy + y * u + 0.5, u - 1, u - 1);
    } else if (a) {
      c.fillStyle = t.muted;
      c.fillRect(ox + x * u + 0.4, oy + y * u + 0.4, u - 0.8, u - 0.8);
    }
  }
  head({ c, w, h, ...rest }, q.head, `${n}マス`);
}
