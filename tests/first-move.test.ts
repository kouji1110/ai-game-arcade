import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PLACES } from '../public/play/yoyaku-gomei/words.js';

// 「はじめる」のあと、説明のカードを読ませずに始まるゲーム。決まりは、要るときに1行ずつ。
const PLAY = join(import.meta.dirname, '../public/play');
const read = (path: string) => readFileSync(join(PLAY, path), 'utf8');
/** 画面のないところで動かすための、からの部品 */
const element = () => ({ textContent: '', hidden: true, style: {}, offsetHeight: 0, classList: { toggle() {} }, toggleAttribute() {}, contains: () => false });
const documentStub = { getElementById: element, querySelector: element, activeElement: null };

describe('夜更けのおでん: はじめての夜', () => {
  const logic = /==LOGIC==[^\n]*\n[^\n]*\n([\s\S]*?)\/\/ ==\/LOGIC==/.exec(read('yofuke-oden/index.html'))![1];
  const G = new Function(`${logic}; return { ING, mulberry32, newState, place, serve, endTurn, needsOf, isReady, isPeak, isBroken };`)();
  const firstNight = new Function('document', `${read('yofuke-oden/first-night.js')}; return firstNight;`)(documentStub);
  const ALL = ['serve', 'peak', 'more', 'omakase', 'wait', 'lantern', 'broken'];

  it.each([1, 2, 3, 4, 5, 6, 7, 8])('leads to 「いちばん」 by its own hints, whatever the night brings (%i)', (seed) => {
    let time = 1;
    let kept = ALL;
    const first = firstNight({ todo: ALL, save: (t: string[]) => (kept = t), clock: () => time, G });
    const S = G.newState(G.mulberry32(seed), []);
    first.open(S);
    let sel = -1;
    for (let step = 0; step < 6 && kept.includes('serve'); step++) {
      const say = first.now(S, sel, false, 4);
      expect(say.msg.length, say.msg).toBeLessThanOrEqual(20);
      if (say.card !== undefined) sel = say.card;
      else if (say.btn) first.turned(S, G.endTurn(S));
      else if (sel >= 0) { G.place(S, sel, say.cell); sel = -1; first.placed(); }
      else first.served(G.serve(S, say.cell, null).peak);
    }
    expect(S.yen).toBe(240);
    expect(first.now(S, -1, false, 4).msg).toBe('「いちばん」は、代金が倍');
    time += 10;
    expect(first.now(S, -1, false, 4).msg).toContain('先に煮ておく');
    first.placed();
    expect(first.now(S, -1, false, 4)).toBeNull();
    expect(kept).toEqual(['omakase', 'wait', 'lantern', 'broken']);
  });

  it('says nothing to somebody who has played', () => {
    const first = firstNight({ todo: [], save() {}, clock: () => 0, G });
    const S = G.newState(G.mulberry32(3), []);
    const hand = S.hand.join();
    first.open(S);
    first.turned(S, G.endTurn(S));
    expect(S.hand.join().startsWith(hand)).toBe(true);
    expect(first.now(S, -1, false, 4)).toBeNull();
  });
});

describe('予測変換しか使えない: さいしょの1通', () => {
  const html = read('yosoku-henkan/index.html');
  const data = read('yosoku-henkan/words.js') + html.slice(html.indexOf('const ROUNDS_A'), html.indexOf('const FINAL_A'));
  const { START, NEXT, LEAKS, ROUNDS_A, MAXW, arrange } = new Function(`${data}; return { START, NEXT, LEAKS, ROUNDS_A, MAXW, arrange };`)();
  const firstReply = new Function('document', `${read('yosoku-henkan/first.js')}; return firstReply;`)(documentStub);

  it('names a next word from which every message can be answered', () => {
    for (const R of ROUNDS_A) {
      const said: string[] = [];
      const words: string[] = [];
      const v = { on: true, R, words, page: 0, list: START };
      const first = firstReply({ todo: ['word'], save() {}, NEXT, START, leaks: LEAKS, view: () => v, say: (t: string) => said.push(t) });
      for (let n = 0; n < 6 && !said.at(-1)?.startsWith('これで伝わります'); n++) {
        const next = nextWord(R, words);
        expect(next, `${R.who}: ${words.join('')}`).toBeTruthy();
        words.push(next!);
        v.list = NEXT[next!] ?? START;
        first.update();
      }
      expect(said.at(-1), R.who).toMatch(/^これで伝わります/);
      first.sent();
    }
    /** 試しに、いちばん短い続きの1語めを、総あたりで探す */
    function nextWord(R: any, words: string[]): string | undefined {
      const ok = (t: string) => R.req.every((g: string[]) => g.some((s) => t.includes(s))) && !R.contra.some((s: string) => t.includes(s));
      let edge = [{ t: words.join(''), last: words.at(-1), head: '' }];
      for (let n = 0; n < 5; n++) {
        edge = edge.flatMap((e) => (NEXT[e.last ?? ''] ?? START).map((w: string) => ({ t: e.t + w, last: w, head: e.head || w }))).filter((e) => !LEAKS.some((k: string) => e.t.includes(k)));
        const hit = edge.find((e) => ok(e.t));
        if (hit) return hit.head;
      }
      return undefined;
    }
  });
});

describe('予測変換しか使えない: 候補の順', () => {
  const { START, NEXT, MAXW, arrange } = new Function(`${read('yosoku-henkan/words.js')}; return { START, NEXT, MAXW, arrange };`)();

  it('puts what was chosen before in front, and what this sentence has said already at the end', () => {
    expect(arrange(NEXT['ごめん'], { 明日は: 2 }, ['ごめん'])[0]).toBe('明日は');
    const c = arrange(NEXT['ほんとに'], { ごめん: 3 }, ['ごめん', 'ほんとに']);
    expect(c[0]).toBe('ありがとう');
    expect(c.at(-1)).toBe('ごめん');
    expect([...c].sort()).toEqual([...NEXT['ほんとに']].sort());
  });

  it('never goes round in circles while there is another word, and opens on one screen', () => {
    for (const list of [START, ...Object.values(NEXT)] as string[][]) expect(list.length).toBeLessThanOrEqual(9);
    for (const begin of START) {
      const words = [begin];
      while (words.length < MAXW) {
        const list = arrange(NEXT[words.at(-1)!] ?? START, {}, words) as string[];
        if (words.includes(list[0]) && !/^[。！？…、]$/.test(list[0])) expect(list.every((w) => words.includes(w)), words.join('')).toBe(true);
        words.push(list[0]);
      }
    }
  });
});

describe('予測変換しか使えない: ずれた返事', () => {
  const html = read('yosoku-henkan/index.html');
  const cut = (a: string, b: string) => html.slice(html.indexOf(a), html.indexOf(b));
  const { START, NEXT, ODD, ROUNDS, judge } = new Function(`${read('yosoku-henkan/words.js')}${cut('const ROUNDS_A', 'let ROUNDS = ')}${cut('function judge', 'function endingFor(')}; return { START, NEXT, ODD, ROUNDS: [...ROUNDS_A, ...ROUNDS_B], judge };`)();
  const words = [...START, ...Object.values(NEXT).flat()] as string[];

  it('everybody has a word of their own for what does not fit, about something that can really be typed', () => {
    expect(Object.keys(ODD).sort()).toEqual(ROUNDS.map((r: any) => r.who).sort());
    for (const [who, list] of Object.entries(ODD) as [string, string[][]][])
      for (const [k] of list) expect(words.some((w) => w.includes(k)), `${who}: ${k}`).toBe(true);
  });
  it('a cat that has eaten is not an answer to mother, and going to hospital is one to the shop', () => {
    const [, mother, , shop] = ROUNDS;
    expect(judge(mother, 'こむぎがごはん食べた').kind).toBe('bad');
    expect(judge(mother, 'もう食べたこむぎも食べた').kind).toBe('leak');
    expect(judge(shop, '明日は病院に行く。').kind).toBe('leak');
    expect(judge(shop, 'おばあちゃんに会いたい').reply).toContain('おばあちゃん');
  });
});

describe('予測変換しか使えない: 売ったあと', () => {
  const { START, NEXT, arrange, soldPhone, SOLD_MAIL } = new Function(`${read('yosoku-henkan/words.js')}${read('yosoku-henkan/sold.js')}; return { START, NEXT, arrange, soldPhone, SOLD_MAIL };`)();
  const learn = (...lines: string[][]) => {
    const weight: Record<string, Record<string, number>> = {};
    for (const words of lines) words.forEach((w, i) => ((weight[words[i - 1] ?? '^'] ??= {})[w] = (weight[words[i - 1] ?? '^'][w] ?? 0) + 1));
    return weight;
  };

  it('answers with the words the player taught, and says which they are', () => {
    const before = soldPhone({ START, NEXT, arrange }, {});
    const after = soldPhone({ START, NEXT, arrange }, learn(['いま', '駅', 'に着いた', '。'], ['ごめん', '明日は', '行けない', '。']));
    const boss = (x: typeof before) => x.all.find((m: any) => m.start === '明日は');
    expect(boss(before).text).toBe('明日は病院に行く。');
    expect(before.all.every((m: any) => m.mine === 0)).toBe(true);
    expect(boss(after).text).toBe('明日は行けない。');
    expect(boss(after).steps.filter((s: any) => s.mine).map((s: any) => s.w)).toEqual(['行けない', '。']);
    expect(after.three[0].turned).toBeGreaterThanOrEqual(after.three[2].turned);
    expect(after.habit).toMatchObject({ p: 'いま', w: '駅' });
  });

  it('starts every mail with a word that is on the keyboard, and always has an answer', () => {
    for (const m of SOLD_MAIL) {
      expect(START).toContain(m.start);
      expect(m.reply.at(-1)[0], m.who).toBeNull();
      for (const [k] of m.reply.slice(0, -1)) expect([...START, ...Object.values(NEXT).flat()].some((w) => (w as string).includes(k) || k.includes(w as string)), `${m.who}: ${k}`).toBe(true);
    }
  });
});

describe('予約は5名様です: はじめの1回', () => {
  it('has words in both places for every line that is said along the way', () => {
    const game = read('yoyaku-gomei/game.js');
    const keys = [...game.matchAll(/lesson\('(\w+)'\)/g), ...game.matchAll(/\['(\w+)', (?:g\.roles|ui\.turn)/g)].map((m) => m[1]);
    expect(new Set(keys).size).toBeGreaterThanOrEqual(9);
    for (const place of Object.values(PLACES) as any[]) {
      for (const k of keys) expect(place.ui.teach[k] ?? place.ui.hint[k], `${place.id}: ${k}`).toBeTruthy();
      for (const line of Object.values(place.ui.teach) as string[]) expect(line.length, line).toBeLessThanOrEqual(46);
    }
  });

  it.each(['yofuke-oden', 'yoyaku-gomei', 'yosoku-henkan'])('%s starts at once, without a card to read', (slug) => {
    const code = ['index.html', 'game.js', 'poster.js'].map((f) => { try { return read(`${slug}/${f}`); } catch { return ''; } }).join('\n');
    expect(code).not.toMatch(/rules\(\(\) =>|'わかった'|\$\('rulesGo'\)\.textContent/);
  });
});
