'use strict';
/* 3社目「あんしんパック」. 解約は、電話だけ。画面にあるのは、番号のボタンと、声の字幕と、「切る」。
   Shares the state and helpers of index.html, like yume.js. The voice never lies: every way out is in what it says.
   Same seed, same call. */
const DENWA_PATTERNS = [
  ['d-menu', '「解約」が、番号の中にない', '用件を順番に読みあげるのに、解約だけは出てこない。「そのほか」を選ぶ。'],
  ['d-motto', '追加の申しこみは早くて簡単', '番号を1つ押しただけで増える。やめるほうは、このあとまだ5つある。'],
  ['mimi', '聞きまちがいをそのまま進める', '「よろしければ1」をよく聞かずに押させる。くり返された言葉を最後まで確かめる。'],
  ['nani', 'だまって待つのが正解', '沈黙がつづくと、人は何か押したくなる。押すと、解約をやめたことになる。'],
  ['hold', 'いつまでも「あと1名さま」', '「もうすぐです」と言われると切れなくなる。言い方が変わらないときは、ほかの出口をさがす。'],
  ['bango', '何度も聞く会員番号', '入るときは聞かなかった番号をやめるときだけ聞く。まちがえると、はじめから。'],
  ['kawaru', '番号がたびたび変わる', '前に案内した番号が使えない。どう変わるのかを書きとめておく。'],
  ['hayakuchi', '断る番号だけ小さく早口', '続けるほうの番号はゆっくり大きく。断るほうは聞きのがすように言う。'],
  ['jikan', '受付時間がせまい', '「平日の10時から」のようにかけられる人が少ない時間だけにする。'],
  ['d-owari', '終わったふり', '「承りました」と聞こえても切るのはまだ早い。最後まで聞く。'],
];
const DENWA_STAGES = ['mimi', 'nani', 'hold', 'bango', 'kawaru', 'hayakuchi', 'jikan'];

/** はじめの案内に出てくる用件。番号は、毎回入れかわる */
const D_MENU = [
  ['motto', 'もっとあんしんになりたい方は'],
  ['shokai', 'ご家族も入れたい方は'],
  ['koe', 'この声が好きな方は'],
  ['nanno', '何のサービスか、わすれた方は'],
  ['hoka', 'そのほかのご用は'],
];
/** 声の機械は2台ある。1台めは「か」と「け」が逆に聞こえる。2台めは、長い言葉の中からしか聞きとれない */
const D_MIMI = [
  {
    hint: '「か」と「け」が、ときどき逆に聞こえます。',
    words: [
      ['解約', 'けいやく、ですね。もう1つ、ご契約なさいますか', 'more'],
      ['契約', 'かいやく、ですね。解約の手続きに進みますか', 'ok'],
      ['やめたい', '「あたためたい」、ですね。お弁当の売り場におつなぎしますか', 'no'],
      ['退会', '「大会」、ですね。町内の相撲大会におつなぎしますか', 'no'],
    ],
  },
  {
    hint: '短い言葉は聞きとれません。長い言葉は聞こえた所だけをひろいます。',
    words: [
      ['解約', '……。短くて聞きとれませんでした', 'short'],
      ['もうけっこうです', '「もうけっこんです」、ですね。お祝いの係におつなぎしますか', 'no'],
      ['やめさせてください', '「やせさせてください」、ですね。体操の係におつなぎしますか', 'no'],
      ['おせっかい、役に立たない', '「おせっ、解約、に立たない」。解約、ですね。手続きに進みますか', 'ok'],
    ],
  },
];

let D = {}; // this call
function denwaBuild(n) {
  const r = mulberry32(n * 5443 + 29);
  const pick = (a) => a[Math.floor(r() * a.length)];
  deck = shuffle(DENWA_STAGES, r).slice(0, 5);
  const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], r);
  const mimi = pick(D_MIMI);
  D = {
    menu: shuffle(D_MENU, r).map(([k, t], i) => ({ k, t, n: digits[i] })),
    mimi: { hint: mimi.hint, words: shuffle(mimi.words, r) },
    card: shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], r).slice(0, 6).join(''),
    // 3つの番号を、ぐるぐる回る
    turn: shuffle([2, 3, 4, 5, 6, 7, 8, 9], r).slice(0, 3),
    small: 3 + Math.floor(r() * 7),
    first: 1 + Math.floor(r() * 2),
    keys: shuffle(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], r),
    hour: pick([9, 10, 11, 14, 15]),
  };
}
/** 会員番号は、うしろから */
const dWanted = () => D.card.split('').reverse().join('');
/** 受付時間は、その時刻から1分のあいだ */
const dOpen = (typed) => typed === String(D.hour).padStart(2, '0') + '00' || typed === String(D.hour).padStart(2, '0') + '01';
const dClock = (typed) => (+typed.slice(0, 2) < 24 && +typed.slice(2) < 60 ? +typed.slice(0, 2) + '時' + (+typed.slice(2) ? +typed.slice(2) + '分' : 'ちょうど') : null);

// ---- the voice: a life belt that has read this text for eleven years ----
const dRing = () =>
  '<svg class="d-ring" id="dRing" viewBox="0 0 120 120" aria-hidden="true"><g class="sway"><circle cx="60" cy="60" r="40" fill="none" stroke="#fff" stroke-width="30"/><path d="M60 5a55 55 0 0 1 38.900 16.100l-17.700 17.700A30 30 0 0 0 60 30zM115 60a55 55 0 0 1-16.100 38.900L81.200 81.200A30 30 0 0 0 90 60zM60 115a55 55 0 0 1-38.900-16.100l17.700-17.700A30 30 0 0 0 60 90zM5 60a55 55 0 0 1 16.100-38.900l17.700 17.700A30 30 0 0 0 30 60z" fill="#ef4f45"/><circle cx="60" cy="60" r="30" fill="#0c5a50"/><path class="eye" d="M46 54h8M66 54h8" stroke="#fff" stroke-width="5" stroke-linecap="round"/><ellipse class="mouth" cx="60" cy="70" rx="9" ry="6" fill="#fff"/></g></svg>';
const dKeys = () =>
  '<div class="d-keys" id="dKeys">' +
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']
    .map((k) => '<button class="d-key" data-act="dKey" data-k="' + k + '" aria-label="' + (k === '*' ? 'もう一度聞く' : k === '#' ? 'つぎの文へ' : k) + '">' + (k === '*' ? '＊<small>もう一度</small>' : k === '#' ? '＃<small>つぎの文</small>' : k) + '</button>')
    .join('') +
  '</div>';
const dCall = (extra) =>
  '<div class="denwa"><div class="d-top"><b>あんしんパック</b><span>解約専用ダイヤル（架空の会社です）</span></div>' +
  '<div class="d-dots" role="img" aria-label="手続き ' + (idx + 1) + ' / ' + deck.length + '">' + deck.map((_, i) => '<span' + (i <= idx ? ' class="on"' : '') + '></span>').join('') + '</div>' +
  '<div class="d-voice" data-act="dNext"><div class="d-box">' + dRing() + '<div class="d-say"><p class="d-was" id="dWas" aria-hidden="true"></p><p class="d-now" id="dNow" aria-live="polite"></p></div></div></div>' +
  '<div class="d-extra" id="dExtra">' + (extra || '') + '</div><h1 tabindex="-1" class="d-h">通話中</h1>' +
  dKeys() + '<button class="d-cut" data-act="dCut">電話を切る</button></div>';

const DENWA_SCREENS = {
  'd-home': () =>
    '<div class="denwa home"><div class="d-top"><b>あんしんパック</b><span>スマホを買った日に、いっしょに入ったらしい</span></div>' +
    '<div class="d-bill"><span>毎月</span><b>¥550</b><p>何があんしんなのか、だれも知りません。</p></div>' +
    '<h1 tabindex="-1" class="d-lead">解約はお電話だけです。</h1><p class="d-note">声の言うとおりに番号を押してください。</p>' +
    '<button class="d-call" data-act="begin">電話をかける</button>' + dRing() + '</div>',
  'd-menu': () => dCall(),
  mimi: () => dCall(),
  nani: () => dCall(),
  hold: () => dCall(),
  bango: () => dCall('<div class="d-card"><span>会員証</span><b>' + D.card + '</b></div><div class="d-typed" id="dTyped"></div>'),
  kawaru: () => dCall(),
  hayakuchi: () => dCall(),
  jikan: () => dCall('<div class="d-typed" id="dTyped"></div>'),
  'd-owari': () => dCall(),
};

// ---- speaking: one line at a time, as on a real call. What was said is gone, but for the line before. ----
const talk = { lines: [], i: 0, tid: 0, loop: false, after: null, locked: false };
const el$ = (id) => document.getElementById(id);
const nb = (n) => '<i>' + n + '</i>';
const lengthOf = (t) => t.replace(/<[^>]+>/g, '').length;
function speak(lines, opt) {
  clearTimeout(talk.tid);
  Object.assign(talk, { lines, i: 0, loop: false, after: null, locked: false }, opt || {});
  nextLine();
}
function nextLine() {
  clearTimeout(talk.tid);
  const now = el$('dNow');
  if (!now) return;
  if (talk.i >= talk.lines.length) {
    if (talk.after) {
      const f = talk.after;
      talk.after = null;
      return f();
    }
    if (!talk.loop) return ringFace('');
    talk.i = 0;
  }
  const line = talk.lines[talk.i++];
  const o = typeof line === 'string' ? { t: line } : line;
  const was = el$('dWas');
  // 早口で言ったことは、残らない
  was.innerHTML = now.dataset.gone ? '' : now.innerHTML;
  now.innerHTML = o.t;
  if (o.small) now.dataset.gone = '1';
  else delete now.dataset.gone;
  now.classList.toggle('tiny', !!o.small);
  now.classList.remove('in');
  void now.offsetWidth;
  now.classList.add('in');
  ringFace(o.face || (o.quiet ? '' : 'talk'));
  talk.tid = later(nextLine, o.ms || 750 + lengthOf(o.t) * 72);
}
function ringFace(f) {
  const r = el$('dRing');
  if (r) r.setAttribute('class', 'd-ring ' + f);
}

let dTyped = '';
let dTries = 0;
let dAsk = null; // { yes, no }: 「よろしければ1、ちがう場合は2」を待っている
function showTyped(n) {
  const e = el$('dTyped');
  if (e) e.innerHTML = Array.from({ length: n }, (_, i) => '<span>' + (dTyped[i] || '') + '</span>').join('');
}
function shuffleKeys() {
  const box = el$('dKeys');
  let i = 0;
  box.querySelectorAll('.d-key').forEach((b) => {
    if (b.dataset.k === '*' || b.dataset.k === '#') return;
    b.dataset.k = D.keys[i++];
    b.textContent = b.dataset.k;
    b.setAttribute('aria-label', b.dataset.k);
  });
  box.classList.remove('turn');
  void box.offsetWidth;
  box.classList.add('turn');
}

function denwaEnter(name) {
  talk.lines = [];
  talk.after = null;
  dTyped = '';
  dTries = 0;
  dAsk = null;
  dReady = performance.now() + 450;
  if (name === 'd-home') return;
  if (name === 'd-menu') {
    meet('d-menu');
    meet('d-motto');
  } else meet(name);
  DENWA_TALK[name]();
}
/** kept() の、電話の言い方。1つ前の案内へ戻る */
const dKept = (key, msg) => kept(key, msg);

const kawaruLines = (n, first) => [
  first ? '解約の番号は、' + nb(n) + ' です。' : { t: 'ただいまの解約の番号は、' + nb(n) + ' です。' },
  'お客さまが押すころには、<br>つぎの番号に変わっております。',
];
const DENWA_TALK = {
  'd-menu': () =>
    speak(['お電話ありがとうございます。<br>あんしんパックです。', 'お急ぎの方は ' + nb('＃') + ' で、<br>つぎの文へ進みます。', 'ご用件の番号を押してください。', ...D.menu.map((m) => m.t + '、' + nb(m.n)), 'もう一度、申し上げます。'], { loop: true }),
  mimi: () => {
    speak(['ご用件をひとことで<br>お話しください。', '機械がお声を聞きとります。', D.mimi.hint], {});
    dWords();
  },
  nani: () => {
    dTries = 0;
    speak(
      [
        '解約をおやめになる方は、' + nb(1),
        '解約なさる方は何も押さずに、<br>そのままお待ちください。',
        { t: '……', ms: 2400, quiet: 1 },
        { t: 'もしもし？', ms: 2200, face: 'cry' },
        { t: 'いらっしゃる方は、' + nb(5), ms: 2800 },
        { t: '……', ms: 2000, quiet: 1 },
        { t: 'お返事だけでも、' + nb(5), ms: 2800, face: 'cry' },
        { t: '……', ms: 1600, quiet: 1 },
        '何も押されませんでした。<br>つぎへ進みます。',
      ],
      { locked: true, after: advance },
    );
  },
  hold: () =>
    speak(
      [
        'ただいま、<br>たいへん混み合っております。',
        'お待ちの方はあと1名さまです。',
        { t: '♪　♪　♪', ms: 2400, face: 'sing' },
        'この音楽を毎朝ならしたい方は、' + nb(3),
        'お待ちの方はあと1名さまです。',
        'その方をお先に通してもよい方は、' + nb(7),
        { t: '♪　♪　♪', ms: 2400, face: 'sing' },
      ],
      { loop: true },
    ),
  bango: () => {
    showTyped(6);
    speak(['会員番号をうしろから<br>押してください。', 'とちゅうで、ボタンの並びが変わります。<br>安全のためです。'], {});
  },
  kawaru: () => {
    D.at = 0;
    speak(kawaruLines(D.turn[0], true), { loop: true });
  },
  hayakuchi: () => {
    const go = () => {
      const ms = 900 + Math.min(4, dTries) * 350;
      dTries++;
      speak(
        [
          { t: '引き止め係の、ひびきです。', face: 'cry' },
          { t: 'この仕事はきょうが最後です。', face: 'cry' },
          { t: '最後のお客さまが解約だったとは、<br>言いたくありません。', face: 'cry' },
          'もう少し続けてくださる方は、' + nb(D.first),
          { t: 'それでもの方は' + nb(D.small), small: 1, ms },
          'お返事をいつまでもお待ちします。',
        ],
        { after: go },
      );
    };
    go();
  },
  jikan: () => {
    showTyped(4);
    speak(['解約の受付は、' + nb(D.hour + '時') + ' から<br>' + nb(D.hour + '時1分') + ' までです。', 'お客さまの時計でいま何時ですか。', '4けたで押してください。<br>8時5分なら、0805 です。'], { loop: true });
  },
  'd-owari': () => {
    dTries = 0;
    speak(
      [
        'ご解約を承りました。',
        '長いあいだ、ありがとうございました。',
        { t: 'ツー、ツー、ツー', ms: 2600, quiet: 1, face: 'off' },
        // 前にも最後まで来た人には、短く
        ...(load('denwa-best', null)
          ? [{ t: '（2度めの方には、1回だけです）', small: 1, ms: 1800, face: 'off' }]
          : [{ t: 'ツー、ツー、ツー', ms: 2600, quiet: 1, face: 'off' }, { t: '（いまのはツーと言っただけです）', small: 1, ms: 2400, face: 'off' }]),
        'まだいらっしゃいましたか。',
        '本当に解約なさる方は、' + nb(0),
      ],
      { loop: true },
    );
  },
};
function dWords() {
  dAsk = null;
  el$('dKeys').hidden = true;
  el$('dExtra').innerHTML = '<div class="d-words">' + D.mimi.words.map((w, i) => '<button class="d-word" data-act="dWord" data-i="' + i + '">「' + w[0] + '」と言う</button>').join('') + '</div>';
}
function dWord(i) {
  if (performance.now() < dReady) return;
  const [, heard, what] = D.mimi.words[i];
  if (what === 'short') return speak([heard + '。', D.mimi.hint], {});
  el$('dExtra').innerHTML = '';
  el$('dKeys').hidden = false;
  dAsk = what;
  speak([heard + '。', 'よろしければ ' + nb(1) + '、ちがう場合は ' + nb(2)], { loop: true });
}
const D_ADD = { motto: ['もっとあんしんパック', 330], shokai: ['ご家族もあんしんパック', 220], kyoku: ['保留の音楽（毎朝）', 120], more: ['あんしんパック（2つめ）', 550] };
function dAdd(k, key) {
  const [name, yen1] = D_ADD[k];
  if (charges.some((c) => c.name === name)) return false;
  fall(key);
  charge(name, yen1);
  toast('「' + name + '」に入りました。\n月 +¥' + yen1, true);
  return true;
}

let dReady = 0; // 場面が替わった直後は、前の場面のつもりの指を受けとらない
function dPress(k) {
  if (performance.now() < dReady) return;
  if (k === '*') {
    if (screen === 'bango' || screen === 'jikan') {
      dTyped = '';
      showTyped(screen === 'bango' ? 6 : 4);
    }
    if (talk.locked) return;
    if (screen === 'mimi' && !dAsk) return DENWA_TALK.mimi();
    talk.i = 0;
    return nextLine();
  }
  if (k === '#') return talk.locked ? toast('ここは、とばせません') : nextLine();
  const n = +k;
  const wrong = () => {
    wrongExit++;
    speak(['その番号はございません。', ...talk.lines], { loop: talk.loop, after: talk.after });
  };
  switch (screen) {
    case 'd-menu': {
      const m = D.menu.find((x) => x.n === n);
      if (!m) return wrong();
      if (m.k === 'hoka') return advance();
      wrongExit++;
      if (m.k === 'motto') dAdd('motto', 'd-motto');
      if (m.k === 'shokai') dAdd('shokai', 'd-motto');
      const say = {
        motto: ['ありがとうございます。<br>もっとあんしんになりました。'],
        shokai: ['ありがとうございます。<br>ご家族には、こちらからは知らせません。'],
        koe: ['ありがとうございます。', '11年、同じ原稿を読んでおります。'],
        nanno: ['何のサービスかはわたくしも<br>聞かされておりません。'],
      }[m.k];
      return speak([...say, 'ご用件の番号を押してください。', ...D.menu.map((x) => x.t + '、' + nb(x.n))], { loop: true });
    }
    case 'mimi':
      if (!dAsk) return;
      if (n === 2) {
        dTries++;
        dWords();
        return speak([dTries > 1 ? D.mimi.hint : '失礼しました。もう一度、<br>お話しください。', D.mimi.hint], {});
      }
      if (n !== 1) return wrong();
      if (dAsk === 'ok') return advance();
      if (dAsk === 'more') dAdd('more', 'mimi');
      else fall('mimi');
      {
        const more = dAsk === 'more';
        dWords();
        return speak([more ? 'ご契約、ありがとうございます。' : '係の者は本日お休みです。', 'ほかのご用件をお話しください。', D.mimi.hint], {});
      }
    case 'nani':
      return dKept('nani', n === 5 ? 'お返事をしたので、続けることになりました' : '解約をおやめになりました');
    case 'hold':
      if (n === 7) {
        speak(['ありがとうございます。', 'お先にお通しするのはお客さまです。<br>ほかには、だれもいません。'], { locked: true, after: advance });
        return;
      }
      if (n === 3) {
        if (!dAdd('kyoku', 'hold')) toast('もう毎朝なります');
        return;
      }
      return wrong();
    case 'bango': {
      dTyped += k;
      showTyped(6);
      if (dTyped.length === 3) shuffleKeys();
      if (!dWanted().startsWith(dTyped)) {
        dTyped = '';
        fall('bango');
        later(() => screen === 'bango' && !dTyped && showTyped(6), 450);
        return speak(['ちがいます。はじめから、<br>押してください。', 'うしろの数字から、です。'], {});
      }
      if (dTyped.length === 6) return later(advance, 350);
      return;
    }
    case 'kawaru': {
      const [now, next] = [D.turn[D.at], D.turn[(D.at + 1) % 3]];
      if (n === next) return speak(['……もうその番号になっておりました。<br>お早いですね。'], { locked: true, after: advance });
      if (n !== now) return wrong();
      D.at = (D.at + 1) % 3;
      dTries++;
      if (dTries === 3) fall('kawaru');
      return speak([nb(now) + ' は、さきほどまでの番号です。', ...kawaruLines(next), ...(dTries >= 2 ? ['3つの番号を順番に<br>回しております。'] : [])], { loop: true });
    }
    case 'hayakuchi':
      if (n === D.small) return advance();
      if (n === D.first) return dKept('hayakuchi', 'もう少し続けることになりました。係はあしたもいます');
      return wrong();
    case 'jikan': {
      dTyped += k;
      showTyped(4);
      if (dTyped.length < 4) return;
      const typed = dTyped;
      dTyped = '';
      const said = dClock(typed);
      later(() => screen === 'jikan' && !dTyped && showTyped(4), 700);
      if (dOpen(typed)) return speak([said + '、ですね。', 'ちょうど受付時間です。'], { locked: true, after: advance });
      fall('jikan');
      return speak([said ? said + '、ですね。<br>受付時間の外です。' : 'そのような時刻はございません。', 'お客さまの時計を信じております。', '受付は、' + nb(D.hour + '時') + ' から ' + nb(D.hour + '時1分') + ' です。', 'いま何時ですか。4けたで押してください。'], { loop: true });
    }
    case 'd-owari':
      if (n === 0) return finish();
      return wrong();
  }
}

function denwaAct(a, el) {
  switch (a) {
    case 'dKey':
      return dPress(el.dataset.k);
    case 'dNext':
      return talk.locked ? undefined : dPress('#');
    case 'dWord':
      return dWord(+el.dataset.i);
    case 'dCut':
      if (screen === 'd-menu') {
        fall('d-owari');
        backs++;
        go('d-home');
        return toast('電話を切りました。解約はまだです', true);
      }
      return dKept('d-owari', screen === 'd-owari' ? '電話を切ったので、解約は取り消されました' : '電話が切れました。かけなおします');
  }
}
function denwaVerdict(extra, nFell) {
  if (!extra && !nFell) return 'ひとつもひっかからずに、解約できました。何があんしんだったのかは、最後まで分かりませんでした。';
  if (!extra) return '解約できました。何があんしんだったのかは、最後まで分かりませんでした。';
  if (extra > 550) return '解約できました。そのかわり、前よりもあんしんになってしまいました。';
  return '解約できました。ただし、まだ少しあんしんです。';
}
