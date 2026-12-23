/**
 * The town the radio talks about, drawn flat: the bridge that is half blue and half green, the
 * station clock that runs three minutes fast, the shirt on the flagpole, the tortoise. The page
 * does not explain them; the letters and the notices do.
 */
import { clamp01, lerp, rgb } from '../film/engine';
import { mulberry } from './rng';
import { jst } from './clock';
import type { Slot } from './schedule';

const W = 1600;
const H = 900;
/** Where the ground begins. */
const G = 592;

/** Blends two colours, each `#rrggbb` or the `rgb(…)` this returns, so blends can be blended again. */
export function mix(a: string, b: string, k: number): string {
  const parts = (c: string) => (c.startsWith('#') ? rgb(c) : (c.match(/\d+/g) ?? []).map(Number));
  const x = parts(a);
  const y = parts(b);
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(',')})`;
}

interface Light {
  sky: string;
  low: string;
  /** 0 by day, 1 at night. */
  dark: number;
}
const LIGHTS: readonly (readonly [number, string, string, number])[] = [
  [0, '#0b1230', '#1b2550', 1], [4.5, '#141c44', '#33366a', 1], [6, '#5f6fae', '#f3a988', 0.55], [7.5, '#8fc3ea', '#fbe3c0', 0.05],
  [12, '#74b9ec', '#d8eefb', 0], [15, '#7fb8e6', '#f3e6c8', 0], [16.8, '#6d84bd', '#f7a36a', 0.35], [18.2, '#2b3470', '#a55b78', 0.8],
  [20, '#10183c', '#28305f', 1], [24, '#0b1230', '#1b2550', 1],
];
export function lightAt(hour: number): Light {
  const i = Math.max(1, LIGHTS.findIndex(([h]) => h >= hour));
  const [h0, s0, l0, d0] = LIGHTS[i - 1];
  const [h1, s1, l1, d1] = LIGHTS[i];
  const k = clamp01((hour - h0) / (h1 - h0));
  return { sky: mix(s0, s1, k), low: mix(l0, l1, k), dark: lerp(d0, d1, k) };
}

interface House {
  x: number;
  w: number;
  h: number;
  roof: number;
  wall: string;
  top: string;
  windows: { x: number; y: number; bed: number; up: number }[];
}
const WALLS = ['#f1e6d2', '#e7d3bd', '#dfe3e6', '#f4efe6', '#d9c7b4', '#cfd8d2'];
const ROOFS = ['#3f4a63', '#8a4a3a', '#5b5f6b', '#2f4d4a', '#6b4b5e'];
function row(seed: number, from: number, to: number, low: number, high: number): House[] {
  const r = mulberry(seed);
  const out: House[] = [];
  for (let x = from; x < to; ) {
    const w = 78 + r() * 62;
    const h = low + r() * (high - low);
    const windows: House['windows'] = [];
    for (let y = h - 34; y > 30; y -= 52)
      for (let i = 0; i < Math.floor(w / 42); i++)
        windows.push({ x: 14 + i * 42, y, bed: 20.5 + r() * 5.4, up: 4.6 + r() * 3 });
    out.push({ x, w, h, roof: 22 + r() * 26, wall: WALLS[Math.floor(r() * WALLS.length)], top: ROOFS[Math.floor(r() * ROOFS.length)], windows });
    x += w + 6 + r() * 16;
  }
  return out;
}
const BACK = row(71, -40, 1660, 120, 210);
const FRONT = row(23, 300, 900, 84, 138);

/** Lit in the evening until its own bedtime, and again from its own getting-up time. */
const isLit = (hour: number, w: { bed: number; up: number }) => {
  const late = hour < 4 ? hour + 24 : hour;
  return (late >= 16.6 && late < w.bed) || (hour >= w.up && hour < 7.2);
};

export function drawTown(ctx: CanvasRenderingContext2D, width: number, height: number, sec: number, slot: Pick<Slot, 'title' | 'start' | 'sky' | 'lines'>, on: boolean, still = false): void {
  const { hour: hh, minute } = jst(sec);
  const hour = hh + minute / 60;
  const light = lightAt(hour);
  const { sky } = slot;
  const grey = sky === 'clear' || sky === 'wind' ? 0 : 0.55;
  const top = mix(light.sky, light.dark > 0.5 ? '#1c2233' : '#a9b2bc', grey);
  const low = mix(light.low, light.dark > 0.5 ? '#2c3346' : '#d3d8dc', grey);
  /** A thing's own colour, sunk into the night. */
  const c = (hex: string, own = 0.72) => mix(hex, '#131a38', light.dark * own);
  const rect = (x: number, y: number, w: number, h: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  };
  const shape = (fill: string, points: readonly (readonly [number, number])[]) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
  };
  const disc = (x: number, y: number, r: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const line = (points: readonly (readonly [number, number])[], stroke: string, w: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = w;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };

  // Fill the frame. A tall frame keeps the middle of the town and more of the sky.
  const scale = Math.max(width / W, height / H);
  // A frame that cannot hold the whole town looks slowly from one end to the other.
  const look = still ? 0.56 : 0.5 + 0.5 * Math.sin(sec / 16);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, width, height);
  ctx.setTransform(scale, 0, 0, scale, (width - W * scale) * look, height - H * scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const g = ctx.createLinearGradient(0, 0, 0, G);
  g.addColorStop(0, top);
  g.addColorStop(1, low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const t = still ? 0 : sec;
  if (light.dark > 0.6 && !grey) {
    const r = mulberry(9);
    for (let i = 0; i < 70; i++) {
      const x = r() * W;
      const y = r() * 380;
      ctx.globalAlpha = (0.35 + 0.4 * r()) * (light.dark - 0.6) * 2.5 * (0.75 + 0.25 * Math.sin(t * 1.3 + i));
      rect(x, y, 3, 3, '#ffffff');
    }
    ctx.globalAlpha = 1;
  }
  // Sun from 6 to 18, moon from 18 to 6, both left to right.
  const day = hour >= 6 && hour < 17.4;
  const run = day ? (hour - 6) / 11.4 : ((hour + 24 - 17.4) % 24) / 12.6;
  ctx.globalAlpha = grey ? 0.35 : 1;
  const sx = lerp(260, 1340, run);
  const sy = 400 - Math.sin(run * Math.PI) * 260;
  if (day) disc(sx, sy, 50, '#fff3c4');
  else {
    ctx.fillStyle = '#f4f1dc';
    ctx.beginPath();
    ctx.arc(sx, sy, 38, -1.2, 1.2, true);
    ctx.arc(sx + 30, sy, 39, 2.0, Math.PI * 2 - 2.0);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Clouds
  const clouds = sky === 'clear' ? 2 : sky === 'wind' ? 4 : 7;
  for (let i = 0; i < clouds; i++) {
    const speed = sky === 'wind' ? 26 : 5;
    const x = ((i * 353 + t * speed) % (W + 500)) - 250;
    const y = 90 + ((i * 97) % 220);
    const fill = mix(low, '#ffffff', light.dark > 0.5 ? 0.08 : 0.6);
    ctx.globalAlpha = 0.85;
    disc(x, y, 34, fill);
    disc(x + 46, y - 16, 44, fill);
    disc(x + 96, y, 32, fill);
    ctx.fillStyle = fill;
    ctx.fillRect(x - 4, y, 104, 33);
    ctx.globalAlpha = 1;
  }

  // Hills, with the pass that people stop to look from
  shape(c('#7fa08a', 0.8), [[0, G], [0, 470], [190, 400], [390, 480], [610, 380], [820, 470], [1060, 372], [1290, 470], [1450, 420], [W, 470], [W, G]]);

  const houses = (list: readonly House[], base: number, fade: number) => {
    for (const h of list) {
      const y = base - h.h;
      const wall = mix(c(h.wall), low, fade);
      const roof = mix(c(h.top), low, fade);
      rect(h.x, y, h.w, h.h, wall);
      shape(roof, [[h.x - 8, y + 2], [h.x + h.w / 2, y - h.roof], [h.x + h.w + 8, y + 2]]);
      for (const w of h.windows) rect(h.x + w.x, y + h.h - w.y - 24, 22, 24, isLit(hour, w) ? '#ffd873' : mix(c('#6f8593', 0.85), low, fade));
      if (sky === 'snow') shape(mix('#ffffff', '#8b97c4', light.dark * 0.7), [[h.x + 6, y - h.roof * 0.3], [h.x + h.w / 2, y - h.roof - 3], [h.x + h.w - 6, y - h.roof * 0.3]]);
    }
  };
  houses(BACK, G - 14, 0.42);

  // Ground, river
  rect(0, G - 16, W, H - G + 16, c(sky === 'snow' ? '#eef2f4' : '#a9b98c'));
  rect(0, G + 150, W, 96, c('#7fb2c9', 0.8));
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 16; i++) rect(((i * 137 - t * 14) % (W + 90) + W + 90) % (W + 90) - 90, G + 166 + ((i * 29) % 68), 56, 4, c('#d8edf4', 0.6));
  ctx.globalAlpha = 1;

  houses(FRONT, G + 40, 0);

  // Bakery with its bell; the light is on before anyone else's
  rect(906, G - 66, 128, 106, c('#e9b98a'));
  rect(898, G - 84, 144, 22, c('#a3402f'));
  for (let i = 0; i < 6; i++) rect(902 + i * 24, G - 62, 12, 20, c('#ffffff'));
  rect(918, G - 34, 62, 46, hour > 2.5 && hour < 19 ? '#ffe39a' : c('#6f8593', 0.85));
  rect(990, G - 30, 32, 70, c('#70432f'));
  const ringing = slot.title === 'パン屋の鐘' || slot.title === '防災訓練';
  ctx.save();
  ctx.translate(970, G - 118);
  ctx.rotate(ringing ? Math.sin(t * 9) * 0.45 : 0);
  shape(c('#e7b93c', 0.5), [[-15, 26], [-9, 4], [0, -2], [9, 4], [15, 26]]);
  disc(0, 28, 5, c('#8a6a1c', 0.5));
  ctx.restore();
  line([[944, G - 84], [944, G - 124], [996, G - 124], [996, G - 84]], c('#5b4030'), 5);

  // Station and its clock, three minutes fast
  rect(1070, G - 96, 230, 136, c('#dcdfe2'));
  shape(c('#495a78'), [[1054, G - 94], [1090, G - 136], [1280, G - 136], [1316, G - 94]]);
  rect(1096, G - 36, 60, 76, light.dark > 0.3 ? '#ffe39a' : c('#8fa3b0'));
  rect(1214, G - 36, 60, 76, light.dark > 0.3 ? '#ffe39a' : c('#8fa3b0'));
  rect(1181, G - 190, 8, 60, c('#4a4f5a'));
  disc(1185, G - 206, 43, c('#3c414c'));
  disc(1185, G - 206, 36, light.dark > 0.3 ? '#fff6d8' : '#ffffff');
  const fast = hour * 60 + 3;
  const hand = (turn: number, len: number, w: number) =>
    line([[1185, G - 206], [1185 + Math.sin(turn * Math.PI * 2) * len, G - 206 - Math.cos(turn * Math.PI * 2) * len]], '#0f1014', w);
  hand(fast / 720, 18, 6);
  hand(fast / 60, 29, 4);

  // Town office: the shirt on the flagpole, the row of left boots
  rect(60, G - 116, 216, 156, c('#c9cfc4'));
  rect(48, G - 130, 240, 18, c('#77806f'));
  for (let i = 0; i < 4; i++) rect(80 + i * 48, G - 88, 28, 40, light.dark > 0.3 && i === 2 ? '#ffd873' : c('#7d919c', 0.85));
  rect(148, G - 24, 40, 64, c('#59614f'));
  const flag = hour >= 7 && hour < 17;
  line([[306, G + 40], [306, G - 250]], c('#8b8f98'), 6);
  const fy = flag ? G - 244 : G - 60;
  const flap = Math.sin(t * (sky === 'wind' ? 7 : 2.2)) * 7;
  shape(c('#f3f4f6'), [[310, fy], [342, fy + 8 + flap * 0.4], [384, fy + 2 + flap], [388, fy + 26 + flap], [366, fy + 26 + flap], [366, fy + 78 + flap], [318, fy + 74], [318, fy + 24], [310, fy + 24]]);
  for (let i = 0; i < 4; i++) line([[320, fy + 20 + i * 15], [364, fy + 22 + i * 15 + flap * 0.8]], c('#c4261a'), 5);
  for (let i = 0; i < 9; i++) {
    const x = 64 + i * 23;
    shape(c(['#e0b32f', '#3f6fae', '#4d8a5b'][i % 3]), [[x, G + 44], [x + 9, G + 44], [x + 9, G + 62], [x + 18, G + 65], [x + 18, G + 73], [x, G + 73]]);
  }

  // The bridge: the left half green, the right half blue
  const rail = (from: number, to: number, fill: string) => {
    rect(from, G + 128, to - from, 26, fill);
    line([[from, G + 92], [to, G + 92]], fill, 9);
    for (let x = from + 8; x < to; x += 34) line([[x, G + 92], [x, G + 128]], fill, 6);
  };
  rail(690, 900, c('#3a9a6a', 0.6));
  rail(900, 1110, c('#2f78c4', 0.6));
  for (const x of [730, 900, 1070]) rect(x - 9, G + 154, 18, 74, c('#8b8f98'));
  // Two people waiting where the colours meet (not at night)
  if (hour > 8 && hour < 21) {
    for (const [x, coat] of [[878, '#c4532d'], [918, '#46518c']] as const) {
      rect(x - 9, G + 76, 18, 46, c(coat));
      disc(x, G + 62, 12, c('#e8c3a0'));
    }
  }

  // The 観測小屋 at the foot of the bridge
  rect(1180, G + 74, 86, 66, c('#efe7d6'));
  shape(c('#8a4a3a'), [[1168, G + 76], [1223, G + 40], [1278, G + 76]]);
  rect(1206, G + 92, 32, 26, light.dark > 0.3 ? '#ffd873' : c('#7d919c', 0.85));
  ctx.save();
  ctx.translate(1223, G + 26);
  line([[0, 14], [0, -20]], c('#4a4f5a'), 4);
  ctx.rotate(t * (sky === 'wind' ? 6 : 1.4));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    disc(Math.cos(a) * 24, -20 + Math.sin(a) * 7, 6, c('#c4261a'));
  }
  ctx.restore();

  // The scarecrow on one boot, a real right one
  line([[1470, G + 112], [1470, G + 20]], c('#8b6b45'), 8);
  line([[1424, G + 44], [1516, G + 44]], c('#8b6b45'), 8);
  shape(c('#4d6fa3'), [[1440, G + 36], [1500, G + 36], [1494, G + 86], [1446, G + 86]]);
  disc(1470, G + 12, 21, c('#ecd9ae'));
  shape(c('#c99a3e'), [[1434, G + 4], [1470, G - 28], [1506, G + 4]]);
  shape(c('#e0b32f'), [[1462, G + 98], [1477, G + 98], [1477, G + 116], [1494, G + 119], [1494, G + 127], [1462, G + 127]]);

  // The pool and its angler
  rect(400, G + 78, 236, 50, c('#dfe6ea'));
  rect(412, G + 86, 212, 34, c('#63c0dd', 0.6));
  if (hour > 6 && hour < 22) {
    rect(424, G + 44, 20, 36, c('#5a7a4a'));
    disc(434, G + 34, 11, c('#e8c3a0'));
    shape(c('#e0c37a'), [[416, G + 30], [434, G + 14], [452, G + 30]]);
    line([[444, G + 54], [512, G + 26]], c('#6b4b2f'), 3);
    line([[512, G + 26], [512, G + 100 + Math.sin(t * 1.7) * 2]], c('#f3f4f6', 0.4), 1.5);
    disc(512, G + 101 + Math.sin(t * 1.7) * 2, 4, '#c4261a');
  }

  // The tortoise walks the near bank, a round about every hour
  const tx = 120 + ((sec % 3600) / 3600) * 1360;
  const nod = Math.sin(t * 2) * 2;
  disc(tx + 27, G + 256 + 33 + nod, 8, c('#8a9a5b'));
  ctx.fillStyle = c('#5d6b3a');
  ctx.beginPath();
  ctx.arc(tx, G + 256 + 34, 24, Math.PI, 0);
  ctx.fill();
  rect(tx - 17, G + 288, 10, 9, c('#8a9a5b'));
  rect(tx + 8, G + 288, 10, 9, c('#8a9a5b'));

  // The mast on the office roof blinks while someone is talking
  line([[240, G - 130], [240, G - 330]], c('#8b8f98'), 7);
  line([[212, G - 130], [240, G - 250], [268, G - 130]], c('#8b8f98'), 4);
  const say = slot.lines.some((l) => sec - slot.start >= l.at && sec - slot.start < l.at + l.len);
  const pulse = say ? 0.5 + 0.5 * Math.abs(Math.sin(t * 5)) : 0.25;
  disc(240, G - 336, 10, on ? '#ffe500' : c('#c4261a', 0.3));
  if (on) {
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.45 + i / 3) % 1;
      ctx.globalAlpha = (1 - k) * pulse;
      ctx.strokeStyle = '#ffe500';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(240, G - 336, 16 + k * 120, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Weather in front of everything
  if (sky === 'rain') {
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 130; i++) {
      const x = (i * 97.3) % W;
      const y = (i * 53 + t * 900) % (H + 60) - 30;
      line([[x, y], [x - 6, y + 26]], '#e6f0f8', 2.5);
    }
    ctx.globalAlpha = 1;
  } else if (sky === 'snow') {
    for (let i = 0; i < 120; i++) {
      const x = (i * 131.7 + Math.sin(t * 0.7 + i) * 22) % W;
      const y = (i * 71 + t * (38 + (i % 5) * 9)) % (H + 20) - 10;
      disc(x, y, 3 + (i % 3), '#ffffff');
    }
  } else if (sky === 'fog') {
    for (let i = 0; i < 4; i++) {
      ctx.globalAlpha = 0.28;
      rect(0, 420 + i * 86 + Math.sin(t * 0.12 + i) * 18, W, 54, low);
    }
    ctx.globalAlpha = 1;
  }
}
