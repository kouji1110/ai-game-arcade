/** 空を塗る。帯の区切りの高さと時刻を合わせて、縦のグラデーションを1枚作り、上に乗る文字の色を決める。 */
import { contrast, skyAt, skyInk } from '../../lib/gyakusan-sky';

/** 帯の中の1か所: 画面の高さ y（場面の上から px）と、その時刻。 */
export interface Mark {
  y: number;
  min: number;
}

export const setInk = (el: HTMLElement, ground: string) => {
  const ink = skyInk(ground);
  el.style.setProperty('--c', ink);
  el.style.setProperty('--p', ink === '#000000' ? '#ffffff' : '#000000');
};

/** 場面の上から y の高さの空の色。stops は上から順。 */
const between = (stops: readonly Mark[], y: number) => {
  const i = stops.findIndex((s) => s.y > y);
  if (i === 0) return skyAt(stops[0]!.min);
  if (i < 0) return skyAt(stops.at(-1)!.min);
  const a = stops[i - 1]!;
  const b = stops[i]!;
  return skyAt(a.min + ((b.min - a.min) * (y - a.y)) / (b.y - a.y || 1));
};

/** 区切りのあいだを細かく分けて、夜明けや夕焼けの色も通るようにする。 */
function fill(marks: readonly Mark[]): Mark[] {
  const stops: Mark[] = [];
  const step = Math.max(15, (marks.at(-1)!.min - marks[0]!.min) / 160);
  marks.forEach((mark, i) => {
    stops.push(mark);
    const next = marks[i + 1];
    if (!next) return;
    for (let m = mark.min + step; m < next.min; m += step) {
      stops.push({ y: mark.y + ((next.y - mark.y) * (m - mark.min)) / (next.min - mark.min), min: m });
    }
  });
  return stops;
}

const gradient = (stops: readonly Mark[]) => `linear-gradient(${stops.map((s) => `${skyAt(s.min)} ${s.y.toFixed(1)}px`).join(', ')})`;

/**
 * side は、帯の横に時刻やボタンを置く広い画面のとき。大きな文字が色の変わり目にかからないように、そこだけは
 * 上の文字の下（top）まで始める時刻の色、下の文字の上（bottom）から着く時刻の色にして、あいだをゆるくつなぐ。
 */
export function paintSky(stage: HTMLElement, marks: readonly Mark[], side: { top: number; bottom: number } | null): void {
  if (marks.length < 2) return;
  const start = skyAt(marks[0]!.min);
  const end = skyAt(marks.at(-1)!.min);
  const stops = fill(marks);
  stage.style.background = `${end} ${gradient(stops)} no-repeat`;
  if (side) stage.style.setProperty('--calm', `${end} linear-gradient(${start} ${side.top.toFixed(1)}px, ${end} ${side.bottom.toFixed(1)}px) no-repeat`);

  const top = stage.getBoundingClientRect().top;
  for (const el of stage.querySelectorAll<HTMLElement>('[data-ink]')) {
    const box = el.getBoundingClientRect();
    if (!box.height) continue;
    const middle = box.top - top + box.height / 2;
    if (side && !el.classList.contains('gy-at')) {
      setInk(el, middle < (side.top + side.bottom) / 2 ? start : end);
      continue;
    }
    const ground = between(stops, middle);
    setInk(el, ground);
    // 上から下までで色が変わりすぎて読みにくいところだけ、下に同じ空の色を敷く。
    const ink = skyInk(ground);
    const hard = [box.top, box.bottom].some((y) => contrast(between(stops, y - top), ink) < 4.5);
    el.style.backgroundColor = hard ? ground : '';
    el.style.boxShadow = hard ? `0 0 0 4px ${ground}` : '';
  }
}
