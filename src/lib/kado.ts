/**
 * 「この返事、冷たく見えない？」の判定。
 * 送る前の文を、読む相手（だれが・どんな気分で読むか）ごとに見て、
 * きつく読まれやすい言い方に印を付ける。言い方の決まりを並べただけの、目安の道具。
 */

export type Reader = 'friend' | 'boss' | 'busy' | 'down';

export const READERS: Record<Reader, { label: string; hint: string }> = {
  friend: { label: '友だち・家族', hint: 'ふだんの相手' },
  boss: { label: '職場の目上の人', hint: '上司・取引先' },
  busy: { label: 'いそがしい人', hint: '手がはなせない' },
  down: { label: '落ちこんでいる人', hint: '元気がない' },
};

/** 0: 気にならない 1: 少し気になる 2: 気になる 3: かなり気になる */
type Weights = Record<Reader, 0 | 1 | 2 | 3>;

interface Rule {
  id: string;
  re: RegExp;
  /** なぜきつく読めるか（ふつうの言葉で一文）。 */
  note: string;
  /** かわりの言い方。 */
  fix: string;
  /** 読んだ人の心の声。 */
  voice: string;
  w: Weights;
}

const RULES: Rule[] = [
  {
    id: 'short-maru',
    re: /^[^\n。！？!?]{1,7}。(?=[ \t　]*$)/gm,
    note: '短い返事の終わりに「。」があると、怒っているように読まれることがあります。',
    fix: '「。」をとるか、「了解です！」「わかった、ありがとう」のように一言足す',
    voice: '……怒ってる？',
    w: { friend: 2, boss: 0, busy: 0, down: 3 },
  },
  {
    id: 'nande',
    re: /(?:なんで|なぜ|何で)(?=[^。\n]{0,30}[？?])/g,
    note: '「なんで」で始まる質問は、理由を聞くより、責めているように読まれがちです。',
    fix: '「何かあった？」「〜だったのは、どうしてか聞いてもいい？」',
    voice: '責められてる……',
    w: { friend: 2, boss: 3, busy: 2, down: 3 },
  },
  {
    id: 'futsu',
    re: /普通は|ふつうは|常識的に|常識で|当たり前|あたりまえ/g,
    note: '「ふつうは」「常識」は、相手がふつうでないと言っているように聞こえます。',
    fix: '「わたしは〜だと思っていた」と、自分の考えとして言う',
    voice: 'わたしがおかしいってこと？',
    w: { friend: 2, boss: 3, busy: 2, down: 3 },
  },
  {
    id: 'maenimo',
    re: /前にも言った|前にも言いました|前も言った|何度も言|なんども言|言ったよね|言いましたよね/g,
    note: '前に言ったことを持ち出すと、話の中身より「怒られている」が先に届きます。',
    fix: '「念のため、もう一度書いておくね」',
    voice: 'また怒られた……',
    w: { friend: 2, boss: 3, busy: 3, down: 3 },
  },
  {
    id: 'demo',
    re: /^(?:でも|だけど|けど|いや|いや、)(?=[、,，\s]|[^\n]{2})/gm,
    note: '文の頭が「でも」「いや」だと、まず打ち消されたように感じます。',
    fix: '「なるほど。そのうえで〜」「たしかに。ひとつだけ〜」',
    voice: 'まず否定か……',
    w: { friend: 1, boss: 2, busy: 1, down: 3 },
  },
  {
    id: 'betsuni',
    re: /別に|べつに/g,
    note: '「別に」は、気にしていないつもりでも、そっけなく読まれます。',
    fix: '「大丈夫だよ」「気にしないで」',
    voice: '冷たい……',
    w: { friend: 2, boss: 1, busy: 1, down: 3 },
  },
  {
    id: 'toriaezu',
    re: /とりあえず/g,
    note: '「とりあえず」は、間に合わせ・投げやりに聞こえることがあります。',
    fix: '「まず」「先に」',
    voice: 'てきとうだなあ',
    w: { friend: 0, boss: 2, busy: 1, down: 1 },
  },
  {
    id: 'hayaku',
    re: /早く|はやく|至急|すぐに|今すぐ|いますぐ|大至急/g,
    note: '急がせる言葉は、相手の都合を考えていないように読まれます。',
    fix: '「○時までにもらえると助かります」と、いつまでかを書く',
    voice: 'こっちにも都合が……',
    w: { friend: 1, boss: 2, busy: 3, down: 2 },
  },
  {
    id: 'kudasai',
    re: /してください。[^\n]*してください。/g,
    note: '「〜してください。」が続くと、たのみごとが命令の列に見えます。',
    fix: '「〜してもらえますか？」「〜してもらえると助かります」をまぜる',
    voice: '命令されてる……',
    w: { friend: 2, boss: 2, busy: 2, down: 2 },
  },
  {
    id: 'kimetsuke',
    re: /でしょ[。？?！!]?$|じゃん[。？?！!]?$|でしょ。|じゃん。/gm,
    note: '「〜でしょ」「〜じゃん」は、決めつけているように聞こえます。',
    fix: '「〜だよね？」「〜かな」',
    voice: '決めつけないでよ',
    w: { friend: 1, boss: 3, busy: 1, down: 2 },
  },
  {
    id: 'ryokai',
    re: /了解(?:です|しました)?|りょ(?:う)?(?=[。！!\s]|$)/gm,
    note: '「了解です」は、目上の人には軽く聞こえると感じる人がいます。',
    fix: '「承知しました」「かしこまりました」',
    voice: '軽いな……',
    w: { friend: 0, boss: 2, busy: 0, down: 0 },
  },
  {
    id: 'naruhodo',
    re: /なるほど(?:です|ですね)?/g,
    note: '「なるほど」は、目上の人には「評価している」ように聞こえることがあります。',
    fix: '「よく分かりました」「勉強になります」',
    voice: '上から？',
    w: { friend: 0, boss: 2, busy: 0, down: 1 },
  },
  {
    id: 'gokuro',
    re: /ご苦労(?:さま|様)/g,
    note: '「ご苦労さま」は、目上の人から下の人に言う言葉だと受け取る人が多いです。',
    fix: '「お疲れさまです」',
    voice: '……え、上から？',
    w: { friend: 0, boss: 3, busy: 1, down: 0 },
  },
  {
    id: 'ganbatte',
    re: /頑張って|がんばって|頑張れ|がんばれ/g,
    note: '元気がないときの「がんばって」は、「もっとやれ」に聞こえることがあります。',
    fix: '「無理しないでね」「いつでも話きくよ」',
    voice: 'もう頑張ってるのに',
    w: { friend: 0, boss: 0, busy: 1, down: 3 },
  },
  {
    id: 'ha',
    re: /(?:^|[\s。、])(?:は[？?]+|はぁ[？?]*|は？)/gm,
    note: '「は？」は、文字だけだとかなり強く読まれます。',
    fix: '「え、どういうこと？」',
    voice: 'こわい',
    w: { friend: 2, boss: 3, busy: 2, down: 3 },
  },
  {
    id: 'iikedo',
    re: /いいけど|いいですけど|別にいいけど|まあいいや|もういい/g,
    note: '「いいけど」「もういい」は、しぶしぶ・あきらめに聞こえます。',
    fix: '「いいよ！」「大丈夫、そうしよう」',
    voice: '本当はいやなんだ……',
    w: { friend: 2, boss: 2, busy: 1, down: 3 },
  },
];

export interface Hit {
  id: string;
  start: number;
  end: number;
  text: string;
  note: string;
  fix: string;
  voice: string;
  /** 1〜3。読む相手で変わる。 */
  level: 1 | 2 | 3;
}

export interface WholeNote {
  id: string;
  note: string;
  fix: string;
  voice: string;
  level: 1 | 2 | 3;
}

export interface Reading {
  hits: Hit[];
  whole: WholeNote[];
  /** 0: やわらかい 1: ふつう 2: 少しきつい 3: きつく読めるかも */
  overall: 0 | 1 | 2 | 3;
  label: string;
}

const LABELS = ['やわらかく読めます', 'ふつうに読めます', '少しきつく読めるかも', 'きつく読まれそうです'] as const;

/** 文全体を見る決まり（いそがしい人あての長さ・質問の数、落ちこんでいる人あての短すぎる返事）。 */
function wholeNotes(text: string, reader: Reader): WholeNote[] {
  const out: WholeNote[] = [];
  const len = [...text.replace(/\s/g, '')].length;
  const questions = (text.match(/[？?]/g) ?? []).length;
  if (reader === 'busy' && len > 160) {
    out.push({
      id: 'long',
      note: `${len}字あります。いそがしい人は、最初の2行で用件が分からないと、あとで読むことにしがちです。`,
      fix: '用件を1行目に書き、くわしいことはその下へ',
      voice: 'あとで読もう……',
      level: len > 300 ? 3 : 2,
    });
  }
  if ((reader === 'busy' || reader === 'boss') && questions >= 3) {
    out.push({
      id: 'questions',
      note: `質問が${questions}つあります。全部に答えるのは手間なので、返事がおそくなりがちです。`,
      fix: '「はい／いいえ」で答えられる形にまとめる、または番号をふる',
      voice: 'どれから答えれば……',
      level: questions >= 5 ? 3 : 2,
    });
  }
  if (reader === 'down' && len > 0 && len <= 4 && !/[！!♪〜]/.test(text)) {
    out.push({
      id: 'tooshort',
      note: '元気がない人には、とても短い返事は「話を切られた」ように感じられます。',
      fix: '一言でいいので、気持ちを足す（「そっか、教えてくれてありがとう」）',
      voice: 'それだけ……？',
      level: 2,
    });
  }
  return out;
}

/** text を reader が読んだときに気になりそうな所を返す。 */
export function readAs(text: string, reader: Reader): Reading {
  const found: Hit[] = [];
  for (const r of RULES) {
    const level = r.w[reader];
    if (level === 0) continue;
    r.re.lastIndex = 0;
    for (const m of text.matchAll(r.re)) {
      if (!m[0]) continue;
      // 先頭の区切り（空白や「。」）は印に含めない
      const lead = m[0].match(/^[\s。、]+/)?.[0].length ?? 0;
      const start = (m.index ?? 0) + lead;
      found.push({
        id: r.id,
        start,
        end: (m.index ?? 0) + m[0].length,
        text: m[0].slice(lead),
        note: r.note,
        fix: r.fix,
        voice: r.voice,
        level,
      });
    }
  }
  // 重なったら、気になる度合いの高いほう（同じなら先のもの・長いもの）を残す
  found.sort((a, b) => b.level - a.level || a.start - b.start || b.end - b.start - (a.end - a.start));
  const hits: Hit[] = [];
  for (const h of found) {
    if (hits.some((k) => h.start < k.end && k.start < h.end)) continue;
    hits.push(h);
  }
  hits.sort((a, b) => a.start - b.start);
  const whole = wholeNotes(text, reader);
  const levels = [...hits.map((h) => h.level), ...whole.map((w) => w.level)];
  const score = levels.reduce((s, l) => s + l, 0);
  const max = levels.length ? Math.max(...levels) : 0;
  let overall: Reading['overall'];
  if (text.trim() === '') overall = 1;
  else if (levels.length === 0) overall = /ありがとう|うれしい|助かり|助かる|よかった|おつかれ|お疲れ/.test(text) ? 0 : 1;
  else if (max >= 3 || score >= 6) overall = 3;
  else if (max >= 2 || score >= 3) overall = 2;
  else overall = 1;
  return { hits, whole, overall, label: LABELS[overall] };
}

/** 4人の読み手それぞれの全体の印象（くらべる表に使う）。 */
export function readAll(text: string): Record<Reader, Reading> {
  return {
    friend: readAs(text, 'friend'),
    boss: readAs(text, 'boss'),
    busy: readAs(text, 'busy'),
    down: readAs(text, 'down'),
  };
}
