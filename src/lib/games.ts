interface GameLike {
  id: string;
  data: { title: string; publishedAt: Date; tags: readonly string[]; draft: boolean };
}

export interface TagCount {
  tag: string;
  count: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const TAG_LABELS: Readonly<Record<string, string>> = {
  action: 'アクション',
  arcade: 'アーケード',
  casual: 'カジュアル',
  puzzle: 'パズル',
  word: 'ことば',
  shooting: 'シューティング',
  strategy: 'ストラテジー',
  rhythm: 'リズム',
  racing: 'レース',
  platformer: 'プラットフォーマー',
  'one-button': 'ワンボタン',
  'endless': 'エンドレス',
  'brain-teaser': '頭の体操',
  'idle': '放置',
  'physics': '物理',
  'retro': 'レトロ',
  'touch': 'タッチ対応',
  management: 'お店',
  card: 'カード',
  memory: '記憶',
};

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

/** True when the game was published within the last `days` days. */
export function isNew(publishedAt: Date, now: Date, days = 7): boolean {
  return now.getTime() - publishedAt.getTime() <= days * DAY_MS;
}

export function tagLabel(tag: string): string {
  return TAG_LABELS[tag] ?? tag;
}
