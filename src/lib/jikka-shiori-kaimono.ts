/**
 * What to buy for the days of 「実家のしおり」: a dish for every meal, how many eat, and out of these one list in the order
 * one walks through a shop. The amounts are rules of thumb for guests, compared over recipes on 2026-12-26: a little more
 * than for a weekday. Kept only in the visitor's browser, so DISHES may change their order only together with `readMenu`:
 * a menu holds their names (`id`), never their place.
 */
export const AISLES = ['野菜・くだもの', '魚とねりもの', '肉', '豆腐・卵・牛乳', '米・もち・めん', '調味料'] as const;
type Unit = 'g' | '合' | '枚' | '個' | '本' | '玉' | '丁' | '袋' | '束' | '切れ' | '尾' | 'パック' | '箱';
interface Good {
  name: string;
  aisle: number;
  unit: Unit;
  /** The smallest piece one can buy (of 白菜 a quarter). Default 1; grams go by 50 and, from 500 on, by 100. */
  step?: number;
  /** Has to be bought on the day it is eaten. */
  today?: boolean;
}
export const GOODS = {
  hakusai: { name: '白菜', aisle: 0, unit: '玉', step: 0.25 },
  negi: { name: '長ねぎ', aisle: 0, unit: '本' },
  shungiku: { name: '春菊', aisle: 0, unit: '束' },
  kinoko: { name: 'きのこ', aisle: 0, unit: '袋' },
  daikon: { name: '大根', aisle: 0, unit: '本', step: 0.5 },
  ninjin: { name: 'にんじん', aisle: 0, unit: '本' },
  tamanegi: { name: '玉ねぎ', aisle: 0, unit: '個' },
  jagaimo: { name: 'じゃがいも', aisle: 0, unit: '個' },
  kyuri: { name: 'きゅうり', aisle: 0, unit: '本' },
  ohba: { name: '大葉', aisle: 0, unit: '束' },
  mitsuba: { name: '三つ葉', aisle: 0, unit: '束' },
  piman: { name: 'ピーマン', aisle: 0, unit: '個' },
  kyabetsu: { name: 'キャベツ', aisle: 0, unit: '玉', step: 0.25 },
  mikan: { name: 'みかん', aisle: 0, unit: '個' },
  sashimi: { name: '刺身', aisle: 1, unit: 'g', today: true },
  tara: { name: 'たらの切り身', aisle: 1, unit: '切れ' },
  sake: { name: '塩ざけ', aisle: 1, unit: '切れ' },
  ebi: { name: 'えび', aisle: 1, unit: '尾' },
  ebiten: { name: 'えび天', aisle: 1, unit: '本', today: true },
  kani: { name: 'かに（殻つき）', aisle: 1, unit: 'g' },
  chikuwa: { name: 'ちくわ', aisle: 1, unit: '本' },
  satsuma: { name: 'さつま揚げ', aisle: 1, unit: '枚' },
  kamaboko: { name: 'かまぼこ', aisle: 1, unit: '本' },
  datemaki: { name: 'だて巻き', aisle: 1, unit: '本' },
  kobumaki: { name: '昆布巻き', aisle: 1, unit: '個' },
  sukiyaki: { name: '牛肉（すき焼き用）', aisle: 2, unit: 'g' },
  shabu: { name: '豚肉（しゃぶしゃぶ用）', aisle: 2, unit: 'g' },
  yakiniku: { name: '焼き肉用の肉', aisle: 2, unit: 'g' },
  bara: { name: '豚ばら（薄切り）', aisle: 2, unit: 'g' },
  koma: { name: '豚こま', aisle: 2, unit: 'g' },
  tori: { name: '鶏もも肉', aisle: 2, unit: 'g' },
  ham: { name: 'ハム', aisle: 2, unit: '枚' },
  tofu: { name: '豆腐', aisle: 3, unit: '丁' },
  yakidofu: { name: '焼き豆腐', aisle: 3, unit: '丁' },
  shirataki: { name: 'しらたき', aisle: 3, unit: '袋' },
  konnyaku: { name: 'こんにゃく', aisle: 3, unit: '枚' },
  age: { name: '油あげ', aisle: 3, unit: '枚' },
  tamago: { name: '卵', aisle: 3, unit: '個' },
  natto: { name: '納豆', aisle: 3, unit: 'パック' },
  gyunyu: { name: '牛乳（1L）', aisle: 3, unit: '本' },
  kuromame: { name: '黒豆', aisle: 3, unit: 'g' },
  kinton: { name: 'くりきんとん', aisle: 3, unit: 'g' },
  kome: { name: '米', aisle: 4, unit: '合' },
  mochi: { name: '切りもち', aisle: 4, unit: '個' },
  soba: { name: 'そば（かわいた麺）', aisle: 4, unit: 'g' },
  udon: { name: 'うどん', aisle: 4, unit: '玉' },
  pan: { name: '食パン（6枚切り）', aisle: 4, unit: '枚' },
  okokona: { name: 'お好み焼き粉', aisle: 4, unit: 'g' },
  nori: { name: '焼きのり（大きいまま）', aisle: 4, unit: '枚' },
  warishita: { name: 'すき焼きのたれ', aisle: 5, unit: '本' },
  ponzu: { name: 'ポン酢', aisle: 5, unit: '本' },
  nabetsuyu: { name: '鍋つゆ', aisle: 5, unit: '袋' },
  odenmoto: { name: 'おでんのつゆ（4人ぶん）', aisle: 5, unit: '袋' },
  okosauce: { name: 'お好み焼きソース', aisle: 5, unit: '本' },
  roux: { name: 'カレールー（8皿ぶん）', aisle: 5, unit: '箱' },
  tare: { name: '焼き肉のたれ', aisle: 5, unit: '本' },
  sushizu: { name: 'すし酢', aisle: 5, unit: '本' },
  mentsuyu: { name: 'めんつゆ', aisle: 5, unit: '本' },
} as const satisfies Record<string, Good>;
export type GoodId = keyof typeof GOODS;

/** What one grown-up eats of it; a child counts as half, or, with `true`, as one (one egg is one egg). */
type Part = [GoodId, number, true?];
export interface Dish {
  id: string;
  name: string;
  parts: readonly Part[];
}
export const MOCHI = 2;
export const MIKAN = 2;
export const DISHES: readonly Dish[] = [
  { id: 'sukiyaki', name: 'すき焼き', parts: [['sukiyaki', 150], ['yakidofu', 0.33], ['negi', 0.5], ['shirataki', 0.33], ['hakusai', 0.08], ['shungiku', 0.3], ['kinoko', 0.3], ['tamago', 1, true], ['kome', 0.5], ['udon', 0.25], ['warishita', 0.2]] },
  { id: 'shabu', name: 'しゃぶしゃぶ', parts: [['shabu', 150], ['hakusai', 0.08], ['tofu', 0.25], ['negi', 0.5], ['kinoko', 0.3], ['kome', 0.75], ['ponzu', 0.15]] },
  { id: 'nabe', name: '寄せ鍋', parts: [['tori', 80], ['tara', 1], ['hakusai', 0.08], ['tofu', 0.25], ['negi', 0.5], ['kinoko', 0.3], ['nabetsuyu', 0.3], ['kome', 0.5]] },
  { id: 'temaki', name: '手巻きずし', parts: [['kome', 0.75], ['sashimi', 100], ['nori', 2.5], ['kyuri', 0.5], ['tamago', 0.5], ['ohba', 0.3], ['sushizu', 0.08]] },
  { id: 'yakiniku', name: '焼き肉', parts: [['yakiniku', 200], ['tamanegi', 0.25], ['piman', 1], ['kyabetsu', 0.06], ['kome', 1], ['tare', 0.15]] },
  { id: 'curry', name: 'カレー', parts: [['kome', 1], ['koma', 60], ['tamanegi', 0.5], ['jagaimo', 0.5], ['ninjin', 0.25], ['roux', 0.125]] },
  { id: 'oden', name: 'おでん', parts: [['daikon', 0.15], ['tamago', 1, true], ['konnyaku', 0.25], ['chikuwa', 1], ['satsuma', 1], ['kome', 0.5], ['odenmoto', 0.25]] },
  { id: 'kani', name: 'かに鍋', parts: [['kani', 300], ['hakusai', 0.08], ['tofu', 0.25], ['negi', 0.5], ['kinoko', 0.3], ['ponzu', 0.15], ['kome', 0.5]] },
  { id: 'okonomi', name: 'お好み焼き', parts: [['kyabetsu', 0.12], ['okokona', 60], ['bara', 60], ['tamago', 1, true], ['okosauce', 0.12]] },
  { id: 'soba', name: '年こしそば', parts: [['soba', 80], ['ebiten', 1, true], ['negi', 0.2], ['kamaboko', 0.1], ['mentsuyu', 0.07]] },
  { id: 'osechi', name: 'おせちとお雑煮', parts: [['mochi', 1], ['tori', 40], ['daikon', 0.06], ['ninjin', 0.1], ['mitsuba', 0.15], ['kamaboko', 0.2], ['datemaki', 0.15], ['kobumaki', 1, true], ['ebi', 1, true], ['kuromame', 30], ['kinton', 40]] },
  { id: 'zoni', name: 'お雑煮だけ', parts: [['mochi', 1], ['tori', 40], ['daikon', 0.06], ['ninjin', 0.1], ['mitsuba', 0.15], ['kamaboko', 0.08]] },
  { id: 'gohan', name: 'ごはんとみそ汁', parts: [['kome', 0.5], ['sake', 1], ['natto', 1, true], ['tofu', 0.15], ['age', 0.25], ['negi', 0.1]] },
  { id: 'pan', name: 'パンと卵', parts: [['pan', 2], ['tamago', 1, true], ['ham', 2], ['gyunyu', 0.2, true]] },
  { id: 'udon', name: 'うどん', parts: [['udon', 1], ['age', 1], ['negi', 0.2], ['tamago', 1, true], ['mentsuyu', 0.07]] },
  { id: 'nokori', name: '残りもの', parts: [] },
  { id: 'soto', name: '外で食べる・出前', parts: [] },
  { id: 'nashi', name: '食べない', parts: [] },
];
const dishOf = (id: string): Dish | undefined => DISHES.find((d) => d.id === id);

export const TIMES = ['朝', '昼', '夜', '夜ふけ'] as const;
export interface Meal {
  day: number;
  time: number;
  dish: string;
}
/** 31 December is day 3 of the booklet (DAYS in jikka-shiori.ts); only that night has a fourth meal. */
const EVE = 3;
const USUAL: Record<string, string> = {
  '3.2': 'temaki', '3.3': 'soba', '4.0': 'osechi', '4.1': 'nokori', '4.2': 'sukiyaki', '5.0': 'zoni', '5.1': 'udon', '5.2': 'nabe', '6.0': 'pan', '6.1': 'nokori', '6.2': 'curry',
};
const PLAIN = ['gohan', 'udon', 'nabe'] as const;
/** Every meal from the evening one comes to the day one leaves (its evening is empty until somebody fills it), with what the family changed. */
export function mealsOf(from: number, to: number, changed: Record<string, string> = {}): Meal[] {
  const out: Meal[] = [];
  for (let day = from; day <= to; day++)
    for (let time = 0; time < TIMES.length; time++) {
      if (time === 3 && day !== EVE) continue;
      if (day === from && time < 2) continue;
      const key = `${day}.${time}`;
      const dish = changed[key];
      out.push({ day, time, dish: dish && dishOf(dish) ? dish : (day === to && from !== to && time > 1 ? 'nashi' : (USUAL[key] ?? PLAIN[time]!)) });
    }
  return out;
}

export interface Eaters {
  a: number;
  k: number;
}
export const SIZES = [{ name: '少なめ', by: 0.8 }, { name: 'ふつう', by: 1 }, { name: 'たっぷり', by: 1.25 }] as const;
export interface Wish {
  size: number;
  mochi: number;
  mikan: number;
}
export const usualWish = (): Wish => ({ size: 1, mochi: MOCHI, mikan: MIKAN });
export interface Line {
  id: GoodId;
  name: string;
  aisle: number;
  amount: string;
  /** The days it is eaten. */
  days: number[];
  today: boolean;
}

/** 0.25 of a cabbage is 「1/4玉」, 1.5 radishes 「1本と半分」, 1800 grams 「1.8kg」. */
export function amountOf(n: number, good: Good): string {
  if (good.unit === 'g') {
    const step = n > 500 ? 100 : 50;
    const g = Math.ceil(n / step - 1e-6) * step;
    return g >= 1000 ? `${g / 1000}kg` : `${g}g`;
  }
  const step = good.step ?? 1;
  const v = Math.ceil(n / step - 1e-6) * step;
  if (good.unit === '合') return `${v}合（${Math.round(v * 1.5) / 10}kg）`;
  const whole = Math.floor(v);
  const part = v - whole;
  const bit = part === 0.5 ? '半分' : part ? `${part * 4}/4` : '';
  if (!whole) return bit === '半分' ? bit : `${bit}${good.unit}`;
  return `${whole}${good.unit}${bit ? `と${bit}` : ''}`;
}

export function listOf(meals: readonly Meal[], who: Eaters, wish: Wish): Line[] {
  const need = new Map<GoodId, { n: number; days: Set<number> }>();
  const add = (id: GoodId, n: number, day: number) => {
    const had = need.get(id) ?? { n: 0, days: new Set<number>() };
    had.n += n;
    had.days.add(day);
    need.set(id, had);
  };
  const by = SIZES[wish.size]!.by;
  for (const m of meals)
    for (const [id, each, same] of dishOf(m.dish)?.parts ?? []) {
      if (id === 'mochi') add(id, wish.mochi * (who.a + who.k / 2), m.day);
      // One prawn each stays one each, however hungry they are.
      else if (same) add(id, each * (who.a + who.k), m.day);
      else add(id, each * by * (who.a + who.k / 2), m.day);
    }
  for (const day of new Set(meals.map((m) => m.day))) add('mikan', wish.mikan * (who.a + who.k), day);
  return (Object.keys(GOODS) as GoodId[]).flatMap((id) => {
    const got = need.get(id);
    if (!got || got.n <= 0) return [];
    const good: Good = GOODS[id];
    return [{ id, name: good.name, aisle: good.aisle, amount: amountOf(got.n, good), days: [...got.days].sort((x, y) => x - y), today: !!good.today }];
  });
}

/** The list as it is sent: shelf by shelf, without what is at home already. */
export function asText(lines: readonly Line[], have: ReadonlySet<string>, title: string, nameDay: (day: number) => string, meals: readonly Meal[]): string {
  const out = [title];
  AISLES.forEach((aisle, i) => {
    const here = lines.filter((l) => l.aisle === i && !have.has(l.id));
    if (here.length) out.push('', `【${aisle}】`, ...here.map((l) => `□ ${l.name} ${l.amount}${l.today ? `（${l.days.map(nameDay).join('・')}に買う）` : ''}`));
  });
  // Whoever goes to the shop wants to know what it is for.
  const eaten = meals.filter((m) => m.dish !== 'nashi');
  if (eaten.length) out.push('', '【食べるもの】', ...eaten.map((m) => `${nameDay(m.day)} ${TIMES[m.time]}　${dishOf(m.dish)!.name}`));
  return out.join('\n');
}

/* ---------- what this browser keeps ---------- */
export interface Kept {
  menu: Record<string, string>;
  have: string[];
  wish: Wish;
  /** People counted here by hand, and for which people of the booklet (「6.2」) that was. */
  who: (Eaters & { of: string }) | null;
}
const whole = (v: unknown, min: number, max: number, or: number): number => (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : or);
export function readKept(raw: unknown): Kept {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const wish = (o.wish && typeof o.wish === 'object' ? o.wish : {}) as Record<string, unknown>;
  const who = (o.who && typeof o.who === 'object' ? o.who : {}) as Record<string, unknown>;
  const menu = Object.entries(o.menu && typeof o.menu === 'object' ? o.menu : {}).filter(([k, v]) => /^\d\.[0-3]$/.test(k) && typeof v === 'string' && dishOf(v));
  return {
    menu: Object.fromEntries(menu) as Record<string, string>,
    have: Array.isArray(o.have) ? o.have.filter((id) => typeof id === 'string' && id in GOODS) : [],
    wish: { size: whole(wish.size, 0, SIZES.length - 1, 1), mochi: whole(wish.mochi, 1, 9, MOCHI), mikan: whole(wish.mikan, 0, 9, MIKAN) },
    who: typeof who.of === 'string' ? { a: whole(who.a, 0, 30, 0), k: whole(who.k, 0, 30, 0), of: who.of } : null,
  };
}
