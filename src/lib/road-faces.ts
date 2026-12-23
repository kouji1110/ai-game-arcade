/**
 * What stands on the snowy road at the top of the home page, day by day around New Year (HomeRoad.astro). All faces are in
 * the page and the browser shows the one of its own day in Japan, so that the first of January does not wait for a build.
 */
export interface Face {
  id: string;
  from: string;
  to: string;
  chip: string;
  /** Two lines, as large as they go. */
  head: readonly [string, string];
  say: readonly string[];
  go: string;
  /** Added to the address of the tool: `?sugu` sends at once, which on these two days makes a Christmas card. */
  ask?: string;
  /** One more thing that belongs to this very day. */
  more?: { to: 'kane' | 'hatsuhinode'; text: string };
  snow?: true;
  /** The sky of New Year's morning, with the sun in it, as long as it is day. */
  sunrise?: true;
}
const CARD = { head: ['歩いてとどく', 'クリスマスカード'], say: ['羊をかくと、本当に歩いてとどけます。', '元日の0時に着く、年賀状にもできます。'], go: '1通、出してみる', ask: '?sugu', snow: true } as const;
export const FACES: readonly Face[] = [
  { id: 'eve-xmas', from: '2026-12-24', to: '2026-12-24', chip: 'きょうは、クリスマスイブ', ...CARD },
  { id: 'xmas', from: '2026-12-25', to: '2026-12-25', chip: 'メリークリスマス', ...CARD },
  { id: 'nenga', from: '2026-12-26', to: '2026-12-30', chip: '元日まで、あと{days}日', head: ['歩いてとどく', '年賀状'], say: ['羊をかくと、本当に歩いて、', '元日の0時にとどけます。'], go: '1通、出してみる' },
  { id: 'omisoka', from: '2026-12-31', to: '2026-12-31', chip: 'きょうは、大みそか', head: ['今夜0時に着く', '年賀状'], say: ['いまから出しても、間に合います。', '羊が、夜どおし歩きます。'], go: '1通、出してみる', more: { to: 'kane', text: '除夜の鐘を、みんなで108回つく' } },
  { id: 'ganjitsu', from: '2027-01-01', to: '2027-01-01', chip: '2027年1月1日', head: ['あけまして', 'おめでとう'], say: ['年賀状が、歩いて着くころです。', '返事は、同じ羊にもたせて帰せます。'], go: '年賀状を出す', more: { to: 'hatsuhinode', text: '初日の出を、2回見る' }, sunrise: true },
  { id: 'matsunouchi', from: '2027-01-02', to: '2027-01-07', chip: 'まだ、間に合います', head: ['歩いてとどく', '年賀状'], say: ['羊をかくと、本当に歩いて、', 'あしたの朝7時にとどけます。'], go: '1通、出してみる', sunrise: true },
];
/** The face of a day in Japan (YYYY-MM-DD), if the road is there at all. */
export const faceOf = (day: string): Face | undefined => FACES.find((f) => day >= f.from && day <= f.to);
export const chipOf = (face: Face, day: string): string => face.chip.replace('{days}', String(Math.round((Date.parse('2027-01-01') - Date.parse(day)) / 86_400_000)));
