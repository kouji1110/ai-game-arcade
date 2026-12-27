/**
 * 「地球をひと回りするひも」 (/lab/himo/): a rope laid tight round the earth is made longer by a little. Lifted evenly it stands
 * L/2π off the ground, whatever it goes round; pulled up at one point it goes far higher. All lengths are metres. The earth is
 * a smooth ball here and the rope neither stretches nor sags.
 */
/** Round the earth: 40,000 km. */
export const ROUND = 4e7;
export const EARTH = ROUND / (2 * Math.PI);

/** How far off the ground a rope stands that is `more` metres longer than what it goes round. */
export const gap = (more: number): number => more / (2 * Math.PI);

/** The rope pulled up at one point: it leaves the ball `touch` metres away on both sides, and the top is `high` above it. */
export function peak(more: number, r = EARTH): { high: number; touch: number } {
  const want = more / (2 * r);
  // tan a − a, by its series where the difference would be lost in the rounding.
  const spare = (a: number) => (a < 0.02 ? a ** 3 / 3 + (2 * a ** 5) / 15 : Math.tan(a) - a);
  let [lo, hi] = [0, Math.PI / 2 - 1e-9];
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (spare(mid) < want) lo = mid;
    else hi = mid;
  }
  return { high: (r * 2 * Math.sin(lo / 2) ** 2) / Math.cos(lo), touch: r * lo };
}

/** Who can go under, by how much room (metres) they need. The cat keeps low. */
export const GUESTS = [
  { id: 'ari', name: 'アリ', needs: 0.005 },
  { id: 'mikan', name: 'みかん', needs: 0.06 },
  { id: 'neko', name: 'ねこ', needs: 0.14 },
] as const;
export const largest = (room: number) => GUESTS.findLast((g) => g.needs <= room);

/** Other things to lay the rope round. `across` is the diameter. */
export const BALLS = [
  { id: 'mikan', name: 'みかん', across: 0.07 },
  { id: 'ball', name: 'サッカーボール', across: 0.22 },
  { id: 'kanransha', name: '観覧車', across: 100 },
  { id: 'earth', name: '地球', across: EARTH * 2 },
  { id: 'mokusei', name: '木星', across: 142_984_000 },
] as const;

/** Added at one point: how much, and what stands beside it to show how high that is. */
export const ADDS = [0.001, 0.01, 0.1, 1, 10] as const;
export const TALL = [
  { id: 'neko', name: 'ねこ', high: 0.25 },
  { id: 'hito', name: '大人', high: 1.7 },
  { id: 'ie', name: '2階建ての家', high: 8 },
  { id: 'biru', name: '30階建てのビル', high: 110 },
  { id: 'tawa', name: '東京タワー', high: 333 },
] as const;
/** The two that say most beside a rope `high` up: the largest that is lower, and the one before it. */
export const beside = (high: number) => TALL.filter((t) => t.high <= high * 1.2).slice(-2);

/** 1mm / 10cm / 1m */
export const short = (m: number): string => (m < 0.01 ? `${Math.round(m * 1000)}mm` : m < 1 ? `${Math.round(m * 100)}cm` : `${Math.round(m)}m`);
/** 22cm / 314m / 4万km */
export function long(m: number): string {
  if (m < 1) return `${Math.round(m * 100)}cm`;
  if (m < 1000) return `${Math.round(m)}m`;
  const km = m / 1000;
  return km < 10_000 ? `${Math.round(km)}km` : `${Math.round(km / 10_000)}万km`;
}
