import type { Book } from '@/features/books/types';
import { rewardEarned } from '@/features/rewards/rewardEarned';

let n = 0;
const book = (overrides: Partial<Book> = {}): Book => {
  n += 1;
  return {
    id: `b${n}`,
    title: `Book ${n}`,
    authors: [],
    source: 'manual',
    format: 'print',
    status: 'finished',
    spine: 'normal',
    pageCount: 300,
    finishedAt: '2026-03-01',
    year: 2026,
    addedAt: `2026-03-01T00:00:0${n % 10}.000Z`,
    ...overrides,
  };
};
const ids = (r: ReturnType<typeof rewardEarned>) => r && { ...r, unlocked: r.unlocked.map((d) => d.id) };

test('a first normal book', () => {
  expect(ids(rewardEarned([], [book()], ['bookend']))).toEqual({ xp: 100, streak: false, level: null, unlocked: [] });
});

test('the 2nd book reaches level 2 and the fern', () => {
  const first = book();
  expect(ids(rewardEarned([first], [first, book()], ['bookend']))).toEqual({
    xp: 100,
    streak: false,
    level: 2,
    unlocked: ['potted-fern'],
  });
});

test('the 3rd in a year earns the streak', () => {
  const two = [book(), book()];
  expect(ids(rewardEarned(two, [...two, book()], ['bookend', 'potted-fern']))).toEqual({
    xp: 150,
    streak: true,
    level: null,
    unlocked: [],
  });
});

test('the 3rd overall but split across two years is no streak', () => {
  const two = [book(), book({ year: 2025, finishedAt: '2025-05-01' })];
  expect(rewardEarned(two, [...two, book()], [])?.streak).toBe(false);
});

test('a 500-page book earns 150', () => {
  expect(rewardEarned([], [book({ pageCount: 500 })], [])?.xp).toBe(150);
});

test('a reading book becoming finished counts', () => {
  const reading = book({ status: 'reading', finishedAt: undefined, year: undefined });
  expect(rewardEarned([reading], [{ ...reading, status: 'finished', finishedAt: '2026-03-01', year: 2026 }], [])?.xp).toBe(100);
});

test.each([
  ['adding a reading book', [] as Book[], [book({ status: 'reading', finishedAt: undefined, year: undefined })]],
  ['setting one aside', [book({ id: 'r', status: 'reading' })], [book({ id: 'r', status: 'setAside' })]],
  ['removing one', [book({ id: 'x' })], []],
  ['nothing changing', [book({ id: 'y' })], [book({ id: 'y' })]],
])('%s earns nothing', (_what, before, after) => {
  expect(rewardEarned(before, after, [])).toBeNull();
});

test('does not announce something already unlocked', () => {
  const first = book();
  expect(ids(rewardEarned([first], [first, book()], ['bookend', 'potted-fern']))).toEqual({
    xp: 100,
    streak: false,
    level: 2,
    unlocked: [],
  });
});

test("credits only books changed on this device, not ones synced in with them", () => {
  const mine = book();
  const theirs = book();
  expect(ids(rewardEarned([], [mine, theirs], ['bookend'], new Set([mine.id])))).toEqual({
    xp: 100,
    streak: false,
    level: null,
    unlocked: [],
  });
});

test('nothing is credited when only another device finished a book', () => {
  const mine = book({ status: 'reading', finishedAt: undefined, year: undefined });
  const theirs = book();
  expect(rewardEarned([mine], [mine, theirs], [], new Set([mine.id]))).toBeNull();
});
