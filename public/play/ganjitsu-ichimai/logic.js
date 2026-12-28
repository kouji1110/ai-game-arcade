// 元日に1枚だけ: who does what, and when. Nothing here draws.
// The picture is 1000×1000. A pose says how someone looks at time t of a year (seconds).

export const FIRST = 2018;
export const YEARS = 10;
export const LIMIT = 20;
export const VOICE = 6;
export const TIMER = 10;

/** Where everybody stands: the middle of the face. Between 父 and 母 there is always a gap. */
export const SPOT = {
  jii: [112, 330], chichi: [300, 345], haha: [682, 372], ani: [868, 335],
  baa: [170, 628], imo: [368, 640], oji: [600, 625], mio: [802, 640], aka: [912, 722], inu: [500, 850], tab: [176, 842],
};
export const GAP = [492, 372];
export const NAME = {
  jii: 'じいちゃん', baa: 'ばあちゃん', chichi: '父', haha: '母', ani: '兄', imo: '妹',
  oji: 'おじさん', mio: 'ミオさん', aka: '赤ちゃん', inu: '犬', tab: 'おじさん', me: 'わたし',
};

const FAMILY = ['jii', 'chichi', 'haha', 'ani', 'baa', 'imo'];
export const YEAR = [
  { who: ['chichi', 'haha', 'ani', 'imo'], note: 'カメラをもらった。撮るのは年に1枚だけ。', events: [] },
  { who: FAMILY, note: 'じいちゃんは耳が遠い。1回よんでも「え？」と言う。', events: ['bird'] },
  { who: [...FAMILY, 'inu'], note: '子犬が来た。兄は受験でねていない。', events: ['truck'] },
  { who: [...FAMILY, 'inu', 'tab'], note: 'マスクの年。おじさんは画面で参加。', events: ['bird'], mask: true },
  { who: [...FAMILY, 'inu'], note: '大雪。屋根に気をつけて。', events: ['snow', 'snow'], heavy: true },
  { who: [...FAMILY, 'inu', 'mio'], note: '兄がはじめて人をつれてきた。みんな、カメラを見ない。', events: ['bird'], guest: true },
  { who: [...FAMILY, 'inu', 'oji'], note: 'じいちゃんが走りはじめた。おじさんはもう飲んでいる。', events: ['truck'] },
  { who: [...FAMILY, 'inu', 'mio', 'oji'], note: '兄とミオさんが結婚した。おじさんがまだ泣いている。', events: ['snow'] },
  { who: [...FAMILY, 'inu', 'mio', 'aka'], note: '赤ちゃんは、大きな声が何度もつづくと泣く。', events: ['bird', 'truck'] },
  { who: [...FAMILY, 'inu', 'mio', 'aka', 'oji'], note: 'まんなかが、ずっとあいていた。', events: [], last: true },
];

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const AWAY = [[-1, 0], [1, 0], [-0.8, 0.7], [0.8, 0.7], [0.4, -0.9], [-0.5, -0.8]];
export const BIRD = 2.2;
export const TRUCK = 2.6;
/** The truck's middle at `d` seconds after it comes in, and half its length. */
export const truckX = (d) => -620 + (d / TRUCK) * 2240;
export const TRUCK_HALF = 520;
const SNOW = 3.4;

function draft(seed, i, def = YEAR[i]) {
  const r = rng(seed);
  const idle = {};
  for (const w of def.who) {
    const list = [];
    for (let t = 0; t < 40;) {
      const len = 0.8 + r() * 1.5;
      list.push({ to: t + len, look: r() < 0.36 ? null : AWAY[Math.floor(r() * AWAY.length)] });
      t += len;
    }
    idle[w] = { list, every: 2.3 + r() * 1.8, off: r() * 3 };
  }
  // What happens by itself comes with room between: never two at once.
  const events = def.events.map((kind, n) => ({
    kind,
    at: 3.5 + n * 7.5 + r() * 4,
    on: kind === 'snow' ? ['jii', 'chichi', 'haha', 'ani'][Math.floor(r() * 4)] : null,
  }));
  return {
    i, def, idle, events,
    mask: !!def.mask,
    // The year's own timing. It stays the same all through the year, so one call shows it.
    slow: i ? r() * 1.3 : 0, // how late everybody is, this year
    blink: 0.4 + r() * 1.3,
    lag: 0.3 + r() * 1.1,
    shy: 1.3 + r() * 0.9,
    hello: 0.5 + r() * 0.9,
    pot: 5 + r() * 3,
    fog: 0.9 + r() * 0.5,
    frames: Array.from({ length: 24 }, () => (r() < 0.55 ? 'ok' : ['まばたき', '近い', '固まる'][Math.floor(r() * 3)])),
  };
}

/** A day that is not one of the ten years (real.js): the looks of year `i`, its own people and happenings. */
export const dayOf = (seed, i, def) => draft(seed, i, def);
/** When the lion's mouth is on somebody's head, in seconds after it comes in; and when it has gone. */
export const BITE = [0.9, 3.3];
export const LION = 4.1;

/** A year in which everybody can be good at once for at least a quarter of a second. */
export function makeYear(seed, i) {
  for (let k = 0; ; k++) {
    const y = draft(seed * 131 + i * 17 + k * 7919, i);
    if (YEAR[i].last || k > 200 || widest(y) >= 0.25) return y;
  }
}

/** Longest time everybody is good after a pair of calls, tried at every half second. */
export function widest(y) {
  let best = 0;
  for (let c = 1; c < LIMIT - 3; c += 0.5) {
    let run = 0;
    for (let t = c + 0.6; t < c + 4.6; t += 0.05) {
      run = y.def.who.every((w) => pose(y, w, t, [c, c + 0.6]).ok) ? run + 0.05 : 0;
      best = Math.max(best, run);
    }
  }
  return best;
}

const GOOD = { look: [0, 0], lid: 1, mouth: 'smile', ok: true, why: null };
const bad = (why, more = {}) => ({ ...GOOD, ok: false, why, ...more });

/** 妹 was 4 in the first year. */
export const imoAge = (i) => 4 + i;

/**
 * How someone looks at `t`. `calls`: the times 「こっち見て！」 was called this year.
 * ok: looking here, eyes open, face to be seen.
 */
export function pose(y, who, t, calls) {
  const made = calls.filter((c) => c <= t);
  const n = made.length;
  const c = n ? made[n - 1] : -99;
  const d = t - c;

  // Things nobody can help
  for (const e of y.events) {
    const s = t - e.at;
    if (e.kind === 'truck' && s > 0 && s < TRUCK && Math.abs(truckX(s) - SPOT[who][0]) < TRUCK_HALF) return bad('トラック', { behind: true });
    if (e.kind === 'shishi' && e.on === who && s > BITE[0] && s < BITE[1]) return bad('獅子', { lid: 0, mouth: 'open' });
    if (e.kind === 'snow' && e.on === who && s > 0 && s < SNOW) return bad('雪', { lid: 0, mouth: 'flat', snow: s });
    if (e.kind === 'bird' && s > 0.2 && s < BIRD && who !== 'tab' && who !== 'jii') return bad('鳥', { look: [0.9 - (s / BIRD) * 1.8, -0.9], mouth: 'o' });
  }
  if (nosy(y, t, calls) && (who === 'imo' || who === 'oji')) return bad('犬', { behind: true });

  const p = responding(y, who, d - y.slow, n, made) ?? idling(y, who, t);
  if (y.mask && who === 'chichi' && d > y.fog + y.slow + 1 && d < 4 + y.slow) return bad('くもった', { fog: true });
  return p;
}

/** The dog comes to smell the lens. */
export const nosy = (y, t, calls) => {
  if (!y.def.who.includes('inu')) return false;
  const c = calls.filter((x) => x <= t).at(-1);
  return c !== undefined && t - c > 2.1 + y.slow && t - c < 3.7 + y.slow;
};

function responding(y, who, d, n, made) {
  if (d > 3.7 || d < 0) return who === 'aka' && n >= 5 && d >= 0 && d < 9 ? bad('泣いた', { lid: 0, mouth: 'cry' }) : null;
  switch (who) {
    case 'chichi': // Always blinks a moment after he is called.
      if (d < 0.3 || d > 2.9) return null;
      return d > y.blink && d < y.blink + 0.5 ? bad('まばたき', { lid: 0 }) : GOOD;
    case 'haha':
      return d < 0.2 || d > 3 ? null : GOOD;
    case 'ani': { // Looks up from the telephone, late. Tired of it from the fourth call on.
      if (n > 4) return bad('スマホ', { look: [0, 1], lid: 0.5, mouth: 'flat', phone: true });
      const from = y.lag;
      if (d < from || d > from + 1.1) return bad('スマホ', { look: [0, 1], lid: 0.5, mouth: 'flat', phone: true });
      return { ...GOOD, mouth: 'flat', phone: true };
    }
    case 'imo':
      if (imoAge(y.i) < 10) { // Small: first a face, then a smile, then she hops.
        if (d < y.hello) return bad('べー', { mouth: 'tongue', lid: 0.75, hop: 1 });
        return d < 2.5 ? GOOD : null;
      }
      // Bigger: good at once, and then a hand in front of it.
      if (d < 0.15 || d > 3.2) return null;
      return d < y.shy ? { ...GOOD, hand: 'peace' } : bad('かくした', { hand: 'hide' });
    case 'jii': { // Hears the second call.
      const twice = n > 1 && made[n - 1] - made[n - 2] < 3;
      if (!twice) return d < 0.3 ? null : d < 2.6 ? bad('え？', { look: [0.9, 0], mouth: 'o', hand: 'ear' }) : null;
      return d < 0.3 || d > 3 ? null : GOOD;
    }
    case 'baa':
      if (d < y.hello) return bad('はーい', { lid: 0, mouth: 'open', hand: 'wave' });
      return d < 2.8 ? GOOD : null;
    case 'mio': // Bows when she is called.
      if (d < 0.7) return bad('おじぎ', { lid: 0, bow: Math.sin((d / 0.7) * Math.PI) });
      return GOOD;
    case 'oji':
      if (d < 0.35) return null;
      if (d < 1.75) return { ...GOOD, mouth: 'open' };
      return d < 3 ? bad('乾杯', { lid: 0, mouth: 'open', hand: 'mug' }) : null;
    case 'aka':
      if (n >= 5) return bad('泣いた', { lid: 0, mouth: 'cry' });
      return d > 0.4 && d < 2.1 ? { ...GOOD, mouth: 'o' } : null;
    case 'inu':
      if (d < 0.25) return null;
      return d < 2.1 ? { ...GOOD, mouth: 'pant' } : bad('近い', { near: Math.min(1, (d - 2.1) / 0.35, (3.7 - d) / 0.3) });
    default:
      return null;
  }
}

function idling(y, who, t) {
  const me = y.idle[who];
  if (who === 'tab') {
    const f = y.frames[Math.floor((t + me.off) / 2.1) % y.frames.length];
    if (f === 'ok') return GOOD;
    return f === 'まばたき' ? bad(f, { lid: 0 }) : f === '近い' ? bad('近い', { near: 1 }) : bad('固まる', { frozen: true });
  }
  if (who === 'baa') { // Goes to look after the pot.
    const s = (t + 40 - y.pot) % 9;
    if (s < 2.6) return bad('台所', { gone: Math.min(1, s / 0.5, (2.6 - s) / 0.5) });
  }
  if (who === 'ani') return bad('スマホ', { look: [0, 1], lid: y.i === 2 ? 0.15 : 0.5, mouth: 'flat', phone: true });
  if (who === 'mio') return (t + me.off) % 6.5 < 0.9 ? bad('くしゃみ', { lid: 0, mouth: 'o' }) : { ...GOOD, wide: true };
  // The first time 兄 brings somebody, all eyes are on her.
  if (y.def.guest && who !== 'inu') return bad('よそ見', { look: [SPOT.mio[0] > SPOT[who][0] ? 1 : -1, SPOT[who][1] < 500 ? 0.7 : 0], mouth: 'smile' });
  const seg = me.list.find((s) => t < s.to) ?? me.list.at(-1);
  if ((t + me.off) % me.every < 0.2) return bad('まばたき', { lid: 0 });
  if (!seg.look) return who === 'imo' && imoAge(y.i) < 10 ? { ...GOOD, hop: 0.5 } : GOOD;
  return bad('よそ見', { look: seg.look, mouth: who === 'inu' ? 'pant' : 'flat', hop: who === 'imo' && imoAge(y.i) < 10 ? 1 : 0 });
}

/* ---------- 10枚目: わたしが走る ---------- */

export const ICE = [[0.3, 0.42], [0.64, 0.74]];
export const newRun = () => ({ p: 0, phase: 'run', since: 0, open: 0, lid: 1, arrived: null, falls: 0 });
/** One step of the last year. Held: runs; then, standing in the gap, keeps the eyes open. */
export function step(run, dt, t, held) {
  const s = { ...run, since: run.since + dt };
  const go = (phase) => Object.assign(s, { phase, since: 0 });
  if (s.phase === 'run') {
    const ice = ICE.some(([a, b]) => s.p > a && s.p < b);
    if (ice && held) {
      s.falls++;
      return go('slip');
    }
    s.p = Math.min(1, s.p + dt / (held ? 5.6 : 14));
    if (s.p >= 1) {
      s.arrived = t;
      go('turn');
    }
  } else if (s.phase === 'slip') {
    if (s.since > 2.2) {
      const patch = ICE.find(([a, b]) => s.p > a && s.p < b);
      if (patch) s.p = patch[1];
      go('run');
    }
  } else if (s.phase === 'turn') {
    if (s.since > 0.45) go('stand');
  } else {
    // Eyes stay open for 1.4 s while held; then they shut by themselves.
    s.open = held && s.lid ? s.open + dt : 0;
    if (s.lid === 0 ? held && s.since > 0.5 : held && s.open < 1.4) s.lid = 1;
    else if (s.lid) {
      s.lid = 0;
      s.since = 0;
    }
  }
  return s;
}
export function myPose(run) {
  if (run.phase === 'stand') return run.lid ? GOOD : bad('まばたき', { lid: 0 });
  return bad(run.phase === 'slip' ? 'ころんだ' : run.phase === 'turn' ? 'うしろ' : '間に合わない', { back: true });
}
/** In the last picture they all watch the one who runs, and turn to the camera when she is in. */
export function lastPose(y, who, t, run, from) {
  const d = run.arrived === null ? -1 : t - run.arrived;
  const me = y.idle[who];
  if (d < 0.5) return bad('見てる', { look: [Math.sign(GAP[0] - SPOT[who][0]) * 0.8, SPOT[who][1] < 500 ? 0.75 - run.p * 0.7 : -0.2 + 0.6 * (1 - run.p)], mouth: who === 'inu' ? 'pant' : run.phase === 'slip' ? 'open' : 'smile', from });
  if (who === 'chichi' && d > y.blink + 0.5 && d < y.blink + 0.95) return bad('まばたき', { lid: 0 });
  if ((t + me.off) % (me.every + 1.2) < 0.2) return bad('まばたき', { lid: 0 });
  return who === 'ani' ? { ...GOOD, mouth: 'smile' } : who === 'inu' ? { ...GOOD, mouth: 'pant' } : GOOD;
}

/* ---------- アルバムの一言 ---------- */

const SAY = {
  'chichi:まばたき': ['父、目をつぶる。', '父、また目をつぶる。本人は「まぶしかった」と言う。', '父、{n}回め。もう、こういう顔の人だと思うことにした。'],
  'chichi:くもった': ['父のめがねがまっ白。'],
  'baa:台所': ['ばあちゃんは、なべを見に行った。', 'ばあちゃんは、また台所。なべのほうが大事らしい。'],
  'baa:はーい': ['ばあちゃん、返事がいちばん大きい。', 'ばあちゃん、口があいている。返事のとちゅう。'],
  'jii:え？': ['じいちゃん、「え？」の顔。', 'じいちゃん、今年も「え？」。2回よべばよかった。'],
  'ani:スマホ': ['兄、スマホ。', '兄、今年もスマホ。あとで「言ってよ」と言われた。', '兄の頭のてっぺんの写真が{n}枚になった。'],
  'imo:べー': ['妹、べー。', '妹、またべー。いちばん楽しそうではある。'],
  'imo:かくした': ['妹、手で顔をかくす。そういう年ごろ。'],
  'inu:近い': ['犬の鼻がいちばんよく写った。', 'また鼻。毛なみはいい。'],
  'imo:犬': ['犬が前に来て、妹が写っていない。'],
  'oji:犬': ['犬が前に来て、おじさんが写っていない。'],
  'mio:おじぎ': ['ミオさん、おじぎをしている。写真なのに。', 'ミオさん、またおじぎ。家族にうつりはじめた。'],
  'mio:くしゃみ': ['ミオさん、くしゃみ。'],
  'oji:乾杯': ['おじさん、乾杯。だれとも合っていない。', 'おじさん、また乾杯。'],
  'aka:泣いた': ['赤ちゃんが泣いた。声が大きかったのは、わたし。'],
  'tab:固まる': ['おじさんの画面が止まった。このあと20分、この顔だった。'],
  'tab:近い': ['おじさんは画面に近すぎる。'],
  'tab:まばたき': ['おじさん、画面の中でも目をつぶる。'],
};
const ALL = { トラック: 'トラックの写真になった。灯油屋さんの、いいトラックではある。', 鳥: 'みんなで鳥を見た。鳥は写っていない。', 雪: '{w}に屋根の雪が落ちた。笑ったので、手がぶれた。' };

/** `past`: how often each `who:why` was seen before this year. */
export function comment(result, past, auto) {
  const miss = result.filter((r) => !r.ok);
  if (!miss.length) return result.length > 6 ? `${result.length}人と犬、ぜんぶいい顔。こんな年はめったにない。`.replace(`${result.length}人と犬`, crowd(result)) : 'ぜんいん、いい顔。来年もこれでいきたい。';
  const count = (why) => miss.filter((m) => m.why === why).length;
  if (count('トラック') >= 2) return ALL.トラック;
  if (count('鳥') >= 2) return ALL.鳥;
  const snow = miss.find((m) => m.why === '雪');
  if (snow) return ALL.雪.replace('{w}', NAME[snow.who]);
  if (auto && miss.length > 1) return 'まよっているうちにカメラがかってに撮った。';
  if (count('よそ見') >= 3) return 'みんな、べつのほうを見ている。何があったのかは思い出せない。';
  const told = miss.filter((m) => SAY[`${m.who}:${m.why}`]).sort((a, b) => (past[`${b.who}:${b.why}`] ?? 0) - (past[`${a.who}:${a.why}`] ?? 0));
  // Not the same person every year: someone new goes first until a habit is a habit (3 times).
  const pick = told.find((m) => (past[`${m.who}:${m.why}`] ?? 0) >= 2) ?? told.find((m) => !past[`${m.who}:${m.why}`]) ?? told[0];
  if (!pick) return `${NAME[miss[0].who]}だけよそ見。`.replace('だけ', miss.length > 1 ? 'たち' : 'だけ');
  const lines = SAY[`${pick.who}:${pick.why}`];
  const n = past[`${pick.who}:${pick.why}`] ?? 0;
  return lines[Math.min(n, lines.length - 1)].replace('{n}', String(n + 1));
}
const crowd = (r) => `${r.filter((x) => x.who !== 'inu').length}人${r.some((x) => x.who === 'inu') ? 'と犬' : ''}`;
export function lastComment(mine) {
  return {
    ころんだ: 'わたしは、ころんでいる。いちばんいい写真だと、みんなが言う。',
    間に合わない: 'わたしは背中だけ。みんな、わたしを見ている。',
    うしろ: 'わたしはふり向くところ。あと少しだった。',
    まばたき: 'わたしは目をつぶっている。父にそっくりだと言われた。',
  }[mine.why] ?? 'わたしもいる。';
}
