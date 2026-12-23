/* できごとの札の絵。 */
const G = '<rect width="58" height="58" fill="SKY"/>';
const tree = (y) => `<path d="M29 58V${y + 8}" stroke="#6b4a36" stroke-width="6"/><circle cx="19" cy="${y + 6}" r="11" fill="#2f8a5b"/><circle cx="38" cy="${y + 6}" r="11" fill="#2f8a5b"/><circle cx="29" cy="${y - 1}" r="13" fill="#2f8a5b"/><circle cx="20" cy="${y + 19}" r="4" fill="#f2683c"/><circle cx="39" cy="${y + 19}" r="4" fill="#f2683c"/>`;
const PICS = {
  takaku: ['#cfeee6', tree(13) + '<path d="M50 34V16m-5 6 5-6 5 6" fill="none" stroke="#1d2430" stroke-width="3" stroke-linecap="round"/>'],
  hikuku: ['#cfeee6', '<rect y="46" width="58" height="12" fill="#3f9a68"/><path d="M8 43 34 36" stroke="#6b4a36" stroke-width="7"/><circle cx="41" cy="32" r="11" fill="#2f8a5b"/><circle cx="34" cy="26" r="9" fill="#2f8a5b"/><circle cx="24" cy="43" r="4" fill="#f2683c"/><circle cx="49" cy="43" r="4" fill="#f2683c"/>'],
  samuku: ['#c3cfe6', '<g stroke="#fff" stroke-width="4.5" stroke-linecap="round"><path d="M29 11v36M13 20l32 18M45 20 13 38"/></g>'],
  atataka: ['#fbe3b4', '<circle cx="29" cy="29" r="12" fill="#f2b233"/><g stroke="#f2b233" stroke-width="4.5" stroke-linecap="round"><path d="M29 7v5M29 46v5M7 29h5M46 29h5M14 14l3 3M41 41l3 3M44 14l-3 3M17 41l-3 3"/></g>'],
  uminosachi: ['#cfeee6', '<rect y="20" width="58" height="38" fill="#49b8c4"/><path d="M12 58c6-12-5-14 1-28M44 58c-6-10 5-12-1-24" stroke="#2f8a6b" stroke-width="5" fill="none"/><path d="M20 38c6-7 13-7 18 0-5 7-12 7-18 0Zm18 0 6-5v10Z" fill="#fff"/>'],
  hideri: ['#fbe3b4', '<rect y="36" width="58" height="22" fill="#cfb46a"/><path d="M8 58l8-10-4-12M30 58l-4-9 8-6-2-7M50 58l-6-11 6-11" stroke="#8c7338" stroke-width="3" fill="none"/><circle cx="42" cy="15" r="8" fill="#ee7d3a"/>'],
  kusa: ['#cfeee6', '<rect y="44" width="58" height="14" fill="#7dbb57"/><path d="M12 46 8 24M12 46l4-26M29 46l-6-28M29 46l3-32M29 46l9-24M46 46l-4-22M46 46l6-26" stroke="#4f9438" stroke-width="4.5" stroke-linecap="round"/>'],
  rakuban: ['#2a2340', '<path d="M0 0h58v26l-9 8-8-7-9 10-9-11-9 8-14-7Z" fill="#75689a"/><rect y="48" width="58" height="10" fill="#4a4066"/><path d="M29 38v6m-4-3 4 4 4-4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>'],
  kinoko: ['#2a2340', '<rect y="46" width="58" height="12" fill="#4a4066"/><g fill="#b9f3a0"><path d="M10 34a10 9 0 0 1 20 0ZM30 26a11 10 0 0 1 22 0Z"/><rect x="18" y="34" width="5" height="13"/><rect x="38" y="26" width="6" height="21"/></g>'],
  kaze: ['#d8ecf2', '<g stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"><path d="M13 52c-4-12 7-16 2-32M30 54c-5-14 8-20 1-42M46 52c-4-12 6-16 1-30"/></g><path d="M22 22q7-9 14 0q-7 5-14 0Z" fill="#2f6fde"/>'],
  jishin: ['#cfdff0', '<path d="M0 58V46h15V34h15V20h15V8h13v50Z" fill="#cf8353"/><path d="M34 58l-6-12 8-6-5-9" stroke="#1d2430" stroke-width="3" fill="none"/>'],
  kiba: ['#f4c9bd', '<path d="M7 20h44c0 18-9 25-22 25S7 38 7 20Z" fill="#1d2430"/><path d="M12 20h9l-4.5 12ZM25 20h9l-4.5 14ZM38 20h9l-4.5 12Z" fill="#fff"/>'],
  inseki: ['#2b3350', '<path d="M54 4 30 28" stroke="#ffb347" stroke-width="13" stroke-linecap="round"/><path d="M48 6 28 26" stroke="#ffe500" stroke-width="6" stroke-linecap="round"/><circle cx="24" cy="32" r="12" fill="#8b7768"/><circle cx="20" cy="30" r="3" fill="#6b5a4e"/><circle cx="28" cy="36" r="2.5" fill="#6b5a4e"/>'],
  hashika: ['#dfe9c8', '<circle cx="29" cy="29" r="13" fill="#8aa84a"/><g stroke="#8aa84a" stroke-width="4.5" stroke-linecap="round"><path d="M29 8v8M29 42v8M8 29h8M42 29h8M14 14l6 6M38 38l6 6M44 14l-6 6M20 38l-6 6"/></g><circle cx="25" cy="26" r="3" fill="#dfe9c8"/><circle cx="34" cy="32" r="2.5" fill="#dfe9c8"/>'],
  hashi: ['#cfeee6', '<rect y="34" width="58" height="24" fill="#5fb4d6"/><rect x="6" y="27" width="46" height="12" rx="6" fill="#8a5f42"/><circle cx="46" cy="33" r="4" fill="#c99a6f"/><path d="M20 27v-10l9 5-9 4" fill="#ffe500" stroke="#1d2430" stroke-width="2"/>'],
};
export const icon = (id) => {
  const [sky, body] = PICS[id];
  return `<svg viewBox="0 0 58 58" aria-hidden="true">${G.replace('SKY', sky)}${body}</svg>`;
};
