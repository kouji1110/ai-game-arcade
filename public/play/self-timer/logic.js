/*
 * セルフタイマーの10秒。画面のことは何も知らない。長さはメートル: x は左右、z はカメラからの遠さ。
 * だれも、くじでは動かない。くずれる時刻と、直してからもつ秒数は、人ごとに決まっている。
 */
export const TOTAL = 10;
export const SPEED = 2.5; // 1秒に走る長さ
export const FIX = 0.5; // 声をかけて直るまで
export const START = { x: 0.92, z: 1.6 };
const CAM = { x: 0, z: 1.5 };

/*
 * kind: sleep ねる / face 変な顔 / phone 電話を見る（鳴る時刻 pings）/ chat となりと話しこむ（with）
 *       cat 歩いていく（to）/ baby カメラへはってくる / hat 風でぼうしがとぶ（gusts、to）/ dog あなたについてくる / still 動かない
 *       sun 日の出のほうを向く / yawn あくび。くずれたままだと、LAG 秒で near の人へうつる（at があるのは、もとの人だけ）
 *       warau 笑い上戸（あなたがそばを走るたびに笑う。押しても直らず、はなれて hold 秒で自分でやむ）
 * at: はじめにくずれる時刻  hold: 直してから、もつ秒数（warau は、笑っている秒数）
 */
export { STAGES } from './stages.js';
import { STAGES } from './stages.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** あくびが、となりの人へうつるまで */
export const LAG = 1.2;
/** 笑い上戸は、これより近くを走ると笑う */
export const LAUGH = 0.9;
const MOVES = { cat: 0.75, baby: 0.62 };

/** @returns {any} */
export function begin(st) {
  const s = typeof st === 'number' ? STAGES[st] : st;
  return {
    st: s, t: 0, over: false, events: [],
    you: { x: START.x, z: START.z, queue: [], job: null, there: false, since: 0, dir: 0, run: false, carry: -1, hat: -1 },
    cam: { tilt: 0, due: s.tilt?.at ?? 99, bad: false },
    all: s.people.map((p, i) => ({
      i, p, kind: p.kind, home: { x: p.x, z: p.z }, x: p.x, z: p.z, bad: false, badAt: -1, fixedAt: -1, away: false,
      due: p.at ?? 99, hat: p.kind === 'hat' ? { on: true, x: p.x, z: p.z, fly: 0 } : null, side: 1, held: false,
    })),
  };
}

/** 押された相手を、行き先の列に足す。番号、'me'（自分の場所）、'cam'（カメラ）。 */
export function send(g, id) {
  if (g.over || g.you.queue.length > 8) return false;
  if (id === 'cam' && !g.st.tilt) return false;
  if (typeof id === 'number' && ['dog', 'still', 'warau'].includes(g.all[id].kind)) return false;
  const last = g.you.queue.at(-1) ?? g.you.job?.id;
  if (last === id) return false;
  if (id === 'me' && (g.you.there || g.you.job?.id === 'me')) return false;
  // 自分の場所は、いつも列のいちばん後ろ。向かっているとちゅうや、着いたあとにだれかを押したら、直してからもどる
  const n = g.you.queue.indexOf('me');
  const home = n >= 0 || g.you.job?.id === 'me' || g.you.there;
  if (n >= 0) g.you.queue.splice(n, 1);
  if (g.you.job?.id === 'me') g.you.job = null;
  g.you.queue.push(id);
  if (home && id !== 'me') g.you.queue.push('me');
  return true;
}

/** その相手の、どこに立つか。ねこのいる所、ぼうしの落ちた所は、そのたびに変わる。 */
function goal(g, job) {
  if (job.id === 'me') return g.st.me;
  if (job.id === 'cam') return CAM;
  const q = g.all[job.id];
  if (job.step === 'back') return { x: q.home.x, z: q.home.z - 0.42 };
  if (q.kind === 'hat' && !q.hat.on && job.step !== 'wear') return { x: q.hat.x, z: q.hat.z - 0.1 };
  return { x: q.x + (g.you.x < q.x ? -0.3 : 0.3), z: q.z - 0.42 };
}

function mend(g, q) {
  q.bad = q.away = q.held = q.up = false;
  q.fixedAt = g.t;
  q.x = q.home.x;
  q.z = q.home.z;
  if (q.p.hold && (q.kind !== 'yawn' || q.p.at)) q.due = g.t + q.p.hold;
  if (q.kind === 'chat') {
    const w = g.all[q.p.with];
    w.bad = false;
    w.fixedAt = g.t;
    w.due = g.t + q.p.hold;
  }
  g.events.push({ type: 'fix', i: q.i });
}

function you(g, dt) {
  const y = g.you;
  y.run = false;
  if (!y.job && y.queue.length) {
    y.job = { id: y.queue.shift(), step: 'go', work: 0 };
    y.there = false;
  }
  const job = y.job;
  if (!job) {
    y.since += dt;
    return;
  }
  const to = goal(g, job);
  const d = far(y, to);
  const pace = (g.st.speed ?? SPEED) * (y.carry >= 0 ? 0.8 : 1) * dt;
  if (d > pace) {
    y.dir = Math.sign(to.x - y.x) || 1;
    y.x += ((to.x - y.x) / d) * pace;
    y.z += ((to.z - y.z) / d) * pace;
    y.run = true;
    y.since = 0;
    if (y.carry >= 0) {
      const q = g.all[y.carry];
      q.x = y.x;
      q.z = y.z - 0.05;
    }
    return;
  }
  y.x = to.x;
  y.z = to.z;
  if (job.id === 'me') {
    y.there = true;
    y.since = 0;
    y.job = null;
    g.events.push({ type: 'place' });
    return;
  }
  job.work += dt;
  if (job.id === 'cam') {
    if (job.work < FIX) return;
    g.cam.bad = false;
    g.cam.tilt = 0;
    g.cam.due = g.t + g.st.tilt.hold;
    g.events.push({ type: 'cam' });
    y.job = null;
    return;
  }
  const q = g.all[job.id];
  // 遠くへ行ったねこと赤ちゃんは、だいて もとの場所へ
  if (q.away && job.step === 'go') {
    if (job.work < 0.15) return;
    q.held = true;
    q.up = false;
    y.carry = q.i;
    job.step = 'back';
    job.work = 0;
    return;
  }
  if (q.kind === 'hat' && !q.hat.on && job.step === 'go') {
    if (q.hat.fly > 0 || job.work < 0.12) return;
    y.hat = q.i;
    job.step = 'wear';
    job.work = 0;
    return;
  }
  if (job.work < (job.step === 'back' ? 0.15 : FIX)) return;
  if (y.hat === q.i) {
    q.hat.on = true;
    y.hat = -1;
  }
  y.carry = -1;
  mend(g, q);
  y.job = null;
}

function folk(g, dt, q) {
  const spoil = () => {
    if (q.bad) return;
    q.bad = true;
    q.badAt = g.t;
    g.events.push({ type: 'bad', i: q.i, kind: q.kind });
  };
  const k = q.kind;
  if (k === 'sleep' || k === 'face' || k === 'sun') {
    if (g.t >= q.due) spoil();
  } else if (k === 'yawn') {
    // 直した人には、もつ秒数のあいだは、うつらない
    const open = q.fixedAt < 0 || g.t >= q.fixedAt + q.p.hold;
    if (g.t >= q.due || (open && g.all.some((w) => w.kind === k && w.bad && w.p.near.includes(q.i) && g.t - w.badAt >= LAG))) spoil();
  } else if (k === 'phone') {
    if (q.p.pings.some((p) => p > g.t - dt && p <= g.t)) spoil();
  } else if (k === 'chat') {
    // あなたが あいだに立つと、話せない
    const w = g.all[q.p.with];
    const between = g.you.there && (g.you.x - q.home.x) * (g.you.x - w.home.x) < 0;
    if (between) {
      if (q.bad) {
        q.bad = false;
        q.fixedAt = g.t;
      }
    } else if (g.t >= q.due) spoil();
  } else if (k === 'cat' || k === 'baby') {
    if (q.held) return;
    if (g.t >= q.due) {
      const to = k === 'cat' ? q.p.to : { x: 0.08, z: 1.3 };
      const d = far(q, to);
      const m = (q.p.pace ?? MOVES[k]) * dt;
      if (d > m) {
        q.side = Math.sign(to.x - q.x) || 1;
        q.x += ((to.x - q.x) / d) * m;
        q.z += ((to.z - q.z) / d) * m;
        q.moving = true;
      } else {
        // カメラの前まで来た赤ちゃんは、つかまって立つ
        if (k === 'baby' && !q.up) g.events.push({ type: 'up' });
        q.moving = false;
        q.up = k === 'baby';
      }
      q.away = far(q, q.home) > 0.12;
      if (far(q, q.home) > 0.3) spoil();
    } else q.moving = false;
  } else if (k === 'hat') {
    if (q.hat.fly > 0) {
      q.hat.fly = Math.max(0, q.hat.fly - dt / 0.7);
      const u = 1 - q.hat.fly;
      q.hat.x = q.home.x + (q.p.to.x - q.home.x) * u;
      q.hat.z = q.home.z + (q.p.to.z - q.home.z) * u;
    }
    if (q.hat.on && q.p.gusts.some((p) => p > g.t - dt && p <= g.t)) {
      q.hat = { on: false, x: q.home.x, z: q.home.z, fly: 1 };
      spoil();
    }
  } else if (k === 'warau') {
    if (g.you.run && far(g.you, q) < LAUGH) {
      q.until = g.t + q.p.hold;
      spoil();
    } else if (q.bad && g.t >= q.until) q.bad = false;
  } else if (k === 'dog') {
    // あなたの足もとへ。追いついたら すわる
    const to = { x: g.you.x + q.p.off, z: Math.max(1.6, g.you.z - 0.35) };
    const d = far(q, to);
    const m = 1.9 * dt;
    if (d > 0.12) {
      q.side = Math.sign(to.x - q.x) || 1;
      q.x += ((to.x - q.x) / d) * Math.min(m, d);
      q.z += ((to.z - q.z) / d) * Math.min(m, d);
      q.moving = true;
    } else q.moving = false;
    q.bad = !(g.you.there && !q.moving);
  }
}

export function tick(g, dt) {
  if (g.over) return g;
  g.t = Math.min(TOTAL, g.t + dt);
  for (const w of g.st.gusts ?? []) if (w > g.t - dt && w <= g.t) g.events.push({ type: 'gust' });
  for (const q of g.all) folk(g, dt, q);
  if (g.st.tilt && g.t >= g.cam.due) {
    if (!g.cam.bad) g.events.push({ type: 'tilt' });
    g.cam.bad = true;
    g.cam.tilt = Math.min(1.25, g.cam.tilt + dt * (0.12 + g.cam.tilt * 0.9));
  }
  you(g, dt);
  if (g.t >= TOTAL - 1e-6) {
    g.over = true;
    g.shot = judge(g);
    g.events.push({ type: 'flash' });
  }
  return g;
}

/** いまの行き先を全部まわって自分の場所に着いたとき、何秒のこるか。間に合わなければ -1 */
export function spareOf(g) {
  const s = structuredClone(g);
  send(s, 'me');
  while (!s.over && !s.you.there) tick(s, 1 / 30);
  return s.you.there ? TOTAL - s.t : -1;
}

/* ---- 写ったもの ---- */
const TALL = { baby: 0.45, cat: 0.35, dog: 0.45 };
export const tallOf = (q) => (TALL[q.kind] ?? q.p.tall ?? 1.55) * (q.p.sit ? 0.72 : 1);
const EYE = 1.25; // カメラの高さ
/** 顔のまん中が、写真のどこに来るか（遠さ1の板の上）。 */
const faceOf = (q) => ({ x: q.x / q.z, y: (EYE - tallOf(q) + 0.22) / q.z });
/** その人より手前にいて、顔をかくしている人。 */
function hiddenBy(g, q) {
  const f = faceOf(q);
  const covers = (x, z, tall, wide) => z < q.z - 0.25 && Math.abs(f.x - x / z) < wide / z && f.y > (EYE - tall) / z && f.y < EYE / z;
  if (!g.you.there && q !== g.you && covers(g.you.x, g.you.z, 1.6, 0.24)) return 'me';
  for (const o of g.all) if (o !== q && (o.away || o.kind === 'dog') && covers(o.x, o.z, o.up ? 1.15 : TALL[o.kind], o.up ? 0.27 : 0.2)) return o.i;
  return null;
}
export function judge(g) {
  const people = g.all.map((q) => {
    const by = q.bad ? null : hiddenBy(g, q);
    return { i: q.i, ok: !q.bad && by === null, why: q.bad ? q.kind : by === null ? null : 'hidden', by };
  });
  const me = g.you.there; // 着いたときに写れば、もう写っている
  const cam = !g.cam.bad || g.cam.tilt < 0.06;
  const ok = people.filter((p) => p.ok).length + (me ? 1 : 0);
  return { people, me, cam, ok, all: people.length + 1, full: cam && ok === people.length + 1 };
}
/** つぎの場所へ行けるか: 1人までは、くずれていてもいい。 */
export const passed = (shot) => shot.cam && shot.me && shot.ok >= shot.all - 1;

/** たのまれた1枚とくらべる。wrong: ちがっている人（番号、'me'、'cam'） */
export function granted(shot, ask) {
  const wrong = [
    ...(shot.cam === !ask.tilt ? [] : ['cam']),
    ...(shot.me ? [] : ['me']),
    ...shot.people.filter((p) => (ask.bad.includes(p.i) ? p.ok || p.why === 'hidden' : !p.ok)).map((p) => p.i),
  ];
  return { wrong, yes: !wrong.length };
}

/* ---- 失敗アルバム。名前と、そう写ったかどうか ---- */
const count = (s, why) => s.people.filter((p) => p.why === why).length;
export const FAILS = [
  { id: 'worst', name: '全員だめ', is: (g, s) => s.ok === 0 },
  { id: 'baby', name: '赤ちゃんのアップ', is: (g) => g.all.some((q) => q.kind === 'baby' && q.up) },
  { id: 'fall', name: '横になった記念写真', is: (g) => g.cam.tilt > 0.7 },
  { id: 'hat', name: 'ぼうしだけ最前列', is: (g) => g.all.some((q) => q.hat && !q.hat.on && g.you.hat < 0) },
  { id: 'back', name: 'わたしの背中', is: (g, s) => s.people.filter((p) => p.by === 'me').length >= 1 && g.you.z < 3 },
  { id: 'sleep', name: 'ふたりとも夢の中', is: (g, s) => count(s, 'sleep') >= 2 },
  { id: 'phone', name: 'みんな電話', is: (g, s) => count(s, 'phone') >= 2 },
  { id: 'face', name: '変な顔の夫婦', is: (g, s) => count(s, 'face') >= 2 },
  { id: 'sun', name: 'うしろ姿の記念写真', is: (g, s) => count(s, 'sun') >= 2 },
  { id: 'yawn', name: 'あくびの合唱', is: (g, s) => count(s, 'yawn') >= 3 },
  { id: 'dog', name: '犬だけ完ぺき', is: (g, s) => g.all.some((q) => q.kind === 'dog' && !q.bad) && s.me && s.ok <= 3 },
  { id: 'late', name: 'あと一歩', is: (g, s) => !s.me && far(g.you, g.st.me) < 0.8 },
  { id: 'nobody', name: '撮った人がいない', is: (g) => !g.you.job && !g.you.there && g.you.z < 1.7 },
  { id: 'run', name: '走っているわたし', is: (g) => g.you.run && g.you.z > 1.9 },
  { id: 'warau', name: '口の中まで写った', is: (g, s) => count(s, 'warau') >= 1 },
];
export const failsOf = (g) => (g.shot.full ? [] : FAILS.filter((f) => f.is(g, g.shot)).map((f) => f.id));

/** 決めた順と時刻のとおりに動かす。way: [[秒, 相手], …] */
export function play(st, way) {
  const g = begin(st);
  const list = [...way];
  while (!g.over) {
    while (list.length && list[0][0] <= g.t + 1e-6) send(g, list.shift()[1]);
    tick(g, 1 / 60);
  }
  return g;
}
