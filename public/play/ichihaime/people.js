/** 茶の間の人たち。x, y = 顔のまん中、U = 1人ぶんの幅。mood: wait ok thin dark more less */
export const WHO = {
  chichi: { name: '父', col: '#2f56a6', skin: '#f3bd92' },
  haha: { name: '母', col: '#e8a013', skin: '#f9cda6' },
  ani: { name: '兄', col: '#1f8a63', skin: '#f3bd92' },
  imo: { name: '妹', col: '#dc3b2c', skin: '#fbd3b0' },
  jii: { name: 'じいちゃん', col: '#6d5aa6', skin: '#eeb183' },
  baa: { name: 'ばあちゃん', col: '#a8336a', skin: '#f6c7a0' },
  oji: { name: 'おじさん', col: '#8b6532', skin: '#f0b488' },
  futa1: { name: 'ふたご', col: '#2596c9', skin: '#fbd3b0' },
  futa2: { name: 'ふたご', col: '#2596c9', skin: '#fbd3b0' },
  bucho: { name: '部長', col: '#4c7d33', skin: '#9cc067' },
  kimi: { name: 'わたし', col: '#c9922b', skin: '#f9cda6' },
  watashi: { name: '', col: '#b9a58d', skin: '#fff' },
};
/** おいしかったけれど、ぴったりではなかったときの、ひとこと。このあとに、うまくいった話がつづく。だから、だれも怒らない */
export const YOKU = {
  chichi: { thin: 'さいしょの一口は、うすいと思った。', dark: 'きょうのは目がさめるな。', less: 'もう一口あってもよかった。', more: 'たっぷりだな。トイレが近くなる。' },
  haha: { thin: 'これ、ほとんどお湯ね。好きだけど。', dark: 'ちょっとこいかな。飲むけど。', less: 'あら、遠慮したの？', more: 'こんなに飲めるかしら。' },
  ani: { thin: 'うすい気がする。気のせいかも。', dark: '今夜、眠れないかも。', less: 'おれの、少なくない？', more: '多い。得した。' },
  imo: { thin: 'お茶の味が、家出してる。', dark: 'ちょっとにがい。おとなの味。', less: 'あと3ミリたりない。', more: 'こぼさないで持つの、むずかしい。' },
  jii: { thin: 'わしの若いころは、もっとこかった。', dark: 'きくなあ。', less: '底が見えるのが早いな。', more: '年寄りに、この量か。' },
  baa: { thin: 'さっぱりしてるねえ。', dark: 'しぶいねえ。おじいさんみたい。', less: 'これくらいで、ちょうどいいのよ。', more: 'よくばりに見えるじゃないの。' },
  oji: { thin: 'うすくても、あたたかいです。', dark: 'こいのも、いいものですね。', less: 'いえ、じゅうぶんです。', more: 'こんなに、いいんですか。' },
  futa1: { unlike: 'そっちの、ちょっとだけちがう。', less: 'そっちのほうが多い。', more: 'こっちのほうが多い。' },
  futa2: { unlike: 'そっちの、ちょっとだけちがう。', less: 'そっちのほうが多い。', more: 'こっちのほうが多い。' },
  bucho: { thin: '……。（少し首をかしげた）', dark: '……。（まばたきをした）', less: '……。（底をのぞいている）', more: '……。（あふれるのを見ている）' },
  kimi: { thin: 'うすい。でも、人がいれたお茶だ。', dark: 'こい。でも、人がいれたお茶だ。', less: 'もうなくなった。', more: '多い。ゆっくり飲もう。' },
};
const INK = '#17291f';
const TAU = Math.PI * 2;
export function person(c, id, x, y, U, base, { mood = 'wait', look = 0, robe = false, t = 0 } = {}) {
  const p = WHO[id];
  if (id === 'watashi') return;
  c.save();
  c.translate(x, y);
  c.lineCap = c.lineJoin = 'round';
  const r = U * 0.3;
  const el = (a, b, rx, ry, col, turn = 0) => {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(a * r, b * r, rx * r, ry * r, turn, 0, TAU);
    c.fill();
  };
  const path = (d, col, w = 0, line = INK) => {
    const q = new Path2D(d);
    c.save();
    c.scale(r, r);
    if (col) {
      c.fillStyle = col;
      c.fill(q);
    }
    if (w) {
      c.lineWidth = w;
      c.strokeStyle = line;
      c.stroke(q);
    }
    c.restore();
  };
  const foot = (base - y) / r;
  const nod = mood === 'ok' ? Math.sin(t * 5) * 0.03 : 0;
  // 体
  const body = `M-1.35 ${foot}C-1.4 1.6-1.1 1.12-.42 .98H.42C1.1 1.12 1.4 1.6 1.35 ${foot}Z`;
  if (id === 'bucho') {
    path(`M-1.5 ${foot}C-1.55 .2 1.55 .2 1.5 ${foot}Z`, '#3e6b2c');
    path(`M-.9 ${foot}C-.95 1 .95 1 .9 ${foot}M-1.42 1.9H1.42M0 .98V${foot}`, '', 0.1, '#86ad52');
    path(`M-.36 1.3V.3H.36V1.3Z`, p.skin);
    el(0, 0.1, 0.72, 0.62, p.skin);
    el(-0.36, -0.02, 0.13, 0.15, INK);
    el(0.36, -0.02, 0.13, 0.15, INK);
    path('M-.3 .36Q0 .44 .3 .36', '', 0.08);
    c.restore();
    return;
  }
  path(body, robe ? '#14707c' : p.col);
  c.save();
  c.scale(r, r);
  c.clip(new Path2D(body));
  c.scale(1 / r, 1 / r);
  if (robe) {
    for (let k = -3; k <= 3; k += 1) path(`M${k * 0.42} .9V${foot}`, '', 0.1, '#7fd0c8');
    path(`M-.5 .9L-.16 ${foot}H.16L.5 .9Z`, '#efe3c8');
    path(`M-.56 .9L-.2 ${foot}M.56 .9L.2 ${foot}`, '', 0.22, '#0c3d45');
  } else if (id === 'chichi') path('M-.42 .96L0 1.5L.42 .96Z', '#ffffff');
  else if (id === 'haha') path(`M-.7 ${foot}V1.45H.7V${foot}ZM-.62 1.5L-.5 .95M.62 1.5L.5 .95`, '#fff3d2', 0.16, '#fff3d2');
  else if (id === 'ani') path('M-.18 1.1V1.75M.18 1.1V1.75', '', 0.08, '#ffffff');
  else if (id === 'imo') [[-0.8, 1.7], [0, 1.6], [0.8, 1.7]].forEach(([a, b]) => el(a, b, 0.14, 0.14, '#ffffff'));
  else if (id === 'jii') path(`M0 1V${foot}`, '', 0.1, '#cabfe8');
  else if (id === 'baa') path('M-.46 .96L0 1.75L.46 .96', '', 0.2, '#f6d6e2');
  else if (id === 'oji') path(`M-.5 .95L-.05 1.5L0 ${foot}L.05 1.5L.5 .95Z`, '#f7efe0', 0.08, '#5e421c');
  else path('M-1.4 1.62H1.4', '', 0.22, '#ffffff');
  c.restore();
  // 首と頭
  path('M-.26 .6H.26V1.06Q0 1.24-.26 1.06Z', p.skin);
  c.translate(look * r * 0.06, nod * r);
  const HAIR = { chichi: '#20222b', haha: '#5a3220', ani: '#20222b', imo: '#3a2417', jii: '#ffffff', baa: '#f4f1ee', oji: '#3d3a38', futa1: '#5a3220', futa2: '#5a3220', kimi: '#2b2030' }[id];
  if (id === 'haha') path('M-.98 .55C-1.2-.4-.8-1.12 0-1.12S1.2-.4 .98 .55Q.8 .8 .6 .6H-.6Q-.8 .8-.98 .55Z', HAIR);
  if (id === 'imo') {
    path('M-.85-.2C-1.5-.5-1.65 .3-1.3 .75Q-1.05 .3-.8 .1ZM.85-.2C1.5-.5 1.65 .3 1.3 .75Q1.05 .3 .8 .1Z', HAIR);
    el(-0.93, -0.12, 0.15, 0.15, '#ffd33d');
    el(0.93, -0.12, 0.15, 0.15, '#ffd33d');
  }
  if (id === 'baa') el(0, -1.12, 0.42, 0.34, HAIR);
  el(-0.86, 0.06, 0.15, 0.2, p.skin);
  el(0.86, 0.06, 0.15, 0.2, p.skin);
  path(id === 'chichi' || id === 'jii' ? 'M-.84-.35C-.84-1.1 .84-1.1 .84-.35L.8 .38C.72 .86 .3 .98 0 .98S-.72 .86-.8 .38Z' : id === 'oji' ? 'M-.94-.1C-.94-1.12 .94-1.12 .94-.1C.98 .7 .6 .96 0 .96S-.98 .7-.94-.1Z' : 'M-.86-.2C-.86-1.08 .86-1.08 .86-.2C.88 .6 .5 .96 0 .96S-.88 .6-.86-.2Z', p.skin);
  if (id === 'chichi') path('M-.9-.1C-1-1.2 1-1.2 .9-.1C.82-.42 .7-.55 .5-.58C.1-.5-.3-.55-.62-.62C-.78-.5-.84-.3-.9-.1Z', HAIR);
  if (id === 'haha') path('M-.9 0C-1-1.14 1-1.14 .9 0C.8-.34 .5-.6 .1-.72C-.2-.5-.7-.36-.9 0Z', HAIR);
  if (id === 'kimi') {
    path('M-.92 .1C-1.06-1.2 1.06-1.2 .92 .1C.86-.3 .5-.42 .2-.74C0-.4-.6-.4-.92 .1Z', HAIR);
    el(0.62, -1.02, 0.34, 0.3, HAIR);
  }
  if (id === 'ani') path('M-.92 0L-1.02-.6L-.78-.62L-.7-1.1L-.36-.92L-.06-1.3L.2-.96L.6-1.14L.68-.72L1-.62L.9 0C.84-.3 .72-.42 .56-.5L.3-.34L.1-.56L-.2-.34L-.42-.56C-.7-.4-.86-.24-.92 0Z', HAIR);
  if (id === 'imo') path('M-.9 0C-1-1.14 1-1.14 .9 0C.86-.3 .74-.42 .6-.46H-.6C-.74-.42-.86-.3-.9 0Z', HAIR);
  if (id === 'futa1' || id === 'futa2') path('M-.96 .16C-1.16-1.24 1.16-1.24 .96 .16C.92-.12 .86-.22 .76-.3H-.76C-.86-.22-.92-.12-.96 .16Z', HAIR);
  if (id === 'jii') {
    path('M-.86 .3C-1.16 .2-1.1-.4-.82-.42ZM.86 .3C1.16 .2 1.1-.4 .82-.42Z', HAIR);
    path('M-.36 .46Q0 .26 .36 .46Q.5 .66 .26 .6Q0 .5-.26 .6Q-.5 .66-.36 .46Z', HAIR);
  }
  if (id === 'baa') path('M-.9 0C-1.02-1.16 1.02-1.16 .9 0C.8-.4 .5-.62 0-.62S-.8-.4-.9 0Z', HAIR);
  if (id === 'oji') {
    path('M-.95 .1C-1.12-.1-1.06-.5-.86-.56ZM.95 .1C1.12-.1 1.06-.5 .86-.56Z', HAIR);
    path('M-.06-.9C-.2-1.3 .3-1.34 .24-1.06C.2-.94 .06-1 .1-1.1', '', 0.08, HAIR);
    path('M-.34 .5Q-.1 .3 0 .44Q.1 .3 .34 .5Q.1 .56 0 .52Q-.1 .56-.34 .5Z', HAIR);
  }
  // 顔つき
  const e = 0.34;
  const lx = look * 0.07;
  const brow = id === 'jii' ? '#ffffff' : HAIR;
  const up = mood === 'more' ? -0.16 : mood === 'dark' ? 0.1 : 0;
  path(`M${-e - 0.18} ${-0.2 + up}Q${-e} ${-0.3 + up - (mood === 'dark' ? -0.12 : 0)} ${-e + 0.18} ${-0.2 + up + (mood === 'dark' ? 0.1 : 0)}M${e - 0.18} ${-0.2 + up + (mood === 'dark' ? 0.1 : 0)}Q${e} ${-0.3 + up - (mood === 'dark' ? -0.12 : 0)} ${e + 0.18} ${-0.2 + up}`, '', id === 'jii' ? 0.16 : 0.09, brow);
  if (mood === 'ok') path(`M${-e - 0.15} .1Q${-e} -.08 ${-e + 0.15} .1M${e - 0.15} .1Q${e} -.08 ${e + 0.15} .1`, '', 0.09);
  else if (mood === 'dark') path(`M${-e - 0.14} -.04L${-e + 0.1} .07L${-e - 0.14} .18M${e + 0.14} -.04L${e - 0.1} .07L${e + 0.14} .18`, '', 0.09);
  else if (mood === 'thin') path(`M${-e - 0.15} .06H${-e + 0.15}M${e - 0.15} .06H${e + 0.15}`, '', 0.1);
  else {
    const s = mood === 'more' ? 0.16 : 0.1;
    if (mood === 'more') {
      el(-e, 0.06, 0.24, 0.25, '#ffffff');
      el(e, 0.06, 0.24, 0.25, '#ffffff');
    }
    el(-e + lx, 0.07, s * 0.9, s * 1.15, INK);
    el(e + lx, 0.07, s * 0.9, s * 1.15, INK);
  }
  if (id === 'chichi' || id === 'baa') {
    c.lineWidth = r * 0.06;
    c.strokeStyle = id === 'baa' ? '#a8336a' : INK;
    for (const k of [-e, e]) {
      c.beginPath();
      c.ellipse(k * r, 0.07 * r, 0.27 * r, 0.24 * r, 0, 0, TAU);
      c.stroke();
    }
    path(`M${-e + 0.27} .04Q0 -.02 ${e - 0.27} .04`, '', 0.06, id === 'baa' ? '#a8336a' : INK);
  }
  if (mood === 'ok') {
    el(-0.56, 0.36, 0.17, 0.1, 'rgba(232,86,72,.42)');
    el(0.56, 0.36, 0.17, 0.1, 'rgba(232,86,72,.42)');
  }
  const m = id === 'jii' || id === 'oji' ? 0.72 : 0.54;
  if (mood === 'ok') path(`M-.24 ${m - 0.03}Q0 ${m + 0.26} .24 ${m - 0.03}Z`, '#8e2a22');
  else if (mood === 'dark') path(`M-.26 ${m + 0.05}L-.13 ${m - 0.05}L0 ${m + 0.05}L.13 ${m - 0.05}L.26 ${m + 0.05}`, '', 0.08);
  else if (mood === 'thin') path(`M-.16 ${m + 0.02}Q-.05 ${m - 0.06} .02 ${m + 0.02}T.2 ${m}`, '', 0.08);
  else if (mood === 'more') el(0, m + 0.04, 0.14, 0.19, '#8e2a22');
  else path(`M-.14 ${m}Q0 ${m + 0.07} .14 ${m}`, '', 0.08);
  c.restore();
}
