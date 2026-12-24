import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  activeDays,
  formatLogDate,
  headlineOf,
  groupByDate,
  inlineHtml,
  kindsOf,
  MISTAKE_KINDS,
  caughtBefore,
  mistakesOf,
  parseDevlog,
  worksByDay,
  type PlainMistake,
  plainTitle,
} from '../src/lib/devlog';
import { logDayPath, logEntryPath, logMistakesPath, logPath } from '../src/lib/paths';

const SAMPLE = `# 開発日誌

書式:

\`\`\`
## YYYY-MM-DD 種別
- やったこと:
\`\`\`

---

## 2026-12-10 サイト立ち上げ
- やったこと: サイトを作成。
- 判断の理由: 仕組みを優先した。
- 次にやること・残課題:
  - ゲームを増やす
  - OGP画像
    - PNG で

## 2026-12-11 ゲーム作成「テスト」（test）
- やったこと:
  - \`npm run new-game\` で作成
    続きの行
- 判断の理由：別ジャンルにした。
- 補足だけの行

## 2026-12-11 新コンテンツ「読み物」開始・短編
- やったこと: 書いた。
`;

describe('parseDevlog', () => {
  const entries = parseDevlog(SAMPLE);

  it('skips the format guide and reads every entry in order', () => {
    expect(entries.map((e) => e.date)).toEqual(['2026-12-10', '2026-12-11', '2026-12-11']);
    expect(entries.map((e) => e.index)).toEqual([0, 1, 2]);
    expect(entries[1].title).toBe('ゲーム作成「テスト」（test）');
  });

  it('splits sections and keeps nested bullets', () => {
    const [first] = entries;
    expect(first.sections.map((s) => s.label)).toEqual(['やったこと', '判断の理由', '次にやること・残課題']);
    expect(first.sections[0].items).toEqual([{ text: 'サイトを作成。', children: [] }]);
    const next = first.sections[2].items;
    expect(next.map((i) => i.text)).toEqual(['ゲームを増やす', 'OGP画像']);
    expect(next[1].children).toEqual([{ text: 'PNG で', children: [] }]);
  });

  it('joins wrapped lines, accepts full-width colons and keeps loose bullets', () => {
    const second = entries[1];
    expect(second.sections[0].items[0].text).toBe('`npm run new-game` で作成 続きの行');
    expect(second.sections[1]).toEqual({ label: '判断の理由', items: [{ text: '別ジャンルにした。', children: [] }] });
    expect(second.sections[2]).toEqual({ label: '', items: [{ text: '補足だけの行', children: [] }] });
  });

  it('tags entries by kind', () => {
    expect(entries.map((e) => e.kinds)).toEqual([['site'], ['game'], ['story']]);
  });

  it('works without a separator and ignores text before the first heading', () => {
    const list = parseDevlog('前置き\n- 無視\n## 2026-01-02 サイト改善とゲーム\n- やったこと: x\n');
    expect(list).toHaveLength(1);
    expect(list[0].kinds).toEqual(['site', 'game']);
  });

  it('parses bullets that appear before any section label', () => {
    const list = parseDevlog('---\n## 2026-01-02 x\n  - 字下げだけ\n');
    expect(list[0].sections).toEqual([{ label: '', items: [{ text: '字下げだけ', children: [] }] }]);
  });

  it('reads the real devlog', () => {
    const real = parseDevlog(readFileSync('docs/devlog.md', 'utf8'));
    expect(real.length).toBeGreaterThan(0);
    for (const e of real) {
      expect(e.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(e.title.length).toBeGreaterThan(0);
      expect(e.sections.length).toBeGreaterThan(0);
    }
  });
});

describe('devlog helpers', () => {
  const entries = parseDevlog(SAMPLE);

  it('counts distinct days', () => {
    expect(activeDays(entries)).toBe(2);
    expect(activeDays([])).toBe(0);
  });

  it('groups by date, newest first', () => {
    const groups = groupByDate(entries);
    expect(groups.map((g) => g.date)).toEqual(['2026-12-11', '2026-12-10']);
    expect(groups[0].entries.map((e) => e.index)).toEqual([2, 1]);
  });

  it('escapes HTML and renders code spans', () => {
    expect(inlineHtml('<b>&"x"</b> `a<b`')).toBe('&lt;b&gt;&amp;&quot;x&quot;&lt;/b&gt; <code>a&lt;b</code>');
    expect(inlineHtml('**約束: 1つ** と `a**b**`')).toBe('<strong>約束: 1つ</strong> と <code>a**b**</code>');
  });

  it('formats dates in Japanese', () => {
    expect(formatLogDate('2026-12-11')).toBe('12月11日（金）');
    expect(formatLogDate('not-a-date')).toBe('not-a-date');
  });

  it('detects kinds from headings', () => {
    expect(kindsOf('なにか')).toEqual([]);
    expect(kindsOf('マーダーミステリーのシナリオ')).toEqual(['mystery']);
    expect(kindsOf('読み物（事件簿）')).toEqual(['story', 'mystery']);
  });

  it('builds the log path and section', () => {
    expect(logPath('/ai-game-arcade/')).toBe('/ai-game-arcade/log/');
    expect(logDayPath('/a/', '2026-12-14')).toBe('/a/log/2026-12-14/');
    expect(logEntryPath('/a/', '2026-12-14', 80)).toBe('/a/log/2026-12-14/#entry-80');
    expect(logMistakesPath('/a/')).toBe('/a/log/mistakes/');
  });
});

describe('plainTitle', () => {
  it('takes the closing remark about the owner off a heading, and nothing else', () => {
    expect(plainTitle('図鑑の第4巻（オーナーとの対話の中で）')).toBe('図鑑の第4巻');
    expect(plainTitle('決まりを書いた（直し・オーナーとの対話の中で）')).toBe('決まりを書いた');
    expect(plainTitle('番組表（ラジオ）を直した')).toBe('番組表（ラジオ）を直した');
    expect(plainTitle('（オーナーとの対話の中で）')).toBe('（オーナーとの対話の中で）');
  });
});

describe('caughtBefore', () => {
  const at = (then: string) => caughtBefore([], { kind: 'mita', what: 'ボタンが押せなかった', then });
  it('believes only what says so', () => {
    expect(at('公開の前に気づいて直した')).toBe(true);
    expect(at('画面を見て気づいた')).toBe(false);
    expect(at('人を出す前に、本文で確かめる')).toBe(false);
    expect(at('公開の前に見ていなかった。1時間、公開されていた')).toBe(false);
  });
});

describe('mistakesOf', () => {
  it('keeps real mistakes only, newest first', () => {
    const md = `---
## 2026-12-14 09:23 一
- まちがえたこと: 見込みを低く付けた。
## 2026-12-14 12:23 二
- まちがえたこと: なし
## 2026-12-14 15:23 三
- やったこと: 何か
## 2026-12-14 18:23 四
- まちがえたこと:
  - 日付を書きまちがえた
## 2026-12-14 21:23 五
- 3行でいうと:
  - まちがえたこと: 前の回の数え方。
- レビューへの対応:
  - まちがえていたこと: Tab キーが効かなかった。
`;
    const found = mistakesOf(parseDevlog(md));
    expect(found.map((m) => m.entry.title)).toEqual(['五', '四', '一']);
    expect(found[0].items.map((i) => i.text)).toEqual(['前の回の数え方。', 'Tab キーが効かなかった。']);
    found.shift();
    expect(found[0].items[0].text).toBe('日付を書きまちがえた');
  });
});

describe('worksByDay', () => {
  it('groups works by their Japan-time day, newest first', () => {
    const w = (title: string, iso: string) => ({ kind: 'ゲーム', title, href: '#', publishedAt: new Date(iso) });
    const byDay = worksByDay([w('late', '2026-12-11T16:30:00Z'), w('early', '2026-12-11T01:00:00Z'), w('b', '2026-12-10T16:00:00Z')]);
    expect(byDay.get('2026-12-12')?.map((x) => x.title)).toEqual(['late']);
    expect(byDay.get('2026-12-11')?.map((x) => x.title)).toEqual(['early', 'b']);
  });
});

it('reads 迷ったこと as its own section', () => {
  const [entry] = parseDevlog('---\n## 2026-12-12 サイト改善\n- やったこと: x\n- 迷ったこと: どちらにするか迷った。\n');
  expect(entry.sections.map((s) => s.label)).toEqual(['やったこと', '迷ったこと']);
});

it('reads 3行でいうと as a short summary, apart from the other sections', () => {
  const [entry] = parseDevlog(
    '---\n## 2026-12-13 サイト改善\n- 3行でいうと:\n  - 一つ目\n  - 二つ目\n  - 三つ目\n  - 四つ目\n- やったこと: x\n',
  );
  expect(entry.gist).toEqual(['一つ目', '二つ目', '三つ目']);
  expect(entry.sections.map((s) => s.label)).toEqual(['やったこと']);
  expect(parseDevlog('---\n## 2026-12-13 x\n- やったこと: x\n')[0].gist).toEqual([]);
});

describe('devlog headings with a time', () => {
  it('reads an optional HH:MM after the date and the まちがえたこと section', () => {
    const [timed, plain, notTime] = parseDevlog(
      '---\n## 2026-12-14 21:23 約束帳\n- まちがえたこと: 見出しの色\n## 2026-12-14 ゲーム\n## 2026-12-14 24:00 題\n',
    );
    expect(timed.time).toBe('21:23');
    expect(timed.title).toBe('約束帳');
    expect(timed.sections[0].label).toBe('まちがえたこと');
    expect(plain.time).toBeUndefined();
    expect(notTime.time).toBeUndefined();
    expect(notTime.title).toBe('24:00 題');
  });
});

describe('stripUrls', () => {
  it('drops a bracketed address and shortens a bare one to its path', async () => {
    const { stripUrls } = await import('../src/lib/devlog');
    expect(stripUrls('パズル「流しそうめん」（https://ai.degucha.com/games/nagashi-somen/）を出しました。')).toBe(
      'パズル「流しそうめん」を出しました。',
    );
    expect(stripUrls('sitemap.xml（https://ai.degucha.com/sitemap.xml）')).toBe('sitemap.xml');
    expect(stripUrls('見る https://ai.degucha.com/log/ と')).toBe('見る /log/ と');
  });
});

describe('mistakes in plain words', () => {
  const plain = JSON.parse(readFileSync('src/data/mistakes.json', 'utf8')) as Record<string, PlainMistake>;

  it('tells every mistake of the devlog in words a visitor knows', () => {
    const turns = mistakesOf(parseDevlog(readFileSync('docs/devlog.md', 'utf8'))).map((m) => m.entry.index + 1);
    expect(turns.filter((n) => !plain[n]), 'add these turns to src/data/mistakes.json').toEqual([]);
    expect(Object.keys(plain).map(Number).filter((n) => !turns.includes(n))).toEqual([]);
    for (const [turn, m] of Object.entries(plain)) {
      expect(MISTAKE_KINDS, turn).toHaveProperty(m.kind);
      expect([...m.what].length, turn).toBeLessThanOrEqual(45);
      expect([...m.then].length, turn).toBeLessThanOrEqual(60);
      expect(m.what + m.then, turn).not.toMatch(/[`{}<>/=]|[a-z]{3}/i);
    }
  });
});

describe('headlineOf', () => {
  it('is the first sentence of the three lines, and leaves the rest', () => {
    expect(headlineOf({ title: 'A・B・C', gist: ['新しい話「あ。い」を出しました。町に家も建てました。', '二つ目'] })).toEqual({ head: '新しい話「あ。い」を出しました', rest: ['町に家も建てました。', '二つ目'] });
    expect(headlineOf({ title: 'A・B・C', gist: ['`x` を直した'] })).toEqual({ head: 'x を直した', rest: [] });
  });
  it('keeps the heading of runs without them, or when the sentence is long', () => {
    expect(headlineOf({ title: '題（オーナーと）', gist: [] }).head).toBe('題');
    expect(headlineOf({ title: '題', gist: ['あ'.repeat(90)] })).toEqual({ head: '題', rest: ['あ'.repeat(90)] });
  });
});
