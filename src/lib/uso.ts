/**
 * うそさがし: a small mystery for one reader. Everything written in the documents is true or an
 * honest mistake, except one line that its speaker knows to be false. The reader picks two
 * lines that cannot both hold: the lie, and a record that breaks it.
 *
 * The cases live in src/data/uso/. The answer travels sealed (src/lib/sealed.ts) and is only
 * opened in the browser when two lines are compared.
 */
export interface UsoLine {
  id: string;
  /** Who says it, in a hearing. */
  who?: string;
  /** The time of a record, or the name of a field. */
  at?: string;
  text: string;
}

/**
 * What sort of paper a record is; it is set accordingly (src/components/UsoPaper.astro, src/styles/uso-papers.css).
 * denchu: a child's notice on a pole; kisoku: a painted board of rules; harigami: a notice in a corridor;
 * kikitori: the town hall's interview form; jidoukai: the one children made; denwa: a telephone note;
 * daichou: a ledger, written upright between its lines; note: a notebook; genkou: a composition, one letter a square;
 * kenshin: the card of a health check; hikae: the carbon copy of a job; bihin: a list in a ring binder;
 * kansoku: the strip the hut prints.
 */
export type UsoKind =
  | 'denchu' | 'kisoku' | 'harigami' | 'kikitori' | 'jidoukai' | 'denwa' | 'daichou' | 'note' | 'genkou' | 'kenshin' | 'hikae' | 'bihin' | 'kansoku';

export interface UsoDoc {
  kind: UsoKind;
  /** Two or three letters for the row that leads from one record to the next. */
  tab: string;
  title: string;
  /** Who wrote it, and when. */
  from: string;
  lines: UsoLine[];
}

export interface UsoAnswer {
  lie: string;
  /** Any of these, together with the lie, settles it. */
  proofs: string[];
  /** Why a line is neither the lie nor its proof. */
  notes: Record<string, string>;
  /** Pairs that deserve words of their own, under pairKey(). */
  pairs: Record<string, string>;
  hints: string[];
}

export interface UsoCase {
  slug: string;
  /** What the other posters call it on /mysteries/ (at most 5 letters). */
  nick: string;
  title: string;
  summary: string;
  publishedAt: string;
  draft: boolean;
  aiTools: string[];
  minutes: number;
  /** The question, and why it matters. */
  intro: string[];
  /** What is known to be off in this town: true, and not to be picked. */
  quirks: string[];
  docs: UsoDoc[];
  answer: UsoAnswer;
}

export { USO_KEY } from './storage-keys';

/** Records that are written from top to bottom. The page finds their height (src/scripts/uso.ts). */
export const USO_UPRIGHT: ReadonlySet<UsoKind> = new Set(['daichou', 'genkou', 'kisoku']);

/** Consecutive lines of one speaker stand under one name. */
export function byWho(lines: readonly UsoLine[]): { who?: string; lines: UsoLine[] }[] {
  const out: { who?: string; lines: UsoLine[] }[] = [];
  for (const line of lines) {
    const last = out.at(-1);
    if (last && last.who === line.who) last.lines.push(line);
    else out.push({ who: line.who, lines: [line] });
  }
  return out;
}

/** The hand a record is written in, where somebody wrote it by hand (scripts/uso-fonts.mts); the rest is set in type. */
export const USO_HANDS: Partial<Record<UsoKind, UsoHand>> = {
  denchu: 'marker', harigami: 'marker', jidoukai: 'child', genkou: 'child', kikitori: 'pen', denwa: 'pen', note: 'marker',
};
export type UsoHand = 'marker' | 'child' | 'pen';

export function pairKey(a: string, b: string): string {
  return [a, b].toSorted().join('+');
}

export interface Verdict {
  solved: boolean;
  /** How many of the two lines belong to the answer. */
  right: 0 | 1 | 2;
  say: string[];
}

/** What to say about two picked lines. */
export function judge(answer: UsoAnswer, a: string, b: string): Verdict {
  const picked = [a, b];
  const hasLie = picked.includes(answer.lie);
  const proof = picked.filter((id) => answer.proofs.includes(id)).length;
  if (hasLie && proof > 0) return { solved: true, right: 2, say: [] };
  const own = answer.pairs[pairKey(a, b)];
  const right = hasLie || proof > 0 ? 1 : 0;
  const head = right ? '2行のうち、1行は当たっています。' : 'この2行は、どちらも、うそではありません。';
  if (own) return { solved: false, right, say: [own] };
  // Say why the other line does not count, never which line was right.
  const notes = picked.map((id) => answer.notes[id]).filter((n): n is string => Boolean(n));
  return { solved: false, right, say: [head, ...(right ? [] : notes)] };
}

export interface UsoState {
  tries: number;
  hints: number;
  /** found: worked it out; shown: asked for the answer. */
  done: '' | 'found' | 'shown';
}

export function parseUso(raw: string | null): Record<string, UsoState> {
  try {
    const all: unknown = JSON.parse(raw ?? '{}');
    if (!all || typeof all !== 'object' || Array.isArray(all)) return {};
    const count = (n: unknown) => (Number.isInteger(n) && (n as number) >= 0 ? (n as number) : 0);
    return Object.fromEntries(
      Object.entries(all as Record<string, Partial<UsoState> | null>).map(([slug, s]) => [
        slug,
        { tries: count(s?.tries), hints: count(s?.hints), done: s?.done === 'found' || s?.done === 'shown' ? s.done : '' },
      ]),
    );
  } catch {
    return {};
  }
}

/** The line to send to a friend; it gives nothing away. */
export function usoResult(title: string, { tries, hints }: UsoState): string {
  const how = hints ? `ヒント${hints}つ` : 'ヒントなし';
  return `うそさがし「${title}」\n${tries}回目で、うそを見つけた（${how}）`;
}

/** The handwritings of one case, cut to its letters: public/uso/<slug>-<hand>.woff2 (scripts/uso-fonts.mts). */
export function usoFaces(base: string, item: Pick<UsoCase, 'slug' | 'docs'>): string {
  const head = base.endsWith('/') ? base : `${base}/`;
  const hands = [...new Set(item.docs.flatMap((d) => USO_HANDS[d.kind] ?? []))];
  return hands
    .map((h) => `@font-face{font-family:'Uso ${h}';src:url('${head}uso/${item.slug}-${h}.woff2') format('woff2');font-display:swap}`)
    .join('');
}
