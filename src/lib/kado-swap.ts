/**
 * 「この返事、冷たく見えない？」の言いかえ。押すと、その所だけが書きかわる。
 * 直した文がそのまま送れる形になるものだけを出す（○時のような、あとで埋める所は作らない）。
 * うまく続かない文には何も出さず、考えかた（kado.ts の fix）だけを見せる。
 */
import { readAs, type Hit, type Reader, type Reading } from './kado';

export interface Swap {
  /** 文の中の印の番号（1から）。 */
  no: number;
  /** ボタンの言葉。 */
  label: string;
  start: number;
  end: number;
  put: string;
}

interface Ctx {
  /** 印の付いた言葉。 */
  hit: string;
  /** 印のある1文（終わりの記号はふくまない）と、その中での印の前・後ろ。 */
  sentence: string;
  before: string;
  after: string;
  /** 文の終わりの記号（なければ空）。 */
  mark: string;
  polite: boolean;
  /** 文ぜんたい。 */
  text: string;
}
/** part: 印の所だけ、whole: 1文をまるごと（終わりの記号も）、label を書かなければ put がボタンになる。 */
type Made = { part?: string; whole?: string; label?: string; eat?: RegExp } | null;
type Maker = (c: Ctx) => Made[];

const whole = (...lines: string[]): Made[] => lines.map((w) => ({ whole: w }));
const drop = (word: string, part = ''): Made => ({ part, eat: /^[、,，\s]*/, label: `「${word}」を消す` });

/** 「〜て」で終わるたのみごとを、やわらかく言う。 */
const ask = (te: string, polite: boolean): string[] =>
  polite ? [`${te}いただけますか。`, `${te}いただけると助かります。`] : [`${te}もらえる？`, `${te}もらえると助かる。`];

/** 命令の形を「〜て」にそろえる（やっといて → やっておいて、しろ → して）。 */
const toTe = (s: string): string =>
  s
    .replace(/[。！!]+$/, '')
    .replace(/といて$/, 'ておいて')
    .replace(/(?:しろ|せよ|しなさい)$/, 'して')
    .replace(/やれ$/, 'やって')
    .replace(/来い$/, '来て');

const MAKERS: Record<string, Maker> = {
  'short-maru': (c) => {
    const { sentence, polite } = c;
    // 「。」のほかにも、そっけなく読める所があれば、そちらを直す
    const as =
      [
        ['betsuni', /^(?:別に|べつに)/],
        ['mouii', /^もういい$/],
        ['iikedo', /いいけど$/],
        ['iidesu', /^(?:いいです|結構です|けっこうです|いらない|いりません)$/],
        ['hayaku', /(?:早く|今すぐ|すぐに).*て$/],
        ['doudemo', /どうでもいい|めんど|面倒|だるい/],
        ['aloof', /^(?:ふーん|へー|そうですか|あっそ)$/],
        ['osoi', /遅い|おそい/],
        ['meirei', /^(?!.*(?:加減|早く|すぐ)).*(?:して|って|しろ|やれ)$/],
        ['muri', /^(?:無理(?:です|だ)?|.*(?:でき|行け|手伝え|出られ)(?:ない|ません)(?:です)?)$/],
      ] as const;
    for (const [id, re] of as) {
      if (!re.test(sentence)) continue;
      const hit = sentence.match(/別に|べつに|早く|今すぐ|すぐに|無理|遅い|おそい/)?.[0] ?? sentence;
      const at = sentence.indexOf(hit);
      const made = MAKERS[id]!({ ...c, hit, before: sentence.slice(0, at), after: sentence.slice(at + hit.length) }).filter((m) => m?.whole);
      if (made.length) return made;
    }
    if (/^(?:わかった|分かった|了解|りょうかい|はい|うん|いいよ|OK|おけ|おっけー)$/i.test(sentence))
      return polite ? whole('承知しました。ありがとうございます。') : whole('わかった、ありがとう！', sentence);
    if (/^了解(?:です|しました)$/.test(sentence)) return whole(`${sentence}。ありがとうございます。`);
    if (/^(?:そっか|そうか|そうなんだ)$/.test(sentence)) return whole('そっか、話してくれてありがとう。', sentence);
    return polite ? [] : whole(sentence);
  },
  nande: ({ sentence, before, after, polite }) => {
    if (!after) return whole(polite ? '何か事情がありましたか？' : '何かあったの？');
    if (/な(?:い|かった)|遅|おそ|忘れ/.test(after)) return whole(polite ? '何か事情がありましたか？' : '何かあった？');
    if (before) return [];
    const rest = sentence.replace(/^(?:なんで|なぜ|何で)[、,]?/, '');
    return whole(polite ? `差しつかえなければ教えてください。どうして${rest}？` : `よかったら教えて。どうして${rest}？`);
  },
  futsu: ({ hit }) => (/^(?:普通|ふつう)は?$/.test(hit) ? [drop(hit)] : []),
  maenimo: ({ hit, before, after, polite }) => {
    if (/^(?:前にも言|前も言|何度も言|なんども言|さっき)/.test(hit)) {
      const tail = after.match(/^(?:た|ました|まし|って|って(?:い)?る|って(?:い)?ます|り|い)*(?:が|けど|けれど|のですが|んですけど|んだけど)[、,]?/)?.[0];
      if (tail) return [{ part: polite ? '念のためもう一度お伝えすると、' : '念のためもう一回言うと、', eat: new RegExp(`^${tail}`) }];
    }
    return before.length <= 8 ? whole(polite ? '念のため、あらためてお伝えします。' : '念のため、もう一回書いておくね。') : [];
  },
  demo: ({ hit, polite }) => [
    { part: polite ? 'ありがとうございます。そのうえで、' : 'わかるよ。ただ、', eat: /^[、,，\s]*/ },
    drop(hit),
  ],
  betsuni: ({ sentence, before, polite }) => {
    if (!before && /^(?:別に|べつに)(?:$|いい|大丈夫|平気|構|かま|気にし)/.test(sentence))
      return polite ? whole('問題ありません。', 'お気になさらないでください。') : whole('大丈夫だよ。', '気にしないで。');
    return /[ずなくぬいん]/.test(sentence) ? [] : [drop('別に')];
  },
  toriaezu: ({ hit }) => [drop(hit)],
  ichiou: () => [drop('一応')],
  hayaku: ({ sentence, before, polite }) => {
    const m = sentence.match(/(?:早く|はやく|大至急|至急|今すぐ|いますぐ|すぐに|早めに)[、,]?(.*?て)(?:くださいね?|くれる?|ね|よ|ほしい(?:です)?)?$/);
    if (m && !/[てで]もら|いただ/.test(m[1])) {
      if (/^(?:次|つぎ|今度|こんど)(?:は|から|から?は)、?$/.test(before))
        return whole(`${before.replace(/、$/, '')}、もう少し前に${ask(m[1], polite)[1]}`);
      if (!before) return whole(`${polite ? '急がせてしまい申し訳ありませんが、' : '急がせてごめん、'}${ask(m[1], polite)[1]}`);
      return [];
    }
    if (/お願い(?:します|いたします|ね)?$/.test(sentence) && !before)
      return whole(polite ? '急がせてしまい申し訳ありませんが、お願いできると助かります。' : '急がせてごめん、お願いできると助かる。');
    return [];
  },
  saisoku: ({ sentence, polite }) => {
    if (/^進捗/.test(sentence)) return whole(polite ? 'お手すきのときに、進み具合を教えていただけますか。' : '手があいたら、どこまで進んだか教えてもらえる？');
    const m = sentence.match(/^(.{0,14}?)(?:は|が|って|、)?(?:まだ(?:です|でしょう)?か?|どうなって(?:いますか|ますか|いるでしょうか|るの|る)|いつ(?:に|頃に|ごろに)?(?:なりますか|なるの|なる))$/);
    if (!m || /[てで]$|まだ/.test(m[1])) return [];
    const x = m[1];
    return polite
      ? whole(`${x ? `${x}は、` : ''}いつごろになりそうでしょうか。急がせてしまっていたら、すみません。`)
      : whole(`${x ? `${x}って、` : ''}いつごろになりそう？ 急がせてたら、ごめんね。`);
  },
  hitsuyou: ({ sentence, polite }) => {
    const end = polite ? '助かります。難しければ、ご相談させてください。' : '助かる。むずかしかったら言ってね。';
    let m = sentence.match(/^(.*?)(?:が|は)?(?:必要|必須)です$/);
    if (m && m[1]) {
      if (/(?:確認|対応|修正|連絡|返信|提出|参加|記入)$/.test(m[1])) return whole(`${m[1]}${polite ? 'していただける' : 'してもらえる'}と${end}`);
      return whole(`${m[1]}${/[にで]$/.test(m[1]) ? '' : 'が'}あると${end}`);
    }
    m = sentence.match(/^(.*?)ないと困(?:ります|る|るんだ|るんです)$/);
    if (m && /(?:が|に|^)$/.test(m[1])) return whole(`${m[1]}あると${end}`);
    m = sentence.match(/^(.*(?:今日中|本日中|明日中)に)お願い(?:します|いたします|ね)?$/);
    if (m) return whole(`${m[1]}お願いできると${end}`);
    m = sentence.match(/^(.*(?:今日中|本日中|明日中)に.*て)(?:ください|ほしい(?:です)?|欲しい(?:です)?)$/);
    if (m) return whole(`${m[1]}${polite ? 'いただける' : 'もらえる'}と${end}`);
    return [];
  },
  muri: ({ sentence, before, hit, mark, polite, text }) => {
    if (/[てが]$|ので|から|って|よね/.test(sentence) || /？|\?/.test(mark)) return [];
    const said = /ごめん|すみません|申し訳/.test(text);
    // 「無理。」だけでは、あやまっても突き放して見えるので、言葉も替える
    const core = /^無理/.test(hit) && !before ? (polite ? '今回は難しそうです' : '今回はむずかしそう') : /^無理/.test(hit) ? `${before}${polite ? '難しそうです' : 'むずかしそう'}` : sentence;
    const sorry = said ? '' : polite ? '申し訳ありません、' : 'ごめん、';
    // ほかの日の話がもう書いてあれば、「また次の機会に」は食いちがう
    const other = /来週|来月|今度|なら|別の日|ほかの日|他の日|明日|あした|あさって|明後日/.test(text.replace(sentence, ''));
    const again = other || /間に合わ/.test(hit) ? '' : polite ? 'また次の機会に、お声がけいただけるとうれしいです。' : 'また声をかけてくれると、うれしいな。';
    return whole(`${sorry}${core}。${again}`);
  },
  iidesu: ({ sentence, before, hit, polite }) => {
    const x = before.match(/^(.{1,12})は、?$/)?.[1];
    const need = /いら|いり/.test(hit);
    if (x && need) return whole(polite ? `${x}は、なくても大丈夫です。ありがとうございます。` : `${x}は、なくても大丈夫。ありがとう！`);
    if (before) return [];
    const no = polite ? 'ありがとうございます。今回は見送らせてください。' : 'ありがとう、今回は大丈夫！';
    if (need || /結構|けっこう/.test(sentence)) return whole(no);
    return whole(no, polite ? 'はい、それでお願いします。' : 'うん、それでお願い！');
  },
  kiitenai: ({ sentence, polite }) => {
    const x = sentence.match(/^(.{1,14}?)(?:なんて|って|は|を|なんか)、?(?=聞|伺|知)/)?.[1]?.replace(/、?(?:私|わたし|僕|ぼく|俺|おれ)$/, '');
    return polite
      ? whole(`${x ? `${x}は、` : ''}私のほうで見落としていたかもしれません。あらためて教えていただけますか。`)
      : whole(`ごめん、${x ? `${x}は` : ''}見落としてたかも。もう一回教えてくれる？`);
  },
  naoshite: ({ hit, after, polite }) => {
    if (/直して|修正して/.test(hit)) {
      const tail = after.match(/^(?:い|です|んです|んだけど)*/)?.[0] ?? '';
      if (after.length !== tail.length) return [];
      const te = /^直/.test(hit) ? '直して' : '修正して';
      return [{ part: polite ? `${te}いただけると助かります` : `${te}もらえると助かる`, eat: new RegExp(`^${tail}`) }];
    }
    if (!(polite ? /^(?:よ|が、?.*)?$/ : /^(?:よ|けど、?.*)?$/).test(after)) return [];
    const eat = /^よ/;
    if (/^(?:間違|違|ちが)/.test(hit)) return [{ part: polite ? '少し違うかもしれません' : 'ちょっと違うかも', eat }];
    return [{ part: polite ? '難しいかもしれません' : 'むずかしいかも', eat }];
  },
  meirei: ({ sentence, polite }) => (/加減/.test(sentence) ? [] : whole(...ask(toTe(sentence), polite))),
  chanto: ({ hit, after }) => {
    const word = hit.match(/ちゃんと|しっかり|まともに/)?.[0];
    if (!word || (hit === word && /^(?:した|して(?:い)?な|し$|$)/.test(after))) return [];
    return [drop(word, hit.replace(word, ''))];
  },
  soreguraii: ({ hit, polite }) =>
    /調べ|考え|やっ/.test(hit)
      ? whole(polite ? '分からない所があれば、お知らせください。' : '分からなかったら、一緒にやろう。')
      : whole(polite ? '困っている所があれば、教えてください。' : 'どこで困ってるか、教えて？'),
  douiu: ({ polite }) =>
    whole(polite ? '理解が追いついておらず、恐れ入りますが、もう少し教えていただけますか。' : 'ごめん、ちょっと分からなかった。もう少し教えて？'),
  doudemo: ({ polite }) =>
    whole(polite ? 'いまは手が回らないため、後日あらためてご相談させてください。' : '今日はちょっと疲れてて、また今度考えさせて。'),
  dakara: ({ hit, polite }) =>
    /言った|申し上げ/.test(hit)
      ? whole(polite ? '念のため、あらためてご説明します。' : 'そっか、大変だったね。')
      : [{ part: '', label: `「${hit.replace(/[、,]$/, '')}」を消す` }],
  beki: ({ before, after, polite }) => {
    if (!/[うくすつぬふむるぐぶ]$/.test(before) || after.length > 5) return [];
    const v = before.replace(/(?<=[^っ])す$/, (s, i: number) => (/[話直出渡返貸試消写押示探残]$/.test(before.slice(0, i)) ? s : 'する'));
    return whole(polite ? `${v}のはいかがでしょうか。` : `${v}のはどう？`);
  },
  youha: ({ hit, polite }) => [{ part: polite ? '私の理解では、' : 'わたしの理解だと、', eat: /^[、,\s]*/ }, drop(hit)],
  osoi: ({ hit, polite }) =>
    /遅れないで/.test(hit)
      ? whole(polite ? '時間どおりにお願いできると助かります。' : '時間どおりだと助かる。')
      : whole(polite ? '見通しだけでも、教えていただけると助かります。' : '何かあった？ 落ち着いたら教えてね。'),
  kimetsuke: ({ sentence, polite }) => {
    if (/でしょ$/.test(sentence)) return whole(polite ? `${sentence}うか。` : `${sentence.replace(/でしょ$/, '')}かな？`);
    if (/[たいるう]じゃん$/.test(sentence)) return whole(sentence.replace(/じゃん$/, polite ? 'と思うのですが、いかがでしょうか。' : 'と思うんだけど、どう？'));
    return [];
  },
  ryokai: () => [{ part: '承知しました' }, { part: 'かしこまりました' }],
  naruhodo: ({ before, polite }) => (before ? [] : [{ part: polite ? 'ありがとうございます。よく分かりました' : 'そうだったんだね', eat: /^ね/ }]),
  gokuro: ({ after, polite }) => [{ part: polite ? (/^(?:です|でした)/.test(after) ? 'お疲れさま' : 'お疲れさまです') : 'おつかれさま' }],
  ganbatte: ({ after, polite, hit }) => {
    if (!/^(?:ね|よ|くださ(?:い|いね))?$/.test(after) && !/れ$/.test(hit)) return [];
    return polite ? whole('どうか、ご無理なさらないでください。') : whole('無理しないでね。', 'いつでも話、聞くよ。');
  },
  minna: ({ polite }) => (polite ? whole('それは大変でしたね。') : whole('それは、しんどかったね。', 'つらかったね。')),
  aloof: ({ polite }) => whole(polite ? 'そうでしたか。教えていただき、ありがとうございます。' : 'そうなんだ！ それで、どうなったの？'),
  ha: ({ polite }) => whole(polite ? '恐れ入ります、もう少し詳しく伺えますか。' : 'え、ごめん、もう一回教えて？'),
  mouii: ({ polite }) => whole(polite ? '少し時間をください。あらためてご相談します。' : 'ちょっと落ち着いてから、また話すね。'),
  iikedo: ({ after, before, polite }) =>
    after || before.length > 4 ? [] : polite ? whole('承知しました。それで進めましょう。') : whole('いいよ！', '大丈夫、そうしよう！'),
};

const STOP = /[。！!？?\n]/;

function around(text: string, h: Hit, polite: boolean): { c: Ctx; from: number; to: number } {
  // 印の終わりに「。」が入っている決まりもあるので、文の終わりは印の中の言葉のうしろから探す
  const word = h.text.replace(/[。！!？?\s]+$/, '');
  const wordEnd = h.start + word.length;
  let from = h.start;
  while (from > 0 && !STOP.test(text[from - 1]!)) from--;
  while (from < h.start && /[\s　]/.test(text[from]!)) from++;
  let end = wordEnd;
  while (end < text.length && !STOP.test(text[end]!)) end++;
  let to = end;
  while (to < text.length && /[。！!？?]/.test(text[to]!)) to++;
  return {
    c: { hit: word, sentence: text.slice(from, end), before: text.slice(from, h.start), after: text.slice(wordEnd, end), mark: text.slice(end, to), polite, text },
    from,
    to,
  };
}

/** reading の印ごとに、押せば書きかわる言いかえを作る。 */
export function swapsFor(text: string, reader: Reader, reading: Reading): Swap[] {
  // 友だちあてでも、です・ますで書いている文は、その調子のまま直す
  const polite = reader === 'coworker' || reader === 'boss' || reader === 'busy' || /です|ます|ません|でした|ました|ください/.test(text);
  const now = weight(reading);
  const out: Swap[] = [];
  reading.hits.forEach((h, i) => {
    const no = i + 1;
    if (h.id === 'kigou') {
      out.push({ no, label: `「${h.text[0]}」を1つにする`, start: h.start, end: h.end, put: h.text[0] === '?' || h.text[0] === '？' ? '？' : '！' });
      return;
    }
    if (h.id === 'kudasai') {
      let k = 0;
      const put = h.text.replace(/してください。/g, () => (k++ ? (polite ? 'していただけると助かります。' : 'してもらえると助かる。') : polite ? 'していただけますか。' : 'してもらえる？'));
      out.push({ no, label: `${put.match(/(?:して(?:いただけますか。|もらえる？))/)![0]}`, start: h.start, end: h.end, put });
      return;
    }
    const { c, from, to } = around(text, h, polite);
    for (const made of MAKERS[h.id]?.(c) ?? []) {
      if (!made) continue;
      if (made.whole !== undefined) {
        const space = made.whole && to < text.length && /[^。！!？?\s]$/.test(made.whole) && text[to] !== '\n' ? '。' : '';
        out.push({ no, label: made.label ?? made.whole, start: from, end: to, put: made.whole + space });
      } else {
        const start = h.start;
        const wordEnd = start + c.hit.length;
        const end = wordEnd + (made.eat ? (c.after.match(made.eat)?.[0].length ?? 0) : 0);
        out.push({ no, label: made.label ?? made.part!.replace(/、$/, ''), start, end, put: made.part! });
      }
    }
  });
  reading.whole.forEach((w, i) => {
    const no = reading.hits.length + i + 1;
    if (w.id === 'nocushion') {
      const only = reading.hits.length > 0 && reading.hits.every((h) => h.id === 'muri');
      const put = only ? (polite ? '申し訳ありません。' : 'ごめんね。') : polite ? 'お忙しいところすみません。' : 'いそがしいところ、ごめんね。';
      out.push({ no, label: `頭に「${put.replace(/。$/, '')}」`, start: 0, end: 0, put });
    }
    if (w.id === 'tooshort') {
      const end = text.trimEnd().length;
      const start = text.slice(0, end).replace(/[。]+$/, '').length;
      out.push({ no, label: '「教えてくれてありがとう」を足す', start, end, put: '、教えてくれてありがとう。' });
    }
  });
  // 書きかえても軽くならないものは、出さない
  return out.filter((s) => weight(readAs(applySwap(text, s), reader)) < now);
}

export const applySwap = (text: string, s: Swap): string => text.slice(0, s.start) + s.put + text.slice(s.end);

/** 気になる度合いの合計（言いかえで軽くなったかを確かめる）。 */
export const weight = (r: Reading): number => [...r.hits, ...r.whole].reduce((n, h) => n + h.level, 0);
