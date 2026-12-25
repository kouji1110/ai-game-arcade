/** Everybody in the closet, each on a sheet of 120×400 with the feet at the bottom. Classes carry the colours, because it is dark in there and light in the corridor. */
import type { Who } from './crowd';

const p = (c: string, d: string) => `<path class="${c}" d="${d}"/>`;
const eyes = (y: number, gap = 17, r = 9) => `<g class="eyes"><circle class="c-white" cx="${60 - gap}" cy="${y}" r="${r}"/><circle class="c-white" cx="${60 + gap}" cy="${y}" r="${r}"/><g class="pupils"><circle class="c-black" cx="${60 - gap}" cy="${y}" r="${r * 0.48}"/><circle class="c-black" cx="${60 + gap}" cy="${y}" r="${r * 0.48}"/></g></g>`;
const face = (y: number, rx: number, ry: number) => `<ellipse class="c-skin" cx="60" cy="${y}" rx="${rx}" ry="${ry}"/>`;
const legs = (from: number, c = 'c-leg', w = 20) => p(c, `M${58 - w} ${from}h${w}V394h${-w - 6}zM62 ${from}h${w}l6 ${394 - from}h${-w - 6}z`) + p('c-hair', `M${28} 400q0-12 14-12h16v12zM92 400q0-12-14-12H62v12z`);
const mouth = (y: number, d = 'M52 0q8 7 16 0') => `<path class="s-line" transform="translate(0 ${y})" d="${d}"/>`;

export const PEOPLE: Record<Who, string> = {
  /** A heap of bedding. Look at its foot. */
  futon:
    p('c-skin', 'M18 388q-4-14 6-15 7-1 8 9l1 12H20zM36 389q-3-15 7-15 8 0 8 10v10H37z') +
    p('c-futon', 'M4 384C-2 330 2 262 10 214 18 170 44 154 70 160c30 6 42 44 46 98 4 50 6 100 0 126q-20 8-54 6-34 4-58-6z') +
    p('c-futon2', 'M8 300q50 20 109 0l1 26q-58 20-113 0zM12 218q46 16 100-6l4 26q-56 22-108 4z') +
    p('s-line', 'M8 344q54 18 110 0M10 262q50 16 106-2') +
    '<g class="cr-peek">' + p('c-dark', 'M34 196q26-22 54 0 4 18-6 24-22 8-42 0-10-6-6-24z') + `<g transform="translate(0 38)">${eyes(168, 13, 8)}</g></g>`,
  boku:
    legs(312, 'c-skin', 15) + p('c-a', 'M26 236q34-16 68 0l8 72q-42 12-84 0z') + p('c-a2', 'M20 300h80l2 34H64l-4-14-4 14H18z') + p('c-skin', 'M26 240q-14 26-12 60l12 2 8-40zM94 240q14 26 12 60l-12 2-8-40z') +
    face(190, 38, 38) + p('c-hair', 'M20 190q-4-46 40-48 44 2 40 48-10-24-22-26l-6 10-8-12-10 12-8-10q-16 4-26 26z') + p('c-hair', 'M58 146l-6-20 14 12 8-12 2 22z') + eyes(194) + mouth(212),
  tosan:
    legs(270) + p('c-b', 'M10 132q50-26 100 0l8 146q-58 18-116 0z') + p('c-b2', 'M52 122h16l-4 158h-8z') + p('c-b', 'M12 134Q-6 190 2 254l18 2 10-84zM108 134q16 30 10 80l-40-22-6 16 44 34q18-6 16-60-2-42-24-68z') +
    face(76, 42, 46) + p('c-hair', 'M18 74Q12 20 60 18t42 56q-6-26-16-32-26 10-52 0-12 8-16 32z') + eyes(74, 18, 11) + `<g class="s-glass"><circle cx="42" cy="74" r="15"/><circle cx="78" cy="74" r="15"/><path d="M57 74h6"/></g>` +
    p('c-egg', 'M56 176c-2-14 24-18 30-4 4 12-4 24-16 22-10-2-14-8-14-18z') + p('s-egg', 'M64 180q0-10 8-10t8 8-8 8') + '<g class="chew">' + p('c-skin', 'M36 96q24-10 48 0 2 22-24 24-26-2-24-24z') + p('s-line', 'M48 104q12 8 24 0') + p('c-egg', 'M82 104h6v5h-6zM36 108h5v5h-5z') + '</g>',
  take:
    legs(260, 'c-leg', 15) + p('c-c', 'M26 122q34-16 68 0l6 146q-40 12-80 0z') + p('c-tie', 'M54 118h12l-3 14 7 60-10 14-10-14 7-60z') + p('c-c', 'M26 124q-16 60-10 124l14 2 8-86zM94 124q16 60 10 124l-14 2-8-86z') +
    face(66, 32, 46) + p('c-hair', 'M28 66Q20 8 62 8q40 2 32 58-6-34-34-34-22 2-32 34z') + eyes(68, 14, 9) + mouth(94, 'M52 4q8-8 16 0') + p('c-sweat', 'M98 40q8 12 0 16-8-4 0-16z'),
  baachan:
    p('c-d', 'M26 252q34-16 68 0l14 140H12z') + p('c-d2', 'M34 292h52l6 100H28z') + p('c-d', 'M26 254q-16 34-6 72l28 6 4-16-16-6zM94 254q16 34 6 72l-28 6-4-16 16-6z') + p('c-paper', 'M44 308h32v24H44z') +
    face(212, 35, 36) + p('c-grey', 'M22 212q-4-44 38-44t38 44q-14-26-38-26t-38 26z') + `<circle class="c-grey" cx="60" cy="156" r="17"/>` + eyes(214, 15, 8) + mouth(234, 'M52 0q8 4 16 0') + p('s-line', 'M30 234q4 4 8 4M90 234q-4 4-8 4'),
  kaasan:
    legs(322, 'c-leg', 16) + p('c-e', 'M22 166q38-18 76 0l10 164H12z') + p('c-paper', 'M36 184h48l10 138H26z') + p('s-apron', 'M44 184q-4-16 0-24M76 184q4-16 0-24') + p('c-e', 'M22 168q-16 50-4 108l16-2 2-70zM98 168q16 50 4 108l-16-2-2-70z') +
    p('c-hair', 'M90 80q34 10 22 66-14-12-26-20z') + face(108, 36, 42) + p('c-hair', 'M22 108q-6-52 38-54 44 2 38 54-8-32-34-32-6 14-42 32z') + eyes(110, 16, 9) + mouth(134, 'M53 2h14'),
  yui:
    p('c-hair', 'M20 80q-10 44 4 66h72q14-22 4-66z') + legs(290, 'c-leg', 20) + p('c-f', 'M8 134q52-26 104 0l6 162q-58 16-116 0z') + p('c-f2', 'M18 122q42-18 84 0l-2 24q-40 14-80 0zM74 138h18l4 62H78z') + p('c-f', 'M8 136Q-8 190 6 236l44 12 2-20-28-12zM112 136q16 54 2 100l-44 12-2-20 28-12z') + p('c-paper', 'M36 214h48v40H36z') + p('c-tie', 'M56 214h8v40h-8z') +
    face(84, 37, 42) + p('c-hair', 'M22 86q-4-40 38-42 42 2 38 42-14-20-38-20T22 86z') + p('c-tie', 'M18 66Q20 20 60 20t42 46q-42-16-84 0z') + eyes(88, 16, 10) + mouth(110),
  saki:
    legs(366, 'c-skin', 12) + p('c-tie', 'M32 302q28-12 56 0l14 72H18z') + p('c-tie', 'M32 304q-16 20-16 40l12 4 12-24zM88 304q16 20 16 40l-12 4-12-24z') +
    face(264, 38, 36) + p('c-hair', 'M20 264q-4-46 40-46t40 46q-18-18-40-16-22-2-40 16z') + '<circle class="c-hair" cx="16" cy="236" r="15"/><circle class="c-hair" cx="104" cy="236" r="15"/>' + eyes(268, 17, 10) + p('c-dark', 'M48 282q12 18 24 0z'),
};
