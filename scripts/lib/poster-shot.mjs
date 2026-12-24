import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * The big picture of a game's first screen (templates/title.css, .poster-art) without the title and buttons,
 * as a JPEG of width x height pixels.
 */
export async function posterShot(browser, gameDir, width, height) {
  const page = await browser.newPage({ viewport: { width: width / 2, height: height / 2 }, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(join(gameDir, 'index.html')).href);
  await page.addStyleTag({
    content: `.poster-head, .poster-menu { display: none !important }
      #title.poster { display: block !important; position: fixed !important; inset: 0 !important; padding: 0 !important }
      .poster-art { position: absolute !important; inset: 0 !important; margin: 0 !important }`,
  });
  // Some games draw the picture on a canvas under the page; let them lay it out again.
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await page.waitForTimeout(1200);
  // A picture taken before poster.jpg existed was a plain green sheet, and it was published like that.
  if (await page.evaluate(() => [...document.querySelectorAll('.poster-art img')].some((i) => !i.naturalWidth))) throw new Error(`${gameDir}: poster.jpg is missing (scripts/game-posters.mjs first)`);
  const shot = await page.screenshot({ type: 'jpeg', quality: 84 });
  await page.close();
  return shot;
}
