/** The ring of people with their presents, seen from above (lab/koukan.astro). Every person wears the paper of their own present. */
import { font, hiLine, type Tones } from './kit';

/** Greys only: yellow is kept for a present that came home. */
const INK = '#15161a';
const SHADE = ['#3d404b', '#8b8f9b', '#d6d8df'];
const PAPERS = [[0, 0], [2, 1], [1, 2], [2, 3], [0, 1], [1, 0], [2, 2], [0, 3], [1, 4], [2, 0], [0, 2], [2, 4], [1, 1], [0, 4], [1, 3]] as const;

export interface Spot {
  x: number;
  y: number;
}
export interface Scene {
  /** How many are in the game. */
  n: number;
  /** Where each person sits: seat[person]. Seats go clockwise, seat 0 at the foot. */
  seat: readonly number[];
  /** While people walk to other seats: where each one is now, in seats. */
  walk?: readonly number[];
  /** Whose present each person holds. */
  holds: readonly number[];
  /** Where a present is while it travels, by its owner: from one holder to the next, 0 … 1. */
  fly?: { from: readonly number[]; at: readonly number[]; round: boolean };
  /** Light up those who have their own. */
  light: boolean;
}

/** The pattern of one person: the same on their shoulders and on their present. */
function paper(c: CanvasRenderingContext2D, id: number, x: number, y: number, r: number, trace: () => void) {
  const [shade, motif] = PAPERS[id % PAPERS.length]!;
  c.save();
  c.beginPath();
  trace();
  c.fillStyle = SHADE[shade]!;
  c.fill();
  c.clip();
  c.fillStyle = c.strokeStyle = shade === 0 ? '#fff' : INK;
  c.lineWidth = Math.max(1.5, r * 0.22);
  if (motif === 1) {
    c.beginPath();
    for (let d = -2; d <= 2; d++) {
      c.moveTo(x + d * r * 0.62 - r, y + r);
      c.lineTo(x + d * r * 0.62 + r, y - r);
    }
    c.stroke();
  } else if (motif === 2) {
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        if ((i + j) % 2) continue;
        c.beginPath();
        c.arc(x + i * r * 0.48, y + j * r * 0.48, r * 0.17, 0, 7);
        c.fill();
      }
    }
  } else if (motif === 3) {
    c.fillRect(x - r * 0.16, y - r * 1.2, r * 0.32, r * 2.4);
    c.fillRect(x - r * 1.2, y - r * 0.16, r * 2.4, r * 0.32);
  } else if (motif === 4) {
    const s = r * 0.56;
    for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) if ((i + j) % 2 === 0) c.fillRect(x + i * s, y + j * s, s, s);
  }
  c.restore();
  c.beginPath();
  trace();
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  c.stroke();
}

/** A number on a white slip, where the patterns alone would repeat. */
function tag(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) {
  c.font = font(size);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const w = Math.max(c.measureText(text).width + 4, size + 3);
  c.fillStyle = '#fff';
  c.beginPath();
  c.roundRect(x - w / 2, y - size * 0.62, w, size * 1.24, size * 0.4);
  c.fill();
  c.fillStyle = INK;
  c.fillText(text, x, y + 0.5);
}

function gift(c: CanvasRenderingContext2D, t: Tones, id: number, x: number, y: number, s: number, numbered: boolean) {
  // The bow, then the box.
  c.strokeStyle = t.text;
  c.lineWidth = Math.max(1.5, s * 0.09);
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x, y - s / 2);
  c.bezierCurveTo(x - s * 0.5, y - s * 1, x - s * 0.55, y - s * 0.42, x, y - s / 2);
  c.bezierCurveTo(x + s * 0.55, y - s * 0.42, x + s * 0.5, y - s * 1, x, y - s / 2);
  c.stroke();
  paper(c, id, x, y, s / 2, () => c.roundRect(x - s / 2, y - s / 2, s, s, s * 0.14));
  if (numbered) tag(c, String(id + 1), x, y, Math.max(10, s * 0.52));
}

/** A person from above, facing the middle: shoulders in their own pattern, and the head. */
function person(c: CanvasRenderingContext2D, t: Tones, id: number, p: Spot, turn: number, u: number) {
  c.save();
  c.translate(p.x, p.y);
  c.rotate(turn);
  paper(c, id, 0, 0, u, () => c.ellipse(0, 0, u * 1.08, u * 0.74, 0, 0, 7));
  c.restore();
  c.beginPath();
  c.arc(p.x, p.y, u * 0.5, 0, 7);
  c.fillStyle = t.bg;
  c.fill();
  c.strokeStyle = t.text;
  c.lineWidth = 1.5;
  c.stroke();
}

const ease = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));

export function drawScene(c: CanvasRenderingContext2D, t: Tones, side: number, s: Scene) {
  if (s.n > 40) return drawGrid(c, t, side, s);
  const n = s.n;
  const numbered = n > PAPERS.length;
  const room = 20; // under the ring, for 「あなた」
  const cx = side / 2;
  const cy = (side - room) / 2;
  const R = (side - room) / 2 - 2;
  const u = Math.min(R * 0.135, ((2 * Math.PI * R * 0.84) / n) * 0.43);
  const rp = R - u * 1.1;
  const rg = rp - u * 2.05;
  const angle = (seat: number) => Math.PI / 2 + (seat / n) * Math.PI * 2;
  const at = (seat: number, r: number): Spot => ({ x: cx + Math.cos(angle(seat)) * r, y: cy + Math.sin(angle(seat)) * r });
  const where = (who: number) => s.walk?.[who] ?? s.seat[who]!;

  // The table.
  c.beginPath();
  c.arc(cx, cy, Math.max(20, rg + u * 1.05), 0, 7);
  c.fillStyle = t.bg;
  c.fill();

  if (s.light) {
    s.holds.forEach((gifted, who) => {
      if (gifted !== who) return;
      const a = at(where(who), rp);
      const b = at(where(who), rg);
      hiLine(c, t, u * 2.3, () => {
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
      });
    });
  }
  for (let who = 0; who < n; who++) {
    const seat = where(who);
    person(c, t, who, at(seat, rp), angle(seat) + Math.PI / 2, u);
    if (numbered) {
      const p = at(seat, rp);
      tag(c, String(who + 1), p.x, p.y, Math.max(9.5, u * 0.62));
    }
  }
  const size = u * 1.4;
  const flying: [number, Spot][] = [];
  s.holds.forEach((owner, who) => {
    if (s.fly) {
      const f = s.fly.at[owner]!;
      if (f < 1) {
        const a = where(s.fly.from[owner]!);
        const b = where(who);
        const e = ease(f);
        let p: Spot;
        if (s.fly.round) {
          // To the neighbour, along the edge of the table.
          let d = (((b - a) % n) + n) % n;
          if (d > n / 2) d -= n;
          p = at(a + d * e, rg);
        } else {
          // Over the middle of the table.
          const from = at(a, rg);
          const to = at(b, rg);
          const mx = cx + ((from.x + to.x) / 2 - cx) * 0.25;
          const my = cy + ((from.y + to.y) / 2 - cy) * 0.25;
          p = { x: (1 - e) ** 2 * from.x + 2 * e * (1 - e) * mx + e * e * to.x, y: (1 - e) ** 2 * from.y + 2 * e * (1 - e) * my + e * e * to.y };
        }
        if (f > 0) flying.push([owner, p]);
        else gift(c, t, owner, at(a, rg).x, at(a, rg).y, size, numbered);
        return;
      }
    }
    const p = at(where(who), rg);
    gift(c, t, owner, p.x, p.y, size, numbered);
  });
  for (const [owner, p] of flying) gift(c, t, owner, p.x, p.y, size * 1.12, numbered);

  c.font = font(14);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillStyle = t.text;
  const me = at(where(0), rp);
  c.fillText('あなた', me.x, Math.min(side - 3, me.y + u * 1.15 + 16));
}

/**
 * Too many for a ring: ten rows of ten. A cell is a seat (its small number); the box in it is the present
 * that seat holds, with its owner's number. Plain boxes: a hundred patterns would be noise.
 */
function drawGrid(c: CanvasRenderingContext2D, t: Tones, side: number, s: Scene) {
  const across = Math.ceil(Math.sqrt(s.n));
  const cell = side / across;
  const mid = (seat: number): Spot => ({ x: (seat % across) * cell + cell / 2, y: Math.floor(seat / across) * cell + cell / 2 });
  const big = Math.max(11, Math.min(20, cell * 0.33));
  const small = Math.max(8.5, Math.min(13, cell * 0.23));
  const lit = (who: number) => s.light && s.holds[who] === who;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (let who = 0; who < s.n; who++) {
    const p = mid(who);
    c.beginPath();
    c.roundRect(p.x - cell / 2 + 1.5, p.y - cell / 2 + 1.5, cell - 3, cell - 3, cell * 0.16);
    c.fillStyle = lit(who) ? t.hi : t.bg;
    c.fill();
    if (lit(who) || who === 0) {
      c.strokeStyle = t.text;
      c.lineWidth = who === 0 ? 3 : 1.5;
      c.stroke();
    }
    c.font = font(small, false);
    c.fillStyle = lit(who) ? t.onHi : t.muted;
    c.fillText(String(who + 1), p.x, p.y - cell * 0.25);
  }
  const box = (owner: number, x: number, y: number, home: boolean, moving: boolean) => {
    c.beginPath();
    c.roundRect(x - cell * 0.37, y - cell * 0.22, cell * 0.74, cell * 0.48, cell * 0.1);
    c.fillStyle = home ? t.hi : moving ? t.text : t.soft;
    c.fill();
    c.font = font(big);
    c.fillStyle = home ? t.onHi : moving ? t.bg : t.text;
    c.fillText(String(owner + 1), x, y + cell * 0.03);
  };
  const flying: [number, Spot][] = [];
  s.holds.forEach((owner, who) => {
    const to = mid(who);
    const f = s.fly ? s.fly.at[owner]! : 1;
    if (f < 1) {
      const from = mid(s.fly!.from[owner]!);
      const e = ease(f);
      flying.push([owner, { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e }]);
    } else box(owner, to.x, to.y + cell * 0.14, lit(who), false);
  });
  for (const [owner, p] of flying) box(owner, p.x, p.y + cell * 0.14, false, true);
}
