/**
 * 「わたしが寝る」: 見た夢の順番から、寝ているあいだに何をされたかを当てる。
 * 夢の決まりは logic.js のまま。答えは、同じ夢がその順番で出るものなら、どれでも正しい。
 */
import { ALL, FREE, SMELLS, TOOLS, begin, touch } from './logic.js';

/** way: 家族がしたこと / tools: えらべる物（少ない夜は、覚える夜） */
export const MINE = [
  { way: ['musubi', 'neko', 'mado'], tools: ['musubi', 'neko', 'mado'], say: '目をつぶっていて、見えたのは夢だけ。だれが何をした？' },
  { way: ['surume', 'neko', 'neko'], tools: ['musubi', 'surume', 'neko', 'yutanpo'], say: '重い物がどくと、体はしばらく軽くなります。' },
  { way: ['mikan', 'mizu', 'mado', 'mizu'], tools: ['mikan', 'neko', 'mado', 'yutanpo', 'mizu'], say: '夢が変わらなくても、何かされています。' },
  { way: ['neko', 'neko', 'kutsu', 'yutanpo'], tools: ALL, say: 'においがしないうちは真っ暗。それでも、2回さわられました。' },
  { way: ['surume', 'neko', 'yutanpo', 'neko', 'senko'], tools: ALL, say: 'その場で分からない所は、あとの夢を見ると分かります。' },
  { way: ['musubi', 'mizu', 'yutanpo', 'senko', 'neko', 'mizu'], tools: ALL, say: '今夜は6回もさわられました。' },
  { way: ['kutsu', 'mizu', 'mado', 'neko', 'surume', 'neko', 'mikan'], tools: ALL, say: 'よく起きなかったと思います。' },
  { way: ['musubi', 'neko', 'mado', 'surume', 'neko', 'kutsu', 'mado', 'yutanpo'], tools: ALL, say: '最後の夜。やけに、いい夢ばかり見ます。', last: true },
  { way: ['kutsu', 'mizu', 'mado', 'neko', 'negaeri', 'neko'], tools: ['surume', 'kutsu', 'mikan', 'neko', 'mado', 'yutanpo', 'mizu', 'negaeri'], say: '寝がえりをうつと、ねこが落ちて、手も水から出ます。今夜は1回だけ、うちました。' },
];
/** 自分でうった寝がえり。だれかがさわったのではないので、家族の物（ALL）には入れない */
export const SELF = 'negaeri';
export const NAME = { ...Object.fromEntries(ALL.map((t) => [t, TOOLS[t].name])), [SELF]: '寝がえり' };
export const toolsFor = (way) => (way.includes(SELF) ? MINE.at(-1).tools : ALL);
/** 「6回さわられました」。自分の寝がえりも1回に数える夜は、言い方をかえる */
export const times = (way) => (way.includes(SELF) ? `${way.length}回、何かが起き` : `${way.length}回さわられ`);
const KEYS = [...ALL, SELF];
export const TRIES = 3;
export const MOST = 8;
export const LEAST = 3;

const bed = (tools = KEYS) => begin({ ...FREE, tools });
/** さわった順番 → 1回ごとの体のようす。同じにおいをもう1度出すことはできないので、そこは null */
export function run(way) {
  let s = bed();
  return way.map((t) => {
    const n = touch(s, t);
    if (n === s) return null;
    s = n;
    return n;
  });
}
export const dreams = (way) => run(way).map((s) => s?.dream ?? null);
/** 答えをたしかめる。はじめてちがう夢になる所（at）と、その答えで見る夢（got）。合っていれば null */
export function check(guess, seen) {
  const mine = dreams(guess);
  const at = seen.findIndex((d, i) => mine[i] !== d);
  return at < 0 ? null : { at, got: mine[at] ?? null };
}
/** その夢の順番になる、さわり方ぜんぶ */
export function ways(seen, tools = ALL) {
  let line = [[bed(tools), []]];
  for (const d of seen) {
    const next = [];
    for (const [s, w] of line)
      for (const t of tools) {
        const n = touch(s, t);
        if (n !== s && n.dream === d) next.push([n, [...w, t]]);
      }
    line = next;
  }
  return line.map(([, w]) => w);
}
/** 毎回ちがう夜。答えが1つで、とちゅうでは決まらない所がある */
export function another(random = Math.random) {
  for (;;) {
    const n = 5 + Math.floor(random() * 4);
    const way = [];
    let s = bed();
    while (way.length < n) {
      const from = way.length ? ALL : SMELLS;
      const t = from[Math.floor(random() * from.length)];
      const b = touch(s, t);
      if (b === s) continue;
      s = b;
      way.push(t);
    }
    const seen = dreams(way);
    if (new Set(seen).size < n - 2 || !seen.some((d, i) => i && d === seen[i - 1])) continue;
    if (ways(seen).length === 1) return way;
  }
}
/** リンクには、物の番号だけが入る（ページが受けとるのは4字から。3回の夜は、頭に0） */
export const code = (way) => way.map((t) => (KEYS.indexOf(t) + 1).toString(16)).join('').padStart(4, '0');
export function decode(link) {
  const text = link.replace(/^0/, '');
  if (!/^[1-9a]+$/.test(text) || text.length < LEAST || text.length > MOST) return null;
  const way = [...text].map((c) => KEYS[parseInt(c, 16) - 1]);
  return run(way).includes(null) ? null : way;
}
/** 物が置かれたか、どけられたか */
export const DID = { neko: ['のった', 'どいた'], mado: ['あけた', 'しめた'], yutanpo: ['入れた', '出した'], mizu: ['つけた', 'ふいた'] };
/** i 回めの前に、置いたままの物（まだ答えていない所は null） */
export const lying = (way, i) => {
  let on = [];
  for (const t of way.slice(0, i)) {
    if (t === SELF) on = on.filter((x) => x !== 'neko' && x !== 'mizu');
    else if (t in DID) on = on.includes(t) ? on.filter((x) => x !== t) : [...on, t];
  }
  return on;
};
export const isOn = (way, i) => !lying(way, i).includes(way[i]);

/** もう置いてある物のボタンは、どけるほうの言葉になる */
export const OFF = { neko: 'ねこが<wbr>どく', mado: 'まどを<wbr>しめる', yutanpo: 'ゆたんぽ<wbr>を出す', mizu: '手をふく' };

/** 朝の白状。[だれ, 1回め, 2回め]。物をどけた人は、べつの人のことがある */
const SAID = {
  musubi: ['haha', '夜食よ、わたしの。見せに来ただけ。', '2つめ。見せに来ただけ。'],
  surume: ['chichi', '一杯やってたら、つまみを落とした。鼻の前に。', 'また落とした。'],
  kutsu: ['imouto', 'どっちの くつしたが くさいか、しらべてた！', 'もういちど しらべた！　やっぱり くさい！'],
  mikan: ['jii', 'むいてならべたら、1つ余っての。', 'もう1つ余っての。'],
  negaeri: ['me', '……これは、わたしだ。ねこには悪いことをした。', 'また、わたしだ。'],
  senko: ['kame', '夏に火をつけました。いま、ついたところです。', '去年の夏の分も、いまつきました。'],
};
const PUT = {
  neko: ['neko', '（あたたかそうだったので）', '（まだあたたかかったので）'],
  mado: ['chichi', 'いびきで窓がふるえてた。だから、あけた。', 'また、ふるえてたんだ。'],
  yutanpo: ['haha', '足がはみ出てたから。', 'まだ、はみ出てたから。'],
  mizu: ['imouto', 'みずに てを いれると おねしょ するって、ほんとかなと おもって。', 'さっきは しなかったから。'],
};
const TAKEN = {
  neko: ['neko', '（あきたので）', '（またあきたので）'],
  mado: ['haha', '寒いじゃないの。しめたわよ。', 'だれなの、何度もあけるのは。'],
  yutanpo: ['jii', 'わしのじゃ。返してもろうた。', 'わしのじゃと言うとる。'],
  mizu: ['haha', 'ふいておいたわよ。何してるの、あの子は。', 'もう、洗面器はかくしました。'],
};
/** 1回ごとの、だれが・何と言うか */
export function confess(way) {
  const times = {};
  return way.map((t, i) => {
    const on = isOn(way, i);
    const k = `${t}${on}`;
    times[k] = (times[k] ?? 0) + 1;
    const [who, ...lines] = t in SAID ? SAID[t] : (on ? PUT : TAKEN)[t];
    return { tool: t, on, who, line: lines[Math.min(times[k], 2) - 1] };
  });
}
/** 夢の決まり。いつでも見られる */
export const WHY = [
  ['musubi', '鼻の前の物が、夢に出る物の形になる'],
  ['neko', '重い → 大きくなる'],
  ['neko', 'どくと軽くなる → 空をとぶ（どいたときと、その次の1回だけ）'],
  ['mado', '寒い → 雪や氷'],
  ['yutanpo', 'あたたかい → 夏'],
  ['mizu', '手がぬれる → 海や風呂'],
];
