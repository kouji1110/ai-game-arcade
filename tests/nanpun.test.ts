import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { IDEAS } from '../src/lib/nanpun-ideas';
import { LIVE_REF, WHO, clockAt, hourMost, makePlan, minutesFor, parseRunning, planCode, planEnd, planFromCode, slackOf, swapSlot, whereIn, type Running } from '../src/lib/nanpun';
import { countChars, readingMinutes } from '../src/lib/stories';
import { FILMS } from '../src/lib/film';
import { USO_CASES } from '../src/data/uso';
import { publishedTools } from '../src/lib/tools';

const feel = (ref: string) => IDEAS.find((i) => i.ref === ref)?.feel;

describe('いま、何分ありますか', () => {
  it('only lists works that are out, once each, with short lines', () => {
    expect(new Set(IDEAS.map((i) => i.ref)).size).toBe(IDEAS.length);
    for (const { ref, min, say } of IDEAS) {
      const [kind, slug] = ref.split(':');
      if (kind === 'game') expect(JSON.parse(readFileSync(`public/play/${slug}/game.json`, 'utf8')).draft, ref).toBe(false);
      else if (kind === 'art') expect(JSON.parse(readFileSync(`public/art/${slug}/work.json`, 'utf8')).draft, ref).toBe(false);
      else if (kind === 'story') {
        const text = readFileSync(`src/content/stories/${slug}.md`, 'utf8');
        expect(text).not.toMatch(/^draft: true/m);
        // Two stories are told in tables of sound captions and network names, which are not counted as text.
        if (/^pictures:/m.test(text)) expect(min, ref).toBeLessThanOrEqual(5);
        else if (!text.includes('<ol class="cap"') && !text.includes('class="ssid"') && !text.includes('\nshrink:') && !text.includes('\nstairs:') && !text.includes('\ncross:') && !text.includes('\ntecho:')) expect(Math.abs(readingMinutes(countChars(text)) - min), ref).toBeLessThanOrEqual(1);
      } else if (kind === 'film') expect(slug === 'hayaokuri' || slug in FILMS, ref).toBe(true);
      else if (kind === 'uso') expect(USO_CASES.some((c) => c.slug === slug && !c.draft), ref).toBe(true);
      else if (kind === 'tool') expect(publishedTools().some((t) => t.slug === slug), ref).toBe(true);
      else if (kind === 'mystery') expect(existsSync(`src/content/mysteries/${slug}.md`), ref).toBe(true);
      else expect(existsSync(`src/pages/${slug}.astro`) || existsSync(`src/pages/${slug}/index.astro`), ref).toBe(true);
      if (kind === 'page') expect(existsSync(`public/nanpun/${slug.replace('/', '-')}.jpg`), `${ref}: node scripts/nanpun-thumbs.mjs`).toBe(true);
      for (const line of Object.values(say)) expect([...line].length, line).toBeLessThanOrEqual(44);
    }
  });

  it('fills the minutes, whoever asks and whenever', () => {
    for (const who of WHO)
      for (const minutes of minutesFor(who))
        for (let seed = 1; seed <= 60; seed++) {
          const plan = makePlan(IDEAS, who, minutes, seed, (seed * 7) % 60);
          const name = `${who} ${minutes} #${seed}`;
          expect(plan.length, name).toBeGreaterThan(0);
          expect(planEnd(plan), name).toBeLessThanOrEqual(minutes);
          expect(planEnd(plan), name).toBeGreaterThanOrEqual(minutes - slackOf(minutes));
          if (minutes === 60) expect(plan.length, name).toBeLessThanOrEqual(hourMost(who));
          expect(new Set(plan.map((s) => s.ref)).size).toBe(plan.length);
          plan.forEach((s, i) => {
            if (i) {
              expect(s.at).toBeGreaterThanOrEqual(plan[i - 1].at + plan[i - 1].min);
              expect(feel(s.ref), name).not.toBe(feel(plan[i - 1].ref));
            }
          });
        }
  });

  it('puts the live broadcast at exactly 18 past', () => {
    let seen = 0;
    for (let start = 0; start < 60; start++) {
      const live = makePlan(IDEAS, 'hitori', 30, 5, start).find((s) => s.ref === LIVE_REF);
      if (!live) continue;
      seen++;
      expect((start + live.at) % 60).toBe(18);
    }
    expect(seen).toBeGreaterThan(15);
    expect(makePlan(IDEAS, 'kodomo', 30, 5, 5).some((s) => s.ref === LIVE_REF)).toBe(false);
  });

  it('shows most of what it has in the end', () => {
    for (const who of WHO) {
      const met = new Set<string>();
      for (let seed = 1; seed <= 400; seed++) for (const m of minutesFor(who)) for (const s of makePlan(IDEAS, who, m, seed)) met.add(s.ref);
      const all = IDEAS.filter((i) => i.say[who]);
      expect(met.size, who).toBe(all.length);
    }
  });

  it('swaps one work without running over', () => {
    for (let seed = 1; seed <= 80; seed++) {
      let plan = makePlan(IDEAS, 'futari', 30, seed, seed % 60);
      for (let turn = 0; turn < 6; turn++) {
        const i = turn % plan.length;
        const was = plan;
        plan = swapSlot(plan, i, IDEAS, 'futari', 30, turn);
        expect(planEnd(plan)).toBeLessThanOrEqual(30);
        // Only a two-minute gap can run out of other works.
        if (was[i].ref !== LIVE_REF && was[i].min > 2) expect(plan[i].ref).not.toBe(was[i].ref);
        expect(plan.findIndex((s) => s.ref === LIVE_REF)).toBe(was.findIndex((s) => s.ref === LIVE_REF));
        for (let k = 1; k < plan.length; k++) expect(plan[k].at).toBeGreaterThanOrEqual(plan[k - 1].at + plan[k - 1].min);
      }
    }
  });

  it('travels in a link, without the live broadcast', () => {
    const plan = makePlan(IDEAS, 'hitori', 30, 5, 5);
    const back = planFromCode(planCode(plan), IDEAS, 'hitori');
    expect(back.map((s) => s.ref)).toEqual(plan.map((s) => s.ref).filter((r) => r !== LIVE_REF));
    expect(planFromCode('game.nope~<b>~game.oshiire', IDEAS, 'hitori').map((s) => s.ref)).toEqual(['game:oshiire']);
  });

  it('knows where a visitor is in the plan, and forgets it after an evening', () => {
    const run: Running = {
      who: 'hitori', minutes: 5, start: 1000, opened: [],
      plan: [{ ref: 'a', at: 0, min: 2 }, { ref: 'b', at: 2, min: 3 }],
      items: [{ href: '/games/a/', title: 'A' }, { href: '/b/', title: 'B' }],
    };
    const raw = JSON.stringify(run);
    expect(whereIn(parseRunning(raw, 2000)!, '/games/a/')).toEqual({ n: 1, next: { href: '/b/', title: 'B' } });
    expect(whereIn(run, '/b/')).toEqual({ n: 2, next: undefined });
    expect(whereIn(run, '/c/')).toBeNull();
    expect(parseRunning(raw, 1000 + 5 * 3_600_000)).toBeNull();
    expect(parseRunning('{', 0)).toBeNull();
    expect(parseRunning(raw.replace('/b/', 'https://x/'), 2000)).toBeNull();
    expect(clockAt(Date.parse('2026-12-23T23:55:00+09:00'), 10)).toBe('0:05');
  });

  it('still fills every plan when the things for New Year are gone', () => {
    const rest = IDEAS.filter((i) => !i.newYear);
    expect(rest.length).toBeLessThan(IDEAS.length);
    for (const who of WHO) for (const m of minutesFor(who)) for (let seed = 1; seed <= 20; seed++) expect(makePlan(rest, who, m, seed).length).toBeGreaterThan(0);
  });
});
