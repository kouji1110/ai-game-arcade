interface GameLike {
  id: string;
  data: { title: string; publishedAt: Date; tags: readonly string[]; draft: boolean };
}

export interface TagCount {
  tag: string;
  count: number;
}


const TAG_LABELS: Readonly<Record<string, string>> = {
  action: 'アクション',
  arcade: 'アーケード',
  casual: '気軽に',
  puzzle: 'パズル',
  word: 'ことば',
  reflex: '反射神経',
  shooting: 'シューティング',
  strategy: '作戦',
  rhythm: 'リズム',
  racing: 'レース',
  platformer: 'プラットフォーマー',
  'one-button': 'ボタン1つ',
  'endless': '終わりなし',
  'brain-teaser': '頭の体操',
  'idle': '放置',
  'physics': '物理',
  'retro': 'レトロ',
  'touch': 'タッチ対応',
  kodomo: 'こどもも遊べる',
  minna: 'みんなで遊べる',
  management: 'お店',
  simulation: '育てる・見守る',
  card: 'カード',
  memory: '記憶',
  reading: '読むゲーム',
  'screen-reader': '読み上げ対応',
};

/** One-line notes shown on a tag's page, for tags whose meaning is not obvious from the label. */
const TAG_NOTES: Readonly<Record<string, string>> = {
  minna: 'スマホやタブレット1台を囲んで、2人以上で遊べるゲームです。人数は、ポスターの下に書いてあります。',
  'screen-reader':
    '画面を見なくても、キーボードと画面読み上げ（スクリーンリーダー）だけで最後まで遊べるゲームです。文字とボタンだけでできています。',
};

export function tagNote(tag: string): string | undefined {
  return TAG_NOTES[tag];
}

/** Non-draft games, newest first; ties broken by title. Returns a new array. */
export function publishedGames<T extends GameLike>(entries: readonly T[]): T[] {
  return entries
    .filter((g) => !g.data.draft)
    .toSorted(
      (a, b) =>
        b.data.publishedAt.getTime() - a.data.publishedAt.getTime() ||
        a.data.title.localeCompare(b.data.title, 'ja'),
    );
}

/** Tag usage counts, most used first; ties broken by tag name. */
export function collectTags(entries: readonly GameLike[]): TagCount[] {
  const counts = entries
    .flatMap((g) => g.data.tags)
    .reduce((acc, tag) => acc.set(tag, (acc.get(tag) ?? 0) + 1), new Map<string, number>());
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .toSorted((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/** Tags that actually narrow the list: a tag on every game filters nothing. */
export function narrowingTags(tags: readonly TagCount[], total: number): TagCount[] {
  return tags.filter(({ count }) => count < total);
}

/**
 * Tags nearly every game has. They stay on the game (and its tag page) but are left off the
 * cards, where a tag that every card wears tells the reader nothing.
 */
const QUIET_TAGS: ReadonlySet<string> = new Set(['touch']);

/** The tags worth printing on a game's card. */
export function cardTags(tags: readonly string[]): string[] {
  return tags.filter((t) => !QUIET_TAGS.has(t));
}

export function tagLabel(tag: string): string {
  return TAG_LABELS[tag] ?? tag;
}

/** First sentence of a description (up to and including 「。」), for one-line teasers. */
export function firstSentence(text: string): string {
  const end = text.indexOf('。');
  return end === -1 ? text : text.slice(0, end + 1);
}
