// 降水確率: 放送を聞く町の10人。1人ずつ「何%と聞いたら傘を持つか」が決まっている（10%の人から100%の人まで）。
// だから、70%と言えば10人のうち7人が傘を持って出る。%が、そのまま人の数になる。
// 絵は顔のない切り紙。人は、頭にのせた物と体の形で見分ける。

const SKIN = ['#e9b98a', '#f0cda6', '#c98d62', '#dba679'];

/** at: この%から傘を持つ。wet: その10%下を言って降った朝。vain: ちょうどこの%を言って降らなかった朝。 */
export const PEOPLE = [
  {
    at: 10,
    name: '本屋さん',
    wet: ['「0%と言ったよね」と、本屋さん。本が波うっています。', '「0%を信じて、本を外に並べたのに」と、本屋さん。'],
    vain: ['「10%でも持ちます。本がぬれるので」と、本屋さん。', '「降らないほうの90%でしたか」と、本屋さん。'],
    art: `<path d="M8 50V32q0-7 10-7t10 7v18z" fill="#e8574a"/><circle cx="18" cy="19" r="6.500" fill="${SKIN[1]}"/><path d="M11 18q0-7 7-7t7 7z" fill="#3b2a24"/><path d="M12 35h12v9H12z" fill="#fff"/><path d="M18 35v9" stroke="#e8574a" stroke-width="1.500"/>`,
  },
  {
    at: 20,
    name: '着物の先生',
    wet: ['「10%なら、と思ったんです」と、着物の先生。そでをしぼっています。', '「足袋の替えが、もうありません」と、着物の先生。'],
    vain: ['「日がさにしました」と、着物の先生。', '「20%なら持ちますよ、着物ですから」と、着物の先生。'],
    art: `<path d="M11 50 9 30q2-5 9-5t9 5l-2 20z" fill="#b9a4e6"/><path d="M4 31l7-4v13q-6 1-7-2zM32 31l-7-4v13q6 1 7-2z" fill="#a48bdc"/><path d="M10 35h16v5H10z" fill="#f3d987"/><path d="M14 25l4 6 4-6z" fill="#fff"/><circle cx="18" cy="19" r="6" fill="${SKIN[0]}"/><path d="M12 19q0-7 6-7t6 7q-3-3-6-3t-6 3z" fill="#1c1c28"/><circle cx="18" cy="11" r="3.600" fill="#1c1c28"/>`,
  },
  {
    at: 30,
    name: 'パン屋さん',
    wet: ['「20%を信じて、焼きたてを運んだのに」と、パン屋さん。', '「パンがぜんぶ、フレンチトーストになった」と、パン屋さん。'],
    vain: ['「30%だから、いちおうね」と、パン屋さん。', '「傘とパンで、両手がふさがった」と、パン屋さん。'],
    art: `<path d="M7 50V33q0-8 11-8t11 8v17z" fill="#f7f4ea"/><path d="M12 33h12v17H12z" fill="#7fb6d8"/><circle cx="18" cy="20" r="6.500" fill="${SKIN[2]}"/><path d="M12 17h12v-4q3-2 1-5t-5-2q-2-2-4 0-4-1-5 2t1 5z" fill="#fff"/>`,
  },
  {
    at: 40,
    name: '犬の散歩の人',
    wet: ['「30%なら行けると、犬が言うので」と、犬の散歩の人。', '「犬は喜んでいます」と、犬の散歩の人。'],
    vain: ['「傘を見て、犬がにげました」と、犬の散歩の人。', '「40%だから持ったら、犬がくわえて帰りました」と、犬の散歩の人。'],
    art: `<path d="M6 50V34q0-8 8-8t8 8v16z" fill="#4fae7b"/><circle cx="14" cy="20" r="6" fill="${SKIN[3]}"/><path d="M7 19q1-7 7-7t7 5l4 1v2H8z" fill="#f08a3c"/><path d="M20 37l7 5" stroke="#fff" stroke-width="1.200"/><path d="M25 50v-7l1-4 2 2h3l3-1-1 4v6h-2v-3h-4v3z" fill="#fff"/>`,
  },
  {
    at: 50,
    name: '駅の人',
    wet: ['「40%って、持つの、持たないの」と、駅の人。', '「制服の替えは、来週とどきます」と、駅の人。'],
    vain: ['「50%だから持ちました」と、駅の人。駅の忘れものは、傘が5本。', '「半分だけ開いて持っていました」と、駅の人。'],
    art: `<path d="M8 50V32q0-7 10-7t10 7v18z" fill="#3c66c9"/><path d="M18 27v23" stroke="#1b2f6d" stroke-width="1.500"/><circle cx="15" cy="34" r="1.200" fill="#f3d987"/><circle cx="15" cy="39" r="1.200" fill="#f3d987"/><circle cx="18" cy="20" r="6.200" fill="${SKIN[0]}"/><path d="M9.500 18h17l-1.500-3v-4H11v4z" fill="#27489c"/><path d="M11 13.500h14v2H11z" fill="#e8574a"/>`,
  },
  {
    at: 60,
    name: '小学生',
    wet: ['「50%って、半分ぬれるってこと？」と、小学生。', '「ランドセルを頭にのせて走った」と、小学生。'],
    vain: ['「傘で、石をけりながら帰った」と、小学生。', '「傘をさして、かげふみした」と、小学生。'],
    art: `<path d="M22 32h7v13h-7z" fill="#d23c3c"/><path d="M11 50V37q0-6 7-6t7 6v13z" fill="#ffd34d"/><circle cx="18" cy="26" r="6" fill="${SKIN[1]}"/><path d="M8.500 25h19l-3-2.500q0-6-6.500-6t-6.500 6z" fill="#ffe27a"/>`,
  },
  {
    at: 70,
    name: '郵便屋さん',
    wet: ['「60%は、まだ大丈夫なほうかと」と、郵便屋さん。', '「年賀状の、あて名がにじんだ」と、郵便屋さん。'],
    vain: ['「傘、一日じゅう持って歩いたよ」と、郵便屋さん。', '「70%だから、手紙に傘をさしてたよ」と、郵便屋さん。'],
    art: `<path d="M9 50V32q0-7 9-7t9 7v18z" fill="#2f8f8a"/><path d="M10 28l16 12" stroke="#f7f4ea" stroke-width="1.600"/><path d="M20 38h12v9H20z" fill="#e8574a"/><path d="M20 38l6 4 6-4" fill="none" stroke="#fff" stroke-width="1.300"/><circle cx="18" cy="19" r="6.200" fill="${SKIN[2]}"/><path d="M11 18q0-7 7-7t7 7z" fill="#fff"/><path d="M10 17h16v2H10z" fill="#e8574a"/>`,
  },
  {
    at: 80,
    name: '高校生',
    wet: ['「傘、持つのはずかしいんで」と、高校生。70%でも持ちません。', '「前髪が、終わりました」と、高校生。'],
    vain: ['「80%って言うから、はずかしいのをがまんしたのに」と、高校生。', '「傘、学校に置いてきました」と、高校生。'],
    art: `<path d="M10 50 12 31q1-6 6-6t6 6l2 19h-6v-9h-4v9z" fill="#23294a"/><path d="M12 31q1-6 6-6t6 6v9H12z" fill="#dfe6f5"/><path d="M18 26l-1.500 10 1.500 2 1.500-2z" fill="#e8574a"/><circle cx="18" cy="18" r="5.800" fill="${SKIN[1]}"/><path d="M11 20q-2-11 8-10 7 0 6 10l-3-4-3 1-3-2z" fill="#6b4226"/>`,
  },
  {
    at: 90,
    name: '松じい',
    wet: ['「80%くらいで傘を持つやつがあるか」と、松じい。ずぶぬれです。', '「これは雨じゃない。しぶきじゃ」と、松じい。'],
    vain: ['「わしまで持ったのに」と、松じい。', '「90%と聞いたら、ひざまで信じた」と、松じい。'],
    art: `<path d="M8 50q-1-16 3-20 5-5 11 0 4 6 4 20z" fill="#8a6a4a"/><path d="M12 32l5 6 5-7" fill="none" stroke="#f3d987" stroke-width="2"/><path d="M29 36v14" stroke="#d8b98a" stroke-width="1.800"/><circle cx="16" cy="23" r="6.200" fill="${SKIN[3]}"/><path d="M9.500 22q-1 4 1 6M22.500 22q1 4-1 6" stroke="#fff" stroke-width="2.600"/><path d="M12 27q4 6 8 0-4-2-8 0z" fill="#fff"/>`,
  },
  {
    at: 100,
    name: 'カメの部長',
    wet: ['「90%でしたから」と、カメの部長。ぬれても平気そうです。', '「上司の傘は、100%からです」と、カメの部長。'],
    vain: ['「100%と聞いたので」と、カメの部長。甲羅の上に、傘。', '「はじめて傘を買いました」と、カメの部長。'],
    art: `<path d="M5 48q0-15 13-15t13 15z" fill="#4d8f4a"/><path d="M11 47l3-9h8l3 9M14 38l-3-3M22 38l3-3" fill="none" stroke="#2f6433" stroke-width="1.600"/><path d="M4 47h28v3H4z" fill="#a9c86a"/><path d="M14 36q-1-10 4-12 5 2 4 12z" fill="#a9c86a"/><circle cx="18" cy="24" r="5.500" fill="#a9c86a"/><path d="M18 30l-1.500 5 1.500 2 1.500-2z" fill="#e8574a"/>`,
  },
];

/** 放送が2日続けて外れると、当たるまで放送を信じない人。そのあいだは、何%でも傘を持つ。 */
export const DOUBTER = PEOPLE.find((x) => x.name === '松じい');
/** 言った側と反対の天気。50%は、当たりでも外れでもない。 */
const missed = (p, rained) => (rained ? p < 50 : p > 50);
/** ここまでの放送のあと、松じいは疑っているか。 */
export function doubts(ps, days) {
  let run = 0;
  ps.forEach((p, i) => {
    if (p !== 50) run = missed(p, days[i].rained) ? run + 1 : 0;
  });
  return run >= 2;
}

export const carries = (person, p, doubt = false) => p >= person.at || (doubt && person === DOUBTER);
export const umbrellas = (p, doubt = false) => PEOPLE.filter((x) => carries(x, p, doubt)).length;

/** その朝にひとこと言う人。いつも、傘を持つか持たないかの境めにいた人（10%ちがえば、反対だった）。 */
export function speaker(p, rained) {
  return PEOPLE.find((x) => x.at === (rained ? p + 10 : p)) ?? null;
}
/** 松じいの気持ちが変わった朝の言葉。was: 夕方に疑っていたか、is: 朝の答えのあと。変わらなければ空。 */
export function turnOf(was, is) {
  if (was === is) return '';
  return is ? '「2日続けて外れたな。もう信じん。当たるまで、毎日傘を持つ」と、松じい。' : '「当たったな。よし、また信じる」と、松じい。';
}
/** nth: この回で、同じ人が同じことを言うのが何度めか（0から）。 */
export function voiceOf(p, rained, nth = 0, doubt = false) {
  const s = speaker(p, rained);
  if (doubt && rained && s === DOUBTER) return '「信じないで持ってきて、正解じゃった」と、松じい。';
  if (!s) return rained ? '10人とも傘の中です。カメの部長まで、さしています。' : 'だれも傘を持たず、だれもぬれませんでした。';
  const list = rained ? s.wet : s.vain;
  return list[nth % list.length];
}

/** 1回分の町の人: 1人ずつ、ぬれた朝と、いらない傘を持った朝の数。 */
export function tally(ps, days) {
  return PEOPLE.map((x) => {
    const r = { name: x.name, wet: 0, vain: 0 };
    ps.forEach((p, i) => {
      const has = carries(x, p, doubts(ps.slice(0, i), days));
      if (days[i].rained && !has) r.wet++;
      if (!days[i].rained && has) r.vain++;
    });
    return r;
  });
}
/** その数を、ふつうの言葉で。 */
export function tallyWord(list) {
  const sum = (k) => list.reduce((a, x) => a + x[k], 0);
  const [wet, vain] = [sum('wet'), sum('vain')];
  if (!wet && !vain) return 'だれもぬれず、いらない傘を持った人もいませんでした。';
  return [wet ? `ぬれた人は、あわせて${wet}人。` : 'ぬれた人はいません。', vain ? `いらなかった傘は${vain}本。` : 'いらなかった傘はありません。'].join('');
}

const FOLDED = '<g class="folded"><path d="M31 25q-2.500 8-.800 17h1.600q1.700-9-.8-17z" fill="#f3d987"/><path d="M31 42v4M31 25v-3" stroke="#fff" stroke-width="1.300"/></g>';
const OPEN = '<g class="open"><path d="M18 1v10" stroke="#fff" stroke-width="1.400"/><path d="M1 14Q2 2 18 2t17 12q-2.800-2.500-5.700 0-2.800-2.500-5.600 0-2.900-2.500-5.700 0-2.800-2.500-5.700 0-2.800-2.500-5.600 0-2.900-2.500-5.700 0z" fill="#f3d987"/><path d="M12.300 14Q13 5 18 2q5 3 5.700 12-2.800-2.500-5.700 0-2.800-2.500-5.700 0z" fill="#fdeeb4"/></g>';
const DROPS = '<g class="drops"><path d="M7 21l-2 4M30 20l2 4M12 9l-1.500 4M25 9l1.500 4M18 5v4" stroke="#cfe0ff" stroke-width="1.800" stroke-linecap="round"/><ellipse cx="18" cy="49.500" rx="16" ry="2.200" fill="#7f9ff0"/></g>';

/** 1人の絵（36×52）。 */
export const personSvg = (i) => `<g class="body">${PEOPLE[i].art}</g>`;

/** 10人の列（360×52）。姿は data-on（傘を持つ）と、親の data-sky で変わる。 */
export function crowdSvg() {
  return `<svg class="crowd" viewBox="0 0 360 52" aria-hidden="true">${PEOPLE.map((_, i) => `<g transform="translate(${i * 36} 1)"><g class="who">${personSvg(i)}${DROPS}${FOLDED}${OPEN}</g></g>`).join('')}</svg>`;
}
