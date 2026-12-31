/**
 * The pictures on the four doors of the home page (HomeDoors.astro), one a day in turn. Each is shown as 5:4, a tall one from its foot
 * and a wide one from its middle: only pictures that say nothing in letters there, since a cut title is worse than none (weekly review
 * of 2027-01-01). `wall` is the colour at the picture's own edge, so that the words under it stand on the same wall.
 */
export type DoorId = 'asobu' | 'yomu' | 'miru' | 'tsukau';
export interface DoorPicture {
  /** From the root of the site, without the first slash. */
  pic: string;
  wall: string;
  /** The words on the wall are white. */
  light?: true;
}
export const DOOR_PICTURES: Readonly<Record<DoorId, readonly DoorPicture[]>> = {
  asobu: [
    { pic: 'play/uchidokoro/poster.jpg', wall: '#c8a6c9' },
    { pic: 'play/hatsuyume/poster.jpg', wall: '#25235a', light: true },
  ],
  yomu: [
    { pic: 'covers/kido-san-no-seki.jpg', wall: '#2e4fb8', light: true },
    { pic: 'covers/maigo-gojuunisai.jpg', wall: '#cee2ed' },
    { pic: 'covers/mikan-ga-hitotsu.jpg', wall: '#2b1a12', light: true },
  ],
  miru: [
    { pic: 'films/kao-ravi-menon.jpg', wall: '#f5efe3' },
    { pic: 'films/kao-aminata-diallo.jpg', wall: '#192031', light: true },
  ],
  tsukau: [
    { pic: 'tools/thumbs/warikan.jpg', wall: '#307a5f', light: true },
    { pic: 'tools/thumbs/tatsu.jpg', wall: '#da8f78' },
    { pic: 'tools/thumbs/reiji.jpg', wall: '#8fbdd7' },
  ],
};
/** The picture of a door on a day in Japan (YYYY-MM-DD); never one that hangs large on the same page that day (`shown`). */
export function doorPicture(id: DoorId, day: string, shown: readonly string[] = []): DoorPicture {
  const list = DOOR_PICTURES[id].filter((p) => !shown.includes(p.pic));
  const left = list.length ? list : DOOR_PICTURES[id];
  return left[Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000) % left.length]!;
}
