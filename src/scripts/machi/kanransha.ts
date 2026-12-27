/** 観覧車に乗る: the window of the gondola, on a canvas. What stands where and what is said: src/lib/kanransha.ts. */
import {
  CELL, RIDE, SEA_FROM, SEA_TO, TOP, cellAt, edgeOf, heightAt, lineAt, panLimit, programme, project, sledNight, type Line, type Side, type View,
} from '../../lib/kanransha';
import { jstDay } from '../../lib/dates';
import { MACHI_KEY, parseBeen } from '../../lib/machi-been';
import { jstParts, timeOfDay } from '../../lib/machi-time';
import { moonAge } from '../../lib/nikki';
import { passerAt } from '../../lib/bus/sky';
import { sounds } from './kanransha-sound';

interface House { x: number; d: number; side: Side; k: number; places: { ref: string; title: string; spot: string; href: string }[] }
interface Data {
  houses: House[];
  land: { stream: [number, number][]; roads: number[]; bay: [number, number][]; tail: number };
  colours: string[];
  base: string;
  lights: string;
}
/** The wash of each hour is the one of the map (styles/machi-light.css). */
const LIGHT = {
  night: { wash: '#55649c', sky: ['#10163a', '#46528f'], lamps: 1 },
  evening: { wash: '#f6cdaa', sky: ['#7486bd', '#f9b98c'], lamps: 0.8 },
  morning: { wash: '#ffeedd', sky: ['#8fb8de', '#ffe3c2'], lamps: 0 },
  day: { wash: '#ffffff', sky: ['#86c5e6', '#e2f2f7'], lamps: 0 },
} as const;
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const under = (ink: string, wash: string) => `rgb(${rgb(ink).map((v, i) => Math.round((v * rgb(wash)[i]!) / 255)).join(' ')})`;
/** The same scattering for everybody. */
const lot = (i: number) => { const n = Math.sin(i * 127.1 + 3.7) * 43758.5453; return n - Math.floor(n); };
const TREES = Array.from({ length: 330 }, (_, i) => {
  const d = 150 + 4950 * lot(i) ** 1.2;
  return { x: (lot(i + 900) < 0.5 ? -1 : 1) * (800 + 1700 * lot(i + 400)), d, s: 0.75 + 0.6 * lot(i + 70) };
});
/** Clouds: how far across, how high in the sky, how large, and how fast. */
const CLOUDS = [[0.08, 0.62, 0.8, 1], [0.42, 0.34, 1.25, 0.6], [0.78, 0.74, 0.65, 1.2], [1.1, 0.16, 1, 0.8]] as const;
const STARS = Array.from({ length: 70 }, (_, i) => [lot(i + 11), lot(i + 211), 0.6 + lot(i + 77)] as const);

export function openWheel(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-kan]');
  const canvas = root?.querySelector<HTMLCanvasElement>('canvas');
  const g = canvas?.getContext('2d');
  if (!root || !canvas || !g) return;
  const el = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-${name}]`)!;
  const data = JSON.parse(el('kan-data').textContent!) as Data;
  const [say, go, turn, off, loud, more, after, seenList] = [el('say'), el<HTMLButtonElement>('go'), el<HTMLButtonElement>('turn'), el<HTMLButtonElement>('off'), el<HTMLButtonElement>('loud'), el<HTMLAnchorElement>('more'), el('after'), el('seen')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const asked = new URLSearchParams(location.search);
  const at = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.exec(asked.get('at') ?? '');
  const shift = at ? Date.parse(`${at[0]}:00+09:00`) - Date.now() : 0;
  const now = () => Date.now() + shift;

  let been = new Set<string>();
  try {
    const paths = new Set(parseBeen(localStorage.getItem(MACHI_KEY)));
    been = new Set(data.houses.flatMap((h) => h.places.filter((p) => paths.has(p.href)).map((p) => p.ref)));
  } catch { /* nothing is kept here */ }
  const byRef = new Map(data.houses.flatMap((h, i) => h.places.map((p) => [p.ref, { i, p }] as const)));

  /* ---------- the sheet of buildings, once in the light of the hour ---------- */
  let sheet: HTMLCanvasElement | undefined;
  let glow: HTMLCanvasElement | undefined;
  let tree: HTMLCanvasElement | undefined;
  let hour = '' as keyof typeof LIGHT | '';
  let winter = true;
  let grain = 1;
  const load = async (url: string) => {
    let text = await (await fetch(url, { signal })).text();
    if (!winter) text = text.replace('>', '><style>.yuki{display:none}</style>');
    const img = new Image();
    const link = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' }));
    img.src = link;
    await img.decode();
    URL.revokeObjectURL(link);
    return img;
  };
  const paper = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
  const rows = Math.ceil(data.houses.length / CELL.cols);
  const [sw, sh] = [CELL.cols * CELL.w, rows * CELL.h];
  let pictures: Promise<[HTMLImageElement, HTMLImageElement]> | undefined;
  const tint = async () => {
    const parts = jstParts(now());
    winter = parts.month === 12 || parts.month < 3;
    const time = timeOfDay(parts.hour);
    if (time === hour) return;
    pictures ??= Promise.all([load(data.base), load(data.lights)]);
    const [base, lights] = await pictures;
    if (signal.aborted) return;
    grain = Math.min(1, (Math.min(devicePixelRatio, 2) * Math.min(1.35, Math.max(0.74, wide / 1050)) * 1.1) / 2 + 0.25);
    const wash = (c: HTMLCanvasElement, draw: (x: CanvasRenderingContext2D) => void) => {
      const x = c.getContext('2d')!;
      draw(x);
      x.globalCompositeOperation = 'source-atop';
      if (LIGHT[time].wash !== '#ffffff') {
        // Multiplied over what is there only: over the whole sheet first, then cut out again.
        x.globalCompositeOperation = 'multiply';
        x.fillStyle = LIGHT[time].wash;
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.fillRect(0, 0, c.width, c.height);
        x.globalCompositeOperation = 'destination-in';
        draw(x);
      }
      return c;
    };
    sheet = wash(paper(sw * grain, sh * grain), (x) => x.drawImage(base, 0, 0, sw * grain, sh * grain));
    glow = undefined;
    if (LIGHT[time].lamps) {
      glow = paper(sw * grain, sh * grain);
      glow.getContext('2d')!.drawImage(lights, 0, 0, sw * grain, sh * grain);
    }
    tree = wash(paper(96, 144), (x) => {
      x.setTransform(2, 0, 0, 2, 48, 140);
      const tri = (w: number, y: number, h: number, f: string) => { x.fillStyle = f; x.beginPath(); x.moveTo(-w, y); x.lineTo(0, y - h); x.lineTo(w, y); x.fill(); };
      x.fillStyle = '#6b4f3a';
      x.fillRect(-3, -10, 6, 10);
      tri(22, -8, 38, '#4f7a5d');
      tri(16, -32, 34, '#4f7a5d');
      if (winter) tri(8, -49, 17, '#ffffff');
    });
    hour = time;
  };

  /* ---------- the window ---------- */
  let wide = 0;
  let high = 0;
  let dpr = 1;
  const fit = () => {
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    [wide, high] = [box.width, box.height];
    dpr = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(wide * dpr);
    canvas.height = Math.round(high * dpr);
  };
  const eye = new ResizeObserver(fit);
  eye.observe(canvas);
  signal.addEventListener('abort', () => eye.disconnect());
  fit();

  /* ---------- the ride ---------- */
  let sec = Number(asked.get('t')) || 0;
  let riding = sec > 0;
  let lines: Line[] = [];
  let side: Side = 'town';
  let byHand = false;
  /** 1 while one looks out, 0 in the middle of a turn. */
  let open = 1;
  let wanted: Side = 'town';
  let pan = 0;
  let panTo = 0;
  let picked: string | undefined;
  let shown = '';
  let rides = Math.floor(now() / 60_000);
  let sledAt = -1;
  const told = new Set<string>();
  const colour = () => data.colours[rides % data.colours.length]!;
  const noise = sounds(signal);

  const board = () => {
    const p = jstParts(now());
    rides += 1;
    lines = programme(rides, been, LIGHT[timeOfDay(p.hour)].lamps > 0, sledNight(jstDay(new Date(now())), p.hour));
    told.clear();
    [sec, riding, byHand, wanted, picked, sledAt] = [riding ? sec : 0, true, false, 'town', undefined, -1];
    after.hidden = true;
    go.hidden = true;
    for (const b of [turn, off, loud]) b.hidden = false;
    root.classList.add('is-riding');
    root.style.setProperty('--gondola', colour());
  };
  const land = () => {
    riding = false;
    sec = 0;
    wanted = 'town';
    panTo = 0;
    picked = undefined;
    root.classList.remove('is-riding');
    for (const b of [turn, off, loud]) b.hidden = true;
    go.hidden = false;
    go.textContent = 'もう1周';
    say.textContent = '着きました。足もとにお気をつけください。';
    shown = '';
    more.hidden = true;
    noise.bell();
    if (!told.size) return;
    seenList.replaceChildren(...[...told].map((ref) => {
      const { p } = byRef.get(ref)!;
      const li = document.createElement('li');
      const a = Object.assign(document.createElement('a'), { href: p.href });
      a.append(Object.assign(document.createElement('strong'), { textContent: p.title }), Object.assign(document.createElement('span'), { textContent: p.spot }));
      li.append(a);
      return li;
    }));
    after.hidden = false;
  };
  go.addEventListener('click', () => { noise.start(); board(); noise.bell(); turn.focus({ preventScroll: true }); }, { signal });
  off.addEventListener('click', () => { sec = Math.max(sec, RIDE - 9); }, { signal });
  turn.addEventListener('click', () => { byHand = true; wanted = wanted === 'town' ? 'sea' : 'town'; picked = undefined; panTo = 0; }, { signal });
  loud.addEventListener('click', () => {
    const on = noise.toggle();
    loud.setAttribute('aria-pressed', String(on));
    loud.textContent = on ? '音を消す' : '音を出す';
  }, { signal });

  const show = (text: string, ref?: string) => {
    if (text === shown) return;
    shown = text;
    say.textContent = text;
    const p = ref && byRef.get(ref)?.p;
    more.hidden = !p;
    if (p) {
      more.href = p.href;
      more.textContent = `「${p.title}」へ`;
    }
  };

  // Along the window: to look to the side. A press: whose house is that?
  let down: { x: number; y: number; pan: number } | undefined;
  let boxes: { i: number; x: number; y: number; w: number; h: number }[] = [];
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, pan: panTo }; }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    if (!down || !e.buttons) return;
    const limit = panLimit(wide);
    panTo = Math.max(-limit, Math.min(limit, down.pan + (e.clientX - down.x) * 1.3));
  }, { signal });
  canvas.addEventListener('pointerup', (e) => {
    const from = down;
    down = undefined;
    if (!from || !riding || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 8) return;
    const box = canvas.getBoundingClientRect();
    const [x, y] = [e.clientX - box.left, e.clientY - box.top];
    const hit = boxes.findLast((b) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h);
    if (!hit) return;
    const p = data.houses[hit.i]!.places[0]!;
    picked = p.ref;
    pickedTill = sec + 9;
    told.add(p.ref);
    show(`${p.spot}です。`, p.ref);
  }, { signal });
  canvas.addEventListener('pointercancel', () => { down = undefined; }, { signal });
  let pickedTill = 0;

  /** What is passing over the town in this minute: the same as over 3番バス (src/lib/bus/sky.ts). */
  const flyers = new Map<string, HTMLImageElement>();
  const flyer = (edge: number, time: number) => {
    const found = passerAt(now(), hour === 'night');
    if (!found) return;
    const { id, art } = found.passer;
    let img = flyers.get(id);
    if (!img) {
      img = new Image();
      img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="330" viewBox="0 0 160 110">${art}</svg>`)}`;
      flyers.set(id, img);
    }
    if (!img.complete || !img.naturalWidth) return;
    const w = Math.min(190, 96 + wide * 0.07, edge * 0.5);
    const h = (w * 110) / 160;
    const x = wide - (wide + w) * (still ? 0.5 : found.far);
    // Under the way back at the top left, over the hills.
    const y = Math.max(8, edge * 0.42 - h / 2) + (still ? 0 : Math.sin(time * 0.9) * 7);
    g.drawImage(img, x, y, w, h);
  };

  /* ---------- drawing ---------- */
  const poly = (pts: readonly (readonly [number, number])[], f: string) => {
    g.fillStyle = f;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.fill();
  };
  /** A strip of ground along a line of the map, `w` wide there. */
  const strip = (v: View, pts: readonly (readonly [number, number])[], w: number, f: string) => {
    const mids = pts.map(([x, d]) => project(v, x, d));
    poly([...mids.map((p) => [p.x - (w / 2) * p.s, p.y] as const), ...mids.toReversed().map((p) => [p.x + (w / 2) * p.s, p.y] as const)], f);
  };
  const hills = (v: View, top: number, tall: number, seed: number, f: string, snow: string) => {
    const n = 7;
    const step = (wide * 1.4) / n;
    const x0 = -wide * 0.2 + v.pan * 0.3;
    g.beginPath();
    g.moveTo(x0 - step, top + 4);
    const caps: [number, number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * step + (lot(seed + i) - 0.5) * step * 0.5;
      const y = top - tall * (0.6 + 0.4 * lot(seed + i + 50));
      g.lineTo(x, y);
      g.lineTo(x + step * 0.5, top - tall * (0.18 + 0.12 * lot(seed + i + 90)));
      caps.push([x, y, tall * 0.26]);
    }
    g.lineTo(x0 + (n + 2) * step, top + 4);
    g.closePath();
    g.fillStyle = f;
    g.fill();
    if (winter) for (const [x, y, c] of caps) {
      const slope = (step * 0.5) / (tall * 0.6);
      poly([[x, y], [x + c * slope * 0.8, y + c], [x + c * 0.3, y + c * 0.75], [x - c * 0.1, y + c * 1.05], [x - c * 0.5, y + c * 0.7], [x - c * slope * 0.7, y + c * 0.9]], snow);
    }
  };

  const heavens = (v: View, edge: number, light: (typeof LIGHT)[keyof typeof LIGHT], h: number, time: number) => {
    const sky = g.createLinearGradient(0, 0, 0, edge);
    sky.addColorStop(0, light.sky[0]);
    sky.addColorStop(1, light.sky[1]);
    g.fillStyle = sky;
    g.fillRect(0, 0, wide, edge + 2);
    if (hour === 'night') {
      g.fillStyle = '#fff6d2';
      for (const [x, y, r] of STARS) { g.globalAlpha = 0.35 + 0.5 * r; g.fillRect(x * wide, y * edge * 0.9, r * 1.7, r * 1.7); }
      g.globalAlpha = 1;
    }
    if (hour !== 'night') {
      g.fillStyle = under('#ffffff', light.wash);
      for (const [cx, cy, size, pace] of CLOUDS) {
        const k = size * Math.min(1.5, 0.75 + wide / 1600);
        const span = wide + 260 * k;
        const x = ((cx * span + (still ? 0 : time * 3.2 * pace) + v.pan * 0.2) % span + span) % span - 130 * k;
        const y = cy * edge * 0.8;
        g.globalAlpha = 0.72;
        g.beginPath();
        g.ellipse(x, y, 62 * k, 13 * k, 0, 0, 7); g.ellipse(x - 22 * k, y - 11 * k, 25 * k, 17 * k, 0, 0, 7); g.ellipse(x + 14 * k, y - 17 * k, 31 * k, 23 * k, 0, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    if (v.side !== 'sea') return;
    // Facing south: what is up goes from left to right.
    const disc = (p: number, f: string, r: number) => {
      if (p < 0 || p > 1) return;
      const [x, y] = [wide * (0.08 + 0.84 * p), edge * (1 - 0.8 * Math.sin(Math.PI * p))];
      g.fillStyle = f;
      g.globalAlpha = 0.16;
      g.beginPath(); g.arc(x, y, r * 2.1, 0, 7); g.fill();
      g.globalAlpha = 1;
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      return x;
    };
    const r = Math.min(34, wide * 0.045);
    const sun = disc((h - 6.8) / 9.7, '#ffe27a', r);
    const age = moonAge(jstDay(new Date(now())));
    const m = (((h - age * 0.8127) % 24) + 24) % 24;
    const moon = hour === 'night' || hour === 'evening' ? disc((m - 5) / 14, '#fff3c4', r * 0.9) : undefined;
    return sun ?? moon;
  };

  const paint = (v: View, time: number) => {
    const light = LIGHT[hour || 'day'];
    const c = (ink: string) => under(ink, light.wash);
    const p = jstParts(now());
    const edge = edgeOf(v);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const shine = heavens(v, edge, light, p.hour + p.minute / 60, time);
    const grass = c(winter ? '#e1ebd2' : '#cbdcae');
    boxes = [];
    if (v.side === 'town') {
      hills(v, edge, high * 0.15, 5, c('#a5c4bf'), c('#ffffff'));
      hills(v, edge + 3, high * 0.085, 31, c('#8fae9a'), c('#f4f8f4'));
      const slope = g.createLinearGradient(0, edge, 0, high);
      slope.addColorStop(0, c(winter ? '#cfdfc6' : '#b3cc9c'));
      slope.addColorStop(0.5, grass);
      g.fillStyle = slope;
      g.fillRect(0, edge, wide, high - edge);
      const { stream, roads, bay, tail } = data.land;
      strip(v, stream.map(([x, d]) => [x, d]), 60, c('#a9c594'));
      strip(v, stream.map(([x, d]) => [x, d]), 40, c('#8fc0d8'));
      const lake = (grow: number, f: string) => poly(bay.map(([x, d]) => { const q = project(v, x - grow, d); return [q.x, q.y] as const; }), f);
      lake(12, c('#a9c594'));
      lake(0, c('#8fc0d8'));
      const [t1, t2] = [project(v, 560, tail + 90), project(v, 560, tail - 20)];
      const out = project(v, 2600, tail - 40);
      poly([[t1.x, t1.y], [out.x, out.y - 12], [out.x, out.y + 16], [t2.x, t2.y]], c('#8fc0d8'));
      for (const x of [-478, 242]) strip(v, [40, 600, 1300, 2200, 3200, 4200, 5080].map((d) => [x, d]), 32, c('#f7f3ea'));
      for (const d of roads) {
        const [a, b] = [project(v, -760, d + 18), project(v, 760, d - 18)];
        poly([[a.x, a.y], [b.x, a.y], [b.x, b.y], [a.x, b.y]], c('#f7f3ea'));
      }
    } else {
      const shore = project(v, 0, 660).y;
      g.fillStyle = c('#6fa9c6');
      g.fillRect(0, edge, wide, shore - edge + 4);
      if (shine !== undefined) {
        g.fillStyle = '#fff1c0';
        for (let i = 0; i < 16; i++) {
          const y = edge + 3 + ((shore - edge) * i) / 16;
          const w = (10 + i * 2.6) * (0.7 + 0.3 * Math.sin(time * 1.3 + i * 2));
          g.globalAlpha = 0.5;
          g.fillRect(shine - w + Math.sin(i * 5) * 6, y, w * 2, 2);
        }
        g.globalAlpha = 1;
      }
      const line = Array.from({ length: 25 }, (_, i) => [(i / 24) * wide, shore + Math.sin(i * 0.9 + 1) * 5 + (still ? 0 : Math.sin(time * 0.8 + i) * 1.2)] as [number, number]);
      poly([...line.map(([x, y]) => [x, y - 5] as const), [wide, high], [0, high]], c('#ffffff'));
      poly([...line, [wide, high], [0, high]], c('#f3ead0'));
      const lawn = project(v, 0, 560).y;
      g.fillStyle = grass;
      g.fillRect(0, lawn, wide, high - lawn);
      const [a, b] = [project(v, 0, 238), project(v, 0, 202)];
      g.fillStyle = c('#f7f3ea');
      g.fillRect(0, a.y, wide, b.y - a.y);
    }

    if (v.side === 'town') flyer(edge, time);

    // Everything that stands, the farthest first.
    const lamps = light.lamps;
    const relit = riding && lamps && sec > TOP.from && sec < TOP.to + 4;
    const standing: { d: number; i: number; x: number; s: number }[] = [
      ...data.houses.flatMap((h, i) => (h.side === v.side ? [{ d: h.d, i, x: h.x, s: h.k }] : [])),
      ...TREES.filter((t) => v.side === 'town' || t.d < 520).map((t) => ({ d: t.d, i: -1, x: t.x, s: t.s })),
    ].sort((a, b) => b.d - a.d);
    for (const it of standing) {
      const q = project(v, it.x, it.d);
      const s = q.s * it.s;
      if (it.i < 0) {
        const [w, h] = [48 * s, 72 * s];
        if (tree && q.x > -w && q.x < wide + w && q.y - h < high) g.drawImage(tree, q.x - w / 2, q.y - 70 * s, w, h);
        continue;
      }
      const [w, h] = [CELL.w * s, CELL.h * s];
      const [x, y] = [q.x - w / 2, q.y - CELL.foot * s];
      if (x > wide || x + w < 0 || y > high || !sheet) continue;
      const from = cellAt(it.i);
      const cut = [from.x * grain, from.y * grain, CELL.w * grain, CELL.h * grain] as const;
      g.drawImage(sheet, ...cut, x, y, w, h);
      if (glow && lamps) {
        // At the top everything goes out, and comes back street by street.
        const back = relit ? Math.max(1 - (sec - TOP.from - 1) / 0.8, Math.min(1, (sec - TOP.from - 3.5 - (it.d / 5150) * 7) / 0.5)) : 1;
        g.globalAlpha = lamps * Math.max(0, Math.min(1, back));
        g.drawImage(glow, ...cut, x, y, w, h);
        g.globalAlpha = 1;
      }
      boxes.push({ i: it.i, x: q.x - 74 * s, y: q.y - 125 * s, w: 148 * s, h: 130 * s });
    }
    if (relit) {
      // The dark over the town while its lamps are out: in the evening one would not see it otherwise.
      g.globalAlpha = 0.55 * Math.max(0, Math.min(1, (sec - TOP.from - 0.6) / 1.2, (TOP.from + 11 - sec) / 7));
      g.fillStyle = '#0c1236';
      g.fillRect(0, edge - high * 0.2, wide, high);
      g.globalAlpha = 1;
    }
    const line = lineAt(lines, sec);
    const ref = picked ?? line?.ref;
    const mark = riding && ref ? byRef.get(ref) : undefined;
    pointed = undefined;
    if (mark && data.houses[mark.i]!.side === v.side) {
      const h = data.houses[mark.i]!;
      const q = project(v, h.x, h.d);
      pointed = { x: q.x, y: q.y - 60 * q.s };
      const y = q.y - 150 * q.s - 12 + (still ? 0 : Math.sin(time * 3) * 3);
      g.fillStyle = '#ffe500';
      g.strokeStyle = '#15161a';
      g.lineWidth = 2.5;
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(q.x, y + 18); g.lineTo(q.x - 15, y - 6); g.lineTo(q.x + 15, y - 6); g.closePath();
      g.stroke();
      g.fill();
    }
    if (sledAt >= 0) sled(edge, (sec - sledAt) / 8);
    if (winter) {
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 46; i++) {
        const y = ((lot(i + 600) + (still ? 0 : time * (0.018 + 0.02 * lot(i)))) % 1) * high;
        const x = lot(i + 500) * wide + Math.sin(time * 0.5 + i) * 9;
        g.globalAlpha = 0.75;
        g.fillRect(x, y, 2 + (i % 3), 2 + (i % 3));
      }
      g.globalAlpha = 1;
    }
  };

  /** Where the house stands that is being pointed at. */
  let pointed: { x: number; y: number } | undefined;
  const sled = (edge: number, t: number) => {
    if (t < 0 || t > 1) return;
    const k = Math.min(1, wide / 900) * 0.55 + 0.35;
    g.save();
    g.translate(wide * (1.1 - 1.25 * t), edge * (0.62 - 0.34 * Math.sin(t * Math.PI)));
    g.rotate((t - 0.5) * -0.35);
    g.scale(k, k);
    g.strokeStyle = g.fillStyle = '#070a1c';
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(26, 17); g.lineTo(82, 17); g.quadraticCurveTo(94, 16, 92, 6);
    for (const x of [-20, -62]) { for (const [a, b] of [[-11, -20], [-8, -4], [8, 3], [11, 19]]) { g.moveTo(x + a!, 4); g.lineTo(x + b!, 16); } g.moveTo(x - 15, -7); g.lineTo(x - 20, -20); g.moveTo(x - 16, -12); g.lineTo(x - 9, -21); }
    g.moveTo(-62, 0); g.lineTo(34, 0);
    g.stroke();
    for (const x of [-20, -62]) { g.beginPath(); g.ellipse(x, 1, 14, 6, 0, 0, 7); g.ellipse(x - 17, -6, 6, 4, 0.5, 0, 7); g.fill(); }
    poly([[30, -4], [38, 11], [84, 11], [90, -14], [76, -8], [48, -2]], '#070a1c');
    g.beginPath(); g.arc(50, -8, 9, 0, 7); g.arc(50, -21, 6, 0, 7); g.arc(74, -11, 13, 0, 7); g.fill();
    poly([[44, -24], [56, -24], [60, -35]], '#070a1c');
    g.restore();
  };

  /** The wheel itself, seen from inside: the rim, the gondolas before and behind. */
  const wheel = (time: number) => {
    const light = LIGHT[hour || 'day'];
    const a = (sec / RIDE) * Math.PI * 2;
    const R = Math.max(560, Math.min(980, wide * 0.68));
    const place = (t: number) => [-Math.sin(t) * R, Math.cos(t) * R] as const;
    const [mx, my] = place(a);
    const [ox, oy] = [wide / 2 - mx, -46 - my];
    g.lineWidth = 9;
    g.strokeStyle = under('#e9edf2', light.wash);
    g.beginPath(); g.arc(ox, oy, R, 0, 7); g.stroke();
    g.lineWidth = 4;
    g.strokeStyle = under('#aeb7c2', light.wash);
    g.beginPath(); g.arc(ox, oy, R - 46, 0, 7); g.stroke();
    const n = data.colours.length;
    for (let i = -2; i <= 2; i++) {
      if (!i) continue;
      const t = a + (i / n) * Math.PI * 2;
      const [x, y] = place(t);
      const [px, py] = [ox + x, oy + y];
      g.beginPath(); g.moveTo(px, py); g.lineTo(ox + x * 0.6, oy + y * 0.6); g.stroke();
      if (light.lamps) { g.fillStyle = '#ffe36b'; for (const o of [0.25, 0.5, 0.75]) { const [lx, ly] = place(t - ((o * Math.sign(i)) / n) * Math.PI * 2); g.beginPath(); g.arc(ox + lx, oy + ly, 5, 0, 7); g.fill(); } }
      const k = Math.min(1, R / 900) * 0.9 + 0.1;
      g.save();
      g.translate(px, py);
      if (!still) g.rotate(Math.sin(time * 0.9 + i) * 0.02);
      g.scale(k, k);
      // A gondola in front of the house one is told about lets it be seen through.
      if (pointed) g.globalAlpha = Math.max(0.22, Math.min(1, Math.max(Math.abs(pointed.x - px) / k - 100, Math.abs(pointed.y - py - 124 * k) / k - 100) / 70));
      g.strokeStyle = under('#5d6470', light.wash);
      g.lineWidth = 8;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 40); g.stroke();
      g.fillStyle = under(data.colours[(((rides + i) % n) + n) % n]!, light.wash);
      g.beginPath(); g.roundRect(-92, 38, 184, 172, 34); g.fill();
      g.fillStyle = light.lamps ? '#ffd98a' : under('#a9cfe0', light.wash);
      g.beginPath(); g.roundRect(-70, 66, 140, 72, 14); g.fill();
      // On the seat of the one before: a left boot.
      if (i === 1) { g.fillStyle = '#c8352a'; g.beginPath(); g.roundRect(-8, 92, 22, 46, 5); g.fill(); g.beginPath(); g.roundRect(-34, 118, 48, 20, 9); g.fill(); }
      if (winter) { g.fillStyle = under('#ffffff', light.wash); g.beginPath(); g.moveTo(-92, 66); g.quadraticCurveTo(-92, 34, -58, 34); g.lineTo(58, 34); g.quadraticCurveTo(92, 34, 92, 66); g.quadraticCurveTo(60, 48, 30, 56); g.quadraticCurveTo(0, 64, -34, 54); g.quadraticCurveTo(-64, 48, -92, 66); g.fill(); }
      g.restore();
      g.strokeStyle = under('#aeb7c2', light.wash);
      g.lineWidth = 4;
    }
  };

  let before = performance.now();
  let drawn = 0;
  let frame = 0;
  const loop = (time: number) => {
    frame = requestAnimationFrame(loop);
    const dt = Math.min(0.1, (time - before) / 1000);
    before = time;
    if (riding) sec += dt;
    // Thirty pictures a second are plenty for something that goes so slowly.
    if (time - drawn < 30 || !wide || !hour) return;
    drawn = time;
    if (riding && sec >= RIDE) land();
    if (riding && !byHand) wanted = sec > SEA_FROM + 2 && sec < SEA_TO ? 'sea' : 'town';
    if (picked && sec > pickedTill) picked = undefined;
    const spoken = riding ? lineAt(lines, sec) : undefined;
    // Who has turned round by hand is not told about a house behind their back.
    const line = byHand && spoken?.ref && data.houses[byRef.get(spoken.ref)?.i ?? -1]?.side !== wanted ? undefined : spoken;
    if (riding && !picked) show(line?.text ?? (sec < 1 ? '' : shown), line?.ref);
    if (line?.ref) told.add(line.ref);
    if (line?.text.includes('予定にない') && sledAt < 0) sledAt = sec - 1;
    if (riding && sec > TOP.from + 3 && sec < TOP.to) noise.song();
    noise.height(riding ? heightAt(sec) : 0);

    // Turning round takes a breath in and out.
    open = wanted === side ? Math.min(1, open + dt * 3) : open - dt * 3;
    if (open <= 0) { side = wanted; open = 0; panTo = pan = 0; turn.textContent = side === 'town' ? '海のほうを見る' : '町のほうを見る'; }
    const ref = picked ?? line?.ref;
    const at = ref && !down ? data.houses[byRef.get(ref)?.i ?? -1] : undefined;
    const v: View = { w: wide, h: high, high: riding ? heightAt(sec) : 0, side, pan };
    if (at && at.side === side) {
      const x = project({ ...v, pan: panTo }, at.x, at.d).x;
      if (x < 70 || x > wide - 70) panTo += (wide / 2 - x) * 0.06;
      const limit = panLimit(wide);
      panTo = Math.max(-limit, Math.min(limit, panTo));
    }
    pan += (panTo - pan) * 0.14;
    paint(v, time / 1000);
    if (riding) wheel(time / 1000);
    if (open < 1) { g.globalAlpha = 1 - open; g.fillStyle = LIGHT[hour].sky[1]; g.fillRect(0, 0, wide, high); g.globalAlpha = 1; }
    root.dataset.ready = '';
  };
  void tint().catch(() => { say.textContent = '町の絵がとどきませんでした。もう一度ひらいてみてください。'; });
  const clock = setInterval(() => void tint().catch(() => undefined), 20_000);
  if (riding) board();
  frame = requestAnimationFrame(loop);
  signal.addEventListener('abort', () => { cancelAnimationFrame(frame); clearInterval(clock); });
}
