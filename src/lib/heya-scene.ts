/**
 * あなたの部屋, the first screen: the room itself, drawn as one picture out of what this browser holds. Eight things stand
 * in it; one that nothing has come into yet stands there empty (bare boards, pale marks where posters hung) under a slip with its name.
 * Two rooms, one for a computer and one for a phone, and each thing is drawn into the box the room gives it. Rules: docs/works/heya.md.
 */
import type { Room, Thing } from './heya';

export type Piece = 'posters' | 'days' | 'frames' | 'lab' | 'shots' | 'shelf' | 'tools' | 'solved';
interface Box { x: number; y: number; w: number; h: number }
export interface Plan { id: 'wide' | 'tall'; w: number; h: number; floor: number; font: number; window: Box; kotatsu: Box; mochi: Box; at: Record<Piece, Box> }

/** What each thing is called, what fills it (`how` for whoever listens to the page, `more` when it is pressed), where that begins, and the part of the page that shows it from near. */
export const PIECES: Record<Piece, { name: string; how: string; more: string; go: string; from: string; to: string }> = {
  posters: { name: 'ポスター', how: 'ゲームを1つ遊ぶ', more: 'ゲームを1つ遊ぶと、そのポスターがここにはられます。', go: 'ゲームをえらぶ', from: 'games/', to: 'hy-wall-t' },
  days: { name: 'カレンダー', how: '毎日の問題を解く', more: '毎日の問題を1つ解くと、解いた日に丸がつきます。', go: '毎日の問題へ', from: 'games/#daily', to: 'hy-days-t' },
  frames: { name: '人の写真', how: 'だれかの一生を読む', more: '「いくつもの一生」でだれか1人を読みはじめると、その人の写真がかかります。', go: '人をえらぶ', from: 'lives/', to: 'hy-frames-t' },
  lab: { name: '黒板', how: '実験を勘で答える', more: '実験室の問いに勘で答えて、実験で確かめると、点が入ります。カメの部長と勝負です。', go: '実験室へ', from: 'lab/', to: 'hy-board-t' },
  shots: { name: 'ゲームの写真', how: '写真の出るゲームを遊ぶ', more: '終わりに1枚の絵が出るゲームを遊ぶと、その絵がここにとまります。', go: 'どんな写真か見る', from: 'games/album/', to: 'hy-shots-t' },
  shelf: { name: '本棚', how: '小説を1つ読み終える', more: '小説を1つ、終わりまで読むと、その本がここにならびます。', go: '小説をえらぶ', from: 'stories/', to: 'hy-shelf-t' },
  tools: { name: '道具箱', how: 'ツールを1つ使う', more: 'ツールに何か書きこむと、その道具がここに入ります。', go: 'ツールをえらぶ', from: 'tools/', to: 'hy-tools-t' },
  solved: { name: '解いた事件', how: 'うそを1つ見つける', more: '「うそさがし」で、記録の中のうそを1つ見つけると、その事件がここに入ります。', go: '事件をえらぶ', from: 'mysteries/', to: 'hy-solved-t' },
};
export const PIECE_IDS = Object.keys(PIECES) as Piece[];

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
export const PLANS: readonly Plan[] = [
  {
    id: 'wide', w: 1440, h: 640, floor: 470, font: 15,
    window: box(545, 30, 330, 220), kotatsu: box(500, 372, 430, 238), mochi: box(985, 440, 96, 104),
    at: { posters: box(100, 172, 390, 128), lab: box(100, 326, 176, 118), days: box(905, 34, 122, 150), frames: box(1052, 34, 176, 150), shots: box(905, 214, 172, 126), shelf: box(1112, 214, 228, 326), tools: box(100, 492, 158, 98), solved: box(300, 470, 138, 112) },
  },
  {
    id: 'tall', w: 390, h: 600, floor: 440, font: 12.5,
    window: box(16, 92, 146, 98), kotatsu: box(40, 400, 214, 134), mochi: box(312, 478, 50, 56),
    at: { days: box(178, 92, 74, 98), frames: box(264, 92, 110, 98), posters: box(16, 210, 174, 78), shots: box(122, 302, 100, 74), lab: box(16, 302, 92, 74), shelf: box(252, 212, 122, 238), tools: box(16, 540, 84, 54), solved: box(190, 538, 82, 56) },
  },
];

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const n = (x: number) => Math.round(x * 10) / 10;
const rect = (x: number, y: number, w: number, h: number, fill: string, more = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"${more && ` ${more}`}/>`;
const image = (t: Thing, x: number, y: number, w: number, h: number, more = '') => `<image href="${esc(t.pic)}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" preserveAspectRatio="xMidYMid slice"${more && ` ${more}`}/>`;
const words = (x: number, y: number, s: string, size: number, fill: string, more = '') => `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" fill="${fill}" text-anchor="middle"${more && ` ${more}`}>${esc(s)}</text>`;
const turned = (deg: number, x: number, y: number, inside: string) => `<g transform="rotate(${deg} ${n(x)} ${n(y)})">${inside}</g>`;

/** Each thing in its box, whose corner is 0,0. */
const DRAW: Record<Piece, (b: Box, room: Room, plan: Plan, day: string) => string> = {
  posters({ w, h }, room, plan) {
    const many = plan.id === 'wide' ? 4 : 3;
    const pw = Math.min((w - (many - 1) * w * 0.035) / many, h * 0.75);
    // The wall is paler where somebody's posters once hung, and one strip of tape is left.
    const marks = Array.from({ length: many }, (_, i) => {
      if (i < room.posters.length) return '';
      const x = i * (pw + w * 0.035);
      return `${rect(x, 0, pw, pw / 0.75, '#ffffff', 'opacity=".13"')}${i === many - 1 ? turned(-9, x + pw / 2, 0, rect(x + pw * 0.33, -pw * 0.06, pw * 0.34, pw * 0.13, '#fff6e3', 'opacity=".9"')) : ''}`;
    }).join('');
    return marks + room.posters.slice(0, many).map((p, i) => {
      const x = i * (pw + w * 0.035);
      return turned([-1.4, 1.2, -0.6, 1.7][i]!, x + pw / 2, h / 2, `${image(p, x, 0, pw, pw / 0.75)}${rect(x + pw * 0.33, -pw * 0.06, pw * 0.34, pw * 0.13, '#fff6e3', 'opacity=".9"')}`);
    }).join('');
  },
  days({ w, h }, room, _plan, day) {
    const top = h * 0.36;
    const cell = (w * 0.84) / 7;
    const start = new Date(`${day.slice(0, 7)}-01T00:00:00Z`).getUTCDay();
    const last = new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)), 0)).getUTCDate();
    const dots = Array.from({ length: last }, (_, i) => {
      const done = room.days.includes(`${day.slice(0, 8)}${String(i + 1).padStart(2, '0')}`);
      const at = start + i;
      return `<circle cx="${n(w * 0.08 + cell * ((at % 7) + 0.5))}" cy="${n(top + h * 0.09 + ((h * 0.53) / 6) * (Math.floor(at / 7) + 0.5))}" r="${n(cell * (done ? 0.4 : 0.14))}" fill="${done ? '#c8412f' : '#b9a98c'}"/>`;
    }).join('');
    return `${rect(0, 0, w, h, '#fff6e3')}${rect(0, 0, w, top, '#c8412f')}${words(w / 2, top * 0.8, `${Number(day.slice(5, 7))}月`, top * 0.68, '#ffffff', 'class="hr-big"')}${dots}`;
  },
  frames({ w, h }, room) {
    // One large, two small beside it.
    const places = [box(0, 0, w * 0.58, h), box(w * 0.66, 0, w * 0.34, h * 0.46), box(w * 0.66, h * 0.54, w * 0.34, h * 0.46)];
    if (!room.frames.length)
      return places.map((p) => {
        const e = Math.max(3, p.w * 0.07);
        return `${rect(p.x, p.y, p.w, p.h, '#c08a4e')}${rect(p.x + e, p.y + e, p.w - 2 * e, p.h - 2 * e, '#efe3cb')}${rect(p.x + 2.4 * e, p.y + 2.4 * e, p.w - 4.8 * e, p.h - 4.8 * e, '#d8c7a6')}`;
      }).join('');
    return room.frames.slice(0, 3).map((f, i) => {
      const p = places[i]!;
      const e = Math.max(3, p.w * 0.07);
      return `<g class="hue" style="--hue:${f.hue}">${rect(p.x, p.y, p.w, p.h, 'var(--pc-mid)')}${image(f, p.x + e, p.y + e, p.w - 2 * e, p.h - 2 * e)}</g>`;
    }).join('');
  },
  lab({ w, h }, room) {
    const s = Math.min(h * 0.2, w * 0.125);
    const row = (y: number, who: string, score: number) => `<text x="${n(w * 0.12)}" y="${n(y)}" font-size="${n(s * 0.8)}" fill="#ffffff">${who}</text><text class="hr-big" x="${n(w * 0.88)}" y="${n(y)}" font-size="${n(s * 1.5)}" fill="#ffffff" text-anchor="end">${score}</text>`;
    return `${rect(0, 0, w, h, '#c08a4e')}${rect(w * 0.045, w * 0.045, w * 0.91, h - w * 0.09, '#1d2a28')}${room.lab ? `${row(h * 0.44, 'あなた', room.lab.right)}${row(h * 0.78, 'カメの部長', room.lab.kame)}${rect(w * 0.12, h * 0.55, w * 0.76, 1.5, '#5d6f6a')}` : `<path d="M${n(w * 0.12)} ${n(h * 0.3)}q${n(w * 0.3)} ${n(-h * 0.14)} ${n(w * 0.62)} ${n(h * 0.02)}" fill="none" stroke="#33453f" stroke-width="${n(h * 0.1)}" stroke-linecap="round"/>${rect(w * 0.7, h * 0.9, w * 0.12, h * 0.035, '#ffffff')}`}`;
  },
  shots({ w, h }, room) {
    const pw = w * 0.4;
    const ph = h * 0.52;
    const where: [number, number, number][] = [[0.07, 0.1, -4], [0.53, 0.14, 3], [0.29, 0.4, -1]];
    return `${rect(0, 0, w, h, '#8d5f31')}${rect(w * 0.04, w * 0.04, w * 0.92, h - w * 0.08, '#c99b66')}${room.shots.slice(0, 3).map((_, i) => {
      const [x, y, deg] = where[i]!;
      return turned(deg, x * w + pw / 2, y * h, `${rect(x * w, y * h, pw, ph, '#ffffff')}<image data-shot="${i}" x="${n(x * w + pw * 0.06)}" y="${n(y * h + pw * 0.06)}" width="${n(pw * 0.88)}" height="${n(ph - pw * 0.24)}" preserveAspectRatio="xMidYMid slice"/><circle cx="${n(x * w + pw / 2)}" cy="${n(y * h + 1)}" r="${n(w * 0.022)}" fill="#c8412f"/>`);
    }).join('')}${room.shots.length ? '' : where.map(([x, y]) => `<circle cx="${n(x * w + pw / 2)}" cy="${n(y * h + h * 0.06)}" r="${n(w * 0.022)}" fill="#c8412f"/>`).join('')}`;
  },
  shelf({ w, h }, room) {
    const side = w * 0.045;
    const rows = 3;
    const tall = (h - side) / rows;
    const inner = w - 2 * side;
    let out = `${rect(0, 0, w, h, '#a87440')}${rect(side, side, inner, h - side * 2, '#5f3f20')}`;
    const place = (t: Thing, x: number, bottom: number, bw: number, bh: number) => image(t, x, bottom - bh, bw, bh);
    // The newest stands with its cover to the front; the others show the back, a strip of their own cover.
    const [front, ...rest] = room.shelf.slice(0, 15);
    let k = 0;
    for (let r = 0; r < rows; r++) {
      const bottom = side + tall * (r + 1) - side;
      let x = side + 4;
      const end = w - side - 4;
      const ch = tall * 0.8;
      if (r === 0 && front) {
        out += place(front, end - ch * 0.667, bottom, ch * 0.667, ch);
      }
      const until = r === 0 && front ? end - ch * 0.667 - 6 : end;
      while (k < rest.length) {
        const bw = w * [0.1, 0.075, 0.12, 0.09][k % 4]!;
        if (x + bw > until || k >= (r + 1) * 5) break;
        out += place(rest[k]!, x, bottom, bw, ch * [0.95, 0.84, 0.9, 1, 0.8][k % 5]!);
        x += bw + 1.5;
        k++;
      }
      out += rect(0, bottom, w, side, '#a87440');
    }
    return out;
  },
  tools({ w, h }, room) {
    const two = room.tools.slice(0, 2).map((t, i) => turned([-7, 6][i]!, w * (0.32 + i * 0.36), h * 0.6, image(t, w * (0.12 + i * 0.38), h * 0.04, w * 0.38, h * 0.5))).join('');
    return `<path d="M${n(w * 0.3)} ${n(h * 0.5)}V${n(h * 0.02)}H${n(w * 0.7)}V${n(h * 0.5)}" fill="none" stroke="#16382f" stroke-width="${n(w * 0.05)}"/>${two}<path d="M0 ${n(h * 0.42)}H${n(w)}L${n(w * 0.96)} ${n(h)}H${n(w * 0.04)}z" fill="#d1603a"/>${rect(0, h * 0.42, w, h * 0.12, '#a84425')}${room.tools.length ? rect(w * 0.42, h * 0.49, w * 0.16, h * 0.16, '#fff6e3') : ''}`;
  },
  solved({ w, h }, room) {
    const two = room.solved.slice(0, 2).map((c, i) => turned([-4, 5][i]!, w * (0.3 + i * 0.4), h * 0.6, image(c, w * (0.08 + i * 0.42), h * 0.02, w * 0.4, h * 0.6))).join('');
    return `${rect(w * 0.03, h * 0.3, w * 0.94, h * 0.2, '#8a5f2c')}${two}${rect(0, h * 0.4, w, h * 0.6, '#d9a765')}${room.solved.length ? `${rect(w * 0.18, h * 0.54, w * 0.64, h * 0.3, '#fff6e3')}${words(w / 2, h * 0.76, `解決 ${room.solved.length}件`, h * 0.17, '#2a1a0b', 'font-weight="700"')}` : ''}`;
  },
};

/** The table with its quilt from November to March, without it in the warm months; on it lies what was begun last. */
function kotatsu({ w, h }: Box, room: Room, plan: Plan, month: number, all: boolean): string {
  const top = h * 0.3;
  const face = h * 0.16;
  const edge = h * 0.055;
  const low = top + face + edge;
  const cold = month >= 11 || month <= 3;
  const quilt = `M${n(w * 0.1)} ${n(low - 2)}H${n(w * 0.9)}L${n(w)} ${n(h * 0.9)}Q${n(w * 0.97)} ${n(h * 1.02)} ${n(w * 0.86)} ${n(h * 0.97)}T${n(w * 0.64)} ${n(h * 0.98)}T${n(w * 0.4)} ${n(h * 0.98)}T${n(w * 0.16)} ${n(h * 0.97)}Q${n(w * 0.02)} ${n(h * 1.02)} 0 ${n(h * 0.9)}z`;
  const under = cold
    ? `<path d="${quilt}" fill="#a5392b"/><path d="${quilt}" fill="url(#hr-quilt-${plan.id})"/><path d="M${n(w * 0.1)} ${n(low - 2)}H${n(w * 0.9)}L${n(w * 0.915)} ${n(low + h * 0.07)}H${n(w * 0.085)}z" fill="#7d2820"/>`
    : `<path d="M${n(w * 0.16)} ${n(low)}h${n(w * 0.06)}l${n(-w * 0.02)} ${n(h * 0.4)}h${n(-w * 0.04)}zM${n(w * 0.78)} ${n(low)}h${n(w * 0.06)}l${n(-w * 0.02)} ${n(h * 0.4)}h${n(-w * 0.02)}z" fill="#6d4522"/>`;
  const table = `<path d="M${n(w * 0.14)} ${n(top)}H${n(w * 0.86)}L${n(w * 0.95)} ${n(top + face)}H${n(w * 0.05)}z" fill="#d39c5e"/>${rect(w * 0.05, top + face, w * 0.9, edge, '#9c6b36')}`;
  const [first, ...rest] = room.desk;
  const foot = top + face * 0.72;
  const bh = h * 0.6;
  const bw = first?.kind === '映画' ? bh * 1.35 : bh * 0.72;
  const book = first ? turned(-3, w * 0.34, foot, image(first, w * 0.36 - bw / 2, foot - bh, bw, bh)) : '';
  const pile = rest.slice(0, 4).map((t, i) => image(t, w * (0.545 + [0, 0.012, -0.008, 0.006][i]!), foot - h * 0.055 * (i + 1), w * 0.19, h * 0.05)).join('');
  const mikan = (x: number, y: number) => `<circle cx="${n(w * x)}" cy="${n(y)}" r="${n(h * 0.052)}" fill="#ee8a22"/><circle cx="${n(w * x)}" cy="${n(y - h * 0.036)}" r="${n(h * 0.011)}" fill="#3f6b2e"/>`;
  const fruit = cold ? `${mikan(0.79, foot - h * 0.045)}${mikan(0.845, foot - h * 0.03)}${mikan(0.815, foot - h * 0.12)}` : `<path d="M${n(w * 0.78)} ${n(foot - h * 0.12)}h${n(w * 0.075)}l${n(-w * 0.01)} ${n(h * 0.12)}h${n(-w * 0.055)}z" fill="#fff6e3"/>`;
  const asleep = all && cold
    ? `<g transform="translate(${n(w * 0.8)} ${n(h * 0.97)}) scale(${n(w / 270)})"><ellipse cx="9" cy="-8" rx="14" ry="9.5" fill="#7f9a4c"/><path d="M12-10q4 3 8 0" fill="none" stroke="#14161b" stroke-width="1.8" stroke-linecap="round"/><path d="M-9-2q-5-10 3-17l4 18z" fill="#5b6b34"/></g>`
    : '';
  return `${under}${table}${pile}${book}${fruit}${asleep}`;
}

/** Rice cakes for the new year, from the day people set them out to the day they break them. */
export const hasMochi = (day: string): boolean => day.slice(5) >= '12-28' || day.slice(5) <= '01-11';
const mochi = ({ w, h }: Box) => `<path d="M${n(w * 0.16)} ${n(h * 0.68)}H${n(w * 0.84)}L${n(w * 0.78)} ${n(h)}H${n(w * 0.22)}z" fill="#c99b66"/><circle cx="${n(w / 2)}" cy="${n(h * 0.83)}" r="${n(w * 0.08)}" fill="#7a5128"/>${rect(w * 0.04, h * 0.6, w * 0.92, h * 0.09, '#e2bd85')}<ellipse cx="${n(w / 2)}" cy="${n(h * 0.49)}" rx="${n(w * 0.4)}" ry="${n(h * 0.14)}" fill="#fffaf0"/><ellipse cx="${n(w / 2)}" cy="${n(h * 0.29)}" rx="${n(w * 0.29)}" ry="${n(h * 0.115)}" fill="#fffaf0"/><path d="M${n(w * 0.22)} ${n(h * 0.37)}q${n(w * 0.28)} ${n(h * 0.09)} ${n(w * 0.56)} 0" fill="none" stroke="#dccfb6" stroke-width="2"/><circle cx="${n(w / 2)}" cy="${n(h * 0.13)}" r="${n(w * 0.105)}" fill="#ee8a22"/><path d="M${n(w / 2)} ${n(h * 0.04)}q${n(w * 0.12)} ${n(-h * 0.07)} ${n(w * 0.2)} 0q${n(-w * 0.1)} ${n(h * 0.05)} ${n(-w * 0.2)} 0z" fill="#3f6b2e"/>`;

const WINDOW = `<rect class="hy-sky" x="8" y="8" width="284" height="172"/><circle class="hy-sun" cx="226" cy="52" r="17"/><path class="hy-hill" d="M8 130q50-42 104-14t92-20t88 24v60H8z"/><path class="hy-roofs" d="M20 180v-38l22-16l22 16v38zM74 180v-54h34v54zM118 180v-30l26-18l26 18v30zM182 180v-46h20v-12h8v12h12v46zM232 180v-34l24-16l24 16v34z"/><path class="hy-lit" d="M36 150h11v11H36zM82 136h8v8h-8zM95 152h8v8h-8zM138 156h12v10h-12zM192 146h9v9h-9zM250 154h11v11h-11z"/><path class="hy-sash" d="M8 8h284v172H8zM150 8v172M8 92h284"/><rect class="hy-sill" y="180" width="300" height="14" rx="3"/><g class="hy-bucho" data-hy-bucho><path d="M-15 0v-7h6v7zM5 0v-7h6v7zM14-8q8-9 13-5t-1 8t-12 3z" fill="#7f9a4c"/><path d="M-20-6q2-19 18-19t18 19z" fill="#5b6b34"/><path d="M-10-8l4-10h8l4 10" fill="none" stroke="#7f9a4c" stroke-width="2.5"/><circle cx="23" cy="-11" r="1.6" fill="#14161b"/></g>`;

/** How far down an empty thing its slip hangs: over the lower edge, like the label under a picture, or on the front of what stands on the floor. */
const SLIP: Record<Piece, number> = { posters: 0.92, days: 1, frames: 1, lab: 1, shots: 1, shelf: 0.5, tools: 0.76, solved: 0.69 };

/** Which of the eight things have something in them. */
export const piecesIn = (room: Room): Piece[] => PIECE_IDS.filter((id) => (id === 'lab' ? !!room.lab : room[id].length > 0));

export const EMPTY_ROOM: Room = { desk: [], posters: [], shelf: [], frames: [], solved: [], tools: [], shots: [], lab: null, days: [] };

/** The room as SVG. `href` makes an address out of a path of the site; `busy` while カメの部長 has the letter of the year to settle. */
export function drawRoom(plan: Plan, room: Room, day: string, hour: number, href: (path: string) => string, busy = false): string {
  const here = piecesIn(room);
  const { w, h, floor, font } = plan;
  const far = 2400;
  const month = Number(day.slice(5, 7));
  const hit = (b: Box) => {
    const px = Math.max(0, (46 - b.w) / 2);
    const py = Math.max(0, (46 - b.h) / 2);
    return `<rect class="hr-hit" x="${n(-px - 4)}" y="${n(-py - 4)}" width="${n(b.w + 2 * px + 8)}" height="${n(b.h + 2 * py + 8)}" rx="6"/>`;
  };
  const things = PIECE_IDS.map((id) => {
    const b = plan.at[id];
    const p = PIECES[id];
    const there = here.includes(id);
    const size = plan.id === 'wide' ? font * 1.1 : font;
    const slip = there ? '' : `<g class="hr-slip">${rect((b.w - size * (p.name.length + 0.9)) / 2, b.h * SLIP[id] - size * 0.95, size * (p.name.length + 0.9), size * 1.9, '#fff6e3', 'rx="3"')}${words(b.w / 2, b.h * SLIP[id] + size * 0.36, p.name, size, '#17211b', 'font-weight="700"')}</g>`;
    const inside = `${DRAW[id](b, room, plan, day)}${slip}`;
    const onFloor = b.y + b.h > floor;
    return `<a class="hr-thing${there ? '' : ' is-yet'}"${there ? '' : ` data-yet="${id}"`} href="${esc(there ? `#${p.to}` : href(p.from))}" aria-label="${there ? `${p.name}を近くで見る` : `${p.name}はまだ空です。${p.how}と物が入ります`}" transform="translate(${b.x} ${b.y})">${hit(b)}${onFloor ? rect(-b.w * 0.03, b.h - 3, b.w * 1.06, 7, '#8f8145') : ''}<g class="hr-art">${inside}</g></a>`;
  });
  const { window: win, kotatsu: k } = plan;
  // The light of the window lies on the mats and goes round with the hour.
  const day0 = hour >= 6 && hour < 17;
  const lean = (11.5 - hour) * -w * 0.028;
  const sx = win.x + win.w * 0.1 + lean;
  const patch = `<path class="hr-sun" d="M${n(sx)} ${floor + 12}h${n(win.w * 0.8)}l${n(lean * 0.6 + win.w * 0.12)} ${n((h - floor) * 0.72)}h${n(-win.w * 1.04)}z"/>`;
  const seams = [-0.5, -0.2, 0.1, 0.36, 0.64, 0.9, 1.2, 1.5].map((f) => {
    const x0 = w * f;
    const x1 = w / 2 + (x0 - w / 2) * 1.22;
    return `M${n(x0)} ${floor}h${n(w * 0.008)}L${n(x1 + w * 0.012)} ${h}H${n(x1)}z`;
  }).join('');
  const first = room.desk[0];
  const table = `<g transform="translate(${k.x} ${k.y})">${kotatsu(k, room, plan, month, !busy && here.length === PIECE_IDS.length)}</g>`;
  return `<svg class="hr-svg is-${plan.id}" viewBox="0 0 ${w} ${h}" role="group" aria-label="あなたの部屋"><defs><pattern id="hr-wall-${plan.id}" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M4 0v26M8 0v26" stroke="var(--wall-2)" stroke-width="1.4"/></pattern><pattern id="hr-quilt-${plan.id}" width="${n(k.w * 0.13)}" height="${n(k.w * 0.13)}" patternUnits="userSpaceOnUse" patternTransform="skewX(-4)"><path d="M0 ${n(k.w * 0.065)}h${n(k.w * 0.13)}M${n(k.w * 0.065)} 0v${n(k.w * 0.13)}" stroke="#fff6e3" stroke-width="${n(k.w * 0.007)}" opacity=".75"/><path d="M0 0h${n(k.w * 0.03)}v${n(k.w * 0.03)}h${n(-k.w * 0.03)}z" fill="#f0b49a" opacity=".55"/></pattern></defs>
${rect(-far, 0, w + 2 * far, floor, `url(#hr-wall-${plan.id})`)}${rect(-far, floor, w + 2 * far, h - floor + 1, '#c9b670')}<path d="${seams}" fill="#2f5a45"/>${rect(-far, floor + (h - floor) * 0.42, w + 2 * far, 5, '#2f5a45')}${rect(-far, floor - 13, w + 2 * far, 13, '#8d5f31')}${day0 ? patch : ''}
${hasMochi(day) ? `<g transform="translate(${plan.mochi.x} ${plan.mochi.y})">${mochi(plan.mochi)}</g>` : ''}${things.join('')}${first ? `<a class="hr-thing" href="${esc(first.href)}" aria-label="${esc(`${first.title}、${first.go}`)}">${table}</a>` : `<a class="hr-thing" data-yet="table" href="${esc(href('stories/'))}" aria-label="こたつ">${table}</a>`}
<rect class="hr-dark" x="${-far}" width="${w + 2 * far}" height="${h + 1}"/><path class="hr-glow" d="M${k.x} ${n(k.y + k.h * 0.93)}Q${n(k.x + k.w / 2)} ${n(k.y + k.h * 1.03)} ${k.x + k.w} ${n(k.y + k.h * 0.93)}L${n(k.x + k.w * 1.06)} ${n(k.y + k.h * 1.03)}Q${n(k.x + k.w / 2)} ${n(k.y + k.h * 1.16)} ${n(k.x - k.w * 0.06)} ${n(k.y + k.h * 1.03)}z"/><svg class="hy-window" x="${win.x}" y="${win.y}" width="${win.w}" height="${win.h}" viewBox="0 0 300 200" aria-hidden="true">${WINDOW}</svg></svg>`;
}
