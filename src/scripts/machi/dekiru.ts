/** 町ができるまで (/machi/dekiru-made/): the film, run by run. The camera's sums are in src/lib/machi-camera.ts. */
import { FAR, apart, between, framed, glideMs, houseBox, shotsOf, slicesOf, union, viewFor, wholeView, type Box, type Inset, type Pt } from '../../lib/machi-camera';
import { holdOf, type HistoryRun } from '../../lib/machi-history';
import { timeOfDay } from '../../lib/machi-time';

/** Height of one row of districts on the wide map. */
const ROW = 548;

export interface FilmSpot { x: number; y: number; spot: string; near: string; title: string; href: string }
export interface Film {
  runs: (HistoryRun & { href: string })[];
  /** Where each place stands, on the wide map. */
  spots: Record<string, FilmSpot>;
  world: { w: number; h: number };
}

export function runFilm(root: HTMLElement, { runs, spots, world }: Film, signal: AbortSignal): void {
  const $ = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-deki-${name}]`)!;
  const stage = $('stage');
  const view = $('view');
  const film = $<SVGSVGElement>('film');
  const town = $('town');
  const names = $('names');
  const card = $('card');
  const range = $<HTMLInputElement>('range');
  const play = $<HTMLButtonElement>('play');
  const speed = $<HTMLButtonElement>('speed');
  const start = $<HTMLButtonElement>('start');
  const ring = $('ring');
  const frame = $('frame');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /** The run each place came with; a building shared by two works goes up with the first. */
  const since = new Map<string, number>();
  for (const r of runs) for (const ref of r.built) since.set(ref, r.no);
  const parts = [...film.querySelectorAll<SVGGElement>('[data-b]')].map((g) => {
    const refs = g.dataset.b!.split(' ');
    const ref = refs.reduce((a, b) => ((since.get(b) ?? 0) < (since.get(a) ?? 0) ? b : a));
    return { g, ref, from: since.get(ref) ?? 0 };
  });
  const lots = [...film.querySelectorAll<SVGGElement>('[data-lot]')].map((g) => ({ g, ref: g.dataset.lot!, from: since.get(g.dataset.lot!) ?? 0 }));
  const tiles = [...film.querySelectorAll<SVGGElement>('[data-tile]')].map((g) => ({ g, box: JSON.parse(g.dataset.tile!) as Box }));
  const dots = [...town.querySelectorAll<SVGPathElement>('[data-deki-dot]')].map((g) => ({ g, ref: g.dataset.dekiDot! }));
  const edge = $<SVGPathElement>('edge');
  const count: number[] = [0];
  const wrong: number[] = [0];
  for (const r of runs) {
    count.push(count.at(-1)! + r.built.length);
    wrong.push(wrong.at(-1)! + (r.slip ? 1 : 0));
  }

  const point = (ref: string): Pt => [spots[ref]!.x, spots[ref]!.y];
  const boxOf = (refs: readonly string[]) => union(refs.map((ref) => houseBox(point(ref))));

  let at = 0;
  let playing = false;
  let fast = 1;
  let timer = 0;
  let frameId = 0;
  /** Each new order of things makes what was still waiting stop. */
  let turn = 0;
  let camera: Box = { x: 0, y: 0, ...world };
  /** What the camera is on, so that a window of another size can be framed again. */
  let subject: string[] = [];

  const size = () => ({ w: view.clientWidth || 1, h: view.clientHeight || 1 });
  let sized = size();
  /* The whole town at rest, in a wide window: the same drawing shown in slices side by side. */
  const sheet = $<SVGSVGElement>('slices');
  const SVG = 'http://www.w3.org/2000/svg';
  let cut: ReturnType<typeof slicesOf> | null = null;
  const unslice = () => {
    cut = null;
    sheet.replaceChildren();
    film.style.visibility = '';
  };
  const slice = () => {
    unslice();
    const screen = size();
    const gaps = inset();
    const plan = slicesOf({ w: screen.w - gaps.l - gaps.r, h: screen.h - gaps.t - gaps.b }, world, ROW);
    if (plan.count < 2) return;
    cut = plan;
    const v = viewFor({ x: 0, y: 0, w: plan.w, h: plan.h }, screen, plan, gaps);
    sheet.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
    for (let i = 0; i < plan.count; i++) {
      const piece = document.createElementNS(SVG, 'svg');
      const tall = Math.min(plan.h, world.h - i * plan.h);
      for (const [key, value] of Object.entries({ x: i * (world.w + plan.gap), y: 0, width: world.w, height: tall, viewBox: `0 ${i * plan.h} ${world.w} ${tall}` })) piece.setAttribute(key, String(value));
      const use = document.createElementNS(SVG, 'use');
      use.setAttribute('href', '#deki-world');
      piece.append(use);
      sheet.append(piece);
    }
    film.style.visibility = 'hidden';
  };
  /** With the whole town in the big picture, the small one would only say it again: the big one takes its room too. */
  const whole = (on: boolean) => {
    if (!on) unslice();
    const before = size().w;
    stage.classList.toggle('is-whole', on);
    sized = size();
    camera = { ...camera, w: (camera.w * sized.w) / before };
  };
  /** What lies over the picture: the title at the top, the card at the foot (or at the side, on a phone on its side). */
  const inset = (): Inset => {
    // At the side only where the style puts it there: a narrow card centred at the foot is still at the foot.
    const side = !card.hidden && card.offsetWidth < view.clientWidth * 0.45 && card.offsetLeft <= 40;
    // With the whole town in a wide window, the card and the button stand beside it and the title over that side.
    const beside = stage.classList.contains('is-whole') && view.clientWidth > view.clientHeight && view.clientWidth >= 640;
    const l = side ? card.offsetLeft + card.offsetWidth + 16 : beside && !start.hidden ? start.offsetLeft + start.offsetWidth + 16 : 0;
    return { l, t: beside ? 8 : 56, r: beside ? 8 : 0, b: !card.hidden && !side ? card.offsetHeight + 16 : !start.hidden && !beside ? 76 : 8 };
  };
  const aim = (refs: readonly string[]) => (refs.length ? viewFor(boxOf(refs), size(), world, inset()) : wholeView(size(), world, inset()));

  const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(3)}%`;
  const draw = (v: Box) => {
    camera = v;
    film.setAttribute('viewBox', `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.w.toFixed(1)} ${v.h.toFixed(1)}`);
    // Only the districts in view are drawn; a roof or a tree may stand a little outside its own.
    for (const { g, box } of tiles) {
      const seen = box.x < v.x + v.w + 150 && box.x + box.w > v.x - 150 && box.y < v.y + v.h + 150 && box.y + box.h > v.y - 150;
      g.style.display = seen ? '' : 'none';
    }
    const left = Math.max(0, v.x);
    const top = Math.max(0, v.y);
    const right = Math.min(world.w, v.x + v.w);
    const bottom = Math.min(world.h, v.y + v.h);
    frame.hidden = right - left > world.w * 0.98 && bottom - top > world.h * 0.9;
    Object.assign(frame.style, { left: pct(left, world.w), top: pct(top, world.h), width: pct(right - left, world.w), height: pct(bottom - top, world.h) });
  };
  const halt = () => {
    unslice();
    turn++;
    clearTimeout(timer);
    cancelAnimationFrame(frameId);
    film.classList.remove('is-dipped');
  };
  const wait = (ms: number, then: () => void) => { timer = window.setTimeout(then, ms); };
  /** Takes the camera there, then goes on. A very long way, it dips out and comes up at the other end. */
  const move = (to: Box, then: () => void = () => {}, ms = glideMs(camera, to) / fast) => {
    cancelAnimationFrame(frameId);
    if (calm.matches || (apart(camera, to) < 2 && Math.abs(camera.w - to.w) < 2)) {
      draw(to);
      return then();
    }
    names.replaceChildren();
    if (apart(camera, to) > FAR && to.h < world.h / 2 && camera.h < world.h / 2) {
      film.classList.add('is-dipped');
      return wait(110 / fast, () => {
        draw(to);
        film.classList.remove('is-dipped');
        wait(110 / fast, then);
      });
    }
    const from = camera;
    let began = 0;
    const run = (now: number) => {
      began ||= now;
      const t = Math.min(1, (now - began) / ms);
      draw(between(from, to, t));
      if (t < 1) frameId = requestAnimationFrame(run);
      else then();
    };
    frameId = requestAnimationFrame(run);
  };

  /** The town as of run `n`; of that run's own buildings, those in `up`. `fresh` rise now. */
  const build = (n: number, up: ReadonlySet<string> | null, fresh: readonly string[] = []) => {
    const there = (from: number, ref: string) => from < n || (from === n && (!up || up.has(ref)));
    for (const p of parts) {
      p.g.classList.toggle('is-off', !there(p.from, p.ref));
      p.g.classList.toggle('is-new', fresh.includes(p.ref));
    }
    for (const l of lots) l.g.classList.toggle('is-off', l.from > 0 ? there(l.from, l.ref) : true);
    // The newest: what rises now, or else what the latest run with a building put up.
    let newest: readonly string[] = fresh;
    for (let i = n; !newest.length && i > 0; i--) newest = runs[i - 1]!.built.filter((ref) => i < n || !up || up.has(ref));
    for (const d of dots) {
      const from = since.get(d.ref);
      d.g.classList.toggle('is-off', from === undefined || !there(from, d.ref));
      d.g.classList.toggle('is-newest', newest.includes(d.ref));
      if (newest.includes(d.ref)) d.g.parentNode!.appendChild(d.g);
    }
    const last = newest.at(-1);
    ring.hidden = !last || n >= runs.length && !fresh.length;
    edge.setAttribute('d', newest.map((ref) => `M${point(ref).join(' ')}h0`).join(''));
    if (last) Object.assign(ring.style, { left: pct(point(last)[0], world.w), top: pct(point(last)[1], world.h) });
  };

  const tell = (n: number) => {
    const run = runs[n - 1];
    const [, m, d] = (run ?? runs[0]!).date.split('-').map(Number);
    range.value = String(n);
    range.setAttribute('aria-valuetext', n ? `${n}回目` : '空き地');
    $('no').textContent = String(n);
    $('date').textContent = `${m}月${d}日${run?.hour === undefined ? '' : ` ${run.hour}時`}`;
    $('built').textContent = String(count[n]);
    $('slips').textContent = String(wrong[n]);
  };
  const light = (n: number) => {
    const hour = runs[n - 1]?.hour;
    root.dataset.time = hour === undefined ? 'day' : timeOfDay(hour);
  };

  const name = (refs: readonly string[]) => {
    const px = camera.w / size().w;
    const placed: { l: number; r: number; t: number; b: number }[] = [];
    names.replaceChildren();
    for (const ref of refs.toSorted((a, b) => point(a)[1] - point(b)[1])) {
      const s = spots[ref]!;
      const x = (s.x - camera.x) / px;
      const y = (s.y - camera.y) / px;
      if (x < 0 || x > size().w || y < 0 || y > size().h + 20) continue;
      const a = document.createElement('a');
      a.className = 'mk-name';
      a.href = s.href;
      a.textContent = s.title;
      const small = document.createElement('small');
      small.textContent = s.spot;
      a.append(small);
      names.append(a);
      const half = a.offsetWidth / 2;
      const left = Math.min(size().w - half - 6, Math.max(half + 6, x));
      const floor = size().h - a.offsetHeight - 4;
      let top = Math.min(floor, y + 4);
      const clash = (t: number) => placed.find((o) => left - half < o.r && left + half > o.l && t < o.b && t + a.offsetHeight > o.t);
      for (let o = clash(top); o; o = clash(top)) top = o.b + 4 > floor ? o.t - a.offsetHeight - 4 : o.b + 4;
      a.style.left = `${left}px`;
      a.style.top = `${top}px`;
      placed.push({ l: left - half, r: left + half, t: top, b: top + a.offsetHeight });
    }
  };

  /** What is said while the film stands still. */
  const say = (n: number) => {
    const run = runs[n - 1];
    card.hidden = playing || (!run && !start.hidden);
    if (card.hidden) return;
    const done = n >= runs.length;
    const head = $('done');
    head.hidden = !done;
    head.textContent = `いま、${count[n]}軒`;
    $('say').textContent = run ? run.say : 'まだ何も建っていません。杭とロープの所にこれから建ちます。';
    const slip = $('slip');
    slip.hidden = done || !run?.slip;
    slip.textContent = run?.slip ? `まちがい: ${run.slip}` : '';
    const more = $<HTMLAnchorElement>('more');
    more.hidden = !run;
    if (run) more.href = run.href;
  };

  const label = () => {
    play.textContent = playing ? '止める' : !start.hidden ? '見る' : at >= runs.length ? 'もう一度' : at ? 'つづき' : '見る';
  };

  /** Stands still on run `n`: on the house pressed, on what the run built, or on the last house before it. */
  const show = (n: number, pressed?: string, glide = false) => {
    halt();
    playing = false;
    at = n;
    build(n, null);
    light(n);
    tell(n);
    label();
    let refs: readonly string[] = [];
    if (n < runs.length) for (let i = n; !refs.length && i > 0; i--) refs = runs[i - 1]!.built;
    const shots = shotsOf(refs.map(point)).map((s) => s.map((i) => refs[i]!));
    const shot = pressed ? shots.find((s) => s.includes(pressed)) : undefined;
    subject = [...(shot ?? refs)];
    whole(!subject.length || n >= runs.length);
    if (n >= runs.length) subject = [];
    say(n);
    const named = runs[n - 1]?.built.filter((ref) => subject.includes(ref)) ?? [];
    names.replaceChildren();
    const to = aim(subject);
    if (glide) move(to, () => name(named));
    else {
      draw(to);
      name(named);
      if (!subject.length) slice();
    }
  };

  const finish = () => {
    playing = false;
    at = runs.length;
    build(at, null);
    ring.hidden = true;
    light(at);
    tell(at);
    label();
    subject = [];
    names.replaceChildren();
    whole(true);
    say(at);
    move(aim(subject), slice, 1200 / fast);
  };

  const step = () => {
    if (at >= runs.length) return finish();
    const n = ++at;
    const run = runs[n - 1]!;
    const mine = turn;
    tell(n);
    if (!run.built.length) return wait(holdOf(run) / fast, step);
    light(n);
    const shots = shotsOf(run.built.map(point)).map((s) => s.map((i) => run.built[i]!));
    const up = new Set<string>();
    const shoot = (i: number) => {
      if (mine !== turn) return;
      const shot = shots[i];
      if (!shot) return step();
      build(n, up);
      names.replaceChildren();
      whole(false);
      subject = shot;
      const to = aim(shot);
      const rise = () => {
        for (const ref of shot) up.add(ref);
        build(n, up, shot);
        name(shot);
        wait(holdOf({ built: shot }) / fast, () => shoot(i + 1));
      };
      if (framed(camera, to, boxOf(shot), size(), inset())) rise();
      else move(to, rise);
    };
    shoot(0);
  };

  const go = () => {
    halt();
    start.hidden = true;
    playing = true;
    card.hidden = true;
    if (at >= runs.length) {
      at = 0;
      build(0, null);
      tell(0);
      names.replaceChildren();
      whole(true);
      draw(aim([]));
    }
    unslice();
    label();
    wait(at ? 0 : 500, step);
  };
  const stop = () => show(at, subject[0], true);

  play.addEventListener('click', () => (playing ? stop() : go()), { signal });
  start.addEventListener('click', () => {
    go();
    play.focus({ preventScroll: true });
  }, { signal });
  speed.addEventListener('click', () => {
    fast = fast === 1 ? 2 : 1;
    speed.setAttribute('aria-pressed', String(fast === 2));
    root.style.setProperty('--rise', `${0.28 / fast}s`);
  }, { signal });
  range.addEventListener('input', () => {
    start.hidden = true;
    show(Number(range.value));
  }, { signal });
  // A press on the small town, or on the big picture while it shows everything, goes to the nearest house: the
  // marks are too small to be pressed one by one.
  const jump = (e: MouseEvent, where: (p: Pt) => Pt, reach: number) => {
    let best = '';
    let near = reach;
    for (const ref of since.keys()) {
      const [x, y] = where(point(ref));
      const d = Math.hypot(x - e.clientX, y - e.clientY);
      if (d < near) [best, near] = [ref, d];
    }
    if (!best) return;
    start.hidden = true;
    show(since.get(best)!, best, true);
  };
  town.addEventListener('click', (e) => {
    const box = town.getBoundingClientRect();
    jump(e, ([x, y]) => [box.left + (x / world.w) * box.width, box.top + (y / world.h) * box.height], 48);
  }, { signal });
  view.addEventListener('click', (e) => {
    if (playing || (!stage.classList.contains('is-whole') && start.hidden) || (e.target as Element).closest('a, button, .mk-card, .mk-title')) return;
    const m = (cut ? sheet : film).getScreenCTM();
    if (!m) return;
    jump(e, ([x, y]) => {
      // In slices, a place stands in the column its height belongs to.
      const i = cut ? Math.floor(y / cut.h) : 0;
      const [px, py] = cut ? [i * (world.w + cut.gap) + x, y - i * cut.h] : [x, y];
      return [m.a * px + m.e, m.d * py + m.f];
    }, stage.classList.contains('is-whole') ? 32 : 110);
  }, { signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stop(); }, { signal });
  const watch = new ResizeObserver(() => {
    const now = size();
    // The change this script made itself is already under way.
    if (now.w === sized.w && now.h === sized.h) return;
    sized = now;
    const to = aim(subject);
    draw(to);
    if (cut || (!playing && !subject.length)) slice();
    if (names.childElementCount) name(runs[at - 1]?.built.filter((ref) => subject.includes(ref)) ?? []);
  });
  signal.addEventListener('abort', () => {
    halt();
    watch.disconnect();
  });

  /** The page opens on empty lots, and the houses there go up one after another; then the town stands as it is today. */
  const greet = (refs: readonly string[]) => {
    const mine = turn;
    const up = new Set<string>();
    const order = refs.toSorted((a, b) => (since.get(a) ?? 0) - (since.get(b) ?? 0));
    const today = () => {
      at = runs.length;
      build(at, null);
      tell(at);
      label();
      $('hello').hidden = false;
    };
    const next = (i: number) => {
      if (mine !== turn) return;
      if (i >= order.length) return wait(300, () => mine === turn && today());
      up.add(order[i]!);
      for (const p of parts) if (p.ref === order[i]) {
        p.g.classList.remove('is-off');
        p.g.classList.add('is-new');
      }
      for (const l of lots) if (up.has(l.ref)) l.g.classList.add('is-off');
      wait(Math.min(450, 3600 / order.length), () => next(i + 1));
    };
    if (calm.matches) today();
    else wait(700, () => next(0));
  };

  // ?kai=120 opens on one run.
  const asked = Number(new URLSearchParams(location.search).get('kai'));
  const open = Number.isInteger(asked) && asked > 0 && asked <= runs.length;
  root.classList.add('is-ready');
  for (const el of [$('controls'), town]) el.hidden = false;
  start.hidden = open;
  show(open ? asked : 0);
  if (!open) {
    // It begins on empty lots seen from near, where the shopping street will be: the whole town was too small to see anything in.
    subject = Object.keys(spots).filter((ref) => spots[ref]!.near === '商店街');
    whole(false);
    // An upright window has room for a few of them.
    if (view.clientWidth < view.clientHeight) subject = shotsOf(subject.map(point), { w: 480, h: 500 })[0]!.map((i) => subject[i]!);
    draw(aim(subject));
    greet(subject);
  }
  watch.observe(view);
}
