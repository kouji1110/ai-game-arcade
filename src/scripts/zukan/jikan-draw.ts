/** Draws the garden of 図鑑「時間」 on a 2D canvas. The numbers of every level come from lib/zukan/jikan-scene.ts; here is only how things look. */
import { LIFE, UNIT, ease, mixRgb, sitting, woodAt, type Look, type Rgb } from '../../lib/zukan/jikan-scene';

type C = CanvasRenderingContext2D;
export interface Stage { w: number; h: number; soil: number; phone: boolean }
/** One picture: the look, and how strongly each level's own happenings show (their weight and their clock). */
export interface Frame { look: Look; acts: { id: string; a: number; t: number }[] }

const css = (c: Rgb, a = 1) => `rgb(${c[0] | 0} ${c[1] | 0} ${c[2] | 0} / ${a})`;
const rand = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const PI2 = Math.PI * 2;
const dot = (c: C, x: number, y: number, r: number, ry = r) => { c.beginPath(); c.ellipse(x, y, Math.max(0, r), Math.max(0, ry), 0, 0, PI2); c.fill(); };
const shape = (c: C, fill: string, d: string) => { c.fillStyle = fill; c.fill(new Path2D(d)); };
const line = (c: C, color: string, w: number, d: string) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(new Path2D(d)); };
const faded = (c: C, a: number, draw: () => void) => { if (a <= 0.004) return; const was = c.globalAlpha; c.globalAlpha = was * clamp(a); draw(); c.globalAlpha = was; };

/** Height of a range of hills at x: three waves and some jags. */
const ridge = (x: number, n: number) => 0.5 + 0.28 * Math.sin(x / (190 + n * 40) + n * 2.1) + 0.14 * Math.sin(x / 71 + n) + 0.08 * Math.abs(Math.sin(x / 23 + n * 3));

let grain: CanvasPattern | null = null;
function grainOf(c: C) {
  if (grain) return grain;
  const tile = document.createElement('canvas');
  tile.width = tile.height = 180;
  const g = tile.getContext('2d')!;
  const data = g.createImageData(180, 180);
  for (let i = 0; i < 180 * 180; i++) { const v = rand(i) > 0.5 ? 255 : 0; data.data.set([v, v, v, rand(i + 0.5) * 15], i * 4); }
  g.putImageData(data, 0, 0);
  return (grain = c.createPattern(tile, 'repeat'));
}

const STARS = Array.from({ length: 280 }, (_, n) => ({ r: 20 + Math.sqrt(rand(n)) * 1250, a: rand(n + 0.3) * PI2, s: 0.8 + rand(n + 0.6) ** 3 * 2.6 }));
const POLE = { x: -60, y: -300 };

function sky(c: C, s: Stage, L: Look) {
  const g = c.createLinearGradient(0, 0, 0, s.h - s.soil);
  g.addColorStop(0, css(L.top)); g.addColorStop(0.82, css(L.low)); g.addColorStop(1, css(L.low));
  c.fillStyle = g; c.fillRect(0, 0, s.w, s.h);
}

function heavens(c: C, L: Look, f: Frame) {
  const pole = f.acts.find((a) => a.id === 'hokkyokusei');
  faded(c, L.stars, () => {
    c.fillStyle = '#fff6d8';
    const turn = pole ? (pole.t * PI2) / 26 : 0;
    // The sky turns about the place the axis points to: over the ages that place walks in a circle among the stars.
    for (const st of STARS) dot(c, POLE.x + Math.cos(st.a - turn * (pole?.a ?? 0)) * st.r, POLE.y + Math.sin(st.a - turn * (pole?.a ?? 0)) * st.r * 0.9, st.s);
  });
  if (pole) faded(c, pole.a, () => {
    const a = (pole.t * PI2) / 26;
    c.strokeStyle = 'rgb(255 246 216 / 0.35)'; c.lineWidth = 1.5; c.setLineDash([3, 8]);
    c.beginPath(); c.arc(POLE.x, POLE.y, 118, 0, PI2); c.stroke(); c.setLineDash([]);
    const [px, py] = [POLE.x + Math.cos(a - 1.2) * 118, POLE.y + Math.sin(a - 1.2) * 118];
    for (const [name, at, r] of [['ポラリス', 0, 5], ['ベガ', Math.PI * 0.94, 8]] as const) {
      const [x, y] = [POLE.x + Math.cos(at - 1.2) * (118 + r), POLE.y + Math.sin(at - 1.2) * (118 + r)];
      c.fillStyle = '#fff6d8'; dot(c, x, y, r);
      label(c, name, x, y + (at ? 32 : -18), 17);
    }
    c.strokeStyle = '#ffe500'; c.lineWidth = 3; c.beginPath(); c.arc(px, py, 17, 0, PI2); c.stroke();
    label(c, '空のまん中', px + 28, py + 6, 16, 'left');
  });
  faded(c, L.band, () => {
    const g = c.createLinearGradient(0, L.bandY - 70, 0, L.bandY + 110);
    g.addColorStop(0, 'rgb(255 247 205 / 0)'); g.addColorStop(0.45, 'rgb(255 247 205 / 0.85)'); g.addColorStop(1, 'rgb(255 247 205 / 0)');
    c.strokeStyle = g; c.lineWidth = 74; c.beginPath(); c.ellipse(-20, L.bandY + 620, 1250, 620, 0, Math.PI, PI2); c.stroke();
  });
  faded(c, L.sun, () => {
    const r = 34 * L.sunSize;
    const g = c.createRadialGradient(L.sunX, L.sunY, r, L.sunX, L.sunY, r * 5);
    g.addColorStop(0, 'rgb(255 240 180 / 0.5)'); g.addColorStop(1, 'rgb(255 240 180 / 0)');
    c.fillStyle = g; dot(c, L.sunX, L.sunY, r * 5);
    c.fillStyle = '#fff3c4'; dot(c, L.sunX, L.sunY, r);
  });
  const month = f.acts.find((a) => a.id === 'kisetsu');
  faded(c, L.moon, () => {
    const p = ((month?.t ?? 0) * 1) % 1;
    const [x, y, r] = [-250, -330, 36];
    c.fillStyle = 'rgb(60 92 122 / 0.45)'; dot(c, x, y, r);
    c.fillStyle = '#fffbe8'; c.beginPath();
    const waxing = p < 0.5;
    c.arc(x, y, r, waxing ? -Math.PI / 2 : Math.PI / 2, waxing ? Math.PI / 2 : Math.PI * 1.5);
    const k = Math.cos(p * PI2);
    c.ellipse(x, y, Math.abs(k) * r, r, 0, waxing ? Math.PI / 2 : -Math.PI / 2, waxing ? -Math.PI / 2 : Math.PI / 2, waxing ? k > 0 : k > 0);
    c.fill();
  });
}

function label(c: C, words: string, x: number, y: number, size: number, align: CanvasTextAlign = 'center') {
  c.font = `800 ${size}px 'Hiragino Sans', 'Noto Sans JP', sans-serif`; c.textAlign = align;
  c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = 'rgb(14 22 48 / 0.7)'; c.strokeText(words, x, y); c.fillStyle = '#fff'; c.fillText(words, x, y);
}

function clouds(c: C, L: Look, t: number, storm: number) {
  const tone = mixRgb(L.low, [255, 255, 255], 0.55 * L.light);
  // Clouds live for minutes: where the sun has become a band they are long gone.
  const there = (1 - storm) * (1 - L.cedars) * (1 - clamp(L.band * 3)) * (1 - clamp((L.sunSize - 1) * 3));
  c.fillStyle = css(tone, 0.85 * there);
  if (there > 0) for (let n = 0; n < 4; n++) {
    const x = ((rand(n) * 1900 + t * (5 + n * 2)) % 1900) - 950;
    const y = -250 - rand(n + 0.5) * 190;
    c.beginPath();
    for (let k = 0; k < 5; k++) { const [cx, cy, rx] = [x + k * 32, y + (k % 2) * 7, 34 + rand(n * 7 + k) * 26]; c.moveTo(cx + rx, cy); c.ellipse(cx, cy, rx, 13 + rand(n * 5 + k) * 9, 0, 0, PI2); }
    c.fill();
  }
  if (storm > 0) faded(c, storm, () => {
    for (let k = 0; k < 40; k++) { c.fillStyle = k % 3 ? '#2b3052' : '#383e64'; dot(c, -1500 + k * 75, -470 + rand(k) * 90, 130, 50 + rand(k + 0.2) * 42); }
  });
}

function mountains(c: C, L: Look) {
  const far: [Rgb, number, number, number][] = [[mixRgb([96, 132, 150], [150, 84, 62], L.dry), 0, 215, 1], [mixRgb([82, 118, 112], [156, 76, 52], L.dry), 1, 128, 0.35], [mixRgb([92, 126, 82], [168, 86, 56], L.dry), 2, 62, 0.15]];
  for (const [tone, n, high, grows] of far) {
    const tall = high * (1 + (L.mount - 1) * grows);
    const peak = (x: number) => 118 - tall * ridge(x + L.drift * (1 + n * 0.5), n) * (n ? 1 : 0.55 + 0.75 * Math.exp(-(((x + 70) / 260) ** 2)));
    const path = new Path2D();
    path.moveTo(-1500, 200);
    let top = 118;
    for (let x = -1500; x <= 1500; x += 9) { const y = peak(x); if (y < top) top = y; path.lineTo(x, y); }
    path.lineTo(1500, 200);
    const g = c.createLinearGradient(0, 118 - tall * 1.2, 0, 150);
    g.addColorStop(0, css(mixRgb(tone, L.top, 0.12))); g.addColorStop(1, css(mixRgb(tone, L.low, 0.5)));
    c.fillStyle = g; c.fill(path);
    if (n || L.snowline < 0.03) continue;
    // Snow lies above one height, its lower edge in tongues.
    const line0 = top + (118 - top) * L.snowline;
    c.save(); c.clip(path); c.fillStyle = css(mixRgb([250, 252, 250], L.low, 0.14)); c.beginPath(); c.moveTo(-1500, -1200);
    for (let x = -1500; x <= 1500; x += 14) c.lineTo(x, line0 + ((x / 14) & 1 ? 1 : -1) * (2 + rand(x) * 9));
    c.lineTo(1500, -1200); c.fill(); c.restore();
  }
}

function land(c: C, L: Look) {
  const g = c.createLinearGradient(0, 100, 0, 340);
  g.addColorStop(0, css(mixRgb(L.ground, L.low, 0.28))); g.addColorStop(1, css(mixRgb(L.ground, [50, 70, 40], 0.24)));
  c.fillStyle = g; c.beginPath(); c.moveTo(-1500, 700);
  for (let x = -1500; x <= 1500; x += 40) c.lineTo(x, 112 + Math.sin(x / 210) * 7);
  c.lineTo(1500, 700); c.fill();
  faded(c, 1 - L.dry, () => { for (let n = 0; n < 190; n++) { const [x, y] = [-1450 + rand(n) * 2900, 170 + rand(n + 0.4) * 160]; line(c, css(mixRgb(L.ground, [40, 70, 40], 0.35), 0.8), 2, `M${x} ${y}l-3-8M${x + 3} ${y}l2-9`); } });
  faded(c, L.dry, () => { for (let n = 0; n < 60; n++) { const [x, y] = [-1000 + rand(n) * 2000, 165 + rand(n + 0.4) * 160]; line(c, 'rgb(96 42 26 / 0.7)', 2, `M${x} ${y}l${16 + rand(n) * 20} ${rand(n + 1) * 12 - 6}l12 14`); } });
  faded(c, L.snow, () => { c.fillStyle = '#f2f6f6'; c.beginPath(); c.moveTo(-1500, 700); for (let x = -1500; x <= 1500; x += 30) c.lineTo(x, 116 + Math.sin(x / 190) * 9 + Math.sin(x / 47) * 3); c.lineTo(1500, 700); c.fill(); c.fillStyle = 'rgb(170 194 212 / 0.45)'; for (let n = 0; n < 14; n++) dot(c, -900 + rand(n) * 1800, 190 + rand(n + 0.1) * 130, 110, 8); });
}

function cedars(c: C, L: Look, t: number) {
  // A great cedar stands for one to three thousand years: here one to three seconds.
  const trees = Array.from({ length: 84 }, (_, n) => ({ n, y: 128 + ((n * 37) % 84) * 1.8 })).sort((a, b) => a.y - b.y);
  for (const { n, y } of trees) {
    const span = 1.4 + rand(n) * 2.2;
    const at = t + rand(n + 0.2) * span;
    const life = (at % span) / span;
    const x = -1300 + rand(n * 3 + Math.floor(at / span) * 0.61) * 2600;
    const k = (0.4 + (y - 128) / 210) * ease(life * 1.5) * 1.15;
    faded(c, L.cedars * ease((1 - life) * 7), () => {
      c.save(); c.translate(x, y); c.scale(k, k);
      c.fillStyle = '#4b3a34'; c.fillRect(-7, -60, 14, 62);
      const tone = css(mixRgb([38, 78, 68], [84, 122, 84], rand(n + 0.8)));
      shape(c, tone, 'M0-268C12-214 40-176 62-142L38-146C54-112 70-90 82-68L48-74C64-54 78-42 90-26Q0 6-90-26C-78-42-64-54-48-74L-82-68C-70-90-54-112-38-146L-62-142C-40-176-12-214 0-268z');
      c.restore();
    });
  }
}

/** One tree of the wood, from its first year (`life` 0) to its last (1): a pine, or one that bears acorns. */
function woodTree(c: C, x: number, y: number, size: number, life: number, n: number, pine: boolean) {
  const k = size * ease(life * 2.4 + 0.08);
  faded(c, ease(life * 9) * ease((1 - life) * 8), () => {
    c.save(); c.translate(x, y); c.scale(k, k);
    if (pine) {
      line(c, '#7a4a38', 13, 'M0 2C-8-50 14-96 2-176');
      line(c, '#7a4a38', 6, 'M4-104Q30-116 48-132M6-138Q-20-150-40-160');
      for (const [dx, dy, r] of [[52, -138, 40], [-44, -166, 42], [6, -196, 54], [30, -172, 40], [-14, -124, 30]] as const) { c.fillStyle = n % 2 ? '#3d6549' : '#476f4c'; dot(c, dx, dy, r, r * 0.42); c.fillStyle = 'rgb(140 170 110 / 0.35)'; dot(c, dx - 6, dy - r * 0.16, r * 0.66, r * 0.16); }
    } else {
      line(c, '#54443c', 21, 'M0 4C4-40-4-80 0-124'); line(c, '#54443c', 10, 'M0-90Q-28-120-52-140M0-100Q30-126 50-150');
      const tone = mixRgb([52, 92, 58], [98, 128, 62], rand(n + 0.4));
      for (let i = 0; i < 9; i++) { const a = i * 2.4; const r = i ? 58 : 0; c.fillStyle = css(mixRgb(tone, i % 3 ? [30, 58, 44] : [168, 184, 96], i % 3 ? 0.16 : 0.2)); dot(c, Math.cos(a) * r, -186 + Math.sin(a) * r * 0.62, 48 + rand(n + i) * 14, 38 + rand(n + i * 2) * 10); }
    }
    c.restore();
  });
}
/** Grass within years, pines within fifty, acorn trees over them within two hundred; and then one great tree falls and another stands in its light. */
function wood(c: C, t: number, front: boolean) {
  const { p, round, wood: far } = woodAt(t);
  const cut = 1 - ease((p - 11.5) / 0.7);
  if (!front) faded(c, ease((p - 0.25) / 0.3) * (1 - ease((p - 1.5) / 0.8)), () => { for (let n = 0; n < 130; n++) { const [x, y] = [-1000 + rand(n) * 2000, 164 + rand(n + 0.3) * 120]; line(c, n % 4 ? '#b9a869' : '#e9e0c2', 2.6, `M${x} ${y}q${4 + rand(n) * 8}-26 ${10 + rand(n + 0.7) * 12}-${34 + rand(n + 0.1) * 26}`); } });
  const trees = Array.from({ length: 46 }, (_, n) => ({ n, y: 132 + ((n * 29) % 46) * 3.3 })).filter((o) => o.y > 226 === front).sort((a, b) => a.y - b.y);
  for (const { n, y } of trees) {
    const size = (0.66 + (y - 132) / 260) * (0.85 + rand(n + 0.6) * 0.35);
    const x = -1120 + ((n * 487) % 2240) + rand(n) * 30;
    if (front && Math.abs(x + 62) < 120) continue; // the stone basin stays in sight
    // The pine that was first here.
    const first = 0.45 + rand(n + 0.15) * 0.5;
    if (n % 3 && p > first && p < first + 1.5) faded(c, cut, () => woodTree(c, x + 34, y, size * 0.85, (p - first) / 1.5, n, true));
    const from = 1.1 + rand(n + 0.25) * 0.9;
    if (p < from) continue;
    // Two to four hundred years each, one after the other on the same place.
    const span = 2 + rand(n + 0.35) * 2;
    const age = (p - from) / span;
    faded(c, cut, () => woodTree(c, x + Math.floor(age) * 23, y, size, age % 1, n + round * 7 + Math.floor(age) * 3, false));
  }
  if (!front) faded(c, 0.3 * far, () => { c.fillStyle = '#20382f'; c.fillRect(-1600, 120, 3200, 190); });
}

function tree(c: C, L: Look) {
  if (L.tree < 0.05) return;
  c.save(); c.translate(-235, 172); c.scale(L.tree, L.tree);
  line(c, '#54403a', 25, 'M0 4C6-50-10-90-4-140'); line(c, '#54403a', 13, 'M-4-120C-30-160-66-176-92-214M-4-138C22-178 40-200 58-246M-6-96C26-118 62-128 96-166'); line(c, '#54403a', 7, 'M-60-184C-90-186-112-184-132-196M34-196C60-206 84-206 112-226M-20-140C-16-190-20-222-28-268M70-140C100-138 112-134 134-140');
  const spots = Array.from({ length: 62 }, (_, n) => { const a = rand(n) * PI2; const r = Math.sqrt(rand(n + 0.4)); return [Math.cos(a) * r * 142 - 2, -206 + Math.sin(a) * r * 92, 17 + rand(n + 0.7) * 17] as const; });
  spots.forEach(([x, y, r], n) => {
    const on = ease((L.leaves * 1.25 - rand(n + 0.9)) * 5);
    c.fillStyle = css(mixRgb(L.leaf, rand(n + 0.2) > 0.5 ? [250, 206, 110] : [40, 62, 40], 0.05 + rand(n + 0.3) * 0.22));
    dot(c, x, y, r * on, r * 0.74 * on);
  });
  faded(c, L.fruit, () => { for (let n = 0; n < 15; n++) { if (n === 7) continue; persimmon(c, Math.cos(n * 2.4) * (40 + n * 6.4), -196 + Math.sin(n * 2.4) * (28 + n * 4), 10.5); } });
  faded(c, L.snow, () => line(c, '#f7fafa', 7, 'M-92-219C-70-184-34-168-12-128M58-252C44-208 24-188 4-150M94-172C66-136 34-126 8-106'));
  c.restore();
}
function persimmon(c: C, x: number, y: number, r: number) {
  c.fillStyle = '#e8692a'; dot(c, x, y, r, r * 0.86); c.fillStyle = '#f59a4c'; dot(c, x - r * 0.34, y - r * 0.2, r * 0.34, r * 0.22);
  shape(c, '#5d6b34', `M${x - r * 0.6} ${y - r * 0.7}L${x} ${y - r * 0.4}L${x + r * 0.6} ${y - r * 0.7}L${x} ${y - r}z`);
}

function house(c: C, L: Look, clock: number) {
  faded(c, L.house, () => {
    // Shadow on the ground, under the floor.
    c.fillStyle = 'rgb(40 46 44 / 0.42)'; dot(c, 400, 166, 330, 13);
    c.fillStyle = '#3a2f30'; c.fillRect(128, 102, 560, 52);
    // The room behind.
    const g = c.createLinearGradient(0, -130, 0, 94); g.addColorStop(0, '#8a5a3c'); g.addColorStop(1, '#d9a566');
    c.fillStyle = g; c.fillRect(132, -128, 552, 222);
    c.fillStyle = '#c08a50'; c.fillRect(132, 66, 552, 28);
    c.fillStyle = '#7d4d35'; c.fillRect(470, -128, 214, 194);
    // A scroll, a cupboard, the clock of the house.
    c.fillStyle = '#f3e7cb'; c.fillRect(205, -76, 34, 92); line(c, '#3b3340', 3.5, 'M222-62v18M214-50q8 8 16 16M221-24v22'); c.fillStyle = '#6a4030'; c.fillRect(200, -80, 44, 5); c.fillRect(200, 15, 44, 5);
    c.fillStyle = '#5c3a30'; c.fillRect(392, -8, 66, 74); line(c, '#8d5b41', 2, 'M425-6v70M416 28v8M434 28v8');
    c.fillStyle = '#4a2f2a'; dot(c, 424, -62, 20); c.fillStyle = '#fbf3dc'; dot(c, 424, -62, 16);
    const hand = (turns: number, long: number, w: number) => line(c, '#2f2628', w, `M424-62L${424 + Math.sin(turns * PI2) * long} ${-62 - Math.cos(turns * PI2) * long}`);
    hand((clock / 12) % 1, 8, 3); hand(clock % 1, 13, 2);
    // Paper screens.
    for (const x of [132, 480, 582]) { c.fillStyle = '#f4ecd6'; c.fillRect(x, -124, x === 132 ? 56 : 98, 212); c.strokeStyle = '#6b4633'; c.lineWidth = 3; c.strokeRect(x, -124, x === 132 ? 56 : 98, 212); for (let y = -80; y < 60; y += 42) line(c, '#94694c', 2, `M${x} ${y}h${x === 132 ? 56 : 98}`); line(c, '#94694c', 2, x === 132 ? 'M160-124v212' : `M${x + 33}-124v212M${x + 66}-124v212`); }
    lampOf(c, L);
    // Floor of the veranda, posts, roof.
    c.fillStyle = '#b98558'; c.fillRect(112, 92, 590, 13); c.fillStyle = '#7f5439'; c.fillRect(112, 105, 590, 7);
    for (const x of [128, 352, 560]) { c.fillStyle = '#5b3d33'; c.fillRect(x, -140, 12, 234); c.fillRect(x, 112, 12, 46); }
    shape(c, '#6d5a4d', 'M196 150q0-14 26-14h42q26 0 26 14v12h-94z');
    shape(c, '#3f4a57', 'M62-128C120-150 176-214 214-262H760V-128z'); shape(c, '#2d3643', 'M54-122q2-14 14-14h700v20H62q-8 0-8-6z');
    for (let y = -244; y < -146; y += 22) line(c, 'rgb(255 255 255 / 0.13)', 3, `M${206 - (y + 252) * 1.04} ${y}H760`);
    faded(c, L.snow, () => shape(c, '#f4f8f8', 'M58-132C120-156 176-226 216-280H760V-148Q640-136 520-146T300-140T120-136Q84-122 58-132z'));
  });
}
const LAMP = { x: 302, y: -62 };
function lampOf(c: C, L: Look) {
  line(c, '#3a2b2b', 2.5, `M${LAMP.x}-128V${LAMP.y - 18}`);
  shape(c, '#f7efd9', `M${LAMP.x - 26} ${LAMP.y}q4-20 26-20t26 20z`);
  c.fillStyle = L.lamp > 0.05 ? '#fff6c8' : '#ded3b4'; dot(c, LAMP.x, LAMP.y + 2, 10, 8);
}

const CLOTHS = ['#3f6f86', '#a8483b', '#d9a441', '#5e7d55', '#6d5a8c', '#c8704a'];
/** Somebody sitting on the edge of the veranda, from the first year to the last. */
function person(c: C, x: number, age: number, n: number, sip = 0) {
  const grown = 0.36 + 0.64 * ease(age / 17);
  const old = ease((age - 56) / 24);
  c.save(); c.translate(x, 94); c.scale(grown, grown);
  const cloth = CLOTHS[n % CLOTHS.length]!;
  const lean = old * 9;
  line(c, '#3b3540', 12, 'M-7-4V34M8-4V34'); line(c, '#efc9a4', 8, 'M-7 36v8M8 36v8');
  shape(c, cloth, `M-19 0C-24-34-17-${58 - old * 6}${' '}${lean}-${60 - old * 8}C${18 + lean}-58 24-30 20 0z`);
  line(c, cloth, 10, `M${-12 + lean}-46Q-26-26-10-${15 + sip * 14}`); line(c, cloth, 10, `M${13 + lean}-46Q28-26 10-${15 + sip * 14}`);
  c.fillStyle = '#f2cba6'; dot(c, 0, -14 - sip * 15, 7, 6);
  const hy = -74 + old * 10;
  const hair: Rgb = mixRgb([44, 34, 38], [236, 234, 228], ease((age - 42) / 28));
  c.save(); c.translate(lean * 1.3, hy); c.scale(1.12 - 0.12 * ease(age / 17), 1);
  c.fillStyle = css(hair); dot(c, 0, -3, 18, 18);
  c.fillStyle = '#f2cba6'; dot(c, 0, 3, 13.5, 14); c.fillStyle = css(hair);
  if (n % 2) { shape(c, css(hair), 'M-15-2Q-6-17 0-9Q8-16 15-2Q14-20 0-20T-15-2z'); dot(c, 0, -21, 8, 7); } else shape(c, css(hair), 'M-15 0Q-12-10 6-9Q13-8 15 1Q17-19 0-20T-15 0z');
  line(c, '#4b3432', 1.8, 'M-7 4q2 2 4 0M4 4q2 2 4 0'); line(c, '#a85f4c', 1.6, 'M-2 11q2 1.5 4 0');
  c.restore(); c.restore();
}

function cat(c: C, x: number, t: number, up: number, tone = 0) {
  c.save(); c.translate(x, 93);
  const breath = 1 + Math.sin(t * 1.7) * 0.025;
  line(c, ['#e9e2d4', '#4a4650', '#d08d4c'][tone % 3]!, 7, `M22-6Q44-2 42-${14 + Math.sin(t * 1.3) * 7}`);
  c.fillStyle = ['#f3ede0', '#57525d', '#dc9a56'][tone % 3]!;
  c.beginPath(); c.ellipse(4, -13 * breath, 25, 14 * breath, 0, 0, PI2); c.fill();
  c.save(); c.translate(-17, -19 - up * 9); c.rotate(up * 0.08);
  c.beginPath(); c.ellipse(0, 0, 13, 11, 0, 0, PI2); c.fill(); shape(c, c.fillStyle as string, 'M-12-4L-11-19L-2-10zM12-4L11-19L2-10z');
  if (tone === 0) { shape(c, '#6a5a58', 'M1-11L11-19L12-3Q7-1 3-5z'); }
  line(c, '#40343a', 1.6, up > 0.5 ? 'M-6 0v1.5M5 0v1.5' : 'M-8 0q2 2 4 0M3 0q2 2 4 0'); c.fillStyle = '#c9736a'; dot(c, -1, 3.6, 1.7, 1.2);
  c.restore();
  if (tone === 0) { c.fillStyle = '#6a5a58'; dot(c, 14, -20, 10, 6); }
  c.restore();
}

const BOWL = { x: -62, y: 214 };
function basin(c: C, L: Look, ring: number, moss = 0) {
  const there = Math.max(L.house, moss > 0 ? 1 : 0);
  if (there <= 0.01) return;
  faded(c, there, () => {
    c.fillStyle = 'rgb(40 50 40 / 0.35)'; dot(c, BOWL.x + 6, 266, 66, 10);
    shape(c, '#8f9490', 'M-118 212Q-120 262-92 268H-32Q-4 262-6 212z'); shape(c, '#757c7a', 'M-62 268H-32Q-4 262-6 212H-30Q-26 250-62 268z');
    c.fillStyle = '#aab0aa'; dot(c, BOWL.x, 212, 56, 15); c.fillStyle = '#3d6f7a'; dot(c, BOWL.x, 214, 47, 11); c.fillStyle = 'rgb(214 236 232 / 0.45)'; dot(c, BOWL.x - 16, 211, 20, 3);
    // The bamboo spout: somebody has to make a new one every few years.
    faded(c, 1 - moss * 3, () => { line(c, '#7f9150', 9, 'M-150 250V146M-154 154L-70 168'); line(c, '#a9b970', 2.5, 'M-152 246V150M-152 152L-72 165'); c.fillStyle = '#39452b'; dot(c, -68, 168.5, 2.4, 4); });
    faded(c, moss, () => { c.fillStyle = '#6f8f3f'; dot(c, BOWL.x - 34, 216, 26, 9); dot(c, BOWL.x + 38, 219, 20, 8); dot(c, BOWL.x - 46, 236, 13, 17); dot(c, BOWL.x + 4, 266, 60, 7); c.fillStyle = '#8fae52'; dot(c, BOWL.x - 38, 213, 14, 4); });
    if (ring > 0) { c.strokeStyle = `rgb(230 246 242 / ${0.7 * (1 - ring)})`; c.lineWidth = 1.4; c.beginPath(); c.ellipse(BOWL.x, 214, 44 * ring, 10 * ring, 0, 0, PI2); c.stroke(); }
    faded(c, L.snow, () => { c.fillStyle = '#f4f8f8'; dot(c, BOWL.x, 209, 56, 13); });
  });
}

/** The crown of a drop, true to its times at a hundredth of a second: 1.7 up, gone by 5, the column of water at 6 to 8. */
function crown(c: C, t: number) {
  const at = (t % 11) - 0.9;
  const { x, y } = BOWL;
  if (at < 0) { c.fillStyle = '#e4f4f2'; dot(c, x, y + at * 34, 2.4, 3); return; }
  for (let n = 0; n < 3; n++) { const r = at * 5.2 - n * 6; if (r > 2 && r < 45) { c.strokeStyle = `rgb(228 246 242 / ${0.8 * (1 - r / 46)})`; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, r, r * 0.23, 0, 0, PI2); c.stroke(); } }
  const h = 17 * Math.sin(clamp(at / 4.8) * Math.PI) ** 0.8;
  const r = 7 + 9 * ease(at / 3);
  if (at < 4.8) {
    const N = 13;
    const tip = (n: number, up: number) => { const a = (n / N) * PI2; const flare = 1 + 0.32 * up; return [x + Math.cos(a) * r * flare, y + Math.sin(a) * r * 0.25 * flare - h * up] as const; };
    for (const back of [true, false]) {
      for (let n = 0; n < N; n++) {
        const a = ((n + 0.5) / N) * PI2;
        if (Math.sin(a) < 0 !== back) continue;
        const [p, q, m, b, d] = [tip(n, 0.62), tip(n + 1, 0.62), tip(n + 0.5, 1), tip(n, 0), tip(n + 1, 0)];
        c.fillStyle = back ? 'rgb(150 204 206 / 0.75)' : 'rgb(214 240 238 / 0.82)';
        c.beginPath(); c.moveTo(...b); c.lineTo(...p); c.quadraticCurveTo(...tip(n + 0.3, 0.68), ...m); c.quadraticCurveTo(...tip(n + 0.7, 0.68), ...q); c.lineTo(...d); c.fill();
        c.fillStyle = '#f4fcfa'; dot(c, m[0], m[1] - 0.6, 1.25);
        const fly = ease((at - 1.4) / 2.6) * 13; if (at > 1.4) { c.globalAlpha *= 0.9; dot(c, m[0] + Math.cos(a) * fly, m[1] - fly * 0.7 + fly * fly * 0.06, 0.95); c.globalAlpha /= 0.9; }
      }
    }
  } else {
    const k = Math.sin(clamp((at - 5) / 3.6) * Math.PI);
    const up = 30 * k;
    c.fillStyle = 'rgb(206 236 234 / 0.95)'; c.beginPath(); c.moveTo(x - 8, y); c.quadraticCurveTo(x - 2, y - 2, x - 1.5, y - up); c.lineTo(x + 1.5, y - up); c.quadraticCurveTo(x + 2, y - 2, x + 8, y); c.fill();
    if (k > 0) dot(c, x, y - up - 1.5 - ease((at - 6) / 2) * 5, 2.7);
  }
}

function bee(c: C, x: number, y: number, t: number) {
  c.save(); c.translate(x, y + Math.sin(t * 0.7) * 2); c.scale(0.62, 0.62);
  const beat = Math.sin(t * 0.23 * PI2);
  for (const [px, back] of [[6, 1], [-4, 0]] as const) { c.save(); c.translate(px, -11); c.rotate(-0.2 - beat * 0.95); c.fillStyle = back ? 'rgb(200 224 226 / 0.75)' : 'rgb(240 250 250 / 0.88)'; dot(c, 4, -20, 8.5, 21); c.restore(); }
  c.fillStyle = '#e5a42e'; dot(c, 0, 0, 23, 13); c.save(); c.beginPath(); c.ellipse(0, 0, 23, 13, 0, 0, PI2); c.clip(); c.fillStyle = '#33272a'; for (const sx of [-1, 8, 17]) c.fillRect(sx, -14, 4.5, 28); c.restore();
  c.fillStyle = '#d2a45c'; dot(c, -13, -2, 12, 11); c.fillStyle = '#33272a'; dot(c, -27, 1, 8, 8.5); line(c, '#33272a', 1.8, 'M-31-5q-5-9-11-8M-28-6q-2-9-7-11M-14 9l-4 9M-6 11l-1 9M4 11l3 8');
  c.restore();
}

function snail(c: C, x: number, y: number, t: number) {
  c.save(); c.translate(x, y); const push = 1 + Math.sin(t * 2.4) * 0.05; c.scale(push, 1);
  line(c, '#b99d78', 7, 'M-17 0Q0 1 16-1Q23-3 22-11'); line(c, '#b99d78', 1.8, 'M21-12l-2-9M24-12l5-8'); c.fillStyle = '#4c3a32'; dot(c, 19, -21.5, 1.6); dot(c, 29.4, -20.5, 1.6);
  c.fillStyle = '#8b5636'; dot(c, -3, -13, 14, 13); c.strokeStyle = '#d9a269'; c.lineWidth = 2.6; c.beginPath(); for (let a = 0; a < 13; a += 0.3) { const r = 12 - a * 0.88; c.lineTo(-3 + Math.cos(a) * r, -13 + Math.sin(a) * r); } c.stroke(); c.restore();
}

function shoot(c: C, high: number) {
  if (high < 0.02) return;
  const px = high * UNIT;
  const [x, foot] = [24, 186];
  const w = Math.min(15, 9 + high * 2);
  c.fillStyle = '#7f9a4a'; c.fillRect(x - w * 0.55, foot - px, w * 1.1, px); line(c, '#c9d58a', 2, `M${x - w * 0.3} ${foot}V${foot - px}`);
  for (let y = 26; y < px - 20; y += 34) line(c, '#56702f', 3, `M${x - w * 0.6} ${foot - y}h${w * 1.2}`);
  shape(c, '#6f4f38', `M${x - w} ${foot - px + 26}Q${x - w * 0.8} ${foot - px - 18} ${x} ${foot - px - 40}Q${x + w * 0.8} ${foot - px - 18} ${x + w} ${foot - px + 26}z`); line(c, '#b58f62', 2.4, `M${x - w * 0.8} ${foot - px + 14}L${x + 1} ${foot - px - 16}M${x + w * 0.8} ${foot - px + 8}L${x - 2} ${foot - px - 26}`);
}

const BOLT = (() => { const p: [number, number][] = [[-205, 96]]; for (let n = 1; n <= 26; n++) p.push([-205 + Math.sin(n * 1.9) * 15 + (rand(n) - 0.5) * 44 - n * 1.8, 96 - n * 20.4]); return p; })();
function bolt(c: C, t: number) {
  // Two kilometres of path, a hundred thousand kilometres a second: two seconds from the ground to the cloud.
  const at = t % 6.5;
  const upTo = clamp((at - 0.8) / 2) * 26;
  const fade = 1 - 0.55 * ease((at - 3.6) / 2);
  const trace = (n: number) => { c.beginPath(); c.moveTo(...BOLT[0]!); for (let k = 1; k <= Math.floor(n); k++) c.lineTo(...BOLT[k]!); const [a, b] = [BOLT[Math.floor(n)]!, BOLT[Math.min(26, Math.floor(n) + 1)]!]; const f = n % 1; c.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); };
  c.lineCap = c.lineJoin = 'round';
  faded(c, fade, () => {
    c.strokeStyle = 'rgb(176 190 255 / 0.45)'; c.lineWidth = 1.8; trace(26); c.stroke();
    if (upTo > 0) for (const [w, color] of [[34, 'rgb(150 170 255 / 0.16)'], [14, 'rgb(190 204 255 / 0.4)'], [5, '#fffef2']] as const) { c.strokeStyle = color; c.lineWidth = w; trace(upTo); c.stroke(); }
    const [x, y] = [BOLT[Math.floor(upTo)]![0], BOLT[Math.floor(upTo)]![1]];
    if (upTo > 0) { const r = 170 + upTo * 9; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgb(206 214 255 / 0.5)'); g.addColorStop(1, 'rgb(206 214 255 / 0)'); c.fillStyle = g; dot(c, x, y, r); }
  });
}

export function paint(c: C, s: Stage, f: Frame) {
  const L = f.look;
  const act = (id: string) => f.acts.find((a) => a.id === id);
  const own = (id: string, draw: (t: number) => void) => { const a = act(id); if (a) faded(c, a.a, () => draw(a.t)); };
  const high = s.h - s.soil;
  const k = (s.phone ? s.w / 720 : Math.max(high / 740, s.w / 2800)) * L.zoom;
  const rest = { x: s.phone ? 135 * L.side : 30, y: 330 - high / 2 / (k / L.zoom) };
  const cam = { x: rest.x + (L.fx - rest.x) * L.focus, y: rest.y + (L.fy - rest.y) * L.focus };
  const px = c.getTransform().a;
  const main = f.acts.reduce((a, b) => (b.a > a.a ? b : a));
  const world = (depth = 1) => { const z = 1 + (L.zoom - 1) * depth; const kk = (k / L.zoom) * z; c.setTransform(px * kk, 0, 0, px * kk, px * (s.w / 2 - (rest.x + (cam.x - rest.x) * depth) * kk), px * (high / 2 - (rest.y + (cam.y - rest.y) * depth) * kk)); };

  sky(c, s, L);
  c.save(); c.beginPath(); c.rect(0, 0, s.w, high + 14); c.clip();
  world(0.25); heavens(c, L, f);
  const quick = act('katatsumuri');
  const hours = act('hinata');
  clouds(c, L, quick ? quick.t * 9 * quick.a : hours ? hours.t * 40 * hours.a : 0, act('inazuma')?.a ?? 0);
  own('inazuma', (t) => bolt(c, t));
  world(0.4); mountains(c, L);
  world(); land(c, L);
  faded(c, L.cedars, () => cedars(c, L, act('hokkyokusei')?.t ?? 0));
  const left = act('mori');
  if (left) {
    // Nobody mends the roof: the house leans, sinks and is earth again.
    const { stands, p } = woodAt(left.t);
    const down = p < 6 ? (1 - stands) * left.a : 0;
    const rise = p > 6 ? 1 - (1 - stands) * left.a : 1;
    own('mori', (t) => wood(c, t, false));
    c.save(); c.translate(400, 156); c.transform(1, 0, -down * 0.7, Math.max(0.02, (1 - down * 0.86) * rise), 0, 0); c.translate(-400, -156);
    house(c, L, clockOf(main));
    c.restore();
  } else house(c, L, clockOf(main));

  // Life on the veranda.
  const lives = act('isshou');
  faded(c, L.people, () => { const now = act('ima'); person(c, 262, 68, 2, now ? ease(Math.sin(now.t * 0.9) * 2 - 0.6) : 0); });
  if (lives) for (const p of sitting(lives.t)) faded(c, lives.a * ease(p.age / 3) * ease((LIFE * 10 - p.age) / 6), () => person(c, [262, 452, 372][p.n % 3]!, p.age, p.n));
  const cats = lives ? Math.floor(lives.t / 1.5) : 0;
  const inCat = lives ? (lives.t % 1.5) / 1.5 : 0.5;
  faded(c, L.cat * ease(inCat * 6) * ease((1 - inCat) * 6), () => cat(c, L.catX, main.id === 'ima' ? main.t : main.id === 'isshou' ? 0 : 0.6, act('kaki') || act('oto') ? 1 : 0, cats % 3));
  faded(c, L.people * L.house, () => { c.fillStyle = '#f6efe0'; c.fillRect(304, 82, 14, 11); c.fillStyle = '#7c9a68'; c.fillRect(304, 85, 14, 3); });
  own('ima', (t) => { for (let n = 0; n < 3; n++) { const p = (t * 0.32 + n / 3) % 1; c.fillStyle = `rgb(255 255 255 / ${0.55 * Math.sin(p * Math.PI)})`; dot(c, 311 + Math.sin(p * 7 + n) * 5, 78 - p * 42, 3 + p * 6, 4 + p * 7); } });

  tree(c, L);
  shoot(c, L.bamboo);
  const now = act('ima');
  basin(c, L, now ? (now.t * 0.5) % 1 : 0, left ? left.a * woodAt(left.t).wood : 0);
  own('mori', (t) => wood(c, t, true));
  own('shizuku', (t) => crown(c, t));
  own('oto', (t) => {
    // 34 cm a second, from the water to the ear of the cat: about ten seconds.
    const r = (t % 11.5) * 0.34 * UNIT;
    for (let n = 0; n < 4; n++) if (r - n * 9 > 0) { c.strokeStyle = `rgb(255 255 255 / ${(0.95 - n * 0.22) * (1 - r / 330)})`; c.lineWidth = 3 - n * 0.6; c.beginPath(); c.arc(BOWL.x, BOWL.y, r - n * 9, Math.PI * 0.98, PI2 * 1.01); c.stroke(); }
    faded(c, 1 - r / 420, () => label(c, 'ぽちゃん', BOWL.x + 12, BOWL.y - r - 12, 17));
    bee(c, 62, 92, t);
  });
  own('kaki', (t) => {
    const at = t % 9.5;
    const drop = 0.5 * 9.8 * (at * 0.1) ** 2 * UNIT;
    const down = Math.min(130, drop);
    const after = at - 6.39;
    persimmon(c, -168, 58 + down - (after > 0 && after < 2 ? Math.sin((after / 2) * Math.PI) * 7 : 0), 11.5);
    if (after > 0) { c.fillStyle = `rgb(90 96 60 / ${0.5 * (1 - after / 3)})`; for (let n = 0; n < 6; n++) dot(c, -168 + (n - 2.5) * (5 + after * 6), 198 - Math.sin(clamp(after / 2.4) * Math.PI) * (6 + n % 3 * 5), 2); }
    const wing = Math.sin(t * 1.5 * PI2);
    c.save(); c.translate(-290 - at * 9, 34 - at * 9); line(c, '#7c5b43', 5, `M0 0Q-6-${14 * wing} -18-${20 * wing}`.replace(/--/g, '')); c.fillStyle = '#8f6a4c'; dot(c, 0, 0, 14, 9); c.fillStyle = '#6b3f30'; dot(c, -12, -5, 7.5, 7); c.fillStyle = '#f0e6d6'; dot(c, -13, -2.5, 4, 3); shape(c, '#33272a', 'M-19-6l-6 2 6 2z'); shape(c, '#7c5b43', `M-4-2L10 ${-24 * wing}L14 0zM12-3l16-3-2 7-13 2z`); c.restore();
  });
  if (L.house > 0.4 && act('katatsumuri')) own('katatsumuri', (t) => snail(c, -170 + ((t * 0.05 * UNIT) % 150), 303, t));
  else faded(c, L.house * L.people * (1 - L.snow) * clamp(3 - L.zoom), () => snail(c, -170, 303, 0));

  // Water over the land: the sea of the late levels.
  if (L.sea > 0.004) {
    const t = main.t; const top = 330 - L.sea * 330;
    const g = c.createLinearGradient(0, top, 0, top + 260); g.addColorStop(0, 'rgb(64 138 156 / 0.86)'); g.addColorStop(1, 'rgb(20 66 92 / 0.97)');
    c.fillStyle = g; c.beginPath(); c.moveTo(-1500, 700); for (let x = -1500; x <= 1500; x += 20) c.lineTo(x, top + Math.sin(x / 38 + t * 1.6) * 4 + Math.sin(x / 91 - t) * 3); c.lineTo(1500, 700); c.fill();
    c.fillStyle = 'rgb(226 244 238 / 0.5)'; for (let n = 0; n < 16; n++) dot(c, -900 + ((rand(n) * 1800 + t * 14) % 1800), top + 26 + rand(n + 0.2) * 150, 26 + rand(n) * 30, 1.8);
  }

  // Night: everything is dimmed together; the lamp takes its own circle out of the dark.
  const dark = (1 - L.light) * 0.78;
  const reach = act('hikari');
  if (dark > 0.01) {
    c.globalCompositeOperation = 'multiply';
    const shade: Rgb = mixRgb([255, 255, 255], [34, 48, 104], dark);
    if (reach && reach.a > 0.02) {
      // Three metres a second at this rate. The front of the light has a sharp edge, because light has one.
      const r = (reach.t % 7) * 3 * UNIT;
      const lit = clamp(reach.a);
      c.fillStyle = css(shade); c.beginPath(); c.rect(-1600, -1100, 3200, 1900); c.arc(LAMP.x, LAMP.y, Math.max(1, r), 0, PI2, true); c.fill();
      c.fillStyle = css(mixRgb(shade, [255, 236, 186], lit)); dot(c, LAMP.x, LAMP.y, r);
      c.globalCompositeOperation = 'source-over';
      const g = c.createRadialGradient(LAMP.x, LAMP.y, Math.max(0, r - 46), LAMP.x, LAMP.y, r + 0.1); g.addColorStop(0, 'rgb(255 240 180 / 0)'); g.addColorStop(1, `rgb(255 240 180 / ${0.6 * lit})`); c.fillStyle = g; dot(c, LAMP.x, LAMP.y, r);
    } else { c.fillStyle = css(shade); c.fillRect(-1600, -1100, 3200, 1900); }
    c.globalCompositeOperation = 'source-over';
  }
  if (L.lamp * L.house > 0.02) { const g = c.createRadialGradient(LAMP.x, LAMP.y, 4, LAMP.x, LAMP.y, 330); g.addColorStop(0, `rgb(255 214 130 / ${0.62 * L.lamp * L.house})`); g.addColorStop(1, 'rgb(255 196 110 / 0)'); c.fillStyle = g; dot(c, LAMP.x, LAMP.y, 330); }
  c.restore();
  c.setTransform(px, 0, 0, px, 0, 0);
  soil(c, s, L);
  c.fillStyle = grainOf(c)!; c.fillRect(0, 0, s.w, s.h);
}

const clockOf = (m: { id: string; t: number }) => (m.id === 'hinata' ? 7.5 + m.t : m.id === 'katatsumuri' ? 9.8 + m.t / 60 : 9.8);

/** The earth cut open under the garden: always dark, because the words stand on it. */
function soil(c: C, s: Stage, L: Look) {
  const y = s.h - s.soil;
  const edge = (x: number) => y + Math.sin(x / 47) * 3 + Math.sin(x / 17) * 1.5;
  c.fillStyle = '#2b1f1c'; c.beginPath(); c.moveTo(0, s.h); for (let x = 0; x <= s.w + 12; x += 12) c.lineTo(x, edge(x)); c.lineTo(s.w, s.h); c.fill();
  c.strokeStyle = css(mixRgb(mixRgb(mixRgb(L.ground, [40, 60, 36], 0.4), [20, 28, 52], (1 - L.light) * 0.75), [232, 240, 240], L.snow)); c.lineWidth = 9; c.beginPath(); for (let x = -12; x <= s.w + 12; x += 12) c.lineTo(x, edge(x) + 2); c.stroke();
  for (let n = 0; n < 34; n++) { c.fillStyle = n % 3 ? '#33251f' : '#3a2a25'; dot(c, rand(n) * s.w, y + 24 + rand(n + 0.5) * (s.soil - 24), 5 + rand(n + 0.2) * 13, 3 + rand(n + 0.8) * 6); }
}
