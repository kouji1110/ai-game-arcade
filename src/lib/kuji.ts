/**
 * 「ずるができないくじ引き」の計算（画面は src/pages/tools/kuji.astro）。
 *
 * しくみ（ふた手に分けて出す、封筒のくじ）:
 * 1. 各自が自分の端末で、ランダムな合言葉を作る。合言葉とお題と名前から「封のコード」を作り、コードだけを先に送る。
 * 2. 全員のコードがそろってから、合言葉を送る。合言葉がコードと合うかを確かめ、全員の合言葉を混ぜて順番を決める。
 * コードを送ったあとで合言葉を変えると、コードと合わなくなる。全員の合言葉がそろうまで、だれにも結果は分からない。
 */

export const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // 0/O, 1/I を避けた32文字
export const MARK = '【くじ】';

/** 合言葉に使う、ひらがなの短い言葉（256語）。 */
export const WORDS: readonly string[] = (
  'あさ あめ あり いか いけ いす いぬ いも うし うた うみ えき えび おか おに かい かお かき かさ かぜ かに かね かば かべ かめ かも かや から きく きじ きた きつね きの きり くき くし くじら くつ くま くも くり くるま けいと こい こけ こま こめ さい さか さけ さじ さる しか しお しま しろ すし すず すな せみ せり そら たい たこ たけ たに たね たび ちず ちょう つき つくえ つの つる てら とけい とち とり なし なす なべ なみ にじ にわ ぬの ねぎ ねこ ねじ のり はし はた はち はと はな はね はり ひも ひる ふえ ふね ふく ふじ へそ へび ほし ほね まど まめ まり みず みせ みち みみ みかん むぎ むし むら めだか もち もみじ もも もり やま やね ゆき ゆび ゆみ ゆめ よる らくだ りす りんご れんこん ろうそく わに わら いちご いるか うさぎ うちわ えのぐ えんぴつ おでん おけ かえる かかし かがみ かすみ かつお きのこ きつつき くさ くるみ けむり こたつ こけし ごま さくら ざる しずく しっぽ すいか すずめ ぜんまい そば たぬき たまご たんす ちくわ つばめ つみき てぶくろ とんぼ どんぐり なまず にんじん ぬりえ のはら はかり はさみ はしご ばった ひつじ ひばり ふうせん ふくろう ふとん へちま ほたる まくら まつぼっくり みのむし むささび めがね もぐら やかん やぎ ゆかた ようかん らっぱ るすばん わかめ あくび あじさい いなほ うどん えだまめ おにぎり かきごおり かたつむり かまくら きんぎょ くしゃみ こおろぎ こんぶ さつまいも しいたけ しゃもじ すみれ せんべい そろばん たけのこ ちゃわん つくし てがみ とうふ なわとび にぼし ねんど のれん はくさい ひまわり ふきのとう ほうき まんじゅう みずうみ むかご めじろ もやし やどかり ゆず よもぎ らいおん わたあめ いなずま うぐいす おたま かんてん きなこ ごぼう しらたま すごろく たいこ ちょうちん つらら とんかつ なのはな にわとり ねずみ はやぶさ'
)
  .split(/\s+/)
  .slice(0, 256);

export interface Entry {
  name: string;
  code: string;
  /** 合言葉。まだ出ていなければ undefined。 */
  secret?: string;
}

export type Status = 'ok' | 'waiting' | 'mismatch';

export interface Checked extends Entry {
  status: Status;
}

export interface Draw {
  checked: Checked[];
  /** 全員の合言葉がそろい、どれもコードと合ったときだけ、決まった順番（名前）。 */
  order?: string[];
}

const enc = new TextEncoder();

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', enc.encode(text)));
}

/** お題・名前の比較用の正規化（前後の空白と、全角半角のちがいをそろえる）。 */
export function normalize(s: string): string {
  return s.normalize('NFKC').trim().replace(/\s+/g, ' ');
}

/** 32文字から8文字を選んで「XXXX-XXXX」の形にする。 */
export function formatCode(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < 8; i++) out += CODE_ALPHABET[bytes[i] & 31];
  return `${out.slice(0, 4)}-${out.slice(4)}`;
}

/** 合言葉を作る: 言葉3つ＋4桁の数字（例: さくら-ふね-みかん-4821）。random は 0〜1 の数を返す関数。 */
export function makeSecret(random: () => number = Math.random): string {
  const pick = () => WORDS[Math.floor(random() * WORDS.length) % WORDS.length];
  const words = [pick(), pick(), pick()];
  const num = String(Math.floor(random() * 10000) % 10000).padStart(4, '0');
  return `${words.join('-')}-${num}`;
}

/** 合言葉を、ブラウザの安全な乱数で作る。 */
export function makeSecureSecret(): string {
  const buf = new Uint32Array(4);
  globalThis.crypto.getRandomValues(buf);
  let i = 0;
  return makeSecret(() => buf[i++ % 4] / 2 ** 32);
}

/** 封のコード。お題と名前も混ぜるので、ほかの人のコードを写しても使えない。 */
export async function sealCode(topic: string, name: string, secret: string): Promise<string> {
  return formatCode(await sha256(`kuji1|${normalize(topic)}|${normalize(name)}|${normalize(secret)}`));
}

/** 名前に空白は使えない（メッセージから読み取るため）。空白を取り、20字までにする。 */
export function cleanName(name: string): string {
  return [...normalize(name).replace(/\s+/g, '')].slice(0, 20).join('');
}

/** 1回目に送る文。 */
export function firstMessage(name: string, code: string): string {
  return `${MARK}${cleanName(name)} ${code}`;
}

/** 2回目に送る文。 */
export function secondMessage(name: string, code: string, secret: string): string {
  return `${MARK}${cleanName(name)} ${code} ${secret}`;
}

const LINE = /【くじ】\s*([^\s【]+)\s+([2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4})(?:[ \t　]+([^\s【]+-\d{4}))?/gu;

/**
 * グループの会話を貼ったものから、くじの文を拾う。同じ名前は1人にまとめ、合言葉つきの文を優先する。
 * 同じ名前でコードがちがう文があれば、あとから送られたほうは無視する（最初のコードが正）。
 */
export function parseMessages(text: string): Entry[] {
  const byName = new Map<string, Entry>();
  for (const m of normalizeCodes(text).matchAll(LINE)) {
    const name = cleanName(m[1]);
    const code = m[2];
    const secret = m[3] ? normalize(m[3]) : undefined;
    const prev = byName.get(name);
    if (!prev) byName.set(name, { name, code, secret });
    else if (prev.code === code && !prev.secret && secret) prev.secret = secret;
  }
  return [...byName.values()];
}

/** 全角の英数字やハイフンで送られたコードも読めるように、NFKC にそろえる（名前や合言葉も同じ）。 */
function normalizeCodes(text: string): string {
  return text.normalize('NFKC').replace(/[‐‑–—―ー－](?=\d{4}\b)/g, '-');
}

function compareBytes(a: Uint8Array, b: Uint8Array): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i];
  return a.length - b.length;
}

/** コードを確かめ、全員そろっていれば順番を決める。 */
export async function draw(topic: string, entries: readonly Entry[]): Promise<Draw> {
  const checked: Checked[] = [];
  for (const e of entries) {
    if (!e.secret) checked.push({ ...e, status: 'waiting' });
    else checked.push({ ...e, status: (await sealCode(topic, e.name, e.secret)) === e.code ? 'ok' : 'mismatch' });
  }
  if (checked.length < 2 || checked.some((c) => c.status !== 'ok')) return { checked };
  const names = checked.map((c) => c.name).toSorted();
  const pool = checked
    .toSorted((a, b) => (a.name < b.name ? -1 : 1))
    .map((c) => `${c.name}:${normalize(c.secret!)}`)
    .join('|');
  const seed = Array.from(await sha256(`kuji1-seed|${normalize(topic)}|${pool}`), (b) => b.toString(16).padStart(2, '0')).join('');
  const keyed = await Promise.all(names.map(async (n) => ({ n, k: await sha256(`${seed}|${n}`) })));
  keyed.sort((a, b) => compareBytes(a.k, b.k));
  return { checked, order: keyed.map((x) => x.n) };
}

const toUrl = (text: string) => btoa(String.fromCharCode(...enc.encode(text))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const fromUrl = (text: string) =>
  normalize(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))));

export interface Invitation {
  topic: string;
  /** さそった人の南京錠。開いた人の画面に、はじめから並ぶ。 */
  from?: Entry;
}

/** お題と、さそった人の南京錠を、リンクの「#」のうしろに入れる形にする。サーバーには届かない。 */
export function inviteHash(topic: string, from?: Entry): string {
  return `t=${toUrl(normalize(topic))}${from ? `&l=${toUrl(cleanName(from.name))}.${from.code}` : ''}`;
}

/** リンクの中身。読めないもの、長すぎるものは undefined。 */
export function readInvite(hash: string): Invitation | undefined {
  const m = /^#?t=([\w-]{1,440})(?:&l=([\w-]{1,120})\.([2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}))?$/.exec(hash);
  if (!m) return undefined;
  try {
    const topic = fromUrl(m[1]);
    if (!topic || [...topic].length > 80) return undefined;
    const name = m[2] ? cleanName(fromUrl(m[2])) : '';
    return name ? { topic, from: { name, code: m[3] } } : { topic };
  } catch {
    return undefined;
  }
}

/** ほかの人をさそう文。お題はリンクに入っているので、写しまちがえない。 */
export function inviteMessage(topic: string, page: string, from?: Entry): string {
  return `くじを引きます。お題「${normalize(topic)}」\n名前を入れて、南京錠をかけてください。\n${page}#${inviteHash(topic, from)}`;
}
