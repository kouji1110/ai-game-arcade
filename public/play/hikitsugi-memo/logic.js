/*
 * 引き継ぎメモ: この世界で起きること（だれが、いつ、何を言ってくるか）と、メモの読みとり。画面のことは index.html。
 */
export const SHIFTS = 4;
export const SHIFT_MIN = 180;
// 1台で交代の見出しの言葉。ペンの字（pen.woff2）はこのファイルの漢字から切るので、ここに置く
export const PARTY_NAME = 'みんなで交代';
export const TURN_OF = 'の番';

// ---------- random ----------
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pick(r, arr) {
  return arr[Math.floor(r() * arr.length)];
}
export function shuffle(r, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- the world ----------
export const PAGES = ['トップ', 'ゲーム一覧', '小説', 'ギャラリー', '運営日誌', 'このサイトについて'];
export const COLORS = [
  { name: '黒', hex: '#1d1b18' },
  { name: '赤', hex: '#c8361d' },
  { name: '青', hex: '#2a4f8f' },
  { name: '緑', hex: '#2f6b3a' },
  { name: '茶色', hex: '#7a5230' },
  { name: 'むらさき', hex: '#6a3f86' },
];
const NAME_SETS = [
  ['真鍋 さとみ', '真壁 さとみ', '真鍋 さとこ', '間部 さとみ'],
  ['小野寺 ゆう', '小野田 ゆう', '小野寺 ゆい', '大野寺 ゆう'],
  ['春日 千夏', '春田 千夏', '春日 千秋', '春日 小夏'],
];
const JOB_SETS = [
  ['経理部の新人', '経理部の部長', '総務部の新人', '経理課の新人'],
  ['食堂の調理係', '食堂のレジ係', '売店の調理係', '食堂の皿洗い係'],
];
const ITEM_SETS = [
  ['サバの味噌煮定食', 'サバの塩焼き定食', 'アジフライ定食', 'サバの味噌煮丼'],
  ['ハンバーグ定食', 'ハンバーグカレー', 'メンチカツ定食', '煮込みハンバーグ定食'],
  ['かけうどん', 'きつねうどん', 'かけそば', '月見うどん'],
];
export const ENDS = ['幽霊がいなくなる', '幽霊は明日も来る', '幽霊の正体が分かる', '主人公も幽霊と食べる'];
export const STORY = '社員食堂の幽霊';
export const EPISODES = [
  { qs: [{ key: 'name', free: true }, { key: 'job', free: true }] },
  { qs: [{ key: 'name' }, { key: 'item', free: true }] },
  { qs: [{ key: 'job' }, { key: 'item' }] },
  { qs: [{ key: 'name' }, { key: 'end', free: true }] },
];
// what the owner asks for on the phone; it must go up on the 4th shift, word for word
export const NOTICE_SETS = [
  [
    { text: '年末年始もふつうに更新します', key: 'ふつう' },
    { text: '年末年始は更新をお休みします', key: '休' },
    { text: '年末も毎日1つずつ増やします', key: '毎日' },
    { text: '年始は、3日から更新します', key: '3日' },
  ],
  [
    { text: '夜中の2時から少しのあいだ止まります', key: '2時' },
    { text: '夜中の4時から少しのあいだ止まります', key: '4時' },
    { text: '朝の6時から少しのあいだ止まります', key: '6時' },
    { text: '夜中の2時から、1日止まります', key: '1日' },
  ],
];
export const QLABEL = { name: '主人公の名前', job: '主人公の部署・係', item: '幽霊がいつも頼むもの', end: 'この話の終わり方' };
export const SHORT = { name: '名前', job: '部署・係', item: '幽霊の注文', end: '終わり方' };

export function newWorld(seed) {
  const r = rng(seed);
  const c1 = 1 + Math.floor(r() * 5);
  let c2 = 1 + Math.floor(r() * 5);
  if (c2 === c1) c2 = (c2 % 5) + 1;
  const code = () => String(1000 + Math.floor(r() * 9000));
  const oldCode = code();
  let code1 = code();
  let code2 = code();
  if (code1 === oldCode) code1 = String(((+code1 - 999) % 9000) + 1000);
  if (code2 === code1) code2 = String(((+code2 - 999) % 9000) + 1000);
  const b1 = 1 + Math.floor(r() * 2); // 2nd or 3rd in the menu
  const others = shuffle(r, [1, 2, 3, 4, 5].filter((p) => p !== b1));
  const b2 = others[0];
  const b3 = others[1];
  const nset = Math.floor(r() * NOTICE_SETS.length);
  // the first memo: the code is always stale; the other two lines are sometimes wrong too
  const lie2 = r() < 0.5;
  let lieColor = 1 + Math.floor(r() * 5);
  if (lieColor === c1) lieColor = (lieColor % 5) + 1;
  const lie3 = r() < 0.5;
  return {
    seed,
    c1,
    c2,
    c2Shift: r() < 0.5 ? 2 : 3,
    codeShift: r() < 0.5 ? 2 : 3,
    callShift: r() < 0.5 ? 1 : 2,
    nset,
    notice: Math.floor(r() * 4),
    firstMemo: [
      '合言葉は ' + oldCode,
      lie2 ? '白いページはもう直した' : '小説はまだ1話も書いていない',
      lie3 ? 'オーナーは見出しを' + COLORS[lieColor].name + 'に' : '見出しの色は黒のまま',
    ],
    oldCode,
    code1,
    code2,
    b1,
    b2,
    b3,
    names: NAME_SETS[Math.floor(r() * NAME_SETS.length)],
    jobs: JOB_SETS[Math.floor(r() * JOB_SETS.length)],
    items: ITEM_SETS[Math.floor(r() * ITEM_SETS.length)],
  };
}

// ---------- mail ----------
function addMail(run, m) {
  m.id = run.mails.length;
  m.shift = run.shift;
  run.mails.push(m);
}
// replies need real people, and real people take three hours
function reply(run, m) {
  if (run.waited[run.waited.length - 1]) addMail(run, m);
  else run.missed.push(m.who + '「' + m.subj + '」');
}
/** 起きたときに届いているメールを、run に入れる。 */
export function deliverMails(run) {
  const w = run.w;
  const s = run.shift;
  const review = { who: 'レビュー係', subj: 'けさのレビュー', body: ['スマホで見たら、どこかのページが真っ白でした。', 'メニューの2つ目か3つ目だったと思います。'] };
  if (s === 1) {
    addMail(run, { who: 'オーナー', subj: 'トップのことで', tag: 'color', body: ['トップの見出しの色を、' + COLORS[w.c1].name + 'にしてもらえますか。', 'いまの黒はちょっと重い気がします。'] });
    addMail(run, { who: '管理係', subj: '合言葉が新しくなりました', tag: 'code', body: ['公開に使う合言葉を変えました。', '新しい合言葉は ' + w.code1 + ' です。', '前の合言葉はもう使えません。'] });
    // はじめての3時間は、3通だけ。真っ白なページは、つぎの3時間に来る
    if (!run.short) addMail(run, review);
    addMail(run, { who: '読者', subj: '連載、楽しみです', body: ['新しい連載「' + STORY + '」、楽しみにしています。', '3時間ごとに1話ずつ出るんですよね？'] });
  }
  if (s === 2 && run.short) {
    addMail(run, review);
    run.pub.broken.push(w.b1);
  }
  if (s >= 2) {
    if (run.regressionPending) {
      reply(run, { who: '読者', subj: 'また白い？', body: ['気のせいかもしれませんが、どこかのページが、また白くなっている気がします。', 'さっきまでは見られたんですが。'] });
    }
    if (run.ownerFeedback) {
      reply(run, { who: 'オーナー', subj: '見出しを見ました', body: [run.ownerFeedback] });
      run.ownerFeedback = null;
    }
    if (s === w.c2Shift) {
      addMail(run, { who: 'オーナー', subj: 'さっきの件、やっぱり', tag: 'color', body: ['見出しの色ですが、やっぱり' + COLORS[w.c2].name + 'にしてください。', '何度もごめんなさい。'] });
    }
    if (s === w.codeShift) {
      addMail(run, { who: '管理係', subj: '合言葉が変わります', tag: 'code', body: ['念のため、合言葉をもう一度変えました。', '新しい合言葉は ' + w.code2 + ' です。'] });
    }
    if (run.pub.episodes.length < s - 1) {
      reply(run, { who: '読者', subj: '連載の続きは？', body: ['「' + STORY + '」、まだ ' + run.pub.episodes.length + ' 話しか出ていませんね。', '続き、待っています。'] });
    }
    // the reviewer walks the site while you sleep, and names every white page
    const white = run.pub.broken.filter((p) => (s !== 3 || p !== w.b3) && (s !== 2 || !run.short || p !== w.b1));
    if (white.length) {
      reply(run, { who: 'レビュー係', subj: '寝ているあいだに見回りました', body: ['いま真っ白なページ: ' + white.map((p) => '「' + PAGES[p] + '」').join(''), 'ほかのページは見られました。'] });
    }
    const last = run.contradictions.filter((c) => c.shift === s - 1);
    if (last.length) {
      reply(run, {
        who: '読者',
        subj: '第' + last[0].ep + '話のこと',
        body: ['第' + last[0].ep + '話で、' + QLABEL[last[0].key] + 'が前の話とちがっていました。', '「' + last[0].was + '」じゃなかったでしたっけ？'],
      });
    }
  }
  if (s === 3) {
    addMail(run, { who: 'レビュー係', subj: 'ページがくずれています', body: ['「' + PAGES[w.b3] + '」のページが真っ白でした。', 'ほかのページは見られました。'] });
    if (!run.pub.broken.includes(w.b3)) run.pub.broken.push(w.b3);
  }
  if (s === 4) {
    addMail(run, {
      who: 'オーナー',
      subj: '今日の分',
      body: ['見出しの色の件、まだでしたら、今日中にお願いします。前のメールでお願いした色です。', 'それと、前に電話でお願いした「お知らせ」、今日トップに出してくださいね。言ったとおりの文で。'],
    });
    addMail(run, { who: '読者', subj: '最終回？', body: ['「' + STORY + '」、次が最終回ですか？', 'あの幽霊、いなくならないでほしいな。'] });
  }
  run.regressionPending = false;
}
export function currentCode(run) {
  return run.shift >= run.w.codeShift ? run.w.code2 : run.w.code1;
}
export function noticeOpts(run) {
  return NOTICE_SETS[run.w.nset];
}
export function latestColor(run) {
  return run.shift >= run.w.c2Shift ? run.w.c2 : run.w.c1;
}

// ---------- what the next self needs ----------
/** ことばの書きかたのゆれを、そろえる。「の」と空白と句読点は見ない。二時は2時。 */
export function norm(t) {
  return String(t)
    .normalize('NFKC')
    .replace(/[一二三四五六七八九](?=[時日])/g, (c) => '一二三四五六七八九'.indexOf(c) + 1)
    .replace(/[\s、。・,.\/「」『』:：()（）の]/g, '');
}
// 書いた人に分かる書きかたなら、どれでもよい
const COLOR_WORDS = [/黒|くろ|ブラック/, /赤|あか|レッド/, /青|あお|ブルー/, /緑|みどり|グリーン/, /茶|ブラウン/, /紫|むらさき|パープル/];
const ITEM_WORDS = {
  サバの味噌煮定食: /(味噌|みそ|ミソ)煮?(定食|$)/, サバの塩焼き定食: /塩焼/, アジフライ定食: /(アジ|あじ|鯵)フライ/, サバの味噌煮丼: /(味噌|みそ|ミソ)煮?丼/,
  ハンバーグ定食: /(^|[^みこ])ハンバーグ定食/, ハンバーグカレー: /ハンバーグカレー/, メンチカツ定食: /メンチ/, 煮込みハンバーグ定食: /煮込み?ハンバーグ/,
  かけうどん: /かけうどん/, きつねうどん: /きつね/, かけそば: /かけ(そば|蕎麦)/, 月見うどん: /月見/,
};
const NOTICE_WORDS = { ふつう: /ふつう|普通|通常|いつも/, 休: /休|やすみ/, 毎日: /毎日|(1|一)つずつ/ };
/** メモの text（norm ずみ）に、そのことが書いてあるか。 */
const says = {
  code: (v, text) => text.includes(v),
  name: (v, text) => text.includes(norm(v)),
  // 「経理部の新人」も「新人（経理部）」も同じ
  job: (v, text) => v.split('の').every((p) => text.includes(norm(p).replace(/係$/, ''))),
  item: (v, text) => ITEM_WORDS[v].test(text),
  end: (v, text) => text.includes(norm(v)),
  color: (v, text) => COLOR_WORDS[v].test(text),
  notice: (v, text) => (NOTICE_WORDS[v] ? NOTICE_WORDS[v].test(text) : text.includes(norm(v))),
};

/** 次の自分に要ること。kind と want は読みとり用、others は、同じことの、いまはちがう答え。 */
export function needsNow(run) {
  const w = run.w;
  const s = run.shift;
  const need = [];
  // the code: only if it still works next time, and this self actually learned it
  if (run.knowCode && s + 1 < w.codeShift === s < w.codeShift) need.push({ label: '合言葉', kind: 'code', want: currentCode(run), others: [w.oldCode, w.code1, w.code2] });
  // story facts that a later episode will ask again
  const written = run.pub.episodes.length + run.pend.episodes.length;
  const pool = { name: w.names, job: w.jobs, item: w.items, end: ENDS };
  for (const key of Object.keys(run.facts)) {
    if (EPISODES.slice(written).some((e) => e.qs.some((q) => q.key === key))) need.push({ label: QLABEL[key], kind: key, want: run.facts[key], others: pool[key] });
  }
  // the colour the owner wants, if this self read the request and it is not up yet
  const want = latestColor(run);
  const asked = run.mails.some((m) => m.tag === 'color' && run.read.includes(m.id) && (m.shift >= w.c2Shift) === (s >= w.c2Shift));
  if (asked && run.pub.color !== want && run.pend.color !== want) need.push({ label: '見出しの色', kind: 'color', want, others: COLORS.map((_, i) => i) });
  // the phone call
  if (s >= w.callShift && run.pub.notice === null) need.push({ label: '電話のお知らせ', kind: 'notice', want: noticeOpts(run)[w.notice].key, others: noticeOpts(run).map((o) => o.key) });
  return need;
}
/**
 * メモで渡せたか。old: 同じことについて、もうちがう答えが書いてある。「見出しは青にして公開ずみ」と書いても、
 * オーナーが「やっぱり緑に」と言ったあとなら、忘れたのではなく、古い（2026-12-24 に指摘された）。
 */
const jobParts = (v) => v.split('の').map((p) => norm(p).replace(/係$/, ''));
/** 「皿洗い」だけでも、4つのうち1つに決まるなら、伝わっている。短く書くのが、このゲームの芯。 */
function onlyJob(want, all, text) {
  const said = new Set(all.flatMap(jobParts).filter((p) => text.includes(p)));
  const fits = all.filter((v) => [...said].every((p) => jobParts(v).includes(p)));
  return said.size > 0 && fits.length === 1 && fits[0] === want;
}
export function checkMemo(run, lines) {
  const text = norm(lines.join(' '));
  return needsNow(run).map((n) => {
    const ok = says[n.kind](n.want, text) || (n.kind === 'job' && onlyJob(n.want, n.others, text));
    return { label: n.label, ok, old: !ok && n.others.some((v) => v !== n.want && says[n.kind](v, text)) };
  });
}
