import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EACH, MOST, WISHES, addShot, captionOf, parseShots, shotDays, wishFor, type Shot } from '../src/lib/album';
import { SKETCHES } from '../src/lib/album-sketch';

const shot = (id: string, over: Partial<Shot> = {}): Shot => ({ id, slug: 'self-timer', day: '2026-12-26', text: 'x', ...over });
/** One round that fills the frame and one that does not, in the words the games send. */
const SAID: Record<string, [string, string]> = {
  zenin: ['セルフタイマー10秒（居間）\n「家族」\n5人のうち 5人、ちゃんと写った', 'セルフタイマー10秒（居間）\n「家族」\n15人のうち 5人、ちゃんと写った'],
  yatta: ['あと5ミリだけ切る（5歳 朝）\nやってしまった。線とのずれ 平均9.0ミリ\n父「あ」', 'あと5ミリだけ切る（5歳 朝）\nまあ、前髪。線とのずれ 平均4.0ミリ\n父「あ」'],
  hato: ['「わたしは自動ドア」スーパー 0点（9:10で止められた）\nぴったり 1回・ぶつけた 0回・ハト 12羽\n店長「あ」', '「わたしは自動ドア」スーパー 0点（9:10で止められた）\nぴったり 1回・ぶつけた 0回・ハト 2羽\n店長「あ」'],
  onaji: ['「ケーキは無事か」 ロール\n味はおなじ（無事の度合い 3%）', '「ケーキは無事か」 ロール\n無事！（無事の度合い 98%）'],
  juunen: ['年に1枚だけの家族写真を、10年分。\nいい顔は 30 / 60', '元日に1枚だけ'],
  sento: ['せっけんすべり「朝湯」\n石けん1個で、7人ぜんぶ すべった\nあ', 'せっけんすべり「朝湯」\n石けん1個で、7人のうち6人すべった\nあ'],
  dare: ['そこじゃない福笑い\n「あ」\n父と・そっくり 12点', 'そこじゃない福笑い\n「あ」\n父と・そっくり 30点'],
  shichinin: ['まいご、7人つれてます（10:00・朝）\n9人 とどけた\nいちばん長い列は 7人', 'まいご、7人つれてます（10:00・朝）\n9人 とどけた\nいちばん長い列は 6人'],
  yomenai: ['凧あげ 元日「犬」 8点\n空に書いたら、犬になった', '凧あげ 元日「犬」 85点\n空に書いたら、犬になった'],
  kin: ['割れてからの皿\n「皿」 5かけらを 9手で\n金でつないで直りました', '割れてからの皿\n「皿」 5かけらを 5手で\n一度もまちがえずに直りました'],
  aruita: ['らくがきが「さか」を 9.1秒でクリア\n（線 3本・練習 1回）', 'らくがきが「さか」の 40%まで\n（線 3本・練習 1回）'],
  juppiki: ['ポイ一枚 紙1枚で、10匹（一度もやぶらず）', 'ポイ一枚 紙1枚で、9匹（一度もやぶらず）'],
  neko: ['「ひざにねこがいるので」\nねこを起こさずに立てた。\nねこは', '「ひざにねこがいるので」\nねこを起こさずにみかんを取った。\nねこは'],
  pinto: ['ピントが合うと動く（1枚め）\n「題」ぴったり 100%', 'ピントが合うと動く（1枚め）\n「題」 80%'],
  nobasu: ['「指揮者がカメ」第九 歌声80点\n1分の演奏、最後の音は9人で6.0秒', '「指揮者がカメ」第九 歌声80点\n1分の演奏、最後の音は9人で5.9秒'],
  daremo: ['セルフタイマー10秒（居間）\n「家族」\n5人のうち 0人、ちゃんと写った', 'セルフタイマー10秒（居間）\n「家族」\n10人のうち 1人、ちゃんと写った'],
};
/** What each condition reads must really be in the words of the game: they were changed often. */
const WORDS: Record<string, string> = {
  zenin: '人のうち ${shot.ok}人、ちゃんと写った', yatta: 'やってしまった', hato: "'ハト ' + n + '羽'", onaji: '味は おなじ', juunen: '年に1枚だけの家族写真を、10年分', sento: '人ぜんぶ すべった',
  dare: 'そっくり ${result.score}点', shichinin: 'いちばん長い列は ${g.most}人', yomenai: ' ${ended.score}点\\n空に書いたら', kin: '金でつないで直りました', aruita: '秒でクリア', juppiki: '1枚で、${n}匹',
  neko: 'ねこを起こさずに立てた。', pinto: "」${result.fine ? 'ぴったり'", nobasu: '最後の音は${run.held}人で${held}秒', daremo: '人のうち ${shot.ok}人、ちゃんと写った',
};

describe('アルバム', () => {
  it.each(WISHES.map((w) => [w.id, w] as const))('knows the round that fills %s, and one that does not', (id, w) => {
    expect(wishFor([], w.slug, SAID[id]![0])?.id).toBe(id);
    expect(w.is(SAID[id]![1])).toBe(false);
    const dir = `public/play/${w.slug}`;
    expect(existsSync(dir)).toBe(true);
    const code = readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => readFileSync(`${dir}/${f}`, 'utf8')).join('\n');
    expect(code).toContain(WORDS[id]);
  });

  it('fills a frame once', () => {
    expect(new Set(WISHES.map((w) => w.id)).size).toBe(WISHES.length);
    expect(wishFor([shot('a', { wish: 'zenin' })], 'self-timer', SAID.zenin![0])).toBeUndefined();
    expect(wishFor([], 'daiya', SAID.zenin![0])).toBeUndefined();
  });

  it('keeps the latest of each game, and every one in a frame', () => {
    let list: Shot[] = [shot('w', { wish: 'zenin' })];
    const gone: string[] = [];
    for (let i = 0; i < EACH + 2; i++) {
      const r = addShot(list, shot(`s${i}`));
      list = r.list;
      gone.push(...r.gone);
    }
    expect(list.map((s) => s.id)).toEqual(['w', 's2', 's3', 's4', 's5', 's6']);
    expect(gone).toEqual(['s0', 's1']);
    const full = Array.from({ length: MOST }, (_, i) => shot(`g${i}`, { slug: `g${i}` }));
    expect(addShot(full, shot('new', { slug: 'last' })).gone).toEqual(['g0']);
  });

  it('reads only what it wrote', () => {
    const good = shot('a1-b', { wish: 'zenin' });
    expect(parseShots(JSON.stringify([good, null, 3, { id: '<b>' }, { ...good, slug: '../x' }, { ...good, day: 'x' }, { ...good, text: 1 }]))).toEqual([good]);
    for (const bad of [null, '', '{', '{}']) expect(parseShots(bad)).toEqual([]);
  });

  it('lays the days out from the latest', () => {
    const list = [shot('a', { day: '2026-12-25' }), shot('b'), shot('c')];
    expect(shotDays(list).map((d) => [d.day, d.shots.map((s) => s.id)])).toEqual([['2026-12-26', ['c', 'b']], ['2026-12-25', ['a']]]);
  });

  it('leaves the title of the game out of the words under the picture', () => {
    expect(captionOf('「わたしは自動ドア」スーパー 0点\nハト 3羽', 'わたしは自動ドア')).toBe('スーパー 0点\nハト 3羽');
  });
});

describe('the sketches in the empty frames', () => {
  it('has one for every frame, and none for a frame that is gone', () => {
    expect(Object.keys(SKETCHES).sort()).toEqual(WISHES.map((w) => w.id).sort());
  });
});
