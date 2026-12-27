/** The moving part of /machi/bus/. Where the bus is comes from the clock (route.ts), never from here. */
import { jstParts, timeOfDay, tortoiseAt, type Tortoise } from '../machi';
import { aboard, lineAt, scriptOf, tripsOf, type Line, type Trip } from './lap';
import { BUS, SEAT_X } from './people';
import { CROSSING, passerAt } from './sky';
import { STAND, STOPS, busAt, nextStop, stopOf, type BusAt } from './route';

/** The same numbers as VIEW in street.ts, which is build-time only. */
const VIEW = { h: 420, kerb: 398, foot: 258 };
const TOP = 262;

interface Plan {
  starts: number[];
  marks: number[];
  widths: number[];
  length: number;
  spots: Record<string, number>[];
}
type Radio = typeof import('../radio/schedule');

/** ピンポン。 */
function chime(ac: AudioContext) {
  [[988, 0], [784, 0.32]].forEach(([hz, at]) => {
    const [o, g] = [ac.createOscillator(), ac.createGain()];
    const t = ac.currentTime + at + 0.02;
    o.type = 'triangle';
    o.frequency.value = hz;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.9);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + 1);
  });
}

export function startBus(signal: AbortSignal): void {
  const root = document.querySelector<HTMLElement>('[data-bus]');
  if (!root) return;
  const plan = JSON.parse(root.dataset.plan!) as Plan;
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const all = <T extends Element = HTMLElement>(s: string) => [...root.querySelectorAll<T>(s)];
  const stage = $('[data-stage]');
  // The street is a box at the foot of the picture: everything in it is sized by its height. The sky goes on above.
  const street = $('[data-street]');
  const say = $('[data-say]');
  const sign = $('[data-sign]');
  const signWord = $('[data-sign-word]');
  const push = $<HTMLButtonElement>('[data-push]');
  const run = $<HTMLButtonElement>('[data-run]');
  const seats = $<SVGGElement>('[data-seats]');
  const cars = all<SVGSVGElement>('[data-car]');
  const walkers = all<SVGSVGElement>('[data-walk]');
  const kame = $<SVGSVGElement>('[data-kame]');
  const hills = $('[data-hills]');
  const canvas = $<HTMLCanvasElement>('[data-weather]');
  const strips = all('.bus-strip').map((el) => [...el.children] as SVGSVGElement[]);
  const dots = all('[data-dot]');
  const bodies = $<HTMLTemplateElement>('[data-bodies]').content;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ?at=2026-12-24T17:09 starts the clock at another moment (Japan time), as on the map.
  const asked = new URLSearchParams(location.search).get('at');
  const from = asked && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(asked) ? Date.parse(`${asked}:00+09:00`) : NaN;
  const shift = Number.isFinite(from) ? from - Date.now() : 0;
  const now = () => Date.now() + shift;

  let k = 1;
  let wide = 0;
  const measureStage = () => {
    wide = street.clientWidth;
    k = street.clientHeight / VIEW.h;
    // The bubble's tail ends just above the roof.
    stage.style.setProperty('--roof', `${((VIEW.h - TOP) * k).toFixed(1)}px`);
    for (const strip of strips) strip.forEach((el, i) => { el.style.width = `${plan.widths[i] * k}px`; });
    for (const car of cars) {
      car.style.width = `${BUS.w * k}px`;
      car.style.top = `${TOP * k}px`;
    }
    for (const w of walkers) {
      w.style.width = `${104 * k}px`;
      w.style.top = `${(VIEW.kerb + 14 - 104) * k}px`;
    }
    kame.style.width = `${58 * k}px`;
    kame.style.top = `${(VIEW.foot + 8 - 34) * k}px`;
    canvas.width = Math.round(wide / 2);
    canvas.height = Math.round(stage.clientHeight / 2);
  };
  measureStage();
  addEventListener('resize', measureStage, { signal });

  let radio: Radio | undefined;
  let tortoise: Tortoise = tortoiseAt(now());
  /** The light, the weather and the tortoise: he only moves while nobody is looking. */
  const lookOut = () => {
    const ms = now();
    const { hour, month } = jstParts(ms);
    stage.dataset.time = timeOfDay(hour);
    stage.classList.toggle('is-winter', month === 12 || month <= 2);
    if (radio) stage.dataset.sky = radio.skyAt(ms / 1000);
  };
  const place = () => {
    tortoise = tortoiseAt(now());
    kame.querySelector('[data-kame-up]')!.classList.toggle('is-away', tortoise.mood === 'asleep');
    kame.querySelector('[data-kame-down]')!.classList.toggle('is-away', tortoise.mood !== 'asleep');
    lookOut();
  };
  place();
  // Over the roofs, by the clock: one thing a minute (sky.ts).
  const pass = $('[data-pass]');
  let passing = '';
  const lookUp = () => {
    const found = passerAt(now(), stage.dataset.time === 'night');
    const key = found ? `${found.n}${found.passer.id}` : '';
    if (key === passing) return;
    passing = key;
    pass.innerHTML = found ? `<i style="animation-duration:${CROSSING}ms;animation-delay:${-Math.round(found.far * CROSSING)}ms"><svg viewBox="0 0 160 110">${found.passer.art}</svg></i>` : '';
  };
  lookUp();
  const above = setInterval(lookUp, 1000);
  signal.addEventListener('abort', () => clearInterval(above));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) place(); }, { signal });
  void import('../radio/schedule').then((m) => {
    if (signal.aborted) return;
    radio = m;
    script = undefined;
    lookOut();
  }).catch(() => { /* the sky stays clear and the driver says less */ });

  /** What the driver adds before stop `s`. */
  const note = (s: number): string | undefined => {
    if (stopOf(tortoise.ref) === s)
      return tortoise.mood === 'asleep' ? '右側の庭でカメの部長が寝ています。静かに通ります。' : '右側にカメの部長が見えます。手をふってもふり返しません。';
    if (s === 2 && radio) return `放送局は、いま「${radio.CORNERS[radio.slotOf(radio.slotNumber(now() / 1000)).kind]}」の時間です。`;
    return undefined;
  };

  let lap = NaN;
  let trips: Trip[] = [];
  let script: Line[][] | undefined;
  let shown = '';
  const seat = (s: number) => {
    const riders = aboard(trips, s);
    seats.replaceChildren(
      ...riders.map(({ rider, seat: n }) => {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        const body = bodies.querySelector(`[data-body="${rider.id}"]`);
        if (body) g.append(document.importNode(body, true));
        g.setAttribute('transform', `translate(${SEAT_X[n]} 88)`);
        g.dataset.rider = rider.id;
        return g;
      }),
    );
  };

  // Riding, or standing at a stop and seeing the bus go.
  let off: number | undefined;
  let wants = false;
  let camera = NaN;
  let chase = 0;
  let sound: AudioContext | undefined;
  const lamp = $('[data-ask-lamp]');
  push.addEventListener('click', () => {
    wants = !wants;
    push.setAttribute('aria-pressed', String(wants));
    push.textContent = wants ? '次でとまります' : 'とまります';
    lamp.classList.toggle('is-on', wants);
    if (!wants) return;
    try {
      sound ??= new AudioContext();
      void sound.resume();
      chime(sound);
    } catch { /* no sound here */ }
  }, { signal });
  signal.addEventListener('abort', () => void sound?.close());

  const getOff = (stop: number) => {
    off = stop;
    stage.classList.add('is-off');
    wants = false;
    push.setAttribute('aria-pressed', 'false');
    push.textContent = 'とまります';
    lamp.classList.remove('is-on');
    push.hidden = true;
    run.hidden = false;
    for (const el of all('[data-here]')) el.hidden = Number(el.dataset.here) !== stop;
    // The houses one got off to come up under the picture.
    $(`[data-here="${stop}"]`).scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  };
  run.addEventListener('click', () => {
    off = undefined;
    stage.classList.remove('is-off');
    scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    chase = performance.now();
    run.hidden = true;
    push.hidden = false;
    for (const el of all('[data-here]')) el.hidden = true;
    push.focus({ preventScroll: true });
  }, { signal });

  /** The shortest way round from a to b. */
  const gap = (a: number, b: number) => ((((b - a) % plan.length) + plan.length * 1.5) % plan.length) - plan.length / 2;

  const walk = (el: SVGSVGElement, id: string | undefined, x: number, p: number, inward: boolean) => {
    const body = id && p > 0 && p < 1 && bodies.querySelector(`[data-body="${id}"]`);
    el.classList.toggle('is-on', !!body);
    if (!body) return;
    if (el.dataset.who !== id) {
      el.replaceChildren(document.importNode(body, true));
      el.dataset.who = id;
    }
    const step = still ? 0 : Math.abs(Math.sin(p * 18)) * -5;
    el.style.opacity = String(Math.min(1, inward ? (1 - p) * 6 : p * 6, inward ? p * 8 : (1 - p) * 5));
    el.style.transform = `translate(${x - 52 * k}px, ${step * k}px)`;
  };

  const flakes = Array.from({ length: 90 }, (_, i) => ({ x: ((i * 73) % 97) / 97, y: ((i * 41) % 89) / 89, r: 0.8 + ((i * 7) % 5) / 4 }));
  const ctx = canvas.getContext('2d');
  let drift = 0;
  const weather = (sec: number, dt: number, moved: number) => {
    if (!ctx) return;
    const { width: w, height: h } = canvas;
    ctx.clearRect(0, 0, w, h);
    const sky = stage.dataset.sky;
    drift += (moved * k) / 2;
    if (sky === 'fog') {
      ctx.fillStyle = 'rgba(236,240,243,.5)';
      ctx.fillRect(0, 0, w, h);
    }
    if (sky !== 'snow' && sky !== 'rain') return;
    const rain = sky === 'rain';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(214,232,244,.75)';
    ctx.beginPath();
    for (const f of flakes) {
      const y = ((f.y + sec * (rain ? 1.1 : 0.06 + f.r * 0.03)) % 1) * h;
      const x = (((f.x * w + drift * (0.6 + f.r * 0.2) + (rain ? 0 : Math.sin(sec + f.x * 20) * 5)) % w) + w) % w;
      if (rain) {
        ctx.moveTo(x, y);
        ctx.lineTo(x - 1.5, y + 8);
      } else {
        ctx.moveTo(x + f.r, y);
        ctx.arc(x, y, f.r, 0, 7);
      }
    }
    if (rain) ctx.stroke();
    else ctx.fill();
  };

  let frame = 0;
  let before = performance.now();
  let hillsAt = 0;
  let second = -1;
  let stood: BusAt | undefined;
  const draw = (time: number) => {
    frame = requestAnimationFrame(draw);
    const ms = now();
    const bus = busAt(ms);
    if (still) bus.way = 0;
    if (bus.lap !== lap) {
      lap = bus.lap;
      trips = tripsOf(lap);
      script = undefined;
    }
    script ??= scriptOf(trips, note);
    const next = nextStop(bus.stop);
    const x = plan.marks[bus.stop] + gap(plan.marks[bus.stop], plan.marks[next]) * bus.way;
    if (stood && stood.stop !== bus.stop && wants && off === undefined) getOff(bus.stop);
    if (!stood || stood.stop !== bus.stop || stood.lap !== bus.lap) {
      dots.forEach((d, i) => d.classList.toggle('is-here', i === bus.stop));
      seat(bus.stop);
    }
    stood = bus;

    // The camera rides along, stays where one got off, or runs after the bus.
    const old = camera;
    if (off !== undefined) camera = plan.marks[off];
    else if (chase && Number.isFinite(camera)) {
      const p = Math.min(1, (time - chase) / 1600);
      camera += gap(camera, x) * p * p;
      if (p >= 1) chase = 0;
    } else camera = x;
    const moved = Number.isFinite(old) ? gap(old, camera) : 0;

    const mid = wide / 2;
    const toScreen = (at: number) => mid - gap(camera, at) * k;
    for (const strip of strips)
      strip.forEach((el, i) => {
        const right = toScreen(plan.starts[i] + plan.widths[i] / 2) + (plan.widths[i] / 2) * k;
        const left = right - plan.widths[i] * k;
        const out = left > wide || right < 0;
        el.classList.toggle('is-away', out);
        if (!out) el.style.transform = `translateX(${left.toFixed(1)}px)`;
      });
    const kameStop = stopOf(tortoise.ref);
    const spot = plan.spots[kameStop]?.[tortoise.ref];
    // At the river there is no door to stand at: he is on the bank.
    const kx = toScreen(plan.starts[kameStop] + plan.widths[kameStop] - (spot ?? 590) - 66);
    kame.classList.toggle('is-away', kx < -90 || kx > wide + 90);
    kame.style.transform = `translateX(${kx.toFixed(1)}px)`;

    const bx = toScreen(x) - (BUS.w / 2) * k;
    const shake = still || bus.t < STAND ? 0 : Math.sin(time / 90) * 0.7;
    for (const car of cars) car.style.transform = `translate(${bx.toFixed(1)}px, ${shake.toFixed(2)}px)`;
    if (!still) cars[0].style.setProperty('--turn', `${(-x * 3.6).toFixed(0)}deg`);
    hillsAt += moved * k * 0.18;
    hills.style.backgroundPositionX = `${hillsAt.toFixed(1)}px`;

    const [getsOff, getsOn] = [trips.find((t) => t.rider.to === bus.stop), trips.find((t) => t.rider.from === bus.stop)];
    const p1 = (bus.t - 0.6) / 4;
    walk(walkers[0], getsOff?.rider.id, bx + (BUS.front - 60 * p1) * k, p1, false);
    const p2 = (bus.t - (getsOff ? 5 : 1)) / 3.4;
    walk(walkers[1], getsOn?.rider.id, bx + (BUS.back + 64 * (1 - p2)) * k, p2, true);
    if (getsOn) seats.querySelector(`[data-rider="${getsOn.rider.id}"]`)?.classList.toggle('is-out', p2 < 0.9);

    const sec = ms / 1000;
    weather(sec, (time - before) / 1000, moved);
    before = time;
    if (Math.floor(sec) !== second) {
      second = Math.floor(sec);
      if (second % 30 === 0) lookOut();
    }

    const riding = off === undefined;
    const line = lineAt(script, bus.stop, bus.t);
    const at = riding ? `${line?.driver ? '運転手: ' : ''}${line?.text ?? `${STOPS[bus.stop].name}です。`}` : `バスは、${bus.t < STAND ? `「${STOPS[bus.stop].name}」にとまっています` : `「${STOPS[next].name}」へむかっています`}。`;
    if (at !== shown) {
      shown = at;
      say.textContent = at;
      signWord.textContent = riding && bus.t >= STAND ? '次は' : riding ? 'ただいま' : 'いまいる所は';
      sign.textContent = STOPS[riding ? (bus.t >= STAND ? next : bus.stop) : off!].name;
    }
  };
  frame = requestAnimationFrame(draw);
  signal.addEventListener('abort', () => cancelAnimationFrame(frame));
}
