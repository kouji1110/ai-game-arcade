/*
 * 縁側に来る7人の、顔とことば。
 * 顔は 100×100 の中にかく。mood: 0 よゆう、1 ふつう、2 こまった、3 冷や汗、4 みかんを食べている、5 うれしい、6 くやしい
 */
const NAVY = '#26324f';
const SKIN = '#f6cfa4';
const CHEEK = '#ec9478';
const LIP = '#b9402f';

/** hello はじめ／draw あなたに線を引くとき／ok 自分が当てた／bad 自分が失敗／yok あなたが当てた／ybad あなたが失敗／eat みかん／win 勝った／lose 負けた */
export const TALK = {
  tonari: {
    hello: 'ぼく、つよいよ！',
    draw: ['これをこれに当てて！', 'つぎはこれ！', 'ここ！ ここからあっち！'],
    ok: ['やったー！', 'あたったー！'],
    bad: { fall: 'とんでっちゃった', other: 'いっぱい当たった！', short: 'あれー？', wide: 'あれー？', tight: '指が入らないー！' },
    yok: ['すごーい！', 'いいなあ'],
    ybad: ['ぼくの！', 'もーらい！'],
    eat: 'みかん、食べていい？',
    win: 'ぼくの勝ちー！',
    lose: 'もう1回！ ねえ、もう1回！',
  },
  itoko: {
    hello: '負けたら、みかん1個ね。',
    draw: ['じゃあ、これをこれに。', 'これはどう？', 'はい、これ。'],
    ok: ['よし！', '見た？ いまの。'],
    bad: { fall: '庭に行った……', other: 'また右に行った！', short: '弱かったか。', wide: 'なんで右に行くの！', tight: 'くっついちゃった。' },
    yok: ['うまいじゃん。', 'ちぇっ。'],
    ybad: ['もらい！', 'ごちそうさま。'],
    eat: 'まだ？ みかん食べてるね。',
    win: 'みかん、1個ね。',
    lose: 'いまの練習だから。',
  },
  jii: {
    hello: 'どれ、手かげんしてやろう。',
    draw: ['これをこれに当ててごらん。', 'うん、これがいい。', 'これは、むずかしいぞ。'],
    ok: ['ほっほ。', 'まだまだいけるな。'],
    bad: { fall: 'おっと、庭だ。', other: 'おや、ほかのに当たった。', short: 'とどかん……。', wide: 'おや、どこへ行った。', tight: '指が太くて通らん。' },
    yok: ['やるなあ。', 'うまいもんだ。'],
    ybad: ['こりゃ、もうかった。', '惜しい、惜しい。'],
    eat: 'ゆっくりでいいぞ。みかんでも食うか。',
    win: '年の功というやつだ。',
    lose: '今日は手が冷えとったな。',
  },
  okusan: {
    hello: 'まあ。わたし、へたなのよ。',
    draw: ['これなんて、どうかしら。', 'これをこれにお願いね。', 'かんたんなのにしたわ。'],
    ok: ['あら、当たっちゃった。', 'まぐれよ、まぐれ。'],
    bad: { fall: 'おほほお庭に。', other: 'おほほほ、いやだわ。', short: 'あら、おほほ。', wide: 'おほほほほ。', tight: 'あら、指が入らないわ。' },
    yok: ['まあ、おじょうず。', 'あら、すてき。'],
    ybad: ['ごめんなさいねえ。', 'いただくわね。'],
    eat: 'おみかん、いただくわね。',
    win: 'あら、勝っちゃった。',
    lose: 'おほほほほほほほ。',
  },
  baa: {
    hello: '60年、負けてないよ。',
    draw: ['これをこれに。', 'ここはどうだい。', 'さあ、当ててごらん。'],
    ok: ['ほいよ。', 'こんなもんさ。'],
    bad: { fall: 'おや、落ちたかい。', other: 'おや、そこにもあったかい。', short: 'おや。', wide: 'おや、どっちへ行ったかね。', tight: 'おや、くっついたね。' },
    yok: ['いい音だ。', 'うまい、うまい。'],
    ybad: ['はい、いただき。', '力が入ったね。'],
    eat: 'みかん、むいとくよ。',
    win: '61年めも、いけそうだね。',
    lose: '……もう1回やるかい。',
  },
  bucho: {
    hello: '…………。',
    draw: ['（いつのまにか線が引いてある）', '（さっきまで線はなかった）', '（線がある）'],
    ok: ['（いつのまにか、1枚へった）', '（だれも見ていない）'],
    bad: { fall: '（庭で音がした）', other: '（少し動いたらしい）', short: '（とどいていない）', wide: '（それている）', tight: '（くっついている）' },
    yok: ['…………。', '（こちらを見ている）'],
    ybad: ['（もう持っている）', '…………。'],
    eat: '（みかんが、1個へった）',
    win: '（いつから、そこに6枚あったのか）',
    lose: '（少しうなずいた気がする）',
  },
  otouto: {
    hello: 'ぼくも やる。まねっこする。',
    draw: ['はい、これと、これ！', 'まねっこ。はい、これ！', 'ぼくも、線かけた！'],
    ok: ['おんなじに できた！', 'できた！ おんなじ！'],
    bad: { fall: 'おんなじに したのに！', other: 'おんなじなのに、ちがう。', short: 'おんなじなのに……。', wide: 'あれえ？', tight: 'ゆび、いれるとこない。' },
    yok: ['いまの、やる！ ぼくも！', 'おぼえた！'],
    ybad: ['ぼくも、いまのやる！', 'おぼえた！'],
    eat: 'ぼくも みかん。',
    win: 'おんなじに したら かった！',
    lose: '……あした、おんなじ服 着る。',
  },
};
/** そで（手をかくときの色）と、はだの色。 */
export const SLEEVE = { tonari: '#3f8f6b', itoko: '#e0a52e', jii: '#6e5138', okusan: '#8d5a9c', baa: '#f4efe2', bucho: '#7d9a4f', otouto: '#c9503c' };

function shape(c, fill, path, stroke, w = 1.6) {
  c.beginPath();
  path(c);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke();
  }
}
const oval = (x, y, a, b, r = 0) => (c) => c.ellipse(x, y, a, b, r, 0, 7);
const curve = (...p) => (c) => {
  c.moveTo(p[0], p[1]);
  for (let i = 2; i + 3 < p.length + 1; i += 4) c.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]);
};

/** 目・まゆ・口。k: 大きさ、x, y: 顔の中心 */
function look(c, x, y, mood, t, o = {}) {
  const ink = o.ink ?? NAVY;
  const gap = o.gap ?? 11;
  const blink = Math.sin(t * 1.7 + x) > 0.985;
  const brow = (q, a, b, ca) => shape(c, null, curve(x + q * (gap - 5.5), y - 12 + a, x + q * gap, y - 15 + ca, x + q * (gap + 6), y - 12 + b), o.brow ?? ink, o.thick ?? 2.4);
  const smile = (w, d, open) =>
    open
      ? shape(c, LIP, (k) => {
          k.moveTo(x - w, y + 13);
          k.quadraticCurveTo(x, y + 13 + d * 2.1, x + w, y + 13);
          k.quadraticCurveTo(x, y + 15, x - w, y + 13);
        })
      : shape(c, null, curve(x - w, y + 14, x, y + 14 + d, x + w, y + 14), o.lip ?? LIP, 2.6);
  for (const q of [-1, 1]) {
    const ex = x + q * gap;
    if (mood === 0 || mood === 5) {
      shape(c, null, curve(ex - 5, y + 1, ex, y - 6, ex + 5, y + 1), ink, 2.7);
      brow(q, mood === 5 ? -5 : -1, mood === 5 ? -4 : 0, mood === 5 ? -6 : -2);
    } else if (mood === 1) {
      if (blink) shape(c, null, curve(ex - 4, y, ex, y + 1, ex + 4, y), ink, 2.4);
      else shape(c, ink, oval(ex, y - 1, 2.6, 3.3));
      brow(q, 0, 0, 0);
    } else if (mood === 2) {
      shape(c, '#fffdf6', oval(ex, y - 1, 5, 5.4), ink, 1.6);
      shape(c, ink, oval(ex + 1.4, y + 0.6, 2.1, 2.4));
      brow(q, -6, 1, -4);
    } else if (mood === 3) {
      shape(c, '#fffdf6', oval(ex, y - 1, 6.8, 7.4), ink, 1.8);
      shape(c, ink, oval(ex + Math.sin(t * 19) * 1.4, y - 1, 1.3, 1.5));
      brow(q, -9, 1, -7);
    } else if (mood === 4) {
      shape(c, null, curve(ex - 5, y, ex, y - 4 - Math.sin(t * 6) * 0.8, ex + 5, y), ink, 2.6);
      brow(q, -1, 0, -2);
    } else {
      shape(c, null, (k) => {
        k.moveTo(ex - q * 5, y - 4);
        k.lineTo(ex + q * 3, y);
        k.lineTo(ex - q * 5, y + 4);
      }, ink, 2.6);
      brow(q, 3, -3, -2);
    }
    if (mood !== 3) shape(c, CHEEK, oval(x + q * (gap + 7), y + 9, 4.6, 3.1));
  }
  if (mood === 0) smile(8, 7, false);
  else if (mood === 5) smile(11, 9, true);
  else if (mood === 1) smile(4.5, 1, false);
  else if (mood === 2) shape(c, null, curve(x - 7, y + 16, x - 3.5, y + 11, x, y + 15, x + 3.5, y + 19, x + 7, y + 14), LIP, 2.5);
  else if (mood === 3) {
    shape(c, '#fffdf6', (k) => k.roundRect(x - 9, y + 11, 18, 8.5, 3), NAVY, 1.7);
    shape(c, null, (k) => {
      for (const q of [-4.5, 0, 4.5]) k.moveTo(x + q, y + 11.4), k.lineTo(x + q, y + 19);
      k.moveTo(x - 9, y + 15.2);
      k.lineTo(x + 9, y + 15.2);
    }, NAVY, 1.1);
    // 冷や汗と、青いすじ
    for (const [a, b, d] of [[-24, -9, 0], [25, -3, 0.5], [-26, 9, 0.8]]) {
      const u = (t * 0.9 + d) % 1;
      shape(c, '#74b6df', (k) => {
        k.moveTo(x + a, y + b - 5 + u * 9);
        k.quadraticCurveTo(x + a + 5, y + b + 4 + u * 9, x + a, y + b + 5 + u * 9);
        k.quadraticCurveTo(x + a - 5, y + b + 4 + u * 9, x + a, y + b - 5 + u * 9);
      });
    }
    shape(c, null, (k) => {
      for (let i = 0; i < 4; i++) k.moveTo(x + 6 + i * 4.5, y - 21 + i), k.lineTo(x + 6 + i * 4.5, y - 13 + i);
    }, '#6f8fc0', 1.7);
  } else if (mood === 4) {
    const chew = Math.sin(t * 9);
    shape(c, null, curve(x - 5, y + 13, x, y + 15 + chew * 1.6, x + 5, y + 13), LIP, 2.5);
  } else if (mood === 6) shape(c, null, curve(x - 7, y + 17, x, y + 10, x + 7, y + 17), LIP, 2.6);
}

const bust = (c, color, low = 74) =>
  shape(c, color, (k) => {
    k.moveTo(8, 104);
    k.quadraticCurveTo(12, low + 4, 38, low);
    k.lineTo(62, low);
    k.quadraticCurveTo(88, low + 4, 92, 104);
    k.closePath();
  });
/** 着物のえり。 */
function eri(c, a, b) {
  const band = (x0, x1, w, color) => {
    c.beginPath();
    c.moveTo(x0, 72);
    c.lineTo(x1, 108);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.lineCap = 'butt';
    c.stroke();
  };
  shape(c, SKIN, (k) => {
    k.moveTo(38, 74);
    k.lineTo(50, 90);
    k.lineTo(62, 74);
  });
  for (const [x0, x1] of [[65, 41], [35, 59]]) {
    band(x0, x1, 9, a);
    band(x0 + (x0 > 50 ? -4.6 : 4.6), x1 + (x0 > 50 ? -4.6 : 4.6), 2.6, b);
  }
}

const DRAW = {
  tonari(c, m, t) {
    bust(c, SLEEVE.tonari, 78);
    eri(c, '#25412f', '#f4efe2');
    shape(c, SKIN, oval(23, 56, 5, 6));
    shape(c, SKIN, oval(77, 56, 5, 6));
    shape(c, SKIN, oval(50, 53, 27.5, 26));
    look(c, 50, 57, m, t);
    if (m === 5) shape(c, '#fffdf6', (k) => k.rect(47, 70, 4, 3.6));
    // おかっぱ
    shape(c, '#2b2622', (k) => {
      k.moveTo(21, 54);
      k.bezierCurveTo(16, 14, 84, 14, 79, 54);
      k.lineTo(75, 40);
      k.lineTo(25, 40);
      k.closePath();
    });
    shape(c, null, (k) => {
      k.moveTo(33, 30);
      k.quadraticCurveTo(46, 21, 60, 24);
    }, '#6a5c50', 2);
    shape(c, null, curve(50, 21, 52, 12, 59, 12), '#2b2622', 3);
  },
  itoko(c, m, t) {
    shape(c, '#4b2c1c', (k) => {
      k.moveTo(66, 24);
      k.bezierCurveTo(96, 14, 98, 50, 86, 66);
      k.bezierCurveTo(88, 46, 80, 38, 66, 36);
    });
    shape(c, '#c93a2b', oval(71, 28, 4.6, 6, 0.5));
    bust(c, SLEEVE.itoko, 78);
    shape(c, '#c98c1c', (k) => k.roundRect(36, 72, 28, 11, 5));
    shape(c, SKIN, (k) => {
      k.moveTo(25, 46);
      k.bezierCurveTo(24, 82, 42, 82, 50, 82);
      k.bezierCurveTo(58, 82, 76, 82, 75, 46);
      k.bezierCurveTo(72, 22, 28, 22, 25, 46);
    });
    look(c, 50, 56, m, t, { gap: 11.5 });
    shape(c, '#4b2c1c', (k) => {
      k.moveTo(22, 58);
      k.bezierCurveTo(12, 10, 88, 8, 78, 58);
      k.quadraticCurveTo(77, 44, 70, 38);
      k.quadraticCurveTo(60, 42, 52, 34);
      k.quadraticCurveTo(44, 43, 30, 39);
      k.quadraticCurveTo(23, 46, 22, 58);
    });
    shape(c, null, curve(32, 26, 42, 18, 56, 20), '#8a5a3c', 2.4);
  },
  jii(c, m, t) {
    bust(c, SLEEVE.jii, 77);
    eri(c, '#3a2a1c', '#d8cbb2');
    shape(c, '#efc498', oval(21, 55, 6, 8));
    shape(c, '#efc498', oval(79, 55, 6, 8));
    for (const q of [-1, 1]) for (const [a, b, r] of [[25, 42, 7], [28, 49, 6], [22, 36, 5]]) shape(c, '#f4f1e8', oval(50 + q * a, b, r, r));
    shape(c, '#efc498', (k) => {
      k.moveTo(24, 50);
      k.bezierCurveTo(22, 10, 78, 10, 76, 50);
      k.bezierCurveTo(76, 84, 24, 84, 24, 50);
    });
    shape(c, null, (k) => {
      k.moveTo(38, 27);
      k.quadraticCurveTo(50, 24, 62, 27);
      k.moveTo(41, 32);
      k.quadraticCurveTo(50, 30, 59, 32);
    }, '#d49c6c', 1.6);
    look(c, 50, 52, m, t, { brow: '#f8f5ec', thick: 6 });
    shape(c, '#e3ad7e', oval(50, 58, 5, 4.4));
    if (m !== 3) shape(c, '#f8f5ec', (k) => {
      k.moveTo(50, 62);
      k.bezierCurveTo(40, 58, 34, 64, 33, 70);
      k.bezierCurveTo(42, 68, 47, 67, 50, 65);
      k.bezierCurveTo(53, 67, 58, 68, 67, 70);
      k.bezierCurveTo(66, 64, 60, 58, 50, 62);
    });
  },
  okusan(c, m, t) {
    for (const [a, b, r] of [[24, 40, 13], [20, 56, 11], [76, 40, 13], [80, 56, 11], [36, 24, 14], [64, 24, 14], [50, 19, 13]]) shape(c, '#7a452b', oval(a, b, r, r));
    bust(c, SLEEVE.okusan, 78);
    shape(c, '#fffdf6', (k) => {
      k.moveTo(38, 77);
      k.lineTo(50, 92);
      k.lineTo(62, 77);
    });
    shape(c, SKIN, (k) => {
      k.moveTo(26, 46);
      k.bezierCurveTo(24, 82, 42, 83, 50, 83);
      k.bezierCurveTo(58, 83, 76, 82, 74, 46);
      k.bezierCurveTo(70, 26, 30, 26, 26, 46);
    });
    look(c, 50, 56, m, t, { lip: '#d3214a', gap: 11 });
    for (const [a, b, r] of [[34, 31, 9], [46, 28, 9], [58, 29, 9], [68, 34, 7]]) shape(c, '#7a452b', oval(a, b, r, r));
    for (const q of [-1, 1]) {
      shape(c, null, curve(50 + q * 28, 40, 50 + q * 31, 46, 50 + q * 27, 51), '#a96b48', 2);
      shape(c, '#fffdf6', oval(50 + q * 25.5, 65, 3, 3), '#b8a98e', 1);
    }
  },
  baa(c, m, t) {
    shape(c, '#c9c6c0', oval(50, 15, 11, 9));
    shape(c, '#c93a2b', (k) => k.roundRect(36, 13, 28, 3.6, 1.8));
    bust(c, SLEEVE.baa, 78);
    eri(c, '#39507d', '#fffdf6');
    shape(c, null, (k) => {
      k.moveTo(24, 88);
      k.lineTo(24, 104);
      k.moveTo(76, 88);
      k.lineTo(76, 104);
    }, '#cfc7b4', 2);
    shape(c, '#f0c79c', (k) => {
      k.moveTo(24, 48);
      k.bezierCurveTo(24, 82, 40, 82, 50, 82);
      k.bezierCurveTo(60, 82, 76, 82, 76, 48);
      k.bezierCurveTo(72, 24, 28, 24, 24, 48);
    });
    look(c, 50, 55, m, t, { brow: '#a5a19a', thick: 2.6 });
    for (const q of [-1, 1]) {
      shape(c, null, oval(50 + q * 11.5, 55, 9, 8), '#5a4a3c', 1.7);
      shape(c, null, (k) => {
        for (const a of [-3, 1, 5]) k.moveTo(50 + q * 23, 55 + a), k.lineTo(50 + q * 26.5, 54 + a * 1.5);
      }, '#cf9a6c', 1.3);
    }
    shape(c, null, (k) => (k.moveTo(47.6, 54), k.quadraticCurveTo(50, 52, 52.4, 54)), '#5a4a3c', 1.7);
    shape(c, '#d8d5cf', (k) => {
      k.moveTo(22, 52);
      k.bezierCurveTo(16, 12, 84, 12, 78, 52);
      k.bezierCurveTo(74, 34, 60, 30, 50, 29);
      k.bezierCurveTo(40, 30, 26, 34, 22, 52);
    });
    shape(c, null, (k) => {
      for (const q of [-1, 1]) k.moveTo(50 + q * 5, 21), k.quadraticCurveTo(50 + q * 18, 24, 50 + q * 24, 38);
    }, '#b3aea6', 1.6);
  },
  bucho(c, m, t) {
    // こうら
    shape(c, '#5d7340', (k) => {
      k.moveTo(2, 104);
      k.bezierCurveTo(4, 46, 30, 34, 50, 34);
      k.bezierCurveTo(70, 34, 96, 46, 98, 104);
    });
    shape(c, null, (k) => {
      k.moveTo(50, 35);
      k.lineTo(50, 60);
      k.moveTo(28, 42);
      k.lineTo(36, 64);
      k.lineTo(12, 78);
      k.moveTo(72, 42);
      k.lineTo(64, 64);
      k.lineTo(88, 78);
    }, '#40522b', 3);
    shape(c, null, (k) => {
      k.moveTo(7, 90);
      k.bezierCurveTo(14, 60, 30, 46, 50, 46);
      k.bezierCurveTo(70, 46, 86, 60, 93, 90);
    }, '#8ea65c', 2);
    // 首と顔
    shape(c, '#9db56a', (k) => {
      k.moveTo(38, 104);
      k.lineTo(39, 60);
      k.lineTo(61, 60);
      k.lineTo(62, 104);
    });
    shape(c, null, (k) => {
      for (const y of [84, 90, 96]) k.moveTo(40, y), k.quadraticCurveTo(50, y + 3, 60, y);
    }, '#7d9a4f', 1.7);
    shape(c, '#a9c074', (k) => {
      k.moveTo(27, 58);
      k.bezierCurveTo(26, 34, 40, 27, 50, 27);
      k.bezierCurveTo(60, 27, 74, 34, 73, 58);
      k.bezierCurveTo(72, 76, 60, 80, 50, 80);
      k.bezierCurveTo(40, 80, 28, 76, 27, 58);
    });
    for (const q of [-1, 1]) {
      shape(c, '#fffdf6', oval(50 + q * 13, 52, 6.6, 6), '#40522b', 1.6);
      shape(c, '#1c2114', oval(50 + q * 13, 53, 3, 3.4));
      shape(c, '#8ea65c', (k) => {
        k.moveTo(50 + q * 13 - 7.4, 51);
        k.quadraticCurveTo(50 + q * 13, 41, 50 + q * 13 + 7.4, 51);
        k.closePath();
      }, '#40522b', 1.4);
      shape(c, '#40522b', oval(50 + q * 3, 62, 0.9, 1.3));
    }
    shape(c, null, curve(37, 69, 50, 73, 63, 69), '#40522b', 2.2);
  },
  otouto(c, m, t) {
    // 3さい。頭が大きく、毛糸のぼうしがずり落ちてくる
    shape(c, SLEEVE.otouto, (k) => {
      k.moveTo(18, 104);
      k.quadraticCurveTo(20, 85, 40, 82);
      k.lineTo(60, 82);
      k.quadraticCurveTo(80, 85, 82, 104);
    });
    shape(c, null, (k) => {
      for (const y of [91, 98]) k.moveTo(23, y + 1), k.lineTo(77, y + 1);
    }, '#fffdf6', 3);
    shape(c, SKIN, oval(18, 60, 4.5, 5.5));
    shape(c, SKIN, oval(82, 60, 4.5, 5.5));
    shape(c, SKIN, (k) => {
      k.moveTo(19, 50);
      k.bezierCurveTo(12, 78, 32, 86, 50, 86);
      k.bezierCurveTo(68, 86, 88, 78, 81, 50);
      k.bezierCurveTo(76, 22, 24, 22, 19, 50);
    });
    look(c, 50, 61, m, t, { gap: 13, brow: '#5b3a22', thick: 2 });
    if (m === 1 || m === 6) shape(c, null, curve(47, 70, 50, 72, 53, 70), '#d99a6c', 1.6);
    shape(c, '#5b3a22', (k) => {
      k.moveTo(30, 44);
      k.quadraticCurveTo(38, 54, 44, 43);
      k.quadraticCurveTo(52, 53, 58, 42);
      k.closePath();
    });
    // ぼうし
    shape(c, '#2f6f8f', (k) => {
      k.moveTo(17, 46);
      k.bezierCurveTo(14, 6, 86, 4, 83, 42);
      k.closePath();
    });
    shape(c, null, (k) => {
      for (const a of [-20, -7, 7, 20]) k.moveTo(50 + a, 38 - Math.abs(a) * 0.1), k.quadraticCurveTo(50 + a * 0.9, 24, 50 + a * 0.4, 17);
    }, '#255a75', 2);
    shape(c, '#f4efe2', (k) => k.roundRect(13, 37, 74, 10.5, 5));
    shape(c, '#f4efe2', oval(50, 12, 8, 7.5));
  },
};
/** 顔。(x, y) は左上、s は 100 をかく大きさ。 */
export function portrait(c, id, x, y, s, mood, t) {
  c.save();
  c.translate(x, y);
  c.scale(s / 100, s / 100);
  c.beginPath();
  c.rect(-10, -20, 120, 120);
  c.clip();
  if (id !== 'bucho') {
    c.translate(50, 100);
    c.rotate(mood === 3 ? Math.sin(t * 34) * 0.012 : mood === 5 ? Math.sin(t * 9) * 0.045 : Math.sin(t * 1.3) * 0.008);
    c.translate(-50, -100);
  }
  DRAW[id](c, mood, t);
  if (mood === 4 && id !== 'bucho') {
    // みかん。顔の下半分がかくれて、読めなくなる
    const y0 = 70 + Math.sin(t * 9) * 0.7;
    for (const q of [-1, 1]) shape(c, id === 'baa' || id === 'jii' ? '#efc498' : SKIN, oval(50 + q * 16, y0 + 14, 8, 10, -q * 0.5));
    shape(c, '#f08a1d', oval(50, y0 + 4, 18, 15.5));
    shape(c, '#ffb14a', oval(44, y0 - 2, 5, 3.4, -0.5));
    shape(c, '#fff1d2', (k) => {
      k.moveTo(40, y0 - 9);
      k.quadraticCurveTo(50, y0 - 2, 60, y0 - 9);
      k.quadraticCurveTo(50, y0 - 15, 40, y0 - 9);
    });
  }
  c.restore();
}
