/**
 * The picture of つづきの電話 「上の階がうるさい」: the flat of whoever is on the telephone, above the desk
 * of the station with its three sliders. Slider 2 moves when the 当直 says so; nothing points at it.
 */
import { lerp } from '../film/engine';
import { lightAt, mix } from './draw';
import type { Voice } from './cast';
import { EPISODES, episodeScript, isKnock, sceneAt } from './serial';
import { jst, whoSays } from './schedule';

const TAU = Math.PI * 2;
const INK = '#1b1b22';
type Pt = readonly [number, number];

export interface SerialMoment {
  /** Episode, from 1. */
  n: number;
  /** The last line of the script that has begun; -1 before the first. */
  said: number;
  /** Seconds since that line began. */
  since: number;
  /** Who is talking now, if anybody. */
  voice?: Voice;
}

/** `sec` is Unix seconds: it gives the light outside and the movement. */
export function drawSerial(ctx: CanvasRenderingContext2D, width: number, height: number, sec: number, m: SerialMoment, still = false): void {
  const s = Math.min(height / 560, width / 620);
  const W = width / s;
  const H = height / s;
  const D = H - 148;
  const t = still ? 0 : sec;
  const scene = sceneAt(m.n, m.said);
  const before = sceneAt(m.n, m.said - 1);
  const knob = still ? scene.knob : lerp(before.knob, scene.knob, Math.min(1, m.since / 1.4));
  const line = m.said >= 0 ? whoSays(episodeScript(m.n)[m.said] ?? '').text : '';
  const knocking = isKnock(line) && m.since < 2.4;
  const { hour, minute } = jst(sec);
  const light = lightAt(hour + minute / 60);

  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  const oval = (x: number, y: number, rx: number, ry: number, fill: string, from = 0, to = TAU) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, from, to);
    ctx.fill();
  };
  const path = (pts: readonly Pt[], stroke: string, w: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  const shape = (pts: readonly Pt[], fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
  };
  const word = (text: string, x: number, y: number, size: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.font = `800 ${size}px "Zen Kaku Gothic New", "Hiragino Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y);
  };
  /** The radio coming through a ceiling (`way` 1) or up through a floor (-1). */
  const waves = (x: number, y: number, way: 1 | -1, size: number, stroke: string) => {
    if (knob <= 0) return;
    const rings = 2 + Math.round(knob * 3);
    for (let i = 0; i < rings; i++) {
      const r = size * (0.3 + i * 0.32) + Math.sin(t * 7 + i) * 3 * knob;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 3 + knob * 4;
      ctx.beginPath();
      ctx.arc(x, y, r, way > 0 ? 0.24 * Math.PI : 1.24 * Math.PI, way > 0 ? 0.76 * Math.PI : 1.76 * Math.PI);
      ctx.stroke();
    }
  };
  /** Inside a transform: the origin is where a person sits or stands, 1 = the close view. */
  const at = (x: number, y: number, k: number, draw: () => void) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    draw();
    ctx.restore();
  };
  const says = (v: Voice) => m.voice === v && (still || Math.sin(t * 17) > -0.2);

  // The man of the 1st floor: wide, in a vest and a belly band, always looking at the ceiling.
  const man = (broom: boolean) => {
    if (broom) {
      const push = still ? 0 : Math.max(0, Math.sin(t * 9)) * 14;
      path([[92, -20], [92, -196 - push]], '#a9824f', 7);
      shape([[74, -196 - push], [110, -196 - push], [118, -236 - push], [66, -236 - push]], '#d8b25c');
    }
    shape([[-84, 0], [84, 0], [58, -28], [-58, -28]], '#5a6072');
    shape([[-58, -22], [58, -22], [66, -104], [38, -122], [-38, -122], [-66, -104]], '#f4f1ea');
    rect(-60, -50, 120, 28, '#a8743c', 6);
    path([[-58, -100], [-86, -60], [-52, -34]], '#dba783', 20);
    path([[58, -100], [broom ? 92 : 82, -76], [broom ? 92 : 46, broom ? -92 : -140]], '#dba783', 20);
    if (!broom) rect(38, -170, 15, 50, INK, 7);
    rect(-14, -134, 28, 20, '#d19a76');
    ctx.save();
    ctx.translate(0, -128);
    ctx.rotate(-0.12);
    rect(-38, -62, 76, 66, '#e2b08d', 24);
    oval(-38, -30, 9, 15, '#4a4038');
    oval(38, -30, 9, 15, '#4a4038');
    path([[-5, -61], [-10, -72]], '#4a4038', 3);
    path([[4, -61], [9, -71]], '#4a4038', 3);
    path([[-27, -46], [-9, -40]], INK, 6);
    path([[27, -46], [9, -40]], INK, 6);
    oval(-15, -34, 3.4, 4, INK);
    oval(15, -34, 3.4, 4, INK);
    oval(0, -23, 9, 7, '#d19a76');
    if (says('kohaku')) oval(0, -7, 11, 7, '#6b2b26');
    else path([[-11, -5], [0, -9], [11, -5]], '#6b2b26', 4);
    ctx.restore();
  };
  // The woman of the 3rd floor: long and narrow, not a hair out of place.
  const woman = () => {
    shape([[-46, 0], [46, 0], [30, -96], [22, -150], [-22, -150], [-30, -96]], '#6d2e46');
    path([[0, -146], [0, -30]], '#8d4661', 3);
    for (const y of [-124, -92, -60]) oval(0, y, 3.4, 3.4, '#e7c66b');
    path([[-24, -138], [-44, -88], [-8, -66]], '#6d2e46', 15);
    path([[24, -138], [50, -108], [31, -186]], '#6d2e46', 15);
    rect(23, -218, 13, 44, '#f3f4f6', 6);
    rect(-8, -176, 16, 32, '#e9c9b1');
    oval(0, -202, 25, 33, '#f0d3bd');
    oval(0, -218, 27, 22, '#3d4152', Math.PI, TAU);
    oval(0, -252, 16, 15, '#3d4152');
    path([[-14, -252], [18, -262]], '#c9a23f', 4);
    for (const e of [-10, 10]) {
      ctx.strokeStyle = '#3d4152';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(e - 8, -209, 16, 11, 5);
      ctx.stroke();
      path([[e - 4, -203], [e + 4, -203]], INK, 2.6);
    }
    if (says('metan')) oval(0, -182, 5, 5, '#8d2c3a');
    else path([[-5, -182], [5, -182]], '#8d2c3a', 3);
  };
  // The landlord: small and round under a big hat, with every key of the house.
  const landlord = () => {
    oval(0, -34, 34, 36, '#4d6b4a');
    path([[-10, -4], [-10, 0]], INK, 10);
    path([[10, -4], [10, 0]], INK, 10);
    oval(0, -74, 20, 19, '#dcae8c');
    shape([[-16, -66], [16, -66], [9, -46], [-9, -46]], '#eceae4');
    oval(0, -82, 32, 7, '#3c3a35');
    rect(-18, -104, 36, 24, '#3c3a35', 8);
    for (const e of [-7, 7]) oval(e, -74, 2.2, 2.6, INK);
    if (says('sorin')) oval(0, -62, 5, 4, '#6b2b26');
    path([[-28, -44], [-46, -34]], '#4d6b4a', 12);
    ctx.strokeStyle = '#c9a23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-52, -26, 9, 0, TAU);
    ctx.stroke();
    for (const x of [-58, -52, -46]) path([[x, -17], [x, -4]], '#c9a23f', 3);
  };
  const fridge = (x: number, y: number, k: number) =>
    at(x, y, k, () => {
      const shake = still ? 0 : Math.sin(t * 40) * 0.7;
      rect(-34 + shake, -150, 68, 150, '#dfe6e4', 9);
      path([[-34 + shake, -98], [34 + shake, -98]], '#aebab7', 3);
      rect(20 + shake, -134, 6, 24, '#8d9a97', 3);
      rect(20 + shake, -86, 6, 34, '#8d9a97', 3);
    });

  const wide = W / 2;
  if (scene.stage === 'office') {
    // The landlord's own front room, with the keys of the house on their hooks.
    rect(0, 0, W, D, '#b9c4b0');
    rect(0, D - 74, W, 74, '#7d6a50');
    rect(0, D - 80, W, 8, '#96836a');
    const bx = wide - 210;
    rect(bx, 74, 176, 126, '#7a5a3f', 6);
    rect(bx + 9, 83, 158, 108, '#a47e59', 3);
    for (let i = 0; i < 3; i++) {
      const x = bx + 40 + i * 48;
      oval(x, 108, 4, 4, '#3c3a35');
      ctx.strokeStyle = '#d9b34c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, 121, 11, 0, TAU);
      ctx.stroke();
      path([[x, 132], [x, 170]], '#d9b34c', 6);
      path([[x, 168], [x + 9, 168]], '#d9b34c', 5);
      path([[x, 157], [x + 7, 157]], '#d9b34c', 5);
    }
    at(wide + 96, D - 22, 2.35, landlord);
    // An old table telephone, off the hook.
    rect(wide - 176, D - 78, 104, 12, '#5c4334', 4);
    rect(wide - 164, D - 68, 9, 52, '#5c4334');
    rect(wide - 93, D - 68, 9, 52, '#5c4334');
    rect(wide - 158, D - 114, 68, 36, INK, 9);
    oval(wide - 124, D - 96, 13, 13, '#e8e9ee');
    path([[wide - 92, D - 90], [wide - 44, D - 60], [wide + 20, D - 80], [wide + 58, D - 178]], INK, 4);
    path([[wide + 60, D - 214], [wide + 60, D - 176]], INK, 15);
  } else if (scene.stage !== 'house') {
    const down = scene.stage === 'down';
    const wall = down ? '#c9b792' : '#d6d9e3';
    rect(0, 0, W, D, wall);
    if (down) {
      rect(0, 0, W, 26, '#8d7a58');
      for (let x = 60; x < W; x += 150) rect(x, 26, 5, D - 96, '#b8a57e');
      rect(0, D - 70, W, 70, '#a8a56c');
      path([[0, D - 42], [W, D - 42]], '#8f8c57', 3);
    } else {
      rect(0, 0, W, 14, '#b4b8c7');
      for (let x = 30; x < W; x += 58) rect(x, 14, 20, D - 78, '#dfe2ea');
      rect(0, D - 64, W, 64, '#8a6a55');
      for (let x = 20; x < W; x += 118) path([[x, D - 64], [x - 16, D]], '#775946', 3);
    }
    // The window and the hour outside.
    const wx = wide + 118;
    rect(wx - 8, 62, 146, 122, down ? '#7a6746' : '#f5f6fa', 4);
    const sky = ctx.createLinearGradient(0, 70, 0, 176);
    sky.addColorStop(0, light.sky);
    sky.addColorStop(1, light.low);
    ctx.fillStyle = sky;
    ctx.fillRect(wx, 70, 130, 106);
    rect(wx + 62, 70, 6, 106, down ? '#7a6746' : '#f5f6fa');
    if (down) {
      waves(wide - 30, 20, 1, 120, 'rgba(90,60,20,0.42)');
      if (m.n === 4 || m.n === 5) fridge(wide - 220, D - 24, 1.1);
      else {
        rect(wide - 262, D - 74, 84, 52, '#7d5c38', 5);
        rect(wide - 250, D - 104, 34, 30, '#3f4a63', 4);
        oval(wide - 198, D - 76, 13, 6, '#f4f1ea');
      }
      at(wide - 20, D - 16, 1.22, () => man(m.n === 2 && line.includes('ほうき')));
    } else {
      rect(wide - 240, 74, 60, 78, '#a58a5a', 3);
      rect(wide - 233, 81, 46, 64, '#f5f1e6');
      oval(wide - 210, 110, 13, 18, '#6d8f86');
      rect(wide - 258, D - 124, 96, 10, '#5c4334', 3);
      rect(wide - 250, D - 116, 8, 92, '#5c4334');
      rect(wide - 178, D - 116, 8, 92, '#5c4334');
      rect(wide - 220, D - 160, 20, 38, '#f5f6fa', 8);
      path([[wide - 210, D - 158], [wide - 216, D - 196]], '#4d8a5b', 4);
      oval(wide - 217, D - 202, 12, 12, '#c4532d');
      waves(wide - 90, D - 24, -1, 100, 'rgba(60,40,70,0.4)');
      at(wide + 26, D - 14, 1.16, woman);
    }
    if (knocking) {
      // Dust from the ceiling at each knock.
      for (let i = 0; i < 9; i++) {
        const f = (m.since * 1.1 + i * 0.13) % 1;
        oval(wide - 170 + ((i * 5) % 9) * 38, 30 + f * 130, 3.4, 3.4, `rgba(255,250,235,${(1 - f).toFixed(2)})`);
      }
    }
  } else {
    // The whole house, cut open.
    const sky = ctx.createLinearGradient(0, 0, 0, D);
    sky.addColorStop(0, light.sky);
    sky.addColorStop(1, light.low);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, D);
    rect(0, D - 18, W, 18, mix('#8d8a6b', '#131a38', light.dark * 0.6));
    const w = 400;
    const x0 = wide - w / 2 - 36;
    const f = (D - 56) / 3;
    const y = [D - 18 - f, D - 18 - f * 2, D - 18 - f * 3];
    rect(x0 - 12, y[2] - 12, w + 24, f * 3 + 12, '#d9d2c3', 4);
    rect(x0 - 24, y[2] - 24, w + 48, 16, '#5b4a45', 4);
    rect(x0, y[2] + 6, w, f - 12, '#d6d9e3');
    rect(x0, y[0] + 6, w, f - 12, '#c9b792');
    const known = m.n > 9 || (m.n === 9 && m.said >= 2);
    rect(x0, y[1] + 6, w, f - 12, known ? '#efe6cf' : '#23242c');
    waves(x0 + w / 2, y[1] + 8, -1, 46, known ? 'rgba(60,40,20,0.5)' : 'rgba(60,40,20,0.35)');
    waves(x0 + w / 2, y[0] - 4, 1, 46, 'rgba(60,40,20,0.35)');
    const k = f / 268;
    if (known) {
      // An empty room, one chair, and on the chair a loudspeaker.
      const cx = x0 + w / 2;
      const fy = y[0] - 7;
      const beat = still ? 0 : Math.sin(t * 17) * 2 * knob;
      path([[cx - 24, fy], [cx - 20, fy - 30], [cx + 20, fy - 30], [cx + 24, fy]], '#8a6a55', 5);
      rect(cx - 21, fy - 82, 42, 50, '#2b2d36', 5);
      oval(cx, fy - 50, 13 + beat, 13 + beat, '#8f94a3');
      oval(cx, fy - 50, 5, 5, '#2b2d36');
      oval(cx, fy - 71, 5, 5, '#8f94a3');
    } else if (m.n === 7) word('2階', x0 + w / 2, y[1] + f / 2 + 9, 25, '#8f94a3');
    fridge(x0 + 338, y[2] + f - 7, k * 1.05);
    at(x0 + 120, y[2] + f - 7, k * 0.86, woman);
    at(x0 + 236, y[0] + f - 7, k * 0.98, () => man(false));
    if (m.n === 10) {
      for (let i = 0; i < 6; i++) rect(x0 + 164 + i * 17, y[2] + f - 18, 13, 11, ['#c4532d', '#e7c66b', '#4d8a5b'][i % 3], 3);
      for (let i = 0; i < 5; i++) rect(x0 + 96 + i * 17, y[0] + f - 18, 13, 11, ['#c4532d', '#e7c66b', '#4d8a5b'][i % 3], 3);
    }
    // The outside stairs, and the landlord at the door of the 2nd floor.
    const sx = x0 + w + 12;
    rect(sx, y[0] - 4, 92, 9, '#8f94a3');
    rect(sx + 84, y[0] - 4, 8, f + 4, '#8f94a3');
    rect(sx - 7, y[1] + 18, 12, f - 22, '#7a5a3f', 3);
    if (m.n === 8 || m.n === 9) at(sx + 50, y[0] - 4, 0.88, landlord);
  }

  // The desk of the station
  rect(0, D, W, 148, '#1a1c24');
  rect(0, D, W, 6, '#33363f');
  const labels = ['マイク', '試', '曲'];
  const levels = [0.7, knob, 0.4];
  const bx = wide - 60;
  levels.forEach((v, i) => {
    const x = bx + i * 96;
    word(String(i + 1), x - 32, D + 38, 23, '#a2a5b1');
    rect(x - 4, D + 20, 8, 84, '#07080b', 4);
    for (let j = 0; j <= 4; j++) path([[x + 13, D + 22 + j * 20], [x + 21, D + 22 + j * 20]], '#4a4e5b', 2);
    rect(x - 17, D + 90 - v * 72, 34, 20, '#e8e9ee', 5);
    path([[x - 11, D + 100 - v * 72], [x + 11, D + 100 - v * 72]], '#8f94a3', 3);
    rect(x - 29, D + 115, 58, 23, '#e9e2cb', 2);
    word(labels[i], i === 1 ? x - 15 : x, D + 132, 15, '#3c3a35');
    // Two of its three characters have rubbed off.
    if (i === 1) {
      rect(x - 4, D + 124, 9, 2, '#cfc7ad');
      rect(x + 10, D + 129, 11, 2, '#cfc7ad');
    }
  });
  const ringing = m.said >= 0 && m.voice !== undefined;
  const px = wide - 206;
  rect(px - 56, D + 62, 112, 60, '#3a3e4b', 12);
  oval(px, D + 92, 21, 21, '#e8e9ee');
  for (let i = 0; i < 8; i++) oval(px + Math.cos(i * 0.78) * 14, D + 92 + Math.sin(i * 0.78) * 14, 2.8, 2.8, '#3a3e4b');
  oval(px + 43, D + 76, 5, 5, ringing ? '#ffe14a' : '#5d616e');
  path([[px - 40, D + 50], [px + 40, D + 50]], '#565b6a', 14);
  oval(px - 46, D + 54, 14, 12, '#565b6a');
  oval(px + 46, D + 54, 14, 12, '#565b6a');
  if (m.n === 4) {
    rect(wide + 218, D + 30, 74, 74, '#f3e9a8', 2);
    word('2分', wide + 255, D + 62, 19, '#3c3a35');
    word('休み', wide + 255, D + 87, 19, '#3c3a35');
  }
}

/** The still for an episode: its last scene. */
export const lastMoment = (n: number): SerialMoment => ({ n, said: EPISODES[n - 1].lines.trim().split('\n').length, since: 9 });
