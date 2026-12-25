/* 画面に出る言葉。数字は、上の大きな数字（のこり秒）と同じ数え方で言う。 */
import { SPEED, TOTAL } from './logic.js';
const left = (t) => TOTAL - t;

/** くずれたとき、頭の横に出る声 */
export const CRY = { sleep: 'ぐう', face: 'べー', phone: 'ブブッ', chat: 'それでね', cat: 'すたすた', baby: 'だあ', hat: 'あっ', sun: 'わあ', yawn: 'ふわあ', warau: 'わはは' };

/** 1度とったあと、その人の頭の上に出る短い札 */
export function tagOf(p) {
  if (p.kind === 'phone') return `${p.pings.map(left).join('と')}で鳴る`;
  if (p.kind === 'hat') return `${p.gusts.map(left).join('と')}で風がふく`;
  if (p.kind === 'warau') return `笑うと${p.hold}秒`;
  if (p.hold) return `${p.hold}秒もつ`;
  return '';
}
/** 押すと出る、もう少しくわしい1行 */
export function noteOf(p) {
  const w = p.who;
  switch (p.kind) {
    case 'sleep': return `${w}は起こしても${p.hold}秒でまた寝る`;
    case 'face': return `${w}は言われても${p.hold}秒でまたやる`;
    case 'phone': return `${w}の電話は数字が${p.pings.map(left).join('と')}のときに鳴る`;
    case 'chat': return `おしゃべりは止めても${p.hold}秒でまた始まる。間に立てばもう話せない`;
    case 'cat': return `ねこはつれもどしても${p.hold}秒でまた歩く`;
    case 'baby': return `赤ちゃんはつれもどしても${p.hold}秒でまた来る`;
    case 'hat': return `風がふくのは数字が${p.gusts.map(left).join('と')}のとき`;
    case 'sun': return `${w}は呼んでも${p.hold}秒でまた日の出を見る`;
    case 'yawn': return p.at ? `${w}のあくびは近くの人にうつる。止めても${p.hold}秒でまた出る` : `${w}は人のあくびがうつる。止めたら${p.hold}秒はうつらない`;
    case 'warau': return `${w}はそばを走ると${p.hold}秒笑う。押しても直らない`;
    case 'dog': return '犬はあなたの足もとへ来る';
    default: return `${w}は、だいじょうぶ`;
  }
}
/** 写真の下: うまくいかなかった1人のわけ */
export function reason(g) {
  const s = g.shot;
  if (!s.cam) return `カメラがかたむいた。始まるのは数字が${left(g.st.tilt.at)}のとき。カメラを押すと、直しにもどる。`;
  if (!s.me) {
    const d = Math.hypot(g.you.x - g.st.me.x, g.you.z - g.st.me.z);
    return `わたしが間に合わなかった。あと${Math.max(0.1, d / SPEED).toFixed(1)}秒早く、自分の場所へ。`;
  }
  const bad = s.people.find((p) => !p.ok);
  if (!bad) return '';
  const q = g.all[bad.i];
  if (bad.why === 'hidden') return `${q.p.who}が${bad.by === 'me' ? 'わたし' : g.all[bad.by].p.who}にかくれた。`;
  if (bad.why === 'warau') return `${noteOf(q.p)}。早めに通りすぎるか、はなれて走る。`;
  if (q.fixedAt >= 0 && q.p.hold) return `${noteOf(q.p)}。直すのをあと${(q.badAt >= 0 && q.badAt < TOTAL ? TOTAL - q.badAt : 0).toFixed(1)}秒おそく。`;
  if (q.kind === 'dog') return `犬はあなたが止まった所へ来る。もう少し早く、自分の場所へ。`;
  return `${noteOf(q.p)}。`;
}
const WHAT = { sleep: '寝た', face: '変な顔', phone: '電話を見た', chat: 'しゃべっていた', cat: 'いない', baby: '来てしまった', hat: 'ぼうしをなくした', dog: '間に合わない', sun: 'うしろ向き', yawn: 'あくび', warau: '大笑い', hidden: 'かくれた' };
/** 写真の名前 */
export function titleOf(g, fail) {
  const s = g.shot;
  if (s.full) return '全員、ちゃんと写った';
  if (fail) return fail;
  if (!s.cam) return 'かたむいた記念写真';
  const bad = s.people.filter((p) => !p.ok);
  if (!s.me && !bad.length) return 'わたしだけまだ';
  if (bad.length === 2 && bad.every((p) => p.why === 'chat')) return 'おしゃべりの最中';
  if (bad.length > 2) return `ちゃんとしているのは${s.ok}人`;
  return bad.map((p) => { const w = g.all[p.i].p.who; return p.why === 'face' ? `${w}の${WHAT.face}` : `${w}、${WHAT[p.why]}`; })[0];
}
/** 次へ行ける写真になったときの1行。11の場所の、あとの話 */
export const AFTER = {
  genkan: 'じいちゃんは写真を見て「寝ているほうがよく写る」と言う。弟は10秒だまったので、熱をはかられた。',
  engawa: 'ねこの分だけ写真を焼きました。ねこはその上にすわっている。',
  eki: '電車は、4本行ってしまった。おばさんたちは、まだ「それでね」の先を言っていない。',
  kouen: 'お父さんのぼうしは、そのあと木にのぼった。お父さんものぼった。',
  umi: '犬が砂をはらった。全員、もう1度砂だらけになった。',
  gakkou: '先生が出席をとりはじめた。30年ぶりなのに、社長がまた遅刻あつかいになった。',
  kekkon: '花むこの変な顔のほうが大きく引きのばされて、居間にかけてある。',
  hinode: '日の出の写真は、1枚もない。全員がカメラを見ているから。',
  ima: '写真を見た人が、つぎつぎにあくびをした。しんせき11軒までうつったそうだ。',
  homu: 'おじさんは帰りの列車の中でも思い出して笑った。理由は、本人にもわからない。',
  hashi: '鐘が鳴って、全員がそっちを見た。撮るのは、いましかなかった。',
};
