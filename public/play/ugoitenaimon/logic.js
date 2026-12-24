/*
 * 「だるまさんがころんだ」の、画面のない全部。長さは m、時間は秒。
 *
 * 子どもは、くじでは動かない。1人ずつ「あと何秒で、ふりむくか」を見つもって、止まるのに間に合わないと思う手前で止まる。
 * 見つもりのもとは2つだけ: いまの言う速さ（tempo）と、前に言ったときのリズム（profile）。どちらを信じるかが、子どもの性格（mem）。
 * だから、いつも同じリズムだと、だれもつかまらない。
 */
export const PHRASE = [...'だるまさんがころんだ'];
export const LOOK = 3.2; // ふりむいて見ていられる時間
export const TURN = 0.24; // 「だ」から、目に入るまで
export const TIP = 0.35; // 片足の子が、足を出す前に ぐらっと している秒
export const TOUCH = 1; // ここまで来たら、せなかにタッチ
export const CREEP = 0.05; // これより速ければ「うごいている」
export const FASTEST = 0.15; // どんなに早口でも、1文字にかかる時間
const N = PHRASE.length;

/**
 * mem: 前のリズムを信じる割合（のこりは、いまの速さ）。margin: 用心して早めに止まる秒。
 * stop: 走っていて、止まるまでの秒。react: 「だ」を聞いてから止まりはじめるまで。tall: 背（m）。
 * sway: 止まったあとも、ゆれているものがある秒。count: リズムがばらばらな鬼には、うんと用心する。
 */
export const KIDS = {
  gen: { name: 'ゲン', tall: 1.32, top: 1.05, stop: 0.34, react: 0.12, margin: 0.04, mem: 0.15, note: 'いまの 速さだけで、走る' },
  non: { name: 'ノンちゃん', tall: 0.98, top: 0.7, stop: 0.62, react: 0.2, margin: 0.3, mem: 0.4, wobbly: true, note: '小さい。ぴたっと 止まれない' },
  mio: { name: 'ミオ', tall: 1.36, top: 0.85, stop: 0.26, react: 0.12, margin: 0.2, mem: 1, note: 'まえの リズムを、おぼえている' },
  tama: { name: 'タマキ', tall: 1.24, top: 0.9, stop: 0.2, react: 0.1, margin: 0.12, mem: 0.5, sway: 1.1, note: 'ぴたっと 止まる。でも、風船が' },
  futago: { name: 'ふたご', tall: 1.16, top: 0.8, stop: 0.42, react: 0.18, margin: 0.22, mem: 0.6, two: true, note: 'マフラーが 1本しか ない' },
  haka: { name: 'ハカセ', tall: 1.3, top: 0.8, stop: 0.24, react: 0.12, margin: 0.1, mem: 0.75, count: true, note: 'リズムが ばらばらだと、用心する' },
  bucho: { name: '部長', tall: 0.34, top: 0.33, stop: 0, react: 0, margin: 0, mem: 0, kame: true, note: 'うごいた ところを、だれも 見ていない' },
};

/** chants: 日がしずむまでに言える回数。goal: 帰る前につかまえたい人数。from: はじめの遠さ。 */
export const EVENINGS = [
  { name: '月曜の 夕方', kids: ['gen', 'non'], goal: 2, chants: 8, from: 11, seed: 3, usual: 0.42 },
  { name: '火曜の 夕方', kids: ['mio', 'gen', 'non'], goal: 3, chants: 9, from: 13, seed: 8 },
  { name: '水曜の 夕方', kids: ['tama', 'mio', 'haka'], goal: 2, chants: 9, from: 13, seed: 12 },
  { name: '木曜の 夕方', kids: ['futago', 'gen', 'haka', 'non'], goal: 3, chants: 9, from: 13, seed: 21 },
  { name: '金曜の 夕方', kids: ['mio', 'futago', 'tama', 'haka', 'gen', 'non'], goal: 4, chants: 10, from: 14, seed: 5 },
  { name: '土曜の 夕方', kids: ['mio', 'bucho', 'tama', 'gen', 'futago'], goal: 3, chants: 9, from: 13, seed: 34 },
];

export function lottery(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** 何回でも遊べる夕方。 */
export function anyEvening(seed) {
  const r = lottery(seed * 7919 + 1);
  const pool = ['gen', 'non', 'mio', 'tama', 'futago', 'haka'];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const n = 4 + Math.floor(r() * 2);
  const kids = pool.slice(0, n);
  if (r() < 0.4) kids.splice(Math.floor(r() * n), 0, 'bucho');
  return { name: 'べつの 夕方', kids, goal: n - 1, chants: 9, from: 12.5, seed };
}

const USUAL = 0.16; // はじめて聞く鬼が、1文字にかけそうな時間
export function open(ev) {
  const r = lottery(ev.seed);
  // 鬼のま後ろは、鬼の影にかくれて見えないので、だれも立たせない
  const n = ev.kids.length + (ev.kids.length % 2);
  const lanes = Array.from({ length: n }, (_, i) => (i < n / 2 ? i - n / 2 : i - n / 2 + 1) / (n / 2));
  if (n > ev.kids.length) lanes.splice(Math.floor(r() * n), 1);
  return {
    ev,
    t: 0,
    chant: 1,
    said: 0,
    since: 0,
    began: 0, // 1文字めを言った時
    beats: [], // この回の、文字と文字のあいだ
    profile: Array.from({ length: N }, () => ev.usual ?? USUAL),
    spread: 0,
    phase: 'wall', // wall → turn → look → wall … → over
    pt: 0,
    over: '', // touch / dusk / all
    toucher: null,
    log: [], // 1回ごとの { beats, caught, wrong }
    kids: ev.kids.map((id, i) => ({
      ...KIDS[id],
      id,
      lane: lanes[i] * (n > 2 ? 1 : 0.55),
      d: ev.from + (r() - 0.5) * 1.2,
      v: 0,
      step: r() * 6, // 足の運び（ラジアン）
      scare: 0,
      out: false,
      moved: false,
      swayAt: 0, // 見られてから、ゆれている秒
      tipAt: 0, // 片足で止まってしまい、たえきれなくなる時刻
      stopAt: 0, // 何文字めで、止まったか
      belief: null, // 「だ」の直前に、あと何秒あると思っていたか
      stirred: '', // この回、何がうごいたか（body / tip / balloon）
      freshAt: -9,
      hops: 0,
    })),
  };
}
export const left = (g) => g.kids.filter((k) => !k.out);
export const caughtOf = (g) => g.kids.filter((k) => k.out);
/** 日のしずみぐあい（0〜1）。 */
export const duskOf = (g) => (g.chant - 1) / g.ev.chants;
export const liftOf = (k) => Math.abs(Math.sin(k.step));

/** その子の見つもり: あと何秒で、ふりむく？ */
export function guess(g, k) {
  if (!g.said) return 9;
  const recent = g.beats.slice(-3);
  const usual = g.profile.reduce((a, b) => a + b, 0) / N;
  const tempo = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : usual;
  let rem = 0;
  for (let i = g.said; i < N; i++) {
    const one = k.mem * g.profile[i] + (1 - k.mem) * tempo;
    rem += i === g.said ? Math.max(0.05, one - g.since) : one;
  }
  return rem;
}
const careOf = (g, k) => k.margin + k.scare + (k.count ? g.spread * 1.5 : 0);

/** 1文字言う。10文字めで、ふりむく。 */
export function say(g) {
  if (g.phase !== 'wall' || g.over || (g.said && g.since < FASTEST - 0.001)) return false;
  if (g.said === 0) for (const k of g.kids) Object.assign(k, { stopAt: 0, belief: null, stirred: '' });
  // 「だ」が来る直前に、その子が考えていたこと（おわったあと、thought() が言う）
  if (g.said === N - 1) for (const k of left(g)) k.belief = { left: guess(g, k), going: k.v > CREEP && runs(g, k) };
  if (g.said) g.beats.push(g.since);
  else g.began = g.pt;
  g.said++;
  g.since = 0;
  if (g.said === N) {
    g.phase = 'turn';
    g.pt = 0;
    g.log.push({ beats: [...g.beats], caught: [], wrong: [] });
  }
  return true;
}

const runs = (g, k) => guess(g, k) > careOf(g, k) + k.stop * (k.v / k.top) + 0.08;
const slow = (k, dt) => Math.max(0, k.v - (k.top / k.stop) * dt);
export function tick(g, dt) {
  if (g.over) return;
  g.t += dt;
  g.pt += dt;
  g.since += dt;
  if (g.phase === 'wall') {
    for (const k of left(g)) {
      if (k.kame) {
        if (g.said) k.d -= k.top * dt;
      } else if (g.said && g.pt - g.began > k.react + 0.2 && runs(g, k)) {
        k.v = Math.min(k.top, k.v + k.top * 4.5 * dt);
        k.freshAt = -9;
        k.stopAt = 0;
      } else if (k.v) {
        k.v = slow(k, dt);
        if (!k.v) {
          k.freshAt = g.t;
          k.stopAt = g.said;
        }
      }
      walk(k, dt);
      if (k.d <= TOUCH) {
        g.over = 'touch';
        g.toucher = k;
        g.log.push({ beats: [...g.beats], caught: [], wrong: [], cut: true });
        return;
      }
    }
  } else {
    for (const k of left(g)) {
      if (k.kame) continue;
      if (k.v && (g.phase === 'look' || g.pt > k.react)) {
        k.v = slow(k, dt);
        if (!k.v) k.freshAt = g.t;
      }
      walk(k, dt);
      k.d = Math.max(TOUCH + 0.05, k.d);
      if (g.phase === 'look') {
        if (k.v > CREEP) k.moved = true;
        // ぐらっと かたむきはじめたら、もう うごいている
        if (k.tipAt && g.pt >= k.tipAt - TIP) {
          k.moved = true;
          k.stirred = 'tip';
        }
        if (k.tipAt && g.pt >= k.tipAt) {
          // 片足でこらえていたのが、とんとん、と出る
          k.tipAt = 0;
          k.moved = true;
          k.hops = 0.45;
          k.swayAt = g.pt + 0.7;
        }
        if (k.hops > 0) {
          k.hops -= dt;
          k.step += dt * 9;
        }
      }
    }
    if (g.phase === 'turn' && g.pt >= TURN) {
      g.phase = 'look';
      g.pt = 0;
      for (const k of left(g)) if (!k.kame) seen(g, k);
    } else if (g.phase === 'look' && g.pt >= LOOK) face(g);
  }
}
function walk(k, dt) {
  k.d -= k.v * dt;
  k.step += (k.v / (k.tall * 0.42)) * dt * Math.PI;
}
/** 目に入った、そのとき。 */
function seen(g, k) {
  k.moved = k.v > CREEP;
  k.swayAt = k.moved ? 0.35 + (k.v / k.top) * 0.5 : 0;
  k.stirred = k.moved ? 'body' : '';
  const late = g.t - k.freshAt < 0.3;
  if (k.sway && (k.moved || late)) {
    // からだは止まっていても、風船は止まらない
    k.stirred ||= 'balloon';
    k.moved = true;
    k.swayAt = k.sway;
  }
  k.tipAt = !k.moved && liftOf(k) > (k.wobbly ? 0.35 : 0.8) && g.t - k.freshAt < (k.wobbly ? 0.6 : 0.4) ? 0.9 + liftOf(k) * 1.1 : 0;
}

/** 「うごいた！」と指す。当たりなら true、うごいていない子なら false（そして、おわびに3歩）。 */
export function point(g, id) {
  if (g.phase !== 'look' || g.over) return null;
  const k = g.kids.find((q) => q.id === id && !q.out);
  if (!k) return null;
  const now = g.log[g.log.length - 1];
  if (k.kame) return false;
  if (k.moved) {
    k.out = true;
    k.v = 0;
    now.caught.push(k.id);
    for (const q of left(g)) q.scare = Math.min(0.24, q.scare + 0.05);
    if (left(g).every((q) => q.kame)) g.over = 'all';
    return true;
  }
  now.wrong.push(k.id);
  k.d = Math.max(TOUCH + 0.05, k.d - 1.6);
  k.step += Math.PI * 3;
  k.tipAt = 0;
  return false;
}

/** 壁のほうへ、むきなおる。子どもは、いまのリズムをおぼえる。 */
export function face(g) {
  if (g.phase !== 'look' || g.over) return;
  const mean = g.beats.reduce((a, b) => a + b, 0) / g.beats.length;
  g.spread = Math.min(0.4, Math.sqrt(g.beats.reduce((a, b) => a + (b - mean) ** 2, 0) / g.beats.length));
  // 1文字めの前には間がない。0番は、つぎの1文字の間と同じとみなす
  const heard = [g.beats[0], ...g.beats];
  g.profile = g.profile.map((p, i) => p * 0.25 + Math.min(1.2, heard[i]) * 0.75);
  if (g.chant >= g.ev.chants) {
    g.over = 'dusk';
    return;
  }
  g.chant++;
  g.said = 0;
  g.since = 0;
  g.beats = [];
  g.phase = 'wall';
  g.pt = 0;
  for (const k of g.kids) {
    k.v = 0;
    k.moved = false;
    k.swayAt = k.tipAt = k.hops = 0;
  }
}
/**
 * ふりむいたあとに返す1行。その回に、子どもが本当に考えていたこと・していたことだけを言う。
 * うごいたのに指されなかった子 → つかまった子 → だれもうごかなければ、いちばん早く止まった子。
 */
export function thought(g) {
  const all = g.kids.filter((k) => !k.kame);
  const k = all.find((q) => !q.out && q.stirred) ?? all.find((q) => g.log.at(-1)?.caught.includes(q.id));
  if (k) {
    if (k.stirred === 'tip') return `${k.name}は、片足で 止まって、ぐらっと した`;
    if (k.stirred === 'balloon') return `${k.name}は 止まった。でも、風船は ゆれていた`;
    if (k.belief?.going) return `${k.name}「まだ ${k.belief.left.toFixed(1)}秒 ある」と 思って、走ってた`;
    return `${k.name}は、止まりかけて、まにあわなかった`;
  }
  const early = all.filter((q) => !q.out && q.stopAt).sort((a, b) => a.stopAt - b.stopAt)[0];
  return early ? `${early.name}は「${PHRASE[early.stopAt - 1]}」で、もう 止まってた` : '';
}
export const won = (g) => g.over !== 'touch' && caughtOf(g).length >= g.ev.goal;
