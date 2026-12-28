/** 「みんなで切る」の画面（紙に書くところ）。進め方は game.js、決まりは minna-logic.js。 */
import { PEOPLE, cutAll, look, outline } from './logic.js';
import { FACES, face, lace, middle, onPlate, slice, sizeOf } from './draw.js';
import { MOST, WISHES } from './minna-logic.js';

export const GUESTS = ['jii', 'baa', 'chichi', 'oba', 'ren', 'itoko', 'ane', 'otouto', 'imouto', 'bucho'];
export const nameOf = (id) => (id === 'ane' ? 'ねえちゃん' : PEOPLE[id].name);

/* カードの絵: その望みの人がよろこぶ1切れ */
const MARU = { shape: 'maru', berries: [[-66, -66], [66, -66], [-60, 74], [60, 74], [0, 92]], plate: null };
const PICTURES = {
  omoi: [{ ...MARU, plate: [0, -10, -12] }, [[-14, 78]]],
  ichigo: [{ ...MARU, berries: [[-66, -66], [66, -66], [-72, 30], [-26, 40], [22, 40], [70, 30], [-46, 86], [0, 94], [46, 86]] }, [[0, 4]]],
  ita: [{ ...MARU, plate: [0, 50, -8] }, [[0, 6]]],
  nashi: [MARU, [[12, -36], [-14, 34]]],
  togari: [{ ...MARU, berries: [[0, 84]] }, [[74, 0], [106, 0]]],
  fuchi: [MARU, [[0, 60]]],
};
const drawn = {};
export function cardPicture(id) {
  if (drawn[id]) return drawn[id];
  const [cake, cuts] = PICTURES[id];
  const pieces = cuts.reduce((p, [a, d]) => cutAll(p, { a, d }, cake, 9, 0).pieces, [look(outline(cake.shape), cake)]);
  const p = PEOPLE[WISHES.find((w) => w.id === id).who].take(pieces);
  const [w, h] = sizeOf(p);
  return (drawn[id] = onPlate(p, cake, Math.min(210 / w, 150 / h)));
}

const seat = (id, inner) => `<div class="seat">${face(id)}${inner}</div>`;
export const chooseHtml = (who) => `<h2 id="cardTitle">だれが切りますか</h2>
<div class="party">
  <div class="guests">${GUESTS.map((id) => { const i = who.indexOf(id); return `<button data-guest="${id}" aria-pressed="${i >= 0}"${i < 0 && who.length >= MOST ? ' disabled' : ''}>${face(id)}<span>${nameOf(id)}</span>${i >= 0 ? `<b>${i + 1}</b>` : ''}</button>`; }).join('')}</div>
  <ol class="how"><li>1人ずつ、ほしい1切れのカードを<b>ないしょで</b>見ます。</li><li>かわりばんこに切ります。切った人は、さいごに取ります。</li><li>だれが何を取ったかで、みんなのカードを読みます。</li></ol>
</div>
<div class="two"><button class="btn" data-close>やめる</button><button class="btn main" data-deal${who.length < 2 ? ' disabled' : ''}>${who.length < 2 ? 'すわる順に顔を押す' : `${who.length}人ではじめる`}</button></div>`;

/** わたす画面と、カード。open のときだけ、望みが出る。 */
export const passHtml = (id, wish, open, again) => `<h2 id="cardTitle">${open ? `${nameOf(id)}のカード` : 'カードをくばります'}</h2>
<div class="party pass" data-firm>${open ? `<div class="wish"><p>${WISHES[wish].text}</p>${cardPicture(WISHES[wish].id)}</div><p>${WISHES[wish].tell}を取ると<b>3点</b>、2番めなら1点。<br>おわりまで変わりません。人には言わないで。</p>` : `<div class="big">${face(id)}</div><p><b>${nameOf(id)}</b>に、わたしてください。<br>ほかの人は、見ないで。</p>`}</div>
<button class="btn main" data-${open ? 'seen' : 'look'} data-focus>${open ? (again ? 'しまう' : 'おぼえた') : 'カードを見る'}</button>`;

export const helpHtml = (who) => `<h2 id="cardTitle">みんなで切る</h2>
<div class="party"><ol class="how"><li>切った人は、さいごに取ります。どれが残るかを読んで切ります。</li><li>自分のカードでいちばんの1切れなら3点、2番めなら1点。同じカードの人がいるかもしれません。</li><li>点とカードは、おわりにひらきます。</li></ol>
<p>カードをわすれた人は、自分の顔を。</p><div class="guests">${who.map((id) => `<button data-again="${id}">${face(id)}<span>${nameOf(id)}</span></button>`).join('')}</div></div>
<button class="btn main" data-close data-focus>とじる</button>`;

/** おわり。1人ずつカードをひらく。at 人めまで見える。 */
export function openHtml({ who, hands, history }, points, at, word) {
  const sums = points.map((p) => p.reduce((a, b) => a + b, 0));
  const all = at === who.length;
  const top = Math.max(...sums);
  const row = (id, i) => {
    if (i >= at) return `<li>${face(id)}<div><p><b>${nameOf(id)}</b><span>？</span></p></div></li>`;
    const bits = history.map((h, k) => { const p = h.taken[i]; const [w, hh] = sizeOf(p); const n = points[i][k]; return `<span class="bitbox" data-n="${n}">${onPlate(p, h.cake, Math.min(44 / w, 32 / hh))}<i>${n}</i></span>`; }).join('');
    return `<li class="${all && sums[i] === top ? 'top' : ''}">${face(id)}<div><p><b>${nameOf(id)}</b><span>${WISHES[hands[i]].text}</span><strong>${sums[i]}<small>点</small></strong></p><div class="bits">${bits}</div></div></li>`;
  };
  const best = who.filter((_, i) => sums[i] === top);
  return `<h2 id="cardTitle">${all ? `${best.length > 1 ? `${best.length}人が同点` : `${nameOf(best[0])}の勝ち`} ${word(`${top}点`)}` : 'カードをひらきます'}</h2>
<div class="party" data-firm><ol class="opened">${who.map(row).join('')}</ol>${at === 0 ? '<p class="ask">ひらく前に、だれが何をほしかったか話してください。</p>' : ''}</div>
${all ? '<div class="two"><button class="btn" data-end>おわる</button><button class="btn main" data-more data-focus>カードをかえて</button></div>' : `<button class="btn main" data-turn data-focus>${nameOf(who[at])}のカード</button>`}`;
}

/** 送る絵の下がき（字は、あとでケーキの書体で書く）。 */
export const cellOf = (i, n) => { const cols = n <= 4 ? 2 : 3; const w = 1200 / cols; return { x: 40 + (i % cols) * w, y: 172 + Math.floor(i / cols) * 306, w }; };
export function photoSvg({ who, history }, points) {
  const cells = who.map((id, i) => {
    const { x, y } = cellOf(i, who.length);
    const k = points[i].indexOf(Math.max(...points[i])); // いちばん望みにかなった1切れ
    const h = history[k];
    const p = h.taken[i];
    const [w, hh] = sizeOf(p);
    const z = Math.min(170 / w, 112 / hh);
    const [mx, my] = middle(p.poly);
    return `<g transform="translate(${x} ${y})"><ellipse cx="240" cy="92" rx="122" ry="72" fill="#3f9fd8"/><ellipse cx="240" cy="80" rx="122" ry="72" fill="#fff"/><g transform="translate(240 70) scale(${z}) translate(${-mx} ${-my})">${slice(p, h.cake)}</g><svg width="128" height="128" viewBox="0 0 100 100">${FACES[id]}</svg></g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800"><g transform="translate(1120 30) scale(1.5)">${lace()}</g>${cells.join('')}</svg>`;
}
export function photoWords(c, { who, hands }, points) {
  const sums = points.map((p) => p.reduce((a, b) => a + b, 0));
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#0b3556';
  c.font = '400 58px Cream, sans-serif';
  c.fillText('こっそり、これがほしかった', 48, 104);
  who.forEach((id, i) => {
    const { x, y } = cellOf(i, who.length);
    c.fillStyle = '#0b3556';
    c.font = '400 40px Cream, sans-serif';
    c.fillText(WISHES[hands[i]].text, x + 6, y + 212);
    c.font = '400 28px Cream, sans-serif';
    c.fillText(`${nameOf(id)}　${sums[i]}点`, x + 6, y + 254);
  });
}
