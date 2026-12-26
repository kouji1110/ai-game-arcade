/*
 * ねたふりの人。理由と、ぼろの出し方と、ことば。画面のことは何も知らない。
 * ぼろは偶然ではない: 駅から駅までのたびに、決まった時間に2回出る。本当にねている人は、どれもしない。
 *   eye 目をあけて外を見る ／ feet ころがる旅行かばんから足をよける
 *   reply ほかの人の寝言に返事をする ／ formal ととのいすぎた寝言を言う
 */

/** その日に乗る、ねたふりの人の数。2日めは1人だけで、目か足（見れば分かる） */
export const PRETEND = [0, 1, 1, 2, 2];
/** ぼろを出す時間（駅を出てからの秒）。1人め、2人め */
export const ACT = [[2.2, 6], [3.8, 7]];
export const ACT_LONG = 2.2; // ぼろが見えている長さ
export const REPLY_AFTER = 1.1; // 返事は相手が言ってから
export const SELF = 1.2; // 自分の駅でドアがあいてから起きるまで

export const REPLIES = ['へえ、ほんとに？', 'それで、それで？', 'いや、ないでしょう', 'うちもそうです', 'え、どれです？'];

export const REASONS = [
  { id: 'buchou', kind: 'eye', work: true, why: '同じ車両に部長がいる。朝から仕事の話はしたくない。', caught: 'はっ。……いま、ねてました', out: 'あ、着いた。よくねた' },
  { id: 'eki', kind: 'eye', why: '降りる駅を当てられるのが、はずかしい。', caught: 'ねてます。ほんとうです', out: '……当たりでしたか' },
  { id: 'kutsu', kind: 'feet', why: 'くつがおろしたて。ふまれるわけにはいかない。', caught: 'くつは、ねていません', out: 'くつは無事でした' },
  { id: 'yuzuri', kind: 'feet', not: ['obaa'], why: '席をゆずる声が出なかったので、ねたことにした。', caught: 'どうぞどうぞ。いま起きたので', out: 'あの、席どうぞ。降りますけど' },
  { id: 'karita', kind: 'reply', work: true, why: '向かいの席の同僚に、1000円借りたままでいる。', caught: 'いま、こまかいのがなくて', out: 'あしたには返します' },
  { id: 'tsuzuki', kind: 'reply', why: 'よその寝言がおもしろくて、つづきを待っていた。', caught: 'いいところだったのに', out: 'つづきはあした聞きます' },
  { id: 'rokuon', kind: 'formal', not: ['kid'], why: 'ゆうべの寝言を家で録音された。今日はいい寝言を言う。', caught: 'いまのも録音しましたか', out: '今のはいい寝言でした', lines: ['家族のみなさん、いつもありがとう', '貯金は順調にふえております', '甘いものは、ひかえております'] },
  { id: 'geiko', kind: 'formal', work: true, why: '忘年会の出しものが「ねている人」。いまは練習中。', caught: 'いまの起き方、どうでした？', out: '本番は金曜日です', lines: ['ぐう。ぐう。ぐう。以上です', 'わたしは、ぐっすりねむっております', 'これは寝言です。くりかえします'] },
  { id: 'hayari', kind: 'eye', only: ['kid'], why: 'クラスでねたふりがはやっている。', caught: 'ねてた。ほんとにねてた', out: 'ばれてた？' },
];
export const reasonOf = (id) => REASONS.find((x) => x.id === id);
// work: 勤め人の理由。子どもと学生には、合わない
const fits = (x, id) => (x.only ? x.only.includes(id) : !x.not?.includes(id) && !(x.work && (id === 'kid' || id === 'gaku')));

/** 2日めに出る合図を見たときの、ひとこと */
export const LESSON = {
  eye: 'いま目をあけた。ねたふりだ。起こさなくても降りる。',
  feet: 'いま足をよけた。ねたふりだ。起こさなくても降りる。',
};

/**
 * 5日ぶんの、ねたふりの人をえらぶ係。used で、同じ理由は2回出ない。
 * spare: その日に起こす用のない人（2駅めより先で降りる）。r: 乱数
 */
export function pretenders(r) {
  const used = new Set();
  const mix = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  return (day, spare) => {
    const out = [];
    for (const c of mix(spare)) {
      if (out.length >= PRETEND[day]) break;
      const why = mix(REASONS).find((x) => !used.has(x.id) && fits(x, c.id) && (day !== 1 || x.kind === 'eye' || x.kind === 'feet'));
      if (!why) continue;
      used.add(why.id);
      out.push({ ...c, usual: c.to, pretend: why.id, kind: why.kind, slot: out.length, shown: 0 });
    }
    return out;
  };
}
