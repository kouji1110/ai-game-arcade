/**
 * After a drive: which moment decided it? The drive is driven again from the pedal alone (the sums are always the
 * same), every slowing down of the yellow car is followed through the cars behind, and the one that made most of
 * them stand is the moment to show. Then the same evening again, with room kept from some seconds earlier on: that
 * is a real drive too, not a drawing. Pure (tests/jutai-wo-kesu.test.ts).
 */
import { DT, coach, createRun, done, gapOf, step } from './sim.js';
import { plan } from './stages.js';
import { STAND, newWave, trackWave } from './wave.js';

/** The pedal of a drive, one entry a tick: 0 up, 1 down, 2 an ordinary driver at the wheel. */
export const OTHER = 2;
const pedalOf = (h) => (h === OTHER || h === undefined ? null : h === 1);
const behind = (run) => run.cars.slice(run.me + 1);

/** Drives `hand` from where `run` is, a tick at a time, until look() says false or the hand ends. */
export function drive(run, hand, look) {
  for (let i = Math.round(run.t / DT); i < hand.length; i++) {
    if (look(run, i) === false) break;
    step(run, pedalOf(hand[i]));
  }
  return run;
}

/** Notes, in order, who comes to stand behind the yellow car. */
export function note(list, run) {
  for (const c of behind(run)) if (c.v < STAND && !list.includes(c.no)) list.push(c.no);
}
/** The cars behind that come to stand between two times. */
function stoodIn(stage, hand, from, to) {
  const list = [];
  drive(createRun(stage), hand, (run) => {
    if (run.t >= from) note(list, run);
    return run.t < to;
  });
  return list;
}

/** Seconds that the cars behind stood, all of them added up, over the whole drive, and when the last one arrived. */
function whole(stage, hand) {
  const run = createRun(stage);
  let ticks = 0;
  while (!done(run) && run.t < 600) {
    step(run, pedalOf(hand[Math.round(run.t / DT)]));
    for (const c of behind(run)) if (c.v < STAND) ticks++;
  }
  return { still: ticks * DT, home: run.cars.at(-1).at };
}

/** Every time the yellow car slowed down hard, with the cars it took along. */
export function wavesOf(stage, hand) {
  const waves = [];
  let peak = 0;
  drive(createRun(stage), hand, (run) => {
    const me = run.cars[run.me];
    if (me.at) return false;
    peak = Math.max(peak, me.v);
    const braked = run.events.some((e) => e.type === 'brake');
    if (braked || peak - me.v > 4.5) {
      peak = me.v;
      const last = waves.at(-1);
      // Did it come from the front? Then somebody there is slow now, or has just been.
      const ahead = run.cars.slice(0, run.me).filter((c) => c.v < 5).length;
      if (!last || run.t - last.t > 4) waves.push({ ...newWave(run.t), braked, room: gapOf(run), ahead });
      else {
        last.braked ||= braked;
        last.ahead = Math.max(last.ahead, ahead);
      }
    }
    // Two waves can run back at the same time.
    for (const w of waves.slice(-3)) trackWave(w, behind(run), run.t);
    return true;
  });
  return waves;
}

/** How long before the wave somebody else takes the wheel, in seconds; the last one is from the start. */
const LEADS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 18, Infinity];

/**
 * The latest moment at which it would still have been early enough: the same drive, and from `lead` seconds before
 * t on somebody at the wheel who keeps room. That drive goes on to the end: made says whether the last car would
 * have been in time. null when it changes little.
 */
export function sooner(stage, hand, wave, from, to) {
  const at = LEADS.map((lead) => ({ lead, i: lead === Infinity ? 0 : Math.round((wave.t - lead) / DT) })).filter((q) => q.i >= 0);
  const starts = new Map();
  drive(createRun(stage), hand, (run, i) => {
    for (const q of at) if (q.i === i) starts.set(q, structuredClone(run));
    return starts.size < at.length;
  });
  const limit = plan(stage).limit;
  let best = null;
  for (const q of at) {
    const run = starts.get(q);
    if (!run) continue;
    const mine = hand.slice(0, q.i);
    const list = [];
    let cue = false;
    const tick = () => {
      const home = Boolean(run.cars[run.me].at);
      if (!home) cue = coach(run, cue);
      mine.push(home ? OTHER : Number(cue));
      step(run, home ? null : cue);
    };
    while (run.t < to) {
      tick();
      if (run.t >= from) note(list, run);
    }
    if (list.length > wave.n * 0.6) continue;
    while (!done(run) && run.t < 600) tick();
    const made = run.cars.at(-1).at <= limit;
    if (!best || list.length < best.n || made) best = { lead: q.lead, n: list.length, made, hand: mine };
    if (made) break;
  }
  return best;
}

/**
 * Somebody who leaves so much room that the car hardly rolls makes a jam too, without any brake: those behind close
 * up and stand. When and how slow that was, or null when hardly anybody stood.
 */
function crawl(stage, hand) {
  const past = [];
  let at = 0;
  drive(createRun(stage), hand, (run) => {
    const me = run.cars[run.me];
    if (me.at) return false;
    past.push({ t: run.t, v: me.v, room: gapOf(run) });
    if (behind(run).filter((c) => c.v < STAND).length > 2) at = run.t;
    return !at;
  });
  if (!at) return null;
  const slow = past.filter((p) => p.t > at - 16).reduce((a, p) => (p.v < a.v ? p : a));
  return { ...slow, at, room: Math.max(...past.filter((p) => Math.abs(p.t - slow.t) < 3).map((p) => p.room)) };
}

/** Metres from which on a stop was not for want of room. */
const ROOMY = 45;

/** What to show after a drive that was too late: the wave that made most cars stand and could have been prevented. */
export function mistake(stage, hand) {
  return { ...find(stage, hand), limit: plan(stage).limit };
}
function find(stage, hand) {
  const waves = wavesOf(stage, hand)
    .filter((w) => w.stood.length > 2)
    .sort((a, b) => b.stood.length - a.stood.length);
  let shown = null;
  const slow = crawl(stage, hand);
  // For want of room, unless there was room, or they already stood when it came to the brake.
  const near = waves[0]?.room < ROOMY && !(slow?.room >= ROOMY && slow.at < waves[0].t + 3);
  for (const w of near ? waves.filter((q) => q.room < ROOMY).slice(0, 3) : []) {
    const from = Math.max(0, w.t - 4);
    const to = Math.min(w.t + 32, Math.max(w.t + 9, w.last + 4));
    const n = stoodIn(stage, hand, from, to).length;
    const q = { kind: w.braked ? 'brake' : 'slow', t: w.t, from, to, room: Math.round(w.room), ahead: w.ahead, n, hand, sooner: sooner(stage, hand, { t: w.t, n }, from, to) };
    shown ??= q;
    if (q.sooner) return q;
  }
  if (slow) {
    const from = Math.max(0, slow.t - 5);
    const to = slow.t + 28;
    const n = stoodIn(stage, hand, from, to).length;
    const q = { kind: 'crawl', t: slow.t, from, to, room: Math.round(slow.room), speed: Math.max(1, Math.round(slow.v * 3.6)), n, hand, sooner: sooner(stage, hand, { t: slow.t, n }, from, to) };
    if (n > 2 && q.room >= ROOMY && (q.sooner || !shown)) return q;
  }
  if (shown) return shown;
  // Nobody was made to stand: then there was too much room in front, or the yellow car was slow.
  let wide = { gap: 0, t: 0 };
  let joined = 0;
  let first = null;
  let before = 0;
  drive(createRun(stage), hand, (run) => {
    if (run.cars[run.me].at) return false;
    const gap = gapOf(run);
    // The start does not count: everybody opens some room there.
    if (run.t > 12 && gap > wide.gap) wide = { gap, t: run.t };
    if (run.events.some((e) => e.type === 'join')) {
      // The first car that came in from the side road is easier to understand than the widest gap.
      if (!joined++) first = { gap: before, t: run.t };
    }
    before = gap;
    return true;
  });
  if (first) wide = first;
  return { kind: 'wide', t: wide.t, from: Math.max(0, wide.t - 5), to: wide.t + 7, room: Math.round(wide.gap), joined, n: 0, hand, sooner: null };
}

/** What to show after a drive that was in time: the biggest jam that came from the front, and what became of it. */
export function rescue(stage, hand) {
  const met = [];
  let now = null;
  drive(createRun(stage), hand, (run) => {
    const me = run.cars[run.me];
    if (me.at) return false;
    const front = run.cars[run.me - 1];
    if (!now && front.v < 5) now = { t: run.t, room: gapOf(run), least: gapOf(run), cars: new Set(), low: me.v, braked: false };
    if (!now) return true;
    for (const c of run.cars.slice(0, run.me)) if (c.v < 5) now.cars.add(c.no);
    now.least = Math.min(now.least, gapOf(run));
    now.low = Math.min(now.low, me.v);
    now.braked ||= run.auto === true;
    if (front.v > 8) {
      met.push({ ...now, cars: now.cars.size, end: run.t });
      now = null;
    }
    return true;
  });
  const clean = met.filter((m) => !m.braked && m.low > STAND);
  const pick = (clean.length ? clean : met).reduce((a, b) => (!a || b.cars > a.cars ? b : a), null);
  if (!pick) return null;
  const from = Math.max(0, pick.t - 4);
  // Who braked all the same did better only in the end: that has to be seen too.
  const to = clean.length ? Math.min(pick.t + 24, pick.end + 8) : pick.t + 46;
  const others = hand.map(() => OTHER);
  const mine = whole(stage, hand);
  return { kind: 'gone', limit: plan(stage).limit, t: pick.t, from, to, room: Math.round(pick.room), least: Math.round(pick.least), ahead: pick.cars, clean: clean.length > 0, n: stoodIn(stage, hand, from, to).length, still: mine.still, home: mine.home, hand, usual: { hand: others, n: stoodIn(stage, others, from, to).length, still: whole(stage, others).still } };
}

/** Seconds an ordinary driver is followed: long enough for one wave to run through the whole queue. */
const FOLLOWED = 75;
/**
 * A wave from ahead has just gone out in the room the player left. `before`: the drive as it was when that wave set
 * out. From there the same seconds are driven with an ordinary driver at the wheel, and only this one wave is followed
 * through the cars behind: who would have come to stand in it, and when, first come first.
 */
export function wouldStand(before) {
  const run = structuredClone(before);
  const until = run.t + FOLLOWED;
  const list = [];
  let wave = null;
  while (run.t < until) {
    step(run, null);
    const me = run.cars[run.me];
    if (me.at) break;
    if (!wave && me.brake > 0 && run.cars[run.me - 1].v < 11) wave = newWave(run.t);
    const c = trackWave(wave, behind(run), run.t);
    if (c) list.push({ no: c.no, t: run.t });
    if (wave && !wave.open && run.t - wave.last > 9) break;
  }
  return list;
}
/** A car is said to be spared only this long after it would have stood: what the yellow car really did needs time too. */
const SURE = 3;
/**
 * Live, once a tick: takes from `list` those whose moment has passed. Returns the number of a car that rolled through
 * it, or null. `stood`: who really has come to stand since that wave set out.
 */
export function rolledOn(list, stood, t) {
  while (list.length && t >= list[0].t + SURE) {
    const { no } = list.shift();
    if (!stood.includes(no)) return no;
  }
  return null;
}

/** The run as it was at a time, ready to be driven on. */
export function runAt(stage, hand, t) {
  const run = createRun(stage);
  drive(run, hand, (r) => r.t < t);
  run.driving = true;
  return run;
}
/** One tick further along the hand. */
export function stepHand(run, hand) {
  step(run, pedalOf(hand[Math.round(run.t / DT)]));
}
