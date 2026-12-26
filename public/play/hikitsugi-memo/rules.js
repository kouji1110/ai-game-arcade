/*
 * 引き継ぎメモ: 1つ1つの仕事が、この日を何に変えるか。画面のことは index.html、だれが何を言ってくるかは logic.js。
 * したことは、短い字（トークン）で残る。同じ日に同じ字をあてはめれば、同じ日になる。だからリンクで人に渡せる（koutai.js）。
 *   m3 メールを読む　a 前のメールをさがす　s1 ページを見る　f1 直す　c2 色を変える　n0 お知らせ
 *   w02 話を書く（選んだものの番号）　r 読みかえす　p4127 公開する　l 合言葉を問い合わせる
 */
import { COLORS, ENDS, EPISODES, PAGES, SHIFTS, SHIFT_MIN, SHORT, STORY, checkMemo, currentCode, deliverMails, latestColor, newWorld, noticeOpts } from './logic.js';

export const HOUR = 3600 * 1000;

export function newRun(seed, { teach = false, legacy = null, base = 0 } = {}) {
  const w = newWorld(seed);
  return {
    v: 2,
    w,
    teach, // はじめての3時間を、1つずつ教えている
    short: teach, // はじめての3時間はメール3通だけ
    arrived: teach ? 1 : null, // 届いたメールの数（教えているあいだは、1通ずつ届く）
    tabs: teach ? ['mail'] : null, // 出ているタブ（要るときに1つずつ出る）
    legacy: !!legacy,
    shift: 1,
    phase: 'wake', // wake | work | write | sleep | done
    shiftBase: base,
    wakeAt: 0,
    waited: [],
    used: 0,
    memos: [legacy || w.firstMemo],
    checks: [], // what each memo carried to the next self
    missed: [], // replies that never arrived because the player woke early
    pub: { broken: teach ? [] : [w.b1], color: 0, episodes: [], notice: null }, // on the site
    pend: { fixes: [], color: null, episodes: [], notice: null }, // not yet published
    facts: {}, // first decided story facts
    contradictions: [],
    regressionDone: false,
    mails: [],
    read: [],
    seen: { pages: {}, mails: [] }, // per shift: what this self has looked at
    knowCode: false,
    storyRead: false,
    archive: false,
    wasted: 0,
    wrongCodes: 0,
    uselessFixes: 0,
    diary: [[]],
    did: [''],
    ownerFeedback: null,
  };
}

export const left = (run) => SHIFT_MIN - run.used;
export const pendingCount = (run) => run.pend.fixes.length + (run.pend.color !== null ? 1 : 0) + (run.pend.notice !== null ? 1 : 0) + run.pend.episodes.length;
export const poolOf = (w, key) => ({ name: w.names, job: w.jobs, item: w.items, end: ENDS })[key];
export const epSummary = (e) => e.qs.map((q) => SHORT[q.key] + '「' + e.a[q.key] + '」').join('・');
export const writtenCount = (run) => run.pub.episodes.length + run.pend.episodes.length;

export function beginShift(run) {
  run.phase = 'work';
  run.used = 0;
  run.seen = { pages: {}, mails: [] };
  run.knowCode = false;
  run.storyRead = false;
  run.archive = false;
  run.diary[run.shift - 1] ||= [];
  if (run.did) run.did[run.shift - 1] ||= '';
}

const JOBS = {
  m(run, n) {
    const m = run.mails[n];
    if (!m || m.shift > run.shift || run.seen.mails.includes(n) || (m.shift < run.shift && !run.archive)) return null;
    const first = !run.read.includes(n);
    return [first || m.shift === run.shift ? 10 : 5, first ? 'メール「' + m.subj + '」（' + m.who + '）を読んだ。' : null, () => {
      run.seen.mails.push(n);
      if (first) run.read.push(n);
      const cs = run.w.codeShift;
      if (m.tag === 'code' && run.shift >= cs === m.shift >= cs) run.knowCode = true;
    }];
  },
  a: (run) => (run.archive || run.shift === 1 ? null : [30, '前のメールをさがした。', () => (run.archive = true)]),
  s(run, i) {
    if (!PAGES[i] || run.seen.pages[i]) return null;
    const ok = !run.pub.broken.includes(i);
    return [10, '「' + PAGES[i] + '」を見た。' + (ok ? 'ふつうだった。' : '真っ白だった。'), () => (run.seen.pages[i] = { ok, color: run.pub.color })];
  },
  f(run, i) {
    if (!PAGES[i]) return null;
    if (run.pub.broken.includes(i) && !run.pend.fixes.includes(i)) return [30, '「' + PAGES[i] + '」を直した（まだ公開していない）。', () => run.pend.fixes.push(i)];
    return [30, '「' + PAGES[i] + '」を直そうとしたが、直すところがなかった。', () => {
      run.uselessFixes++;
      run.wasted += 30;
      return 'useless';
    }];
  },
  c: (run, i) => (COLORS[i] ? [20, 'トップの見出しを' + COLORS[i].name + 'にした（まだ公開していない）。', () => (run.pend.color = i)] : null),
  n(run, i) {
    const o = noticeOpts(run)[i];
    return o && run.shift === SHIFTS ? [20, 'トップに「' + o.text + '」のお知らせを用意した（まだ公開していない）。', () => (run.pend.notice = i)] : null;
  },
  w(run, _, text) {
    const n = writtenCount(run) + 1;
    const ep = EPISODES[n - 1];
    if (!ep || text.length !== ep.qs.length) return null;
    const a = {};
    ep.qs.forEach((q, i) => (a[q.key] = poolOf(run.w, q.key)[text[i]]));
    if (Object.values(a).some((v) => !v)) return null;
    const e = { n, qs: ep.qs, a };
    return [40, '「' + STORY + '」第' + n + '話を書いた（' + epSummary(e) + '）。', () => {
      for (const q of ep.qs) {
        const v = a[q.key];
        if (!run.facts[q.key]) run.facts[q.key] = v;
        else if (run.facts[q.key] !== v) run.contradictions.push({ ep: n, key: q.key, was: run.facts[q.key], now: v, shift: run.shift });
      }
      run.pend.episodes.push(e);
      return e;
    }];
  },
  r: (run) => (run.storyRead ? null : [20, '公開ずみの話を読みかえした。', () => (run.storyRead = true)]),
  l: (run) => (run.knowCode ? null : [30, '管理係にいまの合言葉を問い合わせた。', () => (run.knowCode = true)]),
  p(run, _, code) {
    if (code.length !== 4) return null;
    if (code !== currentCode(run)) return [10, '合言葉「' + code + '」で公開しようとしたが、ちがっていた。', () => {
      run.wrongCodes++;
      run.wasted += 10;
      return 'wrong';
    }];
    const n = pendingCount(run);
    return [10, n ? '合言葉を入れて公開した（' + n + '件）。' : '合言葉を入れて公開した（変更なし）。', () => publish(run)];
  },
};
function publish(run) {
  run.knowCode = true;
  const fixedNow = run.pend.fixes.length > 0;
  run.pub.broken = run.pub.broken.filter((p) => !run.pend.fixes.includes(p));
  if (run.pend.color !== null) {
    run.pub.color = run.pend.color;
    const want = latestColor(run);
    run.ownerFeedback =
      run.pub.color === want
        ? 'ありがとうございます。' + COLORS[want].name + '、いい感じです。'
        : '見出しが' + COLORS[run.pub.color].name + 'になっていました。お願いしたのは' + COLORS[want].name + 'です。';
  }
  if (run.pend.notice !== null) run.pub.notice = run.pend.notice;
  run.pub.episodes = run.pub.episodes.concat(run.pend.episodes);
  run.pend = { fixes: [], color: null, episodes: [], notice: null };
  if (fixedNow && !run.regressionDone) {
    // fixing one page quietly breaks another; it shows up after the next sleep
    run.regressionDone = true;
    run.regressionArmed = true;
  }
}

/** 仕事を1つする。できないとき（時間がない、もうした）は null、できたら { out }。 */
export function act(run, token) {
  const text = token.slice(1);
  const job = JOBS[token[0]]?.(run, Number(text), text);
  if (!job || left(run) < job[0]) return null;
  run.used += job[0];
  if (job[1]) run.diary[run.shift - 1].push(job[1]);
  if (run.did) run.did[run.shift - 1] += token;
  return { out: job[2]() };
}

/** 3行を書いて、この3時間を終える。 */
export function writeMemo(run, lines) {
  if (run.shift < SHIFTS) run.checks.push(checkMemo(run, lines));
  run.memos.push(lines);
  run.diary[run.shift - 1].push('次の自分へのメモを書いた。');
}
/** 次の3時間に起きる。waited: 3時間待ったか（待つと、返事が届いている） */
export function wakeUp(run, waited, base) {
  run.waited.push(!!waited);
  run.shiftBase = base;
  run.shift++;
  run.diary[run.shift - 1] = [];
  const before = run.missed.length;
  if (run.regressionArmed) {
    run.regressionArmed = false;
    if (!run.pub.broken.includes(run.w.b2)) run.pub.broken.push(run.w.b2);
    run.regressionPending = true;
  }
  deliverMails(run);
  run.missedNow = run.missed.length - before;
}

/** はじめから、したことをもう一度あてはめる。1つでも合わなければ null。 */
export function replay({ seed, short = false, did, memos, waited, base = 0 }) {
  const run = newRun(seed, { teach: short, base });
  run.teach = false;
  deliverMails(run);
  for (let i = 0; i < did.length; i++) {
    if (i) wakeUp(run, waited[i - 1], base + 3 * HOUR * i);
    beginShift(run);
    for (const t of did[i].match(/[a-z]\d*/g) ?? []) if (!act(run, t)) return null;
    if (run.did[i] !== did[i] || !memos[i]) return null;
    writeMemo(run, memos[i]);
  }
  run.phase = run.shift === SHIFTS ? 'done' : 'sleep';
  return run;
}

/** 点。1日ぶん（4回）を終えたとき。 */
export function scoreOf(run) {
  const w = run.w;
  const want = latestColor(run);
  const items = [];
  let owner = 0;
  let ownerNote = '見出しは' + COLORS[run.pub.color].name + '。頼まれたのは' + COLORS[want].name + 'でした。';
  if (run.pub.color === want) {
    owner = 20;
    ownerNote = '見出しは最後に頼まれた' + COLORS[want].name + 'になっていました。';
  } else if (run.pub.color === w.c1 && want !== w.c1) {
    owner = 7;
    ownerNote = '見出しは' + COLORS[w.c1].name + '。オーナーは途中で「やっぱり' + COLORS[want].name + '」と言っていました。';
  }
  items.push(['オーナーの注文', ownerNote, owner, 20]);

  const opts = noticeOpts(run);
  let call = 0;
  let callNote = '電話で頼まれたお知らせ「' + opts[w.notice].text + '」は、出ていませんでした。';
  if (run.pub.notice === w.notice) {
    call = 15;
    callNote = '電話で頼まれたとおりのお知らせが出ました。';
  } else if (run.pub.notice !== null) {
    call = 3;
    callNote = '出したお知らせは「' + opts[run.pub.notice].text + '」。頼まれたのは「' + opts[w.notice].text + '」でした。';
  }
  items.push(['電話の約束', callNote, call, 15]);

  const eps = run.pub.episodes.length;
  const bad = run.contradictions.length;
  let storyNote = '公開した話は ' + eps + ' / 4 話。';
  storyNote += bad ? '前の話と食いちがったところが ' + bad + ' か所（' + run.contradictions.map((c) => '第' + c.ep + '話の' + SHORT[c.key]).join('、') + '）。' : eps >= 2 ? '食いちがいはありませんでした。' : '';
  items.push(['連載', storyNote, eps * 4 + (eps >= 2 ? Math.max(0, 9 - bad * 3) : 0), 25]);

  const broken = run.pub.broken;
  items.push(['ページ', broken.length ? '真っ白のまま残ったページ: ' + broken.map((p) => '「' + PAGES[p] + '」').join('') : '真っ白なページは、ひとつも残っていませんでした。', Math.max(0, 15 - broken.length * 6), 15]);

  const asked = run.checks.flat();
  const got = asked.filter((x) => x.ok).length;
  items.push(['引き継ぎ', 'メモで次の自分に渡せたこと ' + got + ' / ' + asked.length + '（下の「メモ」に、1回ずつ出ています）。', asked.length ? Math.round((25 * got) / asked.length) : 25, 25]);
  return { items, total: items.reduce((a, x) => a + x[2], 0), memo: got + '/' + asked.length };
}

/** 最終回が出たあとに届く、読者の1通。えらんだ終わり方に答える。 */
export function fanLetter(run) {
  const end = run.pub.episodes[EPISODES.length - 1]?.a.end;
  const dish = run.facts.item;
  return [
    'いなくなってしまいましたね。あしたは、わたしがあの席で' + dish + 'を食べます。',
    'よかった、明日も来るんですね。注文はもう分かっています。' + dish + 'ですよね。',
    'あの人だったんですか。気づかなかったので、1話から読みなおします。',
    '読みおわったら、おなかがすきました。昼は' + dish + 'にします。',
  ][ENDS.indexOf(end)] ?? '';
}
