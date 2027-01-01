/**
 * The picture of 「恵方の先には、何がある」: one looks along a roll as thick as one's arm, and beyond its end lies the earth.
 * Drawn on a canvas from the coastlines (Natural Earth); nothing is fetched but those.
 */
import { FILLINGS } from './ehou-fillings';
import { EARTH, ROUND, along, type Point, type Stop } from '../lib/ehou';

type V = [number, number, number];
const RAD = Math.PI / 180;
/** How high the eye is (the earth's radius is 1), and how far it is turned up from straight down. */
const HIGH = 0.5;
const TILT = 27 * RAD;
/** The eye hangs this far behind the place one has come to, so that the place lies in the middle of the picture. */
const BEHIND = 15 * RAD * EARTH;

const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a: V, x: number, b: V, y: number): V => [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y];
const unit = (a: V): V => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const onBall = (lat: number, lon: number): V => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];

/** How high the sun stands at a place (sine), good to a degree or two: enough for light and dark. */
export function sunAt(ms: number, p: Point): number {
  const d = new Date(ms);
  const day = (ms - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86_400_000;
  const tilt = -23.44 * Math.cos(((day + 10) / 365.25) * 2 * Math.PI);
  const noon = (12 - (ms / 3_600_000) % 24) * 15;
  return dot(onBall(tilt, noon), onBall(p.lat, p.lon));
}

const hex = (c: string): V => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as V;
const blend = (a: string, b: string, t: number) => `rgb(${mix(hex(a), 1 - t, hex(b), t).map(Math.round).join(',')})`;
/** night, day */
const PAINT = {
  air: ['#26407e', '#a9dcf0'],
  sea: ['#12295c', '#2f86ad'],
  land: ['#22443f', '#8fae5d'],
  snow: ['#8296bd', '#fbfaf3'],
  way: ['#ffe200', '#ffe200'],
} as const;

/** Too small for the coastlines: without land of their own their pins stood in the sea. */
const ISLES: ReadonlySet<string> = new Set(['ポンタ・デルガダ', 'プライア', 'マッコーリー島', 'ヤップ島', 'チューク']);

export interface View {
  home: Point;
  deg: number;
  /** km gone, and what is left of the roll (0 to 1). */
  km: number;
  left: number;
  /** The place shown with a pin. */
  stop?: Stop;
  /** The place whose thing lies in the roll; at home it is an ordinary one. */
  inside?: string;
  /** 0 to 1: how the teeth close. */
  bite: number;
  ms: number;
  /** What the words below cover, in CSS pixels. */
  foot: number;
  /** And those above. */
  head: number;
}

export function createScene(canvas: HTMLCanvasElement, land: number[][]) {
  const ctx = canvas.getContext('2d')!;
  const rings = land.map((r) => Array.from({ length: r.length / 2 }, (_, i) => onBall(r[i * 2 + 1]! / 10, r[i * 2]! / 10)));
  /** Where snow lies in winter, and the ice round the two poles: circles of one latitude. */
  const circle = (lat: number) => Array.from({ length: 90 }, (_, i) => onBall(lat, i * 4));
  /** No ruler drew the edge of the snow. */
  const north = Array.from({ length: 180 }, (_, i) => onBall(51 + 2.2 * Math.sin(i * 0.42) + 1.3 * Math.sin(i * 1.13), i * 2));
  const ice = circle(79);
  const south = circle(-61);
  const stars = Array.from({ length: 60 }, (_, i) => [(i * 0.618) % 1, (i * 0.377) % 1, 0.6 + ((i * 7) % 5) / 5] as const);

  function draw(v: View) {
    const scale = Math.min(2, window.devicePixelRatio || 1);
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    if (!W || !H) return;
    if (canvas.width !== Math.round(W * scale) || canvas.height !== Math.round(H * scale)) {
      canvas.width = Math.round(W * scale);
      canvas.height = Math.round(H * scale);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    // The eye.
    const top = v.head;
    const room = H - v.foot - top;
    const focal = room / 2 / Math.tan(23 * RAD);
    const midX = W / 2;
    const midY = top + room / 2;
    const under = onBall(...(Object.values(along(v.home, v.deg, v.km - BEHIND)) as [number, number]));
    const soon = onBall(...(Object.values(along(v.home, v.deg, v.km - BEHIND + 60)) as [number, number]));
    const ahead = unit(mix(soon, 1, under, -dot(soon, under)));
    const right = cross(ahead, under);
    const look = mix(under, -Math.cos(TILT), ahead, Math.sin(TILT));
    const up = mix(ahead, Math.cos(TILT), under, Math.sin(TILT));
    const eye = mix(under, 1 + HIGH, under, 0);
    const edge = 1 / (1 + HIGH);
    const seen = (p: V) => dot(p, under) >= edge;
    /** What lies behind the edge of the earth is pushed onto that edge. */
    const pull = (p: V): V => {
      if (seen(p)) return p;
      const out = unit(mix(p, 1, under, -dot(p, under)));
      return mix(under, edge, out, Math.sqrt(1 - edge * edge));
    };
    const toEye = (p: V): V => {
      const d: V = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]];
      return [dot(d, right), dot(d, up), dot(d, look)];
    };
    const onPage = (c: V) => [midX + (focal * c[0]) / c[2], midY - (focal * c[1]) / c[2]] as const;
    const trace = (ring: V[]) => {
      if (!ring.some(seen)) return;
      const pts = ring.map((p) => toEye(pull(p)));
      const near = 0.08;
      let first = true;
      const put = (c: V) => {
        const [x, y] = onPage(c);
        if (first) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        first = false;
      };
      pts.forEach((c, i) => {
        const b = pts[(i + pts.length - 1) % pts.length]!;
        if (c[2] >= near !== b[2] >= near) {
          const t = (near - b[2]) / (c[2] - b[2]);
          put(mix(b, 1 - t, c, t));
        }
        if (c[2] >= near) put(c);
      });
      if (!first) ctx.closePath();
    };

    const here = along(v.home, v.deg, v.km);
    const day = Math.max(0, Math.min(1, sunAt(v.ms, here) * 4 + 0.55));
    const ink = (k: keyof typeof PAINT) => blend(PAINT[k][0], PAINT[k][1], day);

    ctx.fillStyle = '#0b1030';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    for (const [x, y, r] of stars) if (x > 0.72 || y * (top + room * 0.3) > top) ctx.fillRect(x * W, y * (top + room * 0.3), r * 2, r * 2);
    // The earth: its edge is a circle round the point below the eye.
    const rim = (grow: number) => {
      const side = cross(under, ahead);
      const far = Math.sqrt(1 - edge * edge) * grow;
      return Array.from({ length: 120 }, (_, i) => {
        const a = (i / 120) * 2 * Math.PI;
        return mix(under, edge, mix(ahead, Math.cos(a) * far, side, Math.sin(a) * far), 1);
      });
    };
    const disc = (ring: V[], color: string) => {
      ctx.beginPath();
      let first = true;
      for (const p of ring) {
        const c = toEye(p);
        if (c[2] < 0.08) continue;
        const [x, y] = onPage(c);
        if (first) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        first = false;
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    disc(rim(1.03), ink('air'));
    disc(rim(1), ink('sea'));

    ctx.save();
    ctx.beginPath();
    trace(ice);
    ctx.fillStyle = blend('#5b73a6', '#d6ecef', day);
    ctx.fill();
    ctx.beginPath();
    for (const ring of rings) trace(ring);
    ctx.fillStyle = ink('land');
    ctx.fill();
    ctx.clip();
    for (const cap of [north, south]) {
      ctx.beginPath();
      trace(cap);
      ctx.fillStyle = ink('snow');
      ctx.fill();
    }
    ctx.restore();

    // The way, as it goes on over the edge of the earth.
    ctx.beginPath();
    let open = false;
    for (let km = v.km - BEHIND + 300; km < v.km + 5200; km += 150) {
      const p = along(v.home, v.deg, km);
      const q = onBall(p.lat, p.lon);
      const c = toEye(q);
      if (!seen(q) || c[2] < 0.08) {
        open = false;
        continue;
      }
      const [x, y] = onPage(c);
      if (open) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
      open = true;
    }
    ctx.strokeStyle = ink('way');
    ctx.lineWidth = 4;
    ctx.setLineDash([2, 11]);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.setLineDash([]);

    const left = Math.max(0, v.left);
    const back = Math.max(0, 1 - (ROUND - v.km) / 2400);
    if (back > 0) person(back, midX, H - v.foot, Math.min(W * 0.9, room * 0.9), midY);
    if (left > 0.001) roll(left, v.bite, v.inside, midX, H - v.foot, Math.min(W * 0.42, room * 0.42, 280), top + room * 0.24);
    if (v.stop?.spot) pin(v.stop.spot.land ? `${v.stop.spot.name}（${v.stop.spot.land}）` : v.stop.spot.name, onBall(v.stop.spot.lat, v.stop.spot.lon));

    function pin(name: string, p: V) {
      if (!seen(p)) return;
      const c = toEye(p);
      if (c[2] < 0.08) return;
      const [x0, y0] = onPage(c);
      ctx.font = '700 15px system-ui, sans-serif';
      const wide = ctx.measureText(name).width + 24;
      const x = Math.max(14, Math.min(W - 14, x0));
      const y = Math.max(top + 50, Math.min(H - v.foot - 60, y0));
      const bx = Math.max(8, Math.min(W - wide - 8, x - wide / 2));
      if (ISLES.has(name.split('（')[0]!)) {
        ctx.fillStyle = ink('land');
        ctx.beginPath();
        ctx.ellipse(x - 2, y + 1, 17, 10, -0.3, 0, 7);
        ctx.ellipse(x + 15, y - 4, 7, 5, 0, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 1.5, y - 26, 3, 26);
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, 7);
      ctx.fillStyle = '#ffe200';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(bx, y - 56, wide, 32, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.fillStyle = '#14181a';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, bx + 12, y - 39.5);
    }
  }

  /** The roll: a round end at one's own mouth, and the rest of it running away towards the edge of the earth. */
  function roll(left: number, bite: number, inside: string | undefined, x: number, base: number, wide: number, far: number) {
    const r = wide / 2;
    const y = base - r * 0.94 + bite * 10;
    // Seen from its end: what is twice as far away is half as large.
    const deep = left * 1.5;
    const small = r / (1 + deep);
    const ty = y + (far - y) * (deep / (1 + deep)) * 1.5;
    ctx.fillStyle = '#16211c';
    ctx.beginPath();
    ctx.arc(x, ty, small, Math.PI, 0);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x - r, y);
    ctx.fill();
    // The sheen of the seaweed: two long patches, no gradient.
    ctx.fillStyle = '#2c3d33';
    for (const [a, b] of [[-0.62, -0.4], [0.5, 0.58]] as const) {
      ctx.beginPath();
      ctx.moveTo(x + a * r, y - r * 0.6);
      ctx.lineTo(x + b * r, y - r * 0.6);
      ctx.lineTo(x + b * small, ty - small * 0.5);
      ctx.lineTo(x + a * small, ty - small * 0.5);
      ctx.fill();
    }
    // Hands, one on each side.
    for (const s of [-1, 1]) {
      const at = Math.min(0.42, deep * 0.4);
      const k = 1 / (1 + at);
      const hx = x + s * r * k * 0.98;
      const hy = y + (far - y) * (at / (1 + at));
      ctx.save();
      ctx.translate(hx, hy + r * 0.25);
      ctx.scale(s, 1);
      ctx.fillStyle = '#e9b48d';
      ctx.beginPath();
      ctx.roundRect(-r * 0.12, r * 0.1, r * 0.72, r * 2, r * 0.3);
      ctx.fill();
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.roundRect(-r * 0.34, -r * 0.34 + i * r * 0.2, r * 0.8, r * 0.19, r * 0.095);
        ctx.fillStyle = i % 2 ? '#e2a97f' : '#e9b48d';
        ctx.fill();
      }
      ctx.restore();
    }
    // The end one bites into.
    ctx.fillStyle = '#16211c';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#fbf8ee';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.93, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#e8e2d0';
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4;
      const d = r * 0.86 * Math.sqrt((i + 8) / 54);
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.06, r * 0.03, a * 1.7, 0, 7);
      ctx.fill();
    }
    const bit = (c: string, dx: number, dy: number, w: number, h: number, a: number) => {
      ctx.save();
      ctx.translate(x + dx * r, y + dy * r);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.roundRect((-w * r) / 2, (-h * r) / 2, w * r, h * r, r * 0.05);
      ctx.fillStyle = c;
      ctx.fill();
      ctx.restore();
    };
    const thing = inside && FILLINGS[inside];
    if (thing) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(r / 100, r / 100);
      for (const [color, path] of thing) {
        ctx.fillStyle = color;
        ctx.fill(new Path2D(path));
      }
      ctx.restore();
      return;
    }
    bit('#f2c53d', -0.2, -0.2, 0.42, 0.3, -0.2);
    bit('#f7da78', -0.2, -0.26, 0.38, 0.06, -0.2);
    bit('#3f7d3a', 0.24, -0.2, 0.3, 0.3, 0.3);
    bit('#cfe3a4', 0.24, -0.2, 0.2, 0.2, 0.3);
    bit('#8a5a33', 0.02, 0.1, 0.5, 0.13, 0.15);
    bit('#6d4426', -0.24, 0.24, 0.26, 0.18, -0.4);
    bit('#e46d83', 0.24, 0.26, 0.34, 0.17, -0.3);
  }

  /** Whoever goes on straight comes up to their own back. */
  function person(near: number, x: number, base: number, size: number, horizon: number) {
    const k = near ** 2.2;
    const s = Math.max(6, size * k);
    const y = horizon + (base - horizon) * Math.min(1, k * 1.05) + s * 0.04;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s / 100, s / 100);
    ctx.fillStyle = '#c8452f';
    ctx.beginPath();
    ctx.moveTo(-52, 4);
    ctx.bezierCurveTo(-50, -24, -28, -28, -12, -32);
    ctx.lineTo(12, -32);
    ctx.bezierCurveTo(28, -28, 50, -24, 52, 4);
    ctx.fill();
    ctx.fillStyle = '#a93724';
    ctx.fillRect(-15, -35, 30, 7);
    ctx.fillStyle = '#e2a97f';
    ctx.fillRect(-9, -44, 18, 11);
    ctx.fillStyle = '#e9b48d';
    for (const e of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(e * 25, -60, 5, 8, 0, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = '#211a1a';
    ctx.beginPath();
    ctx.moveTo(-24, -52);
    ctx.bezierCurveTo(-30, -88, -14, -98, 0, -98);
    ctx.bezierCurveTo(14, -98, 30, -88, 24, -52);
    ctx.bezierCurveTo(18, -40, 8, -38, 0, -41);
    ctx.bezierCurveTo(-8, -38, -18, -40, -24, -52);
    ctx.fill();
    // Slept on it.
    ctx.beginPath();
    ctx.moveTo(4, -96);
    ctx.quadraticCurveTo(10, -113, 25, -112);
    ctx.quadraticCurveTo(19, -105, 20, -90);
    ctx.fill();
    ctx.strokeStyle = '#4a3c3a';
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(2, -80, 5, 0.6, 5.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2, -80, 11, 1.2, 4.4);
    ctx.stroke();
    ctx.restore();
  }

  return { draw };
}
