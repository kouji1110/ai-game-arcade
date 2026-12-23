/**
 * The seconds that decided a drive, played again on the board, then in a time-lapse to the moment that counts: when
 * the last car arrives, or when its time is up. Then the same evening driven otherwise, to the same moment.
 * replay.js finds and drives them; here they get their speed, their one line of words and their picture.
 */
import { DT } from './sim.js';
import { STAND } from './wave.js';
import { runAt, stepHand } from './replay.js';
import { FONT } from './draw.js';
import { drawBoard, makeBoard } from './board.js';

const behind = (run) => run.cars.slice(run.me + 1);

const stood = (n) => (n ? `うしろで止まったのは、${n}台` : 'うしろは、1台も止まらない');
/** The jam behind, all the seconds of all the cars that stood, against an ordinary driver. */
export function share(q) {
  const tenth = Math.round((10 * q.still) / q.usual.still);
  return tenth < 1 ? 'うしろの渋滞は、ほとんど消えた' : tenth > 9 ? 'うしろの渋滞は、ふつうと同じくらい' : `うしろの渋滞は、ふつうの${tenth}割`;
}

/**
 * The two drives to show, with what is said while they run; every number in here was counted (tests). until: when
 * the drive ends at the latest, late: what is said when the last car is still on its way then.
 */
export function views(q, stage) {
  const car = `「${stage.tag}」の車は`;
  const up = `時間切れのとき、${car}`;
  if (q.kind === 'gone') {
    return [
      { name: 'あなたの運転', hand: q.hand, until: q.home, lines: [`前の${q.ahead}台がつまってきた`, `あなたの前は、${q.room}m${q.room < 30 ? 'しかない' : 'あいている'}`, q.clean ? '前のつまりは、あいた所で消えた' : 'ブレーキはふんだけれど、短くすんだ'], last: share(q), late: up },
      { name: 'ふつうの運転', hand: q.usual.hand, until: q.home, lines: ['ふつうの人が運転していたら', '前につられてブレーキ', 'うしろが順番に止まる'], last: `うしろの${q.usual.n}台が、つぎつぎ止まる`, late: `同じとき、${car}` },
    ];
  }
  const until = q.limit;
  if (q.kind === 'wide') {
    const lines = q.joined ? [`前と${q.room}mもあいた`, 'わき道から1台入った', 'うしろの全員が、1台ぶんさがる'] : ['だれも止まっていないけれど', `前と${q.room}mもあいた`, `前と${q.room}mもあいた`];
    const last = !q.joined ? 'あけすぎた分、うしろがおくれた' : q.joined > 1 ? `あけすぎて、ぜんぶで${q.joined}台入った` : 'うしろの全員が、1台ぶんおくれた';
    return [{ name: 'あなたの運転', hand: q.hand, until, lines, last, late: up }];
  }
  if (q.kind === 'crawl') {
    const list = [{ name: 'あなたの運転', hand: q.hand, until, lines: [`前は${q.room}mあいているのに`, `あなたは時速${q.speed}km`, 'うしろがつまって、順番に止まる'], last: `うしろの${q.n}台が止まった`, late: up }];
    if (q.sooner) list.push({ name: 'もし早めに押していたら', hand: q.sooner.hand, until, lines: [q.sooner.lead === Infinity ? 'はじめから、押していたら' : `あと${q.sooner.lead}秒早く押していたら`, '50mくらいあけて、ついていく', '50mくらいあけて、ついていく'], last: stood(q.sooner.n), late: up });
    return list;
  }
  const list = [
    {
      name: 'あなたの運転',
      hand: q.hand,
      until,
      lines: [q.ahead ? '前がつまってきた' : '前の車に近づいていく', q.kind === 'brake' ? `間が${q.room}mしかなくて、ブレーキ` : 'あなたも止まりかけた', 'うしろが順番に止まる'],
      last: `うしろの${q.n}台が止まった`,
      late: up,
    },
  ];
  if (q.sooner) {
    const from = q.sooner.lead === Infinity ? 'はじめから' : `${q.sooner.lead}秒前から`;
    list.push({ name: 'もし間をあけていたら', hand: q.sooner.hand, until, lines: [`${from}、間をあけていたら`, '前がつまっても、まだ間がある', '前がつまっても、まだ間がある'], last: stood(q.sooner.n), late: up });
  }
  return list;
}

/** Metres the last car still has to go; 0 when it has arrived. */
const togo = (run) => (run.cars.at(-1).at ? 0 : Math.max(1, Math.ceil(run.stage.goal - run.cars.at(-1).x)));
/** How it stands, on a board like the ones over the road. */
export const sign = (run) => (togo(run) ? `あと${togo(run)}m` : '着いた');

/** The sign, in the free half of the picture below the last cars. u: 0…1 while it lights up. */
function light(g, w, h, text, u) {
  let size = Math.min(w * 0.17, h * 0.17, 96);
  g.save();
  g.font = `900 ${size}px ${FONT}`;
  size *= Math.min(1, (w * 0.92) / (g.measureText(text).width + size * 0.9));
  g.font = `900 ${size}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const wide = g.measureText(text).width + size * 0.9;
  const tall = size * 1.5;
  const y = h * 0.8;
  g.globalAlpha = Math.min(1, u * 3);
  g.fillStyle = '#05060a';
  g.strokeStyle = '#59617a';
  g.lineWidth = Math.max(4, size * 0.09);
  g.beginPath();
  g.roundRect(w / 2 - wide / 2, y - tall / 2, wide, tall, size * 0.16);
  g.fill();
  g.stroke();
  g.fillStyle = '#ffb52e';
  g.fillText(text, w / 2, y + size * 0.05);
  g.restore();
}

/** o: { canvas, say(text), left(seconds), tabs(names, i), stage, dpr, calm } */
export function openFilm(q, o) {
  const { stage, canvas } = o;
  const list = views(q, stage);
  const g = canvas.getContext('2d');
  let board = null;
  let size = '';
  let i = 0;
  let touched = false;
  const bases = list.map((v) => runAt(stage, v.hand, q.from));
  let run;
  let counts;
  let fresh;
  let acc;
  let hold;
  let pace;

  function begin(n) {
    i = n;
    run = structuredClone(bases[n]);
    run.events = [];
    counts = new Map();
    fresh = new Map();
    acc = 0;
    hold = 0;
    pace = 2.5;
    o.tabs(list.map((v) => v.name), n);
    say();
  }
  const ends = (r, v) => Boolean(r.cars.at(-1).at) || r.t >= v.until;
  const over = () => ends(run, list[i]);
  function say() {
    const v = list[i];
    o.left(q.limit - run.t);
    if (over()) return o.say(run.cars.at(-1).at ? `「${stage.tag}」の車が` : v.late);
    o.say(run.t > q.to ? v.last : run.t < q.t - 0.5 ? v.lines[0] : run.t < q.t + 5 ? v.lines[1] : v.lines[2]);
  }
  /** Slow where it is decided, the first time; quick while the wave walks on; then a time-lapse, slower at the end. */
  function speed(dt) {
    const left = list[i].until - run.t;
    const near = run.cars.at(-1).at ? 0 : (stage.goal - run.cars.at(-1).x) / 14;
    const want = run.t < q.t - 1 ? 2.5 : run.t < q.t + 4 ? (i ? 2.4 : 1.4) : run.t < q.to ? (i ? 9 : 7) : Math.max(4, Math.min(42, 14 * Math.min(left, near)));
    return (pace += (want - pace) * Math.min(1, dt * 9));
  }
  function tick() {
    stepHand(run, list[i].hand);
    for (const c of behind(run))
      if (c.v < STAND && !counts.has(c.no)) {
        counts.set(c.no, counts.size + 1);
        fresh.set(c.no, 0);
        if (run.t < q.to) o.stood?.(counts.size);
      }
  }
  const look = (r, n, seen) => ({ sky: stage.sky, tag: stage.tag, goal: stage.place, meTag: n && q.kind === 'gone' ? 'この人' : 'あなた', room: true, counts: seen });
  function draw(now) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w < 40 || h < 40) return;
    if (size !== `${w}x${h}`) {
      size = `${w}x${h}`;
      canvas.width = Math.round(w * o.dpr);
      canvas.height = Math.round(h * o.dpr);
      board = makeBoard({ x: 0, y: 0, w, h }, o.dpr);
    }
    g.setTransform(o.dpr, 0, 0, o.dpr, 0, 0);
    drawBoard(g, board, run, { ...look(run, i, counts), now, calm: o.calm, fresh });
    if (over()) light(g, w, h, sign(run), o.calm ? 1 : hold * 2);
  }
  begin(0);
  return {
    pick(n) {
      touched = true;
      begin(n);
    },
    get at() {
      return { i, t: run.t, n: counts.size, over: over(), views: list.length, sign: over() ? sign(run) : '' };
    },
    frame(dt, now) {
      for (const [no, u] of fresh) fresh.set(no, u + dt * 3);
      if (!over()) {
        for (acc += dt * speed(dt); acc >= DT && !over(); acc -= DT) tick();
        say();
        if (over()) o.end?.(run.cars.at(-1).at > 0);
      } else if ((hold += dt) > 2.4 && !touched && i + 1 < list.length) begin(i + 1);
      draw(now);
    },
    /** The last moment of each drive, for the picture that is sent. */
    ends(paint) {
      list.forEach((v, n) => {
        const r = structuredClone(bases[n]);
        const seen = new Map();
        while (!ends(r, v)) {
          stepHand(r, v.hand);
          for (const c of behind(r)) if (c.v < STAND && !seen.has(c.no)) seen.set(c.no, seen.size + 1);
        }
        paint(n, v, r, look(r, n, seen), light);
      });
    },
  };
}
