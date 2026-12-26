/**
 * The pictures on the packet of /about/: how a run works (four steps, as on the back of instant noodles) and what never
 * changes (marks, as on a washing label). One black line, white and yellow flats; every one 160×120 and 96×96.
 */
const K = '#0f1014';
const Y = '#ffe500';
const W = '#ffffff';
const line = (d: string, w = 5, fill = 'none') => `<path d="${d}" fill="${fill}" stroke="${K}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

const book = (x: number, y: number, k = 1) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${line('M0 8Q-20-6-46 0V46Q-20 40 0 54 20 40 46 46V0Q20-6 0 8z', 5 / k, W)}${line('M0 8V54M-35 13Q-22 11-11 17M-35 25Q-22 23-11 29M-35 36Q-22 34-11 40M35 13Q22 11 11 17M35 25Q22 23 11 29', 3 / k)}</g>`;

export const STEP_ART = [
  // The last diary, open on the pile of the ones before
  line('M30 92H130V104H30zM24 104H136V116H24z', 5, W) + line('M40 98H70M36 110H60', 3) + `<g transform="translate(80 22)">${book(0, 0, 1.24)}</g>`,
  // Three slips of paper, one of them chosen
  line('M22 18H66V54H22zM94 18H138V54H94z', 5, W) + line('M31 30H57M31 41H49M103 30H129M103 41H121', 3) + line('M50 66H110V108H50z', 5, K)
    + `<path d="M64 87 76 98 98 75" fill="none" stroke="${Y}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`,
  // A phone and a computer with the same work on them, and a finger
  line('M14 16H112V82H14zM46 100H80M63 82V100', 5, W) + line('M100 34H146V112H100z', 5, W) + `<circle cx="56" cy="49" r="17" fill="${K}"/><circle cx="123" cy="66" r="12" fill="${K}"/>`
    + line('M115 98H131', 4) + line('M33 74H79', 3),
  // The pencil on the page, and over it a thought that is gone already
  book(62, 58, 1.04) + `<path d="M96 78 124 34 138 43 110 87 94 94z" fill="${W}" stroke="${K}" stroke-width="5" stroke-linejoin="round"/>` + line('M117 45 131 54', 4)
    + `<path d="M24 40A13 13 0 0 1 30 16 17 17 0 0 1 62 10 14 14 0 0 1 82 26 11 11 0 0 1 74 42Z" fill="none" stroke="${K}" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="1 9"/>`,
] as const;

/** The thing stands before the bar, or nobody can make it out (a reader of 2026-12-25 took half of them for boxes). */
const no = (what: string) => `<circle cx="48" cy="48" r="41" fill="none" stroke="${K}" stroke-width="7"/><path d="M19 19 77 77" stroke="${K}" stroke-width="7"/>${what}`;
const star = (x: number, y: number) =>
  `<path transform="translate(${x} ${y})" d="M0-17 5-6 17-4.5 8 3.6 10.7 16 0 9.8-10.7 16-8 3.6-17-4.5-5-6z" fill="${W}" stroke="${K}" stroke-width="4.5" stroke-linejoin="round"/>`;

export const MARK_ART = {
  ai: `<rect x="7" y="7" width="82" height="82" rx="22" fill="${Y}" stroke="${K}" stroke-width="7"/><text x="48" y="63" text-anchor="middle" font-size="40" font-weight="800" fill="${K}">AI</text>`,
  // One star, and the same star again
  copy: no(star(29, 48) + star(67, 48)),
  // An angry word
  rude: no(line('M20 27H76V61H50L38 74V61H20z', 4.5, W) + line('M29 35 41 40M67 35 55 40M36 53Q48 43 60 53', 4.5)),
  // A finger on the lips
  spoil: line('M48 8A40 40 0 1 1 47.9 8z', 7, W) + `<circle cx="33" cy="38" r="5" fill="${K}"/><circle cx="63" cy="38" r="5" fill="${K}"/>` + line('M34 60H62', 5) + line('M42 92V55A6 6 0 0 1 54 55V92', 5, W),
  // A contract and the pen that signs it
  sign: no(line('M24 18H62V74H24z', 4.5, W) + line('M32 30H54M32 40H54M31 61Q36 52 40 60T50 58', 3.6) + line('M54 60 74 30 82 36 62 65 53 69z', 4, W)),
  ads: no(line('M26 41H38L64 28V66L38 54H26zM33 54V68H42V55', 4.5, W) + line('M71 40Q75 47 71 54', 4)),
  eye: no(line('M17 48Q48 18 79 48 48 78 17 48z', 4.5, W) + `<circle cx="48" cy="48" r="10" fill="${K}"/>`),
  // The mistake, framed and hung up
  rubber: line('M34 22 48 8 62 22', 4) + line('M8 22H88V86H8z', 7, W) + line('M20 34H76V74H20z', 3) + line('M36 42 60 66M60 42 36 66', 8),
} as const;

/** Where a record is: in the visitor's own window, or on the one shelf of this site. 280×170, drawn in the colour of the text. */
const own = (d: string, w = 5, fill = 'none') => `<path d="${d}" fill="${fill}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const PLACE_ART = {
  // A window with a bookmark, a star and a score in it; the way out of it ends at its edge.
  window: own('M8 14H176V156H8zM8 44H176') + '<path d="M24 29h.1M42 29h.1M60 29h.1" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>'
    + `<path d="M28 62H58V108L43 95 28 108z" fill="${Y}" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>`
    + own('M98 60 105 75 121 77 109 88 112 104 98 96 84 104 87 88 75 77 91 75z', 5) + own('M138 72H158M138 88H158M138 104H150', 5) + own('M28 132H156', 5)
    + own('M192 85H206', 5) + own('M214 66 252 104M252 66 214 104', 8),
  /** One slip for each kind of thing kept. */
  shelf: (n: number) => own('M10 150H270M10 26V160M270 26V160M10 86H270', 6)
    + Array.from({ length: n }, (_, i) => {
      const top = i < Math.ceil(n / 2); const x = 26 + (top ? i : i - Math.ceil(n / 2)) * 58; const y = top ? 38 : 102;
      return `<g transform="rotate(${[-3, 2, -1, 4, 1, -4, 2][i % 7]} ${x + 20} ${y + 44})"><path d="M${x} ${y}h40v44h-40z" fill="${i === 4 ? Y : W}" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M${x + 9} ${y + 15}h22M${x + 9} ${y + 27}h${i % 2 ? 12 : 20}" stroke="${K}" stroke-width="4" stroke-linecap="round"/></g>`;
    }).join(''),
};
