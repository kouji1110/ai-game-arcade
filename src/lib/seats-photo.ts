/**
 * 「木戸さんの席」: the photograph itself. Everybody stands where the last plan has put them, seen from the chair
 * the picture was taken from: the plan's left is its right, and who sits nearest to the door is furthest away.
 * Nothing in it is new: what somebody holds or does here, a line of the story has said before.
 */
import { placeOf, type Draft } from './seats';

const INK = '#14204f', BLUE = '#2f4fb8', PALE = '#cdd9ff', RED = '#d92b2b';
type Hair = 'short' | 'side' | 'bald' | 'bun' | 'bob' | 'long' | 'crop' | 'grey' | 'perm';
interface Look { hair: Hair; wear: string; skirt?: boolean; eyes?: 'shut' | 'left' | 'right' | 'down'; mouth?: 'full' | 'open' | 'flat'; does?: 'karaage' | 'chopsticks' | 'speech' | 'bride' | 'reach'; glasses?: boolean }
const suit = (hair: Hair, more: Partial<Look> = {}): Look => ({ hair, wear: INK, ...more });
const dress = (hair: Hair, wear: string, more: Partial<Look> = {}): Look => ({ hair, wear, skirt: true, ...more });
/** Who looks how. Somebody not named here would stop the build (tests/seats.test.ts). */
export const LOOKS: Readonly<Record<string, Look>> = {
  大河原: suit('bald', { glasses: true }), 沢: suit('side'), 桑田: suit('grey'), 平井: dress('bob', PALE), 内海: suit('short', { glasses: true }),
  久我: suit('grey', { mouth: 'flat' }), 水野: dress('bun', BLUE), 寺尾: suit('side', { glasses: true }), 北見: dress('bob', '#7f97e6'), 児玉: suit('bald'),
  須藤: suit('crop', { mouth: 'open' }), 柏: suit('short'), 江口: suit('crop', { does: 'chopsticks', eyes: 'right' }), 米倉: suit('side', { mouth: 'open' }), 宮下: suit('short', { glasses: true }), 早川: suit('crop'),
  芦田: dress('long', PALE), 野村: dress('bun', '#7f97e6', { mouth: 'open' }), 倉橋: dress('bob', BLUE), 相川: dress('long', '#f5f1e6'), 岸: dress('bun', PALE, { mouth: 'open' }),
  父: suit('side', { does: 'speech' }), 母: dress('perm', INK, { does: 'reach', eyes: 'left' }), 祖母: dress('perm', '#8b97bf', { eyes: 'shut', mouth: 'full' }), 姉: dress('long', BLUE),
  新婦の父: suit('grey', { mouth: 'flat' }), 新婦の母: dress('bun', INK), 弟: suit('crop', { eyes: 'down' }), 新婦の祖母: dress('perm', '#8b97bf'),
  本間: suit('bald', { mouth: 'flat' }), 滝: dress('perm', INK, { mouth: 'flat' }),
  遠山: suit('short', { does: 'karaage', mouth: 'full' }), 三好: dress('bun', '#ffffff', { does: 'bride' }),
};
const SKIN = ['#ffdccb', '#f8cdb8', '#f1c0a6'] as const;

/** One person, head at (0,0), a head 40 high. */
function person(l: Look, n: number): string {
  const skin = SKIN[n % 3]!;
  const hair = l.hair === 'grey' || l.hair === 'perm' ? '#aab4d6' : n % 4 === 1 ? '#3b3357' : '#1b1f3a';
  const p = (d: string, c: string, more = '') => `<path d="${d}" fill="${c}"${more}/>`;
  const s = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  let o = '';
  if (l.does === 'bride') o += p('M-20 -20C-46 8-50 60-54 260H54C50 60 46 8 20 -20Z', '#ffffff', ' opacity=".75"');
  if (l.hair === 'long') o += p('M-21 -6C-24 20-24 34-21 44H21C24 34 24 20 21 -6Z', hair);
  // body
  o += p(l.skirt ? 'M-8 22L-30 32C-40 38-42 70-42 260H42C42 70 40 38 30 32L8 22Z' : 'M-8 22L-34 32C-45 38-46 70-46 260H46C46 70 45 38 34 32L8 22Z', l.wear, ' stroke="#0c1538" stroke-width="1.6"');
  if (l.skirt) o += p('M-13 24Q0 46 13 24L8 16H-8Z', skin);
  else o += p('M-12 23L0 60L12 23L6 18H-6Z', '#fff') + p('M-4 30H4L6 52L0 60L-6 52Z', n % 3 === 0 ? RED : n % 3 === 1 ? '#ffffff' : PALE, ' stroke="#0c1538" stroke-width="1"');
  o += p('M-7 10H7V25Q0 31-7 25Z', skin);
  // head
  o += `<ellipse rx="17" ry="20.5" fill="${skin}"/><ellipse cx="-17" cy="2" rx="3.4" ry="5" fill="${skin}"/><ellipse cx="17" cy="2" rx="3.4" ry="5" fill="${skin}"/>`;
  const HAIR: Record<Hair, string> = {
    short: 'M-18 0C-24-30 24-32 18 0L14 -9C4 -8-4 -12-8 -14C-10 -9-15 -8-18 0Z',
    side: 'M-18 0C-24-28 18-34 19 -2L15 -10C2 -9-6 -12-12 -16L-15 -8Z',
    crop: 'M-18 -3C-20-27 20-27 18 -3L15 -11H-15Z',
    grey: 'M-18 1C-23-28 23-28 18 1L14 -11C4 -15-4 -15-14 -11Z',
    bald: 'M-18 4L-19 -8L-14 -11L-15 1ZM18 4L19 -8L14 -11L15 1Z',
    bun: 'M-18 1C-24-29 24-29 18 1C15 -10 4 -13 0 -14C-4 -13-15 -10-18 1ZM-7 -17A9.5 8 0 1 1 7 -17Z',
    bob: 'M-19 14C-27-32 27-32 19 14L14 10C17 -4 10 -10 0 -11C-10 -10-17 -4-14 10Z',
    long: 'M-19 10C-26-31 26-31 19 10L15 -2C10 -10 2 -12-4 -15C-8 -8-14 -6-15 -2Z',
    perm: 'M-19 6C-28 2-26-10-20 -12C-22-24-8-28 0 -25C8 -28 22-24 20 -12C26 -10 28 2 19 6L14 -8C6 -12-6 -12-14 -8Z',
  };
  o += p(HAIR[l.hair], hair);
  const dx = l.eyes === 'left' ? -3.5 : l.eyes === 'right' ? 3.5 : 0;
  const dy = l.eyes === 'down' ? 3 : 0;
  if (l.eyes === 'shut') o += s('M-10 1Q-7 4-4 1M4 1Q7 4 10 1', INK, 1.8);
  else o += `<circle cx="${-6.5 + dx}" cy="${1 + dy}" r="2" fill="${INK}"/><circle cx="${6.5 + dx}" cy="${1 + dy}" r="2" fill="${INK}"/>`;
  if (l.glasses) o += `<g fill="none" stroke="${INK}" stroke-width="1.6"><rect x="-13" y="-4" width="11" height="9" rx="3"/><rect x="2" y="-4" width="11" height="9" rx="3"/><path d="M-2 0H2"/></g>`;
  if (l.mouth === 'full') o += `<ellipse cx="11" cy="9" rx="6" ry="5.5" fill="#f6ab90"/>` + s('M-4 11Q0 12 3 10', INK, 1.8);
  else if (l.mouth === 'open') o += p('M-6 9H6Q5 16 0 16Q-5 16-6 9Z', '#8e2436');
  else o += s(l.mouth === 'flat' ? 'M-5 12H5' : 'M-6 10Q0 15 6 10', INK, 1.8);
  // what they hold
  const karaage = (x: number, y: number) => `<path d="M${x - 7} ${y + 3}q-3-9 5-9q3-5 8-1q7 1 4 8q-1 6-9 5q-6 1-8-3Z" fill="#c9772f" stroke="#7b3d17" stroke-width="1.4"/>`;
  const fist = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="6" fill="${skin}" stroke="#0c1538" stroke-width="1"/>`;
  if (l.does === 'karaage') o += karaage(-13, 48) + karaage(0, 46) + karaage(13, 48) + karaage(-6, 38) + karaage(7, 37) + p('M-32 54H32Q26 66 12 66H-12Q-26 66-32 54Z', '#fff', ' stroke="#14204f" stroke-width="1.6"') + fist(-30, 60) + fist(30, 60);
  if (l.does === 'chopsticks') o += s('M34 52L44 14M38 54L50 17', RED, 2.4) + karaage(46, 12) + fist(35, 52);
  if (l.does === 'speech') o += p('M-20 42H20V74H-20Z', '#fff', ' stroke="#14204f" stroke-width="1.6"') + s('M12 48V68M5 48V66M-2 48V68M-9 48V60', INK, 1.4) + fist(-21, 62) + fist(21, 62);
  if (l.does === 'reach') o += s('M-34 44L-52 24', l.wear, 15) + fist(-56, 19);
  if (l.does === 'bride') o += s('M-17 -13Q0 -25 17 -13', '#fff', 5) + `<g fill="${RED}"><circle cx="-8" cy="58" r="7"/><circle cx="6" cy="55" r="7"/><circle cx="0" cy="66" r="7"/></g>` + fist(-4, 76);
  return o;
}

/** Everybody but the one who took it, from the back to the front: who, where, how large. */
export function places(last: Draft): { who: string; x: number; y: number; size: number }[] {
  const at = [...last.seats].filter(([, seat]) => seat.startsWith('集合写真')).map(([who, seat]) => ({ who, ...placeOf(seat) }));
  const rows = [...new Set(at.map((p) => p.y))].sort((a, b) => b - a);
  return rows.flatMap((y, r) => {
    const row = at.filter((p) => p.y === y).sort((a, b) => b.x - a.x);
    const size = 0.8 + r * 0.075;
    const gap = 92 + r * 7;
    return row.map((p, i) => ({ who: p.who, size, x: 360 + (i - (row.length - 1) / 2) * gap + (r % 2 ? 1 : -1) * gap * (row.length === 6 ? 0.22 : 0), y: 112 + r * 63 }));
  });
}

/** What is inside the <svg viewBox="0 0 720 500">. */
export function photoOf(last: Draft): string {
  let o = `<rect width="720" height="500" fill="#8ea4ea"/><path d="M0 0H720V46H0Z" fill="#a9baf0"/><path d="M0 46H720" stroke="#fff" stroke-width="3"/>`;
  // the door the food comes through, half open, and the green light over it
  o += `<path d="M560 64H690V330H560Z" fill="#fff"/><path d="M574 78H676V330H574Z" fill="${INK}"/><path d="M574 78L620 92V330H574Z" fill="${PALE}"/><circle cx="597" cy="128" r="9" fill="${INK}"/><rect x="588" y="34" width="74" height="22" rx="3" fill="#2f8f63"/><text x="625" y="50" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">出口</text>`;
  places(last).forEach((p, i) => {
    const l = LOOKS[p.who];
    if (!l) throw new Error(`No face for ${p.who}`);
    o += `<g data-who="${p.who}" transform="translate(${p.x.toFixed(1)} ${p.y}) scale(${p.size.toFixed(3)})"><g class="sk-guest">${person(l, i)}</g></g>`;
  });
  return o;
}
