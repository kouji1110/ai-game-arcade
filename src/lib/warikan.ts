/** 「もめない割り勘」の計算。合計が1円もずれないように、端数を持つ人を決める。 */

export type Share = 'more' | 'normal' | 'less';
export type Unit = 1 | 10 | 100 | 500;

export const UNITS: readonly Unit[] = [1, 10, 100, 500];
export const MAX_PEOPLE = 20;
export const MAX_TOTAL = 1_000_000_000;

/** 重みは10倍の整数で持つ（1.3 / 1 / 0.7）。小数の誤差を出さないため。 */
const WEIGHT: Record<Share, number> = { more: 13, normal: 10, less: 7 };

export interface Person {
  name: string;
  drank: boolean;
  share: Share;
}

export interface Input {
  total: number;
  drinks: number;
  people: Person[];
  /** 幹事の番号。いなければ -1。 */
  organizer: number;
  unit: Unit;
}

export interface Line {
  name: string;
  amount: number;
  base: number;
  drink: number;
  /** 端数として足された分。 */
  extra: number;
  reason: string;
}

export interface Result {
  lines: Line[];
  total: number;
  leftover: number;
  /** 端数を持った人の番号。端数が0なら -1。 */
  absorber: number;
  /** 端数を持った理由の呼び名（「幹事の」など）。 */
  absorberRole: 'organizer' | 'more' | 'first' | 'none';
  /** 飲んだ人がいて、お酒代を分けたか。 */
  drinkSplit: boolean;
}

export function yen(n: number): string {
  return `${n.toLocaleString('ja-JP')}円`;
}

export function displayName(name: string, index: number): string {
  const t = name.trim();
  if (t) return t;
  return index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
}

export function validate(input: Input): string | null {
  const { total, drinks, people, organizer, unit } = input;
  if (!Number.isInteger(total) || total < 1) return '合計金額は1円以上の整数で入れてください。';
  if (total > MAX_TOTAL) return '合計金額が大きすぎます。';
  if (!Number.isInteger(drinks) || drinks < 0) return 'お酒の代金は0円以上の整数で入れてください。';
  if (drinks > total) return 'お酒の代金が合計より大きくなっています。';
  if (!Array.isArray(people) || people.length < 1) return '人数は1人以上にしてください。';
  if (people.length > MAX_PEOPLE) return `人数は${MAX_PEOPLE}人までです。`;
  if (people.some((p) => !(p.share in WEIGHT))) return '出す量の指定が正しくありません。';
  if (!Number.isInteger(organizer) || organizer < -1 || organizer >= people.length) return '幹事の指定が正しくありません。';
  if (!UNITS.includes(unit)) return 'まるめ単位が正しくありません。';
  return null;
}

/** 計算する。入力が正しくなければ、エラーの文を返す。 */
export function calculate(input: Input): Result | string {
  const err = validate(input);
  if (err) return err;
  const { total, people, organizer, unit } = input;
  const n = people.length;
  const w = people.map((p) => WEIGHT[p.share]);
  const drinkerW = people.map((p, i) => (p.drank ? w[i]! : 0));
  const sumW = w.reduce((a, b) => a + b, 0);
  const sumD = drinkerW.reduce((a, b) => a + b, 0);
  // 飲んだ人がいなければ、お酒代もふつうの代金に混ぜる。
  const drinkSplit = sumD > 0 && input.drinks > 0;
  const drinks = drinkSplit ? input.drinks : 0;
  const base = total - drinks;

  const lines: Line[] = people.map((p, i) => {
    const baseExact = (base * w[i]!) / sumW;
    const drinkExact = drinkSplit ? (drinks * drinkerW[i]!) / sumD : 0;
    // 分母をそろえた整数で切り下げる（小数の誤差を避ける）。
    const num = drinkSplit ? base * w[i]! * sumD + drinks * drinkerW[i]! * sumW : base * w[i]!;
    const den = drinkSplit ? sumW * sumD : sumW;
    const amount = Math.floor(Math.floor(num / den) / unit) * unit;
    return {
      name: displayName(p.name, i),
      amount,
      base: Math.round(baseExact),
      drink: Math.round(drinkExact),
      extra: 0,
      reason: '',
    };
  });

  const sum = lines.reduce((a, l) => a + l.amount, 0);
  const leftover = total - sum;
  let absorber = -1;
  let absorberRole: Result['absorberRole'] = 'none';
  if (leftover > 0) {
    if (organizer >= 0) {
      absorber = organizer;
      absorberRole = 'organizer';
    } else if (people.some((p) => p.share === 'more')) {
      absorber = people.findIndex((p) => p.share === 'more');
      absorberRole = 'more';
    } else {
      absorber = 0;
      absorberRole = 'first';
    }
    lines[absorber]!.amount += leftover;
    lines[absorber]!.extra = leftover;
  }

  // 理由の文。ふつうの人が飲んだときのお酒代を目安に、差を言う。
  const normalDrink = drinkSplit ? Math.round((drinks * 10) / sumD) : 0;
  lines.forEach((l, i) => {
    const p = people[i]!;
    const parts: string[] = [];
    if (drinkSplit && !p.drank) {
      parts.push(
        normalDrink > 0
          ? `お酒を飲まなかったので、飲んだ人より${yen(normalDrink)}少ない`
          : 'お酒を飲まなかったので、お酒の分はなし',
      );
    } else if (drinkSplit && p.drank) {
      parts.push(`お酒を飲んだので、お酒の分${yen(l.drink)}を含む`);
    }
    if (p.share === 'more') parts.push('多めに出す');
    if (p.share === 'less') parts.push('少なめにする');
    if (l.extra > 0) {
      const who = absorberRole === 'organizer' ? '幹事として' : '';
      parts.push(`${who}端数の${yen(l.extra)}を持つ`);
    }
    if (parts.length === 0) parts.push(n === 1 ? 'ひとりで全部' : 'みんなと同じ');
    l.reason = parts.join('。');
  });

  return { lines, total, leftover, absorber, absorberRole, drinkSplit };
}

/** グループのトークに貼る文。 */
export function chatMessage(result: Result, people: readonly Person[]): string {
  const rows = result.lines.map((l, i) => {
    const p = people[i]!;
    const marks: string[] = [];
    if (result.drinkSplit && !p.drank) marks.push('お酒なし');
    if (p.share === 'more') marks.push('多め');
    if (p.share === 'less') marks.push('少なめ');
    return `${l.name} ${yen(l.amount)}${marks.length ? `（${marks.join('・')}）` : ''}`;
  });
  const out = [`割り勘です（合計 ${yen(result.total)}）`, ...rows];
  if (result.leftover > 0 && result.absorber >= 0) {
    const name = result.lines[result.absorber]!.name;
    const who =
      result.absorberRole === 'organizer' ? `幹事の${name}` : name;
    out.push(`端数の${yen(result.leftover)}は、${who}が持ちます`);
  }
  return out.join('\n');
}

/** 「例を入れて試す」用。 */
export const EXAMPLE: Input = {
  total: 18340,
  drinks: 7200,
  people: [
    { name: 'たろう', drank: true, share: 'more' },
    { name: 'はなこ', drank: false, share: 'normal' },
    { name: 'けん', drank: true, share: 'normal' },
    { name: 'ミキ', drank: false, share: 'less' },
  ],
  organizer: 0,
  unit: 100,
};
