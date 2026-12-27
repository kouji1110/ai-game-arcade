/**
 * Where a title may turn when it stands under a small picture. Not every browser breaks Japanese between
 * phrases (Safari does not), so longer titles say it here; the others turn after their commas only.
 */
const TURNS: readonly string[] = [
  '現場の|森さん、|とんで！',
  'この床は|すべる|ことにします',
  'スーパーに|スナイパー',
  'さわらない|でください',
  '俺なら|こうする |サッカー|監督編',
  '俺なら|こうする |麻雀|プロ編',
  'ピントが|合うと|動く',
  '足が|動かないので、|まわりを|掃除しました',
  '1杯めは|うすい',
  'あと5ミリ|だけ切る',
  'この町は、|ねこの上',
  'いい送別会の|作りかた',
  'わざと|負けたでしょ',
  'やまびこ|電話',
  '七階で|降りる|はずだった',
  'のり巻きが|こっちを|見ている',
  'ここは|私が払う|条約',
  '神さまは|風しか|吹かせられない',
  'セルフタイマー|10秒',
  '前回の|議事録の|確認',
  'このページを|閉じないで|ください',
  'たぬきが|通ると、|たがぬける',
  '切った人は、|さいごに取る',
  '解約ボタンは|どこですか',
  '予測変換しか|使えない',
  'きのうの|自分が|強すぎる',
  'だれが|こたつを|出る？',
  '降りる駅だけ|知っている',
  'だれが先に|通った？',
  'みかんが一つ|足りない',
  '字幕は|自動生成です',
  'となりの|Wi-Fi',
  'そこじゃない|福笑い',
  '割れてからの|皿',
  'ふとんまで|寝たふり',
  '食べたのは|私です',
  'ろうそくが|短くなるまで',
  'たばこ屋の|あった角',
  '三時間おきに|生きています',
  '雪、|うちの前に|置かないで',
  'ひざに|ねこが|いるので',
  'せりふのない|1分58秒',
  'そばの端を|結ぶと|輪はいくつ？',
  'ぜんぶ|「か」の|かるた',
];
const BY_TITLE = new Map(TURNS.map((t) => [t.replaceAll('|', ''), t.split('|')]));

/** The pieces of a title that stay whole on a line. */
export const titleParts = (title: string): string[] => BY_TITLE.get(title) ?? title.split(/(?<=、)/);
