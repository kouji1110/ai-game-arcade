/**
 * What passes over the roofs while one rides 3番バス: something every minute, by the clock, so that everybody sees the same.
 * Over the dusk (machi-bus-sora.css), so its colours hold at night. A new thing goes at the end of its list; 160×110, it flies to the left.
 */
const s = (d: string, stroke: string, w = 4) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const f = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
const c = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const bird = (x: number, y: number, turn = 1) => `<g transform="translate(${x} ${y}) scale(${turn} 1)">${s('M-13-6Q-5-9 0 0Q5-9 13-6', '#3a4152')}</g>`;

export interface Passer { id: string; art: string }
export const DAY: readonly Passer[] = [
  { id: 'kamihikouki', art: f('M10 58L138 20L74 72Z', '#ffffff') + f('M74 72L138 20L88 92Z', '#dfe5ea') + f('M74 72L88 92L70 84Z', '#b9c4cc') },
  // One of them has turned round.
  { id: 'tori', art: bird(20, 56) + bird(44, 40) + bird(68, 26) + bird(92, 40) + bird(116, 54) + `<g transform="translate(142 82) rotate(-14)">${bird(0, 0, -1)}${c(8, -2, 2.6, '#e4572e')}</g>` },
  { id: 'boushi', art: f('M18 68Q80 40 144 60Q150 72 132 76Q80 66 30 84Q14 80 18 68Z', '#f0dba0') + f('M50 58Q50 24 84 22Q112 24 112 54Q80 50 50 58Z', '#f0dba0') + f('M50 58Q80 48 112 54V44Q80 38 50 48Z', '#c9432e') },
  { id: 'fuusen', art: s('M80 60Q74 78 80 92', '#6b7280', 2.5) + f('M80 4Q108 6 104 34Q100 54 80 60Q60 54 56 34Q52 6 80 4Z', '#e4572e') + s('M68 16Q64 24 66 32', '#ffb09a') + f('M60 90h40v18h-40Z', '#fffdf4') + s('M60 90l20 11 20-11', '#b9b09c', 2.5) },
  { id: 'shatsu', art: f('M20 44L56 22Q74 34 94 20L138 34L132 58L110 54L116 100L48 104L50 60L28 66Z', '#ffffff') + s('M58 58h50M56 72h54M54 86h58', '#7fb0d8', 5) + f('M54 20l5-14h6l-3 18ZM92 18l1-15h6l1 17Z', '#e9b949') },
];
export const NIGHT: readonly Passer[] = [
  // Asleep, and steering none of it.
  { id: 'futon', art: f('M12 70Q50 50 84 66T150 56L146 82Q112 90 82 82T14 90Z', '#ffffff') + c(34, 54, 14, '#f0c49c') + f('M20 50Q22 36 36 38Q50 42 47 56Q36 44 20 50Z', '#3a2a3a') + s('M28 56q4 3 7 0', '#3a2a3a', 2.4) + f('M48 58Q90 34 148 48L150 68Q100 66 50 74Z', '#d6496a') + c(74, 60, 5, '#f7d264') + c(100, 54, 5, '#f7d264') + c(126, 56, 5, '#f7d264') },
  { id: 'yakan', art: f('M36 48Q36 26 66 26Q96 26 96 48L102 82Q66 94 30 82Z', '#e2a92c') + s('M46 26Q66 0 86 26', '#7a4a2c', 6) + c(66, 22, 5, '#7a4a2c') + f('M98 54L124 40L128 48L101 70Z', '#e2a92c') + c(138, 40, 9, '#e8ecf8') + c(150, 48, 7, '#cfd6ec') + s('M48 52q-3 10-1 20', '#f7dc8a', 5) },
  { id: 'fukurou', art: f('M80 34Q46 4 16 14Q34 20 40 34Q56 54 80 52ZM80 34Q114 4 146 14Q128 20 120 34Q106 54 80 52Z', '#a8683a') + f('M60 30L64 14L74 22H88L98 14L100 32Q104 66 80 70Q56 66 60 30Z', '#c58a52') + c(72, 36, 8, '#fff') + c(89, 36, 8, '#fff') + c(71, 37, 3.4, '#2a1f2d') + c(88, 37, 3.4, '#2a1f2d') + f('M77 43h7l-3 7Z', '#f4b62e') + s('M74 70v14M88 70v14', '#f4b62e') + f('M58 84h46v24H58Z', '#e8c892') + s('M81 84v24M58 95h46', '#c9432e', 3.5) },
  { id: 'mado', art: s('M80 8Q50 30 58 50M80 8Q80 30 80 48M80 8Q110 30 102 50', '#cfd6ec', 2.5) + c(58, 16, 14, '#e4572e') + c(80, 10, 14, '#f4b62e') + c(102, 16, 14, '#4a9c94') + f('M46 66L80 44L114 66V104H46Z', '#6b5a8c') + f('M40 68L80 40L120 68L114 74L80 50L46 74Z', '#c9432e') + f('M62 72h36v22H62Z', '#ffd86a') + c(80, 84, 7, '#3a2a3a') + f('M70 94q10-12 20 0Z', '#3a2a3a') },
  { id: 'hoshi', art: f('M34 42l7 15 16 1-13 10 5 16-15-9-14 9 4-16-12-10 16-1Z', '#ffe07a') + s('M62 56L108 40M64 70L140 48M58 82L104 72', '#ffe07a99', 5) },
];
/** A new one starts every minute and takes this long to cross. */
export const EVERY = 60_000;
export const CROSSING = 44_000;
/** Who is in the sky at `ms`, and how far across (0 to 1); nobody between two of them. */
export function passerAt(ms: number, night: boolean): { passer: Passer; far: number; n: number } | null {
  const n = Math.floor(ms / EVERY);
  const into = ms - n * EVERY;
  if (into >= CROSSING) return null;
  const list = night ? NIGHT : DAY;
  return { passer: list[((n % list.length) + list.length) % list.length], far: into / CROSSING, n };
}
