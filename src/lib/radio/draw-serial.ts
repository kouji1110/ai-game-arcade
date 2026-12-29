/**
 * The picture of つづきの電話 「上の階がうるさい」: the flat of whoever is on the telephone, above the desk
 * of the station with its three sliders. Slider 2 moves when the 当直 says so; nothing points at it.
 */
import { lerp } from '../film/engine';
import { outdoors } from './draw';
import { TAU, lit, penOn, shade, type Dot } from './kasa/pen';
import { formsOn, litPen, still as sheet, townBehind } from './near';
import type { Voice } from './cast';
import { isKnock, type SerialMoment } from './serial';
import { UE, sceneAt } from './ue';
import { mulberry } from './rng';
import { skyAt, whoSays } from './schedule';

const INK = '#1b1b22';
type Pt = readonly [number, number];

/** `sec` is Unix seconds: it gives the light outside and the movement. */
export function drawSerial(ctx: CanvasRenderingContext2D, width: number, height: number, sec: number, m: SerialMoment, still = false): void {
  if (!width || !height) return;
  const s = Math.min(height / 560, width / 620);
  const W = width / s;
  const H = height / s;
  const D = H - 148;
  const t = still ? 0 : sec;
  const scene = sceneAt(m.n, m.said);
  const before = sceneAt(m.n, m.said - 1);
  const knob = still ? scene.knob : lerp(before.knob, scene.knob, Math.min(1, m.since / 1.4));
  const line = m.said >= 0 ? whoSays(UE.script(m.n)[m.said] ?? '').text : '';
  const knocking = isKnock(line) && m.since < 2.4;
  const sky = skyAt(sec);
  const { dark } = outdoors(sec, sky).light;

  const wide = W / 2;
  const { stage } = scene;
  const down = stage === 'down';
  /** The window of the two rooms, and the hour outside it. */
  const pane = { x: wide + 118, y: 70, w: 130, h: 106 };
  const known = m.n > 9 || (m.n === 9 && m.said >= 2);

  if (stage === 'house') townBehind(ctx, 0, 0, width, D * s, sec, sky, still, { x: 700, y: 520, zoom: 1.05, bare: true });
  else if (stage !== 'office') townBehind(ctx, pane.x * s, pane.y * s, pane.w * s, pane.h * s, sec, sky, still, { x: down ? 1180 : 500, y: down ? 520 : 420, zoom: 2.3, bare: true });
  sheet(ctx, width, height, `ue|${stage}|${known}|${dark > 0.4}`, (own) => {
    own.setTransform(s, 0, 0, s, 0, 0);
    own.lineCap = 'round';
    own.lineJoin = 'round';
    rooms(own);
  });
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const pen = penOn(ctx);
  const { form, ball, limb } = formsOn(pen, 1);
  const { rect } = pen;
  const oval = (x: number, y: number, rx: number, ry: number, fill: string) => pen.oval(x, y, rx, ry, fill);
  const path = (pts: readonly Pt[], stroke: string, w: number) => pen.line(pts, stroke, w);
  const word = (text: string, x: number, y: number, size: number, fill: string) => {
    ctx.textBaseline = 'alphabetic';
    pen.text(text, x, y, size, fill);
  };
  /** The radio coming through a ceiling (`way` 1) or up through a floor (-1). */
  const waves = (x: number, y: number, way: 1 | -1, size: number, stroke: string) => {
    if (knob <= 0) return;
    const rings = 2 + Math.round(knob * 3);
    for (let i = 0; i < rings; i++) {
      const r = size * (0.3 + i * 0.32) + Math.sin(t * 7 + i) * 3 * knob;
      pen.arc(x, y, r, way > 0 ? 0.24 * Math.PI : 1.24 * Math.PI, way > 0 ? 0.76 * Math.PI : 1.76 * Math.PI, stroke, 3 + knob * 4);
    }
  };
  /** Inside a transform: the origin is where a person sits or stands, 1 = the close view. */
  const at = (x: number, y: number, k: number, draw: () => void) => pen.at(x, y, 0, draw, k);
  const says = (v: Voice) => m.voice === v && (still || Math.sin(t * 17) > -0.2);
  const eye = (x: number, y: number, k: number) => {
    oval(x, y, 3.6 * k, 4.2 * k, INK);
    oval(x + 1.2 * k, y - 1.5 * k, 1.1 * k, 1.1 * k, '#ffffff');
  };

  // The man of the 1st floor: wide, in a vest and a belly band, always looking at the ceiling.
  const man = (broom: boolean) => {
    const skin = '#e0ad88';
    const breath = still ? 0 : Math.sin(t * 2.1) * 1.4;
    oval(-6, 2, 104, 12, 'rgba(40,24,20,0.3)');
    if (broom) {
      const push = still ? 0 : Math.max(0, Math.sin(t * 9)) * 14;
      limb([[92, -20], [92, -196 - push]], '#b08a55', 8);
      form([[74, -194 - push], [110, -194 - push], [121, -238 - push], [63, -238 - push]], '#d8b25c', 4, 2);
      for (let i = 0; i < 6; i++) path([[80 + i * 5, -200 - push], [70 + i * 9, -236 - push]], '#b08c3e', 1.8);
      rect(76, -204 - push, 32, 6, '#a3402f', 2);
    }
    form([[-92, 0], [-80, -20], [-40, -32], [40, -32], [80, -20], [92, 0], [40, 5], [-40, 5]], '#5a6480', 9, 2);
    pen.flow([[-34, -4], [-4, -16], [30, -4]], '#434b64', 3);
    form([[-60, -26], [-72, -66], [-62, -106], [-34, -123], [34, -123], [62, -106], [72, -66 + breath], [60, -26]], '#f4f1ea', 13, 2.4);
    pen.blob([[-24, -124], [0, -104], [24, -124], [10, -130], [-10, -130]], skin);
    for (const e of [-1, 1]) pen.flow([[e * 52, -92], [e * 47, -72], [e * 50, -54]], '#d3cdbf', 2);
    form([[-68, -52], [0, -46 + breath], [68, -52], [64, -25], [0, -20 + breath], [-64, -25]], '#b0783c', 9, 2);
    for (const y of [-44, -36, -28]) pen.flow([[-62, y], [0, y + 5 + breath], [62, y]], '#8f5e2b', 1.6);
    limb([[-58, -102], [-88, -68], [-76, -48], [-50, -34]], skin, 22);
    ball(-48, -34, 13, 11, skin);
    limb([[58, -102], [broom ? 92 : 88, -80], [broom ? 92 : 78, -100], [broom ? 92 : 50, broom ? -94 : -140]], skin, 22);
    ball(broom ? 92 : 47, broom ? -98 : -146, 12, 13, skin);
    if (!broom) {
      form([[38, -184], [50, -186], [54, -160], [52, -124], [40, -122], [43, -152]], '#24252d', 4, 2);
    }
    form([[-15, -138], [15, -138], [18, -116], [-18, -116]], shade(skin, 0.16), 2, 0);
    pen.at(0, -128, -0.12, () => {
      for (const e of [-1, 1]) ball(e * 39, -27, 8, 11, skin);
      form([[-38, -30], [-34, -54], [-16, -65], [16, -65], [34, -54], [38, -30], [34, -7], [18, 6], [-18, 6], [-34, -7]], skin, 9, 2.4);
      for (const e of [-1, 1]) form([[e * 39, -46], [e * 41, -30], [e * 38, -18], [e * 31, -26], [e * 32, -44]], '#4a4038', 2, 0);
      pen.flow([[-5, -63], [-9, -72], [-15, -76]], '#4a4038', 2.6);
      pen.flow([[4, -64], [8, -73], [5, -80]], '#4a4038', 2.6);
      for (const y of [-55, -50]) pen.flow([[-14, y], [0, y - 2.4], [14, y]], shade(skin, 0.26), 1.7);
      path([[-28, -47], [-9, -39]], '#2c2422', 6.4);
      path([[28, -47], [9, -39]], '#2c2422', 6.4);
      eye(-15, -33, 1.05);
      eye(15, -33, 1.05);
      for (const e of [-24, 24]) oval(e, -19, 8, 5, 'rgba(206,84,62,0.3)');
      ball(0, -22, 10, 8, '#d99a78');
      // Unshaven
      for (let i = 0; i < 22; i++) oval(-24 + (i % 11) * 4.8, -9 + Math.floor(i / 11) * 7 + Math.abs(5 - (i % 11)) * -0.9, 0.9, 0.9, 'rgba(60,44,40,0.5)');
      if (says('kohaku')) {
        oval(0, -7, 12, 8, '#6b2b26');
        rect(-7, -14, 14, 4, '#f3ead8', 1.5);
        oval(0, -2.4, 6, 3, '#c4625a');
      } else pen.flow([[-12, -5], [0, -10], [12, -5]], '#6b2b26', 4);
    });
  };
  // The woman of the 3rd floor: long and narrow, not a hair out of place.
  const woman = () => {
    const skin = '#f0d3bd';
    const cloth = '#7a3350';
    oval(-4, 1, 62, 9, 'rgba(40,24,30,0.3)');
    limb([[-23, -140], [-44, -112], [-44, -88], [-10, -68]], cloth, 16);
    form([[-50, 0, 1], [-38, -50], [-27, -96], [-27, -140], [-20, -151], [20, -151], [27, -140], [27, -96], [38, -50], [50, 0, 1]], cloth, 9, 2.4);
    for (const [x, y] of [[-20, -52], [18, -46], [-6, -30]] as const) pen.flow([[x, -90], [x * 1.4, y], [x * 1.9, -2]], shade(cloth, 0.24), 2);
    path([[0, -146], [0, -4]], shade(cloth, 0.3), 2);
    for (const y of [-128, -106, -84, -62]) ball(0, y, 3.8, 3.8, '#e7c66b');
    form([[-15, -152], [0, -140], [15, -152], [10, -158], [-10, -158]], '#f3ead8', 2, 0);
    ball(-10, -68, 8, 7, skin);
    limb([[23, -140], [50, -112], [44, -146], [31, -184]], cloth, 16);
    ball(31, -190, 8, 10, skin);
    form([[25, -222], [35, -224], [38, -200], [36, -174], [26, -174], [30, -200]], '#f3f4f6', 3, 1.6);
    form([[-8, -178], [8, -178], [10, -150], [-10, -150]], shade(skin, 0.14), 2, 0);
    form([[-25, -206], [-21, -226], [0, -236], [21, -226], [25, -206], [18, -184], [6, -170], [-6, -170], [-18, -184]], skin, 6, 2);
    form([[-27, -203], [-26, -224], [-12, -240], [12, -240], [26, -224], [27, -203], [19, -217], [0, -224], [-18, -217]], '#3d4152', 6, 2.4);
    for (const x of [-14, -5, 6, 15]) pen.flow([[x * 0.8, -239], [x * 1.15, -230], [x * 1.3, -220]], '#5b6076', 1.4);
    ball(0, -253, 17, 15, '#3d4152');
    pen.flow([[-12, -252], [0, -259], [12, -252]], '#5b6076', 1.6);
    path([[-19, -249], [22, -264]], '#c9a23f', 3.6);
    ball(24, -265, 4, 4, '#d2503a');
    for (const e of [-10, 10]) {
      pen.flow([[e - 5, -203], [e, -201], [e + 5, -203.6]], INK, 2.4);
      pen.flow([[e - 6, -215], [e, -218], [e + 6, -215]], '#3d4152', 1.8);
      ctx.strokeStyle = '#3d4152';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(e - 8.6, -210, 17, 13, 5.5);
      ctx.stroke();
      oval(e * 1.5, -190, 5, 3, 'rgba(214,98,98,0.24)');
    }
    path([[-1.4, -204], [1.4, -204]], '#3d4152', 2);
    pen.flow([[0, -200], [2.6, -192], [-1, -190]], shade(skin, 0.24), 1.6);
    if (says('metan')) oval(0, -181, 5.4, 5, '#8d2c3a');
    else pen.flow([[-5.4, -181], [0, -182.4], [5.4, -181]], '#a63648', 3);
    for (const e of [-26, 26]) ball(e, -192, 2.8, 3.6, '#e7c66b');
  };
  // The landlord: small and round under a big hat, with every key of the house. On the telephone the arm on its side holds the receiver, the other one the keys.
  const landlord = (calls = false) => {
    const skin = '#dcae8c';
    const wool = '#4f7050';
    oval(-3, 2, 40, 6, 'rgba(30,30,24,0.3)');
    for (const e of [-11, 11]) form([[e - 8, -6], [e + 7, -6], [e + 9, 2], [e - 9, 2]], '#3a2c26', 2, 1);
    form([[-34, -26], [-30, -56], [-12, -68], [12, -68], [30, -56], [34, -26], [22, -4], [-22, -4]], wool, 7, 1.6);
    for (let i = 0; i < 4; i++) pen.flow([[-31, -18 - i * 11], [0, -12 - i * 11], [31, -18 - i * 11]], shade(wool, 0.16), 1.2);
    for (const y of [-36, -24, -12]) oval(2, y, 1.9, 1.9, '#d9b34c');
    ball(0, -74, 20, 18, skin);
    form([[-18, -72], [-9, -66], [0, -68], [9, -66], [18, -72], [15, -54], [0, -42], [-15, -54]], '#f0eee8', 4, 0);
    for (const x of [-7, 0, 7]) pen.flow([[x, -62], [x * 0.8, -55], [x * 0.6, -50]], '#cfcac0', 1.2);
    oval(0, -84, 34, 6.4, '#2c2a27');
    form([[-20, -86, 1], [-18, -104], [-6, -108], [8, -106], [18, -104], [20, -86, 1]], '#45423c', 5, 1.6);
    rect(-20, -91, 40, 5, '#a3402f');
    for (const e of [-7, 7]) eye(e, -75, 0.62);
    for (const e of [-7, 7]) pen.flow([[e - 4, -79.5], [e, -81], [e + 4, -79.5]], '#f0eee8', 2);
    ball(0, -69, 4, 3.4, '#cf8f70');
    if (says('sorin')) oval(0, -61, 4.6, 3.4, '#6b2b26');
    const e = calls ? 1 : -1;
    limb([[e * 27, -48], [e * 38, -44], [e * 46, -34]], wool, 12);
    ball(e * 48, -33, 6, 6, skin);
    pen.arc(e * 53, -24, 9, 0, TAU, '#c9a23f', 3);
    for (const x of [-7, 0, 7]) {
      path([[e * 53 + x, -15], [e * 53 + x, -2]], '#c9a23f', 2.6);
      path([[e * 53 + x, -4], [e * 53 + x + 4, -4]], '#c9a23f', 2.2);
    }
    if (!calls) return;
    // The cord from the table, the receiver from his ear to his beard, then shoulder, elbow, wrist, and the fingers round it.
    pen.flow([[-80, -29], [-64, -15], [-42, -17], [-25, -36], [-17, -54]], '#24252d', 1.7);
    form([[-24, -82], [-17, -82], [-17, -74], [-21, -67], [-14, -60], [-13, -53], [-20, -52], [-27, -60], [-28, -72]], '#24252d', 3, 1);
    limb([[-25, -47], [-45, -40], [-29, -64]], wool, 12);
    ball(-26, -67, 6.4, 6, skin);
    for (const y of [-70.5, -67, -63.5]) oval(-22, y, 3.4, 1.9, shade(skin, 0.1));
  };
  const fridge = (x: number, y: number, k: number) =>
    at(x, y, k, () => {
      const shake = still ? 0 : Math.sin(t * 40) * 0.7;
      oval(-4, 1, 46, 6, 'rgba(30,24,30,0.3)');
      form([[-34 + shake, 0, 1], [-34 + shake, -142], [-28 + shake, -150], [28 + shake, -150], [34 + shake, -142], [34 + shake, 0, 1]], '#dfe8e4', 9, 2);
      rect(-34 + shake, -100, 68, 3, '#a3b2ae');
      rect(18 + shake, -134, 6, 24, '#8d9a97', 3);
      rect(18 + shake, -88, 6, 34, '#8d9a97', 3);
      rect(-24 + shake, -138, 14, 5, '#c4402f', 1);
      pen.poly([[-22 + shake, -80], [-6 + shake, -82], [-5 + shake, -64], [-21 + shake, -62]], '#fff6d8');
      oval(-14 + shake, -81, 2.6, 2.6, '#d2503a');
    });

  if (stage === 'office') {
    at(wide + 96, D - 22, 2.35, () => landlord(true));
  } else if (stage !== 'house') {
    if (down) {
      waves(wide - 30, 20, 1, 120, 'rgba(90,60,20,0.42)');
      if (m.n === 4 || m.n === 5) fridge(wide - 220, D - 24, 1.1);
      else {
        // A chest with the evening's sake and a dish
        oval(wide - 226, D - 21, 58, 8, 'rgba(40,24,20,0.3)');
        form([[wide - 264, D - 74, 1], [wide - 176, D - 74, 1], [wide - 176, D - 22, 1], [wide - 264, D - 22, 1]], '#8a6640', 6, 2);
        rect(wide - 256, D - 49, 72, 2, '#5f4326');
        for (const y of [D - 61, D - 35]) rect(wide - 228, y, 16, 4, '#3a2a1c', 2);
        form([[wide - 252, D - 74, 1], [wide - 253, D - 100], [wide - 245, D - 110], [wide - 245, D - 122], [wide - 235, D - 122], [wide - 235, D - 110], [wide - 227, D - 100], [wide - 228, D - 74, 1]], '#3f5a4c', 4, 2);
        rect(wide - 251, D - 98, 22, 16, '#f3ead2', 1);
        oval(wide - 199, D - 77, 16, 5, '#d8d2c4');
        oval(wide - 199, D - 78.4, 13, 3.4, '#f7f3ea');
        for (const [x, y] of [[-6, -1], [0, -3], [6, -1]] as const) oval(wide - 199 + x, D - 79 + y, 3.4, 2.4, '#7c9a4c');
      }
      at(wide - 20, D - 16, 1.22, () => man(m.n === 2 && line.includes('ほうき')));
    } else {
      waves(wide - 90, D - 24, -1, 100, 'rgba(60,40,70,0.4)');
      at(wide + 26, D - 14, 1.16, woman);
    }
    if (knocking) {
      // Dust from the ceiling at each knock.
      for (let i = 0; i < 13; i++) {
        const f = (m.since * 1.1 + i * 0.13) % 1;
        oval(wide - 170 + ((i * 5) % 13) * 28, 30 + f * 140, 2 + (i % 3), 2 + (i % 3), `rgba(255,250,235,${(1 - f).toFixed(2)})`);
      }
    }
  } else {
    // The whole house, cut open.
    const { w, x0, f, y } = house();
    waves(x0 + w / 2, y[1] + 8, -1, 46, known ? 'rgba(60,40,20,0.5)' : 'rgba(60,40,20,0.35)');
    waves(x0 + w / 2, y[0] - 4, 1, 46, 'rgba(60,40,20,0.35)');
    const k = f / 268;
    if (known) {
      // An empty room, one chair, and on the chair a loudspeaker.
      const cx = x0 + w / 2;
      const fy = y[0] - 7;
      const beat = still ? 0 : Math.sin(t * 17) * 2 * knob;
      oval(cx, fy, 34, 4, 'rgba(60,40,24,0.34)');
      for (const e of [-1, 1]) limb([[cx + e * 20, fy - 30], [cx + e * 24, fy]], '#8a6a55', 5);
      rect(cx - 25, fy - 33, 50, 5, '#a88468', 2);
      form([[cx - 22, fy - 83, 1], [cx + 22, fy - 83, 1], [cx + 22, fy - 33, 1], [cx - 22, fy - 33, 1]], '#34363f', 4, 1.6);
      oval(cx, fy - 50, 14 + beat, 14 + beat, '#6f7484');
      oval(cx, fy - 50, 10 + beat, 10 + beat, '#a4a9b8');
      oval(cx, fy - 50, 4.4, 4.4, '#2b2d36');
      oval(cx, fy - 72, 5.4, 5.4, '#a4a9b8');
    } else if (m.n === 7) word('2階', x0 + w / 2, y[1] + f / 2 + 9, 25, '#8f94a3');
    fridge(x0 + 338, y[2] + f - 7, k * 1.05);
    at(x0 + 120, y[2] + f - 7, k * 0.86, woman);
    at(x0 + 236, y[0] + f - 7, k * 0.98, () => man(false));
    if (m.n === 10)
      for (const [n, bx, by] of [[6, x0 + 164, y[2]], [5, x0 + 96, y[0]]] as const)
        for (let i = 0; i < n; i++) form([[bx + i * 17, by + f - 7, 1], [bx + i * 17, by + f - 18, 1], [bx + 13 + i * 17, by + f - 18, 1], [bx + 13 + i * 17, by + f - 7, 1]], ['#c4532d', '#e7c66b', '#4d8a5b'][i % 3], 2, 1);
    // The landlord at the door of the 2nd floor.
    if (m.n === 8 || m.n === 9) at(x0 + w + 62, y[0] - 4, 0.88, landlord);
  }

  function house() {
    const w = 400;
    const f = (D - 56) / 3;
    return { w, x0: wide - w / 2 - 36, f, y: [D - 18 - f, D - 18 - f * 2, D - 18 - f * 3] };
  }

  /** What stands still in each of the four places. */
  function rooms(own: CanvasRenderingContext2D) {
    const night = dark > 0.4;
    const p = penOn(own);
    const q = formsOn(p, 1);
    const rnd = mulberry(17);
    const planks = (x: number, y: number, w: number, h: number, wood: string, gap: number, lean = 0) => {
      p.rect(x, y, w, h, wood);
      for (let a = x + gap * 0.4; a < x + w; a += gap) p.line([[a, y], [a - lean, y + h]], shade(wood, 0.3), 1.8);
      for (let i = 0; i < (w * h) / 900; i++) {
        const [a, b] = [x + rnd() * w, y + 3 + rnd() * (h - 6)];
        p.line([[a, b], [Math.min(x + w, a + 14 + rnd() * 30), b]], i % 2 ? lit(wood, 0.14) : shade(wood, 0.12), 1.2);
      }
    };
    /** Tatami: mats with their cloth edges. */
    const mats = (y: number, h: number) => {
      p.rect(0, y, W, h, '#b5b277');
      for (let a = 0; a < h; a += 3) p.line([[0, y + a], [W, y + a]], a % 2 ? '#a9a66b' : '#bfbc84', 1);
      p.rect(0, y + h * 0.5, W, 5, '#4f5a3c');
      for (let x = 90; x < W; x += 230) p.poly([[x, y], [x + 5, y], [x - 5, y + h * 0.5], [x - 11, y + h * 0.5]], '#4f5a3c');
    };
    const lamp = (x: number, y: number) => {
      p.line([[x, 0], [x, y]], '#3a3630', 2.6);
      q.form([[x - 34, y + 22, 1], [x - 14, y], [x + 14, y], [x + 34, y + 22, 1]], '#f0dfae', 4, 2);
      p.oval(x, y + 22, 34, 5, night ? '#fff6d0' : '#e9e0c4');
      p.glow(x, y + 30, 300, '255,226,150', night ? 0.5 : 0.24);
    };
    /** The corners of a room sink into shade. */
    const corners = (deep: number) => {
      for (const [x0, x1] of [[0, W * 0.26], [W, W * 0.74]] as const) {
        const g = own.createLinearGradient(x0, 0, x1, 0);
        g.addColorStop(0, `rgba(34,20,40,${deep})`);
        g.addColorStop(1, 'rgba(34,20,40,0)');
        own.fillStyle = g;
        own.fillRect(0, 0, W, D);
      }
    };
    const frame = (tone: string) => {
      const { x, y, w, h } = pane;
      p.poly([[x + 18, y], [x + 40, y], [x + 8, y + h], [x, y + h], [x, y + h * 0.6]], 'rgba(255,255,255,0.13)');
      for (const [a, b, c, d] of [[x - 9, y - 9, w + 18, 9], [x - 9, y, 9, h], [x + w, y, 9, h], [x + w / 2 - 3.5, y, 7, h]] as const) {
        p.rect(a, b, c, d, tone);
        p.rect(a, b, d > c ? 2 : c, d > c ? d : 2, lit(tone, 0.4));
      }
      q.form([[x - 16, y + h, 1], [x + w + 16, y + h, 1], [x + w + 16, y + h + 11, 1], [x - 16, y + h + 11, 1]], tone, 3, 1.6);
    };
    /** The wall all round the window, which stays open to what is behind this sheet. */
    const wall = (paint: () => void) => {
      own.save();
      own.beginPath();
      own.rect(0, 0, W, D);
      own.rect(pane.x, pane.y, pane.w, pane.h);
      own.clip('evenodd');
      paint();
      own.restore();
    };

    if (stage === 'office') {
      // The landlord's own front room, with the keys of the house on their hooks.
      p.rect(0, 0, W, D, '#b7c4ac');
      for (let x = 18; x < W; x += 46) for (let y = 26 + ((x / 46) % 2) * 22; y < D - 90; y += 44) {
        p.oval(x, y, 3, 5, '#a5b499');
        p.oval(x, y + 7, 1.4, 3, '#a5b499');
      }
      planks(0, D - 74, W, 74, '#84694a', 88, 14);
      p.rect(0, D - 86, W, 14, '#a08a68');
      p.rect(0, D - 86, W, 2.6, '#c6b391');
      const bx = wide - 210;
      p.rect(bx - 5, 80, 176, 128, 'rgba(40,40,30,0.24)', 6);
      q.form([[bx, 74, 1], [bx + 176, 74, 1], [bx + 176, 200, 1], [bx, 200, 1]], '#7a5a3f', 5, 2.4);
      planks(bx + 10, 84, 156, 106, '#ab865f', 52);
      for (let i = 0; i < 3; i++) {
        const x = bx + 40 + i * 48;
        p.oval(x - 4, 146, 9, 26, 'rgba(50,30,14,0.2)');
        q.ball(x, 107, 4.4, 4.4, '#3c3a35');
        p.arc(x, 121, 11, 0, TAU, '#a8842c', 5);
        p.arc(x, 120.4, 11, 0, TAU, '#e3c05c', 3);
        p.line([[x, 132], [x, 170]], '#a8842c', 6);
        p.line([[x + 0.6, 132], [x + 0.6, 169]], '#e3c05c', 3);
        for (const [y, len] of [[168, 9], [157, 7]] as const) p.line([[x, y], [x + len, y]], '#d9b34c', 5);
      }
      // An old table telephone, off the hook.
      p.oval(wide - 124, D - 15, 66, 8, 'rgba(40,24,16,0.32)');
      for (const x of [wide - 164, wide - 93]) p.rect(x, D - 68, 9, 52, '#5c4334');
      q.form([[wide - 178, D - 79, 1], [wide - 70, D - 79, 1], [wide - 70, D - 66, 1], [wide - 178, D - 66, 1]], '#7a5a44', 3, 2);
      p.oval(wide - 124, D - 80, 44, 5, '#f3ead8');
      q.form([[wide - 160, D - 80], [wide - 150, D - 112], [wide - 98, D - 112], [wide - 88, D - 80]], '#2b2d36', 5, 2.4);
      p.oval(wide - 124, D - 95, 14, 13, '#e8e9ee');
      for (let i = 0; i < 8; i++) p.oval(wide - 124 + Math.cos(i * 0.78) * 9, D - 95 + Math.sin(i * 0.78) * 8.4, 1.9, 1.9, '#2b2d36');
      lamp(wide - 14, 38);
      corners(0.3);
    } else if (down) {
      wall(() => {
        p.rect(0, 0, W, D, '#cdbb95');
        for (let i = 0; i < 260; i++) p.oval(rnd() * W, 26 + rnd() * (D - 96), 1 + rnd() * 1.6, 0.8, i % 2 ? '#c0ad85' : '#d8c8a6');
        planks(0, 0, W, 26, '#8d7a58', 120);
        p.rect(0, 26, W, 7, 'rgba(50,34,20,0.26)');
        for (let x = 60; x < W; x += 150) {
          p.rect(x, 26, 9, D - 96, '#8f7549');
          p.rect(x + 6.4, 26, 2.6, D - 96, '#6f5835');
        }
        p.rect(0, D - 78, W, 9, '#7d6640');
      });
      mats(D - 70, 70);
      frame('#8a7450');
      // A calendar
      const cx = wide - 214;
      p.rect(cx - 27, 92, 56, 78, 'rgba(50,34,20,0.22)');
      p.rect(cx - 28, 88, 56, 78, '#fbf6e8');
      p.rect(cx - 28, 88, 56, 17, '#c4402f');
      for (let i = 0; i < 21; i++) p.rect(cx - 22 + (i % 7) * 6.8, 114 + Math.floor(i / 7) * 14, 3.6, 4.4, i % 7 ? '#8b8f98' : '#c4402f');
      lamp(wide - 104, 44);
      corners(0.34);
    } else if (stage === 'up') {
      wall(() => {
        p.rect(0, 0, W, D, '#d6d9e3');
        for (let x = 30; x < W; x += 58) {
          p.rect(x, 14, 20, D - 78, '#e2e5ed');
          for (let y = 40; y < D - 80; y += 46) {
            p.oval(x + 10, y, 3, 6.4, '#c3b2c8');
            for (const e of [-1, 1]) p.oval(x + 10 + e * 5, y + 8, 4.4, 2.2, '#b9c4bb', e * 0.6);
          }
        }
        p.rect(0, 0, W, 14, '#eceef4');
        p.rect(0, 14, W, 5, 'rgba(50,40,80,0.18)');
        p.rect(0, D - 80, W, 17, '#eceef4');
        p.rect(0, D - 80, W, 2.4, '#ffffff');
      });
      planks(0, D - 64, W, 64, '#96745c', 118, 16);
      frame('#f5f6fa');
      // Curtains, tied back
      for (const e of [-1, 1]) {
        const ex = e < 0 ? pane.x - 6 : pane.x + pane.w + 6;
        q.form([[ex - e * 18, 54, 1], [ex + e * 22, 54, 1], [ex + e * 24, 120], [ex + e * 20, 134], [ex + e * 25, 192, 1], [ex + e * 4, 192, 1], [ex + e * 10, 134], [ex + e * 2, 100]], '#b9a3c4', 5, 0);
        p.rect(ex + (e < 0 ? -21 : 8), 130, 13, 6, '#c9a23f', 3);
      }
      p.line([[pane.x - 42, 53], [pane.x + pane.w + 42, 53]], '#c9a23f', 4);
      // A rug, a framed leaf, a little table with a single flower
      own.save();
      own.translate(wide + 10, D - 16);
      own.scale(1, 0.1);
      p.oval(0, 0, 196, 150, '#6d5a7a');
      p.oval(0, 0, 172, 118, '#8d7a9a');
      own.restore();
      p.rect(wide - 238, 78, 60, 78, 'rgba(50,40,80,0.2)', 3);
      q.form([[wide - 240, 74, 1], [wide - 180, 74, 1], [wide - 180, 152, 1], [wide - 240, 152, 1]], '#b7955c', 4, 2);
      p.rect(wide - 233, 81, 46, 64, '#f9f5ea');
      q.form([[wide - 210, 92], [wide - 197, 112], [wide - 210, 134], [wide - 223, 112]], '#6d8f86', 4, 0);
      p.line([[wide - 210, 98], [wide - 210, 138]], '#4c6a62', 1.8);
      p.oval(wide - 212, D - 23, 58, 7, 'rgba(40,24,30,0.28)');
      for (const x of [wide - 250, wide - 178]) p.rect(x, D - 116, 7, 92, '#5c4334');
      q.form([[wide - 260, D - 125, 1], [wide - 160, D - 125, 1], [wide - 160, D - 113, 1], [wide - 260, D - 113, 1]], '#7a5a44', 3, 2);
      p.poly([[wide - 236, D - 125], [wide - 184, D - 125], [wide - 194, D - 100], [wide - 210, D - 96], [wide - 226, D - 100]], '#f7f3ea');
      p.flow([[wide - 210, D - 160], [wide - 213, D - 180], [wide - 217, D - 198]], '#4d8a5b', 3.6);
      q.form([[wide - 213, D - 178], [wide - 202, D - 190], [wide - 194, D - 187], [wide - 203, D - 176]], '#5f9a68', 2, 0);
      q.form([[wide - 215, D - 162], [wide - 205, D - 162], [wide - 204, D - 146], [wide - 199, D - 134], [wide - 203, D - 125], [wide - 217, D - 125], [wide - 221, D - 134], [wide - 216, D - 146]], '#f5f6fa', 4, 1.6);
      for (let i = 0; i < 7; i++) p.oval(wide - 217 + Math.cos(i * 0.9) * 7.4, D - 203 + Math.sin(i * 0.9) * 7.4, 6.4, 5.4, i % 2 ? '#d2603c' : '#b8482a', i);
      p.oval(wide - 217, D - 203, 4, 4, '#e7c66b');
      corners(0.24);
    } else {
      const { w, x0, f, y } = house();
      const out = litPen(own, outdoors(sec, sky).wash);
      const o = formsOn(out, 1);
      // The ground before the house, and the house itself
      out.rect(0, D - 18, W, 18, '#9a937a');
      out.rect(0, D - 18, W, 3, '#c2bca0');
      out.rect(x0 - 12, y[2] - 12, w + 24, f * 3 + 12, '#e0d8c6');
      out.rect(x0 + w + 4, y[2] - 12, 8, f * 3 + 12, '#b5ab95');
      for (let i = 0; i < 60; i++) out.rect(i % 2 ? x0 - 11 : x0 + w + 1, y[2] + rnd() * f * 3, 9, 1.4, '#c6bca6');
      o.form([[x0 - 28, y[2] - 9, 1], [x0 - 12, y[2] - 28, 1], [x0 + w + 12, y[2] - 28, 1], [x0 + w + 28, y[2] - 9, 1]], '#6b5450', 4, 2);
      for (let x = x0 - 10; x < x0 + w + 16; x += 18) out.line([[x, y[2] - 27], [x + (x - wide) * 0.03, y[2] - 11]], '#54413e', 1.6);
      const room = (i: number, tone: string, floor: string, bulb: boolean) => {
        const top = y[i] + 6;
        p.rect(x0, top, w, f - 12, tone);
        p.rect(x0, top, w, 5, 'rgba(30,20,40,0.24)');
        planks(x0, y[i] + f - 13, w, 7, floor, 60);
        own.save();
        own.beginPath();
        own.rect(x0, top, w, f - 12);
        own.clip();
        if (bulb) {
          p.line([[x0 + 40, top], [x0 + 40, top + 13]], '#3a3630', 2);
          p.poly([[x0 + 28, top + 22], [x0 + 34, top + 12], [x0 + 46, top + 12], [x0 + 52, top + 22]], '#f0dfae');
          p.glow(x0 + 40, top + 24, 190, '255,226,150', 0.5);
        }
        own.restore();
      };
      room(2, '#d6d9e3', '#8a6a55', true);
      room(0, '#cbb892', '#a8a56c', true);
      room(1, known ? '#efe6cf' : '#1d1e26', known ? '#a88468' : '#14151b', false);
      if (known) p.glow(x0 + w / 2, y[1] + f * 0.6, 150, '255,240,196', 0.5);
      // The outside stairs up to the door of the 2nd floor.
      const sx = x0 + w + 12;
      for (let i = 0; i < 6; i++) out.rect(sx + 62 + i * 9, y[0] + 4 + (f / 6) * i, 26, 5, '#8f94a3');
      out.line([[sx + 74, y[0]], [sx + 128, D - 20]], '#666b7a', 5);
      out.rect(sx - 4, y[0] - 4, 98, 9, '#a2a7b6');
      out.rect(sx - 4, y[0] + 3, 98, 2.4, '#666b7a');
      for (const x of [sx + 30, sx + 88]) out.rect(x, y[0] + 4, 6, f + 2, '#7d8291');
      o.form([[sx - 7, y[1] + 18, 1], [sx + 5, y[1] + 18, 1], [sx + 5, y[0] - 4, 1], [sx - 7, y[0] - 4, 1]], '#7a5a3f', 3, 1);
      q.ball(sx + 2, y[1] + f * 0.6, 2.4, 2.4, '#d9b34c');
    }
  }

  // The desk of the station
  rect(0, D, W, 148, '#1c1e27');
  for (let y = D + 14; y < H; y += 7) path([[0, y], [W, y]], '#20222c', 1.4);
  rect(0, D - 1, W, 9, '#3d414d');
  rect(0, D - 1, W, 2, '#6b7080');
  pen.glow(wide, D + 60, 330, '255,226,170', 0.13);
  const labels = ['マイク', '試', '曲'];
  const levels = [0.7, knob, 0.4];
  const bx = wide - 60;
  levels.forEach((v, i) => {
    const x = bx + i * 96;
    word(String(i + 1), x - 32, D + 38, 23, '#a2a5b1');
    rect(x - 5, D + 19, 11, 86, '#30333e', 5);
    rect(x - 3.4, D + 21, 7, 82, '#050608', 3);
    for (let j = 0; j <= 4; j++) path([[x + 13, D + 22 + j * 20], [x + 21, D + 22 + j * 20]], '#4a4e5b', 2);
    rect(x - 15, D + 95 - v * 72, 34, 20, 'rgba(0,0,0,0.42)', 5);
    form([[x - 17, D + 91 - v * 72, 1], [x + 17, D + 91 - v * 72, 1], [x + 17, D + 110 - v * 72, 1], [x - 17, D + 110 - v * 72, 1]], '#e8e9ee', 4, 2);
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
  oval(px, D + 123, 70, 7, 'rgba(0,0,0,0.42)');
  form([[px - 62, D + 122], [px - 52, D + 84], [px - 34, D + 62], [px + 34, D + 62], [px + 52, D + 84], [px + 62, D + 122]], '#454a5a', 8, 2.4);
  oval(px, D + 93, 23, 22, '#2a2d37');
  oval(px, D + 92, 21, 20.4, '#e8e9ee');
  for (let i = 0; i < 10; i++) oval(px + Math.cos(i * 0.56 + 0.6) * 14.6, D + 92 + Math.sin(i * 0.56 + 0.6) * 14.2, 2.7, 2.7, '#3a3e4b');
  oval(px, D + 92, 7, 6.8, '#c4402f');
  if (ringing) pen.glow(px + 43, D + 80, 26, '255,225,74', 0.7);
  oval(px + 41, D + 82, 4.6, 4.6, ringing ? '#ffe14a' : '#6d7280');
  // The receiver lies on its cradle: this telephone is heard through the desk.
  for (const x of [-26, 26]) rect(px + x - 4, D + 52, 8, 12, '#2a2d37', 2);
  form([[px - 60, D + 60], [px - 62, D + 47], [px - 48, D + 41], [px, D + 45], [px + 48, D + 41], [px + 62, D + 47], [px + 60, D + 60], [px + 36, D + 58], [px + 30, D + 53], [px - 30, D + 53], [px - 36, D + 58]], '#5b6072', 5, 2.4);
  if (m.n === 4) {
    pen.poly([[wide + 222, D + 38], [wide + 294, D + 36], [wide + 298, D + 108], [wide + 224, D + 108]], 'rgba(0,0,0,0.36)');
    pen.poly([[wide + 218, D + 31], [wide + 291, D + 30], [wide + 294, D + 103], [wide + 219, D + 104]], '#f3e9a8');
    word('2分', wide + 255, D + 62, 19, '#3c3a35');
    word('休み', wide + 255, D + 87, 19, '#3c3a35');
  }
}
