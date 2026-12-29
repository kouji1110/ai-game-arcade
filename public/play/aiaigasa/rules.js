/*
 * 相合傘の計算だけ（絵も音もない）。長さはセンチ、時間は秒、u は傘のまん中の横の場所（0 が2人のまん中、右が相手）。
 * 雨は1秒に落ちるあいだに横へ流れる。wind = 1cm落ちるあいだに右へずれるcm。
 */
export const RIM = 40; // 傘の半分の幅。折りたたみなので小さい
export const TOP = 184; // 傘のふちの高さ
export const FAIR = 14; // まん中から、ここまでなら「半分ずつ」に見える
export const FULL = 13; // 傘なしで、相手がこの秒数ぬれると 100%
const MINE = 58; // 自分のほう。コートが厚い
export const PUSHED = 2; // 気づいた相手が、傘を押しかえしている秒数
const SPEED = 190; // 傘を動かせる速さ（1秒に何cm）
export const ME = { x: -34, w: 22, h: 136 };
/*
 * 背の高い人（eyes: 'tall'）だけ、傘を上げ下げする。頭のてっぺんが傘より上にある。
 * 看板の下では頭を下げて、こっちを見る。傘もそのとき下げる。
 */
export const HIGH = 230; // いちばん高く持ったときのふち
export const HEAD = 212; // 立っているときの頭のてっぺん
export const BOW = 34; // 頭を下げると、これだけ低くなる
export const SNAG = 202; // ふちがこれより高いと、看板に当たる
const SKULL = 12; // 頭の半分の幅

/** 体の幅のうち、雨が当たっている割合（0〜1）。肩の高さまで落ちてくるあいだに、雨は wind のぶん横へずれる。 */
export function bare(u, wind, who, rim = TOP) {
  const drift = wind * (rim - who.h);
  const [l, r] = [Math.max(who.x - who.w, u - RIM + drift), Math.min(who.x + who.w, u + RIM + drift)];
  return 1 - Math.max(0, r - l) / (2 * who.w);
}
/** その人のま上に来る傘の場所（風のぶん、ずらす）。 */
export const over = (wind, who) => who.x - wind * (TOP - who.h);
/** [[時刻, 値], …] のあいだを、なめらかにつなぐ。 */
export function along(keys, t) {
  if (!keys?.length) return 0;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [[a, p], [b, q]] = [keys[i - 1], keys[i]];
    if (t < b) {
      const k = (t - a) / (b - a);
      return p + (q - p) * k * k * (3 - 2 * k);
    }
  }
  return keys.at(-1)[1];
}
export const LETTERS = 13; // 1秒に出る字の数
/** せりふが出おわってから、こっちを見るまで。 */
export const PAUSE = 0.6;
/** 見る何秒前から、頭が動きはじめるか。 */
export const SOON = 0.6;
/** 決まった時刻に見る人の、見る時刻の表。warn は合図が始まる時刻。 */
export function looksOf(stage) {
  const said = stage.talk.filter((l) => l[2]).map(([t, words]) => {
    const at = t + words.length / LETTERS + PAUSE;
    return { warn: t, at, to: at + 1.2 };
  });
  const cars = (stage.cars ?? []).filter(() => stage.eyes === 'car').map((t) => ({ warn: t, at: t + 0.95, to: t + 2.2 }));
  const slow = (stage.looks ?? []).map(([t, warn, dur]) => ({ warn: t - warn, at: t, to: t + dur }));
  const signs = (stage.signs ?? []).map((t) => ({ warn: t - 1.6, at: t, to: t + 1.3, sign: true }));
  const puddles = (stage.puddles ?? []).map((t) => ({ warn: t - 1.4, at: t, to: t + 1.2 }));
  return [...said, ...cars, ...slow, ...signs, ...puddles].sort((a, b) => a.at - b.at);
}
export function begin(stage) {
  return { t: 0, u: stage.eyes === 'tall' ? -34 : 0, rim: TOP, duck: 0, bonk: 0, me: 0, you: 0, seen: 0, pushed: 0, hold: 0, turn: 0, looking: false, caught: false, rush: 0, next: null, rest: 0, made: null, splashed: 0, saved: 0, looks: looksOf(stage) };
}
export const windAt = (stage, t) => along(stage.wind, t);
export function partnerAt(stage, st) {
  const far = along(stage.x, st.t);
  const x = st.made === null ? far : far + (29 - far) * Math.min(1, (st.t - st.made) / 2);
  return { x, w: stage.w, h: stage.h - (st.duck ?? 0) * 20 };
}
/** 車の水は、傘を相手のむこうまで出しておけば当たらない。 */
export const SHIELD = 40;
/** 気づかれた。傘を押しかえされる。 */
function catchOut(st, out, how) {
  st.seen++;
  st.pushed = PUSHED;
  out.push('caught');
  if (how) out.push(how);
}
/** 傘を頭より低いまま寄せると、頭に当たって止まる。当たれば、その人はふりむく。 */
function bump(st, you, was, out) {
  const top = HEAD - BOW * st.duck;
  const edge = you.x - SKULL - RIM;
  if (st.u <= edge + 0.01 || st.rim >= top - 1) return;
  const side = was <= edge + 0.01; // 横からぶつかった
  if (side) st.u = edge;
  else st.rim = top;
  if (st.pushed === 0) {
    st.bonk = 1.3;
    catchOut(st, out, 'bonk');
  }
}
/** 1こま進める。want = 指が置きたい傘の場所。lift = 置きたい高さ。起きたことの名前を返す。 */
export function step(stage, st, dt, want, lift = TOP) {
  const out = [];
  const before = st.t;
  st.t += dt;
  const wind = windAt(stage, st.t);
  const you = partnerAt(stage, st);
  st.pushed = Math.max(0, st.pushed - dt);
  const goal = st.pushed > 0 ? -34 : Math.max(-60, Math.min(you.x + 34, want));
  const was = st.u;
  st.u += Math.max(-SPEED * dt, Math.min(SPEED * dt, goal - st.u));
  if (stage.eyes === 'tall') {
    const down = st.looks.some((l) => st.t >= l.at - SOON && st.t < l.to);
    st.duck = Math.max(0, Math.min(1, st.duck + dt * (down ? 2.6 : -0.55)));
    st.bonk = Math.max(0, st.bonk - dt);
    const high = Math.max(TOP, Math.min(HIGH, lift));
    st.rim += Math.max(-150 * dt, Math.min(150 * dt, high - st.rim));
    bump(st, you, was, out);
  }
  st.me = Math.min(1, st.me + (bare(st.u, wind, ME, st.rim) * dt) / MINE);
  st.you = Math.min(1, st.you + (bare(st.u, wind, you, st.rim) * dt * (st.pushed > 0 ? 0.5 : 1)) / (stage.full ?? FULL));
  for (const c of stage.cars ?? []) {
    if (before < c && st.t >= c) {
      const ok = st.u >= SHIELD;
      if (ok) st.saved++;
      else st.you = Math.min(1, st.you + 0.12);
      st.splashed++;
      out.push(ok ? 'shield' : 'splash');
    }
  }
  // どこを見ているか
  let look = st.looks.find((l) => st.t >= l.warn && st.t < l.to) ?? null;
  if (stage.eyes === 'move') {
    // 傘が急に動くと、つられてこっちを見る
    st.rush = st.rush * Math.exp(-dt * 14) + (Math.abs(st.u - was) / dt) * (1 - Math.exp(-dt * 14));
    st.rest = Math.max(0, st.rest - dt);
    if (!st.next && !look && st.rest === 0 && st.pushed === 0 && st.rush > stage.quick) st.next = { warn: st.t, at: st.t + 0.55, to: st.t + 1.7 };
    if (st.next && st.t >= st.next.to) [st.next, st.rest] = [null, 1.2];
    look = look ?? st.next;
  }
  const on = !!look && st.t >= look.at;
  if (on && !st.looking) out.push('look');
  st.looking = on;
  st.warn = look && !on ? (st.t - look.warn) / (look.at - look.warn) : 0;
  // 見る少し前に、頭が少しだけ動く。どの人でも、これが絵で見える合図
  const soon = !!look && !on && look.at - st.t < SOON;
  if (soon && !st.soon) out.push('soon');
  st.soon = soon;
  st.turn += ((on || st.bonk > 0 ? 1 : soon ? 0.42 : 0) - st.turn) * Math.min(1, dt * (on ? 14 : 9));
  // 看板の下を通るとき、傘が高いままだと当たる
  if (look?.sign && before < look.at && st.t >= look.at && st.rim > SNAG && st.pushed === 0) {
    st.told = look;
    st.bonk = 1.3;
    catchOut(st, out, 'snag');
  }
  // けんか中の友だちが気づくのは、自分のほうへ傘が寄っているときだけ
  st.hold = on && (stage.eyes === 'quarrel' ? st.u : Math.abs(st.u)) > FAIR ? st.hold + dt : 0;
  if (!stage.blind && on && look !== st.told && st.hold > 0.14) {
    st.told = look;
    catchOut(st, out);
    if (stage.eyes === 'quarrel' && st.made === null) {
      st.made = st.t;
      st.looks = [];
      out.push('made-up');
    }
  }
  if (st.t >= stage.len) out.push('end');
  return out;
}
/** 相手をぬらさなかった、と言える割合。部長は、ぬれるほどよい。 */
export const DRY = 0.25;
export const SOAKED = 0.7;
export function marks(stage, r) {
  // 画面の数字は丸めてある。「25%」と出たら、線の上でもぬらしていない
  const dry = Math.round(r.you * 100) <= DRY * 100;
  if (stage.eyes === 'quarrel') return { kept: r.seen > 0 || dry, hid: r.seen > 0 };
  return { kept: stage.likes ? r.you >= SOAKED : dry, hid: stage.blind || r.seen === 0 };
}
/* さいごの1人。傘を持つのは、こっちではない */
export function beginLast() {
  return { t: 0, u: 26, me: 0, you: 0, turn: 0, looks: 0, down: false, found: null, pushes: 0, want: 0 };
}
export const MOTHER = { x: -34, w: 22, h: 136 };
export const CHILD = { x: 28, w: 16, h: 86 };
export function stepLast(stage, st, dt, look, want) {
  const out = [];
  st.t += dt;
  const wind = windAt(stage, st.t);
  if (look && !st.down) {
    st.looks++;
    out.push('look');
  }
  st.down = look;
  st.turn += ((look ? 1 : 0) - st.turn) * Math.min(1, dt * 7);
  const care = over(wind, CHILD);
  const inWindow = st.t >= stage.window[0] && st.t <= stage.window[1];
  if (st.found === null && inWindow && look && st.turn > 0.8) {
    st.found = st.t;
    st.show = care; // 窓にうつった、見ていないときの傘
    out.push('found');
  }
  const mine = st.found !== null && st.t > st.found + 2.8 && want !== null;
  const goal = mine ? Math.max(-50, Math.min(care, want)) : look && st.found === null ? 0 : care;
  const speed = mine ? 120 : look ? 230 : 46;
  st.u += Math.max(-speed * dt, Math.min(speed * dt, goal - st.u));
  st.me = Math.min(1, st.me + (bare(st.u, wind, MOTHER) * dt) / 52);
  st.you = Math.min(1, st.you + (bare(st.u, wind, CHILD) * dt) / FULL);
  if (st.t >= stage.len) out.push('end');
  return out;
}
