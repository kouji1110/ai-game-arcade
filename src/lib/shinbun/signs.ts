/** The small signs a newspaper prints beside the day. */

/** The weather map's: a line for fine, a ring for cloudy, a star for snow, all black for rain, a dot for fog, a flag for wind. */
export function skySign(word: string): string {
  const inside = /^晴/.test(word) ? '<path d="M12 2v20"/>'
    : /^雪/.test(word) ? '<path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17"/>'
    : /^雨/.test(word) ? '<circle cx="12" cy="12" r="9" fill="currentColor"/>'
    : /^霧/.test(word) ? '<circle cx="12" cy="12" r="1.6" fill="currentColor"/>'
    : /^風/.test(word) ? '<path d="M6 17 18 7M18 7l-6-1M14.5 10l-5-1"/>'
    : '<circle cx="12" cy="12" r="5"/>';
  return `<circle cx="12" cy="12" r="10"/>${inside}`;
}

const MONTH = 29.53;
/** Tonight's moon, as large as it is lit: the light from the right while it grows. `age`: days since the new moon. */
export function moonSign(age: number): string {
  const turn = Math.cos((age / MONTH) * 2 * Math.PI);
  const edge = `A${(10 * Math.abs(turn)).toFixed(1)} 10 0 0 ${turn > 0 ? 0 : 1} 12 2Z`;
  const whole = age > MONTH / 2 ? ' transform="matrix(-1 0 0 1 24 0)"' : '';
  return `<g${whole}><path class="nip-dark" d="M12 2A10 10 0 0 0 12 22${edge}"/><path class="nip-lit" d="M12 2A10 10 0 0 1 12 22${edge}"/></g><circle cx="12" cy="12" r="10"/>`;
}
