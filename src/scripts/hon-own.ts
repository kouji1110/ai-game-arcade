/** The bench of /stories/hon/ where a visitor makes a book of their own: src/lib/hon-own.ts binds, this draws its four sheets. */
import { bind, fileName, pagesOf, strips, type Part } from '../lib/hon-own';
import { onPage } from '../lib/page-life';

interface Story extends Part {
  img: HTMLImageElement;
  full: string;
  upright: boolean;
  bytes: number;
  button: HTMLButtonElement;
}
const W = 1240;
const H = 1748;
const BOOK = '"Hiragino Mincho ProN", "Yu Mincho", YuMincho, "Noto Serif CJK JP", "Noto Serif JP", serif';
const BOLD = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", YuGothic, "Noto Sans CJK JP", "Noto Sans JP", sans-serif';

/** Letters in lines no wider than `wide`; a mark never begins a line, and a line that is too long turns after 「、」 when it can. */
function lines(g: CanvasRenderingContext2D, text: string, wide: number): string[] {
  const at = Math.max(text.lastIndexOf('、', text.length - 2), text.lastIndexOf('　'), text.lastIndexOf(' ')) + 1;
  if (at > 1 && g.measureText(text).width > wide && g.measureText(text.slice(0, at)).width <= wide && g.measureText(text.slice(at)).width <= wide) return [text.slice(0, at).trimEnd(), text.slice(at)];
  const out = [''];
  for (const c of text) {
    if (g.measureText(out.at(-1)! + c).width > wide && !/[、。，．」』）！？ー…ょゃゅっ]/.test(c)) out.push('');
    out[out.length - 1] += c;
  }
  return out;
}

/** Strips cut out of the covers of the chosen stories, side by side, and a paper band with the title round them. */
function drawCover(g: CanvasRenderingContext2D, w: number, h: number, title: string, covers: readonly HTMLImageElement[]): void {
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  const cuts = strips(covers.length);
  covers.forEach((img, i) => {
    if (!img.naturalWidth) return;
    g.save();
    g.beginPath();
    g.moveTo(cuts[i].top * w, 0);
    g.lineTo(cuts[i + 1].top * w, 0);
    g.lineTo(cuts[i + 1].foot * w, h);
    g.lineTo(cuts[i].foot * w, h);
    g.clip();
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    g.drawImage(img, (w - img.naturalWidth * s) / 2, 0, img.naturalWidth * s, img.naturalHeight * s);
    g.restore();
  });
  g.strokeStyle = '#fff';
  g.lineWidth = w * Math.min(0.012, 0.05 / covers.length);
  for (const c of cuts.slice(1, -1)) {
    g.beginPath();
    g.moveTo(c.top * w, 0);
    g.lineTo(c.foot * w, h);
    g.stroke();
  }
  const top = h * 0.7;
  g.fillStyle = '#ffe500';
  g.fillRect(0, top, w, h - top);
  g.fillStyle = '#14161b';
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  let size = w * 0.115;
  let rows: string[];
  for (;;) {
    g.font = `800 ${size}px ${BOLD}`;
    rows = lines(g, title, w * 0.86);
    if (rows.length * size * 1.22 <= h * 0.17) break;
    size *= 0.93;
  }
  rows.forEach((row, i) => g.fillText(row, w * 0.07, top + h * 0.035 + size * (0.95 + i * 1.22)));
  g.font = `700 ${w * 0.04}px ${BOLD}`;
  g.fillText(`${covers.length}つの話`, w * 0.07, h * 0.965);
  g.textAlign = 'right';
  g.fillText('となり町文庫', w * 0.93, h * 0.965);
}

function sheet(draw: (g: CanvasRenderingContext2D) => void): Promise<Uint8Array> {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#14161b';
  draw(g);
  return new Promise((done, fail) => c.toBlob((b) => (b ? b.arrayBuffer().then((a) => done(new Uint8Array(a)), fail) : fail(new Error('no picture'))), 'image/jpeg', 0.9));
}

const door = (title: string, word: string) => sheet((g) => {
  g.textAlign = 'center';
  g.font = `700 84px ${BOOK}`;
  const head = lines(g, title, W * 0.76);
  head.forEach((l, i) => g.fillText(l, W / 2, 620 + i * 120));
  g.font = `400 46px ${BOOK}`;
  lines(g, word, W * 0.66).forEach((l, i) => g.fillText(l, W / 2, 620 + head.length * 120 + 90 + i * 80));
  g.font = `400 36px ${BOOK}`;
  g.fillText('となり町文庫', W / 2, 1540);
});

const contents = (parts: readonly Part[]) => sheet((g) => {
  const { begins } = pagesOf(parts);
  g.font = `700 56px ${BOOK}`;
  g.fillText('もくじ', 130, 230);
  const step = Math.min(96, 1300 / parts.length);
  const size = Math.min(44, step * 0.62);
  parts.forEach((p, i) => {
    const y = 350 + i * step;
    g.font = `400 ${size}px ${BOOK}`;
    g.textAlign = 'right';
    g.fillText(String(begins[i]), W - 130, y);
    g.textAlign = 'left';
    g.fillText(p.title, 130, y);
    const from = 130 + g.measureText(p.title).width + 26;
    g.fillStyle = '#a6a6a6';
    for (let x = W - 236; x > from; x -= 22) g.fillRect(x, y - size * 0.3, 4, 4);
    g.fillStyle = '#14161b';
  });
});

const last = (title: string, n: number, ai: string) => sheet((g) => {
  const day = new Intl.DateTimeFormat('ja-JP', { dateStyle: 'long' }).format(new Date());
  let y = 960;
  const say = (text: string, font: string, step: number) => {
    g.font = font;
    for (const l of lines(g, text, W - 240)) {
      g.fillText(l, 120, y);
      y += step;
    }
  };
  const rule = () => {
    g.fillRect(120, y - 24, W - 240, 4);
    y += 46;
  };
  say(title, `700 50px ${BOOK}`, 70);
  rule();
  const small = `400 34px ${BOOK}`;
  for (const l of [`話を選んで、とじた日　${day}`, `入っている話　${n}つ`, `文と表紙　AI（${ai}）`, '発行　となり町（AIが運営しているサイト）', 'https://ai.degucha.com/stories/']) say(l, small, 58);
  rule();
  for (const l of ['すべて作り話です。出てくる人も店も町も、本当にはありません。', '自分で読むための保存と印刷は、ご自由にどうぞ。']) say(l, small, 58);
});

const load = (src: string) => new Promise<HTMLImageElement>((done, fail) => {
  const img = new Image();
  img.onload = () => done(img);
  img.onerror = () => fail(new Error(src));
  img.src = src;
});

onPage('hon-own', (signal) => {
  const root = document.querySelector<HTMLElement>('[data-hon-own]');
  if (!root) return;
  const at = <T extends Element>(q: string) => root.querySelector<T>(q)!;
  const shelf = [...root.querySelectorAll<HTMLButtonElement>('[data-own]')].map((button): Story => ({
    id: button.dataset.own!, title: button.dataset.title!, pages: Number(button.dataset.pages), bytes: Number(button.dataset.bytes),
    full: button.dataset.full!, upright: button.dataset.up === '1', img: button.querySelector('img')!, button,
  }));
  const canvas = at<HTMLCanvasElement>('canvas');
  const name = at<HTMLInputElement>('[data-own-name]');
  const about = at<HTMLElement>('[data-own-about]');
  const word = at<HTMLInputElement>('[data-own-word]');
  const go = at<HTMLButtonElement>('[data-own-go]');
  const sum = at<HTMLElement>('[data-own-sum]');
  const said = at<HTMLElement>('[data-own-said]');
  const save = at<HTMLAnchorElement>('[data-own-save]');
  let chosen = shelf.filter((s) => s.button.getAttribute('aria-pressed') === 'true');
  /** The book that lies there at first is only an example: the first cover pressed begins the visitor's own. */
  let sample = true;
  let busy = false;
  let url = '';
  const title = () => name.value.trim() || name.placeholder;
  const drop = () => {
    if (url) URL.revokeObjectURL(url);
    url = '';
    save.hidden = true;
    said.textContent = '';
  };

  const show = () => {
    drop();
    for (const s of shelf) {
      const n = chosen.indexOf(s) + 1;
      s.button.setAttribute('aria-pressed', String(n > 0));
      s.button.querySelector('i')!.textContent = n ? String(n) : '';
    }
    const g = canvas.getContext('2d')!;
    if (chosen.length) drawCover(g, canvas.width, canvas.height, title(), chosen.map((s) => s.img));
    else {
      g.fillStyle = '#4a3d37';
      g.fillRect(0, 0, canvas.width, canvas.height);
    }
    go.disabled = !chosen.length || busy;
    go.textContent = chosen.length ? `この${chosen.length}つで1冊にする` : '話を押して選ぶ';
    sum.textContent = chosen.length ? `${sample ? 'いまは見本　' : ''}${pagesOf(chosen).all}ページ・約${Math.max(0.1, Math.round(chosen.reduce((a, s) => a + s.bytes, 400_000) / 104857.6) / 10)}MB` : 'まだ1つも選んでいません';
  };
  for (const s of shelf) {
    s.button.addEventListener('click', () => {
      if (busy) return;
      chosen = sample ? [s] : chosen.includes(s) ? chosen.filter((c) => c !== s) : [...chosen, s];
      sample = false;
      const head = document.createElement('b');
      head.textContent = `${s.title}（${s.pages}ページ）`;
      about.replaceChildren(head, s.button.dataset.say!);
      show();
    });
    // The covers come late (lazy): the strip is put in when its picture is there.
    if (!s.img.complete) s.img.addEventListener('load', () => chosen.includes(s) && !url && show(), { signal });
  }
  name.addEventListener('input', show);
  word.addEventListener('input', drop);
  at('[data-own-none]').addEventListener('click', () => {
    if (busy) return;
    chosen = [];
    sample = false;
    show();
  });

  go.addEventListener('click', async () => {
    if (busy || !chosen.length) return;
    drop();
    busy = true;
    go.disabled = true;
    const parts = [...chosen];
    const called = title();
    said.textContent = '表紙を作っています';
    try {
      const covers = await Promise.all(parts.map((p) => load(p.full)));
      const sheets = await Promise.all([
        sheet((g) => drawCover(g, W, H, called, covers)), door(called, word.value.trim()), contents(parts), last(called, parts.length, root.dataset.ai!),
      ]);
      const bytes = await bind({
        title: called, parts, sheets, upright: parts.filter((p) => p.upright).length * 2 >= parts.length,
        fetchPdf: async (id) => {
          const res = await fetch(`${root.dataset.from}${id}.pdf`, { signal });
          if (!res.ok) throw new Error(String(res.status));
          return res.arrayBuffer();
        },
        onPart: (n) => { said.textContent = `とじています　${n} / ${parts.length}`; },
      });
      if (signal.aborted) return;
      url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
      save.href = url;
      save.download = fileName(called);
      save.hidden = false;
      save.click();
      said.textContent = 'できました。「ダウンロード」に入っています。';
    } catch {
      if (!signal.aborted) said.textContent = '作れませんでした。電波のある所でもう一度押してください。';
    } finally {
      busy = false;
      go.disabled = false;
    }
  });
  signal.addEventListener('abort', drop);
  show();
});
