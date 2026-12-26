/*
 * 1台で交代（みんなで交代）: 2〜4人が1台を回して、4回を順にはたらく。だれの番か、どこで何が消えたかだけ。画面は index.html。
 * 日の中身は1人のときと同じ（rules.js）。ここは何も変えない。
 */
import { EPISODES, TURN_OF, checkMemo, needsNow } from './logic.js';

export const SIZES = [2, 3, 4];
export const who = (n) => n + '人め';
/** 「2人めの番」 */
export const turnName = (n) => who(n) + TURN_OF;
/** その回をはたらく人（1人めから）。first は、この日いちばんに起きる人（0から）。 */
export const turnOf = (party, shift) => ((party.first + shift - 1) % party.players) + 1;
/** もう一度のときは、次の人から。人の番号は、そのまま。 */
export const nextFirst = (party) => (party.first + 1) % party.players;

/** shift 回目にスマホを渡すとき: 受けとる人、うしろで見ていられる人、まだ見ない人。 */
export function handOver(party, shift) {
  const next = turnOf(party, shift);
  const worked = new Set();
  for (let s = 1; s < shift; s++) worked.add(turnOf(party, s));
  const others = Array.from({ length: party.players }, (_, i) => i + 1).filter((n) => n !== next);
  return { next, behind: others.filter((n) => worked.has(n)), away: others.filter((n) => !worked.has(n)) };
}

/** この3時間に、自分で見聞きしたこと。 */
export function learnedNow(run) {
  const w = run.w;
  const s = run.shift;
  const got = new Set();
  const tokens = (run.did[s - 1] || '').match(/[a-z]\d*/g) || [];
  let written = run.did.slice(0, s - 1).join('').split('w').length - 1; // 前の回までに書いた話の数
  for (const t of tokens) {
    if (t[0] === 'm') {
      const m = run.mails[Number(t.slice(1))];
      if (m?.tag === 'color' && (m.shift >= w.c2Shift) === (s >= w.c2Shift)) got.add('color');
    } else if (t[0] === 'w') {
      for (const q of EPISODES[written++]?.qs ?? []) got.add(q.key);
    } else if (t === 'r') {
      for (const e of run.pub.episodes) for (const q of e.qs) got.add(q.key);
    }
  }
  if (run.knowCode) got.add('code');
  if (s === w.callShift) got.add('notice');
  return got;
}

/**
 * 眠る前に。carried は、前の人のメモで渡ってきたこと。
 * lost は「この人が持っていて、次に要るのに、メモに書けていないこと」だけ。聞いていない人のせいにはしない。
 */
export function passOn(run, lines, carried = []) {
  const have = new Set([...carried, ...learnedNow(run)]);
  const view = { ...run, knowCode: run.knowCode || have.has('code') };
  const needs = needsNow(view);
  const checks = checkMemo(view, lines);
  return {
    lost: checks.filter((c, i) => !c.ok && have.has(needs[i].kind)).map((c) => ({ label: c.label, old: c.old })),
    carried: needs.filter((_, i) => checks[i].ok).map((n) => n.kind),
  };
}

/** 終わりの画面の1行。person が眠る前に書いたメモで、何がなくなったか。 */
export function lostLines(person, lost) {
  const names = (old) => lost.filter((x) => x.old === old).map((x) => x.label).join('と');
  const lines = [];
  if (names(false)) lines.push(names(false) + 'は、' + who(person) + 'のメモで消えました');
  if (names(true)) lines.push(names(true) + 'は、' + who(person) + 'のメモで古いままになりました');
  return lines.length ? lines : [who(person) + 'のメモでは、何も消えませんでした'];
}
