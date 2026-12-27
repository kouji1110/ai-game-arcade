/**
 * Near and far (owner request 19): where the camera stands in the shots that are not one wide picture from
 * beginning to end. Each stop is [seconds into the shot, x, y, zoom]; between stops it travels, eased. A shot
 * begins close when the wide picture is what is to be found out (who else beats a pot, how many letters came), and
 * ends close when it comes down to one face or thing. The line under the pictures keeps the lowest fifth.
 */
import { ease, lerp, type Cam, type Pt, type Shot } from './engine';

/** How much nearer a wide screen comes in a shot, and what keeps its place in the picture while it does. */
type Near = readonly [k: number, x: number, y: number];

type Stop = readonly [t: number, x: number, y: number, zoom: number];

export function camAt(stops: readonly Stop[], t: number): Cam {
  const i = stops.findIndex((s) => s[0] > t);
  if (i === 0) return { x: stops[0]![1], y: stops[0]![2], zoom: stops[0]![3] };
  if (i < 0) { const s = stops.at(-1)!; return { x: s[1], y: s[2], zoom: s[3] }; }
  const [a, b] = [stops[i - 1]!, stops[i]!];
  const k = ease((t - a[0]) / (b[0] - a[0]));
  return { x: lerp(a[1], b[1], k), y: lerp(a[2], b[2], k), zoom: lerp(a[3], b[3], k) };
}

export const AMINATA_MOVES: Readonly<Record<string, readonly Stop[]>> = {
  bridge: [[2.2, 95, -90, 1.75], [6.5, 0, 0, 1.03]],
  vat: [[2, 0, 0, 1.03], [7, 60, 20, 1.3]],
  snow: [[2.8, 10, -20, 1.4], [6.6, 0, 0, 1.03]],
  // From the set and the girl beside it, up to where she thinks the voice is.
  moon: [[2.4, -190, 60, 1.9], [5.4, -110, -100, 1.42], [8.2, -90, -110, 1.36]],
  record: [[1.8, 0, 0, 1.04], [6.4, -110, -10, 1.42]],
  // To the one who hums, then both of them.
  cassette: [[2, 150, 30, 1.32], [3.6, 0, 0, 1.03]],
  // Both of them stay in the picture: the joke is between the two.
  dress: [[4.6, 0, 0, 1.03], [7.4, 10, -30, 1.17]],
  hum: [[2.6, -190, 40, 1.9], [6.6, 0, 0, 1.03]],
  // One letter after another, as each is written, then all seven.
  letters: [[2.8, -200, -60, 1.6], [6.6, 220, -60, 1.6], [8.6, 0, -10, 1.08]],
  reply: [[2, 0, 0, 1.04], [8.2, 20, 40, 1.5]],
  cry: [[2.8, 0, -20, 2], [6.4, 0, 0, 1.03]],
  shelf: [[2.8, 20, 110, 1.75], [7, 0, 0, 1.03]],
  window: [[2, 0, 0, 1.04], [8, -20, -110, 1.45]],
  night: [[3, -190, 130, 1.8], [8.4, 0, 0, 1.03]],
};

export const LUCIA_MOVES: Readonly<Record<string, readonly Stop[]>> = {
  two: [[2, 0, 0, 1.04], [7.2, 0, 10, 1.45]],
  song: [[3.4, 0, -40, 1.8], [7, 0, 0, 1.03]],
  apart: [[2.6, 0, 40, 1.7], [6.6, 0, 0, 1.03]],
  // Along the call, from one operator to the other, and then the whole way it has to go.
  // Beside them while they climb, and then how far it is.
  stairs: [[2.4, -110, -30, 2.1], [6.9, 0, 0, 1.04]],
  osaka: [[2.2, -360, -20, 1.6], [5.4, 360, -20, 1.6], [7.8, 0, 0, 1.03]],
  screws: [[2.8, 20, 60, 1.75], [6.4, 0, 0, 1.03]],
  pot: [[3.4, 0, -40, 1.95], [7.4, 0, 0, 1.03]],
  build: [[2.8, 0, 50, 1.6], [6.8, 0, 0, 1.03]],
  known: [[3, 0, 0, 1.04], [7.8, -120, -30, 1.35]],
  // Ends on the window that stays dark; the next year begins on the same one, and there is a light in it.
  dark: [[3.5, 0, 0, 1.04], [8.8, 250, -60, 1.6]],
  check: [[3, 250, -60, 1.6], [6.2, 0, 0, 1.04]],
  voice: [[2.6, 250, -60, 1.6], [5.6, -250, -60, 1.6]],
};

export const RAVI_MOVES: Readonly<Record<string, readonly Stop[]>> = {
  born: [[1.8, 0, 0, 1.03], [6.4, 10, -6, 1.2]],
  // Father and engine first; it ends on who fell asleep.
  engine: [[2.6, 0, 0, 1.04], [7.6, -190, 30, 1.6]],
  grandpa: [[2, -60, 40, 1.4], [6.2, 0, 0, 1.03]],
  file: [[4.2, 0, 0, 1.03], [7.2, -40, -50, 1.16]],
  third: [[5, 0, 10, 1.12], [7, 0, 0, 1.03]],
  hair: [[3, 75, 0, 1.35], [6.4, 0, 0, 1.03]],
  bearing: [[2.2, 60, 20, 1.45], [4.4, 0, 0, 1.03]],
  shelf: [[3.6, 0, 0, 1.03], [6.6, 10, -10, 1.14]],
  screw: [[2.2, -90, 0, 1.7], [4.6, 0, 0, 1.04]],
  phone: [[2, -90, 10, 1.7], [6.2, 0, 0, 1.03]],
  // From her ears to his: the sound stops on the way.
  ears: [[3.8, -250, -20, 1.9], [6, 312, -60, 1.85]],
  heart: [[2.4, 0, 0, 1.03], [6.6, 0, -60, 1.3]],
  bench: [[3, 60, 0, 1.3], [8, 0, 0, 1.03]],
  fifth: [[3.4, 0, 20, 1.5], [6.4, 0, 20, 1.5], [9.6, 40, 0, 1.03]],
  end: [[2, -170, -10, 1.45], [8, 0, 0, 1.03]],
};

export const MINJUN_MOVES: Readonly<Record<string, readonly Stop[]>> = {
  born: [[2, 0, -70, 1.4], [6, 0, 0, 1.03]],
  // Leg by leg with the boy, then how big it is.
  squid: [[2, -60, -20, 1.4], [6.4, 0, 0, 1.03]],
  desk: [[2, 0, 0, 1.04], [7.8, 60, 30, 1.25]],
  cochin: [[2.4, -80, -30, 1.25], [4.6, 0, 0, 1.03], [7.6, 150, 40, 1.25]],
  four: [[2.4, 0, 0, 1.04], [5.2, 0, -20, 1.1]],
  pains: [[2, -120, -20, 1.2], [6, 0, 0, 1.03]],
  one: [[2, 0, 10, 1.04], [7.6, 20, -20, 1.2]],
  bus: [[2.4, -140, -90, 1.4], [4, 0, 0, 1.03]],
  third: [[2, -170, -10, 1.35], [6.8, 60, -10, 1.12]],
  // From the bird that may be an aeroplane, or the other way about, to all of it.
  waiting: [[2, 0, -90, 1.2], [5, 0, 0, 1.03]],
  same: [[2.4, 0, -50, 1.3], [6.4, 0, 0, 1.03]],
  parcels: [[2, 0, -30, 1.12], [4.4, 0, 0, 1.03], [9.2, -110, -70, 1.32]],
  // The window alone at first; then who sits before it.
  plough: [[2.4, -60, -40, 1.32], [6.4, 0, 0, 1.03]],
  end: [[2, 0, -60, 1.45], [7.6, 0, 0, 1.03]],
};

export const GILSON_MOVES: Readonly<Record<string, readonly Stop[]>> = {
  title: [[2, 0, 40, 1.15], [5.4, 0, 20, 1.03]],
  born: [[5.6, 0, 0, 1.03], [7.8, 30, 40, 1.22]],
  shoes: [[2, 0, 30, 1.06], [7.4, 40, 20, 1.14]],
  essay: [[1.9, -170, -40, 1.35], [4.6, 0, 0, 1.03]],
  crowns: [[2, -70, 20, 1.18], [5.6, 0, 20, 1.12]],
  // The car it rains in; then who is brought.
  grandmother: [[2.4, -120, 30, 1.3], [5.2, 0, 0, 1.03]],
  point: [[2, 0, 0, 1.03], [7.8, 60, 10, 1.16]],
  sea: [[2, -60, 30, 1.25], [3.8, 0, 0, 1.05], [5, 0, 0, 1.05], [6.4, -60, 50, 1.35]],
  claudia: [[2.2, 60, 0, 1.12], [6.2, -40, 0, 1.06]],
  // From the one that he has got to all three.
  three: [[2.2, -250, 20, 1.5], [4.6, 0, 0, 1.03], [6, 0, 0, 1.03], [7.6, -60, 50, 1.25]],
  weight: [[5.4, 0, 0, 1.03], [7.4, 20, 30, 1.25]],
  kept: [[3, -170, 60, 1.45], [5.8, -100, 40, 1.3], [8, -90, 40, 1.3]],
  seven: [[2.6, 0, 0, 1.03], [7, -80, 50, 1.2]],
  cold: [[2.4, -80, 50, 1.15], [4.2, 0, 0, 1.05]],
  hoarse: [[2.2, 160, -10, 1.3], [5.4, 0, 0, 1.03]],
  sister: [[2, 0, 20, 1.14], [7.6, -10, 20, 1.14]],
  board: [[2, -120, 40, 1.45], [5, 0, 0, 1.04]],
  outside: [[5, 0, 0, 1.03], [7.4, 170, 50, 1.35]],
  ward: [[2, -110, -30, 1.25], [3.6, 0, 0, 1.04]],
  // The trucks go on being counted, and more sky is needed.
  wake: [[2.4, -160, 20, 1.4], [7.6, 0, 0, 1.03]],
  end: [[2, 0, 20, 1.03], [7, 0, 40, 1.12]],
};

export const TOMA_MOVES: Readonly<Record<string, readonly Stop[]>> = {
  title: [[1.8, 0, 70, 1.5], [5.6, 0, 0, 1.03]],
  born: [[2, 60, -60, 1.25], [5, 0, 0, 1.03]],
  // From the window with a light in it, down to what is coming.
  flood: [[2, 0, -190, 1.5], [3.9, 0, 0, 1.03]],
  goal: [[2, -190, 40, 1.25], [5, 0, 0, 1.03]],
  pipe: [[2.4, 0, 0, 1.04], [7.4, 70, 0, 1.22]],
  cuts: [[2.4, 0, 0, 1.03], [6, -10, 20, 1.3], [8.4, -10, 20, 1.3]],
  lower: [[2, -10, 20, 1.3], [5.2, -10, 20, 1.36]],
  octopus: [[2.4, 0, 0, 1.04], [4.1, -30, -40, 1.25], [6.8, 0, 0, 1.03]],
  loud: [[2.2, -60, -10, 1.3], [4.4, 0, 0, 1.03]],
  lake: [[2, -200, 20, 1.3], [5, 0, 0, 1.03]],
  six: [[2, 0, 0, 1.04], [8, -10, 10, 1.16]],
  same: [[2, 0, 0, 1.03], [6, 10, 40, 1.35]],
  weigh: [[2, -110, 20, 1.2], [4.4, 0, 0, 1.03]],
  asleep: [[2, 0, 0, 1.03], [5, 60, 20, 1.15]],
  envelope: [[2, -20, 30, 1.2], [5, 0, 0, 1.03]],
  dawn: [[2, 0, 0, 1.03], [9, 50, 20, 1.08]],
  end: [[2, -30, 60, 1.5], [7.6, 0, 0, 1.03]],
};

export const WAGIH_MOVES: Readonly<Record<string, readonly Stop[]>> = {
  title: [[1.8, -120, 90, 1.35], [5.8, 0, 0, 1.03]],
  // From his father's foot to those who look for a word.
  born: [[1.9, -250, 40, 1.3], [3.8, 60, 0, 1.2], [7.4, 0, 0, 1.03]],
  shoes: [[2, 0, 0, 1.03], [5, 0, 0, 1.03], [7.4, -10, 80, 1.45]],
  dies: [[2, 0, 0, 1.03], [5, 40, 20, 1.15]],
  // The hero first; then who is still at it.
  long: [[2, -190, 0, 1.25], [3.6, 0, 0, 1.03], [6, 130, 0, 1.2]],
  soles: [[2, 0, -90, 1.2], [4.4, 60, -60, 1.12], [7.4, 0, 0, 1.03]],
  line: [[2, 0, 0, 1.03], [5.6, 20, -10, 1.25], [7.4, 0, -40, 1.05]],
  train: [[2, -60, 20, 1.2], [4.4, 0, 0, 1.03]],
  husband: [[2, 0, -60, 1.3], [5.2, 0, 0, 1.03]],
  // How high up he is comes last, and then his father sees what is left of it.
  lamp: [[2.2, 0, -40, 1.12], [5.4, 0, 0, 1.03], [8, 20, -30, 1.35]],
  cutter: [[2, 0, -120, 1.2], [4.8, 0, 0, 1.03]],
  six: [[2, 0, 0, 1.03], [7.6, -10, 20, 1.3]],
  both: [[2, 0, 0, 1.03], [7.6, 0, -10, 1.2]],
  baba: [[2, 0, 0, 1.03], [4.2, 10, 20, 1.2]],
  neighbour: [[3, 0, 0, 1.03], [7.6, 20, 0, 1.2]],
  quake: [[3, 0, 0, 1.03], [8.3, 60, 0, 1.25]],
  video: [[2, 20, -110, 1.3], [4.2, 0, 0, 1.03]],
  king: [[2, -60, -120, 1.25], [5.4, 0, 0, 1.03]],
  grandson: [[2, 0, 0, 1.03], [7.6, 10, 20, 1.15]],
  ship: [[2, 0, 0, 1.03], [6, 0, 0, 1.1]],
  nine: [[2, -230, -120, 1.3], [4.6, 0, 0, 1.03]],
  end: [[4.6, 0, 0, 1.03], [7.2, 0, 60, 1.6]],
  chair: [[2, -110, 20, 1.3], [6.2, -40, 0, 1.1], [8.8, 0, 0, 1.03]],
};

export const EDNA_MOVES: Readonly<Record<string, readonly Stop[]>> = {
  title: [[2, 0, 0, 1.03], [5.8, -40, -10, 1.1]],
  born: [[2, -250, 20, 1.3], [4.4, 0, 0, 1.03], [7.4, 60, 20, 1.2]],
  // The foot, when she sees it; then all of him.
  cloth: [[2, 0, 0, 1.03], [3.4, 70, 130, 1.9], [4.9, 70, 130, 1.9], [6.2, 0, 0, 1.03]],
  fog: [[2.4, -160, -20, 1.4], [5, -40, 0, 1.1], [6.4, 40, 20, 1.1]],
  vote: [[2, 0, 0, 1.03], [4.8, 0, 20, 1.3]],
  // She is close at first; then how far there is to go, with the smoke straight up.
  tow: [[2.2, -140, -90, 1.35], [5.6, 0, 0, 1.03]],
  rock: [[2.2, 0, 0, 1.03], [4.6, 70, 0, 1.2], [6.8, 70, 0, 1.2]],
  wedding: [[2, 0, 0, 1.03], [4.4, 40, 0, 1.12], [6.4, 0, 0, 1.03]],
  sack: [[2, -60, 40, 1.12], [6.4, 20, 40, 1.12]],
  weeks: [[2, 0, 0, 1.03], [7.4, 60, -40, 1.12]],
  boat: [[2.4, 0, 30, 1.25], [4.6, 0, 0, 1.03]],
  last: [[2.4, -120, 60, 1.3], [5.2, 0, 0, 1.03]],
  books: [[2.4, 0, 0, 1.03], [5.4, 40, 0, 1.06], [7, 130, 10, 1.25]],
  stuck: [[2, 0, 30, 1.2], [5, 0, 30, 1.2], [8, 0, 0, 1.05]],
  far: [[2, -130, 0, 1.2], [4.4, 0, 0, 1.03]],
  moss: [[2.4, 80, 0, 1.4], [5.4, 0, 0, 1.03]],
  turn: [[2.4, -20, 10, 1.15], [7, 0, 0, 1.03]],
  out: [[2.2, 0, 0, 1.03], [6, -60, 0, 1.03], [11.5, 40, 0, 1.03]],
  // From the boats back to who is at home.
  end: [[2, -80, 30, 1.2], [7.6, 0, 0, 1.03]],
};

export const SEVIM_MOVES: Readonly<Record<string, readonly Stop[]>> = {
  title: [[1.8, -120, 80, 1.35], [5.6, 0, 0, 1.03]],
  born: [[2, -110, 40, 1.3], [4.6, 0, 0, 1.03]],
  enough: [[2, -90, 0, 1.3], [3.9, 30, 0, 1.3], [7, 0, 0, 1.03]],
  // From one row to all of them, and to the one who has none.
  book: [[2, -190, -120, 1.3], [4.6, 0, 0, 1.03]],
  bridge: [[2, 0, 0, 1.03], [6.4, 0, -10, 1.3]],
  white: [[3.8, 0, -10, 1.25], [7, 0, 0, 1.03]],
  fire: [[2, 0, 0, 1.03], [5.2, -10, 10, 1.2]],
  about: [[2, 0, -60, 1.15], [5, 0, 0, 1.03]],
  plate: [[2.2, 150, 0, 1.3], [4.8, 0, 0, 1.03], [6.8, 0, 0, 1.03], [8.6, -90, 60, 1.25]],
  // Who shouts, first; then what stands in their way.
  queue: [[2, 250, -10, 1.35], [5, 0, 0, 1.03]],
  hanna: [[2, 0, 0, 1.08], [5.2, 0, 0, 1.03], [8.2, 120, 40, 1.25]],
  pots: [[2.4, 0, -40, 1.45], [4.2, 0, -40, 1.45], [7, 0, 0, 1.03]],
  quiet: [[2, 60, 30, 1.25], [4.4, 0, 0, 1.03]],
  eleven: [[2, -120, 0, 1.2], [5, 0, 0, 1.03]],
  ship: [[2.4, 40, 40, 1.25], [5, 0, 0, 1.03]],
  elif: [[2, 0, 0, 1.03], [7, 20, 10, 1.2]],
  room: [[2, 60, 30, 1.2], [4, 0, 0, 1.03]],
  drive: [[2, 60, 0, 1.12], [6.4, 90, 0, 1.3]],
  knock: [[3.3, 40, 0, 1.3], [7.8, 40, 0, 1.2], [9.2, 0, 0, 1.03]],
  end: [[2, -160, 70, 1.4], [7.4, 0, 0, 1.03]],
};

export const TORIBIO_MOVES: Readonly<Record<string, readonly Stop[]>> = {
  title: [[2, -80, 0, 1.1], [5.8, 0, 0, 1.03]],
  // The two of them; then how far the thread goes.
  market: [[2.3, -90, 20, 1.25], [4.4, 0, 0, 1.03]],
  play: [[2.4, 0, 0, 1.03], [6.6, 0, 0, 1.06]],
  leave: [[2, -60, 0, 1.12], [6, 0, 0, 1.03]],
  shoes: [[2, 0, 0, 1.03], [7.8, -60, 20, 1.22]],
  sew: [[2, 0, 0, 1.03], [6, -40, 0, 1.14]],
  sea: [[2, -90, 0, 1.12], [5.4, 0, 0, 1.03]],
  bench: [[2.4, 0, 0, 1.03], [5, 0, 10, 1.14]],
  seam: [[2, -10, 20, 1.2], [4.6, 0, 0, 1.03]],
  elsa: [[2, 0, 0, 1.03], [8.6, -30, 10, 1.12]],
  corridor: [[2.6, 0, 0, 1.03], [10.8, 20, 0, 1.2]],
  runs: [[2.4, 20, 0, 1.12], [4.4, -20, 0, 1.03], [7.6, -60, 10, 1.12]],
  chair: [[3, -70, 10, 1.15], [6.6, 0, 0, 1.03]],
  order: [[2, 0, 0, 1.03], [4, -30, 20, 1.14]],
  behind: [[2.4, -60, 20, 1.15], [5.6, 20, 0, 1.03]],
  under: [[2, 0, 0, 1.03], [7.6, -30, 0, 1.1]],
  waves: [[3, 0, 0, 1.03], [6, 30, 0, 1.1]],
  doctor: [[3, 0, 0, 1.03], [8.4, -40, 10, 1.2]],
  // From his face to what is left on the floor.
  night: [[2, -60, 0, 1.12], [5, -20, 20, 1.12], [9.4, 30, 40, 1.3]],
  end: [[3, 0, 0, 1.03], [8.6, 40, 0, 1.12]],
};

/**
 * How a scene comes in, where it is not from the right (`enter` in engine.ts): the same place at another time stays where it
 * is, what is higher or lower comes from there. Without this every change of scene in a film was the same slide.
 */
const [STAYS, ABOVE, BELOW] = [[0, 0], [0, -420], [0, 420]] as const satisfies readonly Pt[];
export const AMINATA_ENTER: Readonly<Record<string, Pt>> = { moon: ABOVE, boxes: BELOW, reply: STAYS, window: ABOVE, hands: BELOW, end: STAYS };
export const LUCIA_ENTER: Readonly<Record<string, Pt>> = { stairs: BELOW, apart: BELOW, snow: ABOVE, check: STAYS, thursday: STAYS, voice: STAYS };
export const RAVI_ENTER: Readonly<Record<string, Pt>> = { engine: BELOW, third: BELOW, way: STAYS, bearing: BELOW, ants: BELOW, fifth: BELOW, end: ABOVE };
export const MINJUN_ENTER: Readonly<Record<string, Pt>> = { born: ABOVE, depths: BELOW, third: BELOW, you: STAYS, waiting: ABOVE, silence: STAYS, parcels: ABOVE, end: STAYS };

export const EDNA_ENTER: Readonly<Record<string, Pt>> = { cloth: BELOW, vote: ABOVE, rock: BELOW, sack: ABOVE, back: ABOVE, last: BELOW, books: ABOVE, moss: BELOW, turn: STAYS, out: STAYS };
export const TORIBIO_ENTER: Readonly<Record<string, Pt>> = { play: ABOVE, leave: BELOW, sew: ABOVE, sea: BELOW, seam: ABOVE, corridor: BELOW, again: STAYS, chair: BELOW, waves: BELOW, night: STAYS, end: ABOVE };

/** Thu's: near when somebody waits, far when it is a joke for the whole shop. */
export const THU_MOVES: Readonly<Record<string, readonly Stop[]>> = {
  title: [[2, -30, 0, 1.12], [5.6, 0, 0, 1.03]],
  market: [[2.4, 0, 0, 1.03], [6.6, -20, -10, 1.16], [8.8, 0, 0, 1.03]],
  fish: [[2, -140, 20, 1.25], [6.4, 0, 0, 1.03]],
  scale: [[2, 60, 0, 1.12], [5.4, 0, 0, 1.03]],
  ask: [[2.2, 0, 0, 1.03], [7.8, -40, 0, 1.12]],
  stall: [[2, 0, 0, 1.03], [6.6, 90, 0, 1.12]],
  factory: [[2.4, 0, 0, 1.03], [9, 0, 0, 1.14]],
  keys: [[2.8, -190, 0, 1.3], [5.2, 60, -20, 1.12], [8, 30, -30, 1.03]],
  boat: [[2, 0, 0, 1.12], [6, 0, 0, 1.03]],
  crane: [[2, 0, 60, 1.12], [5, 0, -60, 1.04]],
  phone: [[2.2, -60, 0, 1.12], [4, 30, 0, 1.1], [9.6, 0, 0, 1.03]],
  pay: [[2, -30, 0, 1.12], [8.4, 0, 0, 1.03]],
  family: [[2.6, 40, 0, 1.12], [5, 0, 0, 1.03]],
  backs: [[2.6, -120, -20, 1.2], [6.4, 0, 0, 1.03]],
  two: [[2, 0, 0, 1.03], [5.4, 0, -10, 1.2]],
  half: [[3, 0, 0, 1.03], [8.6, -60, 10, 1.14]],
  low: [[2, -60, -60, 1.1], [6.4, -60, 0, 1.06]],
  aisle: [[2, 0, 0, 1.03], [8.4, 0, 0, 1.12]],
  last: [[2.4, 0, 0, 1.03], [6.4, -60, 0, 1.1], [11, -180, -10, 1.3]],
  end: [[2.4, 0, -20, 1.15], [9.6, 0, 0, 1.03]],
};
export const THU_ENTER: Readonly<Record<string, Pt>> = { fish: BELOW, ask: ABOVE, stall: BELOW, keys: STAYS, crane: ABOVE, phone: BELOW, family: ABOVE, half: BELOW, aisle: ABOVE, last: BELOW, end: ABOVE };

export const withMoves = (shots: readonly Shot[], moves: Readonly<Record<string, readonly Stop[]>>, enter: Readonly<Record<string, Pt>> = {}): readonly Shot[] =>
  shots.map((s) => ({ ...s, ...(moves[s.id] ? { cam: (t: number) => camAt(moves[s.id]!, t) } : {}), ...(enter[s.id] ? { enter: enter[s.id]! } : {}) }));

/**
 * Everything in a film happens between the two sides of a phone held upright, so on a wide screen everybody was small in an
 * empty room. A wide screen comes nearer: 1.45 times when the table does not say, never past `most`.
 * What is told above the heads (bells, prices, peaks, a face in a window) needs a smaller number and a higher point; '*' is the rest of a film.
 */
const NEAR: Near = [1.45, 0, 60];
export const withNear = (shots: readonly Shot[], near: Readonly<Record<string, Near>> = {}, most = 1.8): readonly Shot[] =>
  shots.map((s) => ({
    ...s,
    cam: (t, v) => {
      const c = s.cam?.(t, v) ?? { x: 0, y: 0, zoom: 1.02 + 0.07 * ease(t / s.dur) };
      if (v.hw < v.hh * 1.3) return c;
      const [k, x, y] = near[s.id] ?? near['*'] ?? NEAR;
      const zoom = Math.min(Math.max(c.zoom, most), c.zoom * k);
      const stay = 1 - c.zoom / zoom;
      return { x: lerp(c.x, x, stay), y: lerp(c.y, y, stay), zoom };
    },
  }));
export const AMINATA_NEAR: Readonly<Record<string, Near>> = { dress: [1.3, 0, -20] };
export const LUCIA_NEAR: Readonly<Record<string, Near>> = { two: [1.35, 0, -30], bridge: [1.3, 0, -60], again: [1.3, 0, -60], stairs: [1.15, 0, -150], osaka: [1.3, 0, -60], twelve: [1.28, -60, -90], eight: [1.28, 0, -90], snow: [1.28, 0, -90], dark: [1.28, 0, -90], check: [1.28, 0, -90], thursday: [1.28, 0, -90], voice: [1.28, 0, -90], seven: [1.28, 0, -80] };
export const RAVI_NEAR: Readonly<Record<string, Near>> = { engine: [1.25, 0, -60], bearing: [1.25, 0, -90], teeth: [1.2, 0, -200], flood: [1.2, 0, -200], left: [1.15, 0, -40], ants: [1.08, 0, 0], way: [1.2, 0, 0], heart: [1.28, 0, -110], shelf: [1.35, 0, -10], end: [1.25, 0, -90] };
export const MINJUN_NEAR: Readonly<Record<string, Near>> = { squid: [1.25, 0, -90], depths: [1.2, 0, 0], bus: [1.12, 0, -60], third: [1.15, 0, -20], you: [1.35, 0, 0], waiting: [1.25, 0, -100], nets: [1.35, 0, -10], ships: [1.35, 0, 0], hundred: [1.3, 0, -60], parcels: [1.1, 0, -230], five: [1.35, 0, -10], plough: [1.25, 0, -120], born: [1.25, 0, 90], end: [1.3, 0, 110], pains: [1.35, 0, -10] };
export const GILSON_NEAR: Readonly<Record<string, Near>> = { '*': [1.3, 0, -60], weight: [1.15, 0, -210], essay: [1.2, 0, 0], shoes: [1.35, 0, 20], board: [1.4, 0, 40], title: [1.3, 0, 0], born: [1.3, 0, 0], end: [1.3, 0, 0] };
export const TOMA_NEAR: Readonly<Record<string, Near>> = { born: [1.18, 0, -130], flood: [1.2, 0, -130], stars: [1.25, 0, -120], pipe: [1.22, 0, -90], octopus: [1.25, 0, -60], loud: [1.2, 0, -150], lake: [1.2, 0, -120], six: [1.25, 0, -90], weigh: [1.4, 0, 0], buried: [1.25, 0, -40], fourteen: [1.08, 0, -260], lower: [1.35, 0, 0], envelope: [1.35, 0, 20] };
export const SEVIM_NEAR: Readonly<Record<string, Near>> = { hanna: [1.3, 0, -60], plate: [1.35, 0, 0], foot: [1.38, 0, 0] };
export const WAGIH_NEAR: Readonly<Record<string, Near>> = { line: [1.22, 0, -110], husband: [1.3, 0, -80], lamp: [1.12, 0, -190], cutter: [1.32, 0, -50], baba: [1.18, 0, -200], eclipse: [1.2, 0, -200], king: [1.12, 0, -170], nine: [1.35, 0, -20], born: [1.3, 0, -40], long: [1.25, 60, 40], dies: [1.3, 0, 60], soles: [1.2, 0, -60], video: [1.3, 0, 60] };
