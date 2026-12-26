import type { Actors } from './cast';

/**
 * The shadow of each voice on its own blind, in a window of 120×130: a head from the side, looking right, whose jaw is a
 * part of its own (`.nb-jaw`) so that it can speak, and the one thing it is known by. `flip` lets it look left.
 */
interface Look {
  flip?: boolean;
  /** Where the middle of the head is, and its size. */
  at?: [number, number, number?];
  /** Length of the nose beyond the face. */
  nose?: number;
  /** How far the chin comes forward. */
  chin?: number;
  /** Hair and hat, round the middle of the head. */
  hair: string;
  /** Lines drawn in shadow round the head (glasses, a cord). */
  wire?: string;
  /** What stands in the window, in its own place. */
  thing: string;
}

const SHORT = 'M-24 4C-31-14-22-31-2-32 14-33 24-24 23-12 12-16 2-15-4-10-7-2-10 6-14 12Z';
const LONG = 'M-22 40C-36 18-34-32 0-33 16-33 25-22 23-11 12-17 0-12-4-2-4 16-6 30-8 44Z';
const BUN = `${SHORT}M-22-34a11 11 0 1 0 .1 0Z`;
const BOB = 'M-23 24C-37 2-30-32 0-33 17-33 26-22 23-10 12-16 2-13-1-2 0 10-3 18-6 25Z';
const TUFT = 'M-24 2C-30-12-25-24-17-28L-20-38-8-32-3-43 5-33 16-38 17-28C23-24 24-18 23-12 10-17 0-14-6-8-9 0-12 6-15 10Z';

const LOOKS: Partial<Record<Actors, Look>> = {
  desk: { at: [52, 62], nose: 2, hair: `${SHORT}M-14-10a10 13 0 1 0 .1 0Z`, wire: 'M-14-8C-24-46 14-48 8-30', thing: '<path d="M88 62a9 9 0 0 1 18 0v14a9 9 0 0 1-18 0ZM94 90h6v40h-6Z"/><path d="M83 74c0 18 28 18 28 0" fill="none" stroke="currentColor" stroke-width="4"/>' },
  sorin: { flip: true, at: [58, 58], nose: 8, chin: 3, hair: 'M-24 6C-28-4-26-14-22-18-18-8-14 0-14 12ZM18 11C26 9 32 14 33 20 26 19 20 18 15 16Z', thing: '<path d="M0 104h120v8H0ZM6 112h108l6 18H0Z"/><circle cx="96" cy="95" r="10"/><path d="M95 86q1-6 8-6-1 6-8 6Z"/>' },
  hau: { at: [36, 70, 0.9], nose: 0, hair: LONG, thing: '<path d="M70 130V98c0-6 3-9 7-10 2-9 9-10 11 0 2-7 10-7 11 1 3 1 4 3 5 6l3-17c-4 0-5-3-3-5l9-6 7 5c1 3-2 5-5 5l-2 21c-1 6-5 8-9 8v24h-5v-22H79v22Z"/>' },
  itako: { flip: true, at: [66, 66], nose: 1, hair: `${BUN}M-24-20C-36-34-26-50-12-46-4-58 14-56 18-46 32-48 34-30 23-20Z`, thing: '<path d="M8 130 22 64c2-8 14-6 13 3L26 130Z"/><path d="M20 78l11 5M17 92l11 5M14 106l11 5" stroke="var(--nb-light)" stroke-width="2.5"/>' },
  hut: { at: [42, 66], nose: 3, hair: `${SHORT}M10 9C22 14 24 32 16 40 6 42 2 32 0 24Z`, thing: '<path d="M68 58 112 34l7 13-46 21ZM88 60l-12 70h5l12-60 13 60h5L95 60Z"/>' },
  rito: { flip: true, at: [74, 78, 0.92], nose: 2, hair: TUFT, thing: '<circle cx="28" cy="34" r="22"/><path d="M28 34 17 27M28 34l11-9" stroke="var(--nb-light)" stroke-width="3.5" stroke-linecap="round"/>' },
  zunko: { at: [40, 74, 0.94], nose: 0, hair: BOB, thing: '<path d="M93 60h5v70h-5ZM95 98c-14-2-20-10-21-16 12 0 19 6 21 16ZM97 112c10-2 16-8 18-15-11 0-17 6-18 15Z"/><path d="M95 14l5 11 11-6-2 12 12 2-9 9 9 9-12 2 2 12-11-6-5 11-5-11-11 6 2-12-12-2 9-9-9-9 12-2-2-12 11 6Z"/><circle cx="95" cy="43" r="8" fill="var(--nb-light)" opacity=".55"/>' },
  anc: { at: [42, 62], nose: 3, chin: 2, hair: SHORT, thing: '<path d="M62 50h24v-5h12v25H86v-5H62ZM70 90l26-12 5 9-27 11ZM60 130c0-18 6-26 14-34l6 8c-6 6-8 14-8 26Z"/>' },
  himari: { at: [44, 78, 0.94], nose: 0, hair: LONG, thing: '<path d="M0 17C40 26 80 26 120 15" fill="none" stroke="currentColor" stroke-width="3"/><path d="M84 20h16v34l14 9c5 6-1 13-8 10L88 62c-3-2-4-4-4-8ZM88 14h3v12h-3ZM95 14h3v12h-3Z"/>' },
  kohaku: { flip: true, at: [88, 56, 0.9], nose: 4, hair: SHORT, wire: 'M4-7h17v11H4ZM4-3H-14', thing: '<path d="M33 86 14 56M35 86l12-28" fill="none" stroke="currentColor" stroke-width="3"/><path d="M7 84h64a5 5 0 0 1 5 5v41H2V89a5 5 0 0 1 5-5Z"/><path d="M10 92h44v29H10Z" fill="var(--nb-light)" opacity=".28"/>' },
  kotaro: { at: [50, 70], nose: 5, hair: SHORT, wire: 'M13-37 28-41 32-29 17-25ZM14-31-13-22', thing: '<path d="M88 58c0-20 27-18 25 0-1 10-10 10-10 20h-7c0-14 9-14 9-21 0-7-10-7-10 1ZM96 84h8v8h-8Z"/>' },
  road: { flip: true, at: [70, 68], nose: 4, hair: 'M-27-8C-27-36 24-38 25-10L34-7 33-3H-28ZM-22-3-14 14-22 10Z', thing: '<path d="M22 60h5v70h-5ZM0 32 24 14l24 18-24 18Z"/><path d="M12 32h18m-6-6 7 6-7 6" fill="none" stroke="var(--nb-light)" stroke-width="3.5"/>' },
  akashi: { at: [42, 64], nose: 7, chin: 1, hair: 'M-25 10C-29 2-27-8-23-11-20-4-17 4-17 12Z', wire: 'M6-6h14v11H6ZM6-2H-14', thing: '<path d="M80 20h40v110H80Z"/><path d="M80 66h40M87 40v18M87 74v18" stroke="var(--nb-light)" stroke-width="3"/>' },
  usagi: { flip: true, at: [74, 64, 0.96], nose: 0, hair: `${SHORT}M-22-8C-44-8-46 18-34 34-38 14-30 8-20 12Z`, thing: '<path d="M4 118h48v12H4ZM8 106h42v9H8ZM3 95h46v8H3ZM10 85h38v7H10Z"/><path d="M44 80 58 50l5 3-14 29-6 4Z"/>' },
  tsurugi: { at: [50, 54, 0.94], nose: 2, hair: SHORT, thing: '<path d="M14 100h92c0 18-6 30-14 30H28c-8 0-14-12-14-30ZM2 104h14v6H2ZM104 104h14v6h-14ZM8 90h104v7H8Z"/>' },
  cul: { flip: true, at: [90, 66], nose: 6, hair: SHORT, thing: '<circle cx="28" cy="58" r="25" fill="none" stroke="currentColor" stroke-width="4"/><g class="nb-fan"><path d="M28 58C20 44 28 34 34 38s2 14-6 20ZM28 58c16-1 22 8 16 14s-14-2-16-14ZM28 58c-8 14-20 12-20 5s10-9 20-5Z"/></g><path d="M25 84h6v36h13v10H12v-10h13Z"/>' },
  kiritan: { at: [48, 88, 0.86], nose: 0, hair: `${BOB}M-22-20C-38-26-46-8-40 8-36-2-32-6-22-6Z`, thing: '<path d="M78 20h34v26H92l-9 9v-9h-5Z"/><path d="M85 28h20M85 37h13" stroke="var(--nb-light)" stroke-width="3.5"/>' },
  hall: { at: [40, 66], nose: 1, hair: BUN, thing: '<path d="M70 68 108 46v52L70 82ZM108 44h6v56h-6ZM76 84h9l4 20h-9ZM52 130c2-20 14-30 26-32l4 8c-10 4-15 12-15 24Z"/>' },
  tsumugi: { flip: true, at: [70, 48, 0.92], nose: 0, hair: `${LONG}M-16-28C-34-50-52-24-40 4-40-10-34-18-22-18Z`, thing: '<path d="M4 84h112v46H4Z"/><path d="M12 91h68v32H12Z" fill="var(--nb-light)" opacity=".7"/><path d="M34 114h26l-4-13H38ZM90 94h16v5H90ZM90 105h16v5H90Z" fill="currentColor"/><path d="M90 94h16v5H90ZM90 105h16v5H90Z" fill="var(--nb-light)" opacity=".5"/>' },
  metan: { at: [46, 92, 0.86], nose: 0, hair: BOB, thing: '<path d="M0 0h120v46c-10 8-22 2-30 2s-20 6-30 0-20 4-30 0S8 54 0 46ZM6 46h9v84H6ZM106 46h9v84h-9Z"/><path d="M84 124a12 5 0 1 0 .1 0Z"/>' },
};

const face = (nose: number, chin: number) =>
  `M-16 40C-16 28-25 14-25-2-25-19-13-28 1-28 14-28 22-21 22-11 21-6 21-4 22-2L${28 + nose} 7C${29 + nose} 11 25 11 24 11.5 26 13 26 15 23 16.5L12 18C6 26 9 34 13 44H-16Z`;
const jaw = (chin: number) => `M-10 12 21 17.5C25 18 25 20 ${21.5 + chin / 2} 21.5 ${24 + chin} 23 ${24 + chin} 27 ${20 + chin} 30 14 34 4 32-10 24Z`;

/** The picture inside `<svg viewBox="0 0 120 130">`. */
export function shadowOf(id: Actors): string {
  const look = LOOKS[id];
  if (!look) return '';
  const { at: [x, y, k = 1] = [56, 64], nose = 1, chin = 0 } = look;
  const body = `<path d="M-46 ${(134 - y) / k}C-46 44-28 38-16 34H9C24 38 38 46 38 ${(134 - y) / k}Z"/>`;
  const head = `<g transform="translate(${x} ${y}) scale(${look.flip ? -k : k} ${k})">${body}<path d="${face(nose, chin)}"/><path class="nb-jaw" d="${jaw(chin)}"/>${look.hair.split(/(?<=Z)/).map((d) => `<path d="${d}"/>`).join('')}${look.wire ? `<path d="${look.wire}" fill="none" stroke="currentColor" stroke-width="3.5"/>` : ''}</g>`;
  return `${head}<g class="nb-thing" stroke="var(--nb-light)" stroke-width="2.5" paint-order="stroke">${look.thing}</g>`;
}
