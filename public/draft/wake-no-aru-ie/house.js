/** わけのある家: what can be asked of the book (wake-no-aru-ie.json, made from src/data/wake-no-aru-ie.ts). */
export const FIRST = 1;
const START = Date.UTC(2026, 11, 22);
export const dateOf = (day) => {
  const d = new Date(START + (day - 1) * 86400000);
  return { month: d.getUTCMonth() + 1, date: d.getUTCDate() };
};
export function house({ last, lines, things, always }) {
  /** What a thing is on a day, or null when it is not there yet. */
  const stateOn = (id, day) => things[id]?.states.findLast((x) => x.day <= day) ?? null;
  /** Where a press leads: the day it came to be so, or from that day on to what led to it. Null where it only answers. */
  const behind = (id, day) => {
    const now = stateOn(id, day);
    if (!now || now.quiet || (now.later && day > now.day)) return null;
    return now.day < day && now.day > FIRST ? now.day : now.why;
  };
  return {
    LAST: last,
    THINGS: things,
    ALWAYS: always,
    stateOn,
    behind,
    /** The question a press asks on that day, or null when it leads straight back. */
    question: (id, day) => {
      const now = stateOn(id, day);
      return now?.day === day && now.ask && behind(id, day) !== null ? now : null;
    },
    /** What something says when it is blamed for the state of a thing and had nothing to do with it. */
    alibi: (state, blamed) => state.no?.[blamed] ?? things[blamed]?.only ?? always[blamed].only,
    quiet: (id, day) => {
      const now = stateOn(id, day);
      return now.quiet ?? (now.later && day > now.day ? now.later : `${things[id].name}は、前からここにある。`);
    },
    /** From the end of the thread the days run forward again: every one on which something happened. */
    onward: (day) => Object.keys(lines).map(Number).filter((d) => d > day),
    /** The lines between the days, each once: [the day, the day that led to it, the thread]. */
    ARCS: Object.values(things)
      .flatMap(({ thread, states }) => states.filter((x) => x.why).map((x) => [x.day, x.why, thread]))
      .filter(([a, b], i, all) => all.findIndex(([c, d]) => a === c && b === d) === i),
    /** The line of a day: on the others nothing changed. */
    lineOn: (day) => lines[day] ?? '変わりなし。',
  };
}
