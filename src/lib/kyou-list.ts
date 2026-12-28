/** Writes the list of kyou.ts from 番組表 itself, for the build. */
import { nowIn, showsOf, type Guide } from './bangumi';
import { shiftYmd } from './daily';
import { midnight } from './ics';
import type { Coming, KyouList } from './kyou';
import { skyAt } from './radio/schedule';

/** Said again for somebody who has never been here: 番組表 may call the tortoise 「部長」. */
const PLAIN: Partial<Record<string, Pick<Coming, 'title' | 'note'>>> = {
  部長の実況中継: { title: 'カメの部長を実況中継', note: '毎時18分から、ラジオで2分だけ。川ぞいを歩く町のカメを追います' },
};

export function kyouList(ms: number, guide: Guide, days = 7): KyouList {
  const { ymd: today } = nowIn(ms);
  const from = midnight(today);
  const coming: Coming[] = [];
  for (let d = 0; d < days; d++) {
    const ymd = shiftYmd(today, d);
    const before = new Set(showsOf(shiftYmd(ymd, -1), guide, today).map((s) => s.title));
    const shows = showsOf(ymd, guide, today);
    // What stays open all day has no hour to wait for, and nobody waits for the AI to work.
    const wanted = shows.filter((s) => s.href && s.len < 1440 && s.ch !== 'ai');
    const said = new Set<string>();
    for (const s of wanted) {
      const every = wanted.filter((o) => o.title === s.title).length === 24;
      if (every && said.has(s.title)) continue;
      said.add(s.title);
      coming.push({
        at: midnight(ymd) + s.min * 60, len: s.len, title: s.title, ...(s.note && { note: s.note }), href: s.href!, ...PLAIN[s.title],
        ...(every ? { every } : !before.has(s.title) && { rare: true }), ...(s.pick && { pick: true }),
      });
    }
  }
  return { coming, from, sky: Array.from({ length: days * 8 }, (_, i) => skyAt(from + i * 3 * 3600)) };
}
