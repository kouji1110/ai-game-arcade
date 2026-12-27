/* 停電した大みそかの台所。who: 来た人（draw.js の顔）、say: たのみ、ok: できたとき、早い・遅いは共通の言葉
   best は solve() の答え（tests/sanpun-hakarenai.test.ts が確かめる） */
const cup = (min = 3, name = 'カップめん') => ({ name, min, kind: 'cup', put: 'お湯を入れる', take: 'ふたをあける' });
const pot = (name, min, more = {}) => ({ name, min, kind: 'pot', put: '火にかける', take: '火を止める', ...more });

export const LEVELS = [
  { who: 'jii', glasses: [4, 7], dishes: [pot('お茶', 4, { kind: 'tea', put: 'お湯を入れる', take: 'つぐ' })], best: 4,
    say: '停電だ。時計もスマホも止まった。だが、わしには旅のみやげの砂時計がある。お茶を4分たのむ。', ok: 'うまい。な、買っといてよかったろう。' },
  { who: 'itoko', glasses: [4, 7], dishes: [cup()], best: 7,
    say: 'カップめん食べたい。3分ね。……え、3分の砂時計はないの？', ok: '3分だ！ なんではかれたの。' },
  { who: 'chichi', glasses: [5, 7], dishes: [pot('ゆでたまご', 9, { hot: true })], best: 9,
    say: 'たまご、もう火にかけちゃった。9分でたのむ。いまから、9分。', ok: 'ちょうどいい。黄身がまん中にないのは、おれのせいだ。' },
  { who: 'haha', glasses: [5, 8], dishes: [pot('半熟たまご', 6)], best: 11,
    say: 'お父さんのは固いから、わたしは6分の半熟で。', ok: 'そう、これこれ。お父さんには見せないでおくわ。' },
  { who: 'imouto', glasses: [4, 7], together: true, dishes: [cup(), pot('うどん', 7)], best: 7,
    say: 'わたしカップめん、お兄ちゃんうどん。いっしょに「いただきます」したい！', ok: 'いただきます！ ……お兄ちゃん、ひと口ちょうだい。' },
  { who: 'jii', glasses: [[4, 7]], dishes: [pot('煮しめ', 15)], best: 15,
    say: 'これは夫婦砂時計。くっついとるから、返すと2つとも返る。さて、煮しめを15分、あたためてくれ。', ok: '夫婦というのは、こういうものだ。……なんだ、その顔は。' },
  { who: 'chichi', glasses: [[5, 8]], dishes: [pot('黒豆', 11)], best: 16,
    say: '黒豆を11分、あたためてくれ。つまみ食いで減ったのは、停電のせいにしよう。', ok: 'よし、つやつやだ。暗くて見えないけど。' },
  { who: 'baa', glasses: [4, 7], together: true, dishes: [pot('年越しそば', 6), pot('つゆ', 10)], best: 10,
    say: 'そばを6分、つゆを10分。同時にあがらないと、そばがのびるよ。', ok: 'はい、上手。来年も停電だと助かるね。' },
  { who: 'imouto', glasses: [5, 8, 0], quiz: true, cases: [[6], [7]], dishes: [], best: 3,
    say: 'シールがはがれたのが出てきた。6分か7分なんだけど、じいちゃんは「忘れた」って。くもってて、砂の量は見えないの。', ok: 'すごい、書いとくね。じいちゃん、またはがすから。' },
  { who: 'neko', glasses: [5, 8], dishes: [pot('ねこのミルク', 1)], best: 16,
    say: 'にゃ。（ミルクを1分だけあたためてほしい。ねこ舌なので）', ok: 'にゃ。（16分待った。1分のために）' },
  { who: 'itoko', glasses: [[4, 9], 5], dishes: [pot('ぞうに', 7, { hot: true })], best: 7,
    say: 'ぞうにをフライングで火にかけちゃった。もちがとけるまで、あと7分！', ok: 'のびる！ 年が明ける前に、もう正月の味。' },
  { who: 'baa', glasses: [5, 7], together: true, dishes: [cup(2, '早ゆでめん'), pot('天ぷら', 6), pot('おかゆ', 11)], best: 11,
    say: 'みんなの夜食だよ。早ゆでめん2分、天ぷら6分、おかゆ11分。3つ、いっしょにね。', ok: '3つそろった。あんた、うちの時計になりなさい。' },
  { who: 'minna', glasses: [4, 7], dishes: [{ name: '年明け', min: 13, kind: 'radio', hot: true, take: 'あけましておめでとう！' }], best: 13,
    say: '電池の切れかけたラジオが「11時47分です」と言ってだまりました。あと13分で、年が明けます。', ok: '' },
];
/** 砂時計のみやげ話。分ごとに、色と、台の形 */
export const FROM = {
  4: '亀の湯温泉', 5: 'とうふ岬', 7: '霧ヶ沼', 8: '鬼の昼寝岩', 9: '下り坂神社', 11: 'さいはて灯台', 0: '？',
};

/** 「もう1品」: 種の数から、毎回ちがう注文を作る。waits が 3〜5 のものだけ
    again = 「もう1品」のあとの「もう1品」。そのときだけ、3回に1回くらい、2品をいっしょに出す注文になる */
export const EXTRA = [['なべのしめ', 'pot'], ['ゆでたまご', 'pot'], ['おでん', 'pot'], ['おしるこ', 'pot'], ['紅茶', 'tea'], ['カップめん', 'cup'], ['甘酒', 'pot'], ['かぼちゃ', 'pot']];
const SETS = [[4, 7], [5, 7], [5, 8], [4, 9], [4, 11], [7, 11], [5, 11], [[4, 7]], [[5, 8]], [[4, 7], 5], [[4, 9], 5]];
export function extra(seed, solve, again = false) {
  let a = (seed * 2654435761) >>> 0;
  const r = (n) => {
    a = (Math.imul(a ^ (a >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return (a >>> 8) % n;
  };
  const two = again && r(3) === 0;
  const order = (hot) => {
    const [name, kind] = EXTRA[r(EXTRA.length)];
    const min = 1 + r(15);
    return kind === 'cup' ? cup(min) : pot(name, min, { ...(kind === 'tea' ? { kind, put: 'お湯を入れる', take: 'つぐ' } : {}), hot: hot && r(4) === 0 });
  };
  for (;;) {
    const glasses = SETS[r(SETS.length)];
    const dishes = two ? [order(false), order(false)] : [order(true)];
    const [d, e] = dishes;
    if (dishes.some((x) => glasses.flat().includes(x.min))) continue;
    if (e && (e.name === d.name || e.min === d.min)) continue;
    const lv = { who: ['jii', 'itoko', 'chichi', 'haha', 'imouto', 'baa'][r(6)], glasses, dishes, extra: true, ...(e && { together: true }) };
    const ans = solve(lv, undefined, 24);
    if (!ans || ans.waits < 3 || ans.waits > 5) continue;
    return { ...lv, best: ans.time, say: d.hot ? `${d.name}、もう火にかけてあるんだ。いまから${d.min}分で。` : e ? `${d.name}を${d.min}分、${e.name}を${e.min}分。2つ、いっしょにね。` : `ねむれない。${d.name}を${d.min}分でたのむ。`, ok: 'ありがとう。もう1品、いける？' };
  }
}
