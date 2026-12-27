/**
 * Whom one passes while falling down the hole of 町の地図 (machi-ana.ts). Pure: who turns up in which fall, when, and
 * where they are as seen from the one who falls. src/scripts/machi/ana-guests.ts draws them.
 */
import type { Fall } from './machi-ana';

export type Who = 'ura' | 'mikan' | 'kame' | 'maeme' | 'kasa' | 'kotatsu';
export interface Meet {
  who: Who;
  /** The second time that day, on the way back. */
  back?: boolean;
  when: (f: Fall, top: number, end: number) => boolean;
  seconds: number;
  say?: string;
}

/** Three stretches of the first way down. The last one begins so that its middle is at the core. */
const STRETCH = [0.92, 0.55, 0.2].map((part) => (f: Fall, top: number) => f.swings === 0 && f.y > top * part);
const SECONDS: Record<Who, number> = { ura: 3.4, mikan: 4.5, kame: 3.4, maeme: 3.6, kasa: 3.6, kotatsu: 3.4 };
/** The first fall, then these three in turn. 前のわたし needs a fall before this one. */
const FIRST: readonly Who[] = ['mikan', 'kame', 'ura'];
const LATER: readonly (readonly Who[])[] = [['kasa', 'maeme', 'kotatsu'], ['maeme', 'kame', 'ura'], ['mikan', 'kasa', 'maeme']];
const SAY: Partial<Record<Who, readonly string[]>> = { ura: ['あ、どうも。', 'そちらは、いま夜ですか。'], kasa: ['お先にどうぞ。'], kotatsu: ['出られなくて。'] };

/** `round` counts the falls from 1. */
export function meets(round: number): Meet[] {
  const who = round < 2 ? FIRST : LATER[(round - 2) % LATER.length]!;
  const list: Meet[] = who.map((w, i) => ({ who: w, when: STRETCH[i]!, seconds: SECONDS[w], say: SAY[w]?.[Math.floor((round - 1) / 2) % SAY[w].length] }));
  if (who.includes('ura')) list.push({ who: 'ura', back: true, when: (f, _top, end) => f.swings === 1 && f.v < 0 && f.y < end * 0.6, seconds: 3, say: 'また会いましたね。' });
  return list;
}

/** `dx` in widths of the figure, `dy` in heights of the window (plus = below). */
export interface Spot { dx: number; dy: number }
/** Out of sight, above or below. */
const FAR = 0.65;
const SIDE: Record<Who, number> = { ura: -0.62, mikan: 0.62, kame: -0.62, maeme: 0, kasa: -0.66, kotatsu: -0.7 };
/** How far below one is now, from 0 (they come) to 1 (they are gone). */
export function spot({ who, back }: Pick<Meet, 'who' | 'back'>, part: number): Spot {
  const p = Math.max(0, Math.min(1, part));
  const u = 2 * p - 1;
  // Quick to come and to go, slow while side by side.
  const past = -FAR * (0.2 * u + 0.8 * u ** 3);
  // Comes up from below, stays a while at `at`, and goes back there.
  const stays = (at: number, come: number) => {
    const out = p < come ? 1 - p / come : p > 1 - come ? (p - 1 + come) / come : 0;
    return at + (FAR - at) * out * out;
  };
  const dy = who === 'mikan' ? stays(0.01, 0.25) + Math.sin(p * 40) * 0.006
    // A long way below, and it stays that far.
    : who === 'maeme' ? stays(0.27, 0.2)
      // From the other side of the earth: up past us on the way there, down past us on the way back.
      : back ? -past : past;
  return { dx: SIDE[who], dy };
}
