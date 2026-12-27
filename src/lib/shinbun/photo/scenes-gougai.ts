import { tortoise } from './field';
import type { Photo } from './hang';
import { person } from './people';
import { type Ctx, type Stage, box, fill, g, gold, lin, line, mix, oval, rad, spot, times } from './stage';
import { flakes, snowfield } from './things';

/**
 * The photographs of 号外: six places where next to nothing has happened, each taken as if everything had. In every one a
 * yellow arrow points at the spot, and the press leans in from below. `seen`: who saw it (gougai.ts) stands there too.
 */
interface Spot { x: number; y: number }

/** Pointing down at (x, y). */
function arrow(c: Ctx, { x, y }: Spot, size = 1): void {
  c.save();
  c.translate(x, y);
  c.rotate(0.1);
  c.scale(size, size);
  const d = 'M0 0L-84 -98H-36V-236H36V-98H84Z';
  line(c, g(0.02), 26, d);
  line(c, g(1), 12, d);
  fill(c, gold(1), d);
  c.restore();
}
/** Chalk round the place itself. */
const ring = (c: Ctx, { x, y }: Spot, rx = 92, ry = 24): void => {
  c.strokeStyle = g(1);
  c.lineWidth = 7;
  c.setLineDash([26, 13]);
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 7);
  c.stroke();
  c.setLineDash([]);
};
/** Backs, cameras and one flash along the lower edge. */
function press({ c, soft }: Stage): void {
  soft(4, (s) => {
    for (const [x, y, h, k, arms] of [[70, 1080, 560, 3, 'phone'], [248, 1130, 520, 12, 'up'], [962, 1140, 540, 20, 'phone'], [1130, 1070, 590, 5, 'up']] as const) person(s, x, y, h, { k, arms, dark: 0.02, light: 0.26, from: x < 600 ? 1 : -1, rim: 0.75, legs: false });
  });
  for (const [x, y] of [[350, 536], [1236, 420]] as const) {
    box(c, g(0.06), x - 48, y - 26, 88, 58);
    oval(c, g(0.5), x, y + 2, 17);
  }
  spot(c, g, 1, 1, 350, 494, 64);
  times(8, (i) => line(c, g(1, 0.9), 5, `M${350 + Math.cos(i * 0.785) * 34} ${494 + Math.sin(i * 0.785) * 34}L${350 + Math.cos(i * 0.785) * (i % 2 ? 66 : 92)} ${494 + Math.sin(i * 0.785) * (i % 2 ? 66 : 92)}`));
}
/** A tape across, as at a scene of a crime. */
function tape(c: Ctx, y0: number, y1: number): void {
  const at = (x: number) => y0 + ((y1 - y0) * x) / 1200 + Math.sin((x / 1200) * Math.PI) * 26;
  const edge = (dy: number, back = false) => Array.from({ length: 13 }, (_, i) => { const x = (back ? 12 - i : i) * 100; return `${x} ${at(x) + dy}`; }).join('L');
  const d = new Path2D(`M${edge(-17)}L${edge(17, true)}Z`);
  fill(c, g(0.96), d);
  c.save();
  c.clip(d);
  times(24, (i) => line(c, g(0.05), 17, `M${i * 54 - 20} ${at(i * 54) + 30}l34 -60`));
  c.restore();
}
function cat(c: Ctx, x: number, y: number, h: number, v = 0.07): void {
  const k = h / 100;
  const m = (n: number) => n * k;
  line(c, g(v), m(8), `M${x + m(24)} ${y - m(6)}q${m(34)} ${m(4)} ${m(30)} ${-m(34)}`);
  fill(c, g(v), `M${x - m(28)} ${y}C${x - m(34)} ${y - m(38)} ${x - m(20)} ${y - m(58)} ${x} ${y - m(60)}C${x + m(20)} ${y - m(58)} ${x + m(34)} ${y - m(38)} ${x + m(28)} ${y}Z`);
  fill(c, g(v), `M${x - m(23)} ${y - m(74)}L${x - m(21)} ${y - m(102)}L${x - m(6)} ${y - m(90)}H${x + m(6)}L${x + m(21)} ${y - m(102)}L${x + m(23)} ${y - m(74)}Q${x + m(20)} ${y - m(50)} ${x} ${y - m(50)}Q${x - m(20)} ${y - m(50)} ${x - m(23)} ${y - m(74)}Z`);
  for (const s of [-1, 1]) oval(c, g(1), x + s * m(9), y - m(74), m(4.6), m(5.4));
  for (const s of [-1, 1]) oval(c, g(0), x + s * m(9), y - m(74), m(1.5), m(4.6));
  line(c, g(0.6), m(1.4), `M${x - m(14)} ${y - m(63)}l${-m(17)} ${-m(3)}m0 ${m(8)}l${m(17)} ${-m(2)}M${x + m(14)} ${y - m(63)}l${m(17)} ${-m(3)}m0 ${m(8)}l${-m(17)} ${-m(2)}`);
}
/** The hands of a clock: `m` minutes of the day. */
const hands = (c: Ctx, x: number, y: number, r: number, m: number): void => {
  for (const [turn, long, thick] of [[m / 720, 0.52, 0.16], [m / 60, 0.8, 0.11]] as const) line(c, g(0.03), r * thick, `M${x} ${y}L${x + Math.sin(turn * 2 * Math.PI) * r * long} ${y - Math.cos(turn * 2 * Math.PI) * r * long}`);
};
/** Whoever saw it, with the feet at (x, y). */
function witness(c: Ctx, seen: number, x: number, y: number, h: number): void {
  if (seen === 1) {
    person(c, x, y, h, { k: 8, face: true, hat: 'bun', from: -1, dark: 0.1, light: 0.6 });
    person(c, x + h * 0.36, y + 6, h * 0.72, { k: 15, face: true, hat: 'none', from: -1, dark: 0.16, light: 0.66 });
  } else if (seen === 2) cat(c, x, y, h * 0.42);
  else if (seen === 3) person(c, x + h * 0.1, y, h, { k: 23, hat: 'brim', from: -1, dark: 0.05, light: 0.42 });
}
const room = (c: Ctx, floor: number, wall: number, ground: number): void => {
  box(c, lin(c, 0, 0, 1200, 0, [0, g(wall)], [0.45, g(wall + 0.12)], [1, g(wall * 0.72)]), 0, 0, 1200, floor);
  box(c, lin(c, 0, floor, 0, 800, [0, g(ground)], [1, g(ground * 0.6)]), 0, floor, 1200, 800 - floor);
};

function kitchen(s: Stage, seen: number): void {
  const { c } = s;
  room(c, 520, 0.68, 0.62);
  times(9, (i) => line(c, g(0.4, 0.6), 3, `M${600 + (i - 4) * 90} 520L${600 + (i - 4) * 260} 800`));
  times(3, (i) => line(c, g(0.4, 0.6), 3, `M0 ${556 + i * i * 34 + i * 26}H1200`));
  // Tiles, shelf, window.
  times(12, (i) => line(c, g(0.56, 0.8), 2, `M${i * 62 + 20} 190V330`));
  times(4, (i) => line(c, g(0.56, 0.8), 2, `M0 ${190 + i * 46}H760`));
  box(c, g(0.15), 250, 60, 210, 132);
  box(c, lin(c, 250, 60, 460, 192, [0, g(0.32)], [1, g(0.08)]), 260, 70, 190, 112);
  line(c, g(0.85), 8, 'M355 66V186M256 126H454');
  // The counter, a sink with its tap, two pots that saw nothing.
  box(c, g(0.93), 0, 330, 760, 24);
  box(c, lin(c, 0, 354, 0, 530, [0, g(0.4)], [1, g(0.28)]), 0, 354, 744, 176);
  for (const x of [186, 372, 558]) { line(c, g(0.16), 4, `M${x} 358V528`); line(c, g(0.85), 7, `M${x - 60} 386h34M${x + 28} 386h34`); }
  line(c, g(0.9), 13, 'M330 330V262Q330 232 362 232T394 262V276');
  for (const [x, w, h] of [[528, 118, 72], [660, 96, 98]] as const) {
    fill(c, lin(c, x - w / 2, 0, x + w / 2, 0, [0, g(0.75)], [0.3, g(0.98)], [1, g(0.2)]), `M${x - w / 2} ${330 - h}H${x + w / 2}V318q0 12 -12 12H${x - w / 2 + 12}q-12 0 -12 -12Z`);
    box(c, g(0.1), x - w / 2 - 20, 330 - h + 16, 20, 10);
    box(c, g(0.1), x + w / 2, 330 - h + 16, 20, 10);
    fill(c, g(0.32), `M${x - w / 2 - 5} ${330 - h}q${w / 2 + 5} -34 ${w + 10} 0Z`);
    oval(c, g(0.08), x, 330 - h - 24, 11, 9);
  }
  // The refrigerator, open, and all its light.
  box(c, lin(c, 850, 0, 1130, 0, [0, g(0.96)], [1, g(0.7)]), 850, 60, 280, 478);
  box(c, g(1), 872, 82, 236, 434);
  spot(c, g, 1, 0.85, 980, 300, 330, 330);
  for (const y of [190, 300, 410]) line(c, g(0.45), 5, `M874 ${y}H1106`);
  for (const [x, y, w, h, v] of [[890, 130, 34, 60, 0.3], [934, 150, 52, 40, 0.62], [1002, 112, 28, 78, 0.18], [1048, 156, 46, 34, 0.5], [894, 252, 74, 48, 0.42], [990, 234, 36, 66, 0.7], [1040, 262, 56, 38, 0.24], [900, 344, 40, 66, 0.55], [960, 366, 88, 44, 0.3]] as const) box(c, lin(c, x, 0, x + w, 0, [0, g(v + 0.2)], [1, g(v * 0.5)]), x, y, w, h);
  fill(c, lin(c, 1126, 0, 1220, 0, [0, g(0.55)], [1, g(0.86)]), 'M1126 60L1220 28V588L1126 538Z');
  witness(c, seen, 770, 566, 300);
}

function futon(s: Stage, seen: number): void {
  const { c, soft } = s;
  room(c, 330, 0.2, 0.52);
  soft(8, (q) => spot(q, g, 1, 0.7, 130, 250, 330, 280));
  for (const x of [320, 700]) line(c, g(0.32), 4, `M${x} 330L${x + (x - 600) * 0.9} 800`);
  // Paper doors, one a little open.
  for (const x of [520, 740, 960]) {
    box(c, lin(c, x, 0, x + 210, 0, [0, g(0.62)], [1, g(0.4)]), x, 30, 210, 300);
    line(c, g(0.09), 9, `M${x} 30H${x + 210}V330H${x}Z`);
    line(c, g(0.16), 4, `M${x + 70} 30V330M${x + 140} 30V330M${x} 105H${x + 210}M${x} 180H${x + 210}M${x} 255H${x + 210}`);
  }
  // A lamp on the floor.
  box(c, g(0.08), 122, 250, 12, 104);
  fill(c, lin(c, 60, 0, 200, 0, [0, g(0.95)], [1, g(0.8)]), 'M78 160H178L210 262H46Z');
  oval(c, g(0.1), 128, 356, 56, 12);
  // The mattress and the heap, and somebody's feet.
  fill(c, lin(c, 200, 0, 1080, 0, [0, g(1)], [1, g(0.66)]), 'M236 470L930 430Q1010 430 1030 470L1100 610Q1104 640 1070 646L240 682Q196 680 196 648Z');
  line(c, g(0.4), 5, 'M200 652Q640 640 1096 616');
  fill(c, lin(c, 250, 0, 420, 0, [0, g(1)], [1, g(0.6)]), 'M250 452Q244 414 290 410L400 406Q440 408 436 446L430 520Q426 548 390 550L288 552Q250 550 250 516Z');
  for (const [x, t] of [[1010, 0.35], [1082, 0.5]] as const) {
    c.save();
    c.translate(x, 560);
    c.rotate(t);
    box(c, lin(c, 0, -28, 0, 28, [0, g(0.3)], [1, g(0.08)]), -90, -25, 130, 50);
    fill(c, g(0.93), 'M34 -25H66Q74 -76 92 -78Q114 -72 106 -20Q102 24 80 26H34Z');
    line(c, g(0.5), 4, 'M50 -22V22');
    c.restore();
  }
  const quilt = new Path2D('M384 640C340 560 372 440 470 372C560 300 700 300 790 350C900 400 1010 460 1024 560C1030 620 1000 640 960 642Q660 676 384 640Z');
  fill(c, lin(c, 380, 340, 980, 640, [0, g(0.95)], [0.4, g(0.6)], [1, g(0.14)]), quilt);
  c.save();
  c.clip(quilt);
  times(7, (i) => line(c, g(i % 2 ? 0.98 : 0.1, 0.5), i % 2 ? 9 : 14, `M${430 + i * 86} 300Q${370 + i * 96} 470 ${420 + i * 92} 680`));
  times(16, (i) => { const [x, y] = [410 + (i % 8) * 78 + (i > 7 ? 36 : 0), 420 + Math.floor(i / 8) * 116 + mix(i) * 20]; for (let p = 0; p < 5; p++) oval(c, g(0.98, 0.85), x + Math.cos(p * 1.257) * 15, y + Math.sin(p * 1.257) * 15, 9.5); oval(c, g(0.2), x, y, 6); });
  c.restore();
  witness(c, seen, 266, 400, 250);
}

function street(s: Stage, seen: number): void {
  const { c, soft } = s;
  box(c, lin(c, 0, 0, 0, 420, [0, g(0.5)], [1, g(0.92)]), 0, 0, 1200, 800);
  soft(3, (q) => {
    for (const [x, w, h, v] of [[-30, 250, 250, 0.3], [200, 180, 180, 0.4], [370, 130, 120, 0.52], [720, 150, 130, 0.5], [850, 190, 200, 0.36], [1020, 260, 280, 0.24]] as const) {
      fill(q, g(v), `M${x - 14} ${420 - h}L${x + w / 2} ${350 - h}L${x + w + 14} ${420 - h}V430H${x - 14}Z`);
      fill(q, g(1), `M${x - 18} ${424 - h}L${x + w / 2} ${340 - h}L${x + w + 18} ${424 - h}l-10 -20L${x + w / 2} ${324 - h}L${x - 8} ${404 - h}Z`);
      times(2, (i) => box(q, g(0.98), x + w * (0.2 + i * 0.4), 456 - h, w * 0.2, 46));
    }
  });
  snowfield(c, 420, { lit: 0.95, low: 0.62, seed: 12 });
  fill(c, lin(c, 0, 420, 0, 800, [0, g(0.62)], [1, g(0.4)]), 'M560 420H650L1010 800H170Z');
  times(5, (i) => { const t = i / 5; const y = 440 + t * t * 380; fill(c, g(0.95), `M${600 - 3 - t * 8} ${y}h${6 + t * 16}l${2} ${22 + t * 46}h${-10 - t * 18}Z`); });
  // The pole the dog went on to, with its wires.
  box(c, lin(c, 912, 0, 950, 0, [0, g(0.5)], [1, g(0.08)]), 912, 0, 36, 560);
  box(c, g(0.12), 840, 66, 180, 14);
  for (const y of [70, 92]) line(c, g(0.1), 4, `M930 ${y}Q500 ${y + 120} -10 ${y - 30}M930 ${y}Q1090 ${y + 50} 1210 ${y + 10}`);
  // A dog, going there.
  c.save();
  c.translate(800, 560);
  fill(c, g(0.1), 'M-70 -52Q-66 -76 -30 -72H26L46 -98Q60 -108 74 -92L102 -82Q104 -66 78 -64L56 -44V0H42V-34H-40L-50 0H-64Z');
  fill(c, g(0.1), 'M50 -98L44 -66L62 -72Z');
  line(c, g(0.1), 9, 'M-64 -62Q-92 -76 -88 -104');
  c.restore();
  flakes(c, 40, 71, 3, 10);
  witness(c, seen, 330, 560, 290);
}

function office(s: Stage, seen: number, minute: number): void {
  const { c, soft } = s;
  room(c, 430, 0.72, 0.42);
  soft(2, (q) => times(5, (i) => { box(q, g(1), 60 + i * 230, 50, 190, 190); line(q, g(0.45), 7, `M${155 + i * 230} 50V240M${60 + i * 230} 145h190`); }));
  // A clock nobody looks at.
  oval(c, g(0.08), 1140, 100, 52);
  oval(c, g(1), 1140, 100, 43);
  hands(c, 1140, 100, 43, minute);
  // Everybody on the telephone.
  for (const [x, k, hat] of [[120, 7, 'none'], [330, 18, 'long'], [880, 9, 'bald'], [1080, 28, 'bun']] as const) person(c, x, 660, 400, { k, hat, arms: 'phone', face: true, from: -1, dark: 0.08, light: 0.52, legs: false });
  witness(c, seen, 700, seen === 2 ? 446 : 640, seen === 2 ? 300 : 380);
  box(c, lin(c, 0, 446, 0, 476, [0, g(1)], [1, g(0.82)]), 0, 446, 1200, 28);
  box(c, lin(c, 0, 474, 0, 620, [0, g(0.5)], [1, g(0.3)]), 0, 474, 1200, 150);
  times(5, (i) => line(c, g(0.18), 5, `M${i * 300} 476V622`));
  for (const x of [40, 230, 960, 1130]) { box(c, g(0.05), x - 62, 342, 124, 84); box(c, g(0.35), x - 54, 350, 108, 68); box(c, g(0.07), x - 8, 426, 16, 14); box(c, g(0.07), x - 34, 438, 68, 10); }
  // The telephone that does not ring.
  fill(c, g(0.05), 'M420 446L436 402H518L534 446ZM416 398Q414 378 436 380L444 392H510L518 380Q540 378 538 398V408H512V398H442V408H416Z');
  oval(c, g(0.9), 477, 424, 14);
  box(c, lin(c, 0, 622, 0, 800, [0, g(0.42)], [1, g(0.2)]), 0, 622, 1200, 178);
}

function station(s: Stage, seen: number, minute: number): void {
  const { c, soft } = s;
  box(c, lin(c, 0, 0, 1200, 0, [0, g(0.16)], [0.55, g(0.5)], [1, g(0.3)]), 0, 0, 1200, 800);
  spot(c, g, 1, 0.9, 640, 330, 330, 230);
  // The roof and its lamps go away to one point.
  fill(c, g(0.1), 'M-10 0H1210V40L700 300H600L-10 110Z');
  times(6, (i) => { const t = 1 / (1 + i * 0.6); fill(c, g(1), `M${640 - 170 * t} ${300 - 214 * t}h${190 * t}l${8 * t} ${15 * t}h${-206 * t}Z`); });
  // The train, on time.
  fill(c, lin(c, 640, 0, 1200, 0, [0, g(0.55)], [1, g(0.95)]), 'M668 300L1210 60V640L668 372Z');
  fill(c, g(0.24), 'M668 352L1210 480V540L668 362Z');
  for (const [a, b] of [[690, 726], [738, 790], [806, 876], [900, 1000], [1034, 1190]] as const) {
    const top = (x: number) => 306 - ((x - 668) / 542) * 170;
    const low = (x: number) => 336 + ((x - 668) / 542) * 90;
    fill(c, lin(c, a, 0, b, 0, [0, g(0.1)], [1, g(0.3)]), `M${a} ${top(a)}L${b} ${top(b)}V${low(b)}L${a} ${low(a)}Z`);
  }
  for (const [x, y, r] of [[950, 356, 25], [1108, 372, 40]] as const) { oval(c, g(0.8), x, y, r, r * 1.2); fill(c, g(0.03), `M${x - r} ${y}q${r} ${-r * 2.4} ${r * 2} 0Z`); line(c, g(0.1), 3, `M${x - r * 0.5} ${y + 3}h${r * 0.35}m${r * 0.35} 0h${r * 0.35}`); }
  // The platform.
  fill(c, lin(c, 0, 370, 0, 800, [0, g(0.72)], [1, g(0.5)]), 'M640 370L960 800H-10V480Z');
  fill(c, g(1), 'M632 374L800 800H716L624 376Z');
  times(12, (i) => { const t = (i / 12) ** 1.8; oval(c, g(0.45), 630 + t * 132, 384 + t * 410, 3 + t * 15, 1.5 + t * 6); });
  // Its clock, three minutes fast.
  line(c, g(0.04), 9, 'M300 60V150');
  oval(c, g(0.04), 300, 200, 64);
  oval(c, g(1), 300, 200, 54);
  times(12, (i) => line(c, g(0.05), 5, `M${300 + Math.sin(i * 0.5236) * 42} ${200 - Math.cos(i * 0.5236) * 42}L${300 + Math.sin(i * 0.5236) * 49} ${200 - Math.cos(i * 0.5236) * 49}`));
  hands(c, 300, 200, 50, minute + 3);
  soft(2, (q) => { for (const [x, y, h, k] of [[520, 420, 90, 4], [560, 412, 74, 9], [450, 440, 112, 17]] as const) person(q, x, y, h, { k, from: 1, dark: 0.05, light: 0.4 }); });
  witness(c, seen, 200, 600, 300);
}

function bath(s: Stage, seen: number): void {
  const { c, soft } = s;
  room(c, 470, 0.72, 0.6);
  times(16, (i) => line(c, g(0.5, 0.7), 3, `M${i * 80} 0V470`));
  times(6, (i) => line(c, g(0.5, 0.7), 3, `M0 ${i * 80 + 30}H1200`));
  box(c, g(0.08), 780, 60, 230, 150);
  box(c, lin(c, 780, 60, 1010, 210, [0, g(0.4)], [1, g(0.12)]), 792, 72, 206, 126);
  // The tub, full, with something floating.
  fill(c, lin(c, 420, 0, 1130, 0, [0, g(1)], [0.6, g(0.84)], [1, g(0.4)]), 'M420 344H1130L1096 594Q1090 624 1056 624H494Q460 624 454 594Z');
  fill(c, g(0.24), 'M450 344H1100L1092 402H458Z');
  times(5, (i) => line(c, g(0.85, 0.8), 4, `M${480 + i * 126} ${368 + (i % 2) * 15}q22 -9 46 0t46 0`));
  line(c, g(1), 18, 'M418 344H1132');
  if (seen !== 0) tortoise(c, 960, 396, 150, { from: -1, lit: 0.8 });
  // Taps, a stool and a basin.
  box(c, g(0.2), 548, 250, 90, 22);
  line(c, g(0.2), 17, 'M592 262V310');
  for (const x of [556, 630]) oval(c, g(0.1), x, 246, 17, 9);
  fill(c, lin(c, 1000, 0, 1180, 0, [0, g(0.9)], [1, g(0.3)]), 'M1010 610H1176L1160 652H1026Z');
  fill(c, lin(c, 90, 0, 330, 0, [0, g(0.86)], [1, g(0.3)]), 'M110 520H300V546H286V622H256V562H154V622H124V546H110Z');
  witness(c, seen, seen === 2 ? 206 : 300, seen === 2 ? 520 : 610, seen === 2 ? 280 : 330);
  // Steam, which is why there is only this one picture.
  soft(16, (q) => times(15, (i) => spot(q, g, 1, 0.7, 440 + mix(i) * 720, 60 + mix(i + 20) * 270, 80 + mix(i + 40) * 90, 60 + mix(i + 60) * 60)));
}

const SCENES = [kitchen, futon, street, office, station, bath] as const;
/** Where it happened: what the arrow points at. */
const SPOT: readonly Spot[] = [{ x: 570, y: 632 }, { x: 650, y: 322 }, { x: 592, y: 620 }, { x: 612, y: 440 }, { x: 540, y: 600 }, { x: 690, y: 366 }];
const WHERE = ['台所', 'こんもりしたふとん', '雪の道', '机のならぶ部屋', '駅のホーム', '湯気の立つおふろ'] as const;
const WHO = ['', '。見ていた家族が2人', '。見ていたねこが1匹', '。背を向けて立つ人が1人'] as const;

/** Minutes of the day in Japan. */
const minuteOf = (at: number) => (Math.floor(at / 60000) + 540) % 1440;

/** `at`: when it was printed, for the clocks that are in the picture. */
export function gougaiPhoto(place: number, seen: number, at: number): Photo {
  return {
    alt: `${WHERE[place]}に、記者が集まっている。黄色い矢印が指している所には、何もない${WHO[seen]}`,
    keep: 0.45,
    paint(s) {
      SCENES[place](s, seen, minuteOf(at));
      const here = SPOT[place];
      if ([0, 2, 4].includes(place)) ring(s.c, here);
      press(s);
      if (place !== 1) tape(s.c, 700, 670);
      arrow(s.c, { x: here.x, y: here.y - 8 }, place === 1 || place === 5 ? 0.95 : 1.05);
    },
  };
}

/** 続報: the same place, and everybody has gone home but one. */
export function laterPhoto(place: number, seen: number, at: number): Photo {
  return {
    alt: `${WHERE[place]}。もうだれもいない所に、カメが1匹`,
    keep: 0.45,
    paint(s) {
      SCENES[place](s, seen === 1 || seen === 3 ? 0 : seen, minuteOf(at));
      const { c } = s;
      if ([0, 2, 4].includes(place)) ring(c, SPOT[place]);
      spot(c, g, 0, 0.5, 590, 742, 230, 24);
      tortoise(c, 590, 746, 330, { from: -1, lit: 0.8 });
      c.fillStyle = rad(c, 600, 400, 260, 800, [0, g(0, 0)], [1, g(0, 0.5)]);
      c.fillRect(0, 0, 1200, 800);
      // The arrow, put away: it lies on the floor.
      c.save();
      c.translate(870, 690);
      c.rotate(1.35);
      c.scale(0.8, 0.5);
      arrow(c, { x: 0, y: 0 });
      c.restore();
    },
  };
}
