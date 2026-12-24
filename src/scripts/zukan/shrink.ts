import { DARK_FROM, HAIR, WAVES, farText, hairFor, length, lightLeft } from '../../lib/zukan/mikuro';

/**
 * 第3巻「ミクロ」: going down the page is getting smaller. One number, how tall you are now, is worked out from the scroll;
 * everything on the screen (the hair you stand on, the things beside you, the waves of light) is drawn at its true size against it.
 */
export function shrink(root: HTMLElement, signal: AbortSignal) {
  const canvas = root.querySelector<HTMLCanvasElement>('[data-stage]')!;
  const pen = canvas.getContext('2d');
  if (!pen) return;
  const find = (name: string) => root.querySelector<HTMLElement>(`[data-${name}]`)!;
  const [pre, num, unit, hairText] = [find('pre'), find('num'), find('unit'), find('hair')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const page = getComputedStyle(root).getPropertyValue('--zmi-lamp').trim().split(' ').map(Number);
  const NIGHT = 16;
  const font = getComputedStyle(root).fontFamily;
  const yellow = getComputedStyle(root).getPropertyValue('--hi');

  const holder = canvas.parentElement!;
  const pics = [...root.querySelectorAll<HTMLElement>('[data-span]')].map((el) => ({ el, img: el.querySelector('img')!, lid: el.querySelector<HTMLElement>('[data-lid]'), span: Number(el.dataset.span), y: 0, own: 1, near: false }));
  const marks = [...root.querySelectorAll<HTMLElement>('[data-tall]')].map((el) => ({ el, tall: Number(el.dataset.tall), y: 0 }));
  /** Sizes on the screen, in CSS pixels. */
  let [w, h, person, ground, eye] = [0, 0, 0, 0, 0];
  let stops: { y: number; tall: number }[] = [];
  let tall = 1;
  let steps = 0;
  let time = 0;

  const measure = () => {
    w = holder.clientWidth;
    h = holder.clientHeight;
    const k = Math.min(2, devicePixelRatio || 1);
    // Setting a size wipes the sheet, so only when it has really changed
    const [cw, ch] = [Math.round(w * k), Math.round(h * k)];
    if (canvas.width !== cw || canvas.height !== ch) Object.assign(canvas, { width: cw, height: ch });
    pen.setTransform(k, 0, 0, k, 0, 0);
    person = w < 760 ? 84 : 128;
    ground = w < 760 ? 64 : 84;
    eye = (innerHeight - ground) * 0.47;
    const mid = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return r.top + scrollY + r.height / 2;
    };
    for (const p of pics) {
      p.y = mid(p.el);
      p.own = p.el.clientWidth / p.span;
    }
    for (const m of marks) m.y = mid(m.el);
    // At the top everything is about as large as it really is: a phone has some 6 pixels to the millimetre, a desk screen 4.4
    const real = matchMedia('(pointer: coarse)').matches ? 6100 : 4400;
    stops = [{ y: eye, tall: person / real }, ...pics.map((p) => ({ y: p.y, tall: person / p.own })), ...marks].map(({ y, tall: t }) => ({ y, tall: t })).sort((a, b) => a.y - b.y);
    // Never larger again on the way down
    stops.forEach((s, i) => i && (s.tall = Math.min(s.tall, stops[i - 1]!.tall)));
  };

  const tallAt = (y: number) => {
    let i = stops.findIndex((s) => s.y > y);
    if (i < 0) return stops.at(-1)!.tall;
    i = Math.max(1, i);
    const [a, b] = [stops[i - 1]!, stops[i]!];
    const x = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y || 1)));
    // Slow beside a thing, fast between two
    const e = x * x * x * (x * (6 * x - 15) + 10);
    return Math.exp(Math.log(a.tall) + (Math.log(b.tall) - Math.log(a.tall)) * (0.85 * e + 0.15 * x));
  };

  const noise = (n: number) => {
    const s = Math.sin(n * 127.1) * 43758.5453;
    return s - Math.floor(s);
  };
  const wave1 = (x: number) => {
    const i = Math.floor(x);
    const f = x - i;
    return noise(i) + (noise(i + 1) - noise(i)) * f * f * (3 - 2 * f);
  };
  const soft = (a: number, b: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  /** The hair, lying across. Plates 0.0005 mm thick overlap on it; you stand at the foot of the edge of one. */
  const PLATE = 8e-6;
  const EDGE = 0.5e-6;
  const FOOT = 3e-9;
  const drawHair = (s: number, x0: number, dark: number) => {
    const y0 = h - ground;
    const thick = HAIR * s;
    const at = (x: number) => {
      const d = (x - x0) / s - FOOT;
      return y0 - (1 - (((d / PLATE) % 1) + 1) % 1) * EDGE * s;
    };
    const body = pen.createLinearGradient(0, y0, 0, y0 + Math.min(thick, ground * 3));
    const seen = Math.min(1, (ground * 3) / thick);
    for (let i = 0; i <= 6; i++) {
      const deep = Math.acos(1 - 2 * Math.min(1, (i / 6) * seen));
      const l = 0.30 + 0.70 * Math.max(0, Math.cos(deep - 0.5)) ** 2;
      const [r, g, b] = [74 * l, 45 * l, 32 * l];
      const grey = 88 * l;
      body.addColorStop(i / 6, `rgb(${[r, g, b].map((c) => Math.round(c + (grey - c) * dark)).join(' ')})`);
    }
    pen.fillStyle = body;
    pen.beginPath();
    if (PLATE * s < 3) pen.rect(0, y0, w, Math.max(thick, 0.45));
    else {
      pen.moveTo(0, h + 2);
      const from = Math.floor((-x0 / s - FOOT) / PLATE);
      const to = Math.ceil(((w - x0) / s - FOOT) / PLATE);
      for (let k = from; k <= to; k++) {
        const x = x0 + (FOOT + k * PLATE) * s;
        // Up at the edge, then slowly down to the foot of the next
        pen.lineTo(Math.max(-1, x), x < 0 ? at(0) : y0 - EDGE * s);
        const end = x + PLATE * s;
        pen.lineTo(Math.min(w + 1, end), end > w ? at(w) : y0);
        if (end > w) break;
      }
      pen.lineTo(w + 2, h + 2);
      const low = y0 + thick;
      if (low < h) {
        pen.lineTo(w + 2, low);
        pen.lineTo(-2, low);
      }
    }
    pen.fill();
    // The edges, ragged, running down over the round side
    if (PLATE * s > 5) {
      pen.lineWidth = Math.min(2.4, 0.5 + EDGE * s * 0.25);
      const show = soft(5, 16, PLATE * s) * 0.55;
      const from = Math.floor(-x0 / s / PLATE) - 1;
      const to = Math.ceil((w - x0) / s / PLATE) + 1;
      for (let k = from; k <= to && to - from < 400; k++) {
        const x = x0 + (FOOT + k * PLATE) * s;
        pen.strokeStyle = dark > 0.5 ? `rgb(190 190 190 / ${show})` : `rgb(196 142 104 / ${show})`;
        pen.beginPath();
        const parts = PLATE * s < 40 ? 7 : 16;
        for (let i = 0; i <= parts; i++) {
          const y = y0 + (Math.min(thick, ground + 6) * i) / parts;
          const a = Math.acos(1 - 2 * Math.min(1, (y - y0) / thick));
          const j = (wave1(a * 5 + k * 17.3) - wave1(k * 17.3) + 0.35 * (wave1(a * 19 + k * 7.1) - wave1(k * 7.1))) * PLATE * 0.7 * s;
          if (i) pen.lineTo(x + j, y);
          else pen.moveTo(x + j, y);
        }
        pen.stroke();
      }
    }
    // The wall beside you: lit along its edge
    const cliff = x0 + FOOT * s;
    if (EDGE * s > 6 && cliff < w + 4) {
      // A plate is itself in layers, harder on top, softer below
      const end = Math.min(w - cliff, PLATE * s);
      for (const [top, part, light] of [[0, 0.16, 0.13], [0.16, 0.36, 0.05], [0.52, 0.42, -0.10], [0.94, 0.06, 0.20]] as const) {
        pen.fillStyle = light > 0 ? `rgb(255 255 255 / ${light})` : `rgb(0 0 0 / ${-light * 2})`;
        pen.fillRect(cliff, y0 - EDGE * s * (1 - top), end, EDGE * s * part);
      }
      pen.fillStyle = dark > 0.5 ? 'rgb(150 150 150)' : 'rgb(150 104 76)';
      pen.fillRect(cliff, y0 - EDGE * s, Math.min(3, 1 + EDGE * s * 0.01), EDGE * s);
    }
    // Fat on the hair: one layer of molecules, some 2 nm high, standing like grass
    const blade = 2e-9 * s;
    if (blade > 2.5) {
      pen.strokeStyle = `rgb(178 178 178 / ${soft(2.5, 9, blade)})`;
      pen.lineWidth = Math.max(1, blade * 0.075);
      const gap = 0.48e-9 * s;
      const first = Math.floor(-x0 / gap);
      pen.beginPath();
      for (let k = first; k * gap + x0 < w; k++) {
        const x = x0 + (k + 0.5 * noise(k)) * gap;
        if (x > cliff) break;
        const lean = (noise(k + 0.5) - 0.5) * 0.5 + (calm ? 0 : 0.12 * Math.sin(time * 1.6 + k * 0.7));
        const y = at(x) + 1;
        pen.moveTo(x, y);
        pen.quadraticCurveTo(x + lean * blade * 0.2, y - blade * 0.55, x + lean * blade, y - blade * (0.8 + 0.3 * noise(k + 9)));
      }
      pen.stroke();
    }
  };

  /** You, from the side, looking at what stands beside you. */
  const drawYou = (x: number, dark: number) => {
    const y = h - ground + 0.5;
    const ink = dark > 0.5 ? '#efefef' : '#14181c';
    const u = person / 100;
    const P = (px: number, py: number) => [x + px * u, y - py * u] as const;
    const go = Math.sin(steps);
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    const line = (wide: number, ...pts: (readonly [number, number])[]) => {
      pen.lineWidth = wide * u;
      pen.beginPath();
      pts.forEach(([a, b], i) => (i ? pen.lineTo(a, b) : pen.moveTo(a, b)));
      pen.stroke();
    };
    pen.strokeStyle = ink;
    pen.fillStyle = ink;
    // Legs: hip, knee, heel, toe
    for (const side of [1, -1]) {
      const a = 0.11 * side + 0.42 * go * side;
      const lift = Math.max(0, Math.cos(steps) * side) * 5 * Math.min(1, moving);
      const knee = [1 - 23 * Math.sin(a), 48 - 22 * Math.cos(a) + lift * 0.6] as const;
      const heel = [knee[0] + 2 - 20 * Math.sin(a * 0.55 - 0.05), 3.2 + lift] as const;
      line(8.4, P(1, 48), P(...knee));
      line(7, P(...knee), P(...heel));
      line(5.6, P(...heel), P(heel[0] - 7, 2.8 + lift));
    }
    // The pack on the back, the one bright thing
    pen.fillStyle = dark > 0.5 ? '#9a9a9a' : yellow;
    pen.beginPath();
    pen.roundRect(x + 4 * u, y - 82 * u, 15 * u, 29 * u, 5 * u);
    pen.fill();
    pen.fillStyle = ink;
    // Coat
    pen.beginPath();
    pen.moveTo(...P(-5, 80));
    pen.quadraticCurveTo(...P(3, 85), ...P(8, 78));
    pen.lineTo(...P(10, 50));
    pen.quadraticCurveTo(...P(11, 42), ...P(10, 40));
    pen.lineTo(...P(-8.5, 40));
    pen.quadraticCurveTo(...P(-10, 60), ...P(-5, 80));
    pen.fill();
    // Near arm, a little lighter so that it can be told from the coat
    pen.strokeStyle = dark > 0.5 ? '#cfcfcf' : '#39424a';
    const s = 0.10 - 0.36 * go;
    const elbow = [1 - 15 * Math.sin(s), 76 - 15 * Math.cos(s)] as const;
    line(6, P(1, 76), P(...elbow), P(elbow[0] - 6 - 4 * Math.sin(s), elbow[1] - 11));
    pen.strokeStyle = ink;
    // Neck, head looking up, nose, cap of hair
    line(5.5, P(0, 80), P(-1.5, 88));
    pen.beginPath();
    pen.ellipse(...P(-2.5, 93.5), 7.2 * u, 8 * u, 0.12, 0, Math.PI * 2);
    pen.fill();
    pen.beginPath();
    pen.moveTo(...P(-8.6, 96.5));
    pen.lineTo(...P(-12, 93.2));
    pen.lineTo(...P(-8.4, 91.8));
    pen.fill();
    pen.beginPath();
    pen.ellipse(...P(1.5, 95.5), 7.6 * u, 7.6 * u, 0, 0, Math.PI * 2);
    pen.fill();
  };

  const LIGHT = [
    { wave: WAVES.red, name: '赤い光', rgb: '228 40 32' },
    { wave: WAVES.green, name: 'みどりの光', rgb: '0 138 62' },
    { wave: WAVES.violet, name: 'むらさきの光', rgb: '122 74 224' },
  ];
  /** Waves of light at their true length. When you are smaller than one, it is gone for you. */
  const drawLight = (s: number) => {
    LIGHT.forEach(({ wave, name, rgb }, i) => {
      const long = wave * s;
      const show = soft(1.04e-6, 0.88e-6, tall) * soft(wave * 0.62, wave * 1.15, tall);
      if (show < 0.01) return;
      // High up, clear of what is being read
      const y = h - innerHeight + (w < 760 ? 172 : 196) + i * (w < 760 ? 46 : 60);
      const high = Math.min(person * 0.17, long * 0.16);
      pen.strokeStyle = `rgb(${rgb} / ${show})`;
      pen.lineWidth = 3;
      pen.beginPath();
      for (let x = -4; x <= w + 4; x += 3) {
        const v = y - high * Math.sin(((x + time * 90) / long) * Math.PI * 2);
        if (x < 0) pen.moveTo(x, v);
        else pen.lineTo(x, v);
      }
      pen.stroke();
      const { pre: a, n, unit: b } = length(wave);
      pen.font = `800 ${w < 760 ? 13 : 15}px ${font}`;
      const text = `${name}　波1つが ${a}${n}${b}`;
      const wide = pen.measureText(text).width;
      const left = Math.max(16, (w - 1200) / 2);
      pen.fillStyle = `rgb(255 255 255 / ${show})`;
      pen.beginPath();
      pen.roundRect(left, y - 13, wide + 22, 26, 13);
      pen.fill();
      pen.fillStyle = `rgb(20 24 28 / ${show})`;
      pen.textBaseline = 'middle';
      pen.fillText(text, left + 11, y + 1);
    });
  };

  /** Beside you on the first screen, as small as they really are. They move away as you shrink. */
  const drawSpeck = (s: number, x0: number) => {
    const first = person / stops[0]!.tall;
    const show = 1 - soft(1.15, 2.2, s / first);
    if (show <= 0) return;
    const x = x0 - (w < 760 ? 120 : 190) * (s / first);
    const y = h - ground;
    const a = 400e-6 * s;
    pen.fillStyle = `rgb(20 24 28 / ${show})`;
    pen.fillRect(x - a / 2, y - a, a, a);
    pen.fillRect(x - 0.5, y - 34, 1, 34 - a - 3);
    pen.font = `700 ${w < 760 ? 13 : 14}px ${font}`;
    pen.textAlign = 'center';
    pen.textBaseline = 'alphabetic';
    pen.fillText('この点が、塩ひとつぶ', x, y - 41);
    pen.textAlign = 'left';
  };

  let moving = 0;
  let shown = '';
  let hung = '';
  const paint = () => {
    const s = person / tall;
    const left = lightLeft(tall);
    const dark = tall < DARK_FROM ? 1 : 0;
    const back = left.map((l, i) => Math.round(NIGHT + ((page[i] ?? 236) - NIGHT) * l));
    const bright = (0.3 * back[0]! + 0.59 * back[1]! + 0.11 * back[2]!) / 255;
    // Touching the page's colour makes the browser look at every rule again, so only when it changes
    const colour = `rgb(${back.join(' ')})`;
    if (colour !== hung) {
      hung = colour;
      for (const el of [root, document.body]) {
        el.style.setProperty('--zmi-page', colour);
        el.classList.toggle('zmi-night', bright < 0.42);
        el.classList.toggle('zmi-grey', left[2] < 0.02);
      }
    }
    const parts = length(tall);
    const text = `${parts.pre}${parts.n}${parts.unit}`;
    if (text !== shown) {
      shown = text;
      pre.textContent = parts.pre;
      num.textContent = parts.n;
      unit.textContent = parts.unit;
      const now = scrollY < innerHeight * 0.1;
      hairText.textContent = now ? '髪の毛 1本。ほぼ実物大' : `髪の毛。いまのあなたには、太さ ${farText(hairFor(tall))}`;
    }
    // Written on the hair once there is room for it, before that under it
    const thick = HAIR * s;
    hairText.classList.toggle('is-on', thick >= 40);
    hairText.style.top = `${h - ground + (thick < 40 ? thick + 7 : Math.min(thick, ground) / 2 - 10)}px`;
    pen.clearRect(0, 0, w, h);
    const x0 = w < 760 ? w - 42 : Math.min(w - 74, w / 2 + 640);
    drawLight(s);
    // What comes up the page comes up from behind the hair
    pen.fillStyle = `rgb(${back.join(' ')})`;
    pen.fillRect(0, h - ground, w, ground);
    drawHair(s, x0, dark);
    drawSpeck(s, x0);
    drawYou(x0 - (w < 760 ? 14 : 20), dark);
    if (!calm)
      for (const p of pics) {
        const k = s / p.own;
        const near = Math.abs(p.y - scrollY - eye) < innerHeight * 1.3;
        // A sheet of its own on the graphics chip only for what can be seen
        if (near !== p.near) p.img.style.willChange = (p.near = near) ? 'transform' : 'auto';
        if (!near) continue;
        // Too near to see whole, it goes out of focus and away
        p.img.style.transform = `scale(${Math.min(k, 3.2).toFixed(4)})`;
        p.img.style.opacity = String(k > 1 ? 1 - soft(1.35, 3.2, k) : soft(0.004, 0.03, k));
        // A lid over it is as large as it is, and goes with it
        if (p.lid) Object.assign(p.lid.style, { transform: p.img.style.transform, opacity: p.img.style.opacity });
      }
  };

  let asked = 0;
  let last = 0;
  let lastY = scrollY;
  const frame = (t: number) => {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
    last = t;
    const dy = Math.abs(scrollY - lastY);
    // The light runs and the grass sways while you scroll. When nothing moves, nothing is drawn.
    if (!calm && dy > 0.5) time += dt;
    lastY = scrollY;
    // It walks while you scroll, and stands still when you stop
    if (!calm) {
      moving += ((dy > 0.5 ? 1 : 0) - moving) * Math.min(1, dt * 9);
      if (dy > 0.5) steps += Math.min(dy * 0.028, dt * 11);
      else {
        const rest = Math.round(steps / Math.PI) * Math.PI;
        steps += (rest - steps) * Math.min(1, dt * 8);
      }
    }
    tall = tallAt(scrollY + eye);
    paint();
    asked = 0;
    if (!calm && inView && !document.hidden && (dy > 0.5 || moving > 0.02)) ask();
    else last = 0;
  };
  let inView = true;
  const ask = () => {
    asked ||= requestAnimationFrame(frame);
  };
  const again = () => {
    measure();
    ask();
  };
  const watch = new IntersectionObserver(([e]) => {
    inView = e!.isIntersecting;
    ask();
  });
  watch.observe(root);
  // The list grows when the letters arrive; a phone's address bar coming and going changes only the height
  const size = new ResizeObserver(again);
  size.observe(root);
  addEventListener('scroll', ask, { signal, passive: true });
  addEventListener('resize', again, { signal });
  document.addEventListener('visibilitychange', ask, { signal });
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(asked);
    watch.disconnect();
    size.disconnect();
    document.body.classList.remove('zmi-night', 'zmi-grey');
    document.body.style.removeProperty('--zmi-page');
  });
  root.classList.add('is-live');
  again();
}
