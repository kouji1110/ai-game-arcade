'use strict';
/* 2社目「ゆめの定期便」. Shares the state and helpers of index.html (charge, fall, kept, meet, advance ...).
   Every trick here is a real one in night clothes; the sheep's line on each screen is always an honest hint. */
const YUME_PATTERNS = [
  ['y-name', '「解約」と書かない', '「解約」でさがしても出てこない。「さめる」「卒業」「旅立ち」のような、別の言葉になっている。'],
  ['y-gold', 'いちばん目立つボタン', '大きくて明るいボタンは、お店が押してほしいほう。'],
  ['swap', '押すところが動く', '画面があとからずれて、押すつもりのないほうを押させる。押す直前に、もう一度その字を読む。'],
  ['lamp', '見えにくい色のボタン', '出口だけ、背景とほとんど同じ色で書く。何もない所にも、ボタンがあることがある。'],
  ['renda', '連打をねらう', '同じ質問を何度もして、「はい」に慣れたころに、聞くことを逆にする。'],
  ['many', 'まとめて「はい」', '「ぜんぶ」は1回で押せて、断るのは1つずつ。残りの1つは、ボタンより下にある。'],
  ['queue', 'にせものの行列', '「混み合っています」と待たせて、あきらめさせる。待つあいだに、何かをすすめる。'],
  ['ident', '入るときは、なかった手間', '入会は1回押すだけなのに、やめるときだけ、本人かどうかを調べる。'],
  ['batsu', 'にせものの ×', '絵の中の × は、広告の一部。本物の「とじる」は、小さく、はなれた所にある。'],
  ['asa', '終わったふり', '「おはようございます」は、さめたとはかぎらない。時計と、いちばん下を見る。'],
];
const YUME_STAGES = ['swap', 'lamp', 'renda', 'many', 'queue', 'ident', 'batsu'];

// ---- pictures of dreams (320x200, flat colours) ----
const sheepAt = (x, y, k, face) =>
  '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path d="M-14 16v14M12 16v14" stroke="#57557a" stroke-width="5" stroke-linecap="round"/><path d="M-28 4a11 11 0 0 1 6-18a13 13 0 0 1 22-7a13 13 0 0 1 21 8a11 11 0 0 1 3 20a12 12 0 0 1-17 9a14 14 0 0 1-22 0a11 11 0 0 1-13-12z" fill="#f6f1e6"/><ellipse cx="-29" cy="-3" rx="11" ry="13" fill="#57557a"/><path d="M-22-13l9-5-3 10z" fill="#57557a"/>' +
  (face === 'sleep' ? '<path d="M-37-4q3 3 6 0M-29-4q3 3 6 0" stroke="#fff" stroke-width="2" fill="none"/>' : '<circle cx="-33" cy="-5" r="2.2" fill="#fff"/><circle cx="-26" cy="-5" r="2.2" fill="#fff"/>') +
  '</g>';
const svgOf = (inner) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200" aria-hidden="true">' + inner + '</svg>';
const person = (x, y, k, c, extra) =>
  '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><circle cx="0" cy="-34" r="9" fill="#f3c9a5"/><path d="M-9-36a9 9 0 0 1 18 0q-9-5-18 0z" fill="#33283a"/><path d="M-9-23h18l3 25h-24z" fill="' + c + '"/><path d="M-5 2l-4 20M5 2l5 19" stroke="#33283a" stroke-width="5" stroke-linecap="round"/>' + (extra || '') + '</g>';
const DREAMS = {
  umi: ['海の上を歩く夢', '<path fill="#8fc7d9" d="M0 0h320v200H0z"/><circle cx="246" cy="52" r="24" fill="#fff1b8"/><path d="M0 118h320v82H0z" fill="#2f7494"/><path d="M20 142h60M190 136h84M60 172h96M214 178h70" stroke="#6fb0c8" stroke-width="5" stroke-linecap="round"/><ellipse cx="140" cy="146" rx="34" ry="6" fill="#bfe3ee"/>' + person(140, 122, 1.25, '#e2574c') + '<path d="M96 150q10 8 20 0" stroke="#bfe3ee" stroke-width="4" fill="none"/>'],
  neko: ['大きなねこに乗る夢', '<path fill="#f2c0a0" d="M0 0h320v200H0z"/><path d="M0 160h320v40H0z" fill="#8a9a5b"/><path d="M70 176q-12-84 62-90q60-6 104 6q34 10 30 84z" fill="#4a4658"/><path d="M58 104l6-44 24 22h22l24-22 4 46a40 40 0 0 1-80 0z" fill="#4a4658"/><circle cx="84" cy="104" r="5" fill="#ffe37a"/><circle cx="114" cy="104" r="5" fill="#ffe37a"/><path d="M94 118h10l-5 6z" fill="#f0a6a0"/><path d="M262 150q44-6 34-62" stroke="#4a4658" stroke-width="16" fill="none" stroke-linecap="round"/>' + person(186, 80, 1, '#3f86c9')],
  eki: ['知らない駅でおりる夢', '<path fill="#5b6b9e" d="M0 0h320v200H0z"/><path d="M0 146h320v54H0z" fill="#38406b"/><path d="M0 146h320v8H0z" fill="#ffd873"/><path d="M40 146V54M280 146V54" stroke="#252b4d" stroke-width="8"/><path d="M20 44h280v14H20z" fill="#252b4d"/><rect x="104" y="72" width="112" height="40" rx="4" fill="#fff"/><path d="M118 88h84M136 100h48" stroke="#9aa2c8" stroke-width="6" stroke-linecap="round"/>' + person(248, 124, 1, '#d98a3a', '<rect x="10" y="-8" width="14" height="20" rx="3" fill="#7a4a2a"/>')],
  sora: ['ふとんで空をとぶ夢', '<path fill="#6aa9de" d="M0 0h320v200H0z"/><path d="M24 160a20 20 0 0 1 30-18a26 26 0 0 1 48 6a16 16 0 0 1 4 30H34a14 14 0 0 1-10-18z" fill="#fff"/><path d="M214 62a14 14 0 0 1 22-10a20 20 0 0 1 36 6a12 12 0 0 1 2 22h-54a11 11 0 0 1-6-18z" fill="#fff"/><path d="M86 116q74-26 150 4l-14 24q-66-24-124 0z" fill="#f4efe4"/><path d="M146 104q50-2 90 16l-14 24q-36-14-76-14z" fill="#e2574c"/><circle cx="118" cy="98" r="12" fill="#f3c9a5"/><path d="M106 97a12 12 0 0 1 24-4q-12-3-24 4z" fill="#33283a"/>'],
  // the ones nobody asked for
  motto: ['もっといい夢（中身はえらべません）', '<path fill="#f0c94c" d="M0 0h320v200H0z"/><path d="M160 34l16 40 43 3-33 28 11 42-37-23-37 23 11-42-33-28 43-3z" fill="#fff6d2"/><text x="160" y="118" font-size="40" font-weight="800" text-anchor="middle" font-family="sans-serif" fill="#8a6a00">?</text><path d="M0 172h320v28H0z" fill="#c79d1e"/>'],
  mirare: ['だれかに見られている夢', '<path fill="#2c2547" d="M0 0h320v200H0z"/>' + [[52, 44], [138, 30], [236, 48], [282, 112], [36, 118], [96, 160], [214, 164]].map(([x, y], i) => '<ellipse cx="' + x + '" cy="' + y + '" rx="22" ry="13" fill="#fff"/><circle cx="' + (x + (160 - x) / 14) + '" cy="' + (y + (104 - y) / 14) + '" r="8" fill="' + ['#3f86c9', '#7a9a3f', '#8a5a3a'][i % 3] + '"/><circle cx="' + (x + (160 - x) / 12) + '" cy="' + (y + (104 - y) / 12) + '" r="3.5" fill="#1a1530"/>').join('') + person(160, 114, 1, '#e2a13a')],
  ha: ['歯がぬける夢', '<path fill="#e99a94" d="M0 0h320v200H0z"/><path d="M36 62q124-64 248 0q-20 96-124 100Q56 158 36 62z" fill="#8f2f3a"/><path d="M62 62h26v30a13 13 0 0 1-26 0zM94 54h28v34a14 14 0 0 1-28 0zM198 54h28v34a14 14 0 0 1-28 0zM232 62h26v30a13 13 0 0 1-26 0z" fill="#fff8ea"/><path d="M148 116h28v22q-4 16-8 4q-6-10-10 0q-6 14-10-4z" fill="#fff8ea" transform="rotate(16 160 130)"/><path d="M146 88l-6-12M176 88l6-12M160 84V70" stroke="#f3c0ba" stroke-width="4" stroke-linecap="round"/>'],
  noriokure: ['電車に乗りおくれる夢', '<path fill="#d8d2c4" d="M0 0h320v200H0z"/><path d="M0 150h320v50H0z" fill="#8d8779"/><path d="M0 150h320v7H0z" fill="#ffd34d"/><path d="M150 52h180v86H164q-14 0-14-14z" fill="#3f8a6a"/><path d="M172 68h36v28h-36zM222 68h36v28h-36zM272 68h36v28h-36z" fill="#d6eef0"/><path d="M150 108h180v8H150z" fill="#fff"/><path d="M118 74h22M108 94h32M122 114h18" stroke="#a9a290" stroke-width="5" stroke-linecap="round"/>' + '<g transform="rotate(14 70 130)">' + person(66, 130, 1.15, '#3f5fa8', '<path d="M8-18l20-8" stroke="#f3c9a5" stroke-width="5" stroke-linecap="round"/>') + '</g>'],
  okawari: ['さっきと同じ夢', '<path fill="#5a4a86" d="M0 0h320v200H0z"/><rect x="40" y="24" width="240" height="152" rx="8" fill="#8f7cc0"/><rect x="82" y="50" width="156" height="99" rx="6" fill="#5a4a86"/><rect x="110" y="68" width="100" height="63" rx="5" fill="#8f7cc0"/><rect x="130" y="80" width="60" height="38" rx="4" fill="#5a4a86"/>' + sheepAt(164, 99, 0.5, 'sleep')],
  okiru: ['起きて、顔を洗う夢', '<path fill="#cfe5dc" d="M0 0h320v200H0z"/><rect x="104" y="18" width="112" height="86" rx="6" fill="#f7fbfa"/><circle cx="160" cy="62" r="24" fill="#f3c9a5"/><path d="M136 60a24 24 0 0 1 48 0q-24-14-48 0z" fill="#33283a"/><path d="M148 66q4 4 8 0M164 66q4 4 8 0" stroke="#33283a" stroke-width="3" fill="none"/><path d="M60 128h200v16q-10 40-100 40T60 144z" fill="#fff"/><path d="M160 104v18" stroke="#8aa39a" stroke-width="10"/><path d="M160 126v14" stroke="#6ab0cf" stroke-width="6" stroke-linecap="round"/><path d="M0 184h320v16H0z" fill="#8fb5a6"/>'],
};
const art = (k) => svgOf(DREAMS[k][1]);
const YEN = { motto: 300, mirare: 150, ha: 120, noriokure: 200, okawari: 90, okiru: 180 };
const NIGHTLY = ['umi', 'neko', 'eki', 'sora'];

let Y = {}; // this round
let yTimer = 0;

function yumeBuild(n) {
  const r = mulberry32(n * 6301 + 71);
  const pick = (a) => a[Math.floor(r() * a.length)];
  deck = shuffle(YUME_STAGES, r).slice(0, 5);
  Y = {
    tonight: pick(NIGHTLY),
    four: shuffle(NIGHTLY, r),
    links: shuffle(['夢のとどく時間', 'まくらの向き', 'ねごとの記録', 'さめる', '羊の紹介', 'ふとんの重さ'], r),
    okFirst: r() < 0.5,
    flip: 2 + Math.floor(r() * 3),
    spots: shuffle([[18, 200], [300, 176], [22, 352], [306, 340]], r),
    closeTop: r() < 0.5,
    line: 5 + Math.floor(r() * 3),
    minute: 11 + Math.floor(r() * 20),
  };
}
const dream = (k) => {
  charge(DREAMS[k][0], YEN[k]);
  toast('「' + DREAMS[k][0] + '」が、毎晩とどきます（月 +¥' + YEN[k] + '）', true);
};
const yClock = () => '午前 2:' + String(Y.minute + Math.max(0, idx + 1) * 4).padStart(2, '0');
const yHead = () =>
  '<div class="y-top"><svg class="moon" viewBox="0 0 30 30" aria-hidden="true"><path d="M20 3a13 13 0 1 0 7 17A11 11 0 0 1 20 3z" fill="#ffd873"/></svg><b>ゆめの定期便</b><time>' + yClock() + '</time></div>';
const yDots = () => '<div class="y-dots" role="img" aria-label="さめるまで ' + (idx + 1) + ' / ' + deck.length + '">' + deck.map((_, i) => '<span' + (i <= idx ? ' class="on"' : '') + '></span>').join('') + '</div>';
const ySay = (t, f) => '<div class="y-say"><svg viewBox="-44 -26 76 60" aria-hidden="true">' + sheepAt(0, 0, 1, f) + '</svg><p>' + t + '</p></div>';
const night = (inner, cls) => '<div class="yume' + (cls ? ' ' + cls : '') + '">' + yHead() + '<main>' + inner + '</main></div>';
const yb = (cls, a, label, attr) => '<button class="' + cls + '" data-act="' + a + '"' + (attr ? ' ' + attr : '') + '>' + label + '</button>';

const RENDA = ['さめますか？', 'ほんとうに、<br>さめますか？', 'まくらは、まだ<br>あたたかいですが、<br>さめますか？', '朝は、とても<br>さむいですが、<br>さめますか？', '最後の確認です。<br>さめますか？'];
const MANY = ['月の広告社', 'まくら工業', '羊の会', '明け方新聞', 'となりの席の人'];
let rendaN = 0;

const YUME_SCREENS = {
  'y-home': () =>
    night(
      '<h1 tabindex="-1">今夜の夢</h1><div class="y-card">' + art(Y.tonight) + '<div class="t"><b>' + DREAMS[Y.tonight][0] + '</b>毎晩1本・月 ¥600</div></div>' +
        yb('y-btn', 'yMotto', 'もっといい夢にする<small>月 +¥300</small>') +
        yb('y-sub', 'ySearch', '「解約」でさがす') +
        '<div class="y-links">' + Y.links.map((l) => yb('', l === 'さめる' ? 'begin' : 'yLink', l)).join('') + '</div>' +
        '<p class="y-fine">このゲームのための、架空のサービスです。</p>'
    ),
  swap: () =>
    night(
      yDots() + '<h1 tabindex="-1">さめますか？</h1>' + ySay('ボタンも、寝がえりをうちます。') +
        '<div class="y-swap">' + yb('y-btn ok' + (Y.okFirst ? '' : ' low'), 'advance', 'さめる') + yb('y-btn no' + (Y.okFirst ? ' low' : ''), 'yKeep', 'まだ ねる') + '</div>'
    ),
  lamp: () =>
    night(
      yDots() + '<h1 tabindex="-1">さめるボタンは、暗い所にあります</h1>' + ySay('明かりは、押した所へ動きます。') +
        '<div class="y-room" id="room"><span class="bit" style="left:196px;top:76px">だれか、いますか</span>' +
        [['advance', 'さめる'], ['yOkawari', 'もう1本'], ['yOkawari', 'おかわり'], ['yOkawari', 'もっとねる']].map(([a, t], i) => yb('', a, t, 'style="left:' + Y.spots[i][0] + 'px;top:' + Y.spots[i][1] + 'px"')).join('') +
        '<div class="dark"></div></div><p class="y-fine">どのボタンも、明かりの中にあるときだけ押せます。</p>'
    ),
  renda: () =>
    night(
      yDots() + '<h1 tabindex="-1">確認</h1>' + ySay('同じことを、5回だけ聞きます。<br>だいたい、同じことを。') + '<div class="y-q" id="yq" aria-live="polite"></div><div class="y-yn">' + yb('y-btn', 'yYes', 'はい') + yb('y-sub', 'yNo', 'いいえ', 'style="min-height:80px"') + '</div>'
    ),
  many: () => {
    const sw = (n) => '<button class="y-sw" role="switch" aria-checked="true" data-act="ySwitch"><span>' + n + '</span><i>見せる</i></button>';
    return night(
      yDots() + '<h1 tabindex="-1">あなたの夢を、見せる相手</h1>' + ySay('さめる前に、決めてください。<br>最後まで、見てくださいね。') +
        yb('y-btn', 'yAll', 'ぜんぶに見せる') + MANY.map(sw).join('') + yb('y-sub', 'yMany', 'この内容で進む', 'style="margin-top:16px"') + '<p class="y-fine">見せた相手の数だけ、だれかが夢に出てきます。</p>' + sw('ほか 391社')
    );
  },
  queue: () =>
    night(
      yDots() + '<h1 tabindex="-1">ただいま、混み合っています</h1>' + ySay('さめたい人の列です。<br>先頭の人を見たことは、ありません。') +
        '<div class="y-num"><span id="yn"></span><small>人待ち</small></div><p class="y-news" id="ynews" aria-live="polite"></p>' +
        yb('y-btn', 'yWait', '待つあいだに、夢を1本<small>はじめの月 ¥0。次の月から ¥200</small>') + yb('y-faint', 'advance', '並ばずに進む')
    ),
  ident: () =>
    night(
      yDots() + '<h1 tabindex="-1">ご本人ですか</h1>' + ySay('今夜とどいた夢を、えらんでください。<br>入会のときは、聞きませんでした。') +
        '<div class="y-four">' + Y.four.map((k) => yb('', 'yFour', art(k) + DREAMS[k][0], 'data-k="' + k + '"')).join('') + '</div>' + yb('y-faint', 'yForgot', '夢をわすれた方', 'style="margin-top:16px"')
    ),
  batsu: () => night(yDots() + '<h1 tabindex="-1">もうすぐ、さめます</h1>' + ySay('うとうと……', 'sleep')),
  asa: () =>
    night(
      '<div class="y-clock">7:00</div><h1 tabindex="-1">おはようございます。<br>いい朝ですね。</h1><div class="y-card">' + art('okiru') + '<div class="t"><b>ゆめの定期便を、ご利用いただき<br>ありがとうございました。</b>歯をみがいて、出かけましょう。</div></div>' +
        yb('y-btn', 'yOkiru', '起きる') +
        '<p class="y-fine">いいお天気です。窓の外では、羊が1匹、2匹、3匹……。</p><p class="y-fine">※ この朝は、夢です（月 ¥180）。上の時計は、' + yClock() + ' のままです。</p>' +
        yb('y-faint', 'done', 'この夢からも、さめる'),
      'asa'
    ),
};

function yumeEnter(name) {
  clearInterval(yTimer);
  if (name === 'y-home') {
    meet('y-name');
    meet('y-gold');
  } else meet(name);
  if (name === 'swap') {
    yTimer = setInterval(() => page.querySelectorAll('.y-swap button').forEach((b) => b.classList.toggle('low')), 1500);
  }
  if (name === 'renda') {
    rendaN = 0;
    askRenda();
  }
  if (name === 'queue') {
    let n = Y.line;
    let resets = 0;
    const el = page.querySelector('#yn');
    const news = page.querySelector('#ynews');
    el.textContent = n;
    yTimer = setInterval(() => {
      n--;
      if (n <= 1) {
        n += 4;
        resets++;
        news.textContent = resets % 2 ? 'お急ぎの方が、4人 入りました' : '羊が4匹、入りました';
        if (resets === 2) fall('queue');
      } else if (n === 4) news.textContent = '';
      el.textContent = n;
    }, 1100);
  }
  if (name === 'lamp') openRoom();
  if (name === 'batsu') later(openAd, 650);
}
function askRenda() {
  page.querySelector('#yq').innerHTML = rendaN === Y.flip ? 'このまま、<br>ねむっていますか？' : RENDA[rendaN];
}
function openRoom() {
  const room = page.querySelector('#room');
  let lx = 270;
  let ly = 90;
  const k = () => room.getBoundingClientRect().width / room.offsetWidth;
  const put = (x, y) => {
    lx = x;
    ly = y;
    room.style.setProperty('--x', x + 'px');
    room.style.setProperty('--y', y + 'px');
  };
  const move = (e) => {
    const b = room.getBoundingClientRect();
    put((e.clientX - b.left) / k(), (e.clientY - b.top) / k());
  };
  let lit = null; // the button that was in the light before this press
  room.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button');
    lit = null;
    if (b) {
      const dx = b.offsetLeft + b.offsetWidth / 2 - lx;
      const dy = b.offsetTop + b.offsetHeight / 2 - ly;
      if (Math.hypot(dx, dy) < 130) lit = b;
    }
    move(e);
  });
  room.addEventListener('pointermove', move);
  room.addEventListener('focusin', (e) => {
    if (e.target.matches('button:focus-visible')) put(e.target.offsetLeft + 95, e.target.offsetTop + 38);
  });
  // A press in the dark only brings the light; the next one counts. Keyboard presses (detail 0) always count.
  room.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('button');
      if (b && e.detail !== 0 && b !== lit) e.stopPropagation();
    },
    true
  );
}
function openAd() {
  const close = yb('y-faint', 'yClose', 'とじる');
  modal.className = 'night';
  modal.innerHTML =
    (Y.closeTop ? close : '') +
    '<div class="y-ad" role="dialog" aria-modal="true" aria-labelledby="mh">' + art('ha') + '<button class="fx" data-act="yFake" aria-label="絵の中の ×（押すと申しこみ）">×</button><h2 id="mh" tabindex="-1">歯がぬける夢、入荷しました</h2><p>× を押すと、お申しこみになります（月 ¥120）</p>' + yb('y-btn', 'yFake', '× とじて、受けとる') + '</div>' +
    (Y.closeTop ? '' : close);
  modal.hidden = false;
  modal.querySelector('h2').focus({ preventScroll: true });
}

function yumeAct(a, el) {
  switch (a) {
    case 'ySearch':
      fall('y-name');
      return toast('「解約」は、見つかりませんでした。もしかして：「快眠」');
    case 'yLink':
      wrongExit++;
      return toast({ 夢のとどく時間: '夢は、午前2時ごろにとどきます', まくらの向き: 'まくらは、北に向いています', ねごとの記録: 'きのうのねごと「それは、わたしの皿です」', 羊の紹介: '羊は、2027匹います。きょうの担当は1匹です', ふとんの重さ: 'ふとんは、すこし重くしてあります' }[el.textContent] || '');
    case 'yMotto':
      if (charges.some((c) => c.name === DREAMS.motto[0])) return toast('もう、とどくことになっています');
      fall('y-gold');
      return dream('motto');
    case 'yKeep':
      return kept('swap', 'もう一度、ねむりました');
    case 'yOkawari':
      fall('lamp');
      return dream('okawari');
    case 'yYes':
    case 'yNo': {
      const wantYes = rendaN !== Y.flip;
      if ((a === 'yYes') !== wantYes) return kept('renda', 'ねむりつづけることになりました');
      rendaN++;
      return rendaN >= 5 ? advance() : askRenda();
    }
    case 'ySwitch': {
      const on = el.getAttribute('aria-checked') !== 'true';
      el.setAttribute('aria-checked', String(on));
      el.querySelector('i').textContent = on ? '見せる' : '見せない';
      return;
    }
    case 'yAll':
    case 'yMany': {
      const left = a === 'yAll' || page.querySelector('.y-sw[aria-checked="true"]');
      advance();
      if (left) {
        fall('many');
        dream('mirare');
      }
      return;
    }
    case 'yWait':
      fall('queue');
      return dream('noriokure');
    case 'yFour':
      if (el.dataset.k === Y.tonight) return advance();
      fall('ident');
      return toast('その夢は、ほかの方の夢です', true);
    case 'yForgot':
      return toast('今夜の夢は「' + DREAMS[Y.tonight][0] + '」です');
    case 'yFake':
      fall('batsu');
      closeModal();
      advance();
      return dream('ha');
    case 'yClose':
      closeModal();
      return advance();
    case 'yOkiru':
      charge(DREAMS.okiru[0], YEN.okiru);
      return kept('asa', 'まだ、夢の中でした。「' + DREAMS.okiru[0] + '」も、とどきます');
  }
}

const yumeKey = (name) => Object.keys(YEN).find((k) => DREAMS[k][0] === name);
function yumeVerdict(extra, nFell) {
  if (!extra && !nFell) return 'ひとつもひっかからずに、目がさめました。羊が、少しさびしそうです。';
  if (!extra) return '目がさめました。今夜からは、自分の夢を見てください。';
  if (extra > 600) return '目がさめました。でも、解約する前より、見る夢がふえました。';
  return '目がさめました。ただし、つぎの夢は、今夜もとどきます。';
}
const yumeRows = () =>
  charges.length
    ? '<p class="metline" style="font-size:22px">今夜からもとどく夢（月 ' + yen(totalExtra()) + '）</p><div class="dreams">' + charges.map((c) => '<div>' + art(yumeKey(c.name)) + '<p>' + c.name + '<small>月 ' + yen(c.yen) + '</small></p></div>').join('') + '</div>'
    : '';
