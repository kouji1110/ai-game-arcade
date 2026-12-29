/**
 * What stands on the snowy road at the top of the home page, day by day from Christmas to the end of winter (HomeRoad.astro). All faces are in
 * the page and the browser shows the one of its own day in Japan, so that the first of January does not wait for a build.
 */
export interface More {
  to: 'kane' | 'hatsuhinode' | 'ichimai' | 'banzuke' | 'nannin';
  text: string;
}
/** On 1 January the sun has risen everywhere in Japan at 7:32 (Yonaguni). */
export const RISEN = 7 * 60 + 40;
export interface Face {
  id: string;
  from: string;
  to: string;
  chip: string;
  /** What the sheep behind the day's puzzle is doing here: one line, at most 20 letters. */
  line: string;
  /** Added to the address of the tool: `?sugu` sends at once, which on these two days makes a Christmas card. */
  ask?: string;
  /** One more thing that belongs to this very day. */
  more?: More;
  /** What takes the place of `more` from a minute of that day on. */
  then?: More & { at: number };
  snow?: true;
  /** The sky of New Year's morning, with the sun in it, as long as it is day. */
  sunrise?: true;
  /** The cards are all delivered: whoever walks has nothing on the back, and the button goes to where they learnt to walk. */
  empty?: true;
}
const CARD = { line: '歩いてとどくクリスマスカードを出す', ask: '?sugu', snow: true } as const;
const NENGA = '歩いてとどく年賀状を出す';
export const FACES: readonly Face[] = [
  { id: 'eve-xmas', from: '2026-12-24', to: '2026-12-24', chip: 'きょうはクリスマスイブ', ...CARD },
  { id: 'xmas', from: '2026-12-25', to: '2026-12-25', chip: 'メリークリスマス', ...CARD },
  { id: 'nenga', from: '2026-12-26', to: '2026-12-30', chip: '元日まであと{days}日', line: NENGA, more: { to: 'nannin', text: '1人でも8人でも' } },
  { id: 'omisoka', from: '2026-12-31', to: '2026-12-31', chip: 'きょうは大みそか', line: '今夜0時に着く年賀状を出す', more: { to: 'kane', text: '除夜の鐘をつく' } },
  { id: 'ganjitsu', from: '2027-01-01', to: '2027-01-01', chip: 'あけましておめでとう', line: NENGA, more: { to: 'hatsuhinode', text: '初日の出を2回見る' }, then: { at: RISEN, to: 'ichimai', text: '元日の1枚を撮る' }, sunrise: true },
  // The days on which a family sits together: one phone for all of them.
  { id: 'sanganichi', from: '2027-01-02', to: '2027-01-04', chip: 'まだ間に合います', line: NENGA, more: { to: 'banzuke', text: '家族で3番勝負をする' }, sunrise: true },
  { id: 'matsunouchi', from: '2027-01-05', to: '2027-01-07', chip: 'まだ間に合います', line: NENGA, sunrise: true },
  { id: 'fuyu', from: '2027-01-08', to: '2027-02-28', chip: '歩いているのは、らくがきです', line: 'あなたのらくがきも歩かせる', snow: true, empty: true },
];
/** The face of a day in Japan (YYYY-MM-DD), if the road is there at all. */
export const faceOf = (day: string): Face | undefined => FACES.find((f) => day >= f.from && day <= f.to);
/** Which of the two stands there at a minute after midnight. */
export const moreAt = (face: Face, min: number): More | undefined => (face.then && min >= face.then.at ? face.then : face.more);
export const chipOf = (face: Face, day: string): string => face.chip.replace('{days}', String(Math.round((Date.parse('2027-01-01') - Date.parse(day)) / 86_400_000)));
