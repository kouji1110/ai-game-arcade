/*
 * 「となり町FC」の14人と、5つの試合。
 * run 速さ / stay 体力のもち / pass パス / shoot シュート / guard 取る力 / keep 取られにくさ / energy いま残っている体力（後半15分）
 * still 持ち場をはなれない / lazy 守らない / late ボールをなかなかはなさない（秒）
 */
export const SQUAD = [
  { id: '湯', job: '銭湯の主人', say: 'ゴールの番。手が大きい', gk: true, run: 5, stay: 2, pass: 0.7, shoot: 0.2, guard: 0.6, keep: 0.8, energy: 0.9 },
  { id: '米', job: '米屋', say: '当たりに強い。足はおそい', run: 6, stay: 1.3, pass: 0.55, shoot: 0.35, guard: 0.86, keep: 0.6, energy: 0.6 },
  { id: '畳', job: '畳屋', say: '取るのがうまい。パスは下手', run: 6.8, stay: 1.2, pass: 0.4, shoot: 0.3, guard: 0.82, keep: 0.5, energy: 0.6 },
  { id: '郵', job: '郵便配達', say: 'いくらでも走る', run: 7.8, stay: 4, pass: 0.62, shoot: 0.42, guard: 0.62, keep: 0.6, energy: 0.85 },
  { id: '教', job: '教習所の先生', say: '正確。スピードは出さない', run: 5.8, stay: 1.6, pass: 0.86, shoot: 0.4, guard: 0.62, keep: 0.72, energy: 0.65 },
  { id: '茶', job: '喫茶店の店主', say: 'パスがいちばんうまい', run: 6.6, stay: 1, pass: 0.97, shoot: 0.5, guard: 0.45, keep: 0.8, energy: 0.5 },
  { id: '図', job: '図書館の人', say: '静か。ボールを取られない', run: 7, stay: 1.4, pass: 0.76, shoot: 0.45, guard: 0.6, keep: 1.05, energy: 0.6 },
  { id: '八', job: '八百屋', say: 'なんでも、ふつう', run: 7.2, stay: 1.4, pass: 0.65, shoot: 0.52, guard: 0.62, keep: 0.65, energy: 0.6 },
  { id: '駅', job: '駅員', say: '持ち場を1歩もはなれない', still: true, run: 6.6, stay: 2, pass: 0.72, shoot: 0.4, guard: 0.95, keep: 0.7, energy: 0.7 },
  { id: '酒', job: '酒屋', say: '速い。もう、ばてている', run: 9, stay: 0.7, pass: 0.5, shoot: 0.66, guard: 0.35, keep: 0.62, energy: 0.38 },
  { id: '花', job: '花屋', say: 'シュートがうまい。守らない', lazy: true, run: 7.2, stay: 1.1, pass: 0.62, shoot: 0.95, guard: 0.2, keep: 0.68, energy: 0.6 },
];
export const BENCH = [
  { id: '犬', job: '犬の散歩の人', say: 'いちばん速い。シュートは下手', run: 9.6, stay: 1, pass: 0.5, shoot: 0.4, guard: 0.5, keep: 0.7, energy: 1 },
  { id: '長', job: '校長', say: 'シュートが強い。話もボールも長い', late: 1.6, run: 6, stay: 1.2, pass: 0.7, shoot: 1.05, guard: 0.45, keep: 0.95, energy: 1 },
  { id: '歯', job: '歯医者', say: 'ぜったい抜かせない。攻めない', run: 7.4, stay: 1.5, pass: 0.5, shoot: 0.15, guard: 1.05, keep: 0.5, energy: 1 },
];
export const ALL = [...SQUAD, ...BENCH];
export const who = (id) => ALL.find((p) => p.id === id);
/** 置きかた { 湯: [x, y], … } を、試合に出せる形に */
export const lineup = (board) => Object.entries(board).map(([id, [x, y]]) => ({ ...who(id), x, y }));
const foe = (rows, base = {}) => rows.map(([x, y, o = {}], i) => ({ id: `t${i}`, run: 7.1, stay: 1.5, pass: 0.66, shoot: 0.55, guard: 0.62, keep: 0.66, energy: 0.65, ...(i === 0 ? { gk: true, guard: 0.6, keep: 0.8, run: 5 } : {}), ...base, ...(i === 0 ? { gk: true, run: 5 } : {}), ...o, x, y }));

/** ふだんの形 4-4-2 */
export const USUAL = { 湯: [34, 97], 郵: [10, 74], 米: [26, 78], 畳: [42, 78], 教: [58, 74], 図: [12, 54], 駅: [27, 58], 茶: [42, 56], 八: [57, 54], 酒: [26, 34], 花: [42, 34] };

export const GAMES = [
  {
    id: 'kabe', name: '商店街クラブ', score: [0, 1], aim: 'draw',
    now: '0対1で負けています。残り30分。', did: '守る人をふやした', shape: 'うしろに5人',
    board: { 湯: [34, 97], 郵: [8, 72], 米: [22, 79], 歯: [34, 81], 畳: [46, 79], 教: [60, 72], 図: [16, 56], 駅: [34, 60], 茶: [52, 56], 八: [24, 38], 花: [42, 36] },
    them: foe([[34, 3], [8, 22], [20, 17], [31, 15], [43, 17], [60, 22], [14, 36], [28, 34], [41, 34], [54, 36], [34, 56, { lazy: true, run: 8.4, shoot: 0.75 }]], { guard: 0.66 }),
    style: { direct: 0.09 },
    memo: '前に1人だけ残っている相手が、速い。うしろが4人のままだと、あの人に取られる点がふえます。追いつく前に、もう1点やりたくなかったのです。',
  },
  {
    id: 'hayai', name: '特急便クラブ', score: [1, 0], aim: 'win',
    now: '1対0で勝っています。残り30分。', did: '攻める人をふやした', shape: '前に4人',
    board: { 湯: [34, 97], 郵: [12, 70], 米: [27, 76], 畳: [43, 76], 教: [58, 70], 図: [22, 52], 駅: [36, 58], 長: [44, 38], 花: [30, 34], 八: [58, 36], 酒: [10, 34] },
    them: foe([[34, 3], [8, 24], [24, 19], [44, 19], [60, 24], [20, 42], [34, 38], [48, 42], [8, 56, { run: 9.8, shoot: 0.8, stay: 3, energy: 0.9 }], [34, 60, { shoot: 0.85 }], [58, 56]]),
    style: {}, memo: 'わたしが、まちがえました。人を前に出せば相手は下がると思ったのですが、下がりませんでした。ふだんの形のままのほうが、ましでした。',
  },
  {
    id: 'osu', name: '満員電車FC', score: [0, 0], aim: 'win',
    now: '0対0。相手は全員で前に出てきます。', did: '足のおそい人にかえた', shape: '校長を前に',
    board: { 湯: [34, 97], 郵: [10, 74], 米: [26, 80], 畳: [42, 80], 教: [58, 74], 図: [14, 58], 駅: [28, 62], 茶: [42, 60], 八: [56, 58], 長: [28, 42], 花: [42, 42] },
    them: foe([[34, 3], [10, 42], [25, 38], [42, 38], [58, 42], [16, 56], [34, 54], [52, 56], [18, 72], [34, 74], [50, 72]], { run: 6.9, guard: 0.68, energy: 0.6 }),
    style: { press: 44, two: 26 }, memo: '校長は足がおそいけれど、ボールを取られません。相手が大ぜいで取りに来る日は、速い人より、取られない人だと思いました。',
  },
  {
    id: 'hitori', name: '市役所通りSC', score: [0, 0], aim: 'draw', out: '長', men: 10,
    now: '0対0。校長が、審判への話が長くて退場。10人です。', did: 'そのまま、ふだんの形', shape: '前に2人のこした',
    board: { 湯: [34, 97], 郵: [10, 74], 米: [26, 78], 畳: [42, 78], 教: [58, 74], 図: [14, 54], 駅: [34, 58], 八: [54, 54], 酒: [26, 34], 花: [42, 34] },
    them: foe([[34, 3], [8, 26], [24, 20], [44, 20], [60, 26], [12, 48], [27, 42], [41, 42], [56, 48], [26, 66], [42, 66]], { shoot: 0.7, energy: 0.7 }),
    style: {}, memo: '1人へって、みんなあわてていました。形まで変えたら、もっとあわてると思いました。もっといい形があったのは、あとで分かりました。',
  },
  {
    id: 'ore', name: '俺FC', score: [0, 0], aim: 'win', mirror: 'kabe',
    now: '0対0。相手の監督は、第1試合のあなたです。', did: 'いつもの形で、なにもしない', shape: 'ふだんの4-4-2',
    board: USUAL, them: [], style: {}, memo: '相手は、あなたの考えた形です。弱い所をいちばん知っているのは、あなたです。だから、なにもしないで待っていました。',
  },
];

/** 相手が、前のあなた。上下をひっくりかえして、同じ14人の写しをならべる */
export const mirror = (board) => lineup(board).map((p) => ({ ...p, id: `m${p.id}`, x: 68 - p.x, y: 100 - p.y }));
export const good = (game, r) => (game.aim === 'win' ? r.win : r.win + r.draw);
export const setup = (game, board, foes = game.them) => ({ me: lineup(board), them: foes, score: game.score, style: game.style });
