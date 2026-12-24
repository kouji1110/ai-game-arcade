/**
 * A story told by a loudspeaker nobody switched off (「マイク、入ってます」): `## 5:12` a minute, then one line a paragraph.
 * `江: ` `係: ` the two voices, `遠: ` the second one from farther off, `音: ` a sound; anybody else stands somewhere in the
 * town: `肉屋 400: ` (metres to the town office, which is where the figure on the road under the text stands) or `フサさん: `
 * for those who stay where they are.
 */
export type Line =
  | { kind: 'voice'; who: 'kakari' | 'eguchi'; far: boolean; text: string }
  | { kind: 'sound'; text: string; lamp?: 'on' | 'off' }
  | { kind: 'town'; who: string; metres?: number; text: string };

export interface Minute {
  at: string;
  lines: Line[];
}

/** Everybody who sets out for the office, how many they are, and from how far. */
export const RUNNERS = [
  { who: '肉屋', id: 'nikuya', n: 1 },
  { who: '福引の列', id: 'fukubiki', n: 15 },
  { who: 'タク', id: 'taku', n: 1 },
  { who: '奥さん', id: 'okusan', n: 1 },
  { who: '内科の先生', id: 'sensei', n: 1 },
  { who: '町長', id: 'chocho', n: 1 },
  { who: '二階の人', id: 'nikai', n: 1 },
] as const;
export const FARTHEST = 1200;

const VOICES: Record<string, { who: 'kakari' | 'eguchi'; far: boolean }> = {
  江: { who: 'eguchi', far: false },
  係: { who: 'kakari', far: false },
  遠: { who: 'kakari', far: true },
};

export function parseOnAir(body: string): Minute[] {
  const minutes: Minute[] = [];
  for (const block of body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const head = /^## (\d{1,2}:\d{2})$/.exec(block);
    if (head) {
      minutes.push({ at: head[1]!, lines: [] });
      continue;
    }
    const line = /^([^\s:]+)(?: (\d+))?: (.+)$/.exec(block);
    if (!line || !minutes.length) throw new Error(`Nobody says this: ${block.slice(0, 20)}`);
    const [, who, metres, text] = line as unknown as [string, string, string | undefined, string];
    const voice = VOICES[who];
    minutes.at(-1)!.lines.push(
      voice
        ? { kind: 'voice', ...voice, text }
        : who === '音'
          ? { kind: 'sound', text, ...(text === 'ぷつ。' ? { lamp: 'off' as const } : text === 'ピンポンパンポーン。' ? { lamp: 'on' as const } : {}) }
          : { kind: 'town', who, text, ...(metres === undefined ? {} : { metres: Number(metres) }) },
    );
  }
  return minutes;
}

/** The words alone, for counting and for the search page. */
export const onAirText = (body: string): string => body.replace(/^## .*$/gm, '').replace(/^[^\s:]+(?: \d+)?: /gm, '');
