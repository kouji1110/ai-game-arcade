/** What the clock does in the rooms of the gallery. Apart from `gallery-rooms.ts`, so that the page's script brings no pictures with it. */
export const hourInJapan = (now: number): number => (Math.floor(now / 3_600_000) + 9) % 24;

/** From ten at night to six in the morning the rooms are dark, and only the guard is there. */
export const isShut = (hour: number): boolean => hour >= 22 || hour < 6;

/** Whose turn it is in a room: a number for its list of works. Another person every hour, everybody once in a while. */
export const turnOf = (room: number, now: number, works: number): number => (Math.floor(now / 3_600_000) + room * 3) % works;
