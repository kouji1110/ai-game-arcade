/*
 * きのうの自分が強すぎる: 決まりだけ（画面は出てこない）。
 *
 * 1日は6つの時間。どの時間にも、2人が0〜2枚ずつ、いっぺんに出す。押した数だけ相手の用事がふえ、
 * ことわった数だけふえずにすむ。夜中が終わって用事の少ないほうの勝ち。同じなら、きのうの自分の勝ち。
 * きのうの自分は、考えない。きのう出したカードを、出した時間に、そのまま出す（plan）。
 * だから、きょう勝った出し方が、そのままあしたの相手になる。
 */
export const TIMES = ['朝', '昼前', '昼', '夕方', '夜', '夜中'];
export const TURNS = TIMES.length;
export const HAND = 4;
export const MOST = 2;
export const LIVES = 3;
export const LAST_DAY = 10;
/** 出さなかった1枚につき、あしたの朝にたまる用事。これがないと、わざと何もしないのがいちばん強い */
export const IDLE = 3;
/**
 * 「あしたへ」: 夜か夜中に、1日に1枚だけ、出すかわりにとっておける。あしたの朝の手札に、かならず入る。
 * 昼に勝ちが見えたあとの夜は、余ったカードを捨てるだけだった。あしたの相手（きょう出したカード）はもう見えているので、
 * どの1枚を残すかで、あしたが変わる。出さなかったことにはならないが、きょうは、その分弱い。
 */
export const KEEP_FROM = 4;
export const canKeep = (day, turn, kept) => turn >= KEEP_FROM && !kept && day !== LAST_DAY;
/** 朝の手札と、残りの山。とっておいたカードは、いつもの枚数に足される（もうすてたカードは来ない） */
export function dealt(deck, size, kept, rnd) {
  const all = shuffle(deck, rnd);
  if (!kept || !deck.includes(kept)) return { hand: all.slice(0, size), pile: all.slice(size) };
  all.splice(all.indexOf(kept), 1);
  return { hand: [kept, ...all.slice(0, size)], pile: all.slice(size) };
}

/**
 * kind: push 押す / guard ことわる / clear へらす / odd そのほか。数は n。
 * go(c) は、その時間のようす c を見て、押す・守る・へらす・ふえる数を返す。
 *   c.turn, c.mine / c.theirs（この時間がはじまったときの用事）, c.other（いっしょに出したもう1枚）,
 *   c.foe（相手のカード。なしになったものは入っていない）, c.ghost（きのうの自分が出しているか）
 */
const guards = (c) => c.foe.some((k) => CARDS[k].kind === 'guard');
const pushes = (c) => c.foe.some((k) => CARDS[k].kind === 'push');
export const CARDS = {
  tanomu: { name: 'たのむ', kind: 'push', n: '3', say: '3つ押しつける', go: () => ({ push: 3 }) },
  kotowaru: { name: 'ことわる', kind: 'guard', n: '3', say: '3つまでことわる', go: () => ({ guard: 3 }) },
  kataduke: { name: 'かたづける', kind: 'clear', n: '2', say: '自分の用事を2つへらす', go: () => ({ clear: 2 }) },

  tsuyoku: { name: '強く|たのむ', kind: 'push', n: '5', say: '5つ押しつける', go: () => ({ push: 5 }) },
  kippari: { name: 'きっぱり|ことわる', kind: 'guard', n: '6', say: '6つまでことわる', go: () => ({ guard: 6 }) },
  satto: { name: 'さっと|かたづける', kind: 'clear', n: '4', say: '自分の用事を4つへらす', go: () => ({ clear: 4 }) },

  dosa: { name: 'どさっと|置く', kind: 'push', n: '9', say: '9つ押しつける。相手がことわるカードを出していたら、9つとも自分にもどる', go: (c) => (guards(c) ? { add: 9 } : { push: 9 }) },
  tsuide: { name: 'ついでに', kind: 'push', n: '2〜7', say: '2つ押しつける。もう1枚も押すカードなら、7つ', go: (c) => ({ push: c.other && CARDS[c.other].kind === 'push' ? 7 : 2 }) },
  suki: { name: 'すきを|見て', kind: 'push', n: '2〜7', say: '2つ押しつける。相手がことわるカードを出していなければ、7つ', go: (c) => ({ push: guards(c) ? 2 : 7 }) },
  asaichi: { name: '朝|いちばんで', kind: 'push', n: '2〜8', say: '2つ押しつける。朝と昼前なら、8つ', go: (c) => ({ push: c.turn < 2 ? 8 : 2 }) },
  yonaka: { name: '夜中の|電話', kind: 'push', n: '1〜11', say: '1つ押しつける。夜中なら、11', go: (c) => ({ push: c.turn === TURNS - 1 ? 11 : 1 }) },
  nakitsuku: { name: '泣きつく', kind: 'push', n: '3〜8', say: '3つ押しつける。自分の用事のほうが多ければ、8つ', go: (c) => ({ push: c.mine > c.theirs ? 8 : 3 }) },
  seiron: { name: '正論', kind: 'push', n: '4', say: '4つ押しつける。これは、ことわれない', go: () => ({ pierce: 4 }) },
  isogi: { name: '急ぎ|なんだけど', kind: 'push', n: '7', say: '7つ押しつける。次の時間、自分はことわれない', go: () => ({ push: 7, next: { open: true } }) },
  muri: { name: 'むりを|する', kind: 'push', n: '8', say: '8つ押しつける。自分にも3つふえる', go: () => ({ push: 8, add: 3 }) },
  kashi: { name: '貸しを|つくる', kind: 'odd', n: '×2', say: '自分に2つふえる。次の時間、押す数が2倍', go: () => ({ add: 2, next: { twice: true } }) },

  irusu: { name: '居留守', kind: 'guard', n: '12', say: '12までことわる。この時間は、自分も押せない', go: () => ({ guard: 12, mute: true }) },
  kaesu: { name: 'そのまま|返す', kind: 'guard', n: '4', say: '4つまでことわって、その分を相手に返す。返した分は、ことわれない', go: () => ({ guard: 4, reflect: 4 }) },
  nidone: { name: '二度寝', kind: 'guard', n: '4＋4', say: '4つまでことわる。次の時間も4つ', go: () => ({ guard: 4, next: { guard: 4 } }) },
  mukae: { name: '待って|ました', kind: 'guard', n: '4', say: '4つまでことわる。相手が押すカードを出していなければ、6つ押しつける', go: (c) => (pushes(c) ? { guard: 4 } : { push: 6 }) },

  atode: { name: 'あとでやる', kind: 'clear', n: '6', say: '自分の用事を6つへらす。次の時間に4つもどる。夜中に出すと、もどるのはあしたの朝', go: () => ({ clear: 6, next: { add: 4 } }) },
  oosouji: { name: '大そうじ', kind: 'clear', n: '〜8', say: '自分の用事を半分にする。へらせるのは8つまで', go: (c) => ({ clear: Math.min(8, Math.ceil(c.mine / 2)) }) },

  mane: { name: 'まねを|する', kind: 'odd', n: '？', say: '相手の1枚めと、同じことをする', go: () => ({}) },
  minai: { name: '見なかった|ことに', kind: 'odd', n: '✕', say: '相手が2枚めに出したカードを、なしにする', go: () => ({}) },
osusowake: { name: 'おすそわけ', kind: 'odd', n: '3→', say: '前の時間から持っている用事を3つ、相手に移す。これは、ことわれない', go: (c) => ({ clear: Math.min(3, c.mine), pierce: Math.min(3, c.mine) }) },
  memo: { name: 'メモを|残す', kind: 'odd', n: 'あした', say: '今日は何も起きない。あしたは、手札が1枚多い', go: () => ({ memo: true }) },
  wana: { name: 'あしたへの|わな', kind: 'odd', n: 'あした', say: '今日は1つ押しつけるだけ。あした、これを出したきのうの自分に、8つふえる', go: (c) => (c.ghost ? { add: 8 } : { push: 1 }) },
};
/** カードの上では | で折る。文の中では、つなげて読む */
export const nameOf = (k) => CARDS[k].name.replace('|', '');
export const START = ['tanomu', 'tanomu', 'tanomu', 'tanomu', 'tanomu', 'kotowaru', 'kotowaru', 'kotowaru', 'kotowaru', 'kataduke', 'kataduke', 'kataduke', 'suki', 'nidone'];
export const PRIZES = Object.keys(CARDS).filter((k) => !['tanomu', 'kotowaru', 'kataduke'].includes(k));
/** 1日めの相手: 何もなかった日の自分 */
/** 大みそかの相手: いちばん大きく勝った日の自分。days は { day, margin, plan } の列 */
export const boss = (days) => days.reduce((a, b) => (b.margin > a.margin ? b : a));
export const FIRST_PLAN = [['tanomu'], ['tanomu', 'kotowaru'], ['tanomu', 'tanomu'], ['tanomu'], ['tanomu', 'kotowaru'], ['tanomu', 'tanomu']];

export const fresh = (pile = 0) => ({ pile, open: false, twice: false, guard: 0, add: 0 });

/** 1枚めと2枚めの、本当の中身（なしになったもの・まねをしたものを直す） */
function real(cards, foe) {
  let mine = cards.slice();
  if (foe.includes('minai') && mine.length > 1) mine = [mine[0]];
  return mine;
}
function effect(cards, foe, me, them, turn, ghost) {
  const sum = { push: 0, pierce: 0, guard: 0, reflect: 0, clear: 0, add: 0, mute: false, memo: false, next: fresh() };
  cards.forEach((k, i) => {
    const as = k === 'mane' ? foe[0] : k;
    if (!as || as === 'mane') return;
    const r = CARDS[as].go({ turn, mine: me.pile, theirs: them.pile, other: cards[1 - i], foe, ghost });
    for (const f of ['push', 'pierce', 'guard', 'reflect', 'clear', 'add']) sum[f] += r[f] ?? 0;
    for (const f of ['mute', 'memo']) sum[f] ||= !!r[f];
    if (r.next) {
      sum.next.open ||= !!r.next.open;
      sum.next.twice ||= !!r.next.twice;
      sum.next.guard += r.next.guard ?? 0;
      sum.next.add += r.next.add ?? 0;
    }
  });
  if (me.twice) (sum.push *= 2), (sum.pierce *= 2);
  if (sum.mute) sum.push = sum.pierce = 0;
  sum.guard += me.guard;
  sum.add += me.add;
  if (me.open) sum.guard = sum.reflect = 0;
  return sum;
}
/**
 * 1つの時間。you / foe は fresh() の形、a / b は出したカード。b がきのうの自分。
 * 返すのは、次の時間の2人と、何が起きたか。
 */
export function step(you, foe, a, b, turn) {
  const ra = real(a, b);
  const rb = real(b, a);
  const ea = effect(ra, rb, you, foe, turn, false);
  const eb = effect(rb, ra, foe, you, turn, true);
  const hit = (from, to) => {
    const stopped = Math.min(from.push, to.guard);
    return { got: from.push - stopped + from.pierce, stopped, back: Math.min(stopped, to.reflect) };
  };
  const onFoe = hit(ea, eb);
  const onYou = hit(eb, ea);
  const after = (me, e, got) => Math.max(0, me.pile + got + e.add - e.clear);
  const y = after(you, ea, onYou.got + onFoe.back);
  const f = after(foe, eb, onFoe.got + onYou.back);
  return {
    you: { ...ea.next, pile: y },
    foe: { ...eb.next, pile: f },
    memo: ea.memo,
    did: { you: { ...ea, got: onYou.got, stopped: onYou.stopped, back: onYou.back }, foe: { ...eb, got: onFoe.got, stopped: onFoe.stopped, back: onFoe.back } },
  };
}
export const wins = (you, foe) => you.pile < foe.pile;

/** 朝から、もう持っている用事。年末へ行くほどふえる */
export const morning = (day) => Math.floor(RISE.each * (day - 1) + RISE.per * (day - 1) ** 2);
export const RISE = { each: 1.6, per: 0.2 };

export function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(list, rnd) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/** えらべる枚数。大きく勝つほど多い（かわりに、あしたの相手は強い）。負けた日は3枚 */
export const choices = (margin) => (margin <= 0 ? 3 : margin < 5 ? 2 : margin < 10 ? 3 : 4);
/** もらえるカード。どれも別のカード */
export const offer = (deck, rnd, n = 3) => shuffle(PRIZES.filter((k) => deck.filter((d) => d === k).length < 2), rnd).slice(0, n);
