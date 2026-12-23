/**
 * The seconds that decided a drive, played again on the board, and then the same seconds driven otherwise.
 * replay.js finds them and drives them; here they get their speed, their one line of words and their picture.
 */
import { DT } from './sim.js';
import { STAND } from './wave.js';
import { runAt, stepHand } from './replay.js';
import { drawBoard, makeBoard } from './board.js';

const behind = (run) => run.cars.slice(run.me + 1);

const after = (s) => (s.made ? 'これなら、まにあっていた' : `ここで止まったのは、${s.n}台`);
export const clock = (s) => `${Math.floor(s / 60)}分${Math.round(s) % 60}秒`;

/** The two drives to show, with what is said while they run. Every number in here was counted (tests). */
export function views(q) {
  if (q.kind === 'gone') {
    return [
      {
        name: 'あなたの運転',
        hand: q.hand,
        lines: [`前の${q.ahead}台がつまってきた`, `あなたの前は、${q.room}m${q.room < 30 ? 'しかない' : 'あいている'}`, q.clean ? '前のつまりは、あいた所で消えた' : 'ブレーキはふんだけれど、短くすんだ'],
        last: `うしろが止まった時間、合計${clock(q.still)}`,
      },
      { name: 'ふつうの運転', hand: q.usual.hand, lines: ['ふつうの人が運転していたら', '前につられてブレーキ', 'うしろが順番に止まる'], last: `うしろが止まった時間、合計${clock(q.usual.still)}` },
    ];
  }
  if (q.kind === 'wide') {
    const lines = q.joined ? [`前と${q.room}mもあいた`, 'わき道から1台入った', 'うしろの全員が、1台ぶんさがる'] : ['だれも止まっていないけれど', `前と${q.room}mもあいた`, `前と${q.room}mもあいた`];
    const last = !q.joined ? 'あけすぎた分だけ、うしろの全員がおくれた' : q.joined > 1 ? `あけすぎて、ぜんぶで${q.joined}台入った` : 'うしろの全員が、1台ぶんおくれた';
    return [{ name: 'あなたの運転', hand: q.hand, lines, last }];
  }
  if (q.kind === 'crawl') {
    const list = [{ name: 'あなたの運転', hand: q.hand, lines: [`前は${q.room}mあいているのに`, `あなたは時速${q.speed}km`, 'うしろがつまって、順番に止まる'], last: `うしろの${q.n}台が止まった` }];
    if (q.sooner) list.push({ name: 'もし早めに押していたら', hand: q.sooner.hand, lines: [q.sooner.lead === Infinity ? 'はじめから、押していたら' : `あと${q.sooner.lead}秒早く押していたら`, '50mくらいあけて、ついていく', '50mくらいあけて、ついていく'], last: after(q.sooner) });
    return list;
  }
  const list = [
    {
      name: 'あなたの運転',
      hand: q.hand,
      lines: [q.ahead ? '前がつまってきた' : '前の車に近づいていく', q.kind === 'brake' ? `間が${q.room}mしかなくて、ブレーキ` : 'あなたも止まりかけた', 'うしろが順番に止まる'],
      last: `うしろの${q.n}台が止まった`,
    },
  ];
  if (q.sooner) {
    const from = q.sooner.lead === Infinity ? 'はじめから' : `${q.sooner.lead}秒前から`;
    list.push({ name: 'もし間をあけていたら', hand: q.sooner.hand, lines: [`${from}、間をあけていたら`, '前がつまっても、まだ間がある', '前がつまっても、まだ間がある'], last: after(q.sooner) });
  }
  return list;
}

/** o: { canvas, say(text), tabs(names, i), stage, dpr, calm } */
export function openFilm(q, o) {
  const list = views(q);
  const { stage, canvas } = o;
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

  function begin(n) {
    i = n;
    run = structuredClone(bases[n]);
    run.events = [];
    counts = new Map();
    fresh = new Map();
    acc = 0;
    hold = 0;
    o.tabs(list.map((v) => v.name), n);
    say();
  }
  const over = () => run.t >= q.to;
  function say() {
    const v = list[i];
    o.say(over() ? v.last : run.t < q.t - 0.5 ? v.lines[0] : run.t < q.t + 3 ? v.lines[1] : v.lines[2]);
  }
  /** Slow where it is decided, quick where the wave only walks on. */
  const speed = () => (run.t < q.t - 1.5 ? 2 : run.t < q.t + 7 ? 1.1 : 3.4);
  function tick() {
    stepHand(run, list[i].hand);
    for (const c of behind(run))
      if (c.v < STAND && !counts.has(c.no)) {
        counts.set(c.no, counts.size + 1);
        fresh.set(c.no, 0);
        o.stood?.(counts.size);
      }
  }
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
    drawBoard(g, board, run, { sky: stage.sky, tag: stage.tag, meTag: i && q.kind === 'gone' ? 'この人' : 'あなた', now, calm: o.calm, counts, fresh });
  }
  begin(0);
  return {
    pick(n) {
      touched = true;
      begin(n);
    },
    get at() {
      return { i, t: run.t, n: counts.size, over: over(), views: list.length };
    },
    frame(dt, now) {
      for (const [no, u] of fresh) fresh.set(no, u + dt * 3);
      if (!over()) {
        for (acc += dt * speed(); acc >= DT && !over(); acc -= DT) tick();
        say();
      } else if ((hold += dt) > 2.4 && !touched && i + 1 < list.length) begin(i + 1);
      draw(now);
    },
    /** The last moment of each drive, for the picture that is sent. */
    ends(paint) {
      list.forEach((v, n) => {
        const r = structuredClone(bases[n]);
        const seen = new Map();
        while (r.t < q.to) {
          stepHand(r, v.hand);
          for (const c of behind(r)) if (c.v < STAND && !seen.has(c.no)) seen.set(c.no, seen.size + 1);
        }
        paint(n, v, r, seen);
      });
    },
  };
}
