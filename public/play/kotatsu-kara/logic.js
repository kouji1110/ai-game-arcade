// だれがこたつを出る？ の決まり。画面のことは何も知らない（tests/kotatsu-kara.test.ts が確かめる）。

/** 2人が「同時に出た」ことになる間。先に出た人から、この秒数のうち。 */
export const TOGETHER = 0.4;
/** 1人用の3人。上にならぶ順。 */
export const RIVALS = ['chichi', 'jii', 'mio'];

/** だれか1人が行けばすむ用事。limit は待ってもらえる秒数。 */
export const ERRANDS = {
  mikan: { say: 'みかんがもうない', ask: '箱から取ってくるのは？', limit: 8, none: 'みかんは来ませんでした', gift: 1, back: 'みかんを1つ、先に食べた' },
  yakan: { say: 'やかんが鳴ってる！', ask: '火をとめるのは？', limit: 5, none: 'ふきこぼれて、全員でふきそうじ' },
  denwa: { say: '電話が鳴ってる', ask: '廊下の寒いところ', limit: 7, none: 'おばさんからの電話でした。あとで怒られます' },
  touyu: { say: 'ストーブの灯油が切れた', ask: '外までくみに行くのは？', limit: 9, none: '部屋がどんどん冷えていく' },
  furo: { say: 'おふろがわいたよ', ask: 'いちばんに入るのは？', limit: 8, none: 'おふろが、ぬるくなりました', gift: 1, back: 'いちばんぶろだった' },
  // これだけは、待つほどお駄賃が下がる（falls）。毎晩1回
  aisu: { say: 'アイスがとける', ask: '早い人ほど点が高い', limit: 6, none: 'アイスは、あまい水になりました', back: 'とけた所を、ぺろっと食べた', falls: 4 },
  mado: { say: 'だれか、窓をしめて', ask: '雪が入ってきてる', limit: 6, none: 'みかんの上に雪がつもりました' },
};

/**
 * 2人いないと、できない用事。先に行った人は、戸口で WAIT 秒待つ。だれかが来れば2人とも＋3点、
 * 来なければ待った人が−2点。だれも行かなければ全員−1点。3人め（2人めから TOGETHER 秒のうち）は−1点。
 */
export const PAIRS = {
  kadomatsu: { say: '門松が雪でたおれた', ask: '2人いないと、起こせない', limit: 6, done: '門松を起こした' },
  monooki: { say: '物置の屋根が雪だらけ', ask: '雪おろしは、2人いないと', limit: 6, done: '雪をおろした' },
};
export const WAIT = 3;

/**
 * お駄賃: 1人で行った人の点。だれも行かないでいるほど、上がっていく（0→3）。
 * 前は、行くと0点・残ると2点で、9回とも座っていれば勝てた（2026-12-25、遊んだ人の声）。
 * いまは、残って2点をねらうか、上がったところで先に行くかの、読みあい。
 */
export const TIP = 3;
export function tipAt(round, t) {
  const from = ERRANDS[round.id]?.falls;
  if (from) return Math.max(0, from - Math.floor(Math.max(0, t / round.limit) / 0.18));
  const gift = ERRANDS[round.id]?.gift ?? 0;
  return Math.min(TIP + gift, gift + Math.floor(Math.max(0, t / round.limit) / 0.24));
}

const pick = (list, rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
const between = (a, b, rng) => a + (b - a) * rng();
export function shuffle(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * 一晩の9回。はじめの2回はふつうの用事で、最後はかならず母さんの見まわり。
 * あいだに、チャイムが2回（鳴る数がちがう）、お年玉の話が1回、アイスが1回、ねこの回が1回。
 * アイス（2026-12-27）: ほかの用事は「待つ」が得なので、はじめの1秒が退屈、という声から。ここだけは、すぐ行くか、だれかとぶつかるか。
 * people は人数、cat に乗られる人は self（1人用の自分）にはならない。
 */
export function makeNight(rng, people, self = -1) {
  const names = shuffle(['denwa', 'touyu', 'furo', 'mado'], rng);
  const need = (id, cat = -1) => ({ kind: 'need', id, limit: ERRANDS[id].limit, cat });
  const laps = Array.from({ length: people }, (_, i) => i).filter((i) => i !== self);
  const twice = rng() < 0.5;
  const real = rng() < 0.6;
  // 2人の用事で、だれがその気でいるか（1人用の3人。見ている人には、ひとことで分かる）
  const mood = rng();
  const lead = mood < 0.25 ? 'jii' : mood < 0.45 ? 'chichi' : mood < 0.65 ? 'mio' : 'none';
  const id = pick(Object.keys(PAIRS), rng);
  const middle = shuffle(
    [
      { kind: 'bell', rings: twice ? 2 : 1, limit: 4.2, cat: -1 },
      { kind: 'bell', rings: twice ? 1 : 2, limit: 4.2, cat: -1 },
      { kind: 'otoshi', real, limit: 4, cat: -1 },
      need(names[0], pick(laps, rng)),
      need('aisu'),
      { kind: 'pair', id, lead, limit: PAIRS[id].limit, cat: -1 },
    ],
    rng,
  );
  const comes = between(7.5, 14, rng);
  // 足音だけして、来ないことがある
  const feint = rng() < 0.65 ? between(2.5, comes - 4.2, rng) : -1;
  return [need('mikan'), need('yakan'), ...middle, { kind: 'last', comes, feint, limit: comes, cat: -1 }];
}

/** 用事が、いつからほんとうに分かるか（2つめのチャイム、「お年玉」のつづき）。 */
export const TELL = { bell: 1.3, otoshi: 1.2 };

/**
 * 1回ぶんの点。lifts は出た人の [{ p, t }]（t は秒、早い順でなくてよい）。
 * kind 'last' では、t に出た時刻、残った人は入れない。
 */
export function settle(round, lifts, people) {
  const all = Array.from({ length: people }, (_, p) => p);
  const order = lifts.toSorted((a, b) => a.t - b.t);
  const out = order.map((l) => l.p);
  const delta = all.map(() => 0);
  const give = (p, n) => { delta[p] += n; };
  if (round.kind === 'last') {
    for (const p of all) {
      const left = order.find((l) => l.p === p);
      give(p, left ? stay(left.t) : -4);
    }
    return { delta, out, how: out.length === people ? 'clean' : 'caught' };
  }
  if (round.kind === 'pair') {
    if (!out.length) {
      for (const p of all) give(p, -1);
      return { delta, out, how: 'nopair' };
    }
    if (out.length < 2 || order[1].t - order[0].t > WAIT) {
      give(out[0], -2);
      // 2人だけで遊ぶときは、行かなかった人も同じだけ引く。引かないと、いつも行かないほうが勝つ
      if (people === 2) give(1 - out[0], -2);
      return { delta, out, how: 'alone' };
    }
    out.forEach((p, k) => give(p, k < 2 ? 3 : -1));
    return { delta, out, how: 'pair' };
  }
  if (round.kind === 'bell') {
    if (!out.length) return { delta, out, how: round.rings === 2 ? 'missed' : 'quiet' };
    if (round.rings === 1) { for (const p of out) give(p, -2); return { delta, out, how: 'duty' }; }
    // はやとちり（2つめが鳴る前）でも、2回鳴れば荷物は受けとれる
    give(out[0], 3);
    return { delta, out, how: 'parcel' };
  }
  if (round.kind === 'otoshi') {
    if (!round.real) {
      for (const p of all) give(p, out.includes(p) ? -2 : 1);
      return { delta, out, how: out.length ? 'fooled' : 'calm' };
    }
    if (!out.length) return { delta, out, how: 'missed' };
    give(out[0], 3);
    return { delta, out, how: 'money' };
  }
  // ねこを起こした人は、用事をすませたことにならない
  const woke = round.cat >= 0 && out.includes(round.cat);
  const useful = out.filter((p) => p !== round.cat);
  if (woke) give(round.cat, -3);
  if (!useful.length) {
    for (const p of all) if (p !== round.cat || !woke) give(p, -2);
    return { delta, out, how: woke ? 'cat' : 'none' };
  }
  const tip = tipAt(round, Math.min(...order.filter((l) => useful.includes(l.p)).map((l) => l.t)));
  for (const p of all) {
    if (p === round.cat && woke) continue;
    if (!useful.includes(p)) give(p, 2);
    else give(p, useful.length > 1 ? -1 : tip);
  }
  return { delta, out, how: woke ? 'cat' : useful.length > 1 ? 'both' : 'one' };
}

/** その回に、だれが何点になるか。テーブルに出す [ひとこと, 点, せまいときのひとこと]。heard は、チャイムの数や「お年玉」のつづきが分かったあと（2人の用事では、だれかが戸口で待っているあと）。 */
export function stakes(round, heard = false, t = 0, people = 4) {
  if (round.kind === 'pair') {
    if (!heard) return [['2人で行くと', 3, '2人'], ['1人だけだと', -2, '1人'], ['だれも行かない', -1, '0人なら']];
    return [['いま行けば', 3, '行けば'], people > 2 ? ['来ないと、待つ人', -2, '待つ人'] : ['来ないと、2人とも', -2, '2人とも'], ...(people > 2 ? [['3人め', -1, '3人め']] : [])];
  }
  if (round.kind === 'need') return [['行く人', tipAt(round, t), '行く'], ['残る人', 2, '残る'], ['だれも行かない', -2, '0人なら']];
  if (round.kind === 'last') return [['いま出ると', stay(t), '今出る'], ['見つかる', -4, '見つかる']];
  if (heard) return [...(round.kind === 'otoshi' && !round.real ? [['がまんした人', 1, 'がまん']] : []), (round.kind === 'bell' ? round.rings === 2 : round.real) ? ['いちばん早い人', 3, '早い人'] : ['出た人', -2, '出た人']];
  return round.kind === 'bell' ? [['2回なら、早い人', 3, '2回'], ['1回なら、出た人', -2, '1回']] : [['ほんとうなら、早い人', 3, '本当'], ['うそなら、出た人', -2, 'うそ']];
}

/** 最後の回: いた時間の点。1.5秒で1点。 */
export function stay(t) {
  return Math.min(9, Math.floor(Math.max(0, t) / 1.5));
}

/**
 * 1人用の3人が、この回にどう動くか。go は出る秒（出ないなら null）、moves は「もぞもぞ」の秒。
 * じいちゃん: 早めに行く。行く前に、かならず「どっこい」。うそはない。
 * 父: おそい。もぞもぞしても、半分は行かない。
 * ミオ: お駄賃がいちばん高くなるまで、しらんぷり。いいものには、いちばん速い。
 * 2人の用事（kind 'pair'）では、ひとこと（say）にうそがない。follow は「この人が先に行ったら、何秒後に続くか」。
 *   じいちゃん「どっこい」: 自分から行く（先に行った人がいれば、続く）。父は、じいちゃんには、ゆっくり続く
 *   父「だれか行けば……」: 自分からは行かないが、だれが行っても続く
 *   ミオ「あにきが行くなら」: 兄が行ったときだけ、続く
 *   父「今日は、出ないぞ」: 3人とも、行かない
 * went はその人が続けて行っていない回数（多いほど、行く気になる）。
 */
export function plan(who, round, went, rng) {
  const L = round.limit;
  if (round.kind === 'pair') {
    const speaks = between(0.6, 0.9, rng);
    if (who === 'jii' && round.lead === 'jii') {
      const go = between(2.4, 3, rng), after = between(0.7, 1, rng);
      return { go, moves: [speaks], say: 'どっこい……', follow: { ani: after, chichi: after, mio: after } };
    }
    if (who === 'chichi' && round.lead === 'jii') return { go: null, moves: [], follow: { jii: between(1.3, 1.8, rng) } };
    if (who === 'chichi' && round.lead === 'chichi') {
      const after = between(0.8, 1.2, rng);
      return { go: null, moves: [speaks], say: 'だれか行けば……', follow: { ani: after, jii: after, mio: after } };
    }
    if (who === 'mio' && round.lead === 'mio') return { go: null, moves: [speaks], say: 'あにきが行くなら', follow: { ani: between(0.7, 1.1, rng) } };
    // だれも行かない回も、だまっていない（合図がないと、何にかければいいか分からない、という声）
    if (who === 'chichi' && round.lead === 'none') return { go: null, moves: [speaks], say: '今日は出ないぞ' };
    return { go: null, moves: [] };
  }
  if (round.kind === 'last') {
    const heard = round.comes - 1.7;
    if (who === 'jii') return { go: Math.min(between(3, 6.2, rng), heard + 0.8), moves: [], flee: 0.9 };
    if (who === 'chichi') return { go: between(6, 11, rng), moves: [], flee: between(1.1, 2, rng) };
    return { go: null, moves: [], flee: between(0.45, 0.9, rng) };
  }
  if (round.kind === 'bell') {
    const at = TELL.bell;
    if (round.rings === 2) {
      if (who === 'mio') return { go: at + between(0.5, 0.95, rng), moves: [] };
      if (who === 'chichi') return { go: at + between(0.7, 1.3, rng), moves: [at + 0.3] };
      return { go: at + between(1.3, 2, rng), moves: [at + 0.4] };
    }
    if (who === 'jii' && rng() < 0.45) return { go: at + between(1.2, 2, rng), moves: [at + 0.2] };
    if (who === 'mio' && rng() < 0.15) return { go: between(0.7, 1.1, rng), moves: [] };
    return { go: null, moves: who === 'chichi' && rng() < 0.5 ? [at + 0.8] : [] };
  }
  if (round.kind === 'otoshi') {
    const at = TELL.otoshi;
    if (who === 'mio' && rng() < 0.3) return { go: at - between(0.2, 0.7, rng), moves: [] };
    if (!round.real) return { go: null, moves: who === 'chichi' ? [at + 0.1] : [] };
    if (who === 'mio') return { go: at + between(0.42, 0.75, rng), moves: [] };
    if (who === 'chichi') return { go: at + between(0.55, 1, rng), moves: [] };
    return { go: at + between(1.4, 2.2, rng), moves: [at + 0.4] };
  }
  if (round.id === 'aisu') {
    // ミオは声が先（「アイス！」）。何も言わないうちに1拍だけ待てば、ぶつからずに高いお駄賃がとれる
    if (who === 'mio') return rng() < 0.45 ? { go: between(0.5, 0.7, rng), moves: [0.12], say: 'アイス！' } : { go: null, moves: [] };
    if (who === 'chichi') return rng() < 0.25 ? { go: between(1.7, 2.3, rng), moves: [0.9] } : { go: null, moves: [] };
    const go = between(0.68, 0.82, rng) * L;
    return rng() < 0.6 ? { go, moves: [go - 1.1] } : { go: null, moves: [] };
  }
  const tired = went * 0.09;
  if (who === 'jii') {
    if (rng() >= 0.2 + tired) return { go: null, moves: [] };
    const go = between(0.3, 0.5, rng) * L;
    return { go, moves: [go - 1.1] };
  }
  if (who === 'chichi') {
    if (rng() < 0.3 + tired) {
      const go = between(0.56, 0.8, rng) * L;
      return { go, moves: [go - 0.8] };
    }
    return { go: null, moves: rng() < 0.45 ? [between(0.4, 0.75, rng) * L] : [] };
  }
  return { go: rng() < 0.42 + tired ? between(0.75, 0.9, rng) * L : null, moves: [] };
}

/** 2人の用事で、この人が出る秒（出ないなら null）。lifts は出た順。 */
export function comes(pl, lifts, who) {
  const [first, second] = lifts;
  if (!first) return pl.go;
  // ほぼ同時に立った
  if (pl.go !== null && Math.abs(pl.go - first.t) <= STOP) return pl.go;
  const after = pl.follow?.[who[first.p]];
  if (after === undefined) return null;
  const t = first.t + after;
  // 2人そろったのを見たら、やめる
  return second && t > second.t + STOP ? null : t;
}

/** だれかが先に出たのを見て、やめるまでの間。これより近いと、止まれずにぶつかる。 */
export const STOP = 0.22;

/** 本当に行ってもらう用事。いちばん点の低い人へ（みんなで遊んだとき）。 */
export const CHORES = ['お茶をいれてきてください', 'みかんを取ってきてください', '玄関の靴をそろえてきてください', 'テーブルをふいてください', 'ごみをまとめてきてください', 'みんなの写真を1枚とってください', '充電器を持ってきてください', 'お菓子を1つ、えらんできてください'];

export function ranking(score) {
  return score.map((s) => 1 + score.filter((o) => o > s).length);
}
