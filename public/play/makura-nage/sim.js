/*
 * まくら投げの決まり。画面のことは何も知らない。1歩は60分の1秒。
 * 場所は横に5つ（0〜4）。手前（y=0）があなた、奥（y=1）が相手。
 * 相手は考えない。前の部屋であなたが押したボタンを、同じ間で押すだけ。
 */
export const DT = 1 / 60;
export const LANES = 5;
/** 投げるもの: 何歩かまえるか、1歩で進む長さ、横の広さ、痛さ、投げたあと待つ歩数 */
export const GOODS = {
  pillow: { wind: 6, speed: 1 / 46, wide: 0, hurt: 1, rest: 22 },
  futon: { wind: 22, speed: 1 / 44, wide: 1, hurt: 3, rest: 60 },
};
export const HEARTS = 4;
/** 敷きぶとんが自分に当たったときの痛さ（相手は体力が多いので3） */
const MINE = { pillow: 1, futon: 2 };
/** 電気を消すと、相手は STUN 歩だけ固まる。消された側は DARK 歩、ほとんど見えない */
export const DARK = 200;
export const STUN = 110;
const DARK_REST = 420;
/** 先生の見回りまで（歩） */
export const LIMIT = 40 * 60;
/** 先生が見に来る: 足音が WARN 歩、ふすまを開けて見ているのが LOOK 歩 */
export const WARN = 110;
export const LOOK = 130;
/** まねする人は、これより長く考えこまない */
export const PAUSE = 55;
const BREATH = 80;

const body = (id, hp, y) => ({ id, hp, full: hp, y, lane: 2, from: 2, move: 0, wind: 0, hold: null, rest: 0, lamp: 0, hit: 0, out: 0 });

/** 長い休みをつめた、まねの台本。[歩, ボタン] の列 */
export function script(record) {
  let last = 0;
  let t = 0;
  return record.map(([at, k]) => {
    t += Math.min(PAUSE, at - last);
    last = at;
    return [t, k];
  });
}
const sleepy = [[60, 'right'], [130, 'right'], [200, 'left'], [270, 'left'], [330, 'left'], [400, 'left'], [470, 'right'], [540, 'right']];

/** foes: [{ who, hp, record }]。record のない相手は、ねぼけて歩くだけ。peeks: 先生の足音がしはじめる歩 */
export function start(foes, peeks = []) {
  const rows = foes.length;
  return {
    t: 0,
    me: body('me', HEARTS, 0),
    foes: foes.map((f, i) => ({
      ...body(`f${i}`, f.hp, 1 - (rows > 1 ? (i % 2) * 0.13 : 0)),
      who: f.who,
      roll: i % 2 ? -1 : 1,
      list: f.record ? script(f.record) : sleepy,
      sleepy: !f.record,
      at: 0,
      clock: -40 - i * 25,
      loops: 0,
    })),
    air: [],
    record: [],
    dark: 0,
    stun: 0,
    peeks,
    peek: 0,
    seen: [],
    done: '',
  };
}

export const looking = (s) => s.peek > 0 && s.peek <= LOOK;
/** 先生が見ているあいだに動いた人。まっ暗なら見えない。1回に1度しか、しかられない */
function scold(s, b, out) {
  if (!looking(s) || s.stun || s.dark || s.seen.includes(b.id)) return;
  s.seen.push(b.id);
  b.hp = Math.max(0, b.hp - 1);
  b.wind = 0;
  b.hold = null;
  b.hit = b === s.me ? 40 : 60;
  out.push(['caught', b.id]);
  if (b !== s.me && !b.hp) {
    b.out = s.t;
    out.push(['out', b.id]);
  }
}
const free = (b) => !b.wind && !b.rest;
/** その人がボタンを押す。押せないときは false */
function press(s, b, k) {
  if (b.out) return false;
  if (k === 'left' || k === 'right') {
    const to = b.lane + (k === 'left' ? -1 : 1);
    if (b.move || b.wind || to < 0 || to >= LANES) return false;
    b.from = b.lane;
    b.lane = to;
    b.move = 7;
    return true;
  }
  if (k === 'lamp') {
    if (b.lamp) return false;
    b.lamp = DARK_REST;
    if (b === s.me) s.stun = STUN;
    else s.dark = DARK;
    return true;
  }
  if (!free(b)) return false;
  b.hold = k;
  b.wind = GOODS[k].wind;
  return true;
}
/** あなたのボタン。本当に動いた分だけ、となりの部屋が覚える */
export function act(s, k) {
  if (s.done || !press(s, s.me, k)) return false;
  s.record.push([s.t, k]);
  s.moved = true;
  return true;
}
function body1(s, b, out) {
  if (b.move) b.move -= 1;
  if (b.rest) b.rest -= 1;
  if (b.lamp) b.lamp -= 1;
  if (b.hit) b.hit -= 1;
  if (b.wind && !(b.wind -= 1)) {
    const g = GOODS[b.hold];
    b.rest = g.rest;
    s.air.push({ k: b.hold, lane: b.lane, y: b.y, up: b === s.me ? 1 : -1, by: b.id });
    out.push(['throw', b.id, b.hold]);
    b.hold = null;
  }
}
function replay(s, f, out) {
  if (f.out) return;
  if (s.stun || f.hit) return;
  f.clock += 1;
  while (f.at < f.list.length && f.list[f.at][0] <= f.clock) {
    const k = f.list[f.at][1];
    // かまえの途中などで押せなければ、押せるまで待つ（順番はくずさない）
    if ((k === 'left' && f.lane === 0) || (k === 'right' && f.lane === LANES - 1)) f.at += 1;
    else if (press(s, f, k)) {
      f.at += 1;
      if (k === 'lamp') out.push(['dark', f.id]);
      scold(s, f, out);
      if (f.out || f.hit) break;
    } else {
      f.clock -= 1;
      break;
    }
  }
  if (f.at >= f.list.length && free(f) && !f.move && f.clock > (f.list.at(-1)?.[0] ?? 0) + BREATH) {
    // まねが終わったら、ひと息ついて、まん中へ戻って、はじめから
    if (f.lane !== 2) press(s, f, f.lane > 2 ? 'left' : 'right');
    else {
      f.at = 0;
      f.clock = 0;
      f.loops += 1;
      out.push(['again', f.id]);
    }
  }
}
/** 当たったこけしは、1つ横へころがる。同じ所で投げつづけても、次は当たらない */
function knock(f) {
  const side = f.lane === 0 ? 1 : f.lane === LANES - 1 ? -1 : f.roll;
  f.from = f.lane;
  f.lane += side;
  f.move = 7;
  f.roll = -f.roll;
}
export const covers = (a, lane) => Math.abs(a.lane - lane) <= GOODS[a.k].wide;
/** 1歩。起きたことの列を返す */
export function step(s) {
  const out = [];
  if (s.done) return out;
  s.t += 1;
  if (s.dark) s.dark -= 1;
  if (s.stun) s.stun -= 1;
  if (s.peek && !(s.peek -= 1)) out.push(['gone']);
  if (s.peek === LOOK) out.push(['look']);
  if (s.peeks.includes(s.t)) {
    s.peek = WARN + LOOK;
    s.seen = [];
    out.push(['steps']);
  }
  if (s.moved) scold(s, s.me, out);
  s.moved = false;
  body1(s, s.me, out);
  for (const f of s.foes) {
    // まっ暗のあいだは、投げかけたまま固まる
    if (!s.stun) body1(s, f, out);
    replay(s, f, out);
  }
  for (const a of s.air) a.y += a.up * GOODS[a.k].speed;
  // 空中でぶつかると、同じものどうしは落ち、まくらはふとんに負ける
  for (const a of s.air) {
    if (a.up < 0 || a.gone) continue;
    for (const b of s.air) {
      if (b.up > 0 || b.gone || a.gone || a.y < b.y) continue;
      if (a.y - b.y > 0.09 || Math.abs(a.lane - b.lane) > Math.max(GOODS[a.k].wide, GOODS[b.k].wide)) continue;
      if (a.k === b.k || b.k === 'pillow') b.gone = true;
      if (a.k === b.k || a.k === 'pillow') a.gone = true;
      out.push(['clash', a.lane, (a.y + b.y) / 2]);
    }
  }
  for (const a of s.air) {
    if (a.gone) continue;
    if (a.up > 0) {
      const f = s.foes.filter((x) => !x.out && a.y >= x.y && a.y - x.y < 0.06 && covers(a, x.lane)).sort((p, q) => p.y - q.y)[0];
      if (f) {
        a.gone = true;
        f.hp = Math.max(0, f.hp - GOODS[a.k].hurt);
        f.hit = 24;
        knock(f);
        out.push(['hit', f.id, a.k]);
        if (!f.hp) {
          f.out = s.t;
          out.push(['out', f.id]);
        }
      } else if (a.y > 1.15) a.gone = true;
    } else if (a.y <= 0 && a.y > -0.06 && covers(a, s.me.lane)) {
      a.gone = true;
      if (!s.me.hit) {
        s.me.hp = Math.max(0, s.me.hp - MINE[a.k]);
        s.me.hit = 40;
        out.push(['hit', 'me', a.k]);
      }
    } else if (a.y < -0.2) a.gone = true;
  }
  s.air = s.air.filter((a) => !a.gone);
  if (!s.me.hp) s.done = 'lose';
  else if (s.foes.every((f) => f.out)) s.done = 'win';
  else if (s.t >= LIMIT) s.done = 'late';
  return out;
}
/** 相手がこれから投げるもの（画面の上の帯）。[あと何歩, 何を] */
export function coming(f, ahead) {
  if (f.sleepy || f.out) return [];
  const got = [];
  const end = (f.list.at(-1)?.[0] ?? 0) + BREATH;
  for (let loop = 0; loop < 2; loop++) {
    for (let i = loop ? 0 : f.at; i < f.list.length; i++) {
      const wait = f.list[i][0] - f.clock + loop * end;
      if (wait > ahead) return got;
      if (f.list[i][1] !== 'left' && f.list[i][1] !== 'right') got.push([Math.max(0, wait), f.list[i][1]]);
    }
  }
  return got;
}
export const tally = (record) => ({
  pillow: record.filter((r) => r[1] === 'pillow').length,
  futon: record.filter((r) => r[1] === 'futon').length,
  lamp: record.filter((r) => r[1] === 'lamp').length,
  walk: record.filter((r) => r[1] === 'left' || r[1] === 'right').length,
});
