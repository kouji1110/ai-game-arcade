/**
 * 「のびるもちの上を歩くカメ」 (/lab/nobiru-mochi/): the ant on a rubber rope. A mochi START cm long grows by `grow` cm a second,
 * evenly all along, its left end staying put. The tortoise walks WALK cm a second along it, and is carried by what stretches
 * under him, so the share of the mochi behind him only goes up: (WALK / grow) ln(1 + grow t / START). Seconds and centimetres.
 */
export const START = 10;
export const GROW = 5;
export const WALK = 1;
export const SPEEDS = { min: 1, max: 8 } as const;

export const lengthAt = (t: number, grow = GROW): number => START + grow * t;
/** How much of the mochi he has behind him, 0 to 1. */
export const shareAt = (t: number, grow = GROW): number => Math.min(1, (WALK / grow) * Math.log1p((grow * t) / START));
/** When that share is `share`. */
export const timeAt = (share: number, grow = GROW): number => (START / grow) * Math.expm1((share * grow) / WALK);
/** When he is at the far end: it always comes. */
export const arrival = (grow = GROW): number => timeAt(1, grow);

/** 17秒 / 4分55秒 / 1時間2分 */
export function span(seconds: number): string {
  const s = Math.round(seconds);
  if (s < 60) return `${s}秒`;
  if (s < 3600) return `${Math.floor(s / 60)}分${s % 60}秒`;
  return `${Math.floor(s / 3600)}時間${Math.floor((s % 3600) / 60)}分`;
}
/** 27cm / 14.8m / 298m */
export const size = (cm: number): string => (cm < 100 ? `${Math.round(cm)}cm` : cm < 10_000 ? `${(cm / 100).toFixed(1)}m` : `${Math.round(cm / 100)}m`);
