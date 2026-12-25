/*
 * ねこの上の町。画面のことは知らない: どこに、だれの家があり、何を言うか。
 * 寝返りは日本時間の10分ごと。そのたびに家の置き場所がまざる（番号と時刻だけで決まるので、だれが見ても同じ町になる）。
 */
(() => {
  'use strict';
  const EVERY = 600; // 秒
  /** 列ごとの置き場所。k はねこの体のどの高さか（1 が背すじ）、u は左右（-1〜1）。頭は左にある */
  const SLOTS = [
    [1, -0.73], [1, -0.52], [1, -0.31], [1, -0.1], [1, 0.11], [1, 0.32], [1, 0.53], [1, 0.74],
    [0.77, -0.33], [0.77, -0.07], [0.77, 0.19], [0.77, 0.45], [0.77, 0.69],
    [0.53, -0.27], [0.53, -0.01], [0.53, 0.25], [0.53, 0.51], [0.53, 0.74],
  ].map(([k, u], i) => ({ k, u, i, row: k === 1 ? 0 : k > 0.7 ? 1 : 2 }));

  /** 町の人。lines はいつでも言うこと */
  const HOMES = {
    yagura: { name: '火の見やぐら', lines: ['ここからひげが見えます。', '寝返りの係です。昼寝はできません。'] },
    yu: { name: '銭湯', lines: ['お湯はねこの体温でわかしています。', '寝返りの日はお湯が半分になります。'] },
    sakana: { name: '魚屋', lines: ['開店してから、ねこが何度も鼻を動かす。', 'さんまの日は店の場所を言わないで。'] },
    toufu: { name: 'とうふ屋', lines: ['今月は一丁もくずしていません。', '寝返りの前に水をぬくのがこつです。'] },
    karaoke: { name: 'カラオケ', lines: ['ゴロゴロに合わせると、演歌になります。', '高い声を出すと、耳が動くんですよ。'] },
    danchi: { name: '団地', lines: ['エレベーターは寝返りのあと点検です。', '301の人は寝返りに気づきません。'] },
    gakkou: { name: '学校', lines: ['校歌に「ふかふか」が4回出てきます。', '運動会はしっぽの上でやります。'] },
    jinja: { name: '神社', lines: ['願いごとは「起きませんように」が1位。', 'ねこに賽銭を投げてはいけません。'] },
    tokoya: { name: '床屋', lines: ['春は町じゅうの毛をかる。', '毛の道をかるのも、うちの仕事です。'] },
    kouban: { name: '交番', lines: ['道をきかれても、10分で変わるので。', '落とし物はだいたい毛の中です。'] },
    inu: { name: '犬の家', lines: ['犬だということは、ねこに言っていない。', 'ほえたことは一度もありません。'] },
    ramen: { name: 'ラーメン屋', lines: ['スープがゆれるので、少なめです。', '出前は毛のうすい所を通ります。'] },
    byouin: { name: '病院', lines: ['くしゃみのあとは、こみます。', 'ねこアレルギーの先生が、がんばっています。'] },
    yuubin: { name: '郵便局', lines: ['住所は、10分しか使えません。', '「耳のそば」で、とどきます。'] },
    aka: { name: '赤い屋根の家', lines: ['子どもが床をなでて寝かせています。', 'ゆかだんぼうは、いりません。'] },
    mochi: { name: 'もち屋', lines: ['つくたびに、ねこの耳がこっちを向く。', '正月用は、毛がつかないうちにどうぞ。'] },
    hon: { name: '本屋', lines: ['本がたおれるので、売り場は床です。', '『寝返りの歴史』は、毎月あつくなる。'] },
    ao: { name: '青い屋根の家', lines: ['となりの人の名前をおぼえるのが早い。', '家具はぜんぶ壁にくくってあります。'] },
  };
  const IDS = Object.keys(HOMES);

  /** となりどうしになったとき。先の家の人が言う */
  const PAIRS = [
    ['danchi', 'karaoke', 'また、カラオケのとなりだ。'], ['karaoke', 'danchi', '団地のみなさん、今夜もよろしく。'],
    ['inu', 'sakana', '魚屋のとなり！ しっぽが止まらない。'], ['sakana', 'inu', 'となりの人がずっと店を見ている。'],
    ['toufu', 'gakkou', '学校のとなりか。ボールが来るなあ。'], ['gakkou', 'yu', '帰りに銭湯へよる子がふえました。'],
    ['yu', 'ramen', 'ふろ上がりにラーメン。いい並びだ。'], ['ramen', 'yu', '銭湯のとなり。今日はいそがしいぞ。'],
    ['byouin', 'tokoya', 'となりから毛がとんでくる…くしゅん。'], ['tokoya', 'byouin', '先生、くしゃみだいじょうぶ？'],
    ['kouban', 'inu', 'となりの人はりっぱなしっぽですね。'], ['inu', 'kouban', 'おまわりさん、頭をなでてくれた。'],
    ['jinja', 'karaoke', '太鼓と演歌がまざっています。'], ['aka', 'ao', '青い屋根さん、おひさしぶり！'], ['ao', 'aka', '赤い屋根さん、3日ぶりのおとなり！'],
    ['yuubin', 'kouban', '交番のとなりは道をきかれる。'], ['sakana', 'toufu', 'おとうふ屋さんと夕飯がそろう。'],
    ['ramen', 'toufu', '麻婆ラーメン、はじめようかな。'], ['yagura', 'karaoke', '放送がだれにも聞こえません。'],
    ['hon', 'gakkou', '帰りに立ち読みの子が3人。よし。'], ['hon', 'karaoke', '本を読むには、となりがわるい。'], ['mochi', 'toufu', '白いものどうし、よく間違われます。'], ['mochi', 'karaoke', '演歌に合わせると、よくつける。'], ['danchi', 'mochi', '朝から、ぺったん。301も起きました。'],
    ['danchi', 'gakkou', '学校まで8秒。まだ寝ていられる。'], ['aka', 'yu', 'おふろ屋さんのとなり。やった！'], ['ao', 'sakana', '今夜は焼き魚。ねこには、ないしょ。'],
  ];
  /** 置かれた場所のこと */
  const PLACES = {
    top: ['てっぺんだ。日当たり、町でいちばん。', 'ここは息をするたびに30センチ上がる。'],
    head: ['耳のそばは、ときどきぴくっと来ます。', '寝言がよく聞こえる場所です。'],
    hip: ['おしりの丘。静かで、いい所です。', 'しっぽ駅まで歩いて1分！'],
    low: ['おなかのそばは冬でも半そでです。', 'ここは心臓の音がとんとん聞こえる。'],
  };
  const SOON = ['もうすぐ寝返りだ。茶わん、しまおう。', '柱につかまって！', '洗濯物、とりこんで！', '次はだれのとなりかな。'];
  const FLY = ['まだかな。', '下を見ないで！', 'お茶、こぼさないで。', 'あ、おなかが見える。', '今日はのびが長いね。'];
  const AFTER = ['けが人はいません。とうふが2丁くずれました。', '全員、着きました。くつが1つ、毛の中です。', 'おとなりにあいさつをしましょう。', '無事です。301の人はまだ寝ています。'];
  const PURR = ['また鳴ってる。窓がガタガタいう。', 'ゴロゴロのあいだは宿題をしなくていい。', 'なでた人、だれ？ 上きげんだよ。'];

  function rng(seed) {
    let a = (seed * 2654435761) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** turn 回めの寝返りのあと、置き場所ごとの家 */
  function townAt(seed, turn) {
    const r = rng(seed * 7919 + (turn % 100003) * 31 + 5), a = [...IDS];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /** 左右のとなり（同じ列の） */
  const besideOf = (slot) => SLOTS.filter((s) => s.row === SLOTS[slot].row && Math.abs(s.i - slot) === 1).map((s) => s.i);
  /** いま言えること。大事なもの（となりのこと）が先 */
  function talkOf(town, slot) {
    const id = town[slot], near = besideOf(slot).map((i) => town[i]), s = SLOTS[slot];
    const pair = PAIRS.filter(([a, b]) => a === id && near.includes(b)).map((p) => p[2]);
    const place = s.row === 2 ? PLACES.low : s.i === 3 || s.i === 4 ? PLACES.top : s.i === 0 || s.i === 8 ? PLACES.head : s.i === 7 || s.i === 12 ? PLACES.hip : [];
    return [...pair, HOMES[id].lines[0], ...place, HOMES[id].lines[1]];
  }
  /** 日本時間の秒から: いま何回めの寝返りのあとか、次まで何秒か */
  const clockOf = (seconds) => ({ turn: Math.floor(seconds / EVERY), left: EVERY - (((seconds % EVERY) + EVERY) % EVERY) });
  const COATS = ['chatora', 'mike', 'kijitora', 'hachiware', 'sabatora', 'kuro', 'shiro'];
  const coatOf = (seed) => COATS[(seed - 1) % COATS.length];

  globalThis.NEKO = { EVERY, SLOTS, HOMES, IDS, PAIRS, PLACES, SOON, FLY, AFTER, PURR, COATS, rng, townAt, besideOf, talkOf, clockOf, coatOf };
})();
