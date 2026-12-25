/**
 * The whole diary on paper: a cover with a line for the name, then one A4 sheet for every day with something on it.
 * It is put together only when somebody presses the button, and goes no further than the printer.
 */
import { dateWords } from '../../lib/enikki';
import { DAY, JI } from './sheet';
import { bucho } from './lines';

const W = 1240;
const H = 1754;

/** The cover, in the green of the printed notebook. */
function cover(first: string, last: string): HTMLCanvasElement {
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = cv.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = DAY.print;
  g.lineWidth = 8;
  g.beginPath();
  g.roundRect(70, 70, W - 140, H - 140, 36);
  g.stroke();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = DAY.ink;
  g.font = `400 210px ${JI}`;
  g.fillText('えにっき', W / 2, 400);
  const say = (ymd: string) => {
    const { month, day } = dateWords(ymd);
    return `${month}がつ ${day}にち`;
  };
  g.font = `400 62px ${JI}`;
  g.fillText(first === last ? say(first) : `${say(first)} 〜 ${say(last)}`, W / 2, 590);
  g.save();
  g.translate(W / 2 + 20, 1180);
  g.scale(4.4, 4.4);
  bucho(g, { ink: DAY.ink });
  g.restore();
  g.textAlign = 'left';
  g.fillStyle = DAY.print;
  g.font = `400 54px ${JI}`;
  g.fillText('なまえ', 230, 1450);
  g.fillRect(230, 1500, W - 460, 5);
  return cv;
}

const imageOf = (cv: HTMLCanvasElement): Promise<HTMLImageElement> =>
  new Promise((done, fail) => {
    cv.toBlob(async (blob) => {
      if (!blob) return fail(new Error('no picture'));
      const img = new Image();
      img.alt = '';
      img.src = URL.createObjectURL(blob);
      try {
        await img.decode();
        done(img);
      } catch (e) {
        fail(e);
      }
    }, 'image/jpeg', 0.9);
  });

/** `page` draws the sheet of a day; one after the other, so that a phone never holds sixty of them at once. */
export async function printBook(days: readonly string[], page: (day: string) => Promise<HTMLCanvasElement>): Promise<void> {
  document.querySelector('.ki-print')?.remove();
  await document.fonts.load(`400 20px ${JI}`, 'あ').catch(() => {});
  const box = Object.assign(document.createElement('div'), { className: 'ki-print' });
  box.append(await imageOf(cover(days[0], days[days.length - 1])));
  for (const day of days) box.append(await imageOf(await page(day)));
  document.body.append(box);
  window.print();
}
/** Lets go of the sheets, when one leaves the page. */
export function dropPrint(): void {
  const box = document.querySelector('.ki-print');
  box?.querySelectorAll('img').forEach((i) => URL.revokeObjectURL(i.src));
  box?.remove();
}
