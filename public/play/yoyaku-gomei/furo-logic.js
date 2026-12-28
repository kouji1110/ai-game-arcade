/* ひと風呂の、考えるところ。画面のことは知らない */
/** list から n 人をえらぶ、ぜんぶの組 */
export const sets = (list, n) => (n === 0 ? [[]] : list.flatMap((x, k) => sets(list.slice(k + 1), n - 1).map((r) => [x, ...r])));
/** この組がたぬきだったら、せりふは本当か（null は、どちらでもない言葉） */
export function truths(q, foes) {
  const t = (i) => foes.includes(i);
  const plain = q.says.map(([, , f]) => (f === null ? null : f.length > 1 ? undefined : f(t)));
  return q.says.map(([, , f], k) => (plain[k] !== undefined ? plain[k] : f(t, plain.filter((v) => v === false).length)));
}
/** この組だと、つじつまが合わない人（人なのにうそ・うそしか言えないのに本当・よっているのにうそ）。なければ null */
export function clash(q, foes) {
  const v = truths(q, foes);
  const at = q.says.findIndex(([s], k) => v[k] !== null && (foes.includes(s) ? (q.way === 'lie' ? v[k] : q.way === 'drunk' ? !v[k] : false) : !v[k]));
  if (at >= 0) return { s: q.says[at][0], line: at, foe: foes.includes(q.says[at][0]) };
  return null;
}
export const answers = (q) =>
  (q.n ? sets(q.who, q.n) : q.who.flatMap((_, k) => sets(q.who, k + 1))).filter((foes) => !clash(q, foes));
/** せりふを1つぬいても答えが1つのままなら、その話はいらない */
export const idle = (q) => q.says.flatMap((_, k) => (answers({ ...q, says: q.says.filter((__, j) => j !== k) }).length === 1 ? [k] : []));
