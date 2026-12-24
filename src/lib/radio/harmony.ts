/** Chords by name ("Dm7", "C/E"), written in C or A minor, and the rounds of eight bars the tunes are built on. */
export interface Chord {
  /** Pitch classes: root, third, fifth, and the seventh or sixth when there is one. */
  tones: number[];
  /** What the bass plays on the first beat. */
  bass: number;
  /** The seven pitch classes a melody may use over it. */
  scale: number[];
}

const LETTERS = 'CDEFGAB';
const WHITE = [0, 2, 4, 5, 7, 9, 11];
/** Semitones above the root, and which letter of the scale each tone stands on. */
const KINDS: Record<string, readonly (readonly [number, number])[]> = {
  '': [[0, 0], [4, 2], [7, 4]],
  m: [[0, 0], [3, 2], [7, 4]],
  '7': [[0, 0], [4, 2], [7, 4], [10, 6]],
  maj7: [[0, 0], [4, 2], [7, 4], [11, 6]],
  m7: [[0, 0], [3, 2], [7, 4], [10, 6]],
  m7b5: [[0, 0], [3, 2], [6, 4], [10, 6]],
  '6': [[0, 0], [4, 2], [7, 4], [9, 5]],
  m6: [[0, 0], [3, 2], [7, 4], [9, 5]],
};
const mod = (n: number) => ((n % 12) + 12) % 12;

export function chordOf(name: string): Chord {
  const [body, under] = name.split('/');
  const m = /^([A-G])(#|b)?(.*)$/.exec(body);
  const kind = m && KINDS[m[3]];
  if (!m || !kind) throw new Error(`no such chord: ${name}`);
  const letter = LETTERS.indexOf(m[1]);
  const root = WHITE[letter] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const scale = [...WHITE];
  const tones = kind.map(([up, step]) => {
    // E7 has G sharp in it: while it sounds, a plain G would be wrong.
    scale[(letter + step) % 7] = mod(root + up);
    return mod(root + up);
  });
  return { tones, bass: under ? WHITE[LETTERS.indexOf(under[0])] : mod(root), scale };
}

/** Eight bars; two chords in a bar are joined by a comma. */
export type Round = readonly (readonly Chord[])[];
const round = (text: string): Round => text.split(' ').map((bar) => bar.split(',').map(chordOf));

/** `a` leads on, `end` says the same and comes home, `b` goes somewhere else and leads back. */
export interface Song {
  /** The note that is home: 0 for C major, 9 for A minor. */
  home: 0 | 9;
  a: Round;
  end: Round;
  b: Round;
}
const song = (home: 0 | 9, a: string, end: string, b: string): Song => ({ home, a: round(a), end: round(end), b: round(b) });

export const SONGS = {
  folk: [
    song(0, 'C G/B Am Am/G F C/E Dm G7', 'C G/B Am Am/G F C/E Dm,G7 C', 'Am Em F C F C/E D7 G7'),
    song(0, 'C C F C Am Am Dm G7', 'C C7 F Fm C Am Dm,G7 C', 'F Em Dm C F Em Dm,D7 G7'),
    song(0, 'C Em F G Am Em F G7', 'C Em F G Am F,Fm C,G7 C', 'F Fm C A7 Dm G7 Em,A7 Dm,G7'),
    song(0, 'F G C Am F G C C7', 'F G E7 Am Dm G7 C C', 'Am Am/G F C Dm Dm D7 G7'),
  ],
  jazz: [
    song(0, 'Cmaj7 A7 Dm7 G7 Em7 A7 Dm7 G7', 'Cmaj7 A7 Dm7 G7 Em7 A7 Dm7,G7 C6', 'Fmaj7 Fm6 Em7 A7 Dm7 D7 Dm7 G7'),
    song(0, 'Fmaj7 Fm6 Cmaj7 A7 Dm7 G7 Em7,A7 Dm7,G7', 'Fmaj7 Fm6 Em7 A7 Dm7 G7 C6 C6', 'Em7 A7 Dm7 Dm7 Am7 D7 Dm7 G7'),
    song(0, 'Cmaj7 Cmaj7 Gm7 C7 Fmaj7 Fm6 Em7,A7 Dm7,G7', 'Cmaj7 Cmaj7 Gm7 C7 Fmaj7 Fm6 Dm7,G7 C6', 'Bm7b5 E7 Am7 D7 Dm7 Dm7 Fm6 G7'),
  ],
  // For the records of 「喫茶」: nothing in a hurry to get home.
  cafe: [
    song(0, 'Cmaj7 Fmaj7 Em7 A7 Dm7 G7 Cmaj7 G7', 'Cmaj7 Fmaj7 Em7 A7 Dm7 G7 C6 C6', 'Fmaj7 Em7 Dm7 Cmaj7 Bm7b5 E7 Am7 Dm7,G7'),
    song(0, 'Fmaj7 G7 Em7 Am7 Dm7 G7 Cmaj7 C7', 'Fmaj7 G7 Em7 A7 Dm7 G7 C6 C6', 'Am7 Am7/G Fmaj7 Fmaj7 Dm7 E7 Am7 C7'),
    song(9, 'Am7 Fmaj7 Dm7 E7 Am7 D7 Bm7b5 E7', 'Am7 Fmaj7 Dm7 E7 Fmaj7 E7 Am6 Am6', 'Dm7 G7 Em7 Am7 Fmaj7 Fmaj7 Bm7b5 E7'),
    song(0, 'Cmaj7 Em7 Fmaj7 Fm6 Em7 A7 Dm7 G7', 'Cmaj7 Em7 Fmaj7 Fm6 Em7,A7 Dm7,G7 C6 C6', 'Am7 D7 Am7 D7 Dm7 Dm7 Fm6 G7'),
    song(0, 'Dm7 G7 Cmaj7 Cmaj7 Fmaj7 Em7 Dm7 G7', 'Dm7 G7 Em7 A7 Dm7 G7 C6 C6', 'Fmaj7 Fm6 Em7 A7 Fmaj7 Em7 Dm7 G7'),
  ],
  // Slower still, a chord a bar: they fall by steps and take their time.
  ballad: [
    song(0, 'Cmaj7 Am7 Dm7 G7 Em7 Am7 Fmaj7 G7', 'Cmaj7 Am7 Dm7 G7 Em7,A7 Dm7,G7 C6 C6', 'Fmaj7 Fm6 Em7 Am7 Dm7 Dm7 Fm6 G7'),
    song(0, 'Fmaj7 Em7 Dm7 Cmaj7 Fmaj7 Em7 Dm7 G7', 'Fmaj7 Em7 Dm7 Cmaj7 Fm6 G7 C6 C6', 'Am7 Am7/G Fmaj7 Fmaj7 Bm7b5 E7 Am7 G7'),
    song(9, 'Am7 Am7/G Fmaj7 Fmaj7 Dm7 Dm7 Bm7b5 E7', 'Am7 Am7/G Fmaj7 Fmaj7 Bm7b5 E7 Am6 Am6', 'Dm7 G7 Cmaj7 Fmaj7 Bm7b5 E7 Am7 E7'),
    song(0, 'Cmaj7 Bm7b5,E7 Am7 Gm7,C7 Fmaj7 Fm6 Em7 G7', 'Cmaj7 Bm7b5,E7 Am7 Gm7,C7 Fmaj7 Fm6 C6 C6', 'Fmaj7 Em7 Dm7 Cmaj7 Fmaj7 Em7 Dm7 G7'),
  ],
  minor: [
    song(9, 'Am Dm G C F Dm E7 E7', 'Am Dm G C F Dm,E7 Am Am', 'C G Dm Am C G F E7'),
    song(9, 'Am Am/G F E7 Am Am/G Dm E7', 'Am Am/G F E7 Dm Am E7 Am', 'F G C Am Dm G C E7'),
  ],
  blue: [
    song(9, 'Am6 Am6 Dm7 E7 Am7 D7 Bm7b5 E7', 'Am6 Am6 Dm7 E7 Am7,D7 Bm7b5,E7 Am6 Am6', 'Dm7 G7 Cmaj7 Fmaj7 Bm7b5 E7 Am7 E7'),
    song(9, 'Am7 Am7/G Fmaj7 E7 Am7 Am7/G Bm7b5 E7', 'Am7 Am7/G Fmaj7 E7 Dm7 E7 Am6 Am6', 'Dm7 Dm7 Am7 Am7 F7 F7 Bm7b5 E7'),
  ],
  march: [
    song(0, 'C C G7 C C A7 D7 G7', 'C C7 F Fm C,A7 D7,G7 C C', 'F F C C D7 D7 G7 G7'),
    song(0, 'C G/B Am E7 F C/E D7 G7', 'C G/B Am E7 F Fm C,G7 C', 'Am E7 Am E7 F C/E D7 G7'),
  ],
} as const satisfies Record<string, readonly Song[]>;
