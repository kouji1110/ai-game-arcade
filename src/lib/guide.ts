/**
 * A story in the drafts of an audio description (「せりふのない1分58秒」): `## <name>` begins a draft, its lines are
 * `<m:ss> <words>` (a sound of the film stands in ［ ］), `### <who> <when>` begins a letter between two drafts.
 * The room under a line is the time until the next one, so that silence can be seen.
 */
export interface Cue {
  /** 「0:38」. */
  at: string;
  sec: number;
  /** Seconds until the next line, or until the scene ends. */
  room: number;
  text: string;
  sound: boolean;
  /** Not in the draft before it (never set in the first). */
  fresh: boolean;
}
export type Block =
  | { kind: 'draft'; name: string; cues: Cue[] }
  | { kind: 'letter'; who: string; when: string; text: string[] }
  | { kind: 'say'; text: string };

/** The scene is this long. */
export const LENGTH = 118;

export function parseGuide(body: string): Block[] {
  const out: Block[] = [];
  let before: Set<string> | undefined;
  for (const block of body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const last = out.at(-1);
    const letter = /^###\s+(.+?)\s+(\S+)$/.exec(block);
    const draft = /^##\s+(.+)$/.exec(block);
    const cue = /^(\d+):(\d\d)\s+(.+)$/.exec(block);
    if (letter) out.push({ kind: 'letter', who: letter[1]!, when: letter[2]!, text: [] });
    else if (draft) {
      const old = out.findLast((b) => b.kind === 'draft');
      before = old && new Set(old.cues.map((c) => c.text));
      out.push({ kind: 'draft', name: draft[1]!, cues: [] });
    } else if (cue) {
      if (last?.kind !== 'draft') throw new Error(`A line of the guide stands outside a draft: ${block}`);
      const sec = Number(cue[1]) * 60 + Number(cue[2]);
      const prev = last.cues.at(-1);
      if (prev && prev.sec >= sec) throw new Error(`${block} comes after ${prev.at}`);
      if (prev) prev.room = sec - prev.sec;
      const text = cue[3]!;
      last.cues.push({ at: `${cue[1]}:${cue[2]}`, sec, room: LENGTH - sec, text, sound: text.startsWith('［'), fresh: before ? !before.has(text) : false });
    } else if (last?.kind === 'letter') last.text.push(block);
    else out.push({ kind: 'say', text: block });
  }
  return out;
}

/** What is being said at a moment: a line stays for as long as it takes to say it, then there is nothing. */
export function cueAt(cues: readonly Cue[], sec: number): Cue | undefined {
  const cue = cues.findLast((c) => c.sec <= sec);
  return cue && sec - cue.sec < Math.min(cue.room, 2 + cue.text.length / 6) ? cue : undefined;
}
