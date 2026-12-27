/**
 * The rooms behind a door stand on top of their pages as a short street (BaseLayout.astro, `.rooms`): a small house each,
 * all in one colour like the town at the end of every page. A house says what is inside by its outline alone.
 * Boxes of 44×28, the ground at y 28; what is cut out twice (`evenodd`) is a window. The key is the address of the room.
 */
const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

export const ROOM_HOUSES: Readonly<Record<string, string>> = {
  // An amusement hall: a stick with its ball on the roof, two buttons for windows.
  'games/': box(6, 13, 32, 15) + box(20.5, 7, 3, 6) + disc(22, 4.5, 4) + disc(14, 19, 2.6) + disc(30, 19, 2.6) + box(19.5, 20, 5, 8),
  // A slide beside a small house.
  'kodomo/': 'M3 15l9-8 9 8v13H3z' + box(9, 19, 6, 9) + 'M24 6h7v5l12 14v3h-4L31 17v11h-2.5v-3h-2v3H24z' + box(26.5, 13, 2, 3) + box(26.5, 19, 2, 3),
  // A photographer's: the house is the camera.
  'games/album/': 'M5 10h9l3-5h10l3 5h9v18H5z' + disc(22, 17.5, 6.5) + disc(22, 17.5, 3.6) + box(33, 13, 3, 2.5),
  // The drum tower of a sumo tournament, two banners beside it.
  'games/banzuke/': 'M10 9l12-8 12 8z' + box(14, 9, 16, 6) + disc(22, 12, 2.2) + 'M16 15h2.6l-3 13h-2.6zM25.400 15H28l3 13h-2.600zM15 20.500h14v2H15z' + box(1, 5, 1.6, 23) + box(3, 6, 5, 15) + box(36, 5, 1.6, 23) + box(38, 6, 5, 15),
  // An open book for a roof.
  'stories/': 'M22 7.500C17 2.500 9 1.500 2 3.500v13C9 14.500 17 15.500 22 20c5-4.500 13-5.500 20-3.500v-13c-7-2-15-1-20 4z' + 'M21.300 9.800v7.400C17 14.400 11 13.300 5 14.100V6.200c6-.8 12.500 0 16.300 3.600z' + 'M7.500 8.500c4-.2 7.500.6 11 2.700v1.800c-3.500-2-7-2.800-11-2.600z' + 'M8 18.200c5.500-.4 10 1 14 4.600 4-3.600 8.500-5 14-4.600V28H25v-5h-6v5H8z',
  // A block of flats, one window after another.
  'lives/': box(8, 3, 28, 25) + [6.5, 12, 17.5].flatMap((y) => [11.5, 17.2, 22.9, 28.6].map((x) => box(x, y, 3.6, 3))).join('') + box(19.5, 23, 5, 5),
  // A house on the hill with a crooked tower.
  'mysteries/': 'M9 28V13l4-10 5 9.500 9-4.500 9 6v14z' + disc(13.2, 13.5, 1.9) + box(22, 15, 4, 4.5) + box(29, 17, 3.5, 3.5) + 'M17 28v-5a2.500 2.500 0 0 1 5 0v5z',
  // The shelter on the platform, the bench and the clock.
  'nikki/': 'M2 9l3-4h34l3 4z' + box(6, 9, 2.6, 19) + box(35.4, 9, 2.6, 19) + box(13, 19, 18, 3) + box(15, 22, 2.4, 6) + box(26.6, 22, 2.4, 6) + disc(22, 13.4, 3.2),
  // Columns and a gable.
  'gallery/': 'M3 12L22 2l19 10z' + disc(22, 8.2, 1.9) + [5, 13.2, 21.4, 29.6].map((x) => box(x + 1, 13.5, 4.4, 10.5)).join('') + box(3, 25, 38, 3),
  // The screen stands on the roof, its light in front.
  'eiga/': box(4, 3, 36, 15) + 'M18.500 6.500l8 4-8 4z' + box(9, 19.5, 26, 8.5) + box(19, 22, 6, 6),
  // Five volumes on a shelf, one leaning.
  'zukan/': box(5, 6, 6, 22) + box(6.5, 9, 3, 3) + box(12, 3, 7, 25) + box(14, 7, 3, 9) + box(20, 8, 5, 20) + box(26, 5, 5, 23) + box(27.3, 20, 2.4, 3) + 'M32 8.800l5-1.800 6 20.500-0.200 0.500h-5.400z',
  // The house that hangs askew.
  'damashie/': 'M5.500 15.500L17.500 .500l20 9.500-2.200 2.300-1.800-.8L29.500 28H8.200l3.300-13.700-4.200 3z' + 'M16 13l5 1.300-1.300 4.800-5-1.300z' + 'M24.500 17.500l5 1.300L27.300 28h-5.200z',
  // The flask is the house, and it is cooking.
  'lab/': 'M17 3h10v3h-1.500v6L36 25.500 34.500 28h-25L8 25.500 18.500 12V6H17z' + disc(18, 22, 2) + disc(24.5, 19, 1.5) + disc(27, 24, 1.6) + disc(31, 5.5, 1.8) + disc(35, 2.2, 1.3),
  'tools/': box(8, 10, 28, 18),
  // A television with its aerial.
  'bangumi/': 'M21 8L14.500 1l1.700-1.200L22 6.200l5.800-6.400L29.500 1 23 8h13v20H8V8z' + box(11.5, 11.5, 15.5, 11) + disc(31.5, 14, 1.7) + disc(31.5, 19.5, 1.7),
  // The mast, its rings, and the hut under it.
  'radio/': 'M21 7h2l6 21h-3l-4-14.500L18 28h-3z' + disc(22, 5, 2.4) + 'M14 0a9 9 0 0 0 0 10l1.700-1.100a7 7 0 0 1 0-7.800zM30 0a9 9 0 0 1 0 10l-1.700-1.100a7 7 0 0 0 0-7.800z' + box(3, 19, 9, 9) + box(5.5, 21.5, 4, 3),
  // The press: a sheet comes out of the roof.
  'shinbun/': box(12, 2, 20, 12) + box(14.5, 4.5, 6, 6) + box(22.5, 4.5, 7, 1.6) + box(22.5, 8.4, 7, 1.6) + 'M5 15.500h34V28H5z' + box(9, 19, 5, 4) + box(30, 19, 5, 4) + box(19, 20, 6, 8),
  // A temple's belfry.
  'kane/': 'M2 11c7-1 12-4 15-9h10c3 5 8 8 15 9l-1 2.500H3z' + box(6.5, 13.5, 2.6, 14.5) + box(34.9, 13.5, 2.6, 14.5) + 'M20.800 13.500h2.400v2c3 .5 4.300 2.500 4.300 5V24h-11v-3.500c0-2.500 1.300-4.500 4.300-5z',
  // The den under the snow, two ears on top.
  'kuma/': 'M3 28C4 15 11 9 15 8c-1-4 3-6 5-3h4c2-3 6-1 5 3 4 1 11 7 12 20z' + 'M15 28c0-9 3-12 7-12s7 3 7 12z',
  // A word being written on the roof: the sign of the magnifier.
  'sagasu/': box(5, 15, 24, 13) + box(9, 19, 5, 4) + box(19, 20, 5, 8) + 'M31.500 1a7.500 7.500 0 1 1-4 13.900L22.500 20 20 17.500l5-5A7.500 7.500 0 0 1 31.500 1z' + disc(31.5, 8.5, 4.6),
  // The clock tower.
  'nanpun/': 'M15 9l7-8 7 8v19H15z' + disc(22, 13, 4.7) + 'M21.300 10h1.400v2.700h2.300v1.400h-3.700z' + box(4, 18, 10, 10) + box(30, 18, 10, 10) + box(7, 21, 4, 3.5) + box(33, 21, 4, 3.5),
  // The signpost on the pass.
  'machi/': 'M2 28L13 12l5 6 9-14 15 24z' + 'M27 4l-4 6.200 3-.7 2 2 2-2.500 1.500.3z',
  // One's own: the door stands open.
  'heya/': 'M3 14L22 1l19 13-1.600 2.200L37 14.500V28H7V14.500l-2.400 1.700z' + box(12, 16, 6.5, 6) + 'M24 15h8v13h-8z',
};

/**
 * Light in the evening (17:00 to 23:00, Japan time): yellow behind the house, so that it is seen in the windows alone. Boxes
 * may be larger than a window, never larger than the wall around it. The bear's den stays dark: somebody sleeps there.
 */
export const ROOM_LAMPS: Readonly<Record<string, string>> = {
  'games/': box(11, 16, 22, 11.8),
  'kodomo/': box(8.5, 18.5, 7, 9.5),
  'games/album/': disc(22, 17.5, 7),
  'lives/': box(11, 6, 22, 14.8),
  'mysteries/': disc(13.2, 13.5, 2.2) + box(21.7, 14.7, 4.6, 5.1) + box(28.7, 16.7, 4.1, 4.1),
  'gallery/': disc(22, 8.2, 2.2) + box(6.2, 13.5, 31.6, 10.5),
  'eiga/': box(18, 6, 9, 9) + box(18.7, 21.7, 6.6, 6.3),
  'zukan/': box(6.2, 8.7, 3.6, 3.6) + box(13.7, 6.7, 3.6, 9.6) + box(27, 19.7, 3, 3.6),
  'damashie/': 'M16 13l5 1.300-1.300 4.800-5-1.300zM24.500 17.500l5 1.300L27.300 28h-5.200z',
  'lab/': disc(18, 22, 2.2) + disc(24.5, 19, 1.7) + disc(27, 24, 1.8),
  'bangumi/': box(11.3, 11.3, 15.9, 11.4),
  'radio/': box(5.2, 21.2, 4.6, 3.6),
  'shinbun/': box(8.7, 18.7, 5.6, 4.6) + box(29.7, 18.7, 5.6, 4.6) + box(18.7, 19.7, 6.6, 8.3),
  'sagasu/': box(8.7, 18.7, 5.6, 4.6) + box(18.7, 19.7, 5.6, 8.3),
  'nanpun/': disc(22, 13, 5) + box(6.7, 20.7, 4.6, 4.1) + box(32.7, 20.7, 4.6, 4.1),
  'heya/': box(11.7, 15.7, 7.1, 6.6) + box(24, 15, 8, 13),
};
/** From 23:00 to 6:00 only these: one window of the flats, the tower, the cinema, the experiment, the wireless, the press, your own room. */
export const ROOM_LAMPS_LATE: Readonly<Record<string, string>> = {
  'lives/': box(16.9, 11.7, 4.2, 3.6),
  'mysteries/': disc(13.2, 13.5, 2.2),
  'eiga/': box(18, 6, 9, 9),
  'lab/': ROOM_LAMPS['lab/']!,
  'radio/': ROOM_LAMPS['radio/']!,
  'shinbun/': box(18.7, 19.7, 6.6, 8.3),
  'heya/': box(11.7, 15.7, 7.1, 6.6),
};

/**
 * From 28 December to 7 January a pair of pines and bamboo stands at every door (nobody puts them up on the 29th or the
 * 31st: 28 is the day). The bear has none: whoever sleeps through the winter does not know of the New Year.
 */
const kadomatsu = (x: number) =>
  `M${x} 22v-5.500l2.300-2.800V22zM${x + 2.8} 22v-9l2.300-2.800V22zM${x + 5.6} 22v-3.800l2.300-2.800V22z` + `M${x - 0.8} 22.700h9.500l-1 5.300h-7.500z`;
export const ROOM_PINES = kadomatsu(-9.5) + kadomatsu(45.6);
export const SLEEPS_THROUGH = 'kuma/';
