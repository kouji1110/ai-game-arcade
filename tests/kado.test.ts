import { describe, expect, it } from 'vitest';
import { LIMITS, READERS, corpusScore, readAll, readAs } from '../src/lib/kado';
import { CORPUS } from '../src/lib/kado-corpus';

const ids = (text: string, who: Parameters<typeof readAs>[1]) => readAs(text, who).hits.map((h) => h.id);
const marked = (text: string, who: Parameters<typeof readAs>[1]) => readAs(text, who).overall > 0;

describe('readAs', () => {
  it('marks a curt "。" for a friend but not for a boss', () => {
    expect(ids('了解。', 'friend')).toEqual(['short-maru']);
    expect(readAs('了解。', 'friend').hits[0].text).toBe('了解。');
    expect(ids('了解。', 'boss')).toEqual(['ryokai']);
  });

  it('changes with the reader', () => {
    const all = readAll('前にも言ったけど、早く出してください。');
    expect(Object.keys(all)).toEqual(Object.keys(READERS));
    expect(all.busy.overall).toBe(3);
    expect(ids('がんばって！', 'down')).toEqual(['ganbatte']);
    expect(ids('がんばって！', 'friend')).toEqual([]);
  });

  it('only flags なんで when it asks, and は？ as a word of its own', () => {
    expect(ids('なんで来なかったの？', 'friend')).toEqual(['nande']);
    expect(ids('なんでもいいよ', 'friend')).toEqual([]);
    expect(readAs('ちょっと。 は？', 'friend').hits.find((x) => x.id === 'ha')!.text).toBe('は？');
    expect(ids('これは？', 'friend')).toEqual([]);
  });

  it('keeps the stronger of overlapping marks and returns them in order', () => {
    const r = readAs('別にいいけど。なんで言わないの？', 'down');
    expect(r.hits.map((h) => h.id)).toEqual(['betsuni', 'iikedo', 'nande']);
    for (let i = 1; i < r.hits.length; i++) expect(r.hits[i].start).toBeGreaterThanOrEqual(r.hits[i - 1].end);
  });

  it('looks at the whole message', () => {
    const r = readAs('あ'.repeat(320) + '？？？', 'busy');
    expect(r.whole.map((w) => w.id)).toEqual(['long', 'questions']);
    expect(readAs('うん', 'down').whole.map((w) => w.id)).toEqual(['tooshort']);
    // 前置きのない頼みごと。友だちあてには言わない
    expect(readAs('資料を送ってください。', 'boss').whole.map((w) => w.id)).toEqual([]);
    expect(readAs('今日は無理です。', 'boss').whole.map((w) => w.id)).toEqual(['nocushion']);
    expect(readAs('すみません、今日は無理です。', 'boss').whole).toEqual([]);
    expect(readAs('今日は無理です。', 'friend').whole).toEqual([]);
  });

  it('softens a refusal that offers another day', () => {
    expect(readAs('今日は無理です', 'boss').hits[0].level).toBe(2);
    expect(readAs('今日は無理です。明日ならできます', 'boss').hits[0].level).toBe(1);
  });

  it('speaks politely to people at work', () => {
    const boss = readAs('何度も言いましたが、とりあえず送りました。', 'boss');
    for (const h of boss.hits) expect(h.fix).not.toMatch(/ね」|よ」|書いておくね/);
    expect(boss.hits.find((h) => h.id === 'toriaezu')!.voice).not.toBe('てきとうだなあ');
    expect(readAs('何度も言ったよね', 'friend').hits[0].fix).toContain('書いておくね');
  });

  it('never says a message is fine, only that nothing was found', () => {
    const r = readAs('明日の10時に駅でね！', 'friend');
    expect(r.overall).toBe(0);
    expect(r.label).toBe('気になる言い方は見つかりませんでした');
    expect(LIMITS).toContain('「送って大丈夫」という意味ではありません');
    expect(readAs('', 'friend').overall).toBe(0);
  });
});

describe('the sample corpus', () => {
  const harsh = CORPUS.filter((s) => s.harsh);
  const gentle = CORPUS.filter((s) => !s.harsh);

  it('has about a hundred everyday messages', () => {
    expect(CORPUS.length).toBeGreaterThanOrEqual(100);
  });

  it('catches at least 85% of the harsh ones', () => {
    const missed = harsh.filter((s) => !marked(s.text, s.reader));
    expect(missed.length / harsh.length).toBeLessThanOrEqual(0.15);
  });

  it('leaves gentle messages almost unmarked', () => {
    const wrong = gentle.filter((s) => marked(s.text, s.reader));
    expect(wrong.map((s) => s.text)).toEqual([]);
  });
});

describe('what a visitor typed on 2026-12-25', () => {
  it('hears 「もういい」 as breaking off, and does not offer an agreement instead', () => {
    const hit = readAs('もういいです。', 'friend').hits[0]!;
    expect(hit.fix).not.toContain('進めましょう');
    expect(readAs('普通ひとこと言うよね', 'friend').hits).toHaveLength(1);
    for (const kind of ['もういいかな？', '普通においしいよね', 'もういいよ、大丈夫！', '普通電車で行くよね？']) expect(readAs(kind, 'friend').hits, kind).toHaveLength(0);
  });
});

describe('corpusScore', () => {
  it('counts what the page reports', () => {
    const s = corpusScore(CORPUS);
    expect(s.total).toBe(s.harsh + s.gentle);
    expect(s.falseMarks).toBe(0);
    expect(s.caught / s.harsh).toBeGreaterThanOrEqual(0.85);
  });
});
