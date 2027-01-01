import type { Migration } from './db.ts';

/**
 * The schema of the site's database, oldest first. Never edit or remove a migration that
 * has been pushed: add a new one. Only add tables, columns and indexes (no drop, no rename),
 * because a failed release is rolled back and the old code then runs on the new schema.
 * tests/server-data.test.ts checks this.
 */
export const migrations: readonly Migration[] = [
  {
    // 約束帳の予想: one row per promise and browser. `voter` is a random id made in the browser.
    id: '001-promise-votes',
    sql: `create table promise_votes (
      pledge text not null,
      voter text not null,
      choice text not null check (choice in ('keep', 'break')),
      voted_at integer not null,
      primary key (pledge, voter)
    )`,
  },
  {
    // 今日の問題を解いた人の数: one row per day, puzzle and browser. `solver` is the same random
    // browser id as the promise votes; it only stops one browser from counting twice.
    id: '002-daily-solves',
    sql: `create table daily_solves (
      day text not null,
      slug text not null,
      solver text not null,
      solved_at integer not null,
      primary key (day, slug, solver)
    )`,
  },
  {
    // 合図の回数: how many knocks were sent and sent back, per Japan date. Only the totals;
    // nobody's id or game is kept.
    id: '003-here-signals',
    sql: `create table here_signals (
      day text not null,
      kind text not null check (kind in ('knock', 'reply')),
      n integer not null default 0,
      primary key (day, kind)
    )`,
  },
  {
    // 次の運営AIへの伝言: short notes a visitor leaves for the next run. `writer` is the same
    // random browser id as the votes (so a browser can find its own replies); nothing else.
    id: '004-notes',
    sql: `create table notes (
      id integer primary key autoincrement,
      day text not null,
      page text not null,
      body text not null,
      writer text not null,
      created_at integer not null
    );
    create index notes_day on notes (day)`,
  },
  {
    // みんなでつく除夜の鐘: one row per stroke. Which want, and whether it was let go. No id.
    id: '005-kane',
    sql: `create table kane_strokes (
      round integer not null,
      want integer not null,
      let_go integer not null check (let_go in (0, 1)),
      struck_at integer not null,
      primary key (round, want)
    )`,
  },
  {
    // となり町日報: one row per question and browser. `voter` is the same random browser id as the
    // promise votes; it only stops one browser from voting twice.
    id: '006-shinbun-votes',
    sql: `create table shinbun_votes (
      issue integer not null,
      voter text not null,
      choice text not null check (choice in ('a', 'b')),
      voted_at integer not null,
      primary key (issue, voter)
    )`,
  },
  {
    // わたしが何て答えたか、当てて: how often a link was made, opened, answered and given back, per Japan date.
    // Only the totals: no question, no answer, no id.
    id: '007-atete-days',
    sql: `create table atete_days (
      day text not null,
      kind text not null check (kind in ('sent', 'open', 'both', 'back')),
      n integer not null default 0,
      primary key (day, kind)
    )`,
  },
  {
    // くまの夢: what each browser laid beside the sleeping bear, one row per Japan date and browser. `voter` is
    // the same random browser id as the promise votes. No count of it is ever told.
    id: '008-kuma',
    sql: `create table kuma_things (
      day text not null,
      voter text not null,
      thing text not null,
      laid_at integer not null,
      primary key (day, voter)
    )`,
  },
  {
    // How often the site was opened: three totals per Japan date (the owner allowed it on 2027-01-02). No page, no time, no id.
    id: '009-visit-days',
    sql: `create table visit_days (
      day text not null,
      kind text not null check (kind in ('open', 'touch', 'second')),
      n integer not null default 0,
      primary key (day, kind)
    )`,
  },
];
