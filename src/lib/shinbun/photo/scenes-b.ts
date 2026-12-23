import type { Picks } from '../issues';
import { glove, hills, longShadow, scarecrow } from './field';
import { person } from './people';
import { type Ctx, type Stage, box, fill, g, lin, line, mix, oval, placed, some, spot, times } from './stage';
import { boot, print, snowfield, stand, standing } from './things';

/** The photographs of issues four to seven. */

/** 4: lamps on the snow at night, and what somebody left in it. */
const tracks = (hall: boolean, searching: boolean) => ({ c, soft }: Stage): void => {
  box(c, lin(c, 0, 0, 0, 260, [0, g(0.03)], [1, g(0.12)]), 0, 0, 1200, 800);
  soft(6, (s) => {
    if (hall) {
      box(s, g(0.13), 300, 20, 600, 220);
      box(s, g(0.95), 540, 84, 128, 156);
      box(s, g(0.2), 600, 84, 8, 156);
      for (const x of [380, 760]) box(s, g(0.5), x, 80, 76, 60);
    } else {
      box(s, g(0.16), 0, 176, 1200, 18);
      times(30, (i) => box(s, g(0.15), i * 42, 176, 7, 66));
      stand(s, 604, 150, 96, 92, 0.9);
      for (const x of [330, 880]) {
        box(s, g(0.2), x - 4, 40, 8, 200);
        spot(s, g, 1, 0.9, x, 44, 50, 50);
      }
    }
    spot(s, g, 1, 0.55, 604, 170, 260, 150);
  });
  snowfield(c, 236, { lit: 0.8, low: 0.24, from: -1, seed: 30, rough: 1.5 });
  c.fillStyle = lin(c, 0, 236, 0, 800, [0, g(0, 0.3)], [1, g(0, 0.62)]);
  c.fillRect(0, 236, 1200, 564);
  // Two lamps are held on the trail.
  spot(c, g, 1, 0.85, 640, 660, 520, 190);
  spot(c, g, 1, 0.6, 560, 420, 330, 100);
  if (hall) fill(c, g(1, 0.22), 'M540 240H668L860 520H420Z');
  // Every one a right foot, hopping.
  times(9, (j) => {
    const i = 8 - j;
    const k = 1 / (1 + i * 0.52);
    const y = 250 + 452 * k ** 1.15;
    print(c, 606 + Math.sin(i * 0.8) * 62 * k + (1 - k) * -4, y, 250 * k, 0.5, { deep: 0.06, edge: 0.95, turn: Math.cos(i * 0.8) * 0.12 });
  });
  const crowd: [number, number, number, number][] = searching ? [[118, 560, 470, 3], [252, 470, 360, 8], [348, 400, 270, 15], [430, 352, 214, 22]] : [[86, 560, 480, 3], [196, 486, 390, 24], [296, 420, 300, 15], [372, 372, 240, 8], [428, 344, 204, 22]];
  soft(2.4, (s) => {
    for (const [x, y, h, k] of crowd.toReversed()) {
      spot(s, g, 0, 0.7, x + h * 0.1, y, h * 0.24, h * 0.05);
      person(s, x, y, h, { k, dark: 0.02, light: 0.3, from: 1, rim: 0.8, bow: 0.8, arms: k === 8 ? 'phone' : 'down' });
    }
    if (!searching)
      for (const [x, y, h, k] of [[780, 350, 214, 5], [842, 390, 262, 31], [930, 446, 330, 11], [1050, 520, 420, 17]] as const) person(s, x, y, h, { k, dark: 0.02, light: 0.3, from: -1, rim: 0.8, bow: 0.8, arms: k === 31 ? 'phone' : 'down' });
  });
  if (searching) {
    // What the search brought in instead.
    for (const [x, y, size] of [[880, 440, 128], [1040, 506, 166], [930, 650, 232]] as const) {
      standing(c, x, y, size, 0.8, -0.5);
      boot(c, x, y, size, { side: 'left', from: -1, paint: (v, a) => g(v * 0.9, a) });
    }
  }
  soft(8, (s) => person(s, searching ? 1210 : 1130, searching ? 1330 : 1230, 960, { k: 40, dark: 0.015, light: 0.12, from: -1, rim: 0.7, hat: 'hood' }));
};

/** 5: ten of them, in a row that goes away over the field. */
const row = (fence: boolean) => ({ c, soft }: Stage): void => {
  box(c, lin(c, 0, 0, 0, 330, [0, g(0.66)], [1, g(0.98)]), 0, 0, 1200, 800);
  soft(8, (s) => {
    spot(s, g, 1, 0.9, 1010, 130, 420, 260);
    hills(s, 330, 0.3, 150);
    // A nearer one, dark, behind the far end of the row.
    fill(s, lin(s, 0, 120, 0, 380, [0, g(0.2)], [1, g(0.34)]), 'M660 380Q760 250 880 176T1080 130 1260 190V380Z');
  });
  snowfield(c, 352, { lit: 0.99, low: 0.66, from: 1, seed: 80, rough: 0.7 });
  soft(3, (s) => {
    // The stubble of the rice, under the snow in lines.
    times(12, (i) => {
      const y = 372 + i * i * 3.1;
      times(30, (j) => line(s, g(0.42, 0.7), 1 + i * 0.35, `M${j * 44 + mix(i + j) * 20 - (i % 2) * 20} ${y}v${-3 - i * 0.9}`));
    });
  });
  const at = (i: number) => {
    const k = 1 / (1 + i * 0.235);
    return { x: 1420 - 1250 * k, y: 356 + 398 * k, h: 660 * k };
  };
  times(10, (j) => {
    const i = 9 - j;
    const { x, y, h } = at(i);
    soft(i === 0 ? 2.4 : i > 6 ? 1.3 : 0, (s) => {
      longShadow(s, x, y, h, -h * 0.55, h * 0.13, 0.42);
      if (i === 6) farmer(s, x, y, h * 0.97, 0);
      else scarecrow(s, x, y, h, { k: i * 3 + 1, from: 1, dark: 0.08, light: 0.66, wind: 0.3 });
    });
  });
  if (fence) {
    soft(3, (s) => {
      times(9, (i) => {
        const x = 40 + i * 150;
        fill(s, lin(s, x, 0, x + 30, 0, [0, g(0.2)], [1, g(0.44)]), `M${x} 800V${652 + mix(i) * 18}L${x + 15} ${634 + mix(i) * 18}L${x + 30} ${652 + mix(i) * 18}V800Z`);
      });
      line(s, g(0.3), 24, 'M-20 706L560 700');
      line(s, g(0.24), 7, 'M560 700Q700 760 820 706T1120 700 1240 730');
    });
  } else {
    // Those who came after the footprints, and stand still now.
    soft(7, (s) => {
      person(s, 1086, 1180, 760, { k: 13, dark: 0.03, light: 0.3, from: 1, rim: 0.6, hat: 'knit' });
      person(s, 926, 1230, 700, { k: 46, dark: 0.03, light: 0.24, from: 1, rim: 0.5, hat: 'none' });
    });
  }
};
/** He stands like the others. `strain` 1: he cannot any longer. */
function farmer(c: Ctx, x: number, y: number, h: number, strain: number): void {
  person(c, x, y, h, { k: 6, from: 1, dark: 0.1, light: 0.62, arms: 'wide', hat: 'straw', face: true, bow: strain });
  boot(c, x + h * 0.045, y + h * 0.012, h * 0.2, { from: 1 });
  // One small white cloud before the dark hill.
  spot(c, g, 1, 1, x + h * 0.14, y - h * 0.95, h * 0.085, h * 0.065);
  spot(c, g, 1, 0.95, x + h * 0.22, y - h * 1.02, h * 0.1, h * 0.075);
}

/** 6: the seventh, close. */
function sneeze({ c, soft }: Stage): void {
  box(c, lin(c, 0, 0, 0, 480, [0, g(0.4)], [1, g(0.66)]), 0, 0, 1200, 800);
  soft(12, (s) => {
    hills(s, 470, 0.16, 250, 5);
    snowfield(s, 500, { lit: 0.98, low: 0.7, seed: 4 });
  });
  soft(6.5, (s) => {
    scarecrow(s, 120, 742, 640, { k: 4, from: 1, dark: 0.1, light: 0.6 });
    scarecrow(s, 1090, 752, 660, { k: 9, from: 1, dark: 0.1, light: 0.6 });
    scarecrow(s, 330, 650, 420, { k: 10, from: 1, dark: 0.16, light: 0.64 });
    scarecrow(s, 900, 650, 420, { k: 1, from: 1, dark: 0.16, light: 0.64 });
  });
  // His hat has gone up by itself.
  placed(c, 452, 96, 1, 1, -0.5, () => {
    fill(c, lin(c, -150, 0, 150, 0, [0, g(0.34)], [1, g(0.86)]), 'M-160 26Q0 -30 160 26Q0 62 -160 26Z');
    fill(c, lin(c, -70, 0, 70, 0, [0, g(0.3)], [1, g(0.8)]), 'M-66 14Q-60 -72 0 -74Q60 -72 66 14Q0 34 -66 14Z');
    line(c, g(0.16), 11, 'M-66 6Q0 28 66 6');
    times(12, (i) => line(c, g(0.3, 0.6), 2, `M${-130 + i * 24} ${22 - Math.abs(i - 5.5)}l6 14`));
  });
  // The padded jacket, both arms still out.
  const jacket = new Path2D('M-20 402Q200 372 452 392Q520 350 600 352Q680 350 748 392Q1000 372 1220 402V540Q1000 548 800 580L822 820H378L400 580Q200 548 -20 540Z');
  fill(c, lin(c, 0, 360, 260, 900, [0, g(0.42)], [0.45, g(0.24)], [1, g(0.08)]), jacket);
  c.save();
  c.clip(jacket);
  times(11, (i) => {
    const x = -10 + i * 122;
    line(c, g(0.05, 0.75), 9, `M${x} 380Q${x + 16} 470 ${x + 6} 560`);
    line(c, g(0.6, 0.5), 7, `M${x + 14} 392Q${x + 34} 440 ${x + 28} 500`);
  });
  line(c, g(0.05, 0.8), 8, 'M600 440V820M410 600Q500 612 598 606M790 600Q700 612 602 606M394 700Q500 716 598 708M806 700Q700 716 602 708');
  line(c, g(0.72, 0.8), 12, 'M0 408Q230 380 440 402M760 402Q980 382 1200 410');
  c.restore();
  // The towel round his neck.
  fill(c, lin(c, 470, 0, 730, 0, [0, g(0.6)], [0.6, g(0.98)], [1, g(0.86)]), 'M486 372Q600 452 716 368L742 414Q690 470 632 476L648 640H586L590 480Q512 474 462 416Z');
  line(c, g(0.5, 0.8), 5, 'M500 400Q600 466 704 396M612 490L616 620');
  // The head thrown aside, eyes shut, all mouth; the light is behind what comes out of it.
  soft(4, (l) => {
    fill(l, g(0.16), 'M520 250Q506 380 560 420H650Q640 350 660 320Z');
  });
  placed(c, 604, 258, 1.06, 1.06, 0.16, () => {
    const face = new Path2D('M-70 158C-86 120 -122 84 -128 20C-138 -60 -112 -140 -30 -160C30 -174 84 -150 102 -100C108 -84 110 -74 104 -60C100 -50 102 -44 110 -34C126 -14 146 -2 148 8C150 18 134 22 122 24C130 32 132 40 122 44C104 48 78 46 66 60C64 82 84 92 104 96C114 100 112 112 104 116C108 130 98 146 78 150C50 156 34 150 14 172Z');
    fill(c, lin(c, -130, 0, 140, -10, [0, g(0.2)], [0.45, g(0.48)], [0.75, g(0.74)], [1, g(0.86)]), face);
    c.save();
    c.clip(face);
    // Under the cheekbone, the jaw, the temple.
    spot(c, g, 0.05, 0.55, 16, 82, 64, 40);
    spot(c, g, 0.05, 0.5, 66, -44, 40, 22);
    spot(c, g, 0.9, 0.35, 74, -4, 40, 30);
    // The eye is a fold; the forehead helps.
    line(c, g(0.05), 5, 'M54 -34Q76 -22 98 -34');
    line(c, g(0.08, 0.8), 3, 'M36 -44L52 -36M34 -30L52 -31M38 -16L54 -26M100 -52L88 -42');
    line(c, g(0.08), 9, 'M58 -62Q80 -56 100 -68');
    line(c, g(0.15, 0.7), 3, 'M66 -94Q86 -92 98 -98M64 -108Q82 -108 92 -112M104 22Q84 30 72 50');
    oval(c, g(0.04), 124, 18, 7, 4, 0.3);
    // Two days without a razor.
    times(150, (i) => oval(c, g(0.04, 0.6), some(i, -6, 104), some(i + 200, 66, 150), 1.7));
    // Hair, cut at home, and the ear in it.
    fill(c, lin(c, -130, -100, 90, -120, [0, g(0.1)], [0.6, g(0.26)], [1, g(0.5)]), 'M-134 34C-146 -70 -110 -176 -14 -178C58 -180 100 -154 104 -108C82 -128 56 -124 40 -106C30 -92 22 -70 6 -58C-10 -52 -34 -50 -44 -38C-52 -20 -54 6 -64 26C-84 40 -112 46 -134 34Z');
    times(26, (i) => line(c, g(0.6, 0.3), 2.4, `M${some(i, -116, 60)} ${some(i + 40, -160, -60)}q14 -6 24 6`));
    fill(c, lin(c, -46, 0, 6, 0, [0, g(0.26)], [1, g(0.5)]), 'M-34 -36C-10 -48 8 -26 2 0C-2 22 -14 34 -26 28C-36 20 -34 6 -42 -8C-46 -22 -44 -32 -34 -36Z');
    line(c, g(0.06), 5, 'M-28 -24Q-8 -28 -10 -4Q-14 8 -22 10');
    line(c, g(1, 0.9), 6, face);
    c.restore();
    // Inside the mouth.
    fill(c, g(0.02), 'M122 44C104 48 78 46 66 60C64 82 84 92 104 96C88 80 92 62 122 44Z');
    fill(c, g(0.95), 'M118 45L112 58Q96 58 82 60L86 50Q104 50 118 45Z');
  });
  // And out it goes.
  soft(5, (s) => {
    spot(s, g, 1, 1, 812, 378, 110, 50);
    spot(s, g, 1, 0.9, 910, 410, 170, 96);
    spot(s, g, 1, 0.75, 1070, 460, 210, 130);
  });
  times(150, (i) => {
    const t = mix(i) ** 0.7;
    const a = 0.3 + (mix(i + 300) - 0.5) * 0.74;
    const r = 60 + t * 560;
    oval(c, g(mix(i + 9) < 0.35 ? 0.3 : 1), 716 + Math.cos(a) * r, 330 + Math.sin(a) * r, some(i + 50, 1.6, 5.5));
  });
  // The pencil and the notebook of this paper.
  soft(7, (s) => {
    placed(s, 210, 770, 1, 1, -0.22, () => {
      box(s, g(0.93), -190, -120, 300, 260);
      times(5, (i) => box(s, g(0.6), -160, -86 + i * 34, 190 + mix(i) * 50, 7));
    });
    glove(s, 60, 800, 260, 0.3, 0.12, -1);
  });
}
/** 6, the other way: nine poles, and one who had to take his boot off. */
function sock({ c, soft }: Stage): void {
  box(c, lin(c, 0, 0, 0, 420, [0, g(0.7)], [1, g(0.96)]), 0, 0, 1200, 800);
  soft(14, (s) => hills(s, 330, 0.42, 130, 9));
  snowfield(c, 360, { lit: 0.99, low: 0.68, from: 1, seed: 120, rough: 0.8 });
  const pole = (s: Ctx, x: number, foot: number, w: number) => {
    longShadow(s, x, foot, w * 9, -w * 9, w * 2.2, 0.4);
    // The jacket hangs into the picture from above.
    box(s, lin(s, x - w / 2, 0, x + w / 2, 0, [0, g(0.2)], [1, g(0.6)]), x - w / 2, -10, w, foot + 10);
    fill(s, lin(s, x - w * 4, 0, x + w * 4, 0, [0, g(0.1)], [1, g(some(x, 0.3, 0.6))]), `M${x - w * 4.6} -10L${x - w * 4.2} ${foot * 0.22}L${x - w * 2} ${foot * 0.17}L${x} ${foot * 0.24}L${x + w * 2.4} ${foot * 0.18}L${x + w * 4.4} ${foot * 0.23}L${x + w * 4.6} -10Z`);
    spot(s, g, 0.98, 1, x, foot, w * 2.2, w * 0.6);
  };
  soft(3.5, (s) => {
    for (const [x, foot, w] of [[1130, 470, 15], [1010, 492, 17], [120, 560, 24], [330, 560, 24], [540, 560, 24]] as const) pole(s, x, foot, w);
    for (const x of [120, 330, 540]) boot(s, x + 34, 640, 118, { from: 1 });
  });
  // His two legs. The left one in a sandal; the right one in a sock with a hole.
  const leg = (x: number, w: number, foot: number) => {
    const p = new Path2D(`M${x - w} -10H${x + w}L${x + w * 0.86} ${foot * 0.52}Q${x + w * 0.9} ${foot * 0.7} ${x + w * 0.74} ${foot}H${x - w * 0.72}Q${x - w * 0.94} ${foot * 0.7} ${x - w * 0.86} ${foot * 0.52}Z`);
    fill(c, lin(c, x - w, 0, x + w, 0, [0, g(0.07)], [0.5, g(0.22)], [1, g(0.5)]), p);
    line(c, g(0.03, 0.8), 6, `M${x - w * 0.6} ${foot * 0.5}Q${x} ${foot * 0.56} ${x + w * 0.7} ${foot * 0.48}M${x - w * 0.5} ${foot * 0.58}Q${x} ${foot * 0.62} ${x + w * 0.5} ${foot * 0.55}M${x - w * 0.5} ${foot * 0.93}Q${x} ${foot * 0.97} ${x + w * 0.6} ${foot * 0.92}`);
  };
  longShadow(c, 790, 640, 300, -330, 70, 0.42);
  leg(742, 62, 590);
  leg(868, 62, 560);
  fill(c, lin(c, 690, 0, 800, 0, [0, g(0.4)], [1, g(0.8)]), 'M700 586H786L800 640Q800 668 750 672Q690 670 690 640Z');
  line(c, g(0.08), 26, 'M696 668H806');
  line(c, g(0.1), 15, 'M694 628Q746 602 802 628');
  // The sock, held off the snow.
  fill(c, lin(c, 830, 0, 960, 0, [0, g(0.2)], [0.6, g(0.46)], [1, g(0.4)]), 'M826 552H912Q914 600 930 616Q980 640 984 662Q980 686 930 682Q858 676 834 640Q824 610 826 552Z');
  line(c, g(0.95), 9, 'M828 570H912M829 594H914M832 618H926M842 642Q900 632 950 632');
  // The big toe has found its way out.
  oval(c, lin(c, 0, 640, 0, 676, [0, g(0.96)], [1, g(0.6)]), 976, 658, 19, 16);
  line(c, g(0.3), 3.5, 'M966 648q10 -8 21 1');
  spot(c, g, 0, 0.55, 912, 712, 100, 16);
  // And the boot, set down neatly.
  standing(c, 560, 742, 300, 0.7, -0.6);
  boot(c, 560, 742, 300, { from: 1 });
  soft(6, (s) => glove(s, 1240, 300, 300, 0.1, 0.12));
}

/** 7: the foot it belongs to. */
function given({ c, soft }: Stage): void {
  box(c, lin(c, 0, 0, 0, 420, [0, g(0.7)], [1, g(0.94)]), 0, 0, 1200, 800);
  soft(12, (s) => hills(s, 300, 0.45, 130, 21));
  snowfield(c, 390, { lit: 0.97, low: 0.66, from: -1, seed: 160, rough: 0.8 });
  soft(6, (s) => {
    times(13, (i) => {
      const x = 30 + i * 96 + mix(i) * 30;
      if (x > 440 && x < 790) return;
      person(s, x, 480 + mix(i + 4) * 26, 470 + mix(i + 7) * 60, { k: i * 7 + 2, face: true, dark: 0.12, light: 0.56, from: -1, bow: 0.4 });
    });
  });
  // The mayor has a sheet of paper, and a microphone.
  soft(4.5, (s) => {
    person(s, 182, 860, 900, { k: 27, dark: 0.03, light: 0.34, from: 1, rim: 0.6, hat: 'brim' });
    line(s, g(0.1), 9, 'M392 800V330L352 292');
    oval(s, g(0.16), 344, 284, 21, 27, -0.7);
    fill(s, g(0.95), 'M282 404L366 378L392 470L306 498Z');
  });
  // The leg of number seven: a pole, a trouser end tied with string, and the boot going on.
  const x = 640;
  box(c, lin(c, x - 20, 0, x + 20, 0, [0, g(0.98)], [0.6, g(0.8)], [1, g(0.4)]), x - 19, -10, 38, 480);
  fill(c, lin(c, x - 130, 0, x + 140, 0, [0, g(0.7)], [0.5, g(0.46)], [1, g(0.24)]), `M${x - 150} -10H${x + 150}L${x + 128} 150L${x + 84} 128L${x + 50} 172L${x + 6} 140L${x - 40} 176L${x - 84} 136L${x - 134} 162Z`);
  times(7, (i) => line(c, g(0.16, 0.7), 5, `M${x - 140 + i * 44} -10L${x - 124 + i * 38} 170`));
  line(c, g(0.16, 0.7), 5, `M${x - 150} 34H${x + 150}M${x - 146} 84H${x + 146}M${x - 90} 0L${x - 78} 130M${x - 10} 0L${x - 2} 140M${x + 70} 0L${x + 62} 130`);
  times(9, (i) => line(c, g(i % 2 ? 0.95 : 0.3), 4, `M${x + some(i, -30, 30)} 160l${some(i + 9, -40, 40)} ${some(i + 20, 40, 80)}`));
  standing(c, x, 748, 420, 0.7, 0.5);
  boot(c, x, 748, 420, { from: -1 });
  glove(c, 850, 500, 250, 0.04, 0.24);
  glove(c, 500, 640, 240, 0.3, 0.24, -1);
}
/** 7, the other way: in the shoe shop. */
function shop({ c, soft }: Stage): void {
  box(c, lin(c, 0, 0, 1200, 0, [0, g(0.5)], [1, g(0.26)]), 0, 0, 1200, 800);
  soft(7, (s) => {
    // The upper shelf has nothing left but its tags; the lower one is full, and every one points the same way.
    for (const [y, full] of [[196, false], [430, true]] as const) {
      box(s, g(0.1), 0, y - 190, 1200, 190);
      box(s, g(0.6), 0, y, 1200, 20);
      times(11, (i) => {
        const x = 66 + i * 116;
        if (full) boot(s, x, y, 148, { side: 'left', from: -1, lit: 0.9 });
        fill(s, g(0.95), `M${x - 26} ${y + 6}h46v28h-46z`);
      });
    }
  });
  soft(4, (s) => {
    person(s, 930, 960, 880, { k: 37, face: true, hat: 'cap', dark: 0.1, light: 0.62, from: -1 });
    fill(s, g(0.86), 'M858 330L1002 330L1020 700H842Z');
    line(s, g(0.7), 14, 'M866 336L896 236M994 336L964 236');
  });
  // The counter, and the pair on it.
  box(c, lin(c, 0, 560, 0, 800, [0, g(0.86)], [0.2, g(0.62)], [1, g(0.24)]), 0, 566, 1200, 240);
  box(c, g(0.95), 0, 558, 1200, 12);
  times(9, (i) => line(c, g(0.4, 0.5), 3, `M0 ${594 + i * 24}Q600 ${586 + i * 24 + mix(i) * 14} 1200 ${598 + i * 24}`));
  standing(c, 520, 676, 300, 0.6, 0.3);
  boot(c, 520, 676, 300, { side: 'left', from: -1, lit: 0.95 });
  standing(c, 616, 706, 330, 0.7, 0.3);
  boot(c, 616, 706, 330, { from: -1 });
  // His money, counted out.
  for (const [i, [x, y]] of ([[900, 736], [946, 742], [922, 718], [870, 752]] as const).entries()) {
    oval(c, g(0.25), x + 3, y + 7, 25, 9);
    oval(c, lin(c, x - 24, 0, x + 24, 0, [0, g(0.98)], [1, g(0.55)]), x, y, 24, 8.500);
    oval(c, g(i % 2 ? 0.4 : 0.66), x, y, 14, 4.500);
  }
  glove(c, 1140, 700, 230, -0.12, 0.62);
  soft(9, (s) => person(s, 20, 1250, 1130, { k: 6, dark: 0.02, light: 0.2, from: 1, rim: 0.6, hat: 'straw' }));
}

export const four = (q: Picks) => tracks(q[0] === 'a', q[2] === 'a');
export const five = (q: Picks) => row(q[3] === 'b');
export const six = (q: Picks) => (q[4] === 'a' ? sneeze : sock);
export const seven = (q: Picks) => (q[5] === 'a' ? given : shop);
