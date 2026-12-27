'use strict';
/* 休みの日の自動ドア。わたしがお客さんになって、ほかの店のドアを通る。
 * 画面も運もない、動きだけのファイル（tests/jidou-door-yasumi.test.ts が、そのまま動かす）。
 * x は左右（ドアのまん中が 180）、y は店からの遠さ（0 がガラス。マイナスは店の中）。 */
const MID = 180;
const HALF = 46; // ドアの半分の幅
const FAST = 150;
const PAKA = 1.9; // 1回パカッとすると、開いている秒数
const SHY = 130; // 時計店のドアが、こちらを気にする広さ

const DOORS = [
  { id: 'mart', name: 'すぐそこマート', near: 62 },
  { id: 'pan', name: 'こむぎパン', near: 96 },
  { id: 'hon', name: '中央図書館', near: 78 },
  { id: 'hato', name: '公園の売店', near: 56 },
  { id: 'yado', name: '旅館ゆのはな', near: 84 },
  { id: 'yubin', name: 'まんなか郵便局', near: 0 },
  { id: 'eki', name: '駅ビル東口', near: 0 },
  { id: 'tokei', name: 'おくむら時計店', near: 56 },
  { id: 'uchi', name: 'よなかマート', near: 120 },
];

let folkId = 0;
/** 人やハト。steps: ['to', x, y, 速さ] ['wait', 秒] ['bow'] ['say', 文] ['door'] = ドアを通って中へ ['out'] = 中から外へ */
const folk = (kind, look, x, y, steps) => ({ id: ++folkId, kind, look, x, y, steps, i: 0, left: null, still: 0, vy: 0, vx: 0, bow: 0, bows: 0, say: '', sayLeft: 0, stuck: 0, walk: 0, dir: 0, gone: false, bonk: 0 });

/* だれが、いつ来るか。[その回りの中の秒, 作る関数]。round 秒ごとに、はじめからくりかえす */
const CROWD = {
  mart: { round: 15, list: [
    [2.6, () => folk('man', 0, -60, 120, [['to', 176, 84, 74], ['door']])],
    [7.4, () => folk('kid', 1, 176, -60, [['out'], ['to', 420, 130, 84]])],
    [11, () => folk('gran', 2, 420, 150, [['to', 184, 80, 58], ['door']])],
  ] },
  pan: { round: 15, list: [
    [0.6, () => folk('man', 3, -60, 130, [['to', 180, 24, 80], ['wait', 1], ['say', '休みか'], ['wait', 0.7], ['to', 180, 92, 70], ['wait', 0.3], ['say', 'あれ'], ['to', 180, 74, 30], ['wait', 1.5], ['say', '……休みか'], ['wait', 0.6], ['to', 90, 130, 70], ['to', -70, 130, 80]])],
    [9.6, () => folk('kid', 4, 420, 120, [['to', 180, 26, 120], ['wait', 0.5], ['to', 180, 52, 90], ['door']])],
  ] },
  hon: { round: 15, list: [
    [0.6, () => folk('kid', 5, -60, 140, [['to', 176, 90, 150], ['to', 178, 10, 190], ['say', 'いたっ'], ['to', 190, 60, 150], ['to', 178, 10, 190], ['say', 'もう！'], ['to', 420, 140, 170]])],
    [5, () => folk('gran', 6, 420, 130, [['to', 182, 54, 60], ['wait', 2.6], ['door']])],
  ] },
  hato: { round: 14, list: [
    [0.5, () => folk('man', 7, -60, 130, [['to', 178, 16, 80], ['wait', 1.2], ['say', 'だめか'], ['wait', 0.8], ['to', -70, 140, 80]])],
    [1, () => folk('hato', 0, 430, 110, [['to', 262, 118, 40], ['wait', 1.4], ['to', 214, 92, 34], ['wait', 1.2], ['to', 178, 44, 34], ['door']])],
    [6, () => folk('hato', 0, -70, 170, [['to', 104, 150, 40], ['wait', 2], ['to', 90, 120, 34], ['wait', 2], ['to', 130, 160, 34], ['wait', 2], ['to', -70, 170, 40]])],
  ] },
  yado: { round: 17, list: [
    [0.6, () => folk('man', 8, -60, 130, [['to', 180, 44, 80], ['bow'], ['wait', 0.9], ['say', '……'], ['to', -70, 140, 80]])],
    [6, () => folk('gran', 9, 420, 130, [['to', 180, 44, 66], ['bow'], ['bow'], ['bow'], ['wait', 0.4], ['door']])],
  ] },
  yubin: { round: 0, list: [
    [0, () => folk('man', 10, 150, 34, [['wait', 3], ['say', '反応しませんね'], ['wait', 9], ['say', '待ちましょう'], ['wait', 1e9]])],
    [0, () => folk('gran', 11, 214, 40, [['wait', 7], ['say', 'もう8分います'], ['wait', 1e9]])],
    [0, () => folk('kid', 12, 96, 66, [['wait', 11], ['say', 'まだ？'], ['wait', 1e9]])],
    [0, () => folk('man', 13, 262, 72, [['wait', 17], ['say', '人が足りないのかな'], ['wait', 1e9]])],
    [0, () => folk('man', 14, 126, 104, [['wait', 23], ['say', 'せーので、立ちますか'], ['wait', 1e9]])],
  ] },
  eki: { round: 0, list: [] },
  tokei: { round: 27, list: [
    [0.3, () => folk('man', 3, -60, 130, [['to', 178, 30, 90], ['wait', 0.8], ['say', '開かないな'], ['wait', 0.6], ['to', 430, 130, 90]])],
    [1.6, () => folk('kid', 1, 420, 90, [['to', -70, 100, 150]])],
    [3, () => folk('gran', 2, -60, 150, [['to', 150, 110, 90], ['say', '時計、まだかしら'], ['wait', 1], ['to', 184, 34, 70], ['wait', 1], ['to', -70, 150, 90]])],
    [5.4, () => folk('man', 13, 420, 130, [['to', -70, 120, 76]])],
  ] },
  uchi: { round: 0, list: [] },
};

/* 駅ビルで、かわりに立っているあいだに来る人。[秒, 作る関数] */
const SHIFT = [
  [0.4, () => folk('man', 0, 180, 120, [['to', 180, 60, 78], ['door']])],
  [3.4, () => folk('kid', 1, 180, -60, [['out'], ['to', 430, 130, 90]])],
  [6.4, () => folk('hato', 0, -60, 60, [['to', 176, 30, 62], ['wait', 1.7], ['to', 430, 70, 62]])],
  [10.4, () => folk('gran', 2, 60, 130, [['to', 180, 60, 60], ['door']])],
  [12.6, () => folk('man', 7, -60, 110, [['to', 176, 64, 90], ['to', 430, 110, 90]])],
  [15.6, () => folk('man', 10, 420, 130, [['to', 182, 60, 90], ['door']])],
  [16.8, () => folk('kid', 4, 180, -60, [['out'], ['to', -70, 130, 90]])],
];
const SHIFT_PEOPLE = SHIFT.filter(([, make]) => make().steps.some((s) => s[0] === 'door' || s[0] === 'out')).length;

function newStage(n) {
  const def = DOORS[n];
  const S = {
    n, id: def.id, near: def.near, t: 0, bumps: 0, done: false, over: false,
    me: { x: 74, y: 176, vx: 0, vy: 0, still: 0, open: 0, paka: 0, pakas: 0, pakaAt: -9, hato: null, hit: 0, walk: 0, on: false },
    door: { open: 0, hold: 0, nod: 0, push: 0, asleep: def.id === 'eki', lamps: 0, lampsLeft: 0, peek: false, brave: 0, fear: 0, startled: false },
    folk: [], next: 0, round: 0, deep: 230,
    shift: null, // 駅ビルの、かわりの番 { t, i, through, hit, hato }
    events: [], // 音と言葉のため。読んだら空にする
  };
  if (def.id === 'eki') {
    S.folk.push(folk('man', 0, 176, 40, [['wait', 2], ['say', '開かないな'], ['wait', 1e9]]));
    S.folk.push(folk('gran', 9, 236, 62, [['wait', 6], ['say', '寝てるのかしら'], ['wait', 1e9]]));
  }
  return S;
}

/** わたしが、パカッと開く。旅館では、これがおじぎになる */
function paka(S) {
  const m = S.me;
  if (S.done || S.shift) return;
  m.paka = PAKA;
  m.pakas = S.t - m.pakaAt < 3.2 ? m.pakas + 1 : 1;
  m.pakaAt = S.t;
  m.open = 0;
  S.events.push('paka');
  if (S.id === 'yado' && Math.hypot(m.x - MID, m.y) < S.near) greet(S, m.pakas);
}
function greet(S, count) {
  S.door.nod = 0.5;
  S.door.lamps = ((count - 1) % 3) + 1; // いくつ数えたか。戸口の3つの明かりに出る
  S.door.lampsLeft = 3;
  S.events.push('nod');
  if (count % 3 === 0) S.door.hold = 2.2;
}

const nearDoor = (S, q) => Math.hypot(q.x - MID, Math.abs(q.y)) < S.near;

/** そのドアが、だれに開くか */
function senses(S, dt) {
  const d = S.door;
  const all = [...S.folk, S.me];
  if (S.id === 'mart' && S.folk.some((f) => f.kind !== 'hato' && !f.gone && nearDoor(S, f))) d.hold = Math.max(d.hold, 0.42);
  if (S.id === 'pan' && all.some((q) => q.y > 0 && nearDoor(S, q) && q.vy > 24)) d.hold = 1.25;
  if (S.id === 'hon' && all.some((q) => q.y > 0 && nearDoor(S, q) && q.still > 1.7)) d.hold = Math.max(d.hold, 1.5);
  if (S.id === 'hato' && (S.folk.some((f) => f.kind === 'hato' && nearDoor(S, f)) || (S.me.hato && nearDoor(S, S.me)))) d.hold = Math.max(d.hold, 0.6);
  if (S.id === 'uchi' && nearDoor(S, S.me)) d.hold = 1;
  if (S.id === 'tokei') peep(S, dt);
  d.hold = Math.max(0, d.hold - dt);
}
/* 時計店: だれもいなくて、わたしも遠くでじっとしていると、細く開く。近くで急いだりパカッとしたりすると、すぐ閉じる */
function peep(S, dt) {
  const d = S.door;
  const m = S.me;
  const r = Math.hypot(m.x - MID, m.y);
  const v = Math.hypot(m.vx, m.vy);
  d.fear = r < SHY && m.y > 6 && v > 90 ? d.fear + (v - 90) * dt : Math.max(0, d.fear - 30 * dt);
  const boo = d.fear > 24 || (m.paka > 0 && r < SHY);
  if (S.folk.length || boo) {
    if (d.peek && boo) {
      d.startled = true;
      S.events.push('shut');
    }
    d.peek = false;
    d.brave = 0;
  } else if (!d.peek) {
    d.brave = r > SHY && m.still > 0.2 ? d.brave + dt : 0;
    if (d.brave > 1.2) {
      d.peek = true;
      S.events.push('peek');
    }
  }
}

function stepFolk(S, f, dt) {
  f.vx = f.vy = 0;
  f.sayLeft -= dt;
  if (f.sayLeft <= 0) f.say = '';
  f.bow = Math.max(0, f.bow - dt);
  f.bonk = Math.max(0, f.bonk - dt);
  const s = f.steps[f.i];
  if (!s) {
    f.gone = true;
    return;
  }
  const next = () => {
    f.i++;
    f.left = null;
  };
  const walk = (x, y, v) => {
    const dx = x - f.x;
    const dy = y - f.y;
    const r = Math.hypot(dx, dy);
    const go = Math.min(r, v * dt);
    if (r > 0.01) {
      f.vx = (dx / r) * v;
      f.vy = (dy / r) * v;
      f.x += (dx / r) * go;
      f.y += (dy / r) * go;
      f.walk += go;
      f.dir = Math.abs(dx) > Math.abs(dy) * 1.2 ? Math.sign(dx) * 2 : dy < 0 ? -1 : 1; // -1 うしろ姿、1 こちら向き、±2 横
    }
    return r <= go + 0.01;
  };
  const open = S.shift ? S.me.open : S.door.open;
  if (s[0] === 'to') {
    const hits = s[2] < 14 && open < 0.6; // ガラスに走っていって、ぶつかる
    if (walk(s[1], s[2], s[3])) {
      if (hits) {
        f.bonk = 0.5;
        S.events.push('bonk');
      }
      next();
    }
  } else if (s[0] === 'wait') {
    f.left = (f.left ?? s[1]) - dt;
    if (f.left <= 0) next();
  } else if (s[0] === 'say') {
    f.say = s[1];
    f.sayLeft = 2;
    next();
  } else if (s[0] === 'bow') {
    if (f.left === null) {
      f.left = 0.95;
      f.bow = 0.7;
      f.bows++;
      f.dir = -1;
      if (S.id === 'yado') greet(S, f.bows);
    }
    f.left -= dt;
    if (f.left <= 0) next();
  } else if (s[0] === 'door' || s[0] === 'out') {
    const inward = s[0] === 'door';
    const before = inward ? f.y > 13 : f.y < -13;
    if (before) {
      if (walk(MID, inward ? 12 : -12, f.kind === 'hato' ? 34 : 74)) f.y = inward ? 13 : -13;
    }
    if (Math.abs(f.y) <= 13.5 && f.left === null) {
      if (open > 0.75) f.left = 0;
      else {
        f.stuck += dt;
        f.dir = inward ? -1 : 1;
        if (S.shift && f.stuck > 0.55 && !f.hit) {
          f.hit = true;
          f.bonk = 0.6;
          S.shift.hit++;
          S.events.push('bonk');
        }
      }
    }
    if (f.left !== null && walk(MID, inward ? -70 : 34, f.kind === 'hato' ? 40 : 84)) {
      if (S.shift && f.kind !== 'hato') S.shift.through++;
      if (inward) f.gone = true;
      else next();
    }
  }
  f.still = Math.hypot(f.vx, f.vy) > 3 ? 0 : f.still + dt;
}

/** ハトは、開いているドアを見ると入りたくなる。急に動くものからは逃げる */
function stepHato(S, f, dt) {
  const m = S.me;
  const r = Math.hypot(f.x - m.x, f.y - m.y);
  if (S.id === 'hato' && f.y > 16 && !m.hato) {
    if (r < 50 && Math.hypot(m.vx, m.vy) > 96) {
      f.steps = [['to', f.x + (f.x < m.x ? -500 : 500), f.y + 30, 260]];
      f.i = 0;
      f.left = null;
      f.fly = true;
      S.events.push('fly');
    } else if (!f.fly && m.open > 0.5 && r < 130) {
      const v = 58;
      f.x += ((m.x - f.x) / (r || 1)) * v * dt;
      f.y += ((m.y - f.y) / (r || 1)) * v * dt;
      f.walk += v * dt;
      f.dir = Math.sign(m.x - f.x) * 2;
      f.left = null;
      if (r < 12) {
        m.hato = true;
        m.paka = Math.min(m.paka, 0.25);
        f.gone = true;
        S.events.push('coo');
      }
      return;
    } else if (!f.fly && r < 84) {
      f.vx = f.vy = 0; // 知らないドアが近くにいると、立ちどまって見ている
      f.dir = Math.sign(m.x - f.x || 1) * 2;
      return;
    }
  }
  stepFolk(S, f, dt);
}

function stepMe(S, dt, want) {
  const m = S.me;
  m.hit = Math.max(0, m.hit - dt);
  const px = m.x;
  const py = m.y;
  if (want && m.hit <= 0.12) {
    const dx = want.x - m.x;
    const dy = want.y - m.y;
    const r = Math.hypot(dx, dy);
    const v = want.dir ? FAST : Math.min(FAST, r * 6);
    if (r > 2) {
      m.x += (dx / r) * v * dt;
      m.y += (dy / r) * v * dt;
    }
  }
  m.x = Math.max(16, Math.min(344, m.x));
  m.y = Math.min(S.deep, m.y);
  const way = Math.abs(m.x - MID) < 27 && S.door.open > (S.id === 'yubin' ? 0.97 : 0.6);
  if (m.y < 12 && !(way || (py < 6 && Math.abs(m.x - MID) < 30))) {
    const face = Math.abs(m.x - MID) < HALF + 12;
    m.y = 12;
    if (S.id === 'yubin' && face && want && want.y < 8) {
      if (!S.door.push) S.events.push('gata');
      S.door.push += dt;
      if (py > 12.5 && !S.bumps) S.bumps++;
    } else if (Math.abs(m.x - MID) < HALF - 8 && m.hit <= 0 && !S.door.asleep) {
      m.hit = 0.45;
      m.y = 26;
      S.bumps++;
      S.events.push('bump');
    }
  } else if (S.id === 'yubin' && S.door.open < 0.98) S.door.push = S.door.push > 0.8 ? S.door.push + dt : Math.max(0, S.door.push - dt * 0.7); // 動きだしたら、あとはひとりでに開く
  if (m.y < 6) m.x += (MID - m.x) * Math.min(1, dt * 9);
  m.vx = (m.x - px) / dt;
  m.vy = m.hit > 0 ? 0 : (m.y - py) / dt; // はね返ったのは、帰ったのではない
  const v = Math.hypot(m.vx, m.vy);
  m.walk += v * dt;
  m.still = v > 6 || m.hit > 0 ? 0 : m.still + dt;
  m.paka = Math.max(0, m.paka - dt);
  m.open += ((m.paka > 0 ? 1 : 0) - m.open) * Math.min(1, dt * 14);
  if (m.y < -52) finish(S);
}
function finish(S) {
  S.done = true;
  S.events.push('done');
}

/* 駅ビル: 寝ているドアの所に立つと、かわりの番になる。押しているあいだ、わたしが開く */
function stepShift(S, dt, press) {
  const q = S.shift;
  const m = S.me;
  q.t += dt;
  m.x += (MID - m.x) * Math.min(1, dt * 10);
  m.y += (4 - m.y) * Math.min(1, dt * 10);
  m.vx = m.vy = 0;
  m.open += ((press ? 1 : 0) - m.open) * Math.min(1, dt * 11);
  while (q.i < SHIFT.length && q.t > SHIFT[q.i][0] + 1.4) S.folk.push(SHIFT[q.i++][1]());
  const hato = S.folk.find((f) => f.kind === 'hato' && !f.gone && Math.hypot(f.x - MID, f.y) < 34);
  if (hato && !hato.counted && m.open > 0.75) {
    hato.steps = [['to', MID, 12, 90], ['to', MID, -70, 90]];
    hato.i = 0;
    hato.left = null;
    q.hato++;
    hato.counted = true;
    S.events.push('coo');
  }
  if (q.i === SHIFT.length && q.through >= SHIFT_PEOPLE && S.folk.every((f) => f.gone || Math.abs(f.x - MID) > 120)) {
    S.shift = null;
    S.relieved = q;
    S.door.asleep = false;
    S.door.hold = 1e9;
    m.y = 44;
    m.open = 0;
    S.events.push('woke');
  }
}

/** want: 行きたい所 { x, y, dir? }（なければ立ち止まる）。press: いま押しているか */
function stepStage(S, dt, want, press) {
  if (S.done) return;
  S.t += dt;
  const c = CROWD[S.id];
  while (c.list.length && S.next < c.list.length && S.t - S.round >= c.list[S.next][0]) S.folk.push(c.list[S.next++][1]());
  if (c.round && S.t - S.round >= c.round) {
    S.round = S.t;
    S.next = 0;
  }
  for (const f of S.folk) (f.kind === 'hato' ? stepHato : stepFolk)(S, f, dt);
  S.folk = S.folk.filter((f) => !f.gone);
  if (S.shift) stepShift(S, dt, press);
  else {
    stepMe(S, dt, want);
    if (S.door.asleep && S.me.y < 22 && Math.abs(S.me.x - MID) < 40) {
      S.shift = { t: 0, i: 0, through: 0, hit: 0, hato: 0 };
      S.me.paka = 0;
      S.folk = S.folk.map((f) => Object.assign(f, { steps: [['wait', f.kind === 'gran' ? 0.9 : 0], ['to', f.kind === 'gran' ? 430 : -70, 130, 95]], i: 0, left: null }));
      S.events.push('stand');
    }
  }
  senses(S, dt);
  const d = S.door;
  if (S.id === 'yubin') {
    const to = Math.min(1, Math.max(0, d.push - 0.25) / 1.1);
    d.open = d.open >= 0.98 ? 1 : to;
    if (d.open === 1 && !S.freed) {
      S.freed = true;
      S.events.push('freed');
      S.folk.forEach((f, i) => Object.assign(f, { say: ['え', '手で？', 'うそ', 'なんと', '8分も……'][i], sayLeft: 2.4, steps: [['wait', 1.6 + i * 0.75], ['door']], i: 0, left: null }));
    }
  } else if (S.id === 'tokei') {
    const to = !d.peek ? 0 : Math.hypot(S.me.x - MID, S.me.y) < S.near ? 1 : 0.18;
    d.open += Math.max(-4 * dt, Math.min(1.6 * dt, to - d.open));
  } else d.open = Math.max(0, Math.min(1, d.open + (d.hold > 0 ? 4.6 : -2.6) * dt));
  d.nod = Math.max(0, d.nod - dt);
  if (d.lamps && (d.lampsLeft -= dt) <= 0) d.lamps = 0;
}
