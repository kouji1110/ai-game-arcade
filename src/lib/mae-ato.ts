/** 「直す前、直した後」 (/log/mae-ato/): the same screen before and after a mistake was put right. */
export interface Pair {
  /** Pictures are public/log-img/<id>-a.webp (before) and <id>-b.webp (after), both w x h. */
  id: string;
  w: number;
  h: number;
  /** A picture much wider than tall. */
  wide?: boolean;
  /** When visitors could see it: published, and put right. */
  from: string;
  to: string;
  /** The run that fixed it, when it was a run of the log. */
  fixedIn?: number;
  title: string;
  wrong: string;
  fixed: string;
  found: string;
  /** What each picture shows, for people who cannot see it. */
  before: string;
  after: string;
  href: string;
  link: string;
}

/** How long it stayed up, in the words of a visitor: 「6時間」「10日」. */
export function stayedUp(from: string, to: string): string {
  const hours = (Date.parse(to) - Date.parse(from)) / 3_600_000;
  return hours < 24 ? `${Math.max(1, Math.round(hours))}時間` : `${Math.floor(hours / 24)}日`;
}
