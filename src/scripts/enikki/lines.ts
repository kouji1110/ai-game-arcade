/**
 * Things a hand draws into the diary of /kodomo/: the pencil outline of each game (400×300), the weather, the tortoise
 * 部長 and his はなまる. Each takes a context whose origin and scale the caller has set.
 */
import { mulberry } from '../../lib/radio/rng';
import type { SkyMark } from '../../lib/enikki';

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** Draws a path twice, a little apart, as a pencil does that goes over its line once more. */
function pencil(g: G, d: string, w = 5): void {
  const p = new Path2D(d);
  g.lineCap = g.lineJoin = 'round';
  for (const [dx, dy, a, k] of [[0, 0, 0.95, 1], [1.8, -1.4, 0.45, 0.7]] as const) {
    g.save();
    g.translate(dx, dy);
    g.globalAlpha *= a;
    g.lineWidth = w * k;
    g.stroke(p);
    g.restore();
  }
}

const house = (x: number, y: number, k: number, round: boolean) => {
  const q = (dx: number, dy: number) => `${(x + dx * k).toFixed(1)} ${(y + dy * k).toFixed(1)}`;
  const roof = round ? `M${q(-56, -58)}Q${q(-50, -108)} ${q(0, -106)}Q${q(50, -108)} ${q(56, -58)}Z` : `M${q(-60, -56)}L${q(0, -116)}L${q(60, -56)}`;
  return `${roof}M${q(-44, -56)}L${q(-44, 0)}L${q(44, 0)}L${q(44, -56)}M${q(-22, -42)}L${q(22, -42)}L${q(22, -14)}L${q(-22, -14)}ZM${q(0, -42)}L${q(0, -14)}M${q(-22, -28)}L${q(22, -28)}`;
};
const ball = (x: number, y: number, r: number) => `M${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}`;
const fish = (x: number, y: number, k: number, left = 1) => {
  const q = (dx: number, dy: number) => `${(x + dx * k * left).toFixed(1)} ${(y + dy * k).toFixed(1)}`;
  return `M${q(-46, 0)}Q${q(-20, -30)} ${q(24, -4)}Q${q(-20, 30)} ${q(-46, 0)}M${q(24, -4)}Q${q(44, -32)} ${q(62, -26)}Q${q(48, -4)} ${q(62, 22)}Q${q(40, 20)} ${q(24, -4)}M${q(-28, -5)}l.1 0M${q(-8, 12)}Q${q(2, 24)} ${q(8, 10)}`;
};
const OUTLINES: Record<string, string> = {
  // The town at night, and the two sticks that wake it.
  yomawari: `${house(86, 216, 1, true)}${house(214, 178, 0.82, false)}${ball(330, 58, 27)}M296 262l-15-92 19-3 15 92ZM338 258l22-90-19-5-22 90ZM322 140v-22M346 146l12-19M297 148l-13-17M22 222H262`,
  takoage: 'M232 44l74 20-20 76-74-20ZM232 44l54 96M306 64l-94 56M212 120q-18 20 2 34t-8 34 6 26M249 130Q210 214 118 246M34 262q90-22 170-2t160-8M96 204a13 13 0 1 0 .1 0M96 230v36M96 238l26-10M96 238l-20 10M96 266l-12 18M96 266l12 18M300 206q6-20 26-12 18-14 30 4 20 0 16 18h-70q-14-2-2-10',
  'poi-ichimai': `${ball(150, 122, 86)}${ball(150, 122, 72)}M212 184l72 74 13-12-72-74${fish(300, 92, 1.05)}${fish(148, 126, 0.8, -1)}M318 178a8 8 0 1 0 .1 0M346 196a5 5 0 1 0 .1 0`,
  'oyasumi-danchi': `M92 282V62H292V282M80 62H304L292 46H92Z${[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => `M${112 + c * 60} ${84 + r * 64}h40v38h-40Z`)).join('')}M322 118h24l-24 28h24M352 64h32l-32 38h32M60 282H330M40 84a30 30 0 1 0 26 44 26 26 0 0 1-26-44`,
  'engawa-ohajiki': `${[[96, 92, 30], [196, 66, 26], [292, 112, 32], [150, 176, 32], [246, 200, 28], [66, 214, 25], [334, 232, 26]].map(([x, y, r]) => `${ball(x, y, r)}M${x - r * 0.5} ${y - r * 0.15}q${r * 0.1} ${-r * 0.4} ${r * 0.45} ${-r * 0.42}`).join('')}M20 268H380M20 30H380`,
  // A round face with everything a little out of its place, and the hand that puts down the last piece.
  fukuwarai: `M164 28C88 28 58 84 62 152c4 70 48 118 104 118s100-46 102-116C270 82 240 28 164 28Z${ball(126, 176, 15)}${ball(204, 118, 15)}M98 112q22-20 46-6M178 84q24-10 42 10M146 78q-14 26-2 30 16 4 22-4M138 236q34 20 60-8-28-14-60 8ZM390 206l-60-14q-24-4-40 6l-30 18q-8 8 4 12l38-8q-12 16-34 18-8 8 6 12 36 0 56-22l58 12`,
  'mochi-wo-kaesu': `M70 176q100-34 200 0l-14 84q-86 30-172 0ZM70 176q100 34 200 0M104 172q8-40 66-38 60-2 68 36-66 22-134 2ZM128 150q40 18 86 0M292 34l44 26-34 58-44-26ZM274 104 206 62l8-13 68 42M326 82l54 32-8 13-54-31M150 112q-10-16 2-28t0-28M196 116q-8-14 2-24`,
  // A door of frosted glass, and somebody with long ears behind it.
  'jidou-door': 'M84 276V40H316V276M84 58H316M200 58V276M70 276H330M190 150v40M210 150v40M156 276C140 226 150 200 172 190C140 176 146 140 168 132C150 100 156 78 166 78S184 104 184 128H216C216 104 224 78 234 78S250 100 232 132C254 140 260 176 228 190C250 200 260 226 244 276',
  // A house with a face that has grown legs and a crayon beside it.
  'rakugaki-aruku': 'M108 196V108H260V196ZM92 116L184 40 276 116M152 140l.1 0M212 140l.1 0M158 162q24 20 50 0M138 196q-22 30-6 62l-20 6M168 196q8 32-8 66l-20 4M206 196q22 26 12 64l22 4M236 196q30 22 28 58l22 0M318 118l34 12-36 100-34-12ZM282 218l4 40 30-28M308 146l34 12M28 270q60-12 100-4t120-2 130 2',
};
/** The outline of a game, waiting to be coloured in. */
export function outline(g: G, game: string, color: string): void {
  g.strokeStyle = color;
  pencil(g, OUTLINES[game] ?? OUTLINES.takoage);
}

/** A wax crayon: strokes back and forth inside a shape. */
function scribble(g: G, color: string, x: number, y: number, w: number, h: number, step: number, wide: number, seed = 1): void {
  const r = mulberry(seed);
  g.strokeStyle = color;
  g.lineWidth = wide;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  let side = 0;
  for (let d = -h; d < w; d += step) {
    const a = [x + Math.max(0, d) + r() * 2, y + Math.max(0, -d) + r() * 2];
    const b = [x + Math.min(w, d + h) - r() * 2, y + Math.min(h, w - d) - r() * 2];
    const [p, q] = side ? [b, a] : [a, b];
    side = 1 - side;
    if (d === -h) g.moveTo(p[0], p[1]);
    else g.lineTo(p[0], p[1]);
    g.lineTo(q[0], q[1]);
  }
  g.stroke();
}
/** The weather in a square of 100. */
export function weather(g: G, sky: SkyMark): void {
  const clip = (d: string, paint: () => void) => {
    g.save();
    g.clip(new Path2D(d));
    paint();
    g.restore();
  };
  const line = (d: string, color: string, w: number) => {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.lineCap = g.lineJoin = 'round';
    g.stroke(new Path2D(d));
  };
  const cloud = (x: number, y: number, k: number) => `M${x} ${y}q${-4 * k} ${-22 * k} ${18 * k} ${-22 * k} ${6 * k} ${-20 * k} ${26 * k} ${-16 * k} ${20 * k} ${2 * k} ${18 * k} ${18 * k} ${18 * k} 0 ${16 * k} ${20 * k}Z`;
  if (sky === 'clear') {
    const rays = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * TAU + 0.2;
      return `M${50 + Math.cos(a) * 33} ${50 + Math.sin(a) * 33}L${50 + Math.cos(a) * 46} ${50 + Math.sin(a) * 46}`;
    }).join('');
    clip(ball(50, 50, 24), () => scribble(g, '#f0502c', 24, 24, 52, 52, 7, 9, 3));
    line(ball(50, 50, 24), '#f0502c', 5);
    line(rays, '#f0502c', 6);
  } else if (sky === 'cloud' || sky === 'fog') {
    const d = cloud(11, 72, 1);
    clip(d, () => scribble(g, '#8b97a8', 6, 24, 90, 52, 8, 9, 5));
    line(d, '#76839a', 5);
    if (sky === 'fog') line('M14 84q12-6 24 0t24 0 24 0', '#8b97a8', 5);
  } else if (sky === 'snow') {
    // A snowman: what a child draws for snow.
    line(ball(50, 33, 17), '#3d8fd1', 5);
    line('M28 88q-12-34 22-38 34 4 22 38Z', '#3d8fd1', 5);
    line('M43 31h.1M57 31h.1M46 40q4 3 8 0M50 62h.1M50 74h.1', '#3b3d46', 5);
    line('M15 20h.1M86 34h.1M12 56h.1M88 66h.1M78 12h.1', '#3d8fd1', 8);
  } else if (sky === 'rain') {
    line('M12 50Q16 16 50 16T88 50q-10-8-19 0-9-8-19 0-9-8-19 0-9-8-19 0ZM50 50V82q0 10-9 10t-8-9', '#3d6fd1', 5);
    line('M18 66l-4 12M78 64l-4 12M66 78l-4 12', '#3d8fd1', 5);
  } else {
    // Wind: a leaf on its way.
    line('M8 36H62q16 0 16-13T62 12M8 54H78q14 2 12 14T74 78M8 72H48', '#3d9a74', 6);
  }
}

/** The sheet's red flower, 200×200, as his foot pressed it: a spiral and petals. */
export function hanamaru(g: G, color: string): void {
  g.strokeStyle = color;
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = 8.5;
  g.beginPath();
  for (let a = 0; a <= TAU * 2.62; a += 0.12) {
    const r = 7 + (a / (TAU * 2.62)) * 47 + Math.sin(a * 2.3) * 1.4;
    const x = 100 + Math.cos(a - 0.6) * r * 1.03;
    const y = 96 + Math.sin(a - 0.6) * r * 0.97;
    if (a) g.lineTo(x, y);
    else g.moveTo(x, y);
  }
  g.stroke();
  g.beginPath();
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const at = (q: number, r: number) => [100 + Math.cos(q) * r * 1.03, 96 + Math.sin(q) * r * 0.97] as const;
    const a = (i / n) * TAU - 0.9;
    const [x, y] = at(a, 62);
    if (!i) {
      g.moveTo(x, y);
      continue;
    }
    const m = a - TAU / n / 2;
    const [ax, ay] = at(m - 0.32, 96 + (i % 3) * 3);
    const [bx, by] = at(m + 0.32, 96 + ((i + 1) % 3) * 3);
    g.bezierCurveTo(ax, ay, bx, by, x, y);
  }
  g.stroke();
}
/** The print of one foot, walking to the right, about 20 across. */
export function footprint(g: G, color: string): void {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(-2, 0, 6, 5, 0, 0, TAU);
  g.fill();
  for (const [x, y] of [[5.4, -4.6], [7.8, 0], [5.4, 4.6]]) {
    g.beginPath();
    g.arc(x, y, 2, 0, TAU);
    g.fill();
  }
}

/** 部長, standing with his feet at 0,0, about 130 wide, looking to the left. `red`: a foot that has just stamped. */
export function bucho(g: G, o: { red?: string; ink: string }): void {
  const SKIN = '#93a34c';
  const SHELL = '#7a5530';
  const RIB = '#b98a4a';
  const path = (d: string, fill: string) => {
    g.fillStyle = fill;
    g.fill(new Path2D(d));
  };
  // Tail, far legs, near legs
  path('M52-22q18 2 24 14-16 0-26-4Z', SKIN);
  path('M-30-24h20v20q0 4-4 4h-14q-4 0-4-4ZM22-24h20v20q0 4-4 4H26q-4 0-4-4Z', '#7f8e3f');
  // Neck and head
  path('M-46-22Q-70-26-70-44q0-22-18-24-19-1-21 15-1 12 12 14 12 1 15 10 8 25 40 25Z', SKIN);
  g.fillStyle = '#1d1d22';
  g.beginPath();
  g.arc(-95, -57, 3.4, 0, TAU);
  g.fill();
  g.strokeStyle = '#5d6a2c';
  g.lineWidth = 2.6;
  g.lineCap = 'round';
  g.stroke(new Path2D('M-107-47q7 4 13 1'));
  // Shell
  path('M-58-20Q-52-88 2-88T64-20Z', SHELL);
  g.strokeStyle = RIB;
  g.lineWidth = 4.5;
  g.lineJoin = 'round';
  g.stroke(new Path2D('M-26-26l10-30h36l10 30M-16-56L-34-70M20-56L38-70M-26-26h-28M30-26h28'));
  path('M-64-26H70q4 0 4 5t-4 5H-64q-4 0-4-5t4-5Z', RIB);
  path('M-52-22h22v18q0 4-4 4h-14q-4 0-4-4ZM38-22h22v18q0 4-4 4H42q-4 0-4-4Z', SKIN);
  if (o.red) path('M-52-9h22v5q0 4-4 4h-14q-4 0-4-4Z', o.red);
}
