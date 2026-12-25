/** How every specimen of マニアック図鑑 stands in its finished picture. The live one begins from exactly there, so nothing jumps. */
export interface Pose {
  turn: number;
  /** Looked at from above (+) or below (-), in radians. */
  up: number;
  /** Seen straight from above: a finger turns the thing itself, not the way we look. */
  flat: boolean;
  time: number;
}
const TURN: Record<string, number> = { iapetus: 1.35, miranda: 0.25, hyperion: 0.9, oumuamua: 0.5, chouchinankou: 0.3, demenigisu: 0.5, scalyfoot: 0.3, kumamushi: 5.2, houshanchu: 0.8, matsu: 0.4, sekkekkyuu: 0.2, kaze: 0.9 };
export const poseOf = (volume: 'uchuu' | 'umi' | 'mikuro', slug: string): Pose => ({
  turn: TURN[slug] ?? 0.5,
  up: volume === 'umi' ? -0.32 : slug === 'hexagon' ? 0 : slug === 'miranda' ? -0.42 : slug === 'nagashikaku' || slug === 'uzumaki' ? 0 : 0.25,
  flat: slug === 'hexagon',
  time: 3,
});
