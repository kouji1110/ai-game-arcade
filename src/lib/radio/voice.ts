/**
 * The announcers speak with the Japanese voice that came with the device. Without one they stay
 * silent and the captions carry the words: a made-up voice was once here, and nobody could tell
 * it was meant to be Japanese.
 */
export type DeviceVoice = Pick<SpeechSynthesisVoice, 'lang' | 'name' | 'default'>;

/** The device's best Japanese voice, or undefined. */
export function japaneseVoice<T extends DeviceVoice>(voices: readonly T[]): T | undefined {
  const ja = voices.filter((v) => /^ja([-_]|$)/i.test(v.lang));
  return ja.find((v) => /natural|premium|enhanced|プレミアム|拡張/i.test(v.name)) ?? ja.find((v) => v.default) ?? ja[0];
}

/** What is read aloud: brackets are for the eye. */
export const readable = (text: string) => text.replace(/[「」『』]/g, ' ').trim();
