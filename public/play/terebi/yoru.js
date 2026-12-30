/* みんなで見る6晩（画面のないところ）: 前の番組の言葉が1つ、つぎの番組にのこる */
export const CH = ['ryouri', 'tenki', 'news', 'taisou', 'jidai'];
/** 番組が、つぎの番組にのこす言葉 */
export const LEAVES = { ryouri: '三分', tenki: 'あした', news: 'くわしく', taisou: 'もう一回', jidai: '斬る' };
/** 放送のしかた。前の番組がなければ、ふつうの放送 */
export const airing = (prev, show) => (prev ? `${prev}>${show}` : show);
export const AIRINGS = CH.flatMap((s) => [s, ...CH.filter((p) => p !== s).map((p) => `${p}>${s}`)]);
/** だれが、何を見たいか。ok のどれかで放送されれば、かなう */
export const WISHES = {
  futon: { who: 'haha', ok: ['jidai>tenki', 'ryouri>tenki', 'news>tenki'] },
  hatsu: { who: 'haha', ok: ['jidai>tenki', 'ryouri>tenki', 'news>tenki'] },
  ninjin: { who: 'imouto', ok: ['jidai>ryouri', 'tenki>ryouri'] },
  oomori: { who: 'chichi', ok: ['taisou>ryouri'] },
  tasukete: { who: 'imouto', ok: ['ryouri>jidai', 'tenki>jidai', 'news>jidai'] },
  namae: { who: 'baa', ok: ['news>jidai'] },
  zenbu: { who: 'baa', ok: ['news', 'taisou>news'] },
  hayaku: { who: 'imouto', ok: ['ryouri>news', 'jidai>news'] },
  megane: { who: 'baa', ok: ['tenki>news'] },
  suwaru: { who: 'baa', ok: ['tenki>taisou'] },
  tonari: { who: 'chichi', ok: ['jidai>taisou'] },
  yuki: { who: 'imouto', ok: ['taisou>tenki'] },
  nidome: { who: 'chichi', ok: ['taisou>jidai'] },
  undou: { who: 'haha', ok: ['taisou', 'ryouri>taisou'] },
};
/** off: 消すボタンが1回きく。again: 体操のすぐあとは、もう見た番組も見られる */
export const NIGHTS = [
  { day: 26, ch: ['tenki', 'jidai'], wishes: ['futon'] },
  { day: 27, ch: ['ryouri', 'news', 'jidai'], wishes: ['hayaku', 'namae'] },
  { day: 28, ch: ['tenki', 'news', 'taisou', 'jidai'], wishes: ['hayaku', 'suwaru', 'nidome'] },
  { day: 29, ch: CH, wishes: ['zenbu', 'undou', 'oomori', 'tasukete'], off: true },
  { day: 30, ch: CH, wishes: ['megane', 'ninjin', 'undou', 'oomori'], off: true, again: true },
  { day: 31, ch: CH, wishes: ['hatsu', 'zenbu', 'yuki', 'tonari'], off: true, again: true },
];
export const start = (n) => ({ n, prev: null, seen: [], log: [], off: NIGHTS[n].off ? 1 : 0, done: [] });
export const canSee = (s, show) => {
  const night = NIGHTS[s.n];
  return night.ch.includes(show) && show !== s.prev && (!s.seen.includes(show) || Boolean(night.again && s.prev === 'taisou'));
};
export const canOff = (s) => s.off > 0 && s.prev !== null;
/** 番組を1つ見る。いま、かなった願いを返す */
export function see(s, show) {
  const air = airing(s.prev, show);
  const met = NIGHTS[s.n].wishes.filter((w) => !s.done.includes(w) && WISHES[w].ok.includes(air));
  s.done.push(...met);
  if (!s.seen.includes(show)) s.seen.push(show);
  s.log.push(air);
  s.prev = show;
  return { air, met };
}
export function turnOff(s) {
  s.off -= 1;
  s.prev = null;
}
export const allMet = (s) => s.done.length === NIGHTS[s.n].wishes.length;
const copy = (s) => ({ ...s, seen: [...s.seen], log: [...s.log], done: [...s.done] });
const moves = (s) => [...NIGHTS[s.n].ch.filter((c) => canSee(s, c)), ...(canOff(s) ? ['off'] : [])];
export function step(s, m) {
  const t = copy(s);
  if (m === 'off') turnOff(t);
  else see(t, m);
  return t;
}
/** ここから、まだぜんぶかなえられるか */
export const alive = (s) => allMet(s) || moves(s).some((m) => alive(step(s, m)));
export const over = (s) => allMet(s) || !NIGHTS[s.n].ch.some((c) => canSee(s, c));
/** いちばん短い見かた（手がかりとテスト用） */
export function solve(s) {
  let line = [[s, []]];
  while (line.length) {
    const won = line.find(([t]) => allMet(t));
    if (won) return won[1];
    line = line.flatMap(([t, way]) => moves(t).map((m) => [step(t, m), [...way, m]]));
  }
  return null;
}
