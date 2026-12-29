/* じいちゃんの戸だなの、シールのはがれた砂時計の箱。glasses の 0 がはがれた砂時計、cases が何分でありうるか。
   best は plan() の答え: どう分かれても1つに決まる、いちばん少ない待つ回数（tests/sanpun-hakarenai.test.ts が確かめる）
   3分は、どこにも出てこない（さいごに出てくる冗談なので） */
const only = (...a) => a.map((x) => [x].flat());
export const BOXES = [
  { who: 'imouto', glasses: [5, 0], cases: only(4, 6), best: 1, say: 'また、はがれてる！ これは4分か6分なんだって。両方いっしょに返したら分かる？', ok: 'なるほどね。先に落ちるか、あとに落ちるか。' },
  { who: 'jii', glasses: [9, 0], cases: only(4, 5), best: 2, say: 'これは4分か5分だ。9分のとくらべても、どっちも先に落ちるがな。', ok: '2回つづけて返すと、差が出るわけだ。' },
  { who: 'itoko', glasses: [0, 0, 0], cases: only([4, 5, 8], [4, 5, 9]), best: 2, say: '3つともはがれてる。左が4分で、まん中が5分。右は8分か9分だって。', ok: 'シールなしで、はかれた！' },
  { who: 'haha', glasses: [4, 7, 0], cases: only(5, 6), best: 3, say: '5分か6分のどっちかよ。たまごの固さがちがうから、大事なの。', ok: 'じゃあ、これはお父さん用ね。' },
  { who: 'imouto', glasses: [4, 7, 0], cases: only(2, 5, 6, 8, 9, 10), best: 3, say: 'これは、だれも覚えてない。2分か、5分か、6分か、8分か、9分か、10分！', ok: '6つから1つに決まった。シール、書いとくね。' },
  { who: 'baa', glasses: [5, 0, 0], cases: only([4, 6], [4, 7], [6, 7]), best: 3, say: '2つはがれたよ。4分、6分、7分のうちのどれかふたつ。小さいほうが左だって。', ok: 'あんた、目がいいねえ。目は関係ないか。' },
  { who: 'jii', glasses: [[4, 7], 0], cases: only(8, 9, 10), best: 4, say: '夫婦砂時計ではかってみろ。返すと2つとも返る。こいつは8分か9分か10分だ。', ok: 'わしは10年かかっても、分からんかった。' },
  { who: 'chichi', glasses: [5, 8, 0], cases: only(2, 4, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16), best: 4, say: '2分から16分のどれかで、5分と8分ではない。3分でもない。あったら、こんな苦労はしてない。', ok: '12通りあったのに、もう1つか。' },
  { who: 'baa', glasses: [8, [0, 0]], cases: only([4, 5], [4, 6], [5, 6]), best: 5, say: '夫婦のほうの、シールがはがれたよ。4分、5分、6分のうちのふたつで、左が小さいほう。', ok: 'つれあいのことは、くらべてみないと分からないもんだよ。' },
  { who: 'jii', glasses: [5, 0], cases: only(6, 7), best: 6, say: 'さいごの1つだ。6分か7分。くらべるのは、この5分の1つだけ。', ok: '全部わかったか。……もう、はがさん。' },
  { who: 'baa', glasses: [0, 0], cases: only([4, 5], [5, 7], [6, 7]), best: 8, say: '奥にもう2つあったよ。4分と5分か、5分と7分か、6分と7分。小さいほうが左。くらべる時計は、もうないよ。', ok: 'くらべる時計がなくても、ふたりでくらべれば分かるんだねえ。' },
];
const SETS = [[4, 7, 0], [5, 8, 0], [4, 9, 0], [7, 11, 0], [[4, 7], 0], [[5, 8], 0], [5, 0], [8, 0]];
/** くらべる時計のない箱に出てくる分。小さいほうが左 */
const BARE = [2, 4, 5, 6, 7, 8, 9, 10].flatMap((a, i, all) => all.slice(i + 1).map((b) => [a, b]));
/** 「もう1箱」: 種の数から、毎回ちがう組。待つ回数が 3〜5 で決まるものだけ
    again = 「もう1箱」のあとの「もう1箱」。そのときだけ、3回に1回くらい、2つともはがれた箱になる（こちらは待つ回数が 4〜7） */
export function another(seed, plan, again = false) {
  let a = (seed * 2654435761) >>> 0;
  const r = (n) => {
    a = (Math.imul(a ^ (a >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return (a >>> 8) % n;
  };
  if (again && r(3) === 0) for (;;) {
    const [from, cases] = [[...BARE], []];
    while (cases.length < 3) cases.push(...from.splice(r(from.length), 1));
    cases.sort(([a, b], [c, d]) => a - c || b - d);
    const q = { glasses: [0, 0], cases };
    const p = plan(q, undefined, 7);
    if (!p || p.n < 4) continue;
    return { ...q, who: ['jii', 'baa'][r(2)], best: p.n, say: `2つともはがれてた。${cases.map(([x, y]) => `${x}分と${y}分`).join('か、')}。小さいほうが左。くらべる時計は、なし。`, ok: 'ふたりでくらべて、ふたりとも分かった。' };
  }
  for (;;) {
    const glasses = SETS[r(SETS.length)];
    const known = glasses.flat();
    const can = [2, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((x) => !known.includes(x));
    const n = 2 + r(4);
    while (can.length > n) can.splice(r(can.length), 1);
    const q = { glasses, cases: only(...can) };
    const p = plan(q, undefined, 5);
    if (!p || p.n < 3) continue;
    return { ...q, who: ['jii', 'itoko', 'chichi', 'haha', 'imouto', 'baa'][r(6)], best: p.n, say: `まだ出てきた。これは、${can.map((x) => `${x}分`).join('か')}。`, ok: 'よし、もう1つ。' };
  }
}
