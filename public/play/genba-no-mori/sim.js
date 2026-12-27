/* 現場の森さん: 計算だけ。お願いは D 秒おくれて届く。1マス = 1メートル。画面にも時計にも さわらない */
export const DT = 1 / 60;
export const WALK = 1.6;
export const JUMP = 1.1;
export const DUCK = 1.1;
/** 道の種類ごとの速さ */
export const RUN = 1.45;
export const MUD = 0.55;
/** 森さんより、これだけ先まで見える（マス）。どの画面の幅でも同じ */
export const AHEAD = 9.6;
const FOOT = 0.1;

export function start(spot) {
  return { spot, t: 0, x: 0, stop: false, jump: 0, duck: 0, push: 0, queue: [], dead: '', done: false, hit: null, last: {}, asked: 0 };
}
export const zoneAt = (spot, x) => spot.things.find((o) => (o.k === 'mud' || o.k === 'dog') && x >= o.x && x < o.x + o.w);
export function speedAt(spot, x) {
  const z = zoneAt(spot, x);
  const base = spot.walk ?? WALK;
  return base * (z ? (z.k === 'dog' ? RUN : MUD) : 1);
}
export const jumpTime = (spot) => spot.jump ?? JUMP;
/** 踏切: at 秒の時、しまっているか */
export const shut = (g, at) => (at + (g.from ?? 0)) % g.every >= g.open;

/** とどく言葉をならべる。やまびこ（echo）のある所では、もう1度 */
function hear(s, k, at) {
  s.queue.push({ k, at });
  if (s.spot.echo) s.queue.push({ k, at: at + s.spot.echo, echo: true });
  s.queue.sort((a, b) => a.at - b.at);
}
/** お願いを出す。D 秒後に届く */
export function ask(s, k) {
  hear(s, k, s.t + s.spot.delay);
  s.asked += 1;
}
/** 届いたお願いを、森さんがする。返事が返る */
function obey(s, k) {
  if (s.dead) return k;
  if (k === 'stop') {
    s.stop = !s.stop;
    return s.stop ? 'stop' : 'go';
  }
  if (s.jump > 0 || s.duck > 0) return 'busy';
  if (k === 'jump') {
    s.jump = jumpTime(s.spot);
    s.push = s.stop ? 0 : speedAt(s.spot, s.x);
    s.last.jump = { x: s.x, v: s.push };
    // どこでとんだか。後ろを歩くペンギンが、同じ所でまねをする（later が写しを使うので、足すときは新しいならびに）
    s.hops = [...(s.hops ?? []), { x: s.x, to: s.x + s.push * s.jump }];
  } else {
    s.duck = DUCK;
    s.last.duck = { x: s.x, v: s.stop ? 0 : speedAt(s.spot, s.x) };
  }
  return k;
}
/** 1こま進める。この間に届いたお願いへの返事をならべて返す */
export function step(s) {
  s.t += DT;
  const said = [];
  while (s.queue.length && s.queue[0].at <= s.t + 1e-9) said.push(obey(s, s.queue.shift().k));
  if (s.dead || s.done) return said;
  s.jump = Math.max(0, s.jump - DT);
  s.duck = Math.max(0, s.duck - DT);
  s.x += (s.jump > 0 ? s.push : s.stop ? 0 : speedAt(s.spot, s.x)) * DT;
  for (const o of s.spot.things) {
    if (o.x > s.x + 1) break;
    if (o.k === 'hole' && !s.jump && s.x > o.x + FOOT && s.x < o.x + o.w - FOOT) s.dead = 'hole';
    else if (o.k === 'beam' && !s.duck && Math.abs(s.x - o.x) < 0.25) s.dead = 'beam';
    else if (o.k === 'gate' && s.x > o.x && s.x < o.x + 0.9 && shut(o, s.t)) s.dead = 'gate';
    if (s.dead) {
      s.hit = o;
      break;
    }
  }
  if (!s.dead && s.x >= s.spot.end && !s.jump) s.done = true;
  return said;
}
/** いま出ているお願いだけで進んだ、D 秒後の森さん（影） */
export function later(s, sec = s.spot.delay) {
  const c = { ...s, queue: s.queue.map((q) => ({ ...q })), last: { ...s.last } };
  for (let i = Math.round(sec / DT); i > 0 && !c.dead && !c.done; i -= 1) step(c);
  return c;
}

/** ちょうどよい所: 穴は、とんでいる時間のまん中が穴のまん中に。看板も同じ */
export function bestX(spot, o) {
  if (o.k === 'hole') return o.x + o.w / 2 - (speedAt(spot, o.x - 0.4) * jumpTime(spot)) / 2;
  if (o.k === 'beam') return o.x - (speedAt(spot, o.x - 0.4) * DUCK) / 2;
  return o.x - 0.9;
}
/** まちがえたあとの1行。なんで落ちたかと、どれだけずれたか */
export function why(s) {
  const o = s.hit;
  if (!o) return '';
  if (o.k === 'gate') return '遮断機がおりているあいだに、入ってしまいました。手前で「とまれ」です。';
  const k = o.k === 'hole' ? 'jump' : 'duck';
  const word = o.k === 'hole' ? '「とんで」' : '「ふせて」';
  const l = s.last[k];
  const want = bestX(s.spot, o);
  const v = speedAt(s.spot, o.x - 0.4);
  const waiting = s.queue.find((q) => q.k === k);
  if (waiting) return `${word}が届くのが、${Math.max(0.1, waiting.at - s.t + (s.x - want) / v).toFixed(1)}秒おそかったようです。`;
  if (!l || l.x < o.x - 3) return `${word}が、届いていませんでした。`;
  const off = (l.x - want) / v;
  return `${word}が、${Math.max(0.1, Math.abs(off)).toFixed(1)}秒${off < 0 ? 'はやかった' : 'おそかった'}ようです。`;
}

/**
 * 上手な人の代わり: おくれなしで見て、いつ何が届けばよいかを決める。jitter 秒ずれても通れるかを、テストが見る。
 * 返すのは、届く時刻のならび。
 */
export function plan(spot, jitter = () => 0) {
  const s = start({ ...spot, delay: 0 });
  const out = [];
  const done = new Set();
  const due = [];
  const put = (k, o, wait = 0) => {
    done.add(o);
    due.push({ k, at: Math.max(0, s.t + wait + jitter()) });
  };
  for (let i = 0; i < 60 * 400 && !s.dead && !s.done; i += 1) {
    for (const o of spot.things) {
      if (done.has(o)) continue;
      const v = speedAt(spot, s.x);
      // やまびこが、ちょうどここでしてくれる
      if (spot.echo && !s.stop && s.queue.some((q) => q.echo && q.k === (o.k === 'hole' ? 'jump' : 'duck') && Math.abs(s.x + v * (q.at - s.t) - bestX(spot, o)) < v * 0.25)) {
        done.add(o);
        continue;
      }
      // ずらす分があるので、0.4秒 前に決める
      if ((o.k === 'hole' || o.k === 'beam') && !s.stop && s.x >= bestX(spot, o) - v * 0.4 && s.x < o.x + 1) put(o.k === 'hole' ? 'jump' : 'duck', o, (bestX(spot, o) - s.x) / v);
      if (o.k === 'gate' && s.x >= o.x - 1.9 && s.x < o.x) {
        const pass = (from) => [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2, 2.2].every((d) => !shut(o, s.t + from + d));
        if (pass(0)) done.add(o);
        else if (!s.stop && !o.held) {
          put('stop', o, 0.4);
          if (spot.echo) continue;
          let w = 1.2;
          while (!pass(w)) w += 0.1;
          due.push({ k: 'stop', at: s.t + w + 0.1 + jitter() });
        }
      }
    }
    due.sort((a, b) => a.at - b.at);
    while (due.length && due[0].at <= s.t) {
      const d = due.shift();
      out.push({ k: d.k, at: s.t, x: s.x });
      hear(s, d.k, s.t);
    }
    step(s);
  }
  return { ok: s.done, out, s };
}

/** ずっと続く中継: つぎの物を足す。rng は 0〜1 */
export function grow(spot, upto, rng) {
  while (spot.end < upto) {
    const far = spot.end;
    const gap = 3.4 + rng() * 2.6 - Math.min(0.9, far / 260);
    const x = far + gap;
    const r = rng();
    const things = spot.things;
    if (far > 40 && r < 0.13) {
      things.push({ k: 'dog', x, w: 9 }, { k: 'hole', x: x + 5.4, w: 1 });
      spot.end = x + 9.4;
    } else if (far > 25 && r < 0.25) {
      things.push({ k: 'mud', x, w: 4 });
      things.push({ k: 'hole', x: x + 5.6, w: 1 });
      spot.end = x + 7;
    } else if (far > 60 && r < 0.36) {
      things.push({ k: 'gate', x, every: 6, open: 3.2, from: rng() * 6 });
      spot.end = x + 1.6;
    } else if (r < 0.66) {
      things.push({ k: 'hole', x, w: far > 80 && rng() < 0.3 ? 1.2 : 1 });
      spot.end = x + 1;
    } else {
      things.push({ k: 'beam', x });
      spot.end = x + 0.4;
    }
  }
  return spot;
}
