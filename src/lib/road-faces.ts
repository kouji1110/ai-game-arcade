/**
 * The snowy road at the top of the home page in winter (HomeRoad.astro), by the day in Japan: behind the day's puzzle an animal walks through the
 * light of this hour, until 7 January with a New Year's card on its back. No buttons stand there beside the puzzle (第682回: with two more, and a
 * line of a story above, every critic and two visitors said that the first screen has no one thing on it).
 */
export interface Face {
  id: string;
  from: string;
  to: string;
  snow?: true;
  /** The sky of New Year's morning, with the sun in it, as long as it is day. */
  sunrise?: true;
  /** The cards are all delivered: whoever walks has nothing on the back. */
  empty?: true;
}
export const FACES: readonly Face[] = [
  { id: 'nenga', from: '2026-12-24', to: '2026-12-31' },
  { id: 'matsunouchi', from: '2027-01-01', to: '2027-01-07', sunrise: true },
  { id: 'fuyu', from: '2027-01-08', to: '2027-02-28', snow: true, empty: true },
];
/** The face of a day in Japan (YYYY-MM-DD), if the road is there at all. */
export const faceOf = (day: string): Face | undefined => FACES.find((f) => day >= f.from && day <= f.to);
