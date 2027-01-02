/* 生徒の顔。100×100 の絵。番号で髪と肌がちがう */
const SKIN = ['#f3c9a5', '#e5ae84', '#f7d7ba', '#cf9468'];
const HAIR = ['#2a2230', '#4b3023', '#1d2a3c', '#6b4129', '#39302b'];
const STYLE = [
  'M24 52C18 18 42 12 52 12s34 8 26 42c-4-12-10-16-16-20-12 8-26 10-34 6-2 4-3 8-4 12Z',
  'M22 70C14 20 36 10 50 10s38 10 28 60l-8-2c2-16 0-24-6-32-10 8-26 8-32 2-4 8-4 20-2 30Z',
  'M25 46C20 22 30 20 32 12c6 6 10 0 18-2 4 6 12 0 16 6 10 2 12 18 8 30-4-8-8-10-12-12-10 6-24 6-30 2-4 2-6 6-7 10Z',
  'M26 50C20 20 40 14 50 14s30 6 24 36c-6-14-14-18-24-18S32 36 26 50ZM9 42a10 10 0 1 1 20 0a10 10 0 1 1-20 0ZM71 42a10 10 0 1 1 20 0a10 10 0 1 1-20 0Z',
  'M25 48C22 18 46 10 60 14s20 18 14 34c-2-8-6-12-10-14C52 40 40 36 34 30c-2 8-7 10-9 18Z',
  'M24 48C22 20 40 14 50 14s28 6 26 34L68 34H32ZM44 14q6-14 12 0Z',
];
/** mood: like hate none liar / role: press chat */
export function face(i, mood, role) {
  const skin = SKIN[(i * 7 + 2) % 4], hair = HAIR[(i * 3 + 1) % 5], style = STYLE[(i * 11 + (i >> 2)) % 6];
  const line = (d, w = 3.5) => `<path d="${d}" fill="none" stroke="#2a2230" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const eyes = mood === 'like' ? line('M36 52q4-6 8 0M56 52q4-6 8 0') : mood === 'hate' ? line('M34 44l10 5M66 44l-10 5') + '<circle cx="40" cy="53" r="3.5" fill="#2a2230"/><circle cx="60" cy="53" r="3.5" fill="#2a2230"/>' : mood === 'liar' ? line('M34 51h12M54 51h12', 4.5) : '<circle cx="40" cy="51" r="3.8" fill="#2a2230"/><circle cx="60" cy="51" r="3.8" fill="#2a2230"/>';
  const mouth = role === 'chat' ? '<ellipse cx="50" cy="66" rx="9" ry="7" fill="#9c3b34"/>' : mood === 'like' ? '<path d="M39 61q11 15 22 0Z" fill="#9c3b34"/>' : mood === 'hate' ? line('M42 69q8-8 16 0') : mood === 'liar' ? line('M42 68l6-3 5 4 6-4') : line('M45 66h10');
  const prop = role === 'press' ? '<g transform="rotate(-8 74 84)"><rect x="56" y="70" width="38" height="28" rx="3" fill="#fff" stroke="#2a2230" stroke-width="2.500"/><path d="M61 77h28M61 84h17M61 90h17" stroke="#2a2230" stroke-width="3"/><rect x="82" y="82" width="8" height="10" fill="#e4432f"/></g>' : '';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M20 102c0-22 12-28 30-28s30 6 30 28Z" fill="#34477a"/><path d="M40 74l10 14 10-14Z" fill="#fff"/><path d="M42 66h16v10q-8 7-16 0Z" fill="${skin}"/><path d="M27 48q0-28 23-28t23 28-23 32-23-32Z" fill="${skin}"/>${eyes}${mouth}<path d="${style}" fill="${hair}"/>${prop}</svg>`.replaceAll('2.500', '2.5');
}
