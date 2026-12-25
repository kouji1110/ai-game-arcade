import { describe, expect, it } from 'vitest';
import {
  MAX_STEPS, QUICK, STEPS, answer, blood, build, canStep, degreeText, meetText, nameOf, percent, readHash, shared, shareText, writeHash, type Step,
} from '../src/lib/shinseki';
import { layout } from '../src/lib/shinseki-tree';

const path = (s: string) => [...s] as Step[];
const at = (s: string) => answer(path(s));

/** 道 | 呼び名 | 親等の言い方 | 相手から見たわたし。f父 m母 a兄 n姉 o弟 i妹 s息子 d娘 h夫 w妻。 */
const TABLE = `
f|父|血族1親等|子
m|母|血族1親等|子
a|兄|血族2親等|弟か妹
i|妹|血族2親等|兄か姉
s|息子|血族1親等|親
h|夫|配偶者|妻
w|妻|配偶者|夫
ff|祖父|血族2親等|孫
mm|祖母|血族2親等|孫
mmm|ひいおばあさん|血族3親等|ひ孫
ffff|ひいひいおじいさん|血族4親等|やしゃご
ss|孫|血族2親等|祖父か祖母
sss|ひ孫|血族3親等|ひいおじいさんかおばあさん
ssss|やしゃご|血族4親等|ひいひいおじいさんかおばあさん
fa|おじ|血族3親等|甥か姪
mi|おば|血族3親等|甥か姪
ffa|大おじ|血族4親等|又甥か又姪
mmi|大おば|血族4親等|又甥か又姪
fffa|ひいおじいさんの兄|血族5親等|甥の孫
as|甥|血族3親等|おじかおば
od|姪|血族3親等|おじかおば
ass|又甥|血族4親等|大おじか大おば
idd|又姪|血族4親等|大おじか大おば
asss|甥の孫|血族5親等|ひいおじいさんの弟か妹
mas|いとこ|血族4親等|いとこ
mnd|いとこ|血族4親等|いとこ
ffas|父のいとこ|血族5親等|いとこの子
mass|いとこの息子|血族5親等|父のいとこ
fffas|祖父のいとこ|血族6親等|いとこの孫
mmids|はとこ|血族6親等|はとこ
mmidss|はとこの息子|血族7親等|父のはとこ
fw|母|血族1親等|子
mh|父|血族1親等|子
wf|義理の父|姻族1親等|娘の夫
hm|義理の母|姻族1親等|息子の妻
sw|息子の妻|姻族1親等|義理の親
dh|娘の夫|姻族1親等|義理の親
ssw|孫の妻|姻族2親等|義理の祖父か祖母
aw|義理の姉|姻族2親等|義理の弟か妹
ow|義理の妹|姻族2親等|義理の兄か姉
nh|義理の兄|姻族2親等|義理の弟か妹
ih|義理の弟|姻族2親等|義理の兄か姉
faw|義理のおば|姻族3親等|義理の甥か姪
mnh|義理のおじ|姻族3親等|義理の甥か姪
asw|甥の妻|姻族3親等|義理のおじかおば
wa|義理の兄|姻族2親等|義理の弟
hi|義理の妹|姻族2親等|義理の姉
wff|義理の祖父|姻族2親等|孫の夫
was|義理の甥|姻族3親等|義理のおじ
wffa|妻の大おじ|姻族4親等|又姪の夫
waw|妻の兄の妻|法律の上の親族ではありません|夫の妹の夫
wnh|妻の姉の夫|法律の上の親族ではありません|妻の妹の夫
haw|夫の兄の妻|法律の上の親族ではありません|夫の弟の妻
hnh|夫の姉の夫|法律の上の親族ではありません|妻の弟の妻
swf|息子の妻の父|法律の上の親族ではありません|娘の夫の親
dhm|娘の夫の母|法律の上の親族ではありません|息子の妻の親
awf|兄の妻の父|法律の上の親族ではありません|娘の夫の弟か妹
wawa|妻の兄の妻の兄|法律の上の親族ではありません|妹の夫の妹の夫
fs|兄か弟|血族2親等|きょうだい
fd|姉か妹|血族2親等|きょうだい
ao|兄か弟|血族2親等|きょうだい
ffs|おじ|血族3親等|甥か姪
sm|わたしか、妻|配偶者|夫か妻
df|わたしか、夫|配偶者|夫か妻
wsm|妻|配偶者|夫
wsf|わたし||わたし
fm|祖母|血族2親等|孫
`;

describe('the names', () => {
  const rows = TABLE.trim().split('\n').map((line) => line.split('|') as [string, string, string, string]);

  it('covers many ways', () => {
    expect(rows.length).toBeGreaterThanOrEqual(60);
  });

  it.each(rows)('%s is %s', (way, label, degree, back) => {
    const a = at(way);
    expect(a.world.path.join('')).toBe(way);
    expect(a.name.label).toBe(label);
    expect(degreeText(a.name).startsWith(degree)).toBe(true);
    expect(a.back.label).toBe(back);
  });

  it('turns round: who I am to them, seen back, is who they are to me', () => {
    for (const [way] of rows) {
      const world = build(path(way));
      const me = world.walk[0]!;
      const them = world.walk.at(-1)!;
      const there = nameOf(world, me, them);
      const back = nameOf(world, them, me);
      expect(back.kind, way).toBe(there.kind);
      expect(back.degree, way).toBe(there.degree);
      expect(back.relative, way).toBe(there.relative);
      const b = blood(world, me, them);
      const r = blood(world, them, me);
      expect([r?.u, r?.v], way).toEqual([b?.v, b?.u]);
    }
  });

  it('writes 伯 for older than the parent and 叔 for younger', () => {
    expect(at('ma').name.formal).toContain('伯父');
    expect(at('mo').name.formal).toContain('叔父');
    expect(at('fn').name.formal).toContain('伯母');
    expect(at('fi').name.formal).toContain('叔母');
    expect(at('ffa').name.formal).toContain('大伯父');
    expect(at('mmi').name.formal).toContain('大叔母');
    expect(at('ffs').name.formal).toContain('伯父か叔父');
    // おばの夫は、おばに合わせる。
    expect(at('mnh').name.formal).toContain('伯父');
    expect(at('faw').name.formal).toContain('伯母');
    expect(at('fow').name.formal).toContain('叔母');
  });

  it('gives the formal word after the ordinary one', () => {
    expect(at('mass').name.formal).toContain('いとこちがい');
    expect(at('ffas').name.formal).toContain('いとこちがい');
    expect(at('ass').name.formal).toContain('姪孫');
    expect(at('wnh').name.formal).toContain('相婿');
    expect(at('haw').name.formal).toContain('相嫁');
    expect(at('wn').name.formal).toContain('小姑');
    expect(at('hm').name.formal).toContain('姑');
    expect(at('asw').name.formal).toContain('甥嫁');
  });

  it('says so when there is no name', () => {
    expect(at('waw').name.noName).toBe(true);
    expect(at('mmidss').name.noName).toBe(true);
    expect(at('mas').name.noName).toBeFalsy();
  });

  it('counts relatives as the law does: blood to 6, in-laws to 3', () => {
    expect(at('mmids').name.relative).toBe(true);
    expect(at('mmidss').name.relative).toBe(false);
    expect(at('faw').name.relative).toBe(true);
    expect(at('wffa').name.relative).toBe(false);
  });

  it('notes who else it may be', () => {
    expect(at('fs').note).toContain('わたし自身');
    expect(at('ffs').note).toContain('父のこともあります');
    expect(at('a').note).toBe('');
    expect(at('fw').note).toContain('父の再婚相手');
    expect(at('wh').note).toBe('');
    // わたしが男だと分かれば、父の娘はわたしではない。
    expect(answer(path('fd'), 'm').note).toBe('');
  });

  it('uses my sex when it is told', () => {
    expect(answer(path('ma'), 'f').back.label).toBe('姪');
    expect(answer(path('ma'), 'm').back.label).toBe('甥');
    expect(answer(path('sf'), 'f').name.label).toBe('夫');
    expect(answer(path('sm'), 'f').name.label).toBe('わたし');
  });
});

describe('shared blood', () => {
  const share = (way: string) => {
    const s = shared(at(way).name);
    return s === null ? null : percent(s);
  };
  it('is the average from common ancestors', () => {
    expect(['f', 'a', 'ff', 'fa', 'mas', 'mmids', 'mass'].map(share)).toEqual(['50%', '50%', '25%', '25%', '12.5%', '3.1%', '6.3%']);
  });
  it('is nothing through marriage', () => {
    expect(share('w')).toBeNull();
    expect(share('wa')).toBeNull();
  });
  it('says where the blood meets', () => {
    const meet = (way: string) => meetText(at(way).world, at(way).name);
    expect(meet('mas')).toBe('母方の祖父母が同じです。');
    expect(meet('a')).toBe('父と母が同じです。');
    expect(meet('wa')).toContain('血はつながっていません');
  });
});

describe('the buttons', () => {
  it('stops at a husband of a man and a wife of a woman', () => {
    expect(canStep(build(path('f')), 'h')).toBe(false);
    expect(canStep(build(path('f')), 'w')).toBe(true);
    expect(canStep(build(path('n')), 'w')).toBe(false);
    expect(canStep(build([], 'm'), 'h')).toBe(false);
    expect(build(path('fhs')).path).toEqual(['f']);
  });
  it('goes no farther than eight', () => {
    const world = build(path('ssssssssss'));
    expect(world.path.length).toBe(MAX_STEPS);
    expect(STEPS.some((s) => canStep(world, s))).toBe(false);
  });
  it('names every way of three presses', () => {
    for (const a of STEPS) for (const b of STEPS) for (const c of STEPS) {
      const got = at(a + b + c);
      expect(got.name.label, a + b + c).not.toContain('とおい親せき');
      expect(got.back.label, a + b + c).not.toBe('');
    }
  });
  it('has quick starts that can be pressed', () => {
    expect(QUICK.map((q) => answer(q.path).name.label)).toEqual(['いとこの娘', '大おば', 'はとこ']);
  });
});

describe('links and words to send', () => {
  it('keeps the way in the address', () => {
    expect(writeHash(path('mas'), null)).toBe('#p=m,a,s');
    expect(writeHash(path('m'), 'f')).toBe('#p=m&me=f');
    expect(writeHash([], null)).toBe('');
    expect(readHash('#p=m,a,s&me=f')).toEqual({ path: ['m', 'a', 's'], me: 'f' });
    expect(readHash('#p=m,x,f,h')).toEqual({ path: ['m', 'f'], me: null });
  });
  it('says the person in one line', () => {
    expect(shareText(at('mas'))).toBe('わたしの母の兄の息子は、「いとこ」（従兄弟・血族4親等）');
    expect(shareText(at('wa'))).toBe('わたしの妻の兄は、「義理の兄」（姻族2親等）');
    expect(shareText(at(''))).toContain('家系図');
  });
});

describe('the tree', () => {
  it('seats nobody on top of anybody', () => {
    for (const a of STEPS) for (const b of STEPS) for (const c of STEPS) for (const d of STEPS) {
      const { world } = at(a + b + c + d);
      const tree = layout(world);
      for (const [i, s] of tree.seats.entries()) {
        for (const t of tree.seats.slice(i + 1)) if (s.row === t.row && Math.abs(s.col - t.col) < 1) throw new Error(`${a}${b}${c}${d}: ${s.label} on ${t.label}`);
      }
      expect(tree.seats.some((s) => s.key === tree.here)).toBe(true);
    }
  });

  it('draws the parents that a brother needs, though nobody pressed them', () => {
    const tree = layout(at('mas').world);
    expect(tree.seats.map((s) => s.label)).toEqual(['わたし', '母', '母の兄', 'いとこ', '祖父母']);
    expect(layout(at('a').world).seats.map((s) => s.label)).toEqual(['わたし', '兄', '父と母']);
  });
});

describe('the pages of single relatives', () => {
  it('say the same as the family tree does', async () => {
    const { KIN } = await import('../src/lib/shinseki-kin');
    for (const kin of KIN)
      for (const { who, path } of kin.ways) {
        const { name } = answer(path);
        const degree = degreeText(name).match(/\d親等/)![0];
        expect(kin.answer, who).toContain(degree);
        expect(kin.answer, who).toContain(name.label.replace(/^いとこの(娘|息子)$/, 'いとこの子'));
      }
    expect(degreeText(answer(['f', 'f', 'a', 's']).name)).toContain('5親等');
  });
});
