import type { Picks } from '../issues';
import { hills, longShadow, scarecrow, tortoise } from './field';
import { person } from './people';
import { type Ctx, type Paint, type Stage, box, fill, g, gold, lin, line, mix, oval, placed, rad, spot, times } from './stage';
import { boot, flakes, railing, snowfield, standing } from './things';

/** The photographs of the last three issues. */

const lamp: Paint = (v, a) => g(0.45 + v * 0.6, a);

/** 8: along the handrail, and in the river. */
function lights({ c, soft }: Stage): void {
  box(c, lin(c, 0, 0, 0, 800, [0, g(0.05)], [0.42, g(0.1)], [1, g(0.03)]), 0, 0, 1200, 800);
  soft(7, (s) => {
    hills(s, 210, 0.04, 90, 60);
    times(16, (i) => spot(s, g, 1, 0.8, mix(i + 4) * 1200, 214 + mix(i) * 16, 9, 9));
  });
  // The bridge from the bank, high over the water.
  box(c, lin(c, 0, 0, 1200, 0, [0, g(0.1)], [0.5, g(0.12)], [0.501, g(0.32)], [1, g(0.26)]), 0, 262, 1200, 34);
  times(31, (i) => box(c, g(i < 15 ? 0.13 : 0.36), i * 40 - 4, 196, 8, 70));
  box(c, lin(c, 0, 0, 1200, 0, [0, g(0.16)], [0.5, g(0.18)], [0.501, g(0.5)], [1, g(0.42)]), 0, 188, 1200, 12);
  for (const x of [250, 950]) box(c, g(x < 600 ? 0.08 : 0.22), x - 16, 290, 32, 60);
  // People on it are only as dark as the night.
  soft(1.6, (s) => times(9, (i) => person(s, 70 + i * 134 + mix(i) * 40, 262, 128 + mix(i + 3) * 26, { k: i * 5 + 3, dark: 0.02, light: 0.24, from: i % 2 ? 1 : -1, rim: 0.5, legs: false })));
  const n = 6;
  for (let i = 0; i < n; i++) {
    const x = 100 + i * 200;
    spot(c, g, 1, 0.5, x, 130, 120, 120);
    boot(c, x + 14, 190, 122, { side: 'left', paint: lamp });
  }
  // In the water a left one is a right one.
  c.save();
  c.beginPath();
  c.rect(0, 340, 1200, 460);
  c.clip();
  box(c, lin(c, 0, 340, 0, 800, [0, g(0.13)], [1, g(0.03)]), 0, 340, 1200, 460);
  for (let i = 0; i < n; i++) {
    const x = 100 + i * 200;
    spot(c, gold, 0.9, 0.34, x, 590, 90, 250);
    boot(c, x - 28, 392, 210, { from: -1, flip: true });
  }
  // The river moves: every line of it slides the picture a little, and lets the dark through.
  times(40, (i) => {
    const t = i / 40;
    const y = 352 + t * 450;
    const thick = 1.4 + t * 5.5;
    let d = '';
    times(7, (j) => {
      const x = (j + mix(i * 7 + j) * 0.9) * 180 - 60;
      d += `M${x} ${y}q${30 + mix(i + j) * 50} ${-3 - t * 7} ${70 + mix(i + j * 3) * 120} 0`;
    });
    line(c, g(0.05, 0.94), thick, d);
  });
  times(40, (i) => line(c, g(0.75, 0.35), 1.6, `M${mix(i) * 1200} ${356 + mix(i + 50) * 430}h${20 + mix(i + 80) * 60}`));
  c.restore();
}

/** 8, the other way: a run on the left foot only. */
function race({ c, soft }: Stage): void {
  box(c, lin(c, 0, 0, 0, 420, [0, g(0.76)], [1, g(0.98)]), 0, 0, 1200, 800);
  soft(12, (s) => {
    hills(s, 330, 0.5, 120, 33);
    railing(s, 1290, 320, 380, 600, 330, 0.62);
    railing(s, -420, 320, 380, 620, 330, 0.3);
  });
  c.fillStyle = lin(c, 0, 390, 0, 800, [0, g(0.86)], [0.5, g(0.68)], [1, g(0.5)]);
  c.fillRect(0, 400, 1200, 400);
  // Boards, smeared by the speed.
  times(30, (i) => line(c, g(i % 3 ? 0.4 : 1, 0.4), 2 + (i / 30) * 9, `M-20 ${408 + (i / 30) ** 1.6 * 400}H1220`));
  /** One runner: everything above the knee is out of the picture or out of focus; one leg down, the other tucked up. */
  const runner = (s: Ctx, x: number, y: number, h: number, k: number, arms: 'up' | 'both-up' | 'down') => {
    spot(s, g, 0, 0.5, x, y + h * 0.04, h * 0.2, h * 0.03);
    placed(s, x, y - h * 0.07, 1, 1, -0.1, () => person(s, 0, 0, h, { k, face: true, dark: 0.08, light: 0.5, from: 1, arms, legs: false }));
    line(s, g(0.12), h * 0.075, `M${x + h * 0.02} ${y - h * 0.4}L${x - h * 0.01} ${y - h * 0.2}`);
    line(s, g(0.2), h * 0.07, `M${x + h * 0.06} ${y - h * 0.42}L${x + h * 0.02} ${y - h * 0.3}L${x + h * 0.17} ${y - h * 0.27}`);
    boot(s, x, y - h * 0.03, h * 0.24, { side: 'left', from: 1, lit: 0.95, turn: 0.12 });
    if (arms === 'both-up') for (const m of [-1, 1]) boot(s, x + m * h * 0.17 - h * 0.05, y - h * 1.12, h * 0.19, { side: 'left', from: 1, lit: 0.9, turn: m * 0.25 });
  };
  soft(5, (s) => {
    runner(s, 640, 466, 310, 7, 'up');
    runner(s, 500, 486, 340, 22, 'both-up');
    runner(s, 1120, 500, 400, 33, 'down');
  });
  soft(2.6, (s) => runner(s, 720, 590, 500, 13, 'both-up'));
  // The nearest foot, off the ground.
  soft(1.6, (s) => {
    spot(s, g, 0, 0.6, 930, 748, 200, 26);
    line(s, lin(s, 860, 0, 1040, 0, [0, g(0.1)], [1, g(0.4)]), 128, 'M1010 -60Q960 160 906 330');
    boot(s, 966, 706, 420, { side: 'left', from: 1, turn: 0.2 });
  });
  times(16, (i) => line(c, g(1, 0.8), 2 + mix(i) * 4, `M${1000 + mix(i) * 110} ${470 + mix(i + 9) * 230}h${90 + mix(i + 3) * 190}`));
  // One of them is in no hurry, and in focus.
  standing(c, 330, 738, 210, 0.6, 0.2);
  tortoise(c, 336, 742, 340, { from: 1, flip: true, lit: 0.86 });
  boot(c, 452, 746, 92, { side: 'left', from: 1 });
}

/** 9: the station clock, three minutes apart. */
const midnight = (early: boolean) => ({ c, soft }: Stage): void => {
  box(c, rad(c, 600, 300, 60, 800, [0, g(0.3)], [0.5, g(0.1)], [1, g(0.025)]), 0, 0, 1200, 800);
  const [x, y, r] = early ? [600, 300, 236] : [520, 330, 270];
  soft(7, (s) => {
    // The roof of the platform goes away on both sides.
    for (const m of [-1, 1]) {
      fill(s, g(0.09), `M${600 + m * 640} -20L${600 + m * 640} 250L${600 + m * 190} 330V250Z`);
      times(6, (i) => line(s, g(0.2), 5, `M${600 + m * (640 - i * 80)} ${-20 + i * 48}V${254 + i * 14}`));
    }
    spot(s, g, 1, 0.8, x, y + 60, r * 2.6, r * 2.2);
  });
  box(c, lin(c, x - 24, 0, x + 24, 0, [0, g(0.4)], [1, g(0.05)]), x - 22, y + r, 44, 800);
  // The dial, lit from inside.
  oval(c, g(0.03), x, y, r * 1.1);
  oval(c, lin(c, x - r, 0, x + r, 0, [0, g(0.5)], [1, g(0.12)]), x, y, r * 1.07);
  oval(c, g(0.05), x, y, r * 1.015);
  oval(c, rad(c, x, y - r * 0.2, r * 0.2, r * 1.1, [0, g(1)], [0.75, g(0.98)], [1, g(0.78)]), x, y, r);
  times(60, (i) => {
    const a = (i / 60) * Math.PI * 2;
    const [sn, cs] = [Math.sin(a), Math.cos(a)];
    const long = i % 5 ? 0.05 : i % 15 ? 0.13 : 0.2;
    line(c, g(0.06), i % 5 ? r * 0.012 : r * 0.042, `M${x + sn * r * 0.92} ${y - cs * r * 0.92}L${x + sn * r * (0.92 - long)} ${y - cs * r * (0.92 - long)}`);
  });
  const hand = (turn: number, len: number, w: number) => {
    const a = turn * Math.PI * 2;
    const [sn, cs] = [Math.sin(a), Math.cos(a)];
    line(c, g(0, 0.25), w * r, `M${x + 7 - sn * r * 0.16} ${y + 9 + cs * r * 0.16}L${x + 7 + sn * len * r} ${y + 9 - cs * len * r}`);
    line(c, g(0.03), w * r, `M${x - sn * r * 0.16} ${y + cs * r * 0.16}L${x + sn * len * r} ${y - cs * len * r}`);
  };
  const minutes = early ? 0 : 57;
  hand((early ? 12 : 11 + 57 / 60) / 12, 0.5, 0.075);
  hand(minutes / 60, 0.8, 0.05);
  oval(c, g(0.03), x, y, r * 0.07);
  if (early) {
    soft(4, (s) => flakes(s, 60, 400, 3, 12));
    // Everybody's hands go up at once.
    soft(2.6, (s) => times(11, (i) => person(s, 30 + i * 114 + mix(i) * 34, 1040 + mix(i + 2) * 40, 580 + mix(i + 5) * 70, { k: i * 7 + 1, dark: 0.02, light: 0.26, from: i < 5 ? 1 : -1, rim: 0.85, arms: i % 3 === 0 ? 'both-up' : i % 3 === 1 ? 'up' : 'phone' })));
    soft(8, (s) => {
      person(s, 120, 1290, 900, { k: 24, dark: 0.015, light: 0.12, from: 1, rim: 0.55, arms: 'both-up' });
      person(s, 1080, 1300, 900, { k: 35, dark: 0.015, light: 0.12, from: -1, rim: 0.55, arms: 'up' });
    });
  } else {
    // The man of the station, on a ladder, with one hand on the long hand.
    for (const lx of [640, 764]) box(c, lin(c, lx, 0, lx + 15, 0, [0, g(0.85)], [1, g(0.25)]), lx, 150, 15, 700);
    times(9, (i) => box(c, g(0.7), 640, 190 + i * 74, 138, 12));
    person(c, 716, 770, 640, { k: 7, dark: 0.03, light: 0.34, from: -1, rim: 0.95, hat: 'cap' });
    line(c, lin(c, 460, 0, 660, 0, [0, g(0.4)], [1, g(0.08)]), 44, 'M654 282Q584 262 500 178');
    line(c, g(0.9, 0.9), 4, 'M650 258Q586 240 512 162');
    oval(c, g(0.6), 478, 158, 23, 18, -0.6);
    line(c, g(0.6), 10, 'M470 150L452 158M476 144L458 146');
    soft(3, (s) => flakes(s, 60, 460, 3, 13));
    soft(6, (s) => {
      person(s, 150, 1190, 700, { k: 22, dark: 0.015, light: 0.16, from: 1, rim: 0.6, hat: 'knit' });
      person(s, 320, 1230, 660, { k: 31, dark: 0.015, light: 0.16, from: 1, rim: 0.6, hat: 'none' });
      person(s, 1110, 1220, 680, { k: 43, dark: 0.015, light: 0.16, from: -1, rim: 0.6, hat: 'hood' });
    });
  }
};

/** 10: the first morning. */
const morning = (crow: boolean) => ({ c, soft }: Stage): void => {
  const [sx, sy, r] = crow ? [716, 424, 190] : [430, 350, 210];
  box(c, lin(c, 0, 0, 0, 560, [0, g(0.2)], [0.6, g(0.5)], [1, g(0.8)]), 0, 0, 1200, 800);
  soft(10, (s) => {
    spot(s, g, 1, 0.55, sx, sy, 640, 480);
    // Long flat clouds, lit from below.
    times(9, (i) => {
      const y = 60 + i * 34 + mix(i) * 20;
      const cx = mix(i + 3) * 1200;
      spot(s, g, 0.24, 0.5, cx, y, 330, 15);
      spot(s, g, 1, 0.6, cx, y + 14, 300, 9);
    });
  });
  oval(c, g(1), sx, sy, r);
  soft(5, (s) => hills(s, crow ? 530 : 470, crow ? 0.3 : 0.2, crow ? 60 : 110, 70));
  snowfield(c, crow ? 540 : 490, { lit: 0.94, low: 0.46, from: 1, seed: 210, rough: 1 });
  spot(c, g, 1, 0.9, sx, crow ? 580 : 540, 480, 60);
  if (crow) {
    // Low, against the sun: he is almost all shadow, except for the boot.
    longShadow(c, 470, 716, 620, -160, 110, 0.6);
    soft(1.2, (s) => scarecrow(s, 470, 706, 660, { k: 19, bare: true, from: 1, dark: 0.03, light: 0.42, rim: 0.95, wind: 0.6 }));
    standing(c, 470, 726, 172, 0.7, -0.6);
    boot(c, 464, 726, 176, { from: 1 });
    soft(4, (s) => times(4, (i) => scarecrow(s, 846 + i * 98, 596 - i * 9, 190 - i * 22, { k: i * 3 + 1, bare: true, from: -1, dark: 0.05, light: 0.3 })));
  } else {
    standing(c, 560, 742, 620, 0.7, 0.3);
    spot(c, g, 0, 0.6, 590, 742, 470, 34);
    tortoise(c, 560, 744, 720, { from: -1, lit: 0.66 });
    boot(c, 556, 278, 236, { from: -1 });
  }
  // The left ones stand by with their lamps out.
  soft(crow ? 4 : 5, (s) => {
    for (const [x, y, size] of crow ? ([[90, 792, 190], [214, 700, 128], [1080, 790, 200], [946, 716, 134]] as const) : ([[96, 760, 170], [1140, 770, 180]] as const)) boot(s, x, y, size, { side: 'left', from: x < sx ? 1 : -1, lit: 0.8 });
  });
};

export const eight = (q: Picks) => (q[6] === 'a' ? lights : race);
export const nine = (q: Picks) => midnight(q[7] === 'a');
export const ten = (q: Picks) => morning(q[8] === 'a');
