/** The fourteen rooms of 「半分だけ聞こえる電話」, 300×300 each: what stands behind and before whoever is on the telephone. */
import { TAU, lit, shade, type Dot, type Pen } from '../kasa/pen';
import type { Forms, Look } from '../near';
import type { Call, Side } from './words';

export interface Room {
  wall: string;
  who?: { look: Look; x: number; y: number; k: number; way: 1 | -1 };
  /** Instead of somebody. */
  machine?: (pen: Pen, f: Forms, mouth: number) => void;
  shut?: true;
  behind: (pen: Pen, f: Forms) => void;
  front: (pen: Pen, f: Forms, t: number) => void;
}

const table = (pen: Pen, y: number, c: string) => {
  pen.rect(0, y, 300, 300 - y, c);
  pen.rect(0, y, 300, 6, lit(c, 0.3));
};
const steam = (pen: Pen, x: number, y: number, t: number) => {
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.35 + i / 3) % 1;
    pen.flow([[x + i * 12 - 12, y - k * 50], [x + i * 12 - 4 + Math.sin(t + i) * 5, y - 16 - k * 50], [x + i * 12 - 12, y - 32 - k * 50]], `rgba(255,255,255,${(0.75 * (1 - k)).toFixed(2)})`, 7);
  }
};
const night = (pen: Pen, x: number, y: number, w: number, h: number) => {
  pen.rect(x - 7, y - 7, w + 14, h + 14, '#f6efe0', 3);
  pen.rect(x, y, w, h, '#2b3264');
};
const cat = (pen: Pen, f: Forms, x: number, y: number, c: string) => {
  f.form([[x - 24, y - 14], [x - 22, y - 38, 1], [x - 10, y - 28], [x + 10, y - 28], [x + 22, y - 38, 1], [x + 24, y - 14], [x + 14, y + 6], [x - 14, y + 6]], c, 4, 1.4);
  for (const e of [-9, 9]) pen.flow([[x + e - 4, y - 12], [x + e, y - 9], [x + e + 4, y - 12]], '#2a2226', 2);
  pen.oval(x, y - 5, 3, 2.2, '#b5606a');
  for (const e of [-1, 1]) for (const v of [-3, 1]) pen.line([[x + e * 11, y - 4 + v], [x + e * 27, y - 6 + v * 2]], 'rgba(40,30,30,0.5)', 1.2);
};
const tortoise = (pen: Pen, f: Forms, x: number, y: number, way: 1 | -1) => {
  f.form([[x + way * 26, y - 6], [x + way * 40, y - 22], [x + way * 50, y - 18], [x + way * 49, y - 8], [x + way * 34, y]], '#9db36a', 3, 1);
  pen.oval(x + way * 44, y - 16, 2, 2.4, '#1b1b22');
  for (const e of [-20, 14]) f.form([[x + e - 6, y - 4], [x + e + 8, y - 4], [x + e + 8, y + 7], [x + e - 7, y + 7]], '#8aa05a', 2, 1);
  f.form([[x - 36, y, 1], [x - 28, y - 22], [x, y - 35], [x + 28, y - 22], [x + 36, y, 1]], '#7a5a34', 6, 2);
  for (const e of [-14, 0, 14]) pen.line([[x + e * 0.6, y - 32], [x + e, y - 3]], '#5b4022', 2);
  pen.flow([[x - 31, y - 14], [x, y - 20], [x + 31, y - 14]], '#5b4022', 2);
};
/** The desk of a station: nobody sits there, so the machine itself is on the telephone. */
const station = (way: 1 | -1, c: string) => (pen: Pen, f: Forms, mouth: number) => {
  const at = (x: number) => 150 + way * x;
  pen.line([[at(-74), 96], [at(-96), 22]], '#3a3d49', 5);
  pen.oval(at(-96), 20, 7, 7, '#e2543f');
  f.form([[50, 110, 1], [62, 98, 1], [238, 98, 1], [250, 110, 1], [250, 248, 1], [50, 248, 1]], c, 10, 3);
  // Two dials that look at you, and a loudspeaker
  for (const e of [-1, 1]) {
    pen.oval(150 + e * 44, 140, 27, 27, '#f7f0dc');
    pen.arc(150 + e * 44, 140, 27, 0, TAU, '#2a2c36', 4);
    const a = -Math.PI / 2 + way * 0.5 + mouth * 0.7;
    pen.line([[150 + e * 44, 140], [150 + e * 44 + Math.cos(a) * 20, 140 + Math.sin(a) * 20]], '#2a2c36', 4);
    pen.oval(150 + e * 44, 140, 5, 5, '#2a2c36');
  }
  pen.rect(100, 186, 100, 42, '#2a2c36', 21);
  for (let i = 0; i < 7; i++) pen.line([[114 + i * 12, 207 - 5 - mouth * 11], [114 + i * 12, 207 + 5 + mouth * 11]], '#ffe89a', 5);
  // The receiver lies against its side
  pen.flow([[at(102), 160], [at(126), 200], [at(118), 268]], '#2a2c36', 5);
  f.form([[at(98), 112], [at(112), 108], [at(116), 126], [at(108), 150], [at(118), 176], [at(112), 192], [at(98), 188], [at(98), 150]], '#2a2c36', 3, 1.5);
};
const stationRoom = (way: 1 | -1, wall: string, c: string): Room => ({
  wall,
  machine: station(way, c),
  behind: (pen) => {
    const x = way > 0 ? 196 : 24;
    pen.rect(x, 22, 80, 50, '#fffaf0', 3);
    pen.text('となり町', x + 40, 44, 15, '#2a2c36');
    pen.text('ラジオ', x + 40, 63, 15, '#2a2c36');
  },
  front: (pen, f) => {
    table(pen, 246, '#8a5f3a');
    tortoise(pen, f, 150 - way * 88, 246, way);
    const x = 150 + way * 62;
    pen.rect(x - 16, 226, 28, 26, '#f7f4ea', 4);
    pen.arc(x + 12 * way, 238, 8, 0, TAU, '#f7f4ea', 4);
  },
});

/** A sofa from the front, (x, y) its middle at the foot, `w` its width. */
const sofa = (pen: Pen, f: Forms, x: number, y: number, w: number, c: string) => {
  const h = w * 0.5;
  f.form([[x - w * 0.42, y - h * 0.3, 1], [x - w * 0.42, y - h * 0.86], [x - w * 0.3, y - h], [x + w * 0.3, y - h], [x + w * 0.42, y - h * 0.86], [x + w * 0.42, y - h * 0.3, 1]], c, w * 0.03, w * 0.008);
  pen.line([[x, y - h * 0.95], [x, y - h * 0.4]], shade(c, 0.3), w * 0.01);
  f.form([[x - w * 0.42, y - h * 0.46], [x + w * 0.42, y - h * 0.46], [x + w * 0.42, y - h * 0.06, 1], [x - w * 0.42, y - h * 0.06, 1]], lit(c, 0.12), w * 0.03, w * 0.008);
  for (const e of [-1, 1]) f.form([[x + e * w * 0.36, y - h * 0.62], [x + e * w * 0.43, y - h * 0.72], [x + e * w * 0.5, y - h * 0.6], [x + e * w * 0.5, y - h * 0.04, 1], [x + e * w * 0.37, y - h * 0.04, 1]], c, w * 0.02, w * 0.008);
};
const quilt = (pen: Pen, f: Forms, y: number, c: string) => {
  f.form([[-20, y + 26], [40, y], [150, y - 6], [260, y], [320, y + 26], [320, 330, 1], [-20, 330, 1]], c, 8, 3);
  for (let i = 0; i < 5; i++) pen.oval(30 + i * 62, y + 52 + (i % 2) * 22, 13, 13, lit(c, 0.35));
};

/** The head of a lion dance, seen from the front; (x, y) the middle of its chin. */
const lion = (pen: Pen, f: Forms, x: number, y: number) => {
  pen.at(x, y, 0, () => {
    // White hair down both sides
    for (const e of [-1, 1]) for (let i = 0; i < 5; i++) pen.flow([[e * 44, -66 + i * 7], [e * (62 + (i % 2) * 7), -48 + i * 9], [e * (54 + (i % 3) * 6), -22 + i * 6]], i % 2 ? '#e6e0d2' : '#fbf8ef', 6);
    for (const e of [-1, 1]) f.form([[e * 36, -70], [e * 50, -92], [e * 62, -84], [e * 54, -62]], '#b8352c', 4, 1.5);
    f.form([[-52, -30, 1], [-50, -66], [-34, -82], [0, -76], [34, -82], [50, -66], [52, -30, 1]], '#c93a2e', 10, 3);
    // The mouth, and its gold teeth
    pen.rect(-46, -32, 92, 24, '#3a1416', 6);
    for (let i = 0; i < 8; i++) {
      pen.rect(-43 + i * 11, -32, 9, 9, '#f2c744', 2);
      pen.rect(-43 + i * 11, -17, 9, 9, '#d9a72c', 2);
    }
    f.form([[-50, -10, 1], [50, -10, 1], [44, 6], [20, 10], [-20, 10], [-44, 6]], '#b8352c', 6, 2);
    for (const e of [-1, 1]) {
      f.ball(e * 24, -55, 13, 12, '#f2c744');
      pen.oval(e * 23, -54, 6, 6.5, '#17131a');
      pen.oval(e * 21, -57, 2, 2, '#ffffff');
      pen.flow([[e * 6, -64], [e * 20, -74], [e * 34, -73], [e * 43, -63]], '#1d1a22', 8);
    }
    f.ball(0, -41, 17, 10, '#d9483a');
    for (const e of [-7, 7]) pen.oval(e, -39, 3.4, 2.6, '#5a1a18');
    pen.oval(0, -70, 5, 5, '#f2c744');
  });
};
/** One whorl of the arabesque on the lion's cloth. */
const whorl = (pen: Pen, x: number, y: number, r: number, way: 1 | -1) => {
  const c = '#f4f1e4';
  pen.arc(x, y, r, way > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, way > 0 ? Math.PI * 2.1 : Math.PI * 1.1, c, 4);
  pen.arc(x + way * r * 0.18, y, r * 0.46, way > 0 ? 0 : Math.PI, way > 0 ? Math.PI * 1.4 : Math.PI * 2.4, c, 3.4);
  pen.flow([[x - way * r * 0.1, y + r], [x - way * r * 1.1, y + r * 0.9], [x - way * r * 1.6, y + r * 0.2]], c, 3);
};

const L = (coat: string, hair: Look['hair'], tone: string, more: Partial<Look> = {}): Look => ({ coat, hair, tone, ...more });

export const rooms: Record<Call['id'], Record<Side, Room>> = {
  sofa: {
    a: {
      wall: '#e7b9a4',
      who: { look: L('#3d6d6a', 'bob', '#4b2f2a'), x: 150, y: 112, k: 1.9, way: -1 },
      behind: (pen, f) => {
        pen.rect(26, 28, 62, 48, '#fff8ea', 2);
        sofa(pen, f, 57, 70, 46, '#a4503e');
        sofa(pen, f, 150, 318, 330, '#a4503e');
      },
      front: (pen, f, t) => {
        // She sits in it; the paper is on already
        f.form([[-10, 268], [150, 258], [310, 268], [310, 320, 1], [-10, 320, 1]], '#b35c48', 7, 2);
        pen.at(238, 226, 0.08 + Math.sin(t * 1.4) * 0.02, () => {
          pen.rect(-46, -24, 92, 50, '#fffdf4', 2);
          pen.text('粗大ごみ', 0, -2, 18, '#1b1b22');
          pen.text('400円', 0, 18, 15, '#c23b2a');
        });
      },
    },
    b: {
      wall: '#b9c9a8',
      who: { look: L('#5d6b80', 'short', '#2f2b33', { collar: '#ffffff', tie: '#7d3440' }), x: 158, y: 116, k: 1.8, way: 1 },
      behind: (pen, f) => {
        pen.rect(14, 24, 92, 118, '#fff8ea', 3);
        for (const [i, c] of ['#a4503e', '#58759b', '#8d7a3c'].entries()) {
          sofa(pen, f, 60, 62 + i * 36, 44 + i * 10, c);
        }
      },
      front: (pen) => {
        table(pen, 246, '#9c7248');
        pen.poly([[30, 262], [104, 256], [116, 290], [36, 296]], '#fffdf4');
        for (const y of [268, 276, 284]) pen.line([[44, y + 1], [98, y - 3]], '#9aa0a8', 2);
        pen.rect(196, 232, 74, 26, '#fffdf4', 2);
        pen.text('木曜 朝8時', 233, 251, 13, '#1b1b22');
      },
    },
  },
  nabe: {
    a: {
      wall: '#f0cf72',
      who: { look: L('#e9edf2', 'short', '#4a3524', { collar: '#d86b4a' }), x: 168, y: 104, k: 1.75, way: 1 },
      behind: (pen) => {
        pen.rect(0, 26, 86, 9, '#a97843');
        for (const [i, c] of ['#d86b4a', '#6d9b6b', '#f7f0dc'].entries()) pen.rect(12 + i * 25, 4, 18, 22, c, 3);
      },
      front: (pen, f, t) => {
        table(pen, 238, '#c9ced6');
        // The pot, its lid clattering
        f.form([[16, 206, 1], [112, 206, 1], [108, 262], [92, 272], [36, 272], [20, 262]], '#c2412f', 8, 2);
        pen.at(64, 204 - Math.abs(Math.sin(t * 13)) * 3, Math.sin(t * 13) * 0.05, () => {
          f.form([[-52, 2, 1], [-40, -10], [0, -16], [40, -10], [52, 2, 1]], '#d8dde4', 4, 1.5);
          pen.rect(-8, -26, 16, 11, '#2a2c36', 3);
        });
        steam(pen, 64, 186, t);
        // Red first, green last
        pen.poly([[140, 262], [288, 256], [298, 290], [134, 298]], '#ecd3a2');
        f.form([[156, 268], [206, 264], [226, 274], [206, 284], [158, 282]], '#e8742c', 4, 1.5);
        for (let i = 0; i < 3; i++) f.ball(238 + i * 15, 282 - (i % 2) * 5, 8, 7, '#ef8a3f');
        f.form([[176, 250], [262, 242], [262, 254], [178, 260]], '#f2f5e4', 2, 1);
        f.form([[236, 242], [292, 230], [296, 246], [240, 256]], '#4e9a4d', 3, 1);
      },
    },
    b: {
      wall: '#d9a9b4',
      who: { look: L('#6a4d86', 'bun', '#8d8790', { glasses: true }), x: 142, y: 116, k: 1.8, way: -1 },
      behind: (pen, f) => {
        // The freezer, with something in small boxes
        f.form([[214, 40, 1], [300, 40, 1], [300, 260, 1], [214, 260, 1]], '#eef2f4', 6, 2);
        pen.line([[214, 118], [300, 118]], '#b7c0c6', 3);
        pen.line([[224, 82], [224, 106]], '#9aa4ab', 5);
        pen.rect(232, 128, 58, 24, '#fff6b0', 2);
        pen.text('豚汁 11月', 261, 145, 11, '#1b1b22');
        pen.rect(236, 158, 52, 22, '#ffd3c4', 2);
        pen.text('豚汁 9月', 262, 174, 11, '#1b1b22');
      },
      front: (pen, f, t) => {
        table(pen, 252, '#a66f42');
        cat(pen, f, 226, 252, '#e2a45a');
        f.form([[52, 236], [90, 236], [84, 262], [58, 262]], '#5b86a4', 4, 1.5);
        steam(pen, 72, 230, t);
      },
    },
  },
  kotatsu: {
    a: {
      wall: '#cfd8a4',
      who: { look: L('#d8583c', 'child', '#2f2620'), x: 104, y: 146, k: 1.55, way: -1 },
      behind: (pen, f) => {
        night(pen, 186, 26, 92, 80);
        // What has been looking at them all along
        f.ball(232, 100, 26, 22, '#f2f5ff');
        f.ball(232, 64, 19, 18, '#f2f5ff');
        for (const e of [-6, 6]) pen.oval(232 + e, 61, 2.4, 2.8, '#1b1b22');
        pen.poly([[231, 66], [250, 70], [231, 72]], '#e8742c');
      },
      front: (pen, f, t) => {
        const pull = Math.sin(t * 2) * 1.5;
        pen.at(212, 184 + pull, 0, () => {
          f.form([[-24, 30, 1], [-22, 6], [0, 2], [22, 6], [24, 40, 1], [-24, 40, 1]], '#4f86b8', 4, 1.5);
          f.form([[-26, -18], [-20, -36], [0, -42], [20, -36], [26, -18], [20, 4], [0, 12], [-20, 4]], '#ecc4a0', 5, 1.5);
          f.form([[-28, -18, 1], [-24, -40], [0, -50], [24, -40], [28, -18, 1], [14, -28], [-10, -30]], '#2f2620', 4, 1.4);
          for (const e of [-9, 9]) pen.oval(e, -14, 2.4, 3, '#1b1b22');
          for (const e of [-14, 14]) pen.oval(e, -5, 5, 3, 'rgba(222,106,84,0.35)');
          pen.oval(0, -2, 4, 3, '#7c2f2b');
        });
        quilt(pen, f, 216, '#3f6fa8');
        pen.poly([[34, 226], [266, 226], [290, 244], [10, 244]], '#a66f42');
        pen.poly([[10, 244], [290, 244], [290, 252], [10, 252]], '#7f5230');
        // One mandarin left, and its three skins
        f.ball(150, 224, 13, 11, '#f08c2a');
        for (const x of [94, 196, 226]) f.form([[x - 13, 236], [x - 4, 229], [x + 6, 230], [x + 14, 237], [x, 240]], '#f3a653', 2, 1);
        cat(pen, f, 258, 282, '#f3efe6');
      },
    },
    b: {
      wall: '#eadfc8',
      who: { look: L('#c94f6d', 'bob', '#3b2a28', { collar: '#fff6e0' }), x: 156, y: 112, k: 1.8, way: 1 },
      behind: (pen) => {
        pen.rect(0, 40, 92, 9, '#a97843');
        for (let i = 0; i < 4; i++) pen.arc(16 + i * 22, 40, 9, Math.PI, TAU, '#6d8fa8', 5);
      },
      front: (pen, f, t) => {
        table(pen, 244, '#c9ced6');
        // The plug, pulled
        f.limb([[118, 186], [92, 236], [92, 214]], '#c94f6d', 24);
        f.ball(92, 206, 13, 12, '#ecc4a0');
        pen.flow([[88, 206], [60, 226], [30, 262], [-6, 270]], '#2a2c36', 5);
        f.form([[84, 180], [102, 180], [102, 202], [84, 202]], '#f7f4ea', 3, 1);
        for (const x of [89, 97]) pen.line([[x, 180], [x, 168]], '#8b919a', 4);
        // Rice cakes on the grill, swelling
        pen.rect(184, 236, 104, 9, '#2a2c36', 3);
        for (let i = 0; i < 2; i++) {
          const k = 0.75 + Math.sin(t * 1.3 + i * 2) * 0.22;
          f.form([[196 + i * 46, 236, 1], [196 + i * 46, 222], [232 + i * 46, 222], [232 + i * 46, 236, 1]], '#fbf6ea', 3, 1);
          f.ball(214 + i * 46, 219, 13 * k, 12 * k, '#fdf9f0');
        }
        steam(pen, 238, 204, t);
      },
    },
  },
  tokoya: {
    a: {
      wall: '#a9c7d6',
      who: { look: L('#e0a33a', 'bob', '#6b4326'), x: 106, y: 118, k: 1.75, way: -1 },
      behind: (pen) => {
        pen.rect(196, 22, 78, 62, '#fff8ea', 3);
        pen.blob([[204, 78, 1], [222, 48], [240, 66], [254, 42], [268, 78, 1]], '#7fa36a');
        for (const x of [216, 236, 252]) pen.oval(x, 72, 6, 4, '#ffffff');
      },
      front: (pen, f, t) => {
        // The boy: three years old, and he cannot see a thing
        const wag = Math.sin(t * 9) * 9;
        f.limb([[284, 250], [296 + wag * 0.4, 214], [286 + wag, 188]], '#f3efe6', 20);
        f.form([[158, 306, 1], [160, 232], [182, 196], [252, 196], [282, 236], [290, 306, 1]], '#f3efe6', 9, 3);
        f.form([[164, 176], [170, 140], [196, 118], [232, 118], [256, 140], [262, 178], [246, 208], [214, 218], [182, 208]], '#fbf8f0', 9, 3);
        for (const e of [-1, 1]) f.form([[213 + e * 40, 130], [213 + e * 62, 144], [213 + e * 60, 192], [213 + e * 42, 184]], '#d9cdb8', 5, 2);
        f.form([[190, 176], [213, 168], [236, 176], [234, 200], [213, 208], [192, 200]], '#ffffff', 4, 1.5);
        pen.oval(213, 178, 9, 7, '#1b1b22');
        f.form([[206, 196], [220, 196], [219, 216 + Math.abs(wag) * 0.4], [207, 216 + Math.abs(wag) * 0.4]], '#e2777f', 2, 1);
        // Hair over both eyes
        for (let i = 0; i < 9; i++) pen.flow([[176 + i * 9.3, 124 + Math.abs(4 - i) * 2], [178 + i * 8.9, 148], [180 + i * 8.4, 170 - Math.abs(4 - i)]], i % 2 ? '#e9e2d3' : '#fdfaf3', 10);
      },
    },
    b: {
      wall: '#e4e6ea',
      who: { look: L('#f7f9fa', 'bald', '#a7a2a0', { glasses: true, collar: '#7fb0c9' }), x: 176, y: 112, k: 1.75, way: 1 },
      behind: (pen, f) => {
        // The pole
        f.form([[24, 40, 1], [62, 40, 1], [62, 190, 1], [24, 190, 1]], '#ffffff', 5, 2);
        for (let i = 0; i < 6; i++) pen.poly([[24, 60 + i * 25], [62, 44 + i * 25], [62, 54 + i * 25], [24, 70 + i * 25]], i % 2 ? '#2f62b8' : '#d23c36');
        for (const y of [36, 192]) f.ball(43, y, 23, 9, '#aeb6be');
      },
      front: (pen, f) => {
        table(pen, 262, '#7c5a44');
        // Everything is ready for a small boy
        f.form([[20, 214], [60, 206], [104, 214], [108, 300, 1], [16, 300, 1]], '#a83e3a', 8, 2);
        pen.rect(28, 192, 70, 22, '#f2c744', 5);
        f.form([[136, 238], [156, 226], [172, 238], [166, 262], [140, 262]], '#e8b04a', 3, 1.5);
        for (const e of [-7, 7]) pen.oval(154 + e, 240, 2.2, 2.6, '#1b1b22');
        pen.oval(154, 249, 4, 3, '#7a5430');
        pen.text('ごほうび', 236, 286, 17, '#fff4dc');
        f.ball(222, 254, 9, 9, '#e2777f');
        f.ball(246, 254, 9, 9, '#8fc06a');
      },
    },
  },
  kon: {
    a: {
      wall: '#c9b48c',
      who: { look: L('#5a4a78', 'bald', '#efeae2', { scarf: '#b8763a' }), x: 128, y: 116, k: 1.8, way: -1 },
      behind: (pen) => {
        night(pen, 206, 26, 78, 124);
        pen.blob([[206, 150, 1], [206, 96], [236, 88], [262, 94], [284, 86], [284, 150, 1]], '#f2f5ff');
      },
      front: (pen, f, t) => {
        table(pen, 250, '#8a5f3a');
        // On the wall of his days: a bowl for one
        f.form([[196, 226], [248, 226], [238, 256], [206, 256]], '#35506e', 5, 1.5);
        pen.line([[190, 222], [256, 214]], '#c23b2a', 4);
        pen.line([[192, 217], [256, 208]], '#c23b2a', 4);
        steam(pen, 222, 218, t);
        pen.rect(24, 196, 50, 56, '#f6efe0', 3);
        pen.rect(29, 201, 40, 46, '#9cc3d8');
        pen.oval(49, 222, 9, 10, '#ecc4a0');
        pen.arc(49, 219, 9, Math.PI, TAU, '#3b2a28', 6);
        pen.poly([[38, 247], [42, 233], [56, 233], [60, 247]], '#e8b04a');
      },
    },
    b: {
      wall: '#54618f',
      who: { look: L('#8fb8d8', 'child', '#3b2a28'), x: 150, y: 132, k: 1.7, way: 1 },
      behind: (pen, f) => {
        // The satchel that stayed on its hook today
        pen.line([[52, 40], [52, 60]], '#d9ccb0', 5);
        f.form([[24, 66], [52, 56], [80, 66], [82, 118], [52, 124], [22, 118]], '#a5303a', 6, 2);
        pen.flow([[24, 84], [52, 94], [80, 84]], '#7c2029', 4);
        pen.rect(47, 90, 10, 12, '#e8c04a', 2);
        for (const [x, y] of [[196, 36], [226, 62], [262, 34], [276, 82]] as const) pen.poly(star(x, y, 8), '#ffe48a');
      },
      front: (pen, f, t) => {
        f.form([[-20, 236], [60, 214], [150, 206], [240, 214], [320, 236], [320, 330, 1], [-20, 330, 1]], '#e6e2f2', 9, 3);
        for (let i = 0; i < 6; i++) pen.poly(star(20 + i * 54, 262 + (i % 2) * 18, 9), '#9aa8dc');
        // One finger on the receiver
        const tap = Math.max(0, Math.sin(t * 2)) * 3;
        f.limb([[118, 236], [124, 214 - tap]], '#8fb8d8', 18);
        f.ball(126, 204 - tap, 9, 9, '#ecc4a0');
      },
    },
  },
  moshi: {
    a: stationRoom(1, '#a9d3b8', '#d86b4a'),
    b: stationRoom(-1, '#a8c4ea', '#d86b4a'),
  },
  shishi: {
    a: {
      wall: '#b7a7c9',
      who: { look: L('#3f4a63', 'short', '#8b8790', { skin: '#d9a47e', scarf: '#f4f1e4' }), x: 92, y: 112, k: 1.75, way: -1 },
      behind: (pen) => {
        night(pen, 188, 26, 88, 78);
        pen.oval(252, 48, 10, 10, '#ffe9a8');
        pen.line([[140, -4], [140, 26]], '#3a3440', 3);
        pen.poly([[118, 44], [126, 26], [154, 26], [162, 44]], '#e8b04a');
      },
      front: (pen, f, t) => {
        // His legs are under the heater; the other one sits on the table, served like a guest
        quilt(pen, f, 236, '#8a4a52');
        pen.poly([[18, 232], [282, 232], [304, 258], [-4, 258]], '#a66f42');
        pen.poly([[-4, 258], [304, 258], [304, 267], [-4, 267]], '#7f5230');
        f.form([[140, 236], [154, 224], [284, 224], [298, 236], [284, 247], [154, 247]], '#5b4a8c', 4, 1.5);
        lion(pen, f, 225, 229);
        f.form([[126, 230], [150, 230], [147, 252], [129, 252]], '#e9e4d4', 3, 1);
        steam(pen, 140, 224, t);
      },
    },
    b: {
      wall: '#a9cfcb',
      who: { look: L('#e9e4da', 'short', '#2a2226'), x: 126, y: 84, k: 1.45, way: 1 },
      behind: (pen, f) => {
        night(pen, 212, 30, 62, 76);
        f.form([[228, 162, 1], [292, 162, 1], [292, 244, 1], [228, 244, 1]], '#eef2f4', 5, 2);
        pen.line([[236, 180], [236, 204]], '#9aa4ab', 4);
        pen.rect(0, 244, 300, 56, '#c99a62');
        for (const y of [262, 282]) pen.line([[0, y], [300, y]], '#a97843', 2);
        // The cloth stands up behind the head, and the telephone is inside it
        f.form([[78, 160, 1], [80, 78], [98, 46], [128, 38], [160, 48], [176, 82], [178, 160, 1]], '#1f5a3c', 6, 2);
      },
      front: (pen, f) => {
        // Only the feet come out from under it
        for (const [x, way] of [[116, -1], [160, 1]] as const) {
          f.limb([[x, 250], [x, 278]], '#2b3264', 17);
          f.form([[x - 11, 273], [x + 9, 272], [x + way * 18 + 6, 284], [x + way * 16, 291], [x - 11, 290]], '#2b3264', 3, 1.5);
        }
        const cloth: Dot[] = [[90, 126], [112, 116], [126, 142], [142, 116], [172, 124], [192, 168], [202, 232], [198, 268, 1], [168, 260], [138, 270], [108, 261], [72, 274], [40, 290], [-20, 298, 1], [-20, 258, 1], [28, 246], [62, 208], [72, 154]];
        f.form(cloth, '#2f7d4f', 10, 3);
        pen.within(cloth, () => {
          for (const [x, y, r, way] of [[100, 170, 16, 1], [160, 160, 14, -1], [132, 214, 18, -1], [184, 222, 14, 1], [82, 236, 15, -1], [160, 252, 11, 1], [34, 272, 14, 1]] as const) whorl(pen, x, y, r, way);
        });
        for (const x of [108, 142, 174]) pen.flow([[x, 188], [x - 6, 232], [x - 4, 262]], 'rgba(12,40,28,0.35)', 3);
      },
    },
  },
};

function star(x: number, y: number, r: number): Dot[] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * TAU - Math.PI / 2;
    const k = i % 2 ? r * 0.46 : r;
    return [x + Math.cos(a) * k, y + Math.sin(a) * k] as const;
  });
}
