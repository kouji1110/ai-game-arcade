/**
 * The earth from above the north pole for /tools/shinnen/, on a canvas as large as the first screen.
 * The land is drawn once on a sheet of its own and only turned; night, the line of midnight, the dots
 * and their names are laid over it. It knows nothing of the page: what it needs comes in `View`.
 */
import { PLACES, dayLimit, declination, midnightLon, project, type Place } from '../lib/shinnen';

export interface View {
  /** The moment in the picture. */
  ms: number;
  /** When each place turns the year. */
  turns: ReadonlyMap<string, number>;
  picked?: string;
  /** Places that have just turned: id → how far the ring has spread, 0 to 1. */
  rings: ReadonlyMap<string, number>;
  /** The part of the canvas the disc may use. */
  box: { x: number; y: number; w: number; h: number };
}

const SEA = '#0f4a52';
const LAND = '#e9e1c6';
const INK = '#082a30';
const HI = '#ffe500';

export function createDisc(canvas: HTMLCanvasElement, land: readonly (readonly number[])[]) {
  const ctx = canvas.getContext('2d')!;
  let sheet: HTMLCanvasElement | undefined;
  let sheetR = 0;
  let spots: { id: string; x: number; y: number }[] = [];

  /** Sea, land and the lines of the globe, with longitude 0 straight down. */
  const paintSheet = (r: number, dpr: number) => {
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil(r * 2 * dpr);
    const g = c.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, r * dpr, r * dpr);
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fillStyle = SEA;
    g.fill();
    g.clip();
    g.beginPath();
    for (const ring of land) {
      for (let i = 0; i < ring.length; i += 2) {
        const p = project(ring[i + 1]! / 10, ring[i]! / 10, 0);
        if (i) g.lineTo(p.x * r, p.y * r);
        else g.moveTo(p.x * r, p.y * r);
      }
      g.closePath();
    }
    g.fillStyle = LAND;
    g.fill('evenodd');
    g.strokeStyle = 'rgb(233 225 198 / 0.16)';
    g.lineWidth = 1;
    for (let lon = 0; lon < 360; lon += 30) {
      const p = project(-90, lon, 0);
      const q = project(80, lon, 0);
      g.beginPath();
      g.moveTo(q.x * r, q.y * r);
      g.lineTo(p.x * r, p.y * r);
      g.stroke();
    }
    for (const lat of [60, 30, 0, -30]) {
      g.beginPath();
      g.arc(0, 0, ((90 - lat) / 146) * r, 0, Math.PI * 2);
      g.stroke();
    }
    return c;
  };

  const night = (r: number, decl: number) => {
    // Three veils, each reaching a little less far: a soft edge of dusk. The dark lies inside the line.
    for (const dip of [0, 6, 12]) {
      ctx.beginPath();
      for (let turn = 0; turn < 360; turn += 3) {
        const d = Math.min(1, (90 - dayLimit(turn, decl, dip)) / 146) * r;
        const a = (turn * Math.PI) / 180;
        ctx.lineTo(d * Math.sin(a), d * Math.cos(a));
      }
      ctx.closePath();
      ctx.fillStyle = 'rgb(2 14 26 / 0.15)';
      ctx.fill();
    }
  };

  const draw = (view: View) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const { box } = view;
    const small = w < 700;
    // On a narrow screen only open ocean runs off the sides, so that the cities stand apart.
    const r = Math.max(100, Math.min(small ? box.w * 0.54 : box.w / 2 - 8, box.h / 2 - (small ? 18 : 24)));
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2 + 6;
    if (!sheet || Math.abs(sheetR - r) > 0.5) {
      sheet = paintSheet(r, dpr);
      sheetR = r;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgb(233 240 245 / 0.55)';
    for (let i = 0; i < 90; i++) {
      // Stars at fixed places of the window.
      const x = ((i * 733.7) % 997) / 997;
      const y = ((i * 379.3) % 991) / 991;
      ctx.fillRect(x * w, y * h, i % 7 ? 1 : 2, i % 7 ? 1 : 2);
    }
    const midnight = midnightLon(view.ms);
    ctx.save();
    ctx.translate(cx, cy);
    // The thin air round the globe.
    for (const [more, alpha] of [[14, 0.06], [7, 0.1], [2.5, 0.35]] as const) {
      ctx.beginPath();
      ctx.arc(0, 0, r + more, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(110 190 200 / ${alpha})`;
      ctx.fill();
    }
    ctx.save();
    ctx.rotate((midnight * Math.PI) / 180);
    ctx.drawImage(sheet, -r, -r, r * 2, r * 2);
    ctx.restore();
    night(r, declination(view.ms));

    // Midnight by the sun.
    ctx.strokeStyle = HI;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, r);
    ctx.stroke();
    ctx.restore();

    // The sun stands above the top of the disc.
    if (cy - r - box.y > 4 || !small) {
      const sy = Math.max(box.y + 9, cy - r - 16);
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath();
      ctx.arc(cx, sy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff3d6';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 10, sy + Math.sin(a) * 10);
        ctx.lineTo(cx + Math.cos(a) * 14, sy + Math.sin(a) * 14);
        ctx.stroke();
      }
    }

    spots = PLACES.map((p) => {
      const at = project(p.lat, p.lon, midnight);
      return { id: p.id, x: cx + at.x * r, y: cy + at.y * r };
    });
    const dot = small ? 3.5 : 5;
    for (const s of spots) {
      const done = view.turns.get(s.id)! <= view.ms;
      const ring = view.rings.get(s.id);
      if (ring !== undefined) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, dot + ring * 22, 0, Math.PI * 2);
        ctx.strokeStyle = `rgb(255 229 0 / ${1 - ring})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(s.x, s.y, done ? dot + 0.5 : dot - 0.5, 0, Math.PI * 2);
      ctx.fillStyle = done ? HI : INK;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = done ? INK : '#cfe3e0';
      ctx.stroke();
    }
    const picked = spots.find((s) => s.id === view.picked);
    if (picked) {
      ctx.beginPath();
      ctx.arc(picked.x, picked.y, dot + 7, 0, Math.PI * 2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    names(view, small, { cx, cy, r, w });
  };

  /** Names beside the best known dots; one that would cover another is left out. */
  /** Where the names stand: pressing a name means that place, whatever dot lies nearer. */
  const named = new Map<string, [number, number, number, number]>();
  const names = (view: View, small: boolean, disc: { cx: number; cy: number; r: number; w: number }) => {
    const size = small ? 13 : 15;
    ctx.font = `800 ${size}px ${getComputedStyle(canvas).getPropertyValue('--sans') || 'sans-serif'}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const taken: [number, number, number, number][] = spots.map((s) => [s.x - 5, s.y - 5, 10, 10]);
    const free = (b: [number, number, number, number], among = taken) =>
      b[0] >= 4 && b[0] + b[2] <= disc.w - 4 && b[1] >= view.box.y && b[1] + b[3] <= view.box.y + view.box.h &&
      !among.some((t) => b[0] < t[0] + t[2] && b[0] + b[2] > t[0] && b[1] < t[1] + t[3] && b[1] + b[3] > t[1]);
    const words: [number, number, number, number][] = [];
    named.clear();
    const label = (text: string, b: [number, number, number, number], color: string) => {
      taken.push(b);
      words.push(b);
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgb(4 24 30 / 0.88)';
      ctx.strokeText(text, b[0] + 2, b[1] + b[3] / 2 + 1);
      ctx.fillStyle = color;
      ctx.fillText(text, b[0] + 2, b[1] + b[3] / 2 + 1);
    };
    const mid = '真夜中';
    const mw = ctx.measureText(mid).width + 4;
    label(mid, [disc.cx - mw / 2, Math.min(disc.cy + disc.r - size - 10, view.box.y + view.box.h - size - 6), mw, size + 6], HI);

    const order: Place[] = PLACES.filter((p) => p.rank! <= 25 || p.id === view.picked).toSorted(
      (a, b) => Number(b.id === view.picked) - Number(a.id === view.picked) || a.rank! - b.rank!,
    );
    let left = small ? 8 : 14;
    for (const place of order) {
      if (!left) break;
      const s = spots.find((x) => x.id === place.id)!;
      const tw = ctx.measureText(place.name).width + 4;
      const th = size + 4;
      const boxes: [number, number, number, number][] = [
        [s.x + 8, s.y - th / 2, tw, th],
        [s.x - 8 - tw, s.y - th / 2, tw, th],
        [s.x - tw / 2, s.y - 8 - th, tw, th],
        [s.x - tw / 2, s.y + 8, tw, th],
        [s.x + 5, s.y - th - 3, tw, th],
        [s.x - 5 - tw, s.y - th - 3, tw, th],
        [s.x + 5, s.y + 3, tw, th],
        [s.x - 5 - tw, s.y + 3, tw, th],
      ];
      // Outwards from the pole first.
      if (s.x < disc.cx) [boxes[0], boxes[1]] = [boxes[1]!, boxes[0]!];
      // The best known may lie over a neighbour's dot, never over another name.
      const at = boxes.find((b) => free(b)) ?? (place.rank! <= 3 || place.id === view.picked ? boxes.find((b) => free(b, words)) : undefined);
      if (!at) continue;
      left--;
      named.set(place.id, at);
      label(place.name, at, view.turns.get(place.id)! <= view.ms ? HI : '#ffffff');
    }
  };

  /** The place whose name or dot was pressed: names first, then the nearest dot, those with a name a little sooner. */
  const hit = (x: number, y: number) => {
    for (const [id, b] of named) if (x > b[0] - 5 && x < b[0] + b[2] + 5 && y > b[1] - 8 && y < b[1] + b[3] + 8) return id;
    let best: string | undefined;
    let near = 28;
    for (const s of spots) {
      const d = Math.hypot(s.x - x, s.y - y) - (named.has(s.id) ? 7 : 0);
      if (d < near) [best, near] = [s.id, d];
    }
    return best;
  };

  return { draw, hit };
}
