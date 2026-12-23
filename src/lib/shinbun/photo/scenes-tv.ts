import type { PicId } from '../../bangumi';
import { glove } from './field';
import type { Photo } from './hang';
import { person } from './people';
import { type Ctx, type Stage, box, fill, g, lin, line, mix, oval, placed, rad, some, spot, times } from './stage';
import { flakes, snowfield } from './things';

/** The photographs of the programme page (/bangumi/), in black ink only: there the yellow is the reader's highlighter. */

/** Roofs of the town against the sky, from the left edge to the right. */
function roofs(c: Ctx, y: number, v: number, seed: number): void {
  let x = -40;
  for (let i = 0; x < 1240; i++) {
    const w = some(i + seed, 90, 230);
    const h = some(i + seed + 30, 40, 130);
    fill(c, g(v), i % 3 === 1 ? `M${x} 810V${y - h}H${x + w}V810Z` : `M${x - 12} ${y - h + 34}L${x + w / 2} ${y - h - 26}L${x + w + 12} ${y - h + 34}V810H${x}Z`);
    if (i % 3 === 0) box(c, g(v), x + w * 0.7, y - h - 40, 16, 60);
    if (i % 4 === 2) line(c, g(v), 4, `M${x + 30} ${y - h}v-86m-24 14h48m-40 16h32`);
    if (mix(i + seed + 60) < 0.6) box(c, g(0.95), x + w * 0.3, y - h + 62, 20, 26);
    x += w + some(i + seed + 90, -6, 24);
  }
}

function moon({ c, soft }: Stage): void {
  box(c, lin(c, 0, 0, 0, 800, [0, g(0.05)], [1, g(0.3)]), 0, 0, 1200, 800);
  const [x, y, r] = [610, 330, 262];
  soft(8, (s) => spot(s, g, 1, 0.5, x, y, r * 2.1, r * 2.1));
  oval(c, rad(c, x - 60, y - 60, r * 0.2, r * 1.15, [0, g(1)], [0.8, g(0.95)], [1, g(0.78)]), x, y, r);
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.clip();
  // The seas one sees with the naked eye, where they are when it has just come up.
  for (const [dx, dy, rx, ry] of [[-0.42, -0.3, 0.3, 0.34], [-0.2, -0.5, 0.26, 0.17], [-0.62, 0.08, 0.24, 0.4], [-0.38, 0.42, 0.24, 0.17], [0.16, -0.4, 0.2, 0.18], [0.3, -0.12, 0.23, 0.19], [0.52, 0.1, 0.15, 0.2], [0.34, 0.24, 0.12, 0.14], [0.72, -0.24, 0.1, 0.13]] as const) {
    spot(c, g, 0.4, 0.62, x + dx * r, y + dy * r, rx * r * 1.35, ry * r * 1.35);
    spot(c, g, 0.36, 0.45, x + (dx + 0.05) * r, y + (dy + 0.04) * r, rx * r * 0.8, ry * r * 0.8);
  }
  for (const [dx, dy, d] of [[-0.1, 0.72, 0.07], [-0.26, -0.02, 0.05], [0.1, 0.5, 0.04], [0.46, 0.56, 0.035]] as const) spot(c, g, 1, 1, x + dx * r, y + dy * r, d * r * 1.9);
  c.restore();
  soft(6, (s) => times(6, (i) => spot(s, g, 0.2, 0.55, mix(i) * 1200, 190 + i * 74, 330, 17)));
  soft(2, (s) => roofs(s, 660, 0.035, 5));
  soft(4, (s) => {
    person(s, 330, 1090, 640, { k: 21, dark: 0.02, light: 0.2, from: 1, rim: 0.85, hat: 'knit' });
    person(s, 452, 1060, 500, { k: 8, dark: 0.02, light: 0.2, from: 1, rim: 0.85, hat: 'bun' });
  });
}

function bell({ c, soft }: Stage): void {
  box(c, lin(c, 0, 0, 1200, 0, [0, g(0.4)], [0.5, g(0.32)], [1, g(0.12)]), 0, 0, 1200, 800);
  soft(6, (s) => {
    // Lit snow outside, so that the bell stands before something.
    spot(s, g, 1, 0.75, 220, 420, 460, 460);
    spot(s, g, 1, 0.45, 1010, 170, 360, 330);
    // The posts of the tower, and its beams.
    for (const px of [40, 1080]) box(s, lin(s, px, 0, px + 90, 0, [0, g(0.34)], [1, g(0.04)]), px, 0, 90, 800);
    box(s, lin(s, 0, 0, 0, 90, [0, g(0.05)], [1, g(0.3)]), 0, 20, 1200, 64);
  });
  soft(2, (s) => flakes(s, 50, 620, 3, 11));
  // Cast bronze: light from the right, bands, and the row of bosses.
  const [x, top] = [440, 100];
  const body = new Path2D(`M${x - 150} ${top + 60}Q${x} ${top - 36} ${x + 150} ${top + 60}C${x + 186} ${top + 230} ${x + 180} ${top + 440} ${x + 226} ${top + 600}H${x - 226}C${x - 180} ${top + 440} ${x - 186} ${top + 230} ${x - 150} ${top + 60}Z`);
  line(c, g(0.2), 26, `M${x - 26} ${top + 24}Q${x} ${top - 60} ${x + 26} ${top + 24}`);
  fill(c, lin(c, x - 220, 0, x + 220, 0, [0, g(0.05)], [0.35, g(0.12)], [0.66, g(0.42)], [0.8, g(0.82)], [0.92, g(0.4)], [1, g(0.2)]), body);
  c.save();
  c.clip(body);
  for (const [dy, w] of [[70, 7], [90, 4], [236, 9], [254, 4], [430, 9], [448, 4], [560, 14]] as const) {
    line(c, g(0.03, 0.8), w, `M${x - 260} ${top + dy}Q${x} ${top + dy + 34} ${x + 260} ${top + dy}`);
    line(c, g(0.9, 0.35), w * 0.5, `M${x + 60} ${top + dy + 34}Q${x + 160} ${top + dy + 24} ${x + 260} ${top + dy + 8}`);
  }
  for (const m of [-0.62, 0, 0.62]) line(c, g(0.03, 0.7), 8, `M${x + m * 140} ${top + 60}L${x + m * 190} ${top + 440}`);
  times(24, (i) => {
    const [u, v] = [(i % 8) - 3.5, Math.floor(i / 8)];
    const bx = x + u * 40 + Math.sign(u) * 6;
    oval(c, g(0.03, 0.7), bx + 3, top + 134 + v * 34, 11, 11);
    oval(c, g(u > 0 ? 0.75 : 0.26), bx, top + 130 + v * 34, 8, 8);
  });
  // The place that has been struck for three hundred years.
  oval(c, g(0.62), x + 92, top + 474, 44, 40);
  oval(c, g(0.95), x + 104, top + 468, 22, 20);
  c.restore();
  // The beam that strikes it, on its two ropes.
  for (const rx of [716, 1000]) line(c, g(0.6), 9, `M${rx + 30} -10L${rx} 560`);
  fill(c, lin(c, 0, 530, 0, 620, [0, g(0.86)], [0.4, g(0.55)], [1, g(0.14)]), 'M600 532H1240V620H600Z');
  oval(c, lin(c, 580, 0, 620, 0, [0, g(0.94)], [1, g(0.6)]), 600, 576, 17, 44);
  line(c, g(0.2, 0.7), 3, 'M640 556H1200M700 584H1160');
  line(c, g(0.8), 12, 'M880 610Q868 700 842 760');
  soft(3, (s) => {
    person(s, 980, 1200, 900, { k: 14, dark: 0.02, light: 0.26, from: -1, rim: 0.7, hat: 'knit' });
  });
}

function sunrise({ c, soft }: Stage): void {
  const sea = 470;
  box(c, lin(c, 0, 0, 0, sea, [0, g(0.12)], [0.6, g(0.36)], [1, g(0.62)]), 0, 0, 1200, 800);
  soft(9, (s) => {
    spot(s, g, 1, 0.32, 620, sea, 620, 360);
    times(8, (i) => {
      spot(s, g, 0.2, 0.5, mix(i + 2) * 1200, 60 + i * 38, 380, 13);
      spot(s, g, 1, 0.5, mix(i + 2) * 1200, 72 + i * 38, 330, 7);
    });
  });
  // The first of it is out.
  c.save();
  c.beginPath();
  c.rect(0, 0, 1200, sea);
  c.clip();
  oval(c, g(1), 620, sea + 40, 150);
  c.restore();
  box(c, lin(c, 0, sea, 0, 800, [0, g(0.3)], [1, g(0.07)]), 0, sea, 1200, 330);
  times(150, (i) => {
    const t = mix(i) ** 1.4;
    const y = sea + 3 + t * 300;
    const near = Math.exp(-(((mix(i + 300) - 0.5) * 2.2) ** 2));
    const x = 620 + (mix(i + 300) - 0.5) * (240 + t * 760);
    line(c, g(1, 0.4 + near * 0.6), 1.5 + t * 6, `M${x} ${y}h${20 + t * 80}`);
  });
  times(60, (i) => line(c, g(0.02, 0.6), 1.5 + (i / 60) * 6, `M${mix(i + 900) * 1200} ${sea + 8 + (i / 60) ** 1.4 * 310}h${50 + mix(i) * 120}`));
  // The islands it passes on its way.
  soft(2, (s) => fill(s, g(0.16), `M150 ${sea + 1}Q210 ${sea - 46} 270 ${sea - 20}T390 ${sea + 1}ZM930 ${sea + 1}Q970 ${sea - 24} 1010 ${sea - 14}T1090 ${sea + 1}Z`));
  soft(3, (s) => {
    for (const [x, h, k] of [[236, 470, 21], [346, 330, 40], [452, 500, 8]] as const) person(s, x, 1010, h, { k, dark: 0.02, light: 0.14, from: 1, rim: 0.9, arms: k === 8 ? 'up' : 'down' });
  });
}

function bank({ c, soft }: Stage): void {
  box(c, lin(c, 0, 0, 0, 800, [0, g(0.3)], [1, g(0.52)]), 0, 0, 1200, 800);
  soft(9, (s) => {
    times(5, (i) => box(s, g(i % 2 ? 0.62 : 0.86), 60 + i * 230, 40, 190, 230));
    person(s, 860, 860, 760, { k: 12, face: true, hat: 'none', dark: 0.1, light: 0.6, from: -1 });
  });
  box(c, lin(c, 0, 440, 0, 800, [0, g(0.88)], [1, g(0.5)]), 0, 440, 1200, 370);
  box(c, g(0.98), 0, 430, 1200, 14);
  // New notes, fanned out; no country's in particular.
  times(6, (i) =>
    placed(c, 640, 860, 1, 1, -0.62 + i * 0.17, () => {
      fill(c, g(0.05, 0.4), 'M-94 -446H108V-6H-94Z');
      fill(c, lin(c, -100, -450, 100, 0, [0, g(1)], [1, g(0.76)]), 'M-100 -454H100V-10H-100Z');
      line(c, g(0.42), 5, 'M-84 -438H84V-26H-84Z');
      oval(c, g(0.66), 0, -300, 56, 72);
      oval(c, g(0.9), 0, -300, 42, 58);
      times(9, (j) => line(c, g(0.5, 0.7), 2.5, `M-70 ${-200 + j * 9}H70`));
    }),
  );
  // Small envelopes wait beside them.
  for (const [x, y, t] of [[214, 640, -0.2], [320, 690, 0.1]] as const)
    placed(c, x, y, 1, 1, t, () => {
      fill(c, g(0, 0.4), 'M-78 -118H84V126H-78Z');
      fill(c, lin(c, -80, 0, 80, 0, [0, g(1)], [1, g(0.84)]), 'M-84 -124H78V120H-84Z');
      line(c, g(0.55), 4, 'M-84 -76H78');
      oval(c, g(0.12), -3, 14, 34, 34);
      oval(c, g(0.96), -3, 14, 20, 20);
    });
  glove(c, 880, 742, 330, -0.1, 0.42);
}

/** A shoe from the side, one unit long, its heel at (0, 0). */
function shoe(c: Ctx, x: number, y: number, len: number, kind: number, v: number): void {
  spot(c, g, 0, 0.6, x + len * 0.5, y + len * 0.02, len * 0.66, len * 0.08);
  placed(c, x, y, len, len, 0, () => {
    const side = lin(c, 0, -0.5, 0.6, 0, [0, g(Math.min(1, v * 1.7 + 0.1))], [0.5, g(v)], [1, g(v * 0.5)]);
    if (kind === 3) {
      // A slipper.
      fill(c, g(v * 0.4), 'M0.02 -0.07H1Q1.03 0 0.98 0H0.02Q-0.02 -0.04 0.02 -0.07Z');
      fill(c, side, 'M0.36 -0.07Q0.42 -0.3 0.66 -0.29Q0.96 -0.24 1 -0.07Z');
      return;
    }
    const high = kind === 1 ? 0.62 : kind === 2 ? 0.44 : 0.36;
    const shape = new Path2D(`M0.02 -0.08Q-0.03 -0.24 0.04 -${high}Q0.2 -${high + 0.05} 0.36 -${high - 0.01}Q0.42 -0.27 0.7 -0.25Q0.98 -0.22 1 -0.08Z`);
    fill(c, side, shape);
    line(c, g(v * 0.3), 0.018, `M0.03 -${high * 0.62}Q0.2 -${high * 0.5} 0.44 -0.26M0.72 -0.24Q0.66 -0.15 0.7 -0.08`);
    if (kind < 3) times(3, (i) => line(c, g(Math.min(1, v + 0.55)), 0.02, `M${0.34 + i * 0.075} ${-high * 0.86 + i * 0.075}L${0.43 + i * 0.075} ${-high * 0.86 + i * 0.075 - 0.05}`));
    fill(c, g(v * 0.35), kind === 1 ? 'M-0.01 -0.085H1.01V0H0.4L0.36 -0.03H0.3L0.27 0H0Z' : 'M-0.01 -0.085H1.02V-0.01Q1 0 0.97 0H0Z');
    line(c, g(1, 0.5), 0.02, `M0.09 -${high * 0.86}Q0.06 -0.3 0.08 -0.16`);
  });
}
function lives({ c, soft }: Stage): void {
  // An entrance: everybody who has gone in there in one life, side by side.
  box(c, lin(c, 0, 0, 0, 800, [0, g(0.12)], [1, g(0.32)]), 0, 0, 1200, 800);
  soft(9, (s) => {
    box(s, g(1), 60, 0, 250, 420);
    for (const px of [60, 180, 300]) box(s, g(0.2), px - 6, 0, 14, 420);
    box(s, g(0.2), 60, 200, 250, 12);
    spot(s, g, 1, 0.5, 210, 260, 480, 420);
  });
  fill(c, lin(c, 0, 420, 0, 800, [0, g(0.8)], [1, g(0.62)]), 'M0 430H1200V800H0Z');
  soft(5, (s) => fill(s, g(1, 0.6), 'M60 430H310L620 800H130Z'));
  times(7, (i) => line(c, g(0.08, 0.7), 2 + i, `M0 ${438 + i * i * 9}H1200`));
  times(9, (i) => line(c, g(0.08, 0.5), 3, `M${600 + (i - 4) * 150} 430L${600 + (i - 4) * 300} 800`));
  // In two rows, read like lines, and near the middle: an upright frame keeps all of them.
  for (const [x, y, len, kind, v] of [[312, 548, 66, 0, 0.2], [402, 552, 92, 0, 0.16], [520, 558, 122, 1, 0.12], [668, 562, 150, 2, 0.2], [322, 772, 262, 1, 0.1], [622, 776, 214, 3, 0.26]] as const) {
    shoe(c, x + len * 0.1, y - len * 0.1, len * 0.96, kind, v * 0.6);
    shoe(c, x, y, len, kind, v);
  }
  // The stick has its place at the end.
  line(c, g(0.03, 0.5), 13, 'M896 774L872 330');
  line(c, lin(c, 850, 0, 890, 0, [0, g(1)], [1, g(0.7)]), 15, 'M884 770L858 324Q852 274 812 286');
}

function phone({ c, soft }: Stage): void {
  // One lamp, one telephone, and nobody in the room.
  box(c, g(0.04), 0, 0, 1200, 800);
  soft(9, (s) => {
    box(s, lin(s, 0, 0, 0, 300, [0, g(0.05)], [1, g(0.16)]), 60, 40, 260, 330);
    for (const px of [60, 190, 320]) box(s, g(0.02), px - 6, 40, 12, 330);
    spot(s, g, 1, 0.42, 700, 380, 620, 420);
  });
  fill(c, lin(c, 0, 520, 0, 800, [0, g(0.72)], [1, g(0.2)]), 'M0 540H1200V800H0Z');
  soft(6, (s) => {
    spot(s, g, 1, 0.75, 700, 610, 520, 100);
    spot(s, g, 0, 0.7, 90, 640, 330, 160);
  });
  times(6, (i) => line(c, g(0.1, 0.5), 3, `M0 ${572 + i * 40}Q600 ${566 + i * 40 + mix(i) * 14} 1200 ${574 + i * 40}`));
  // The lamp.
  line(c, lin(c, 1000, 0, 1040, 0, [0, g(0.7)], [1, g(0.15)]), 15, 'M1060 600L1010 330L900 150');
  oval(c, g(0.2), 1060, 606, 96, 22);
  fill(c, lin(c, 760, 60, 930, 190, [0, g(0.62)], [0.5, g(0.3)], [1, g(0.08)]), 'M880 78Q960 90 946 170L770 246Q720 176 880 78Z');
  oval(c, g(1), 852, 210, 96, 22, -0.4);
  // The body: a heavy black thing with a dial.
  spot(c, g, 0, 0.8, 560, 712, 330, 34);
  const body = new Path2D('M392 520Q430 430 470 420H650Q690 430 728 520Q770 600 782 690Q784 712 760 712H360Q336 712 338 690Q350 600 392 520Z');
  fill(c, lin(c, 340, 420, 780, 720, [0, g(0.05)], [0.55, g(0.1)], [1, g(0.24)]), body);
  line(c, g(0.9, 0.85), 7, 'M662 434Q700 450 738 540Q766 606 772 676');
  line(c, g(0.6, 0.5), 4, 'M420 470Q380 550 362 660');
  oval(c, g(0.5), 560, 588, 108, 92);
  oval(c, lin(c, 460, 500, 660, 680, [0, g(0.12)], [1, g(0.3)]), 560, 588, 100, 84);
  times(10, (i) => {
    const a = -1.9 - i * 0.5;
    oval(c, g(0.94), 560 + Math.cos(a) * 72, 588 + Math.sin(a) * 60, 14.5, 12);
  });
  oval(c, g(0.96), 560, 588, 33, 27);
  // The receiver lies where it belongs.
  fill(c, lin(c, 0, 350, 0, 440, [0, g(0.62)], [0.25, g(0.16)], [1, g(0.04)]), 'M330 372Q340 336 390 338Q440 340 452 366Q560 350 668 366Q680 340 730 338Q780 336 790 372Q800 420 764 440Q720 450 690 424Q560 400 430 424Q400 450 356 440Q320 420 330 372Z');
  line(c, g(1, 0.9), 6, 'M470 362Q560 350 652 362M716 348Q756 346 772 366');
  let d = 'M352 690';
  times(13, (i) => (d += `q${-14 - i} -18 ${-24} 4q-2 20 ${14} 8`));
  line(c, g(0.42), 7, d);
}

function note({ c, soft }: Stage): void {
  // The last bench of the platform, three minutes before twelve by a clock that is three minutes fast.
  box(c, lin(c, 0, 0, 0, 800, [0, g(0.05)], [1, g(0.18)]), 0, 0, 1200, 800);
  soft(7, (s) => {
    snowfield(s, 470, { lit: 0.6, low: 0.2, from: 1, seed: 12 });
    spot(s, g, 1, 0.8, 880, 190, 420, 360);
    box(s, g(0.12), 866, 330, 26, 300);
    times(5, (i) => box(s, g(0.12), 70 + i * 130, 60 + i * 8, 90, 250 - i * 10));
  });
  soft(1.6, (s) => {
    oval(s, g(0.04), 880, 190, 150);
    oval(s, g(1), 880, 190, 134);
    times(12, (i) => {
      const a = (i / 12) * Math.PI * 2;
      line(s, g(0.05), i % 3 ? 6 : 12, `M${880 + Math.sin(a) * 122} ${190 - Math.cos(a) * 122}L${880 + Math.sin(a) * 104} ${190 - Math.cos(a) * 104}`);
    });
    line(s, g(0.03), 13, 'M880 200L876 122');
    line(s, g(0.03), 8, 'M886 204L848 90');
  });
  // The bench, and the notebook somebody has left open on it.
  for (const y of [560, 640, 720]) fill(c, lin(c, 0, y, 0, y + 66, [0, g(0.66)], [1, g(0.24)]), `M-10 ${y}H1210V${y + 62}H-10Z`);
  times(14, (i) => line(c, g(0.16, 0.6), 2.5, `M${mix(i) * 900} ${574 + (i % 3) * 80 + mix(i + 5) * 36}q160 -8 ${200 + mix(i) * 260} 2`));
  spot(c, g, 0, 0.8, 560, 716, 420, 46);
  fill(c, g(0.08), 'M196 690L300 508H880L968 690Z');
  fill(c, lin(c, 220, 0, 590, 0, [0, g(1)], [0.85, g(0.9)], [1, g(0.55)]), 'M218 676L312 500Q470 474 588 508V690Q420 650 218 676Z');
  fill(c, lin(c, 588, 0, 950, 0, [0, g(0.6)], [0.16, g(0.96)], [1, g(1)]), 'M588 508Q720 474 868 500L946 676Q760 650 588 690Z');
  times(7, (i) => {
    const t = i / 7;
    line(c, g(0.36), 4, `M${318 - t * 74} ${532 + i * 20}Q440 ${512 + i * 20} ${560} ${534 + i * 21}`);
    if (i < 3) line(c, g(0.36), 4, `M${616} ${534 + i * 21}Q740 ${512 + i * 20} ${864 + t * 66} ${532 + i * 20}`);
  });
  // The rest of the page is for the one who finds it.
  placed(c, 700, 628, 1, 1, -0.16, () => {
    box(c, lin(c, 0, -9, 0, 9, [0, g(0.9)], [0.5, g(0.3)], [1, g(0.08)]), 0, -10, 250, 20);
    fill(c, g(0.85), 'M0 -10L-36 0L0 10Z');
    fill(c, g(0.04), 'M-24 -4L-38 0L-24 4Z');
  });
  soft(2, (s) => flakes(s, 46, 340, 3, 12));
}

const PHOTOS: Record<PicId, Photo> = {
  moon: { paint: moon, alt: '屋根の上に、まるい月。見上げている2人', keep: 0.2 },
  bell: { paint: bell, alt: '夜の釣鐘と、つこうとしている人', keep: 0.7 },
  sunrise: { paint: sunrise, alt: '海から太陽が出たところ。見ている3人', keep: 0.75 },
  bank: { paint: bank, alt: '窓口に、新しいお札とポチ袋', keep: 0.9 },
  lives: { paint: lives, alt: '玄関に、小さなくつから順に6足。はしに、つえが1本', keep: 1 },
  phone: { paint: phone, alt: '明かりの下に、黒い電話が1台', keep: 0.8 },
  note: { paint: note, alt: '駅のベンチに、ひらいたノートとえんぴつ。うしろに時計', keep: 0.7 },
};
export const tvPhoto = (id: PicId): Photo => PHOTOS[id];
