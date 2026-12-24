/** The coins of lab/osaki.astro, drawn once as SVG: both sides are the same silver, told apart by what is struck on them. */
import type { Coin } from '../../lib/lab/osaki';

export const coinSvg = (c: Coin) => `<svg class="os-coin" viewBox="0 0 40 40" aria-hidden="true"><use href="#os-${c}"/></svg>`;
export const coinsSvg = (list: readonly Coin[]) => list.map(coinSvg).join('');
