import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as I from '../public/play/hikitsugi-memo/ichidai.js';
import * as K from '../public/play/hikitsugi-memo/koutai.js';
import * as L from '../public/play/hikitsugi-memo/logic.js';
import * as R from '../public/play/hikitsugi-memo/rules.js';
import { PEOPLE, takeOver, tasksOf } from '../public/play/hikitsugi-memo/tsuzuki.js';

const page = readFileSync(new URL('../public/play/hikitsugi-memo/index.html', import.meta.url), 'utf8');
/** A run as the page starts it. */
function day(seed: number, more: object = {}) {
  const w = L.newWorld(seed);
  const run: any = {
    w, shift: 1, waited: [], mails: [], read: [], missed: [], facts: {}, contradictions: [], knowCode: false,
    pub: { broken: [w.b1], color: 0, episodes: [], notice: null }, pend: { fixes: [], color: null, episodes: [], notice: null }, ...more,
  };
  L.deliverMails(run);
  return run;
}
const sleep = (run: any) => {
  run.waited.push(false);
  run.shift++;
  L.deliverMails(run);
};
const readAll = (run: any) => (run.read = run.mails.map((m: any) => m.id));
/** The first seed whose world is like that. */
const seedOf = (test: (w: any) => boolean) => {
  for (let seed = 1; ; seed++) if (test(L.newWorld(seed))) return seed;
};
const check = (run: any, ...lines: string[]) => L.checkMemo(run, lines) as { label: string; ok: boolean; old: boolean }[];

describe('引き継ぎメモ: what the memo handed on', () => {
  it('takes a job said in one word when only one of the four can be meant', () => {
    const run = day(seedOf((w) => w.jobs.includes('食堂の皿洗い係')));
    run.facts.job = '食堂の皿洗い係';
    const said = (line: string) => check(run, line).find((q) => q.label.includes('係') || q.label.includes('部署'))?.ok;
    expect(said('主人公は皿洗い')).toBe(true);
    expect(said('主人公は食堂')).toBe(false);
    expect(said('主人公は調理')).toBe(false);
  });
  it('understands a colour however it is written', () => {
    const ways = [[], ['赤', 'あか', 'レッド'], ['青', '見出しはブルー'], ['緑に', 'みどり'], ['茶', '茶色'], ['紫', 'むらさき', 'パープル']];
    ways.forEach((list, c) => {
      if (!c) return;
      const run = day(seedOf((w) => w.c1 === c && w.c2Shift === 3));
      readAll(run);
      expect(check(run, 'オーナー')).toContainEqual({ label: '見出しの色', ok: false, old: false });
      for (const way of list) expect(check(run, way), way).toContainEqual({ label: '見出しの色', ok: true, old: false });
    });
  });

  it('says that a memo is out of date, not that it forgot, when the owner has changed his mind since', () => {
    // 「見出しは青にして公開ずみ」 was judged 「書きわすれた」 (2026-12-24)
    const run = day(seedOf((w) => w.c1 === 2 && w.c2 === 3 && w.c2Shift === 2 && w.callShift === 1 && w.codeShift === 3));
    run.pub.color = 2;
    readAll(run);
    expect(check(run, '見出しは青にして公開ずみ').map((x) => x.label)).not.toContain('見出しの色'); // done: nothing to hand on
    sleep(run);
    readAll(run);
    expect(check(run, '見出しは青にして公開ずみ')).toContainEqual({ label: '見出しの色', ok: false, old: true });
    expect(check(run, '見出しは、やっぱり緑')).toContainEqual({ label: '見出しの色', ok: true, old: false });
    expect(check(run, '')).toContainEqual({ label: '見出しの色', ok: false, old: false });
  });

  it('knows an old password from a forgotten one, and only asks for what this self has learnt', () => {
    const run = day(seedOf((w) => w.codeShift === 3));
    expect(check(run, '')).toEqual(run.w.callShift === 1 ? [{ label: '電話のお知らせ', ok: false, old: false }] : []);
    run.knowCode = true;
    expect(check(run, `合言葉は${run.w.oldCode}`)).toContainEqual({ label: '合言葉', ok: false, old: true });
    expect(check(run, `あいことば ${run.w.code1.replace(/./g, (d: string) => String.fromCharCode(d.charCodeAt(0) + 0xfee0))}`)).toContainEqual({ label: '合言葉', ok: true, old: false });
    run.shift = 2; // it changes in the next shift: no use handing it on
    expect(check(run, '').map((x) => x.label)).not.toContain('合言葉');
  });

  it('reads names, jobs, dishes and hours as people write them', () => {
    const run = day(5, { facts: {} });
    const has = (key: string, value: string, ...lines: string[]) => {
      run.facts = { [key]: value };
      run.pub.episodes = key === 'item' ? [{}, {}] : [{}];
      return check(run, ...lines).find((x) => x.label === (L.QLABEL as any)[key])!;
    };
    expect(has('name', run.w.names[0], `主人公 ${run.w.names[0].replace(' ', '')}`).ok).toBe(true);
    expect(has('name', run.w.names[0], run.w.names[1])).toMatchObject({ ok: false, old: true });
    expect(has('job', '経理部の新人', '新人（経理部）').ok).toBe(true);
    expect(has('job', '経理部の新人', '経理課の新人').ok).toBe(false);
    expect(has('job', '食堂の調理係', '食堂で調理').ok).toBe(true);
    expect(has('item', 'サバの味噌煮定食', '幽霊はサバみそ定食').ok).toBe(true);
    expect(has('item', 'サバの味噌煮定食', '幽霊はサバ味噌煮丼').ok).toBe(false);
    expect(has('item', 'ハンバーグ定食', '煮込みハンバーグ定食').ok).toBe(false);
    expect(has('item', '煮込みハンバーグ定食', '煮込みハンバーグ').ok).toBe(true);
    const phone = day(seedOf((w) => w.callShift === 1 && w.nset === 1 && w.notice === 1));
    expect(check(phone, '四時に止まると出す')).toContainEqual({ label: '電話のお知らせ', ok: true, old: false });
    expect(check(phone, '2時に止まると出す')).toContainEqual({ label: '電話のお知らせ', ok: false, old: true });
  });

  it('every wanted thing is understood when it is written down as the game itself says it', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const run = day(seed);
      for (let s = 1; s < L.SHIFTS; s++) {
        readAll(run);
        run.knowCode = true;
        run.facts = { name: run.w.names[seed % 4], job: run.w.jobs[seed % 4], ...(s > 1 ? { item: run.w.items[seed % 4] } : {}) };
        run.pub.episodes = Array(s).fill({});
        const c = L.COLORS[L.latestColor(run)]!.name;
        const lines = [L.currentCode(run), ...Object.values(run.facts), c, L.noticeOpts(run)[run.w.notice]!.text] as string[];
        for (const x of check(run, ...lines)) expect(x.ok, `${seed}/${s} ${x.label}`).toBe(true);
        sleep(run);
      }
    }
  });
});

describe('引き継ぎメモ: the first day', () => {
  it('has three mails in its first three hours; the white page comes with the second', () => {
    const run = day(seedOf((w) => w.codeShift === 3 && w.c2Shift === 3 && w.callShift === 2), { teach: true, short: true, pub: { broken: [], color: 0, episodes: [], notice: null } });
    expect(run.mails.map((m: any) => m.who)).toEqual(['オーナー', '管理係', '読者']);
    sleep(run);
    expect(run.mails.some((m: any) => m.shift === 2 && m.subj === 'けさのレビュー')).toBe(true);
    expect(run.pub.broken).toEqual([run.w.b1]);
    // Somebody else's day is as it was
    expect(day(9).mails).toHaveLength(4);
  });

  it('gives nothing away in the fields of the memo, and shows the way on after it', () => {
    expect(page).not.toContain('placeholder');
    expect(page).toContain("ready ? '起きる' : 'すぐ起きる'");
    expect(page).toMatch(/class="big" id="wakeNowBtn"/);
  });
});

describe('引き継ぎメモ: a day handed to somebody else', () => {
  const BASE = 180_000 * 3 * 3600 * 1000 + 23 * 60 * 1000;
  /** A day by somebody who does this and that, handed on after `shifts` shifts. */
  function worked(seed: number, shifts: number, short = false): any {
    const run: any = R.newRun(seed, { teach: short, base: BASE });
    run.teach = false;
    L.deliverMails(run);
    const r = L.rng(seed);
    for (let s = 1; s <= shifts; s++) {
      if (s > 1) R.wakeUp(run, r() < 0.5, run.shiftBase + 3 * R.HOUR);
      R.beginShift(run);
      for (let i = 0; i < 40; i++) {
        const digit = () => Math.floor(r() * 6);
        R.act(run, [`m${Math.floor(r() * run.mails.length)}`, 'a', `s${digit()}`, `f${digit()}`, `c${digit()}`, `n${digit()}`, `w${digit() % 4}${digit() % 4}`, 'r', `p${L.currentCode(run)}`, 'p1000', 'l'][Math.floor(r() * 11)]!);
      }
      R.writeMemo(run, [`見出しは緑、${s}`, '', '𠮷野家の\'"<b>牛']);
    }
    return run;
  }
  it('is the same day on the other phone, to the last line of the diary', () => {
    for (let seed = 1; seed <= 80; seed++)
      for (const shifts of [1, 2, 3, 4]) {
        const mine = worked(seed * 7919, shifts, seed % 3 === 0);
        const got: any = K.fromHash(K.toHash(mine));
        expect(got, `${seed}/${shifts}`).not.toBeNull();
        for (const key of ['shift', 'did', 'diary', 'pub', 'pend', 'facts', 'contradictions', 'mails', 'read', 'checks', 'missed', 'waited', 'shiftBase', 'wasted']) expect(got[key], key).toEqual(mine[key]);
        expect(got.memos.slice(1)).toEqual(mine.memos.slice(1));
        expect(got.phase).toBe(shifts === 4 ? 'done' : 'sleep');
        expect(R.scoreOf(got)).toEqual(R.scoreOf(mine));
      }
  });
  const takeOverDone = (): any => R.replay({ ...PEOPLE[0]!, waited: [true, true], base: BASE });
  it('is not taken when the link was cut or changed', () => {
    const hash = K.toHash(worked(5, 2));
    expect(K.fromHash(hash.slice(0, -9))).toBeNull();
    expect(K.fromHash(K.toHash(takeOverDone()).replace('m0', 'm9'))).toBeNull();
    for (const bad of ['', '#hikitsugi=', '#hikitsugi=1.n.1.-.zz.', '#a=b', null]) expect(K.fromHash(bad)).toBeNull();
    expect(hash.length).toBeLessThan(900);
  });
  it('remembers on the device which hours were its own, and not in the link', () => {
    let mine: any = K.markMine(null, 12, 1);
    mine = K.markMine(mine, 12, 3);
    for (let i = 100; i < 115; i++) mine = K.markMine(mine, i, 2);
    expect([1, 2, 3].map((s) => K.isMine(mine, 12, s))).toEqual([true, false, true]);
    expect(K.isMine(null, 12, 1)).toBe(false);
  });
});

describe('引き継ぎメモ: 前の人のつづき', () => {
  const finish = (run: any, tokens: string[]) => tokens.every((t) => R.act(run, t));
  const index = (run: any, key: string) => R.poolOf(run.w, key).indexOf(run.facts[key]);
  /** The rest of the story, told as it was. */
  const stories = (run: any) => L.EPISODES.slice(run.pub.episodes.length).map((e: any) => 'w' + e.qs.map((q: any) => (run.facts[q.key] ? index(run, q.key) : 0)).join(''));
  it.each(PEOPLE.map((p) => [p.id, p] as const))('%s: with the three lines all five can be done, without them not', (id, p) => {
    const fresh = () => takeOver(id) as any;
    expect(p.memos.flat().every((l) => l.length <= 20)).toBe(true);
    expect(tasksOf(fresh()).filter((t) => t[1]).length).toBeLessThan(3);
    const know = (run: any) => ['c' + L.latestColor(run), 'n' + run.w.notice, ...stories(run), ...run.pub.broken.map((b: number) => 'f' + b)];
    const run = fresh();
    const white = run.pub.broken.length;
    // Who is white is in a mail; the turtle got no further than one figure of the password.
    if (white) expect(finish(run, ['m' + run.mails.find((m: any) => m.shift === 4 && m.who === 'レビュー係').id])).toBe(true);
    if (id !== 'kechi') expect(finish(run, ['r'])).toBe(true); // the name is in none of the other four
    if (id === 'kame') expect(finish(run, ['l'])).toBe(true);
    expect(finish(run, [...know(run), 'p' + L.currentCode(run)]), `${R.left(run)} minutes`).toBe(true);
    expect(tasksOf(run).every((t) => t[1])).toBe(true);
    expect(R.fanLetter(run)).toContain(run.facts.item);
    expect(R.fanLetter(fresh())).toBe('');
    // What was said on the telephone stands in no mail; for the later three, looking the rest up leaves no time either.
    const blind = fresh();
    expect(JSON.stringify(blind.mails)).not.toContain(L.noticeOpts(blind)[blind.w.notice]!.text);
    if (id !== 'jiman' && id !== 'kame') expect(finish(blind, ['l', 'a', 'r', ...know(blind), 'p' + L.currentCode(blind)])).toBe(false);
  });
});

describe('引き継ぎメモ: 1台で交代', () => {
  const game = (players: number, first = 0) => ({ players, first });
  it('shares the four shifts in turn, and begins the next day with the next person', () => {
    const turns = (p: number, first = 0) => [1, 2, 3, 4].map((s) => I.turnOf(game(p, first), s));
    expect(turns(4)).toEqual([1, 2, 3, 4]);
    expect(turns(3)).toEqual([1, 2, 3, 1]);
    expect(turns(2)).toEqual([1, 2, 1, 2]);
    expect(turns(3, I.nextFirst(game(3)))).toEqual([2, 3, 1, 2]);
    expect(I.nextFirst(game(2, 1))).toBe(0);
  });
  it('says who may look on: those who have worked, never those still to come', () => {
    expect(I.handOver(game(3), 1)).toEqual({ next: 1, behind: [], away: [2, 3] });
    expect(I.handOver(game(3), 3)).toEqual({ next: 3, behind: [1, 2], away: [] });
    expect(I.handOver(game(4), 2)).toEqual({ next: 2, behind: [1], away: [3, 4] });
    expect(I.handOver(game(2), 3)).toEqual({ next: 1, behind: [2], away: [] });
  });
  const seed = seedOf((w) => w.callShift === 1 && w.codeShift === 3 && w.c2Shift === 2 && w.nset === 1);
  const start = () => {
    const run: any = R.newRun(seed, { base: 0 });
    L.deliverMails(run);
    R.beginShift(run);
    return run;
  };
  const next = (run: any, lines: string[]) => {
    R.writeMemo(run, lines);
    R.wakeUp(run, true, run.shiftBase + 3 * R.HOUR);
    R.beginShift(run);
  };
  const labels = (x: { lost: { label: string }[] }) => x.lost.map((l) => l.label);

  it('blames the one who dropped a thing, once, and nobody who never had it', () => {
    const run = start();
    // The first hears the telephone and writes nothing of it; the colour mail stays shut.
    const one = I.passOn(run, ['よろしく', '', '']);
    expect(labels(one)).toEqual(['電話のお知らせ']);
    next(run, ['よろしく', '', '']);
    expect(labels(I.passOn(run, ['', '', ''], one.carried))).toEqual([]);
  });
  it('follows a thing handed on by memo, even if the next one does nothing with it', () => {
    const run = start();
    const code = run.w.code1;
    expect(R.act(run, 'm1') && R.act(run, 'm0')).toBeTruthy();
    const lines = [code, L.COLORS[run.w.c1]!.name, L.noticeOpts(run)[run.w.notice]!.text];
    const one = I.passOn(run, lines);
    expect(one.lost).toEqual([]);
    expect(one.carried.sort()).toEqual(['code', 'color', 'notice']);
    next(run, lines);
    // The second shift: the owner changes the colour, the second one does not open that mail.
    const two = I.passOn(run, ['', '', ''], one.carried);
    expect(labels(two)).toEqual(['電話のお知らせ']);
    // Opens it and copies the old colour: that is 古いまま
    const mail = run.mails.find((m: any) => m.shift === 2 && m.tag === 'color');
    R.act(run, 'm' + mail.id);
    expect(I.passOn(run, [L.COLORS[run.w.c1]!.name], one.carried).lost).toContainEqual({ label: '見出しの色', old: true });
  });
  it('knows the story facts of whoever wrote the episode', () => {
    const run = start();
    expect(R.act(run, 'w00')).toBeTruthy();
    expect(labels(I.passOn(run, ['', '', '']))).toEqual(expect.arrayContaining(['主人公の名前', '主人公の部署・係']));
    const lines = [run.facts.name, run.facts.job, L.noticeOpts(run)[run.w.notice]!.text];
    const one = I.passOn(run, lines);
    expect(one.lost).toEqual([]);
    next(run, lines);
    expect(labels(I.passOn(run, [run.facts.job, lines[2]!], one.carried))).toEqual(['主人公の名前']);
  });
  it('tells it in one line a hand-over', () => {
    expect(I.lostLines(2, [{ label: '電話のお知らせ', old: false }])).toEqual(['電話のお知らせは、2人めのメモで消えました']);
    expect(I.lostLines(1, [])).toEqual(['1人めのメモでは、何も消えませんでした']);
    expect(I.lostLines(3, [{ label: '合言葉', old: true }])[0]).toContain('古いまま');
  });
});
