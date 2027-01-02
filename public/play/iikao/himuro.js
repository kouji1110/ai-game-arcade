/* 氷室さん。100×100 の絵。何も約束しない人 */
const line = (d, w = 3.2) => `<path d="${d}" fill="none" stroke="#1b2440" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** mood: calm いつも、tell 話している、none 言うことがない */
export const himuro = (mood = 'calm') => `<svg viewBox="0 0 100 100" aria-hidden="true">
<path d="M17 100V46C17 18 32 8 50 8s33 10 33 38v54Z" fill="#1b2440"/>
<path d="M28 100q2-13 22-13t22 13Z" fill="#fff"/><path d="M44 88l6 7 6-7v12H44Z" fill="#2f6fc0"/>
<path d="M43 74h14v12q-7 7-14 0Z" fill="#dfae8b"/>
<path d="M29 44q0-14 21-14t21 14v14c0 15-11 23-21 23S29 73 29 58Z" fill="#f7d7ba"/>
<path d="M27 50V33C33 21 67 21 73 33v17l-4-11H31Z" fill="#1b2440"/>
${mood === 'none' ? line('M36 55h9M55 55h9') : '<circle cx="40.5" cy="54" r="2.9" fill="#1b2440"/><circle cx="59.5" cy="54" r="2.9" fill="#1b2440"/>'}
<path d="M31.5 47.5h17v11q-8.5 6-17 0ZM51.5 47.5h17v11q-8.5 6-17 0ZM48.5 51h3" fill="none" stroke="#2f6fc0" stroke-width="2.6" stroke-linejoin="round"/>
${mood === 'tell' ? '<ellipse cx="50" cy="71" rx="5" ry="3.6" fill="#9c3b34"/>' : mood === 'none' ? line('M46 72l3-1.5 3 2 2-1.5', 2.8) : line('M46 71h8', 2.8)}
${mood === 'none' ? '<path d="M78 24q7 10 0 13-7-3 0-13Z" fill="#8fd0f5"/>' : ''}</svg>`;
