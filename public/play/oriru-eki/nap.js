/*
 * 「みんなを起こす」: 全員ねている電車。画面のことは何も知らない。
 * 自分だけが起きていて、寝言・持ちもの・前の日に見た顔から、だれがどこで降りるかを考えて、着く前に起こす。
 * 起こしそこねた人は、1つ先の駅で気づいて、とび出していく。
 * 2日めからは、ねたふりの人もいる（netafuri.js）。起こすと人ちがい。ほうっておけば、自分の駅で降りる。
 */
import { SEATS, STOPS, THINGS, mulberry } from './logic.js';
import { ACT, ACT_LONG, REPLIES, REPLY_AFTER, SELF, pretenders, reasonOf } from './netafuri.js';

export const LAST = 6; // ここまでに降りる人を起こす。中央の人は、自分で起きる
export const NAP_HALT = 4;
const REACH = 3; // 1秒につり革いくつぶん
export const TAP = 0.55; // 起きるまで
export const DEEP = 1.7; // いびきの人
export const SORRY = 2; // 人ちがいのあと、あやまっている時間
const OUT = 0.7; // これより遅いと、ドアがしまる
const SPEAK = 2.6; // 1つの寝言が見えている時間

/** 寝言。駅の名前は言わない */
export const TALK = {
  1: ['大根、まけとくよ', 'サバ、もうないよ', 'いらっしゃい、いらっしゃい', 'トマトが、ころがった', '白菜の箱、そこに', 'ネギが、折れてる', 'カニが、にげた', 'はい、しじみ二つ'],
  2: ['起立……礼', '給食、カレーだ', '消しゴムがない', '先生、トイレ', 'そこ、テストに出る', '宿題は、家です', 'ろうかは走らない', 'まだ2時間めか'],
  3: ['ネジが1本あまった', 'ベルト、止めて', 'あと3ミリ右', '油、さしといて', '機械がおこってる', 'また歯車が落ちた', '部品がたりない', '不良品です、ぼくが'],
  4: ['ちょっと、チクッとします', 'お薬、3日ぶんね', '深く息をすって', 'お見舞いはメロンで', '熱、下がったね', '包帯、まきすぎた', '骨は、くっつきました', 'はい、あーんして'],
  5: ['はんこが、たりません', '前例がありません', '担当がちがいます', '書類をもう1枚', '予算が、つきません', '知事は、るすです', '受付は4時までです', 'ふりがなも書いて'],
  6: ['でかいぞ、引け', 'えさだけ、とられた', 'カモメ、どろぼう', '船が出るぞ', '波が高いな', '網をあげろ', '灯台が、まぶしい', 'いかりを上げろ'],
};
/** どこで降りるか分からない寝言。中央まで行く人 */
export const VAGUE = ['もう食べられない', 'あと5分', 'まくらが、かたい', 'むにゃ……', 'それは、ぼくの毛布', 'ひつじが、多い'];
/** 用事で降りる駅の変わる物。見れば分かる物だけ */
export const ERRANDS = ['kago', 'randoseru', 'helmet', 'hana', 'sao'];

/** はじめの5日間は、いつもの電車の人たち。駅も同じ */
const USUAL = { ichiba: 1, aka: 1, gaku: 2, kid: 2, kouba: 3, sara: 3, obaa: 4, kango: 4, kencho: 5, cello: 5, tsuri: 6, megane: 6 };
const HELD = { ichiba: 'kago', tsuri: 'sao' };
/** その日に起こす人の数（着く駅ごと） */
const PLAN = [
  [1, 1, 1, 1, 1, 1],
  [2, 1, 1, 1, 1, 1],
  [2, 1, 2, 1, 1, 1],
  [2, 2, 1, 2, 1, 1],
  [2, 2, 2, 1, 2, 1],
];
export const NAP_LEG = [10, 9, 8.6, 8.6, 8.2];
export const NEED = PLAN.map((d) => d.reduce((a, b) => a + b));

/** 5日ぶん。seed 0 は、いつもの電車 */
export function makeNaps(seed) {
  const r = mulberry(seed * 40503 + 911);
  const mix = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const ids = seed ? mix(Object.keys(USUAL)) : Object.keys(USUAL);
  const cast = ids.map((id, i) => ({ id, to: seed ? 1 + Math.floor(i / 2) : USUAL[id], has: HELD[id] }));
  // 手に持っている物が、その人の駅とけんかしないように
  if (seed) for (const c of cast) if (c.has && THINGS[c.has] !== c.to) c.has = 'none';
  const met = {};
  let odd = '';
  const fake = pretenders(mulberry(seed * 69069 + 127));
  const days = PLAN.map((plan, d) => {
    const lines = Object.fromEntries(Object.entries(TALK).map(([k, v]) => [k, mix(v)]));
    const vague = mix(VAGUE);
    const riders = plan.flatMap((n, k) => mix(cast.filter((c) => c.to === k + 1)).slice(0, n).map((c) => ({ ...c, usual: c.to })));
    // 3日めから、いつもとちがう物を持った人が1人いて、その用事の駅で降りる
    if (d >= 2) {
      const p = mix(riders.filter((q) => met[q.id] && q.id !== odd && !(q.has && q.has !== 'none')))[0];
      if (p) {
        const has = mix(ERRANDS.filter((h) => THINGS[h] !== p.to))[0];
        Object.assign(p, { has, to: THINGS[has], errand: true });
        odd = p.id;
      }
    }
    for (const p of riders) {
      p.talk = [lines[p.usual].pop(), lines[p.usual].pop()].filter(Boolean);
      // 前に見た人は、寝言を言わない日がある
      p.quiet = !p.errand && d >= 2 && (met[p.id] ?? 0) >= 2 && r() < 0.6;
      if (p.quiet) p.talk = ['すー、すー'];
    }
    for (const p of mix(riders).slice(0, [0, 2, 2, 3, 4][d])) p.deep = true;
    for (const p of riders) met[p.id] = (met[p.id] ?? 0) + 1;
    // ねたふりの人は、きょう起こす用のない人。2つは駅を見せるので、ぼろを見る時間がある
    // いつもの電車の金曜は、席が1つふさがっているので1人
    const saturday = !seed && d === 4;
    const fakes = fake(d, cast.filter((c) => c.to > 1 && !riders.some((p) => p.id === c.id))).slice(0, saturday ? 1 : 2);
    for (const p of fakes) p.talk = [lines[p.usual].pop(), lines[p.usual].pop()].filter(Boolean);
    // ねたふりの人が席をふさいでも、みんな起こせる並びをえらぶ。だめなら、ねたふりは1人
    let n = fakes.length;
    for (let k = 0; ; k++) {
      const plan = seating(d, n);
      if (!n || fair(plan, d)) return plan;
      if (k === 11 && n > 1) [n, k] = [1, -1];
      else if (k === 11) return plan;
    }
    function seating(d, count) {
      const sit = fakes.slice(0, count);
      const early = riders.filter((p) => p.to === 1);
      const later = mix(riders.filter((p) => p.to > 1));
      // はじめにすわっているのは、市場の人と、2駅めの人から1人は
      const second = later.find((p) => p.to === 2);
      // ねたふりが1人なら、どこの人か分からない人の席にすわる。2人なら、いちばん遠い1人があとから乗る
      const room = d ? (saturday ? 4 : Math.min(5, SEATS - sit.length)) : 4;
      const near = [...later.filter((p) => p !== second)];
      const spare = near.slice().sort((a, b) => b.to - a.to).slice(0, near.length - (room - early.length - (second ? 1 : 0)));
      const first = [...early, ...(second ? [second] : []), ...near.filter((p) => !spare.includes(p))];
      const wait = later.filter((p) => !first.includes(p)).sort((a, b) => a.to - b.to);
      const none = Array.from({ length: SEATS - first.length - sit.length }, (_, i) => ({ id: 'new', to: 8, face: i, talk: [vague[i]] }));
      // さいごの朝だけ、いつも本を読んでいる人もねている
      if (saturday) none[0] = { id: 'hon', to: 8, talk: ['ここですよね、降りるの'] };
      const seats = d ? mix([...first, ...none]) : front(mix([...first, ...none]));
      // 2人のときは左と右に分ける（ふきだしがぶつからない）。はじめに自分が立つ前は、あける
      const at = sit.length > 1 ? [mix([0, 1])[0], mix([4, 5])[0]] : [mix([0, 1, 4, 5])[0]];
      sit.forEach((p, i) => seats.splice(at[i], 0, p));
      return { seats, wait };
    }
  });
  return { cast, days };
}
/** 寝言を聞いた（か、いつもの顔の）人を起こしていけば、全員まにあうか */
function fair(plan, d) {
  const s = beginNap(plan, d);
  const all = [...s.seats, ...s.wait].filter((p) => p && !p.pretend && p.to <= LAST).length;
  const heard = new Set();
  while (!s.over) {
    if (!s.aim && s.sorry <= 0) {
      const i = s.seats.findIndex((p) => p?.state === 'zzz' && !p.pretend && p.to === s.leg && heard.has(p));
      if (i >= 0) rouse(s, i);
    }
    stepNap(s, 0.05);
    for (const b of s.talk) if (b && b.t > 1.2) heard.add(b.who); // 読んで分かるまで
  }
  return s.good.length === all;
}
/** 1日めは、はじめに起こす人を、立っている所のとなりに */
function front(list) {
  const i = list.findIndex((p) => p.to === 1);
  [list[i], list[3]] = [list[3], list[i]];
  return list;
}

/** late: きのう寝すごした人の id */
export function beginNap(plan, day, late = []) {
  const wake = (p) => (p ? { ...p, way: 'sleep', state: 'zzz', since: 0, said: -1, talk: late.includes(p.id) && !p.pretend ? [`きのうは寝すごして${STOPS[Math.min(7, p.usual + 1)]}`, ...p.talk] : p.talk } : null);
  const seats = plan.seats.map(wake);
  return {
    nap: true,
    day,
    leg: 1,
    phase: 'ride',
    t: 0,
    long: NAP_LEG[day],
    seats,
    wait: plan.wait.map(wake),
    others: [],
    me: { x: 2, to: 2 },
    aim: false, // 着いたら、起こす
    tap: 0,
    sorry: 0,
    sat: 0,
    seat: -1,
    up: Array(SEATS).fill(false),
    talk: [null, null], // 左半分と右半分で、1人ずつ話す
    turn: [0, 0],
    fakes: seats.filter((p) => p?.pretend),
    good: [],
    missed: [],
    wrong: [],
    over: false,
  };
}
/** その席の人を起こしに行く */
export function rouse(s, i) {
  if (s.over || s.sorry > 0 || i < 0 || i >= SEATS) return false;
  if (s.me.to !== i) s.tap = 0;
  s.me.to = i;
  s.aim = s.seats[i]?.state === 'zzz';
  return true;
}
export const need = (p) => (p.deep ? DEEP : TAP);

export function stepNap(s, dt) {
  const out = [];
  if (s.over) return out;
  const before = s.t;
  s.t += dt;
  const passed = (at) => before < at && s.t >= at;
  s.sorry = Math.max(0, s.sorry - dt);
  const d = s.me.to - s.me.x;
  s.me.x = Math.abs(d) <= REACH * dt ? s.me.to : s.me.x + Math.sign(d) * REACH * dt;
  for (const p of s.seats) if (p) p.since += dt;

  // 肩をたたく
  const i = s.me.to;
  const p = s.seats[i];
  if (s.aim && s.sorry <= 0 && s.me.x === i) {
    if (p?.state !== 'zzz') s.aim = false;
    else {
      s.tap += dt;
      if (s.tap >= need(p)) {
        s.tap = 0;
        s.aim = false;
        if (p.pretend) p.caught = true;
        if (p.to === s.leg && !p.pretend) {
          set(p, 'up');
          s.good.push({ id: p.id, has: p.has, at: p.to, errand: p.errand });
          out.push({ what: 'woke', seat: i, who: p });
        } else {
          set(p, 'huh');
          s.sorry = SORRY;
          p.act = null;
          s.wrong.push({ id: p.id, has: p.has, at: Math.min(7, p.to), pretend: p.pretend });
          out.push({ what: 'wrong', seat: i, who: p });
        }
      }
    }
  }
  s.seats.forEach((q, k) => {
    if (q?.state === 'huh' && q.since > 2.6) set(q, 'zzz');
    // 寝すごした人が、気づく
    if (q?.state === 'zzz' && q.to < s.leg && s.phase === 'ride' && s.t > 2.6) {
      set(q, 'oh');
      out.push({ what: 'oh', seat: k, who: q });
    }
  });
  mumble(s, dt);
  s.seats.forEach((q, k) => q?.pretend && sneak(s, q, k, dt, passed, out));

  if (s.phase === 'ride') {
    if (s.leg > LAST && s.t > (s.seats.some((q) => q && q.to < s.leg) ? 5.4 : 2.6)) {
      s.over = true;
      out.push({ what: 'end' });
    } else if (s.t >= s.long) {
      s.phase = 'halt';
      s.t = 0;
      out.push({ what: 'arrive', at: s.leg });
    }
    return out;
  }
  s.seats.forEach((q, k) => {
    s.up[k] = !!q && (q.state === 'up' || q.state === 'oh');
    if (!s.up[k]) return;
    q.out = (q.out ?? 0) + dt;
    if (q.out < OUT) return;
    s.seats[k] = null;
    s.up[k] = false;
    out.push({ what: 'left', seat: k, who: q });
  });
  if (passed(2.9) || passed(1.9)) {
    s.seats.forEach((q, k) => {
      if (q) return;
      const n = s.wait.findIndex((w) => w.to > s.leg);
      if (n < 0) return;
      const [w] = s.wait.splice(n, 1);
      s.seats[k] = w;
      out.push({ what: 'sit', seat: k, who: w });
    });
  }
  // 起きた人が降りるまでは、ドアをしめない
  if (s.t >= NAP_HALT && !s.up.some(Boolean)) {
    for (const q of s.seats) if (q?.state === 'zzz' && q.to === s.leg) s.missed.push({ id: q.id, has: q.has, at: q.to, errand: q.errand });
    s.up.fill(false);
    s.leg++;
    s.phase = 'ride';
    s.t = 0;
    out.push({ what: 'go' });
  }
  return out;
}
/** ねたふりの人: 決まった時間にぼろを出し、自分の駅では自分で起きる */
function sneak(s, p, seat, dt, passed, out) {
  if (p.state !== 'zzz' && p.state !== 'huh') return;
  if (s.phase === 'halt') {
    if (p.to !== s.leg || s.t < SELF) return;
    p.act = null;
    set(p, 'up');
    out.push({ what: 'self', seat, who: p });
    return;
  }
  if (p.state !== 'zzz') return;
  const half = seat < 3 ? 0 : 1;
  if (p.to >= s.leg && ACT[p.slot].some(passed)) {
    p.act = { t: 0 };
    p.shown++;
    out.push({ what: 'act', seat, who: p, kind: p.kind });
    if (p.kind === 'formal') {
      const { lines } = reasonOf(p.pretend);
      speak(s, half, seat, p, lines[p.shown % lines.length]);
    }
    // 返事をする相手がいなければ、となりの半分のだれかが、先に寝言を言う
    if (p.kind === 'reply' && !s.talk[1 - half]) {
      const other = [0, 1, 2].map((n) => n + (1 - half) * 3).find((n) => s.seats[n]?.state === 'zzz' && !s.seats[n].pretend);
      if (other !== undefined) {
        const q = s.seats[other];
        q.said++;
        speak(s, 1 - half, other, q, q.talk[q.said % q.talk.length]);
      }
    }
    return;
  }
  if (!p.act) return;
  const was = p.act.t;
  p.act.t += dt;
  if (p.kind === 'reply' && was < REPLY_AFTER && p.act.t >= REPLY_AFTER) speak(s, half, seat, p, REPLIES[(p.shown + seat) % REPLIES.length]);
  if (p.act.t > ACT_LONG) p.act = null;
}
function speak(s, half, seat, who, text) {
  who.heard = s.count = (s.count ?? 0) + 1;
  s.talk[half] = { seat, who, t: 0, text };
}
function set(p, state) {
  p.state = state;
  p.since = 0;
}
/** 寝言は、左半分と右半分で1人ずつ、順番に */
function mumble(s, dt) {
  for (const k of [0, 1]) {
    const now = s.talk[k];
    if (now) {
      now.t += dt;
      if (now.t < SPEAK && s.seats[now.seat] === now.who && now.who.state === 'zzz') continue;
      s.talk[k] = null;
      s.turn[k] = -0.3;
    }
    if (s.turn[k] < 0) {
      s.turn[k] = Math.min(0, s.turn[k] + dt);
      continue;
    }
    if (s.leg > LAST) continue;
    const list = [0, 1, 2].map((n) => n + k * 3).filter((n) => s.seats[n]?.state === 'zzz' && s.seats[n].since > 0.5);
    if (!list.length) continue;
    // いちばん長くだまっている人
    const seat = list.reduce((a, b) => ((s.seats[b].heard ?? -1) < (s.seats[a].heard ?? -1) ? b : a));
    const who = s.seats[seat];
    who.said++;
    who.heard = (s.count = (s.count ?? 0) + 1);
    s.talk[k] = { seat, who, t: 0, text: who.talk[who.said % who.talk.length] };
  }
}
/** その日の点: 人ちがいは1点ひく */
export const napPoints = (s) => Math.max(0, s.good.length - s.wrong.length);

/* ---- 計算の上で遊ぶ人（scripts/oriru-sim.mjs とテスト） ----
 * talk: 寝言を読む／things: 物も見る／memory: 前の日の顔も覚えている／watch: ぼろも見る／all: かたはしから起こす */
export function playNap(week, who) {
  const know = {};
  let late = [];
  return week.days.map((plan, d) => {
    const s = beginNap(plan, d, late);
    const heard = new Map();
    const eyes = who === 'memory' || who === 'watch';
    while (!s.over) {
      if (s.sorry <= 0 && !s.aim) {
        const guess = (p) => {
          if (who === 'things' || eyes) if (p.has && ERRANDS.includes(p.has)) return THINGS[p.has];
          if (heard.has(p)) return heard.get(p);
          return eyes ? know[p.id] : undefined;
        };
        const t = s.seats.findIndex((p) => p?.state === 'zzz' && !p.caught && !(who === 'watch' && p.shown) && (who === 'all' ? !heard.has(p) || heard.get(p) === s.leg : guess(p) === s.leg));
        if (t >= 0) rouse(s, t);
      }
      stepNap(s, 0.05);
      // 読んで分かるまで 1.2 秒
      for (const b of s.talk) if (b && b.t > 1.2 && who !== 'all') {
        const k = Object.keys(TALK).find((n) => TALK[n].includes(b.text));
        if (k) heard.set(b.who, Number(k));
        const w = /^きのうは寝すごして(.+)$/.exec(b.text);
        if (w) heard.set(b.who, STOPS.indexOf(w[1]) - 1);
      }
      for (const p of s.seats) if (p?.state === 'huh') heard.set(p, p.to);
    }
    for (const x of [...s.good, ...s.missed]) if (!x.errand) know[x.id] = x.at; // 用事の日の駅は、覚えない
    late = s.missed.filter((x) => !x.errand).map((x) => x.id);
    return { good: s.good.length, wrong: s.wrong.length, missed: s.missed.length, points: napPoints(s) };
  });
}
