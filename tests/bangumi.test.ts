import { describe, expect, it } from 'vitest';
import { CHANNELS, PICS, boastOf, comingUp, icsOf, nextOf, nowIn, picksOf, showsOf, skiesOf, topOf, type Guide } from '../src/lib/bangumi';
import { airHtml, hoursHtml, picksHtml, topHtml } from '../src/lib/bangumi-html';
import { gridHtml, lanesOf } from '../src/lib/bangumi-grid';
import { DAILY_GAMES, shiftYmd } from '../src/lib/daily';
import { onScreen } from '../src/lib/eiga-now';
import { tvPhoto } from '../src/lib/shinbun/photo/scenes-tv';
import { moonSign, skySign } from '../src/lib/shinbun/signs';

const guide: Guide = {
  base: '/',
  games: Object.fromEntries(DAILY_GAMES.map((d) => [d.slug, { title: `題${d.slug}`, href: `/games/${d.slug}/` }])),
  hourly: { title: '時刻の話', href: '/stories/x/' },
};
const titles = (ymd: string) => showsOf(ymd, guide).map((s) => s.title);

describe('番組表', () => {
  it('has something in every hour of every day, in order, inside the day', () => {
    for (let i = 0; i < 20; i++) {
      const shows = showsOf(shiftYmd('2026-12-23', i), guide);
      expect(new Set(shows.map((s) => Math.floor(s.min / 60))).size).toBe(24);
      expect(shows.map((s) => s.min)).toEqual(shows.map((s) => s.min).toSorted((a, b) => a - b));
      for (const s of shows) {
        expect(s.min).toBeLessThan(1440);
        expect(CHANNELS[s.ch]).toBeTruthy();
        if (s.href) expect(s.href).toMatch(/^\//);
      }
    }
  });

  it('names the film that the cinema really shows at eight in the evening', () => {
    const films = ['一', '二', '三', '四', '五', '六', '七'];
    for (const ymd of ['2026-12-27', '2027-01-05']) {
      const show = showsOf(ymd, { ...guide, films }).find((s) => s.href === '/eiga/');
      expect(show?.note).toContain(`「${films[onScreen(Date.parse(`${ymd}T20:00:00+09:00`) / 1000, films.map(() => 200)).index]}」`);
    }
  });

  it('starts and ends the serial things on their days', () => {
    const marked = (ymd: string, words: string) => showsOf(ymd, guide).find((s) => s.title.includes(words))?.mark;
    expect(titles('2026-12-23').some((t) => t.startsWith('つづきの電話'))).toBe(false);
    expect(marked('2026-12-24', 'つづきの電話')).toBe('新');
    expect(marked('2027-01-02', 'つづきの電話')).toBe('終');
    expect(titles('2027-01-03').some((t) => t.startsWith('つづきの電話'))).toBe(false);
    expect(showsOf('2027-01-04', guide).find((s) => s.title.startsWith('つづきの電話'))).toMatchObject({ mark: '新', href: '/radio/kasa/', title: 'つづきの電話「傘を、お返しします」第1回' });
    expect(marked('2027-01-13', 'つづきの電話')).toBe('終');
    expect(marked('2027-01-01', '日報')).toBe('終');
    expect(titles('2027-01-02').some((t) => t.includes('日報'))).toBe(false);
    expect(titles('2026-12-31')).toContain('みんなでつく除夜の鐘');
  });

  it('does not name くまの夢 before 1 January, and links to it only from 2 January', () => {
    const bear = (ymd: string, today: string) => showsOf(ymd, guide, today).find((s) => s.title.startsWith('くま'));
    for (const ymd of ['2027-01-02', '2027-01-05', '2027-01-11']) expect(bear(ymd, '2026-12-31')).toBeUndefined();
    expect(bear('2027-01-02', '2027-01-01')).toMatchObject({ title: 'くまの夢', mark: '新', href: undefined });
    expect(bear('2027-01-03', '2027-01-01')).toBeUndefined();
    expect(bear('2027-01-03', '2027-01-02')).toMatchObject({ href: '/kuma/', note: 'きのう置かれた物が夢になっています' });
    expect(bear('2027-01-11', '2027-01-11')).toMatchObject({ title: 'くま、起きる', mark: '終', pick: true });
    expect(bear('2027-01-12', '2027-01-12')).toBeUndefined();
  });

  it('lists each large one once, and drops those that are over', () => {
    const shows = showsOf('2026-12-31', guide);
    const names = picksOf(shows).map((s) => s.title);
    expect(new Set(names).size).toBe(names.length);
    const late = picksOf(shows, 22 * 60);
    expect(late.find((s) => s.title.startsWith('3年ぶん'))).toBeUndefined();
    expect(late.find((s) => s.title.startsWith('つづきの電話'))?.min).toBe(22 * 60 + 48);
  });

  it('looks over midnight for what comes next', () => {
    const next = comingUp(Date.parse('2026-12-23T23:58:00+09:00'), guide, 3);
    expect(next).toHaveLength(3);
    expect(next.every((n) => n.ymd === '2026-12-24')).toBe(true);
    expect(nowIn(Date.parse('2026-12-23T23:50:00+09:00'))).toEqual({ ymd: '2026-12-23', min: 1430 });
  });

  it('writes a calendar event at the Japan time', () => {
    const bell = showsOf('2026-12-31', guide).find((s) => s.title === 'みんなでつく除夜の鐘')!;
    const ics = icsOf('2026-12-31', bell, 'https://ai.degucha.com', 0);
    expect(ics).toContain('DTSTART:20261231T144500Z');
    expect(ics).toContain('URL:https://ai.degucha.com/kane/');
  });

  it('prints from the present hour, marks what is on, and escapes', () => {
    const shows = showsOf('2026-12-24', guide);
    const html = hoursHtml(shows, 12 * 60 + 25);
    expect(html.match(/class="bg-hour/g)).toHaveLength(12);
    expect(html).toContain('is-on');
    // Every hour's telephone is told in full only once.
    expect(html.split('第1回')).toHaveLength(2);
    expect(picksHtml(picksOf(shows, 600), 600)).toContain('いま');
    expect(hoursHtml(shows, 12 * 60, true).match(/class="bg-hour/g)).toHaveLength(24);
    // A phone gets three hours at first, and never more than the day has.
    expect(hoursHtml(shows, 12 * 60, false, 3).match(/class="bg-hour/g)).toHaveLength(3);
    expect(hoursHtml(shows, 23 * 60, false, 3).match(/class="bg-hour/g)).toHaveLength(1);
    expect(picksHtml([{ min: 0, len: 5, ch: 'play', title: '<b>' }])).not.toContain('<b></');
    expect(skiesOf('2026-12-24')).toHaveLength(4);
    expect(boastOf('2026-12-24')).toBeTruthy();
  });

  it('gives every day a programme with a photograph, the rarest first, until it is over', () => {
    const top = (ymd: string, from = 0) => topOf(picksOf(showsOf(ymd, guide), from))?.pic;
    expect([top('2026-12-24'), top('2026-12-26'), top('2026-12-30'), top('2026-12-31'), top('2027-01-01')]).toEqual(['moon', 'lives', 'bank', 'bell', 'sunrise']);
    expect(top('2027-01-01', 12 * 60)).toBe('phone');
    for (let i = 0; i < 40; i++) expect(top(shiftYmd('2026-12-23', i), 23 * 60 + 58)).toBeTruthy();
    for (const id of PICS) expect(tvPhoto(id).alt.length).toBeGreaterThan(8);
    const [bell] = showsOf('2026-12-31', guide).filter((s) => s.pic === 'bell');
    expect(topHtml(bell, 3)).toContain('data-ics="3"');
    expect(topHtml(bell, 3, 23 * 60 + 50)).not.toContain('data-ics');
  });

  it('says what is on and what begins next, over midnight, and calls a repeat a repeat', () => {
    const ms = Date.parse('2026-12-31T23:50:00+09:00');
    const next = nextOf(ms, guide, 6);
    expect(next.map((n) => n.wait)).toEqual(next.map((n) => n.wait).toSorted((a, b) => a - b));
    expect(next.slice(0, 2)).toMatchObject([{ wait: 2, show: { title: '町の音楽会・年越しの部' } }, { wait: 7, show: { title: 'あしたの人と、交換日記' } }]);
    expect(next.some((n) => n.wait >= 10)).toBe(true);
    expect(next.every((n) => n.wait > 0 && n.show.len < 1440)).toBe(true);
    const html = airHtml(ms, guide);
    expect(html).toContain('<b>いま</b><time class="num">23:50</time>');
    expect(html).toContain('あと7分');
    // The telephone is told once, then boxed 再.
    const day = hoursHtml(showsOf('2026-12-26', guide));
    expect(day.match(/>再</g)).toHaveLength(23);
  });

  it('puts every programme of a day once on the page of the paper, and no two on one place', () => {
    for (let i = 0; i < 14; i++) {
      const shows = showsOf(shiftYmd('2026-12-23', i), guide);
      for (const first of [0, 9, 14]) {
        const lanes = lanesOf(shows, first);
        for (const { boxes } of lanes) {
          const taken = boxes.flatMap((b) => Array.from({ length: b.span }, (_, k) => b.row + k));
          expect(new Set(taken).size).toBe(taken.length);
          expect(Math.max(...taken)).toBeLessThan(24);
          expect(Math.min(...taken)).toBeGreaterThanOrEqual(first);
        }
        const printed = lanes.flatMap((l) => l.boxes.flatMap((b) => b.shows));
        expect(new Set(printed).size).toBe(printed.length);
        expect(printed).toHaveLength(shows.filter((s) => (s.len < 60 ? Math.floor(s.min / 60) + 1 : Math.round((s.min + s.len) / 60)) > first).length);
      }
    }
    const html = gridHtml(showsOf('2026-12-24', guide), 8, 8 * 60 + 10);
    expect(html.match(/<h3 class="bg-h num/g)).toHaveLength(16);
    expect(html.match(/<h3 class="bg-h num is-now/g)).toHaveLength(1);
    expect(html).not.toMatch(/undefined|NaN/);
  });

  it('prints the moon as large as it is', () => {
    const lit = (age: number) => /nip-lit" d="[^"]*A10 10 0 0 1 12 22A([\d.]+) 10 0 0 (\d)/.exec(moonSign(age))!.slice(1).map(Number);
    expect(lit(0.1)).toEqual([10, 0]);
    expect(lit(7.38)[0]).toBeLessThan(0.2);
    expect(lit(14.8)).toEqual([10, 1]);
    // It grows from the right and goes to the left.
    expect(moonSign(5)).not.toContain('matrix(-1');
    expect(moonSign(24)).toContain('matrix(-1');
    expect(new Set(['晴れ', 'くもり', '雨', '雪', '霧', '風'].map(skySign)).size).toBe(6);
  });
});
