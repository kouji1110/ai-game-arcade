import type { Picks } from '../issues';
import { person } from './people';
import { type Stage, box, fill, g, lin, line, mix, oval, placed, rad, some, spot, times } from './stage';
import { boot, flakes, railing, stand, standing } from './things';

/** The photographs of the first three issues. */

/** 1: the camera lies on the planks of the bridge, and the town looks down. */
function found({ c, soft }: Stage): void {
  box(c, lin(c, 0, 0, 0, 420, [0, g(0.8)], [1, g(0.93)]), 0, 0, 1200, 800);
  soft(9, (s) => {
    // The far bank, and the bus that stopped.
    fill(s, g(0.68), 'M0 300Q200 214 420 280T820 262 1200 300V420H0Z');
    fill(s, g(0.56), 'M0 350Q260 300 520 338T1200 340V430H0Z');
    box(s, lin(s, 700, 0, 1000, 0, [0, g(0.5)], [1, g(0.3)]), 716, 90, 286, 318);
    box(s, g(0.13), 738, 128, 242, 118);
    fill(s, g(0.5, 0.5), 'M738 246L820 128H872L790 246Z');
    box(s, g(0.18), 716, 352, 286, 56);
    for (const x of [756, 962]) spot(s, g, 1, 1, x, 306, 58, 58);
  });
  soft(3, (s) => {
    railing(s, -60, 600, 372, 560, 330, 0.24);
    railing(s, 1260, 600, 372, 560, 330, 0.66);
  });
  // The planks, white where nobody has walked.
  c.fillStyle = lin(c, 0, 384, 0, 800, [0, g(0.72)], [0.4, g(0.56)], [1, g(0.44)]);
  fill(c, c.fillStyle, 'M560 380H640L1330 800H-130Z');
  times(26, (i) => {
    const t = (i / 26) ** 2.1;
    const y = 386 + t * 430;
    line(c, g(0.2, 0.75), 0.6 + t * 5, `M${600 - 60 - t * 760} ${y}H${600 + 60 + t * 760}`);
  });
  times(46, (i) => {
    const t = mix(i + 5) ** 1.3;
    const y = 392 + t * 400;
    const w = 20 + t * 170;
    spot(c, g, 0.97, 0.85, 600 + (mix(i + 90) - 0.5) * (150 + t * 1250), y, w, w * 0.16);
  });
  // Those who got out and look.
  const ring: [number, number, number, number][] = [[392, 432, 366, 1], [470, 424, 340, 14], [648, 426, 352, 12], [726, 430, 330, 9], [806, 438, 372, 17], [306, 446, 392, 5]];
  soft(3.2, (s) => {
    for (const [x, y, h, k] of ring) {
      spot(s, g, 0, 0.5, x, y, h * 0.2, h * 0.035);
      person(s, x, y, h, { k, bow: 0.9, dark: 0.1, light: 0.5, from: 1, face: true, hat: k === 12 ? 'cap' : undefined });
    }
  });
  soft(5, (s) => {
    person(s, 128, 640, 760, { k: 21, dark: 0.04, light: 0.34, from: 1, rim: 0.7 });
    person(s, 1064, 668, 820, { k: 6, dark: 0.04, light: 0.32, from: -1, rim: 0.7 });
  });
  standing(c, 520, 736, 372, 0.75);
  boot(c, 520, 736, 372, { from: -1 });
  soft(2, (s) => flakes(s, 26, 7, 3, 11, 0.8));
}

/** 2, in the hall: the head of the queue has reached the glass; the rest of it goes out of the door. */
function queue({ c, soft }: Stage): void {
  box(c, lin(c, 0, 0, 1200, 0, [0, g(0.32)], [0.6, g(0.5)], [1, g(0.62)]), 0, 0, 1200, 800);
  soft(7, (s) => {
    // The wall, and the open doors with the snow light outside.
    times(3, (i) => box(s, g(0.42 + i * 0.05), 330 + i * 190, 60, 130, 250));
    box(s, g(1), 930, 90, 210, 420);
    box(s, g(0.5), 1030, 90, 12, 420);
    spot(s, g, 1, 0.9, 1034, 320, 330, 380);
    box(s, lin(s, 0, 470, 0, 800, [0, g(0.62)], [1, g(0.26)]), 0, 478, 1200, 330);
    fill(s, g(1, 0.55), 'M930 510H1140L900 800H380Z');
  });
  // From the doors to the front, one behind the other.
  const n = 13;
  times(n, (j) => {
    const i = n - 1 - j;
    const t = i / (n - 1);
    const h = 250 + (1 - t) ** 1.5 * 330;
    const x = 560 + (t ** 0.75) * 500;
    const y = 520 + (1 - t) ** 1.5 * 250;
    soft(1 + t * 4.5, (s) => {
      spot(s, g, 0, 0.5, x - h * 0.1, y, h * 0.3, h * 0.04);
      person(s, x, y, h, { k: i * 3 + 2, dark: 0.05 + t * 0.14, light: 0.4 + t * 0.12, from: 1, rim: 0.5 - t * 0.1 });
    });
  });
  // The case with its lamp.
  spot(c, g, 1, 0.6, 270, 330, 330, 330);
  box(c, lin(c, 96, 0, 444, 0, [0, g(0.5)], [0.5, g(0.34)], [1, g(0.16)]), 96, 560, 348, 260);
  box(c, g(0.72), 84, 540, 372, 26);
  fill(c, lin(c, 0, 150, 0, 540, [0, g(0.95, 0.75)], [1, g(0.82, 0.7)]), 'M112 160H428V540H112Z');
  standing(c, 236, 520, 246, 0.55, 0.3);
  boot(c, 236, 522, 246, { from: 1 });
  fill(c, g(1, 0.34), 'M136 160H214L150 540H112V300Z');
  fill(c, g(1, 0.22), 'M250 160H282L214 540H176Z');
  line(c, g(0.12), 11, 'M112 540V160H428V540');
  line(c, g(0.9), 3, 'M119 536V167H421');
  // The first in line bends down to it: a large dark back, close to the camera.
  soft(3.4, (s) => person(s, 640, 1010, 860, { k: 26, dark: 0.03, light: 0.3, from: -1, rim: 0.72, bow: 0.6, hat: 'brim' }));
  soft(9, (s) => person(s, 1000, 1290, 1130, { k: 34, dark: 0.02, light: 0.16, from: -1, rim: 0.36, hat: 'knit' }));
}

/** 2, on the bridge: two crowds face to face, and the boot between them. */
function stuck({ c, soft }: Stage): void {
  box(c, lin(c, 0, 0, 0, 500, [0, g(0.74)], [1, g(0.95)]), 0, 0, 1200, 800);
  soft(12, (s) => {
    fill(s, g(0.7), 'M0 190Q240 90 470 170T900 150 1200 190V420H0Z');
    // The lamps of the bridge.
    for (const x of [150, 1050]) {
      box(s, g(0.35), x - 7, 40, 14, 360);
      spot(s, g, 1, 0.9, x, 44, 60, 60);
    }
  });
  // The other side, row behind row.
  times(3, (row) => {
    soft(6.5 - row * 2, (s) =>
      times(15 - row * 2, (i) => {
        const n = 15 - row * 2;
        const x = ((i + 0.5 + (row % 2) * 0.4 + (mix(i + row * 9) - 0.5) * 0.5) / n) * 1280 - 40;
        const h = 430 + row * 62 + mix(i * 3 + row) * 56;
        person(s, x, 560 + row * 66 + mix(i + row) * 14, h, { k: i * 5 + row * 7 + 1, face: true, dark: 0.16 - row * 0.03, light: 0.62 - row * 0.04, from: -1, legs: false, bow: 0.25 });
      }),
    );
  });
  // Their breath.
  soft(10, (s) => times(7, (i) => spot(s, g, 1, 0.5, 120 + i * 160, 250 + mix(i) * 60, 66, 34)));
  stand(c, 600, 520, 300, 320, 0.66);
  standing(c, 560, 508, 268, 0.6, 0.3);
  boot(c, 560, 508, 268, { from: -1 });
  soft(2, (s) => flakes(s, 30, 50, 3, 9, 0.9));
  // This side: we stand in it.
  soft(8, (s) => {
    person(s, 150, 1210, 1090, { k: 31, dark: 0.03, light: 0.24, from: 1, rim: 0.6, hat: 'hood' });
    person(s, 1062, 1240, 1130, { k: 45, dark: 0.03, light: 0.24, from: -1, rim: 0.6, hat: 'knit' });
    person(s, 398, 1310, 1030, { k: 23, dark: 0.02, light: 0.16, from: 1, rim: 0.4, hat: 'none' });
    person(s, 836, 1330, 1030, { k: 64, dark: 0.02, light: 0.16, from: -1, rim: 0.4, hat: 'brim' });
  });
  soft(5, (s) => flakes(s, 12, 90, 10, 22, 0.7));
}

/** ちょっと借ります, in pencil: strokes on a sheet 100 wide. */
const NOTE: readonly string[] = [
  // ちょっと
  'M10 17Q18 18 27 14M20 9Q17 22 14 30Q23 22 28 27Q30 36 17 39',
  'M44 20V34Q38 40 35 35Q38 30 50 37M44 26H51',
  'M56 30Q66 24 67 31Q67 37 58 38',
  'M76 10Q77 18 80 24M93 16Q78 24 77 31Q77 38 93 37',
  // 借ります
  'M12 50Q9 57 5 61M9 57V79M14 56H28M18 51V63M24 51V63M13 63H29M16 67H26V79H16ZM16 73H26',
  'M37 53Q35 62 36 69M46 52Q48 68 40 79',
  'M54 56H70M55 63H69M62 51V74Q54 80 54 74Q58 70 69 78',
  'M75 57H95M86 51V66Q80 71 79 65Q83 61 86 66Q86 74 80 80',
];
function paper(s: Stage['c'], x: number, y: number, size: number, turn: number): void {
  placed(s, x, y, size / 100, size / 100, turn, () => {
    s.save();
    s.translate(2.5, 3.5);
    fill(s, g(0, 0.55), 'M0 0H100L98 88Q60 92 1 87Z');
    s.restore();
    const sheet = new Path2D('M0 0H100L99 86Q96 83 90 88Q50 91 0 87Z');
    fill(s, lin(s, 0, 0, 100, 88, [0, g(1)], [0.6, g(0.97)], [1, g(0.8)]), sheet);
    fill(s, g(0.62), 'M90 88Q94 80 99 86L93 79.500Q90 83 90 88Z');
    line(s, g(0.72, 0.7), 0.5, 'M1 44H99');
    for (const d of NOTE) {
      line(s, g(0.1), 2.7, d);
      line(s, g(0.45, 0.5), 0.8, d);
    }
  });
}

/** 3: a flash, a sheet of paper, and nothing else. */
const gone = (hall: boolean) => ({ c, soft }: Stage): void => {
  box(c, g(0.035), 0, 0, 1200, 800);
  if (hall) {
    soft(14, (s) => {
      times(5, (i) => box(s, g(0.1), 60 + i * 240, -20, 150, 210));
      person(s, 1080, 420, 420, { k: 12, dark: 0.03, light: 0.16, from: -1, hat: 'cap', face: true });
    });
    // The floor of the case in the light, its glass, and the flash in the glass.
    fill(c, lin(c, 0, 300, 0, 800, [0, g(0.34)], [0.5, g(0.62)], [1, g(0.42)]), 'M210 286H990L1300 800H-100Z');
    fill(c, g(0.24), 'M-100 800L-60 736H1262L1300 800Z');
  } else {
    soft(9, (s) => {
      railing(s, -80, 600, 150, 420, 250, 0.2);
      railing(s, 1280, 600, 150, 420, 250, 0.42);
    });
    // The planks of the stand, cold and swept clean where something stood.
    fill(c, lin(c, 0, 250, 0, 800, [0, g(0.3)], [0.5, g(0.6)], [1, g(0.4)]), 'M170 260H1030L1330 800H-130Z');
    times(4, (i) => line(c, g(0.1, 0.9), 4 + i * 1.5, `M${170 + (i + 1) * 172} 260L${-130 + (i + 1) * 292} 800`));
    times(38, (i) => {
      const t = mix(i + 3);
      const y = 270 + t * 520;
      const edge = mix(i + 60) < 0.5 ? -1 : 1;
      spot(c, g, 0.96, 0.9, 600 + edge * (430 + t * 250) * some(i, 0.72, 1.06), y, 50 + t * 80, 12 + t * 16);
    });
  }
  // Where it stood: the clean place in the shape of a sole.
  placed(c, 846, 384, 1, 0.42, -0.12, () => {
    oval(c, g(hall ? 0.8 : 0.24, 0.8), 0, 0, 150, 78);
    oval(c, g(hall ? 0.62 : 0.4, 0.8), 0, 0, 128, 60);
  });
  paper(c, 344, 292, 520, 0.075);
  if (hall) {
    line(c, g(0.55), 10, 'M210 0V286H990V0');
    line(c, g(0.9), 3, 'M218 0V280H982V0');
    fill(c, g(1, 0.1), 'M330 0H560L240 800H-60Z');
    fill(c, g(1, 0.07), 'M640 0H700L470 800H380Z');
    spot(c, g, 1, 1, 930, 96, 150, 150);
    line(c, g(1, 0.8), 4, 'M930 -20V230M790 96H1080');
  } else soft(1.6, (s) => flakes(s, 60, 200, 3, 12, 1));
  // The flash does not reach the corners.
  c.fillStyle = rad(c, 590, 520, 260, 860, [0, g(0, 0)], [0.55, g(0, 0.2)], [1, g(0, 0.85)]);
  c.fillRect(0, 0, 1200, 800);
};

export const one = (): ((s: Stage) => void) => found;
export const two = (q: Picks) => (q[0] === 'a' ? queue : stuck);
export const three = (q: Picks) => gone(q[0] === 'a');
