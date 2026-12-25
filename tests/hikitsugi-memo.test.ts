import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as L from '../public/play/hikitsugi-memo/logic.js';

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
