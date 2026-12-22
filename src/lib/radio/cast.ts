/**
 * Who speaks on となり町ラジオ. The voices are recorded beforehand with VOICEVOX
 * (scripts/radio-voices.mts), one small file for each line. Only voices that are free to use
 * with a credit belong here; the credits are listed on the radio page and the about page.
 */
import recorded from '../../data/radio-voice.json';

interface Actor {
  /** The VOICEVOX voice, as its credit has to be written after 「VOICEVOX:」. */
  credit: string;
  style?: string;
  speed?: number;
  pitch?: number;
}

export const CAST = {
  desk: { credit: '剣崎雌雄' },
  hut: { credit: 'ナースロボ＿タイプＴ' },
  hall: { credit: '九州そら' },
  road: { credit: '玄野武宏' },
  metan: { credit: '四国めたん' },
  tsumugi: { credit: '春日部つむぎ' },
  hau: { credit: '雨晴はう' },
  kotaro: { credit: '白上虎太郎', style: 'ふつう' },
  sorin: { credit: '麒ヶ島宗麟' },
  zunko: { credit: '東北ずん子' },
  kiritan: { credit: '東北きりたん' },
  tsurugi: { credit: '中部つるぎ' },
  usagi: { credit: '中国うさぎ' },
  itako: { credit: '東北イタコ' },
  akashi: { credit: '雀松朱司' },
  kohaku: { credit: '黒沢冴白' },
  anc: { credit: '満別花丸', style: '元気' },
  ancw: { credit: '満別花丸', style: 'ささやき' },
  himari: { credit: '冥鳴ひまり' },
  cul: { credit: 'WhiteCUL', style: 'ノーマル' },
  rito: { credit: '離途', style: 'ノーマル' },
} as const satisfies Record<string, Actor>;

export type Actors = keyof typeof CAST;
/** 'ai' is the site's own voice for its own news, which changes every few hours: the device reads it. */
export type Voice = Actors | 'ai';

export const CREDITS = [...new Set(Object.values(CAST).map((a) => `VOICEVOX:${a.credit}`))];

/** The file name of a line, the same wherever it is worked out. */
export function lineKey(voice: Voice, text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (const ch of `${voice}|${text}`) {
    const c = ch.codePointAt(0)!;
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0').slice(0, 4);
}

/** How long the recording of a line is, in seconds; undefined when there is none. */
export const recordedLength = (voice: Voice, text: string): number | undefined =>
  (recorded as Record<string, number>)[lineKey(voice, text)];
