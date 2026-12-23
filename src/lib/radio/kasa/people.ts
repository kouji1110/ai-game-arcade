/**
 * Who is on the telephone in 「傘を、お返しします」. On the platform the woman with the umbrella; at the station
 * nobody: the 当直 is an AI without hands or eyes, so what turns towards the voice is the lamp on the desk,
 * with the name tag round its neck.
 */
import { clamp01, ease, lerp } from '../../film/engine';
import { lit, shade, type Dot, type Pen } from './pen';
import { RED } from './umbrella';

const COAT = '#cf9a56';
const SKIN = '#f3d2b8';
const HAIR = '#2d2634';
const WOOL = '#f1e8d6';

export interface Pose {
  t: number;
  /** She is talking. */
  says: boolean;
  /** 0 to 1: shoulders shake and the eyes close. */
  laugh: number;
  /** 0 to 1: a bow into the telephone. */
  bow: number;
  /** 0 to 1: the wind takes hair, scarf and coat. */
  wind: number;
  /** Snow has settled on her, or sleet has made her wet. */
  on?: 'snow' | 'wet';
  /** She holds the umbrella (otherwise the hand is in her pocket). */
  holds: boolean;
}

/** The woman on the platform, facing the telephone on the right. (0,0) is between her feet; she is 256 high. */
export function woman(p: Pen, q: Pose): void {
  const { t, laugh, wind } = q;
  const breath = Math.sin(t * 1.5) * 0.8;
  const shake = laugh ? Math.sin(t * 21) * 1.5 * laugh : 0;
  const gust = wind ? wind * (0.75 + 0.25 * Math.sin(t * 5.3)) : 0;
  const lean = q.bow * 0.13 - laugh * 0.03;

  // Legs and boots
  const leg = (x: number, back: boolean) => {
    const wool = back ? '#36323f' : '#46414f';
    p.blob([[x - 9, -96], [x + 9, -96], [x + 7, -52], [x + 5, -14], [x - 6, -14], [x - 7, -52]], wool);
    const boot = back ? '#4b3226' : '#66442f';
    p.blob([[x - 9, -30, 1], [x + 8, -30, 1], [x + 9, -14], [x + 22, -8], [x + 25, -1, 1], [x - 10, -1, 1], [x - 9, -16]], boot);
    p.rect(x - 11, -3, 37, 4, '#2c1f1b', 1.5);
    if (!back) p.flow([[x + 6, -28], [x + 6, -15], [x + 17, -8]], lit(boot, 0.22), 1.6);
  };
  leg(-13, true);
  leg(7, false);

  p.at(0, -100, lean, () => {
    p.ctx.translate(shake * 0.4, 100);
    // The far arm, bent up to the pole.
    if (q.holds) {
      p.flow([[8, -176], [30, -150], [30, -146]], shade(COAT, 0.42), 20);
      p.line([[28, -148], [33, -142]], shade(COAT, 0.42), 18);
    }
    // The coat: narrow in the shoulders, wide at the hem.
    const hem = Math.sin(t * 1.3) * 0.8;
    const coat: Dot[] = [
      [-10, -205], [-25, -191], [-32, -164], [-26, -128], [-33 - gust * 10, -100], [-41 - gust * 30 + hem, -64 + gust * 6, 1], [-2 - gust * 8, -60 + gust * 2], [36 - gust * 6 + hem, -66, 1],
      [31, -100], [25, -130], [30, -160], [22, -190], [10, -205],
    ];
    p.blob(coat, COAT);
    p.within(coat, () => {
      p.blob([[-60, -210], [-19, -205], [-20, -160], [-12, -128], [-17, -96], [-24, -50], [-90, -50]], shade(COAT, 0.24));
      p.flow([[14, -200], [18, -160], [12, -128], [19, -62]], shade(COAT, 0.34), 2);
      for (const y of [-172, -148, -108, -84]) p.oval(20, y, 2.5, 2.7, '#5f3c22');
      p.blob([[-30, -134], [30, -136], [30, -125], [-30, -123]], shade(COAT, 0.36));
      p.flow([[-12, -106], [2, -102]], shade(COAT, 0.42), 2.4);
      p.flow([[-6, -122], [-10, -96], [-9, -58]], shade(COAT, 0.3), 1.8);
      p.flow([[28, -188], [32, -160], [27, -130], [33, -98], [37, -68]], lit(COAT, 0.45), 3);
    });
    if (q.on === 'snow') p.blob([[-27, -190], [-14, -204], [-4, -205], [-12, -195], [-24, -184]], '#ffffff');

    // Scarf, once round, with an end down the back.
    const tail: Dot[] = [[-14, -204], [-28 - gust * 26, -188 - gust * 12], [-34 - gust * 58, -160 - gust * 34 + Math.sin(t * 9) * 5 * gust], [-22 - gust * 70, -148 - gust * 40 + Math.sin(t * 9 + 1) * 6 * gust], [-16 - gust * 22, -172 - gust * 10], [-6, -196]];
    p.blob(tail, shade(WOOL, 0.13));
    for (const k of [0.35, 0.62]) p.line([[lerp(tail[1][0], tail[2][0], k), lerp(tail[1][1], tail[2][1], k)], [lerp(tail[5][0], tail[3][0], k), lerp(tail[5][1], tail[3][1], k)]], '#8f8596', 2.6);

    p.at(-2, -206, laugh * -0.1 + Math.sin(t * 0.9) * 0.012 + (q.says && !laugh ? Math.sin(t * 6) * 0.012 : 0), () => {
      p.ctx.translate(shake * 0.5, breath * 0.4);
      // Neck, face in profile, then the hair over it
      p.blob([[-8, -8], [8, -8], [9, 6], [-9, 6]], shade(SKIN, 0.2));
      const face: Dot[] = [[-14, -40], [2, -47], [13.5, -42], [17, -33], [16.8, -27], [22.6, -19.4], [21, -17], [18.2, -15.6], [19.4, -12.6], [17.8, -10.6], [18.8, -8], [16.4, -4.4], [15.6, -0.6], [9, 2], [-2, -3], [-12, -14]];
      p.blob(face, SKIN);
      p.within(face, () => {
        p.blob([[-16, -12], [4, -6], [12, 1], [20, 8], [-16, 8]], shade(SKIN, 0.13));
        p.oval(10.4, -14.6, 5, 3.4, 'rgba(226,110,96,0.4)');
      });
      if (laugh > 0.4) p.flow([[8.4, -24.4], [11.6, -27.4], [15, -25]], HAIR, 1.9);
      else if (Math.sin(t * 0.71) > 0.992) p.line([[9, -24], [14.4, -24]], HAIR, 1.9);
      else {
        p.oval(12.4, -25, 1.9, 3, HAIR);
        p.oval(13, -26.2, 0.7, 0.9, '#ffffff');
        p.flow([[8.8, -26.6], [11.4, -28.8], [14.6, -28.2]], HAIR, 1.5);
      }
      p.flow([[8.6, -34.4], [12, -36.4], [15.4, -35.4]], '#5a4b57', 1.6);
      const open = q.says ? 0.5 + 0.5 * Math.sin(t * 15) : 0;
      if (laugh > 0.4) p.blob([[11.6, -11.8], [18.8, -12.4], [17.6, -7.4], [13.6, -7]], '#9c3b36');
      else if (open > 0.35) p.oval(16.2, -10, 2.4, 1.1 + open * 1.7, '#9c3b36', -0.12);
      else p.flow([[12.6, -10.2], [15.6, -9.8], [18, -10.6]], '#b0564e', 1.6);
      const blow = gust * 13;
      const hair: Dot[] = [[16.6, -37.5], [12, -47], [-1, -53], [-16, -49], [-25, -36], [-27 - blow, -18], [-25 - blow * 1.6, -3 - blow * 0.3], [-15 - blow, 2], [-7, -2], [-3, -12], [0, -25], [3.4, -36], [10, -39]];
      p.blob(hair, HAIR);
      p.within(hair, () => {
        p.flow([[-20, -34], [-8, -46], [6, -45]], '#5f5468', 3.4);
        p.flow([[-22 - blow, -8], [-19, -24], [-12, -36]], '#4a4152', 2);
        p.flow([[-12 - blow * 0.6, -2], [-10, -18], [-3, -32]], '#4a4152', 1.8);
      });
      if (q.on === 'snow') p.blob([[-15, -49], [-2, -54], [10, -49], [0, -49]], '#ffffff');
      if (q.on === 'wet') for (const [x, y] of [[-24, -2], [-14, 4]] as const) p.flow([[x, y - 5], [x - 1, y + 4 + Math.sin(t * 2) * 1]], HAIR, 2.2);
    });
    // The scarf over the chin
    const wrap: Dot[] = [[-18, -207], [-6, -212], [10, -211], [17, -203], [14, -192], [0, -187], [-16, -191]];
    p.blob(wrap, WOOL);
    p.within(wrap, () => {
      p.flow([[-20, -198], [0, -193], [18, -200]], shade(WOOL, 0.24), 2);
      p.flow([[-16, -205], [0, -201], [16, -207]], shade(WOOL, 0.16), 1.6);
      for (const x of [-9, 3, 11]) p.line([[x, -214], [x - 3, -186]], '#8f8596', 2.2);
    });

    // The near arm: elbow forward, receiver at the ear.
    const arm: Dot[] = [[-13, -184], [-6, -160], [10, -146]];
    const fore: Dot[] = [[10, -146], [9, -168], [2, -200]];
    p.flow(arm, shade(COAT, 0.4), 24);
    p.flow(arm, COAT, 20.5);
    p.flow(fore, shade(COAT, 0.4), 20);
    p.flow(fore, COAT, 16.5);
    p.flow([[15, -149], [14, -170], [8, -196]], lit(COAT, 0.4), 2.2);
    p.line([[-6, -200], [9, -201.5]], shade(COAT, 0.4), 4.2);
    p.at(-2, -206, laugh * -0.1, () => {
      p.ctx.translate(shake * 0.5, breath * 0.4);
      receiver(p);
      p.blob([[-3, 8], [-5, -4], [-3, -11], [5, -12], [9, -6], [9, 3], [6, 9]], SKIN);
      for (const y of [-7.6, -3.4, 0.8]) p.line([[3.4, y], [8.6, y + 1.2]], shade(SKIN, 0.24), 1.3);
    });
  });
}

/** The receiver of the pink telephone, from her ear to her mouth. (0,0) is the middle of her chin's line. */
export function receiver(p: Pen): void {
  const c = '#26232c';
  p.flow([[-9, -23], [-7, -9], [2, 2], [13, 3]], c, 7);
  p.oval(-8, -25, 5, 6.4, c, 0.25);
  p.oval(15, 1.6, 6, 4.8, c, -0.5);
  p.flow([[-11, -20], [-9.6, -9], [-1, 2]], '#6c6677', 1.5);
}

/** The hand that holds the pole, over the pole. */
export function grip(p: Pen, [x, y]: Dot, turn: number): void {
  p.at(x, y, turn, () => {
    p.line([[-19, 6], [-9, 2]], shade(COAT, 0.42), 17);
    p.blob([[-10, -8], [2, -10], [9, -6], [9, 7], [1, 10], [-10, 7]], SKIN);
    for (const dy of [-4.6, 0, 4.6]) p.line([[-1, dy], [8.5, dy + 0.6]], shade(SKIN, 0.26), 1.5);
  });
}

export interface LampPose {
  t: number;
  /** Radians: 0 looks to the right, negative up. */
  aim: number;
  /** 0 to 1: comes nearer to the work. */
  near: number;
  /** 0 to 1: how bright it is. */
  light: number;
  /** The name tag hangs on its red cord; later it stands on the desk without. */
  tagged: boolean;
}
/** Where the lamp's head is for a pose, for the light that falls from it. */
export const lampHead = (near: number): Dot => [lerp(66, 86, near), lerp(300, 284, near)];

export function lamp(p: Pen, q: LampPose): void {
  const [hx, hy] = lampHead(q.near);
  const elbow: Dot = [lerp(20, 24, q.near), 372];
  const foot: Dot = [56, 450];
  const steel = '#d9d2c2';
  const dark = '#8f887a';
  p.blob([[30, 459], [34, 449], [56, 445], [78, 449], [82, 459]], dark);
  p.blob([[31, 456], [36, 448], [56, 444], [76, 448], [81, 456]], steel);
  const arm = (a: Dot, b: Dot) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(dx, dy);
    const off: Dot = [(-dy / l) * 4.2, (dx / l) * 4.2];
    for (const s of [1, -1]) {
      p.line([[a[0] + off[0] * s, a[1] + off[1] * s], [b[0] + off[0] * s, b[1] + off[1] * s]], dark, 4.6);
      p.line([[a[0] + off[0] * s - 0.6, a[1] + off[1] * s - 0.8], [b[0] + off[0] * s - 0.6, b[1] + off[1] * s - 0.8]], steel, 2.8);
    }
    // The spring
    for (let i = 2; i < 11; i++) {
      const k = i / 13;
      p.line([[a[0] + dx * k - off[0] * 0.6, a[1] + dy * k - off[1] * 0.6], [a[0] + dx * (k + 0.03) + off[0] * 0.6, a[1] + dy * (k + 0.03) + off[1] * 0.6]], '#a9adb8', 1.4);
    }
  };
  arm(foot, elbow);
  arm(elbow, [hx, hy]);
  for (const [x, y] of [foot, elbow] as const) {
    p.oval(x, y, 7.6, 7.6, dark);
    p.oval(x - 1, y - 1, 5, 5, steel);
    p.oval(x - 1, y - 1, 1.7, 1.7, '#6a6458');
  }
  p.at(hx, hy, q.aim, () => {
    // The shade: a bell that opens to the right
    const bell: Dot[] = [[-19, -9, 1], [-19, 9, 1], [-6, 13], [8, 21], [25, 32, 1], [25, -32, 1], [8, -21], [-6, -13]];
    p.ctx.globalAlpha = 1;
    p.oval(25, 0, 7.5, 32, q.light > 0.2 ? '#ffe9ab' : '#b8ad95');
    p.blob(bell, steel);
    p.within(bell, () => {
      p.blob([[-22, 2], [6, 6], [30, 14], [30, 40], [-22, 40]], '#aaa291');
      p.flow([[-18, -5], [2, -11], [22, -25]], '#ffffff', 3);
      p.oval(26, 0, 8, 32.5, q.light > 0.2 ? '#ffe9ab' : '#9e947e');
      p.line([[-13, -14], [-13, 14]], dark, 2.4);
    });
    if (q.light > 0.2) p.oval(24, 0, 5.4, 11, '#ffffff');
    p.rect(-27, -6, 9, 12, dark, 3);
  });
  const sway = Math.sin(q.t * 1.2) * 0.05;
  if (q.tagged)
    p.at(hx - 8, hy + 8, sway, () => {
      p.line([[-8, -6], [0, 38]], RED, 3.4);
      p.line([[8, -8], [0, 38]], RED, 3.4);
      p.rect(-2.5, 36, 5, 7, '#b9c0cc', 1.5);
      tag(p, 0, 43);
    });
  else p.at(104, 424, -0.2, () => tag(p, 0, 0));
}
/** The name tag, its upper edge in the middle at (x, y). */
function tag(p: Pen, x: number, y: number): void {
  p.rect(x - 20, y, 40, 27, '#8d8a86', 3.5);
  p.rect(x - 19, y, 38, 25.5, '#fffdf6', 3);
  p.rect(x - 19, y, 38, 5, '#59606e', 2);
  p.text('当直', x, y + 20.5, 14.5, '#22222a');
}

/** 0 → 1 → 0 over `len` seconds, for something that happens once. */
export const once = (since: number | undefined, len: number): number => (since === undefined || since > len ? 0 : Math.sin(clamp01(since / len) * Math.PI));
export const upTo = (since: number | undefined, len: number): number => (since === undefined ? 0 : ease(clamp01(since / len)));
