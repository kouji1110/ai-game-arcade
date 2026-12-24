/** The ten toys of となり町, each on a 48×48 sheet. Flat colours of their own; they stand on a white tile. */
const L = '#15161a';
const line = `stroke="${L}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;

export const TOYS: readonly { name: string; art: string }[] = [
  {
    name: '左の長ぐつ',
    art: `<path ${line} fill="#d8432f" d="M22 6h17v34q0 4-4 4H9q-5 0-5-5.500 0-6 8-8l10-2.500z"/><path ${line} fill="#fff" d="M22 6h17v6H22z"/><path ${line} fill="none" d="M4.500 39H39"/>`,
  },
  {
    name: '部長',
    art: `<path ${line} fill="#c5d96a" d="M32 27q0-13 8-13t7 9q-1 5-7 6l-2 6z"/><path ${line} fill="#c5d96a" d="M7 34h8v8H7zM27 34h8v8h-8z"/><path ${line} fill="#3f7d46" d="M3 35q1-23 18-23t18 23z"/><path ${line} fill="none" d="M14 34l2-11h10l2 11M16 23l-6-5M26 23l6-5"/><circle cx="41.500" cy="20" r="1.800" fill="${L}"/><path ${line} fill="#d8432f" d="M36 29l4 1 .500 10-3 3-2.500-3z"/>`,
  },
  {
    name: '半分ずつの橋',
    art: `<path ${line} fill="#2f9e5c" d="M2 36V25Q12 11 24 11v11q-9 0-12 14z"/><path ${line} fill="#2f6fd6" d="M46 36V25Q36 11 24 11v11q9 0 12 14z"/><path ${line} fill="none" d="M4 17v-6M14 9V4M24 8V3M34 9V4M44 17v-6M2 42q4-3 8 0t8 0 8 0 8 0 8 0"/>`,
  },
  {
    name: '3分早い時計',
    art: `<path ${line} fill="#4a4d59" d="M21 30h6v13h-6zM14 43h20v3H14z"/><circle ${line} cx="24" cy="18" r="15.500" fill="#2f6fd6"/><circle ${line} cx="24" cy="18" r="11" fill="#fff"/><path ${line} fill="none" d="M24 10v8l6 3"/>`,
  },
  {
    name: 'みかん',
    art: `<path ${line} fill="#f7941d" d="M24 14c13-3 21 6 20 15s-9 15-20 15S5 38 4 29s7-18 20-15z"/><path ${line} fill="#3f9a4d" d="M24 14q2-11 15-10-3 11-15 10z"/><path ${line} fill="none" d="M24 14l-3-6"/>`,
  },
  {
    name: '雪だるま',
    art: `<circle ${line} cx="24" cy="33" r="12.500" fill="#fff"/><circle ${line} cx="24" cy="15" r="9" fill="#fff"/><path ${line} fill="#d8432f" d="M15 21q9 4 18 0v5q-9 4-18 0zM29 25l6 10-5 2-4-11z"/><path ${line} fill="#2f6fd6" d="M16 9l3-7h10l3 7z"/><circle cx="21" cy="14" r="1.600" fill="${L}"/><circle cx="28" cy="14" r="1.600" fill="${L}"/>`,
  },
  {
    name: 'ねこ',
    art: `<path ${line} fill="none" stroke-width="7" d="M34 41q12 1 9-12"/><path ${line} fill="#383a45" d="M12 45q-3-17 5-23l-4-6 1-13 8 7h6l8-7 1 13-4 6q8 6 5 23z"/><circle cx="20" cy="15" r="2.400" fill="#ffe500"/><circle cx="30" cy="15" r="2.400" fill="#ffe500"/><path d="M23 19h4l-2 2.500z" fill="#f2a0a0"/>`,
  },
  {
    name: '3番バス',
    art: `<path ${line} fill="${L}" d="M9 35h8v6H9zM31 35h8v6h-8z"/><rect ${line} x="2" y="10" width="44" height="27" rx="7" fill="#f4e6bd"/><path ${line} fill="#9fd0ea" d="M7 15h9v10H7zM19 15h9v10h-9zM31 15h11v10H31z"/><path ${line} fill="#d8432f" d="M2 28h44v5H2z"/>`,
  },
  {
    name: '鐘',
    art: `<path ${line} fill="none" d="M20 9q0-6 4-6t4 6"/><path ${line} fill="#b98a3a" d="M11 39V23q0-15 13-15t13 15v16z"/><path ${line} fill="#d8ab55" d="M7 39h34v6H7z"/><path ${line} fill="none" d="M11 30h26M24 8v22"/><circle cx="24" cy="22" r="3.500" fill="#d8ab55" ${line}/>`,
  },
  {
    name: 'かさ',
    art: `<path ${line} fill="none" stroke-width="3" d="M24 24v16q0 5-5 5t-5-5"/><path ${line} fill="#8a56c2" d="M3 26Q5 6 24 6t21 20q-3.500-4-7-4t-7 4q-3.500-4-7-4t-7 4q-3.500-4-7-4t-7 4z"/><path ${line} fill="none" d="M24 6V2"/>`,
  },
];
export const toySvg = (i: number) => `<svg viewBox="0 0 48 48" aria-hidden="true">${TOYS[i]!.art}</svg>`;
