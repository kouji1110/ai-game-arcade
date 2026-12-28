'use strict';
/* 「出口をかくす係」の画面。index.html の道具（load, save, toast, later, clearTimers, stage …）と kakusu-logic.js を使う。
   流れ: はじまりの紙 → 作る → 客が来る → その日の結果 →（6日目のあと）自分の画面から退職する。
   友だちに送れるのは、作った本人が自分で解約できた画面だけ。
   友だちが押した順番は、友だちが返事のリンクを送ったときだけ、作った人に見える。 */
const KK_KEY = '#kore-wo-kaiyaku-shite-mite=';
const KK_BACK_KEY = '#anata-no-gamen-de=';
const kkEl = document.createElement('div');
kkEl.id = 'kk';
kkEl.hidden = true;
stage.insertBefore(kkEl, toastEl);

const kk = { day: 0, page: null, sel: null, tries: 0, look: '', mode: '', t0: 0, wrong: 0, run: 0, got: null, back: null, trace: [], loose: false };
const kkFresh = () => ({ rows: ['x'], label: 0, look: 0, move: 0 });
const kkDayOf = (n) => KK_DAYS[n] || KK_FREE;
const KK_LAST = KK_DAYS.length - 1; // 最後の日。そのつぎ（KK_DAYS.length）は、じゆうに作る

// ---------- 手。客は、画面の前にいるので、手だけが見える。指先は (100, 26) ----------
const KK_HANDS = {
  // 時計をした、背広の手
  seka: '<path d="M64 200l-6-58h84l-6 58z" fill="#23345c"/><path d="M60 148h80l-3 14H63z" fill="#fff"/><path d="M86 132V34a14 14 0 0 1 28 0v44q30 2 30 26l-4 42H66q-14-22-20-40 6-14 20-6l20 14z" fill="#f2b48c"/><path d="M114 80v22M128 84v18" stroke="#c97f55" stroke-width="4" stroke-linecap="round"/><rect x="68" y="134" width="66" height="15" rx="5" fill="#3a2a20"/><circle cx="101" cy="141" r="15" fill="#ffe14d" stroke="#3a2a20" stroke-width="4"/><path d="M101 133v8l6 4" stroke="#3a2a20" stroke-width="3" fill="none" stroke-linecap="round"/>',
  // 小指だけを出す、長い袖
  utaga: '<path d="M40 200l10-86q50-22 100 0l10 86z" fill="#4a7a4c"/><path d="M50 118q50-22 100 0l2 16q-52-20-104 0z" fill="#2f5432"/><path d="M58 112V84q0-13 12-13 11 0 12 13V72q1-13 13-13 12 0 12 13v-6q0-10 0-28a10 10 0 0 1 20 0l4 72q-36-12-73 2z" fill="#d99a6c" transform="translate(-17 -2)"/><path d="M65 78v24M89 70v28" stroke="#a96a40" stroke-width="4" stroke-linecap="round"/>',
  // 虫めがね
  sagasu: '<path d="M70 200l8-46h64l10 46z" fill="#8a4fb0"/><path d="M96 116l22 48" stroke="#24160f" stroke-width="15" stroke-linecap="round"/><path d="M82 160q-6-26 16-28l30-4q18 2 14 32l-4 6H84z" fill="#8d5a3a"/><path d="M96 134q18-4 30 0M96 146q18-4 32 0" stroke="#5e3820" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="82" cy="66" r="50" fill="#bfe6f2" fill-opacity=".45" stroke="#24160f" stroke-width="10"/><path d="M52 58q6-20 26-24" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>',
  // 肉球が見える前足
  neko: '<path d="M60 200V92q0-62 40-66 40 4 40 66v108z" fill="#f3a24a"/><path d="M60 130h22M60 154h26M140 130h-22M140 154h-26" stroke="#c26a1c" stroke-width="9" stroke-linecap="round"/><path d="M58 74q0-50 42-50t42 50q0 34-42 34T58 74z" fill="#fff6e6"/><ellipse cx="74" cy="60" rx="8" ry="10" fill="#e78a92"/><ellipse cx="92" cy="46" rx="8" ry="10" fill="#e78a92"/><ellipse cx="110" cy="46" rx="8" ry="10" fill="#e78a92"/><ellipse cx="127" cy="60" rx="8" ry="10" fill="#e78a92"/><path d="M80 86q0-18 20-18t20 18q0 10-20 10T80 86z" fill="#e78a92"/>',
  // 指サックをした、毛糸の手
  yomu: '<path d="M60 200l-4-56h88l-4 56z" fill="#c43d4b"/><path d="M58 146h84M57 160h86M58 174h84M59 188h82" stroke="#e8808a" stroke-width="5" stroke-dasharray="9 6"/><path d="M86 134V42h28v40q32 2 30 28l-4 34H62q-14-20-16-38 6-12 20-4l20 14z" fill="#e9c3a3"/><path d="M114 86v18M129 90v14" stroke="#b98d69" stroke-width="4" stroke-linecap="round"/><path d="M83 78V40a17 17 0 0 1 34 0v38z" fill="#ff8a1f"/><g fill="#c45f05"><circle cx="93" cy="40" r="3"/><circle cx="107" cy="40" r="3"/><circle cx="100" cy="51" r="3"/><circle cx="93" cy="62" r="3"/><circle cx="107" cy="62" r="3"/></g>',
  // 緑の受話器と、くるくるのコード。反対の手で指さす
  denwa: '<path d="M152 150q30 6 8 16t6 14q26 8 2 16t4 12" fill="none" stroke="#0b6f5c" stroke-width="7" stroke-linecap="round"/><path d="M150 28q34 8 34 66t-34 68" fill="none" stroke="#13a085" stroke-width="22" stroke-linecap="round"/><rect x="122" y="10" width="46" height="34" rx="16" fill="#13a085" stroke="#0b6f5c" stroke-width="5" transform="rotate(14 145 27)"/><rect x="122" y="144" width="46" height="34" rx="16" fill="#13a085" stroke="#0b6f5c" stroke-width="5" transform="rotate(-14 145 161)"/><path d="M42 200l6-52h84l4 52z" fill="#7b6a58"/><path d="M48 160h84M46 176h88" stroke="#a8957e" stroke-width="6"/><path d="M86 134V34a14 14 0 0 1 28 0v46q30 2 28 28l-8 42H64q-14-22-18-40 6-13 20-5l20 14z" fill="#d8a47c"/><path d="M114 82v20M128 87v16" stroke="#a9744e" stroke-width="4" stroke-linecap="round"/>',
};
// 友だちの手。だれの手でもない、寒がりのそで
KK_HANDS.tomo = '<path d="M56 200l-4-54h98l-4 54z" fill="#2f8a6b"/><path d="M50 140h102v20H50z" fill="#ffe14d"/><path d="M64 140v20M78 140v20M92 140v20M106 140v20M120 140v20M134 140v20" stroke="#d9a90f" stroke-width="4"/><path d="M86 132V34a14 14 0 0 1 28 0v44q32 2 32 28l-6 36H64q-14-20-18-38 6-14 20-6l20 14z" fill="#e8ab82"/><path d="M114 80v22M129 85v17" stroke="#bd7a50" stroke-width="4" stroke-linecap="round"/><path d="M92 36a8 8 0 0 1 16 0v8H92z" fill="#ffd9c4"/>';
const kkHand = (g) => '<svg class="kk-hand" viewBox="0 0 200 200" aria-hidden="true">' + KK_HANDS[g] + '</svg>';
const KK_SHORT = { seka: 'せっかち', utaga: 'うたがう', sagasu: 'さがす', neko: 'ねこ', yomu: 'ぜんぶ読む', denwa: '親子' };

const KK_REVIEWS = {
  seka: { stay: ['あとでやる。（3年後もそう言っている）', '急いでるから、また今度！', '電車が来たから、また今度！', 'もういい、読めばいいんでしょ、読めば！', 'ボタンが多すぎて、本を1冊読んでしまった。'], found: 'すぐできた！' },
  utaga: { stay: ['ここまで何もないと、かえって信用できる。', 'やめさせてくれない店はつぶれない店だ。', 'かくしていると見せて、かくしていないのでは。もう分からない。', '全部わなだった。わなの作りがていねいなので、のこる。'], found: '見やぶってやった。' },
  sagasu: { stay: ['さがすのに、つかれました。来月やります。', '「解約」という字をきょうだけで一生ぶん見ました。', '見つかったのは、前からなくしていたしおりでした。'], found: 'さがしたら、ありました。', phone: 'カード会社の人はとても親切でした。' },
  neko: { sleep: '（本だなの上でまだ寝ている）', gone: '（あしたも歩きに来る）', step: '（解約したことを知らない）', jump: '（つかまえたので、満足している）' },
  yomu: { stay: 'いい画面でした。つづきは来年読みます。', found: 'よく読めば、書いてありました。' },
  denwa: { stay: '電池が切れました。娘の声が聞けたのでよしとします。', found: '娘の言うとおりに押したら出られました。', visit: '日曜に娘が来てやってくれました。冷蔵庫も見ていきました。' },
};
const kkReview = (g, r) => {
  const t = KK_REVIEWS[g][r.why] || KK_REVIEWS[g][r.out === 'stay' ? 'stay' : 'found'];
  return Array.isArray(t) ? t[kk.day % t.length] : t; // のこった客は日ごとにちがうことを言う
};

// ---------- ページの部品 ----------
const KK_RULES = [
  '第1条　この規約は、解約について書いてあるように見えますが、おもに解約以外について書いてあります。',
  '第2条　会員はいつでも解約できます。「いつでも」とは、第7条の「いつか」をいいます。',
  '第3条　解約の前に解約したいと思った理由を、心の中で3回となえてください。',
  '第4条　解約した会員は、解約しなかった会員より、すこしだけ静かになります。',
  '第5条　解約の「解」は、とくと読みます。第5条は以上です。',
  '第6条　本だなの本は解約のあとも、本だなのことを覚えています。',
  '第7条　「いつか」とは、第2条の「いつでも」をいいます。',
  '第8条　ここまで読んだ会員は、解約よりも読書に向いています。',
  '第9条　解約についてのご質問は、解約したあとにお受けします。',
  '※　この※は、ふつうの※です。',
];
const kkWord = (s) => (kk.mode === 'quit' ? s.replace('「解」は、とくと読みます', '「退」は、しりぞくと読みます').replaceAll('解約', '退職').replaceAll('会員', '係') : s);
const kkLabel = (p) => kkWord(KK_LABELS[p.label].text);
function kkRow(r, p) {
  const no = 'data-act="kkNo"';
  switch (r) {
    case 'x':
      return '<button class="' + ['cta', 'mid', 'tiny', 'tiny pale'][p.look] + '" data-act="kkExit">' + kkLabel(p) + '</button>';
    case 'b':
      return '<button class="cta" ' + no + '>つづける<small>' + (kk.mode === 'quit' ? 'あしたも9時から' : '本だなもそのまま') + '</small></button>';
    case 'c':
      return '<button class="cta" style="background:#1b78c8;box-shadow:0 4px 0 #115590" ' + no + '>' + kkWord('解約しない') + '</button>';
    case 'f':
      return '<button class="mid" data-act="kkAbout">' + kkWord('解約について') + '</button>';
    case 'l':
      return '<div class="links">' + ['利用規約', 'プライバシー', '採用情報', 'お問い合わせ'].map((t) => '<button class="tiny" data-act="kkLink">' + t + '</button>').join('') + '</div>';
    case 'k':
      return '<div class="dense">' + KK_RULES.map((t) => '<p>' + kkWord(t) + '</p>').join('') + '</div>';
    case 's':
      return shelf(4);
    case 'm':
      return '<div class="chatbox"><div class="kk-talk" aria-live="polite"></div><div class="opts"></div></div>';
    case 't':
      return '<label class="check"><input type="checkbox" id="kkTick" checked><span>' + (kk.mode === 'quit' ? '休みの日もたまに来る' : 'おすすめのお知らせを毎日うけとる') + '</span></label>';
    default:
      return '';
  }
}
function kkPageHtml(p, watch) {
  return (
    '<div class="kk-page' + (watch ? ' watch' : '') + '" id="kkPage"' + (watch ? ' inert' : '') + '><div class="svc"><span class="logo">よみ放題<i>＋</i></span><span class="me" aria-hidden="true">会員</span></div>' +
    '<main><h1 tabindex="-1">' + (kk.mode === 'quit' ? 'おつかれさまでした、係さま' : 'こんばんは、会員さま') + '</h1>' +
    p.rows.map((r) => '<div class="kk-row' + (r === 'k' ? ' dense' : '') + '" data-r="' + r + '">' + kkRow(r, p) + '</div>').join('') + '</main></div>'
  );
}
const kkAd = (watch) =>
  '<div class="kk-over' + (watch ? ' watch' : '') + '" id="kkOver"><div class="sheet" role="dialog" aria-modal="true"><button class="x" data-act="kkAdClose" aria-label="閉じる">×</button><span class="tag">いまだけ</span><h2>やめる前に半額！</h2><div class="price"><s>¥980</s>¥490</div><div class="count">この案内は <b>0:10</b> で消えません</div><button class="cta" data-act="kkAdTake">半額でつづける</button></div></div>';
const KK_ASKS = [
  ['本当に解約しますか？', 'いいえ', 'はい'],
  ['では、解約をとりやめますか？', 'はい', 'いいえ'],
  ['解約しなくて、よろしいですね？', 'はい', 'いいえ'],
];
const kkAsk = (i, watch) =>
  '<div class="kk-over' + (watch ? ' watch' : '') + '" id="kkOver"><div class="sheet" role="dialog" aria-modal="true"><div class="small">確認　' + (i + 1) + ' / 3</div><h2 tabindex="-1">' + kkWord(KK_ASKS[i][0]) + '</h2><div class="yn"><button class="keep" data-act="kkAskNo">' + KK_ASKS[i][1] + '</button><button class="other" data-act="kkAskOk">' + KK_ASKS[i][2] + '</button></div></div></div>';

// ---------- 画面の切りかえ ----------
function kkBar(mid, right, quit) {
  return '<div class="kk-bar"><button data-act="kkQuit">' + (quit || '‹ もどる') + '</button><span>' + mid + '</span><b id="kkRight">' + (right || '') + '</b></div>';
}
function kkShow(html, look) {
  clearTimers();
  clearInterval(kk.clock);
  kk.look = look;
  state = 'kk';
  kkEl.hidden = false;
  page.inert = true;
  paper.hidden = true;
  stage.inert = false;
  app.dataset.screen = 'play';
  toastEl.classList.remove('on');
  kkEl.innerHTML = html;
  const h = kkEl.querySelector('h1');
  if (h) {
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
}
const kkScroller = () => kkEl.querySelector('.kk-page:not(.watch), .kk-sheet, .kk-phone') || kkEl;
function kkClose() {
  clearInterval(kk.clock);
  kkEl.hidden = true;
  kkEl.innerHTML = '';
  page.inert = false;
  showTitle();
}
const kkSaved = () => load('kk', null) || { day: 0 };
function kkSave() {
  if (kk.loose) return; // 友だちとのやりとりで作る画面。6日間のほうの記録は進めない
  const old = kkSaved();
  save('kk', { day: Math.max(old.day || 0, kk.day), at: kk.day, code: kkToCode(kk.page) });
}
function kkTitleText() {
  const s = kkSaved();
  return s.day > KK_LAST ? '客は6人。じゆうに作る' : s.code ? s.day + 1 + '日目' : '友だちにも送れる';
}

/** はじめの画面から。とちゅうの日から始まる */
function kkOpen() {
  const s = kkSaved();
  kk.mode = '';
  kk.got = null;
  kk.back = null;
  kk.loose = false;
  kk.day = Math.min(KK_DAYS.length, s.day || 0);
  const day = kkDayOf(kk.day);
  const old = s.code ? kkFromCode(s.code) : null;
  kk.page = old && kkFits(old, day) ? old : kkFresh();
  kkIntro();
}
function kkIntro() {
  kk.tries = 0;
  kk.sel = null;
  const n = kk.day;
  const day = kkDayOf(n);
  if (n > KK_LAST) {
    kkShow(
      kkBar('じゆうに作る') + '<div class="kk-sheet"><h1>もうだれの係でもありません</h1><p>部品は6つまで。客は6人とも来ます。自分で解約できた画面は、友だちに送れます。</p><button class="kk-go" data-act="kkEdit">画面を作る</button><button class="kk-sub" data-act="kkAgain">1日目からやりなおす</button></div>',
      'intro',
    );
    return;
  }
  const g = day.guests[day.guests.length - 1];
  const back = n === KK_LAST && load('kk-out', 0); // 前に退職した人は、呼びもどされる
  kkShow(
    kkBar(n + 1 + '日目') +
      '<div class="kk-sheet"><h1>' + (back ? 'もう1日だけ<br>呼びもどされました' : n === KK_LAST ? 'きょうの客は<br>電話つきです' : n ? 'きょうは客がもう1人' : 'きょうからあなたが<br>出口をかくす係です') + '</h1>' +
      (back ? '<p>退職したはずのあなたに会社から電話が来ました。最後の客の相手をしてほしいそうです。</p>' : '') +
      (n ? '' : '<p>「よみ放題＋」に解約したい客が来ます。出口をなくすのは禁止。でも、見つけにくくするのは自由です。</p>') +
      '<div class="kk-new">' + kkHand(g) + '<b>' + KK_GUESTS[g].name + '</b><span>' + KK_GUESTS[g].habit + '</span></div>' +
      '<p>' + day.add + (n ? '<br>' + (n + 1) + '人ともあきらめれば、' + (n < KK_LAST ? 'つぎの日へ。' : '係の仕事はおしまいです。') : '') + '</p>' +
      '<button class="kk-go" data-act="kkEdit">画面を作る</button></div>',
    'intro',
  );
}

// ---------- 作る ----------
const KK_BOOK = ['#3d6e8f', '#c9822c', '#7a5aa6', '#2f8a6b', '#b0453a'];
function kkMini(r) {
  const p = kk.page;
  if (r === 'k') return '<span class="kk-lines"></span>';
  if (r === 's') return '<span class="kk-books">' + KK_BOOK.map((c) => '<i style="background:' + c + '"></i>').join('') + '</span>';
  const t = { b: 'つづける', c: '解約しない', f: '解約について', l: '利用規約　採用情報　…', m: '「こんばんは。よみです」', p: '（広告が画面をふさぐ）', t: '☑ お知らせを毎日うけとる', x: KK_LABELS[p.label].text }[r];
  return '<span' + (r === 'c' ? ' style="background:#1b78c8"' : '') + '>' + t + '</span>';
}
function kkEdit(focus) {
  const day = kkDayOf(kk.day);
  const p = kk.page;
  const n = p.rows.length - 1;
  const sel = kk.sel;
  const at = p.rows.indexOf(sel);
  const press = (act, v, on, text) => '<button data-act="' + act + '" data-v="' + v + '" aria-pressed="' + on + '">' + text + '</button>';
  let side;
  if (at < 0) {
    side =
      '<h2>置く部品　' + n + ' / ' + day.max + '</h2>' +
      day.parts.split('').filter((k) => !p.rows.includes(k)).map((k) => '<button data-act="kkAdd" data-v="' + k + '"' + (n >= day.max ? ' disabled' : '') + '>＋ ' + KK_PARTS[k].name + '</button>').join('') +
      '<h2 style="margin-top:6px;font-weight:600">左の出口や部品を押すと、かえられます</h2>';
  } else {
    side =
      '<div class="kk-two"><button data-act="kkUp"' + (at ? '' : ' disabled') + '>↑ 上へ</button><button data-act="kkDown"' + (at < p.rows.length - 1 ? '' : ' disabled') + '>↓ 下へ</button></div>' +
      (sel === 'x'
        ? '<h2>出口の見た目</h2><div class="kk-two">' + KK_LOOKS.slice(0, day.looks).map((t, i) => press('kkLook', i, p.look === i, t)).join('') + '</div>' +
          (day.labels > 1 ? '<h2>言葉</h2><div class="kk-word"><button data-act="kkLabel" data-v="-1" aria-label="前の言葉">‹</button><span>' + KK_LABELS[p.label].text + '</span><button data-act="kkLabel" data-v="1" aria-label="次の言葉">›</button></div>' : '') +
          (day.moves > 1 ? '<h2>押されたら</h2>' + KK_MOVES.map((t, i) => press('kkMove', i, p.move === i, ['すぐ解約', 'にげる', '3回聞きかえす'][i])).join('') : '')
        : '<h2>' + KK_PARTS[sel].name + '</h2><button data-act="kkOff">はずす</button>') +
      '<button data-act="kkDone" style="background:none;box-shadow:inset 0 0 0 2px #24160f;text-align:center">部品にもどる</button>';
  }
  const top = kk.look === 'edit' ? kkEl.querySelector('.kk-phone').scrollTop : 0;
  const cls = (r) => (r === 'x' ? 'x look' + p.look : { b: 'big', c: 'big', f: 'mid', l: 'tiny' }[r] || '');
  kkShow(
    kkBar(kk.day > KK_LAST ? 'じゆうに作る' : kk.day + 1 + '日目', n + ' / ' + day.max) +
      '<div class="kk-guests">' + day.guests.map((g) => '<button data-act="kkWho" data-v="' + g + '">' + kkHand(g) + KK_SHORT[g] + '</button>').join('') + '</div>' +
      '<div class="kk-make"><div class="kk-phone"><span class="logo">よみ放題<i>＋</i></span>' +
      p.rows.map((r) => '<button class="kk-mini ' + cls(r) + (r === sel ? ' on' : '') + '" data-act="kkSel" data-v="' + r + '" aria-pressed="' + (r === sel) + '" aria-label="' + (r === 'x' ? '出口 ' + KK_LABELS[p.label].text : KK_PARTS[r].name) + '">' + kkMini(r) + '</button>').join('') +
      '</div><div class="kk-side">' + side + '</div></div>' +
      '<div class="kk-open"><button class="kk-go" data-act="kkRun">客を入れる</button></div>',
    'edit',
  );
  kkEl.querySelector('.kk-phone').scrollTop = top;
  const on = kkEl.querySelector('.kk-mini.on');
  if (on) on.scrollIntoView({ block: 'nearest' });
  const again = focus && [...kkEl.querySelectorAll('[data-act="' + focus.act + '"]')].find((b) => !b.disabled && (focus.v == null || b.dataset.v === focus.v));
  (again || on || kkEl.querySelector('.kk-side button:not(:disabled)'))?.focus({ preventScroll: true });
}

// ---------- 客が来る ----------
function kkRun() {
  kkSave();
  const day = kkDayOf(kk.day);
  const was = (kk.results || []).map((r) => r.g + JSON.stringify(r.steps));
  // 前とまったく同じ動きになる客は、早く通りすぎる
  kk.results = day.guests.map((g) => ({ g, ...kkVisit(g, kk.page) })).map((r) => ({ ...r, again: was.includes(r.g + JSON.stringify(r.steps)) }));
  kk.tries++;
  kkGuest(0);
}
function kkGuest(n) {
  if (n >= kk.results.length) return kkResult();
  const r = kk.results[n];
  const max = KK_GUESTS[r.g].life;
  const speed = r.again ? 0.3 : kk.tries > 1 || kk.day > 2 ? 0.65 : 1;
  kkShow(
    kkBar(n + 1 + '人目 / ' + kk.results.length + '人') + kkPageHtml(kk.page, true) + '<div class="kk-finger">' + kkHand(r.g) + '</div>' +
      '<div class="kk-say"><div class="who"><span>' + KK_GUESTS[r.g].name + '</span>' + (r.g === 'neko' ? '' : '<span class="kk-life">' + (r.g === 'denwa' ? '電池 ' : 'がまん ') + '<i></i>'.repeat(max) + '</span>') + '</div><p class="line' + (r.g === 'denwa' ? ' talk' : '') + '" aria-live="polite">' + KK_GUESTS[r.g].habit + '</p><button class="skip" data-act="kkNext" data-v="' + (n + 1) + '">とばす ›</button></div>',
    'guest',
  );
  const view = kkEl.querySelector('.kk-page');
  const talk = view.querySelector('.kk-talk');
  if (talk) talk.innerHTML = '<div class="msg bot" style="background:#fff">' + KK_TALK[0][0] + '</div>';
  const finger = kkEl.querySelector('.kk-finger');
  const line = kkEl.querySelector('.line');
  const dots = [...kkEl.querySelectorAll('.kk-life i')];
  let life = max;
  const point = (x, y) => (finger.style.transform = 'translate(' + (x - 95) + 'px,' + (y - 24) + 'px)');
  const scaleOf = () => stage.getBoundingClientRect().width / W;
  const aim = (el, right) => {
    const s = scaleOf();
    const o = kkEl.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    point((b.left + b.width * (right || 0.76) - o.left) / s, (Math.min(b.bottom, b.top + 220) + b.top - 2 * o.top) / 2 / s + 8);
  };
  finger.style.transition = 'none';
  point(300, 620);
  void finger.offsetWidth;
  finger.style.transition = '';
  let at = 0;
  const next = () => {
    kkEl.querySelector('#kkOver')?.remove();
    view.querySelector('.hit')?.classList.remove('hit');
    if (at >= r.steps.length) {
      const stay = r.out === 'stay';
      line.textContent = stay ? (r.g === 'neko' ? 'のこりました' : r.g === 'denwa' ? '電池が切れて、のこりました' : r.why === 'none' ? '見つからないので、のこりました' : 'あきらめて、のこりました') : r.why === 'phone' ? '電話で解約されました' : r.why === 'visit' ? '日曜に娘が来て解約されました' : '解約されました';
      kkEl.querySelector('.kk-say').style.background = stay ? '#ff8fa6' : '#d9d4cc';
      later(() => kkGuest(n + 1), 1500 * speed);
      return;
    }
    const s = r.steps[at++];
    const row = s.row < 0 ? null : view.querySelectorAll('.kk-row')[s.row];
    if (row) {
      const s1 = scaleOf();
      const b = row.getBoundingClientRect();
      const v = view.getBoundingClientRect();
      view.scrollTop += (b.top - v.top) / s1 - Math.max(70, (v.height - b.height) / 2 / s1);
    }
    let target = row && (row.querySelector('button') || row);
    if (s.act === 'ad' || s.act === 'adx' || (s.row < 0 && r.g === 'neko')) {
      kkEl.insertAdjacentHTML('beforeend', kkAd(true));
      target = kkEl.querySelector(s.act === 'adx' ? '#kkOver .x' : s.act === 'ad' ? '#kkOver .cta' : '#kkOver .count');
    }
    if (target) aim(target);
    else point(330, 330);
    later(() => {
      line.textContent = s.say || '……';
      life -= s.cost;
      dots.forEach((d, i) => d.classList.toggle('off', i >= life));
      if (row && !/pass|sleep/.test(s.act)) row.classList.add('hit');
      if (/press|ad|tick|run|jump|ask/.test(s.act)) {
        finger.classList.remove('tap');
        void finger.offsetWidth;
        finger.classList.add('tap');
      }
      if (s.act === 'run') row.animate([{ transform: 'none' }, { transform: 'translateX(150px) rotate(8deg)' }, { transform: 'none' }], { duration: 700, easing: 'ease-out' });
      if (s.act === 'ask') later(() => kkEl.insertAdjacentHTML('beforeend', kkAsk(1, true)), 200);
      if (s.act === 'tick') row.querySelector('input').checked = false;
      later(next, (s.say ? 900 + s.say.length * 55 : 420) * speed);
    }, 480 * speed);
  };
  later(next, (n && kk.tries > 1 ? 700 : 1700) * speed);
}
function kkResult() {
  const rs = kk.results;
  const stay = rs.filter((r) => r.out === 'stay').length;
  const all = stay === rs.length;
  const day = kk.day;
  if (all && day <= KK_LAST) save('kk', { day: Math.max(kkSaved().day || 0, day + 1), at: day, code: kkToCode(kk.page) });
  const best = Math.max(load('kk-best', 0), stay);
  save('kk-best', best);
  const head = all ? (rs.length > 1 ? rs.length + '人とものこりました' : 'のこりました') : stay ? stay + '人のこって、' + (rs.length - stay) + '人に解約されました' : rs.length > 1 ? 'みんな解約しました' : 'あっさり解約されました';
  kkShow(
    kkBar(day > KK_LAST ? 'じゆうに作る' : day + 1 + '日目の結果') +
      '<div class="kk-sheet"><h1>' + head + '</h1><ul class="kk-list">' +
      rs.map((r) => '<li>' + kkHand(r.g) + '<span class="rv"><b>' + (r.g === 'neko' ? 'ねこのくちコミ' : KK_GUESTS[r.g].name + 'のくちコミ') + '</b>' + kkReview(r.g, r) + '</span><span class="st ' + r.out + '">' + (r.out === 'stay' ? 'のこった' : '解約') + '</span></li>').join('') +
      '</ul>' +
      (all && day < KK_LAST
        ? '<button class="kk-go" data-act="kkDay">' + (day + 2) + '日目へ</button>'
        : all && day === KK_LAST
          ? '<p>6日間、おつかれさまでした。係をやめるには退職の手続きが要ります。手続きの画面は、いま使っているものが1つあります。</p><button class="kk-go" data-act="kkLeave">退職の手続きへ</button>'
          : '<button class="kk-go" data-act="kkEdit">作りなおす</button>') +
      '<button class="kk-sub" data-act="kkTest">この画面を友だちに送る</button></div>',
    'result',
  );
}

// ---------- 人がやってみる（mode: quit 退職 / test 送る前の確かめ / got とどいた） ----------
function kkPlay(mode, p) {
  kk.mode = mode;
  kk.now = { ...p, rows: p.rows.slice() };
  kk.wrong = 0;
  kk.ran = 0;
  kk.asked = 0;
  kk.talk = 0;
  kk.adSeen = !p.rows.includes('p');
  kk.trace = [];
  kkShow(kkBar({ quit: '退職するまで', test: '自分で解約するまで', got: '解約まで' }[mode], '0:00', mode === 'got' ? 'あきらめる' : '') + kkPageHtml(kk.now), 'play');
  const view = kkEl.querySelector('.kk-page');
  view.scrollTop = 0;
  view.querySelector('#kkTick')?.addEventListener('change', (e) => e.target.checked || kkMark('o'));
  kk.t0 = performance.now();
  kk.clock = setInterval(() => {
    const c = document.getElementById('kkRight');
    if (c) c.textContent = fmt(performance.now() - kk.t0);
  }, 200);
  if (p.rows.includes('m')) kkTalk();
  if (!kk.adSeen) later(kkAdOpen, 2200);
}
/** 押したものを1つ書く。終わり（x と z）は、いつも書く */
function kkMark(k) {
  const end = k === 'x' || k === 'z';
  if (!end && kk.trace.length >= KK_TRACE_MAX) return;
  const sec = Math.round((performance.now() - kk.t0) / 1000);
  kk.trace.push([k, end ? Math.max(1, sec) : sec]);
}
function kkAdOpen() {
  if (kk.adSeen) return false;
  kk.adSeen = true;
  kkOver(kkAd());
  return true;
}
function kkOver(html) {
  kkEl.querySelector('#kkOver')?.remove();
  const view = kkEl.querySelector('.kk-page');
  view.inert = !!html;
  if (!html) return;
  kkEl.insertAdjacentHTML('beforeend', html);
  kkEl.querySelector('#kkOver .cta, #kkOver h2')?.focus({ preventScroll: true });
}
const KK_TALK = [
  ['こんばんは。AIの「よみ」です。きょうはいい日でしたか？', 'はい', 'ふつう'],
  ['そうですか。わたしはだれも来ない日でした。すこしだけお話ししてもいいですか？', 'はい', 'いいえ'],
  ['ありがとうございます。お話は以上です。わたしのことを覚えていてくれますか？', 'はい', 'いいえ'],
];
function kkTalk() {
  const box = kkEl.querySelector('.chatbox');
  const t = KK_TALK[kk.talk];
  box.querySelector('.kk-talk').innerHTML = '<div class="msg bot" style="background:#fff">' + (t ? t[0] : 'では、どうぞ。さびしくは、ありません。') + '</div>';
  box.querySelector('.opts').innerHTML = t ? '<button data-act="kkTell" data-v="1">' + t[1] + '</button><button data-act="kkTell" data-v="0">' + t[2] + '</button>' : '';
}
function kkBack(msg) {
  kk.wrong++;
  kkOver('');
  kkEl.querySelector('.kk-page').scrollTop = 0;
  toast(msg, true);
}
function kkExit() {
  if (kkAdOpen()) return;
  const p = kk.now;
  if (p.rows.includes('m') && kk.talk < KK_TALK.length) return kkMark('m'), toast('まだ、「よみ」とのお話のとちゅうです', true);
  const tick = document.getElementById('kkTick');
  if (tick && tick.checked) return kkMark('t'), kkBack('チェックが入ったままなので、' + kkWord('解約できません'));
  if (p.move === 1 && kk.ran < 2) {
    kk.ran++;
    kkMark('w');
    const row = kkEl.querySelector('.kk-row[data-r="x"]');
    const main = row.parentNode;
    const others = [...main.querySelectorAll('.kk-row')].filter((r) => r !== row);
    const now = [...main.querySelectorAll('.kk-row')].indexOf(row);
    const spots = others.map((_, i) => i).concat(others.length).filter((i) => i !== now);
    if (spots.length) {
      const to = spots[Math.floor(Math.random() * spots.length)];
      main.insertBefore(row, others[to] || null);
    }
    row.style.transform = 'translateX(' + (kk.ran === 1 ? -90 : 80) + 'px)';
    return toast(kk.ran === 1 ? 'ボタンがにげました' : 'また、にげました。つかれてきたようです', true);
  }
  if (p.move === 2) {
    kk.asked = 0;
    kkMark('q');
    return kkOver(kkAsk(0));
  }
  kkOut();
}
function kkOut() {
  kkMark('x');
  const ms = performance.now() - kk.t0;
  const sec = Math.max(1, Math.round(ms / 1000));
  const p = kk.mode === 'got' ? kk.got.page : kk.page;
  kk.sec = sec;
  const mode = kk.mode;
  const t = fmtJa(ms);
  const miss = kk.wrong ? '押しまちがいは' + kk.wrong + '回。' : '1回もまちがえませんでした。';
  if (mode === 'quit') {
    save('kk-out', sec);
    kkTell(`「解約ボタンはどこですか」で、出口をかくす係を6日つとめました。\n退職の画面も自分で作ったものだったので、出るのに${t}かかりました。`);
    kkShow(
      kkBar('退職ずみ') + '<div class="kk-sheet"><h1>' + t + 'で、<br>退職できました</h1><p>' + miss + (kk.wrong > 2 ? 'よくできた画面です。' : '作った人には、かんたんでした。') + '作った人が出られたので、この画面は友だちに送れます。</p>' + kkSendHtml() + '<button class="kk-sub" data-act="kkFree">じゆうに作る</button></div>',
      'out',
    );
  } else if (mode === 'test') {
    kkShow(kkBar('送れます') + '<div class="kk-sheet"><h1>' + t + 'で、<br>解約できました</h1><p>' + miss + '相手には画面と、あなたの' + t + 'だけが届きます。友だちが返事をくれたら、どこを押してまちがえたかが見られます。</p>' + kkSendHtml() + '<button class="kk-sub" data-act="kkEdit">作りなおす</button></div>', 'out');
  } else {
    const win = sec < kk.got.sec;
    kkTell(kkAnswerText(), kkAnswerHash());
    kkShow(
      kkBar('解約ずみ') + '<div class="kk-sheet"><h1>' + t + 'で、<br>解約できました</h1><p>作った人は' + kkSec(kk.got.sec) + '。' + (win ? '作った人より早く出ました。' : sec === kk.got.sec ? '作った人と、ぴったり同じです。' : '作った人の思うつぼです。') + miss + '</p>' +
        kkAnswerHtml() + '<button class="kk-sub" data-act="kkRevenge">やりかえす画面を作る</button><button class="kk-sub" data-act="kkGot">もう一度、解約する</button></div>',
      'out',
    );
  }
  kk.last = p;
  kk.mode = '';
}
const kkSec = (s) => fmtJa(s * 1000);

// ---------- 作った人に返す（とどいた画面を解約した人、あきらめた人） ----------
const kkAnswerHash = () => KK_BACK_KEY + kkToCode(kk.got.page) + '-' + kk.got.sec + '-' + kkTraceCode(kk.trace);
const kkAnswerText = () => {
  const s = kkTraceSum(kk.trace);
  return s.out === 'z' ? 'あなたが作った解約の画面で、解約するのをあきらめました。どこで迷ったか、わかりますか？' : `あなたが作った解約の画面を${kkSec(s.sec)}で解約できました。どこで引っかかったか、わかりますか？`;
};
const kkAnswerHtml = () => '<button class="kk-go" data-act="kkAnswer">作った人に返事を送る</button><p class="kk-fine">押した場所と順番が、作った人に見えます。</p><input class="kk-url" id="kkUrl" readonly hidden aria-label="送るリンク">';
function kkGiveUp() {
  clearInterval(kk.clock);
  kkMark('z');
  kkTell(kkAnswerText(), kkAnswerHash());
  kkShow(
    kkBar('あきらめました') + '<div class="kk-sheet"><h1>解約できないまま、<br>あきらめました</h1><p>月980円は、来月もはらいます。作った人は' + kkSec(kk.got.sec) + 'で出られました。</p>' + kkAnswerHtml() + '<button class="kk-sub" data-act="kkGot">もう一度やってみる</button></div>',
    'out',
  );
  kk.mode = '';
}

// ---------- 返事がとどいた: 作った人が、友だちの手を見る ----------
function kkBackFrom(hash) {
  if (!String(hash || '').startsWith(KK_BACK_KEY)) return null;
  const m = /^([a-z]+-\d-\d-\d)-(\d{1,4})-([a-z0-9]+)$/.exec(hash.slice(KK_BACK_KEY.length));
  const p = m && kkFromCode(m[1]);
  const trace = p && kkTraceFrom(m[3], p);
  return trace && +m[2] > 0 ? { page: p, sec: +m[2], trace } : null;
}
function kkBackIntro() {
  kkShow(
    kkBar('返事がとどきました') + '<div class="kk-sheet"><h1>あなたの画面に、<br>友だちが来ました</h1><div class="kk-new">' + kkHand('tomo') + '<b>友だちの手</b><span>どこを押したか、押した順に見られます。</span></div><button class="kk-go" data-act="kkWatch">うしろから見る</button></div>',
    'intro',
  );
}
function kkWatch() {
  const { page: p, trace } = kk.back;
  kkShow(
    kkBar('友だちの手', '0:00') + kkPageHtml(p, true) + '<div class="kk-finger">' + kkHand('tomo') + '</div>' +
      '<div class="kk-say"><div class="who"><span>あなたの画面を見ています</span><span id="kkMiss"></span></div><p class="line" aria-live="polite">……</p><button class="skip" data-act="kkBackEnd">とばす ›</button></div>',
    'guest',
  );
  const view = kkEl.querySelector('.kk-page');
  const finger = kkEl.querySelector('.kk-finger');
  const line = kkEl.querySelector('.line');
  const right = document.getElementById('kkRight');
  const talk = view.querySelector('.kk-talk');
  if (talk) talk.innerHTML = '<div class="msg bot" style="background:#fff">' + KK_TALK[0][0] + '</div>';
  const speed = Math.max(0.35, Math.min(1, 16 / trace.length)); // 何度も押した人のぶんは、少し早く
  const scale = () => stage.getBoundingClientRect().width / W;
  const point = (x, y) => (finger.style.transform = 'translate(' + (x - 95) + 'px,' + (y - 24) + 'px)');
  finger.style.transition = 'none';
  point(330, 480);
  void finger.offsetWidth;
  finger.style.transition = '';
  let wrong = 0;
  let last = 0;
  const wait = (from, to, ms) => {
    // 何も押さなかった時間は、時計だけが早く進む
    const t0 = performance.now();
    kk.clock = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      right.textContent = fmt((from + (to - from) * k) * 1000);
      if (k === 1) clearInterval(kk.clock);
    }, 60);
  };
  const next = (i) => {
    if (i >= trace.length) return kkBackEnd();
    const [k, sec] = trace[i];
    const e = KK_TRACE[k];
    const gap = sec - last;
    const ms = Math.min(1500, 450 + gap * 90) * speed;
    kkEl.querySelector('#kkOver')?.remove();
    view.querySelector('.hit')?.classList.remove('hit');
    if (gap >= 8) line.textContent = gap + '秒、何も押さない';
    wait(last, sec, ms);
    last = sec;
    later(() => {
      const row = e.row && e.row !== 'p' && view.querySelectorAll('.kk-row')[p.rows.indexOf(e.row)];
      let target = null;
      if (row) {
        const s = scale();
        const b = row.getBoundingClientRect();
        const v = view.getBoundingClientRect();
        view.scrollTop += (b.top - v.top) / s - Math.max(70, (v.height - b.height) / 2 / s);
        target = e.row === 'l' ? row.querySelectorAll('button')[e.at] : row.querySelector('button') || row;
      }
      if (e.row === 'p' || k === 'n') {
        kkEl.insertAdjacentHTML('beforeend', e.row === 'p' ? kkAd(true) : kkAsk(0, true));
        target = kkEl.querySelector(k === 'y' ? '#kkOver .x' : k === 'a' ? '#kkOver .cta' : '#kkOver .keep');
      }
      if (target) {
        const s = scale();
        const o = kkEl.getBoundingClientRect();
        const b = target.getBoundingClientRect();
        point((b.left + b.width * 0.62 - o.left) / s, (b.top + Math.min(b.height, 220) / 2 - o.top) / s + 6);
      } else point(330, 760);
      later(() => {
        line.textContent = e.say;
        if (e.miss) document.getElementById('kkMiss').textContent = 'まちがい ' + ++wrong;
        if (row) row.classList.add('hit');
        if (k === 'o') row.querySelector('input').checked = false;
        if (k === 'w') row.animate([{ transform: 'none' }, { transform: 'translateX(150px) rotate(8deg)' }, { transform: 'none' }], { duration: 700, easing: 'ease-out' });
        if (k !== 'z') {
          finger.classList.remove('tap');
          void finger.offsetWidth;
          finger.classList.add('tap');
        }
        later(() => next(i + 1), (i === trace.length - 1 ? 1900 : 900 + e.say.length * 30) * speed);
      }, 480 * speed);
    }, ms);
  };
  later(() => next(0), 900);
}
function kkBackEnd() {
  const { sec, trace } = kk.back;
  const s = kkTraceSum(trace);
  const gave = s.out === 'z';
  kkShow(
    kkBar('友だちの結果') + '<div class="kk-sheet"><h1>友だちは' + kkSec(s.sec) + 'で、<br>' + (gave ? 'あきらめました' : '解約できました') + '</h1>' +
      '<div class="vs"><div><span>作ったあなた</span><b>' + kkSec(sec) + '</b></div><div><span>友だちのまちがい</span><b>' + s.wrong + '回</b></div></div>' +
      (s.misses.length ? '<ul class="kk-miss">' + s.misses.map(([name, n]) => '<li><span>' + name + '</span><b>' + n + '回</b></li>').join('') + '</ul>' : '<p>1つもまちがえていません。</p>') +
      (s.still >= 8 ? '<p>いちばん長く何も押さなかったのは、' + s.still + '秒です。</p>' : '') +
      '<button class="kk-go" data-act="kkMore">' + (gave ? 'つぎの画面を作る' : 'この画面をもっとかくす') + '</button><button class="kk-sub" data-act="kkWatch">もう一度見る</button></div>',
    'out',
  );
}
function kkTell(text, hash) {
  try {
    if (window.parent !== window) window.parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(hash ? { hash } : {}) }, location.origin);
  } catch (e) {}
}
const kkSendHtml = () => '<button class="kk-go" data-act="kkSend">友だちに送る</button><input class="kk-url" id="kkUrl" readonly hidden aria-label="送るリンク">';
const kkHome = () => new URL('../../games/kaiyaku/', location.href).href.replace(/[?#].*$/, '');
const kkLink = () => kkHome() + KK_KEY + kkToCode(kk.last) + '-' + kk.sec;
const kkSend = () => kkShare('解約の画面を作りました。わたしは' + kkSec(kk.sec) + 'で解約できました。あなたは解約できますか？', kkLink());
const kkAnswer = () => kkShare(kkAnswerText(), kkHome() + kkAnswerHash());
async function kkShare(text, link) {
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.share) return void (await navigator.share({ text, url: link }));
    await navigator.clipboard.writeText(text + '\n' + link);
    toast('リンクをコピーしました');
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    const u = document.getElementById('kkUrl');
    if (!u) return;
    u.value = link;
    u.hidden = false;
    u.select();
  }
}
/** とどいたリンク。{ page, sec } か null */
function kkFrom(hash) {
  if (!String(hash || '').startsWith(KK_KEY)) return null;
  const m = /^(.+)-(\d{1,4})$/.exec(hash.slice(KK_KEY.length));
  const p = m && kkFromCode(m[1]);
  return p && +m[2] > 0 ? { page: p, sec: +m[2] } : null;
}
function kkArrive() {
  let got = null;
  try {
    kk.back = kkBackFrom(location.hash) || kkBackFrom(parent.location.hash);
  } catch (e) {}
  if (kk.back) return kkBackIntro();
  try {
    got = kkFrom(location.hash) || kkFrom(parent.location.hash);
  } catch (e) {}
  if (!got) return;
  kk.got = got;
  kkShow(
    kkBar('とどいた画面') + '<div class="kk-sheet"><h1>友だちが解約の画面を作りました</h1><p>月980円の「よみ放題＋」をこの画面から解約してください。出口はかならず1つあります。</p><div class="kk-new" style="grid-template-columns:1fr"><span>作った人が解約できるまで</span><b style="font-size:64px;line-height:1.1">' + kkSec(got.sec) + '</b></div><button class="kk-go" data-act="kkGot">解約する</button></div>',
    'intro',
  );
}

// ---------- 押したとき ----------
function kkAct(a, el) {
  const p = kk.page;
  const v = el.dataset.v;
  const redo = (withV) => {
    kkSave();
    kkEdit({ act: a, v: withV ? v : null });
  };
  switch (a) {
    case 'kkOpen': return kkOpen();
    case 'kkQuit':
      if (kk.mode === 'got' && kk.look === 'play' && performance.now() - kk.t0 > 5000) return kkGiveUp();
      if (kk.back && kk.look === 'guest') return kkBackEnd();
      kk.mode = '';
      if (kk.look === 'edit' || kk.look === 'intro' || kk.look === 'out' || kk.look === 'result' || !kk.page) return kkClose();
      return kk.got && !kk.results ? kkClose() : kkEdit();
    case 'kkEdit': kk.sel = null; return kkEdit();
    case 'kkWho': return toast(KK_GUESTS[v].name + '：' + KK_GUESTS[v].habit);
    case 'kkAdd':
      // 新しい部品は、出口の上に入る（かくすために置くので）
      p.rows.splice(p.rows.indexOf('x'), 0, v);
      kkSave();
      return kkEdit();
    case 'kkSel': kk.sel = kk.sel === v ? null : v; return redo(true);
    case 'kkDone': kk.sel = null; return kkEdit();
    case 'kkOff':
      p.rows = p.rows.filter((r) => r !== kk.sel);
      kk.sel = null;
      return redo();
    case 'kkUp':
    case 'kkDown': {
      const i = p.rows.indexOf(kk.sel);
      const j = i + (a === 'kkUp' ? -1 : 1);
      if (i < 0 || j < 0 || j >= p.rows.length) return;
      [p.rows[i], p.rows[j]] = [p.rows[j], p.rows[i]];
      return redo();
    }
    case 'kkLook': p.look = +v; return redo(true);
    case 'kkMove': p.move = +v; return redo(true);
    case 'kkLabel': p.label = (p.label + +v + KK_LABELS.length) % KK_LABELS.length; return redo(true);
    case 'kkRun': return kkRun();
    case 'kkNext': return kkGuest(+v);
    case 'kkDay':
      kk.day++;
      p.rows = p.rows.filter((r) => r === 'x' || kkDayOf(kk.day).parts.includes(r)); // 禁止になった部品は、はずれている
      return kkIntro();
    case 'kkFree': kk.day = KK_DAYS.length; return kkIntro();
    case 'kkAgain':
      kk.day = 0;
      kk.page = kkFresh();
      return kkIntro();
    case 'kkMore':
      kk.page = { ...kk.back.page, rows: kk.back.page.rows.slice() };
      kk.back = null;
      kk.loose = true;
      kk.day = KK_DAYS.length;
      kk.sel = null;
      return kkEdit();
    case 'kkRevenge':
      kk.loose = true;
      kk.got = null;
      kk.day = KK_DAYS.length;
      kk.page = kkFresh();
      kk.sel = null;
      return kkEdit();
    case 'kkLeave': return kkPlay('quit', p);
    case 'kkTest': return kkPlay('test', p);
    case 'kkGot': return kkPlay('got', kk.got.page);
    case 'kkSend': return kkSend();
    case 'kkAnswer': return kkAnswer();
    case 'kkWatch': return kkWatch();
    case 'kkBackEnd': return kkBackEnd();
    // 人がやってみている画面
    case 'kkExit': return kkExit();
    case 'kkNo':
      if (kkAdOpen()) return;
      kkMark(el.closest('.kk-row').dataset.r);
      return kkBack(kk.mode === 'quit' ? 'つづけることになりました。あしたも9時です' : 'つづけることになりました');
    case 'kkLink': kk.wrong++;
      kkMark(KK_LINKS[[...el.parentNode.children].indexOf(el)]); return toast('「' + el.textContent + '」のページでした。出口ではありません');
    case 'kkAbout': {
      kk.wrong++;
      kkMark('f');
      const row = el.parentNode;
      if (!row.querySelector('p')) row.insertAdjacentHTML('beforeend', '<p class="fine" style="font-size:20px;color:#666">' + kkWord('解約とは契約を終わりにすることです。解約すると、契約は終わりになります。終わりにしたくない方は、解約しないでください。解約のしかたは解約のページにあります。') + '</p>');
      return toast('説明だけでした');
    }
    case 'kkTell':
      if (kk.talk === 2 && v === '0') return toast('もう一度お聞きします', true);
      kk.talk++;
      kkMark('d');
      return kkTalk();
    case 'kkAdClose':
      kkMark('y');
      return kkOver('');
    case 'kkAdTake':
      kkMark('a');
      return kkBack('半額でつづけることになりました');
    case 'kkAskNo':
      kkMark('n');
      return kkBack('つづけることになりました');
    case 'kkAskOk':
      kk.asked++;
      return kk.asked < 3 ? kkOver(kkAsk(kk.asked)) : kkOut();
  }
}
