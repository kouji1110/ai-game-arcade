import { countChars, readingMinutes } from './stories';
import { TANPEN, tanpenChapter } from './tanpen';

/** The three that stand for all ten on other pages. */
export const TANPEN_DOOR: readonly string[] = ['sevim-arslan', 'nguyen-thi-thu', 'lucia-berti'];

/** The scenes with their titles and lengths, as written now. A scene that is gone stops the build. */
export function tanpenBooks<P extends { id: string; data: { born: number; country: string } }, C extends { id: string; body?: string; data: { title: string; draft: boolean } }>(
  people: readonly P[],
  chapters: readonly C[],
  only: readonly string[] = TANPEN.map((t) => t.slug),
) {
  return TANPEN.filter((t) => only.includes(t.slug)).map((t) => {
    const person = people.find((p) => p.id === t.slug);
    const scene = chapters.find((c) => c.id === tanpenChapter(t) && !c.data.draft);
    if (!person || !scene) throw new Error(`1編だけ読むなら: ${tanpenChapter(t)} がない`);
    return { t, person, title: scene.data.title, minutes: readingMinutes(countChars(scene.body ?? '')) };
  });
}
