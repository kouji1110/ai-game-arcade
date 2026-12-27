/** 「いま、何分ありますか」: puts works of this site into a plan that fits the minutes and the people. */

export const WHO = ['hitori', 'kodomo', 'futari', 'minna'] as const;
export type Who = (typeof WHO)[number];
export const WHO_LABEL: Readonly<Record<Who, string>> = { hitori: 'ひとりで', kodomo: 'こどもと', futari: 'ふたりで', minna: 'みんなで' };

export const MINUTES = [5, 15, 30, 60] as const;
export type Minutes = (typeof MINUTES)[number];
/** An hour is more than a small child sits still for, and more than the site has for one. */
export const minutesFor = (who: Who): readonly Minutes[] => (who === 'kodomo' ? [5, 15, 30] : MINUTES);

export type Feel = 'action' | 'think' | 'word' | 'solve' | 'read' | 'watch' | 'touch' | 'talk';
/** The three buttons over the wall of games: drawing something and watching it live is done with the hands too. */
export const gameFeel = (feel: Feel): 'action' | 'think' | 'word' => (feel === 'think' || feel === 'word' ? feel : feel === 'solve' ? 'think' : 'action');
export interface Idea {
  /** `game:slug`, `story:slug`, `art:slug`, `tool:slug`, `uso:slug`, `mystery:slug`, `film:slug` or `page:path`. */
  ref: string;
  /** About how long it takes. */
  min: number;
  feel: Feel;
  /** People laughed at it (testers said so, not its maker). */
  laugh?: true;
  /** No clock, nobody waiting, nothing that is lost by being slow: のんびり on the wall of games. */
  calm?: true;
  say: Partial<Record<Who, string>>;
  /** From a day in Japan on, other words: something that ended (a vote, a serial) is not offered as if it went on. */
  then?: { from: string; say: Idea['say'] };
  /** Only from December to 7 January. */
  newYear?: true;
}

/** 部長の実況中継: on the radio for everybody, at 18 past every hour. */
export const LIVE_REF = 'live:bucho';
export const LIVE_AT = 18;
export const LIVE_MIN = 2;

export interface Slot {
  ref: string;
  /** Minutes after the plan starts. */
  at: number;
  min: number;
}

function rng(seed: number): () => number {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(list: readonly T[], rand: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const ideasFor = (ideas: readonly Idea[], who: Who): Idea[] => ideas.filter((i) => i.say[who]);

/** How many minutes may stay empty at the end. */
export const slackOf = (minutes: number): number => Math.max(1, Math.round(minutes * 0.1));

/** Works that fill between `minutes - slack` and `minutes`, no two of the same feel in a row. */
function fill(pool: readonly Idea[], minutes: number, slack: number, most: number): Idea[] | null {
  const taken: Idea[] = [];
  let steps = 0;
  const walk = (left: number): boolean => {
    if (left <= slack) return true;
    // A long search means this shuffle does not work out; the caller tries another.
    if (++steps > 4000 || taken.length >= most) return false;
    const last = taken.at(-1)?.feel;
    for (const idea of pool) {
      if (idea.min > left || idea.feel === last || taken.includes(idea)) continue;
      taken.push(idea);
      if (walk(left - idea.min)) return true;
      taken.pop();
    }
    return false;
  };
  return walk(minutes) ? taken : null;
}

/** How many works at most: a few that one settles into, not a heap of small ones. What small children play is short. */
const mostOf = (who: Who, minutes: number) => Math.round(minutes / (who === 'kodomo' ? 4 : 8)) + 1;
/** An hour is at most this many, the broadcast among them. For a whole company there are few long works: with seven it would be the same ones every time. */
export const hourMost = (who: Who): number => (who === 'minna' ? 9 : 7);
/** By chance, but the longer a work takes the sooner it is asked, so that an hour is not eleven small things. */
const longFirst = (list: readonly Idea[], rand: () => number): Idea[] =>
  list.map((i) => [rand() ** (1 / Math.min(i.min, 12) ** 1.4), i] as const).toSorted((a, b) => b[0] - a[0]).map(([, i]) => i);

const lined = (ideas: readonly Idea[], from: number): Slot[] => {
  let at = from;
  return ideas.map((i) => {
    const slot = { ref: i.ref, at, min: i.min };
    at += i.min;
    return slot;
  });
};

/**
 * The plan. The same people, minutes, seed and starting minute give the same plan. When the
 * radio goes over to the tortoise during it (not for small children), the plan is built round that.
 */
export function makePlan(ideas: readonly Idea[], who: Who, minutes: number, seed: number, startMinute?: number): Slot[] {
  const pool = ideasFor(ideas, who);
  const slack = slackOf(minutes);
  const until = startMinute === undefined ? 0 : (LIVE_AT - startMinute + 60) % 60;
  const live = startMinute !== undefined && who !== 'kodomo' && minutes >= 15 && until >= 3 && until + LIVE_MIN <= minutes - 3;
  const hour = minutes >= 60;
  const most = hourMost(who);
  for (let n = 0; n < 40; n++) {
    const order = (hour ? longFirst : shuffled)(pool, rng(seed * 101 + n));
    if (live && n < 20) {
      const early = hour ? Math.min(most - 2, Math.max(1, Math.round(((most - 1) * until) / minutes))) : mostOf(who, until);
      const first = fill(order, until, 1, early);
      const rest = first && fill(order.filter((i) => !first.includes(i)), minutes - until - LIVE_MIN, slack, hour ? most - 1 - early : mostOf(who, minutes - until));
      if (first && rest) return [...lined(first, 0), { ref: LIVE_REF, at: until, min: LIVE_MIN }, ...lined(rest, until + LIVE_MIN)];
      continue;
    }
    const all = fill(order, minutes, slack, hour ? most : mostOf(who, minutes));
    if (all) return lined(all, 0);
  }
  return [];
}

/** Another work in place of slot `index`: no longer than the room there is, and not much shorter. */
export function swapSlot(plan: readonly Slot[], index: number, ideas: readonly Idea[], who: Who, minutes: number, turn: number): Slot[] {
  const slot = plan[index];
  if (!slot || slot.ref === LIVE_REF) return [...plan];
  // Up to the next fixed point: the live broadcast, or the end.
  const liveAt = plan.findIndex((s, i) => i > index && s.ref === LIVE_REF);
  const group = plan.slice(index + 1, liveAt < 0 ? undefined : liveAt);
  const limit = liveAt < 0 ? minutes : plan[liveAt].at;
  const room = limit - slot.at - group.reduce((n, s) => n + s.min, 0);
  const used = new Set(plan.map((s) => s.ref));
  const feelOf = (ref?: string) => ideas.find((i) => i.ref === ref)?.feel;
  const near = [feelOf(plan[index - 1]?.ref), feelOf(plan[index + 1]?.ref)];
  const fits = ideasFor(ideas, who).filter((i) => !used.has(i.ref) && i.min <= room);
  const good = fits.filter((i) => i.min >= room - 3 && !near.includes(i.feel));
  const longest = Math.max(0, ...fits.map((i) => i.min));
  const choice = good.length ? good : fits.filter((i) => i.min >= longest - 2);
  if (!choice.length) return [...plan];
  const next = choice[turn % choice.length];
  let at = slot.at + next.min;
  return plan.map((s, i) => {
    if (i === index) return { ref: next.ref, at: slot.at, min: next.min };
    if (i <= index || (liveAt >= 0 && i >= liveAt)) return s;
    const moved = { ...s, at };
    at += s.min;
    return moved;
  });
}

export const planEnd = (plan: readonly Slot[]): number => Math.max(0, ...plan.map((s) => s.at + s.min));

/** The works of a plan for a link. The live broadcast stays out: it is at another moment for a friend. */
export function planCode(plan: readonly Slot[]): string {
  return plan
    .filter((s) => s.ref !== LIVE_REF)
    .map((s) => s.ref.replace(':', '.'))
    .join('~');
}

export function planFromCode(code: string, ideas: readonly Idea[], who: Who): Slot[] {
  const found = code
    .split('~')
    .slice(0, 12)
    .flatMap((part) => ideas.find((i) => i.ref === part.replace('.', ':') && i.say[who]) ?? []);
  return lined([...new Set(found)], 0);
}

export const parseWho = (v: string | null): Who | undefined => WHO.find((w) => w === v);
export const parseMinutes = (v: string | null): Minutes | undefined => MINUTES.find((m) => String(m) === v);

/** 「9:05」 in Japan, `add` minutes after `ms`. */
export function clockAt(ms: number, add = 0): string {
  const d = new Date(ms + add * 60_000 + 9 * 3_600_000);
  return `${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

/* ---------- The plan under way, kept in this tab only (sessionStorage) ---------- */

export { PLAN_KEY } from './storage-keys';
export interface Running {
  who: Who;
  minutes: Minutes;
  start: number;
  plan: Slot[];
  items: { href: string; title: string }[];
  /** Addresses opened so far. */
  opened: string[];
}

export function parseRunning(raw: string | null, now: number): Running | null {
  try {
    const v = JSON.parse(raw ?? '') as Running;
    const ok = parseWho(v.who) && parseMinutes(String(v.minutes)) && Number.isFinite(v.start) && Array.isArray(v.plan) && Array.isArray(v.opened);
    if (!ok || !Array.isArray(v.items) || !v.items.length || v.items.length !== v.plan.length) return null;
    if (!v.items.every((i) => typeof i.href === 'string' && i.href.startsWith('/') && typeof i.title === 'string')) return null;
    // An evening later it is over.
    return now - v.start < 4 * 3_600_000 ? v : null;
  } catch {
    return null;
  }
}

/** Where `path` stands in the plan, and what comes after it. */
export function whereIn(run: Running, path: string): { n: number; next?: { href: string; title: string } } | null {
  const i = run.items.findIndex((item) => item.href.split('#')[0] === path);
  return i < 0 ? null : { n: i + 1, next: run.items[i + 1] };
}
