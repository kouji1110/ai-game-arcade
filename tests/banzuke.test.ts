import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOUTS, EVENTS, banzuke, calledAs, chooser, gotOf, isOver, keepContest, next, offers, parseContest, sayGot, standings, starsOf, turnOrder, type Contest } from '../src/lib/banzuke';

const contest = (bouts: Contest['bouts'], names = ['あ', 'い', 'う']): Contest => ({ day: '2026-12-31', seed: 5, players: names.map((name) => ({ name })), bouts });
const poi = (...got: (number | null)[]) => ({ slug: 'poi-ichimai', got });

describe('うちの番付', () => {
  it('reads the number out of what each game really sends', () => {
    const said: Record<string, [string, number]> = {
      'poi-ichimai': ['ポイ一枚 紙1枚で、12匹（一度もやぶらず）', 12],
      'juubyou-damatte': ['横から話しかけられながら、頭の中で10秒を数えるゲーム。\n6回数えて、ずれは合わせて4.21秒。\nいちばんつられた相手は「校長」（8.20秒）', 4.21],
      'mochi-wo-kaesu': ['もちを返す係「おばあちゃん」\nもちが 44cm のびた（めざすのは 60cm）', 44],
      takoage: ['凧あげ 二日「ひつじ」 71点\n空に書いたら、絵になった', 71],
      'shikisha-kame': ['「指揮者がカメ」きらきら星 歌声88点\n40秒の演奏', 88],
      atodashi: ['あとだしは、0.2秒まで\nかちぬきで 7人に勝った\n', 7],
      fukuwarai: ['そこじゃない福笑い\n「ねむい」\n弟と・そっくり 64点', 64],
      'cake-wa-buji': ['「ケーキは無事か」 いちごのショートケーキ\nほぼ無事（無事の度合い 90%）', 90],
      ugoitenaimon: ['うごいてないもん「はじめの夕方」\n7人のうち 4人 つかまえた', 4],
      kagefumi: ['影ふみ「1日め」\n鬼だったのは 21秒\nにげきった・6m先の影を ふんだ', 21],
      yomawari: ['夜回り 12月25日の夜 850点（朝まで回った）\nいちばん長くだまったのは7.1秒。', 850],
    };
    // The words the pattern leans on stand in the source of the game: change both together.
    const words: Record<string, string> = { 'poi-ichimai': '1枚で、${n}匹', 'juubyou-damatte': 'ずれは合わせて${show(total)}秒', 'mochi-wo-kaesu': 'もちが ${n}cm', takoage: '」 ${ended.score}点', 'shikisha-kame': '歌声${points}点', atodashi: 'かちぬきで ${title}', fukuwarai: 'そっくり ${result.score}点', 'cake-wa-buji': '無事の度合い ${res.score}%', ugoitenaimon: '人のうち ${n}人', kagefumi: '鬼だったのは ${s}秒', yomawari: 'の夜 ${score}点' };
    for (const e of EVENTS) {
      const [text, n] = said[e.slug]!;
      expect(gotOf({ type: 'arcade:result', slug: e.slug, text }, e.slug), e.slug).toBe(n);
      const dir = `public/play/${e.slug}`;
      expect(readFileSync(`${dir}/game.js`, 'utf8'), e.slug).toContain(words[e.slug]);
      expect(readFileSync(`${dir}/index.html`, 'utf8'), e.slug).toContain(`id="${e.start}"`);
      expect(readdirSync(dir)).toContain('poster.jpg');
    }
    expect(gotOf({ type: 'arcade:result', slug: 'takoage', text: said['takoage']![0] }, 'poi-ichimai')).toBeNull();
    expect(gotOf(null, 'poi-ichimai')).toBeNull();
    // Touched before anybody was caught is a number as well.
    expect(gotOf({ type: 'arcade:result', slug: 'ugoitenaimon', text: 'うごいてないもん「はじめの夕方」\nミオに タッチされた（つかまえたのは 0人）' }, 'ugoitenaimon')).toBe(0);
  });

  it('gives a white star for everybody one has beaten, and a small child half as much again', () => {
    const c = contest([poi(8, 6, 6)]);
    expect(starsOf(c.bouts[0]!, c.players)).toEqual([[undefined, 'win', 'win'], ['lose', undefined, 'even'], ['lose', 'even', undefined]]);
    c.players[2]!.small = true;
    expect(standings(c.bouts, c.players)[0]).toMatchObject({ i: 2, win: 2 });
    // Fewer seconds are better, also with the help; whoever sat out loses to all.
    const s = { slug: 'juubyou-damatte', got: [3, 4, null] };
    expect(standings([s], c.players).map((r) => r.i)).toEqual([0, 1, 2]);
  });

  it('parts the same number of stars by who beat whom, and leaves a true draw a draw', () => {
    const c = contest([poi(9, 5, 1), poi(2, 8, 7), poi(5, 4, 9)]);
    const rows = standings(c.bouts, c.players);
    expect(new Set(rows.map((r) => r.win)).size).toBe(1);
    expect(rows.map((r) => r.place)).toEqual([0, 0, 0]);
    const d = contest([poi(9, 5), poi(5, 9), poi(4, 4)], ['あ', 'い']);
    expect(banzuke(d).map((r) => r.rank)).toEqual(['横綱', '横綱']);
  });

  it('lets the last one choose, the leader begin, and nobody play the same game twice', () => {
    const c = contest([poi(9, 5, 1)]);
    expect(chooser(c)).toBe(2);
    expect(chooser(contest([]))).toBeNull();
    expect(turnOrder(contest([poi(1, 5, 9)]))).toEqual([2, 1, 0]);
    expect(offers(c)).toHaveLength(3);
    expect(offers(c).map((e) => e.slug)).not.toContain('poi-ichimai');
    for (let seed = 1; seed < 60; seed++) expect(offers({ ...contest([]), seed }).every((e) => !e.later)).toBe(true);
    c.bouts.push({ slug: 'takoage', got: [] });
    expect(next(c)).toBe(0);
    c.bouts[1]!.got[0] = 50;
    expect(next(c)).toBe(1);
    expect(isOver(c)).toBe(false);
  });

  it('names six people differently and survives being put away in the middle', () => {
    const names = ['a', 'b', 'c', 'd', 'e', 'f'];
    const c = contest([poi(1, 2, 3, 4, 5, 6), { slug: 'takoage', got: [6, 5, 4, 3, 2, 1] }, { slug: 'atodashi', got: [1, 1, 9, 1, 1, null] }], names);
    expect(c.bouts).toHaveLength(BOUTS);
    expect(new Set(banzuke(c).map((r) => r.ring)).size).toBe(6);
    const half = contest([poi(1)]);
    expect(next(parseContest(keepContest(half))!)).toBe(1);
    expect(parseContest(keepContest(c))).toEqual(c);
    for (const bad of [null, '{', '{}', JSON.stringify({ ...c, bouts: [{ slug: 'x', got: [] }] })]) expect(parseContest(bad)).toBeNull();
  });

  it('takes names as they are called, short and never twice', () => {
    expect(calledAs('  いとこ ', ['いとこ'])).toBe('いとこ2');
    expect(calledAs('じゅげむじゅげむ', [])).toBe('じゅげむじゅ');
    expect(calledAs(' 　', [])).toBe('');
    expect([sayGot(null, EVENTS[0]!), sayGot(4.2, EVENTS[1]!)]).toEqual(['休み', '4.20秒']);
  });
});

describe('うちの番付の「1番だけ」', () => {
  it('is over after the first bout, is kept, and three stays the default', () => {
    const c: Contest = { ...contest([poi(1, 2, 3)]), one: true };
    expect(isOver(c)).toBe(true);
    expect(isOver(contest([poi(1, 2, 3)]))).toBe(false);
    expect(parseContest(keepContest(c))).toEqual(c);
    const open: Contest = { ...contest([poi(1)]), one: true };
    expect(isOver(parseContest(keepContest(open))!)).toBe(false);
    // Two bouts do not fit into a contest of one.
    expect(parseContest(keepContest({ ...c, bouts: [poi(1, 2, 3), { slug: 'takoage', got: [1, 2, 3] }] }))).toBeNull();
    expect(banzuke(c)[0]!.name).toBe('う');
  });
});
