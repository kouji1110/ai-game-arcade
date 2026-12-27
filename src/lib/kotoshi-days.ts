/** The year whose letter it is, on the days on which one is given. Ends of years only: in between the room has none. */
export function kanjiYear(ymd: string): number | undefined {
  const [y, md] = [Number(ymd.slice(0, 4)), ymd.slice(5)];
  return md >= '12-27' ? y : md <= '01-07' ? y - 1 : undefined;
}
