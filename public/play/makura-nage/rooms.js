/*
 * 部屋の順番。まねをする相手は、かならず前の部屋までのあなた。
 * past[i] は、i 番めの部屋であなたが勝ったときの動き。
 */
export const ROOMS = [
  { name: '梅の間', foes: () => [{ who: 0, hp: 6 }] },
  { name: '竹の間', foes: (p) => [{ who: 1, hp: 8, record: p[0] }] },
  { name: '松の間', foes: (p) => [{ who: 2, hp: 9, record: p[1] }] },
  { name: '鶴の間', foes: (p) => [{ who: 3, hp: 5, record: p[2] }, { who: 4, hp: 5, record: p[1] }] },
  { name: '大広間', foes: (p) => [3, 2, 1, 0].map((i, n) => ({ who: 5 + n, hp: 3, record: p[i] })) },
];
/** 6つめから先は、いちばん新しい3人 */
export function roomOf(i, past) {
  const r = ROOMS[i];
  if (r) return { name: r.name, foes: r.foes(past) };
  const hp = 3 + Math.floor((i - 5) / 3);
  return { name: `離れ ${i - 4}`, foes: [i - 1, i - 2, i - 3].map((k, n) => ({ who: (i * 3 + n) % 9, hp, record: past[k] })) };
}
