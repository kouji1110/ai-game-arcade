// Flat things may go on over the wall (an arm, a floor, a shelf, a curtain rod). What is made of many small ones may not: the snow,
// the queue of cars, the quilt and the rain turned into stripes that looked like a picture that failed to load (2026-12-26).
// How each poster hangs on a wide screen (templates/title.css). Chosen by eye, one by one: change a line, then
// `node scripts/hang-poster.mjs <slug>` and look at 1440×759. A game that is not named here hangs on the left, on a flat wall.
//   at      'left' | 'right' | 'middle': where the poster hangs. An arm that comes in from the left wants the wall on its left.
//   walls   true: the colours at the poster's two long edges go on over the wall. A number: only below that % of its height.
//   letters true: the line beside it is set in the poster's own letters (only when that font has all of them)
//   top     where the line begins, up where the lowest button ends (% of the height), out of the way of what goes on over the wall
//   ink     the colour of the line, row that of the small buttons, when the wall there is not the colour of the sheet
//   sheet   [colour of the wall, ink on it], when the one that scripts/hang-poster.mjs works out is not the right one; btn: its other buttons
//   wide    true: the picture itself goes on to both sides (wide.avif, scripts/game-posters.mjs), for a poster whose edge cut
//           something in two. Not together with walls or with 'middle'. Keep what lies under the words and the buttons calm:
//           a wall full of shoe boxes behind them (gesokuban) was tried and lost to the plain one.
/** How far a wide picture goes on beside its poster, in px of a sheet of 600x800: on the side of the words, and on the other.
 *  Measured for windows from 1000×600 to 2560×1000; what lies further out has the colour of the sheet. templates/title.css has the same numbers. */
export const WIDE = [1220, 480];
export const HANGS = {
  'ato-go-miri': { at: 'middle', letters: true },
  atodashi: { at: 'right', letters: true },
  'cake-wa-buji': { at: 'middle', letters: true },
  daiya: { walls: true },
  'ore-nara-mahjong': { letters: true, wide: true },
  'ore-nara': { at: 'right', letters: true, walls: 88 },
  'ore-kantoku': { at: 'right', letters: true, wide: true },
  'engawa-ohajiki': { at: 'right', walls: true },
  fukuwarai: { at: 'middle', letters: true },
  'futon-made': { at: 'right', letters: true, wide: true },
  'ganjitsu-ichimai': { walls: true, top: 24 },
  'genba-no-mori': { at: 'left', letters: true, wide: true, sheet: ['#db3127', '#ffffff'] },
  gesokuban: { at: 'right' },
  'makura-nage': { at: 'right', letters: true },
  'hitori-osouji': { at: 'middle' },
  'hiza-neko': { at: 'middle', walls: true, up: 18 },
  ichihaime: { at: 'right', letters: true },
  'ippo-juunen': { at: 'right', walls: 88, up: 14, letters: true },
  'jubako-zume': { at: 'middle' },
  'jutai-wo-kesu': { wide: true },
  kagefumi: { walls: true, letters: true, row: '#ffffff' },
  kairanban: { at: 'right' },
  kaiyaku: { at: 'middle', walls: true, up: 40, sheet: ['#fff3e3', '#0f1014'], btn: '#f6dfc3' },
  'kami-no-kaze': { at: 'middle', walls: true, top: 31, up: 14 },
  'ki-no-tonari': { at: 'right', walls: true, ink: '#0f1014' },
  'kinou-no-jibun': { at: 'middle', walls: true, up: 22, ink: '#ffffff' },
  'kono-ashi': { walls: true, letters: true },
  'kotatsu-kara': { walls: true, letters: true },
  'kotei-yukigassen': { at: 'right', wide: true, sheet: ['#1b3aa8', '#ffffff'] },
  'maigo-kakari': { at: 'right', letters: true },
  'mochi-wo-kaesu': { at: 'right', walls: true, letters: true, up: 14 },
  'mofu-no-toriai': { at: 'middle', walls: true, top: 18 },
  'monkiri-gata': { at: 'middle', letters: true },
  'muzai-no-houga': { at: 'right' },
  norimaki: { at: 'right', letters: true },
  'oriru-eki': { letters: true },
  hatsuyume: { at: 'right', wide: true, letters: true },
  'otta-dake': { walls: false, letters: true },
  oyayubi: { letters: true, wide: true, sheet: ['#f5ead0', '#0f1014'] },
  oshiire: { at: 'right', walls: true, top: 24, up: 8, ink: '#1f2a66', sheet: ['#1c2a6b', '#ffffff'] },
  'pinto-ga-au-to': { at: 'right', walls: true, letters: true },
  'poi-ichimai': { walls: true, top: 30, up: 6, sheet: ['#29a4da', '#0f1014'] },
  'santa-no-shitami': { at: 'right', letters: true, wide: true },
  sawaranaide: { at: 'right', letters: true, wide: true, sheet: ['#c9432e', '#ffffff'] },
  sekigae: { walls: true, up: 9 },
  'mou-nai-mise': { at: 'right', letters: true, wide: true, sheet: ['#c3cccd', '#0f1014'] },
  tomarenai: { at: 'left', letters: true, sheet: ['#1f3264', '#ffffff'] },
  terebi: { at: 'right', letters: true, wide: true, sheet: ['#f4dcae', '#0f1014'] },
  'super-sniper': { at: 'right', letters: true, wide: true, sheet: ['#f2b233', '#0f1014'] },
  'sekken-suberi': { wide: true, top: 22, up: 11 },
  'self-timer': { at: 'right', letters: true, wide: true },
  'shikisha-kame': { at: 'middle', walls: true, letters: true },
  shiritori: { letters: true },
  'sonna-koto': { at: 'middle' },
  sumimasen: { at: 'middle', letters: true },
  'tabeta-no-wa': { at: 'right' },
  'suberu-koto-ni': { at: 'right', letters: true, wide: true, sheet: ['#2458e6', '#ffffff'] },
  takoage: { at: 'right', wide: true },
  'tanuki-ga-tooru': { walls: true, up: 8 },
  tateyomi: { at: 'middle', walls: true },
  tojinaide: { at: 'middle', walls: true, top: 28, up: 16 },
  ugoitenaimon: { walls: true, letters: true },
  'uri-nokori': { letters: true },
  'warete-kara': { at: 'middle', letters: true },
  'wazato-maketa': { at: 'middle', walls: true, up: 14, letters: true },
  'yamabiko-denwa': { at: 'middle', walls: true, up: 43, letters: true },
  'yofuke-oden': { at: 'right', walls: true, top: 17 },
  yomawari: { wide: true },
  'yosoku-henkan': { wide: true, sheet: ['#ff6f5c', '#0f1014'] },
  'yuki-okanaide': { at: 'middle' },
  'zenbu-ka': { at: 'middle', walls: true, top: 31, up: 17 },
};
