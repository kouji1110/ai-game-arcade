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

/** poster: a notice; talk: people's words; log: a diary by the hour; form: names and values; machine: a terse record. */
export type UsoKind = 'poster' | 'talk' | 'log' | 'form' | 'machine';

export interface UsoDoc {
  kind: UsoKind;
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
