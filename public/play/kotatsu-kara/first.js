/*
 * はじめて1人で遊ぶ人へ。決まりを先に読ませず、さいしょの2つの用事で、やってみて分かるようにする。画面のことは何も知らない。
 *   1つめ みかん: 3人とも動かない。自分が行けば「残った人に＋2点」（行った人のお駄賃は、待つほど上がる）、だれも行かなければ「全員−2点」
 *   2つめ やかん: じいちゃんが「どっこい」と言ってから行く。待てば、残った人の点が入る
 * 3つめからは、いつもの夜。1回だけ（kotatsu-kara:solo）。
 */
export const LESSONS = 2;

/** 相手の3人（父・じいちゃん・ミオ）の動き。logic.js の plan のかわり */
export function planned(who, idx) {
  if (idx === 0) return { go: null, moves: who === 'chichi' ? [4.4] : [] };
  return who === 'jii' ? { go: 3.4, moves: [2.1] } : { go: null, moves: [] };
}

const SAY = {
  touch: { put: 'ここに、指を置いたまま', slip: 'はなさないで、置いたまま', lift: '指をはなすと、取りに行く', back: 'また、指を置いたまま' },
  mouse: { put: 'ここを、押したまま', slip: 'はなさないで、押したまま', lift: 'はなすと、取りに行く', back: 'また、押したまま' },
  key: { put: 'スペースを、押したまま', slip: 'はなさないで、押したまま', lift: 'はなすと、取りに行く', back: 'また、スペースを押したまま' },
};

/** いま言う1行。{ text, seat（だれのそばに出すか）, hand: 'hold' | 'lift' } */
export function hint(S, by) {
  const say = SAY[by];
  const hand = (kind) => (by === 'key' ? undefined : kind);
  const back = S.phase === 'out' && !S.done && S.at > 1.7;
  if ((S.phase === 'wait' || back) && !S.down[0]) {
    if (S.idx === 0 && !back) return { text: S.slipped ? say.slip : say.put, seat: 0, hand: hand('hold') };
    return S.hist.at(-1) === 'none' ? null : { text: say.back, seat: 0, hand: hand('hold') };
  }
  if (S.phase !== 'call') return null;
  if (S.idx === 0) return S.at > 1 && S.down[0] ? { text: say.lift, seat: 0, hand: hand('lift') } : null;
  const jii = S.who.indexOf('jii');
  return S.idx === 1 && !S.lifts.length && S.at > S.plans[jii].moves[0] ? { text: 'じいちゃんが、行きそう', seat: jii } : null;
}
