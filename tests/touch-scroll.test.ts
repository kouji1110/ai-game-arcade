import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// On a phone, anything inside a page that takes a swipe for itself (a game, a picture that
// reacts to a finger, a box that scrolls on its own) stops the page from scrolling under the
// finger. The owner called this out on 2026-12-16. These checks keep it from coming back.
const root = process.cwd();
const read = (...parts: string[]) => readFileSync(join(root, ...parts), 'utf-8');
const walk = (dir: string): string[] =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );
const sources = ['src/styles', 'src/pages', 'src/components', 'src/layouts']
  .flatMap(walk)
  .filter((file) => /\.(css|astro)$/.test(file));

/** Boxes that scroll up and down on their own, each with the reason it is allowed. */
const OWN_SCROLL: Record<string, string> = {
};

describe('swipes on a phone scroll the page', () => {
  it('keeps games out of the page on touch screens: a cover, then a full-screen layer', () => {
    const page = read('src/pages/games/[slug].astro');
    const frame = /<iframe[\s\S]*?<\/iframe>/.exec(page)?.[0] ?? '';
    expect(frame).toContain('data-src={src}');
    expect(frame).not.toMatch(/\ssrc=/);
    expect(page).toContain('id="play-cover"');
    expect(page).toContain('id="play-close"');
    const css = read('src/styles/game-play.css');
    const touch = css.slice(css.indexOf('@media (hover: none) and (pointer: coarse)'));
    expect(touch).toMatch(/\.play-layer\s*\{[^}]*position:\s*fixed/);
    expect(touch).toMatch(/\.play-layer\s*\{[^}]*visibility:\s*hidden/);
    // Closed, it does not lie over the page.
    expect(touch).toMatch(/\.play-layer\s*\{[^}]*transform:\s*translateX\(-120vw\)/);
  });

  it('keeps a gallery work from taking a swipe: the finger is its own only over the whole screen', () => {
    const css = read('src/styles/gallery.css');
    expect(css).toMatch(/\.daily-print-stage iframe\s*\{[^}]*pointer-events:\s*none/);
    const touch = css.slice(css.indexOf('@media (hover: none) and (pointer: coarse)'));
    expect(touch).toMatch(/\.art-stage:not\(\.is-open, :fullscreen\) iframe\s*\{[^}]*pointer-events:\s*none/);
    expect(touch).toMatch(/\.art-stage\s*\{[^}]*touch-action:\s*pan-y/);
    expect(css).toMatch(/\.art-stage\.is-open\s*\{[^}]*position:\s*fixed/);
    expect(read('src/pages/gallery/[slug].astro')).toContain('id="art-open"');
  });

  it('has no other box that scrolls up and down on its own', () => {
    for (const file of sources) {
      const found = [...read(file).matchAll(/overflow(-y)?:\s*(auto|scroll)/g)].length;
      const allowed = OWN_SCROLL[file] ? 1 : 0;
      expect(found, `${file}: add it to OWN_SCROLL with the reason, or let the page scroll`).toBe(allowed);
    }
  });

  it('lets a row that slides sideways slide sideways only', () => {
    // Without `overflow-y`, the browser makes it `auto`: one pixel too much, and an iPhone keeps the swipe in the row.
    for (const file of sources) {
      const rows = [...read(file).matchAll(/overflow-x:\s*(?:auto|scroll);\s*([^;}]*)/g)].map((m) => m[1]);
      expect(rows.filter((next) => !/^overflow-y:\s*hidden/.test(next!)), file).toEqual([]);
    }
  });

  it('blocks touch gestures only on the open game layer, and on the drawing field of /nikki/ while drawing', () => {
    // 「歩いてとどく年賀状」 is one screen like a game, never longer than the window; only its sheet of paper takes the finger.
    const ALLOWED = ['src/styles/game-play.css', 'src/styles/nikki.css', 'src/pages/tools/aruku-nenga.astro', 'src/styles/tools-kakizome.css', 'src/styles/tools-mukai.css', 'src/styles/tools-nazori.css', 'src/styles/kanransha-mawasu.css'];
    // 観覧車を回す: the wheel turns only while the round button is held, so a finger that moves a little on it must not
    // turn into scrolling. The button alone (124px wide, in the middle of the desk); the page moves under a finger anywhere else.
    expect(read('src/styles/kanransha-mawasu.css')).toMatch(/\.mw-push\s*\{[^}]*touch-action:\s*none/);
    // 「迷うとにじむ書き初め」: the sheet lies on a desk that covers the whole window and is closed until somebody wants to write.
    const desk = read('src/styles/tools-kakizome.css');
    expect(desk).toMatch(/\.kz-paper\s*\{[^}]*touch-action:\s*none/);
    expect(desk).toMatch(/\.kz-desk\s*\{[^}]*position:\s*fixed/);
    expect(read('src/pages/tools/kakizome.astro')).toMatch(/data-kz-desk[^>]*\shidden>/);
    // 「向かい合って書ける紙」: the same, two people write on it at once.
    expect(read('src/styles/tools-mukai.css')).toMatch(/\.mk-desk\s*\{[^}]*position:\s*fixed/);
    expect(read('src/pages/tools/mukai.astro')).toMatch(/data-mk-desk[^>]*\shidden>/);
    // 「紙をのせると字が光る」: a light table under a sheet of paper; the hand that writes rests on it and nothing may move.
    expect(read('src/styles/tools-nazori.css')).toMatch(/\.nz-lit\s*\{[^}]*position:\s*fixed/);
    expect(read('src/pages/tools/nazori.astro')).toMatch(/data-nz-lit[^>]*\shidden>/);
    expect(read('src/pages/tools/aruku-nenga.astro')).toMatch(/#paper\s*\{[^}]*touch-action:\s*none/);
    expect(read('src/styles/nikki.css')).toMatch(/\.nk-field\.on\s*\{[^}]*touch-action:\s*none/);
    for (const file of sources) {
      const found = [...read(file).matchAll(/touch-action:\s*none/g)].length;
      expect(found, file).toBe(ALLOWED.includes(file) ? 1 : 0);
    }
  });

  it('embeds frames only where the page handles touch', () => {
    const withFrames = sources.filter((file) => /<iframe|createElement\('iframe'\)/.test(read(file)));
    expect(withFrames.sort()).toEqual([
      'src/components/DailyPrint.astro',
      'src/pages/gallery/[slug].astro',
      'src/pages/games/[slug].astro',
      // A page that is only the game, on a screen that does not scroll.
      'src/pages/kodomo/[slug].astro',
    ]);
  });
});
