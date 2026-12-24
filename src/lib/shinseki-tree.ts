/** 家系図を、どこに座布団を置くかに直す。col は横、row は世代（上が年上の世代）。 */
import { nameOf, type World } from './shinseki';

export interface Seat {
  key: string;
  /** わたし、たどった人、間にいる（押していない）親。 */
  kind: 'me' | 'person' | 'ghost';
  id: number | null;
  col: number;
  row: number;
  label: string;
  sex: 'm' | 'f' | null;
}
export interface Cord {
  key: string;
  kind: 'blood' | 'marriage';
  /** 折れ線の点。[col, row]。 */
  points: [number, number][];
}
export interface Tree {
  seats: Seat[];
  cords: Cord[];
  /** いまの人の座布団の key。 */
  here: string;
}

const vacant = (seats: readonly Seat[], col: number, row: number): boolean => !seats.some((s) => s.row === row && Math.abs(s.col - col) < 1);

/** 空いている席を、好きな向きから順にさがす。 */
function free(seats: readonly Seat[], col: number, row: number, way: 1 | -1): number {
  const taken = (c: number) => !vacant(seats, c, row);
  for (let k = 0; ; k++) {
    if (!taken(col + k * way)) return col + k * way;
    if (k > 0 && !taken(col - k * way)) return col - k * way;
  }
}

export function layout(world: World): Tree {
  const seats: Seat[] = [];
  const of = new Map<number, Seat>();
  const me = world.walk[0]!;
  world.walk.forEach((id, i) => {
    if (of.has(id)) return;
    let col = 0;
    let row = 0;
    if (i > 0) {
      const prev = of.get(world.walk[i - 1]!)!;
      const step = world.path[i - 1]!;
      let way: 1 | -1 = 1;
      col = prev.col;
      row = prev.row;
      if (step === 'f') [col, row, way] = [prev.col - 0.5, row - 1, -1];
      else if (step === 'm') [col, row] = [prev.col + 0.5, row - 1];
      else if (step === 's' || step === 'd') row += 1;
      else {
        way = step === 'a' || step === 'n' || step === 'h' ? -1 : 1;
        // 好きな側のとなりがふさがっていて、反対側のとなりが空いていれば、そちらへ（夫婦の間に割りこまない）。
        if (!vacant(seats, col + way, row) && vacant(seats, col - way, row)) way = way === 1 ? -1 : 1;
        col += way;
      }
      col = free(seats, col, row, way);
    }
    const seat: Seat = {
      key: `p${id}`,
      kind: id === me ? 'me' : 'person',
      id,
      col,
      row,
      label: id === me ? 'わたし' : nameOf(world, me, id).short,
      sex: world.people[id]!.sex,
    };
    seats.push(seat);
    of.set(id, seat);
  });

  // 同じ親を持つ人をまとめる。親がどちらも出ていなければ、間の親の座布団を1枚置く。
  const families = new Map<string, number[]>();
  for (const id of of.keys()) {
    const parents = world.people[id]!.parents;
    if (parents.length === 0) continue;
    const key = [...parents].sort((a, b) => a - b).join('-');
    families.set(key, [...(families.get(key) ?? []), id]);
  }
  const cords: Cord[] = [];
  let n = 0;
  for (const [key, children] of families) {
    const parents = key.split('-').map(Number);
    let shown = parents.flatMap((p) => of.get(p) ?? []);
    if (shown.length === 0) {
      if (children.length < 2) continue;
      const kids = children.map((c) => of.get(c)!);
      const row = kids[0]!.row - 1;
      const mid = (Math.min(...kids.map((s) => s.col)) + Math.max(...kids.map((s) => s.col))) / 2;
      const ghost: Seat = {
        key: `g${key}`,
        kind: 'ghost',
        id: null,
        col: free(seats, mid, row, 1),
        row,
        label: grand(world, me, parents),
        sex: null,
      };
      seats.push(ghost);
      shown = [ghost];
    }
    const fromCol = shown.reduce((sum, s) => sum + s.col, 0) / shown.length;
    const fromRow = shown[0]!.row;
    const busRow = fromRow + 0.5 + ((n++ % 3) - 1) * 0.05;
    for (const c of children) {
      const kid = of.get(c)!;
      cords.push({ key: `c${key}-${c}`, kind: 'blood', points: [[fromCol, fromRow], [fromCol, busRow], [kid.col, busRow], [kid.col, kid.row]] });
    }
  }
  for (const seat of of.values()) {
    const s = world.people[seat.id!]!.spouse;
    const mate = s === null ? undefined : of.get(s);
    if (!mate || seat.id! > mate.id!) continue;
    const near = seat.row === mate.row && Math.abs(seat.col - mate.col) <= 1;
    cords.push({
      key: `m${seat.id}-${mate.id}`,
      kind: 'marriage',
      points: near ? [[seat.col, seat.row], [mate.col, mate.row]] : [[seat.col, seat.row], [seat.col, seat.row - 0.46], [mate.col, seat.row - 0.46], [mate.col, mate.row]],
    });
  }
  return { seats, cords, here: `p${world.walk.at(-1)!}` };
}

/** 間の親の呼び名: まとめて言える名があれば、それを。なければ「親」。 */
function grand(world: World, me: number, parents: readonly number[]): string {
  const [a, b] = parents.map((p) => nameOf(world, me, p).label);
  const pair: Readonly<Record<string, string>> = {
    '父|母': '父と母',
    '義理の父|義理の母': '義父母',
    '祖父|祖母': '祖父母',
    'ひいおじいさん|ひいおばあさん': '曾祖父母',
    'ひいひいおじいさん|ひいひいおばあさん': '高祖父母',
  };
  return pair[`${a}|${b}`] ?? '親';
}
