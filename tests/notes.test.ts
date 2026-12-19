import { describe, expect, it } from 'vitest';
import book from '../src/data/notes.json';
import { answeredNewestFirst, noteProblems, type AnsweredNote, type NoteBook } from '../src/lib/notes';

const jstToday = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
const note = (o: Partial<AnsweredNote>): AnsweredNote => ({
  id: 'a', from: 'visitor', date: '2026-12-19', page: 'log', body: 'b', run: 1, replyDate: '2026-12-19', reply: 'r', status: 'fixed', ...o,
});

describe('notes.json', () => {
  it('has no problems', () => {
    expect(noteProblems(book as NoteBook, jstToday())).toEqual([]);
  });
});

describe('noteProblems', () => {
  it('finds bad notes', () => {
    const bad = noteProblems(
      { open: false, notes: [note({}), note({ status: 'x' as never, replyDate: '2026-12-18', body: '', run: 0 }), note({ id: 'b', date: '2027-01-01' })] },
      '2026-12-20',
    );
    expect(bad).toEqual(['a: id twice', 'a: status', 'a: reply before note', 'a: body', 'a: run', 'b: future date', 'b: reply before note']);
  });
});

describe('answeredNewestFirst', () => {
  it('puts the latest run first', () => {
    expect(answeredNewestFirst([note({ id: 'x', run: 2 }), note({ id: 'y', run: 5 })]).map((n) => n.id)).toEqual(['y', 'x']);
  });
});
