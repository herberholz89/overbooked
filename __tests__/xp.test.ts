import type { Book } from '@/features/books/types';
import { booksToNextLevel, bookXp, levelFor, levelProgress, streakBonus, streakPips, totalXp } from '@/features/books/xp';

let n = 0;
function book(overrides: Partial<Book> = {}): Book {
  n += 1;
  return {
    id: `b${n}`,
    title: 'A Book',
    authors: [],
    source: 'manual',
    format: 'print',
    status: 'finished',
    spine: 'normal',
    pageCount: 320,
    finishedAt: '2026-05-01',
    year: 2026,
    addedAt: '2026-05-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('bookXp', () => {
  test('a normal book earns 100', () => expect(bookXp({ pageCount: 320 })).toBe(100));
  test('a 500-page book earns 150', () => expect(bookXp({ pageCount: 500 })).toBe(150));
  test('no page count earns 100', () => expect(bookXp({})).toBe(100));
});

test.each([
  [0, 0],
  [2, 0],
  [3, 50],
  [5, 50],
  [6, 100],
  [9, 150],
])('streakBonus(%i) → %i', (count, bonus) => {
  expect(streakBonus(count)).toBe(bonus);
});

describe('totalXp', () => {
  test('spec example: 7 normal books in a year is 800', () => {
    expect(totalXp(Array.from({ length: 7 }, () => book()))).toBe(800);
  });

  test('streaks count per year', () => {
    const books = [
      book({ year: 2025, finishedAt: '2025-01-01' }),
      book({ year: 2025, finishedAt: '2025-02-01' }),
      book(),
      book(),
    ];
    expect(totalXp(books)).toBe(400);
  });

  test('reading and set-aside books add nothing', () => {
    const books = [book(), book(), book(), book({ status: 'reading' }), book({ status: 'setAside' })];
    expect(totalXp(books)).toBe(350);
  });
});

// Going from level n−1 to n costs 100·n XP, but never more than 500: level L starts at
// 50·L·(L+1) − 100 up to level 5, then 500·L − 1100.
test.each([
  [0, 1],
  [199, 1],
  [200, 2],
  [499, 2],
  [500, 3],
  [800, 3], // spec example
  [899, 3],
  [900, 4],
  [1400, 5],
  [1899, 5],
  [1900, 6],
  [2400, 7],
  [2900, 8],
  [3400, 9],
  [3899, 9],
  [3900, 10],
  [4400, 11],
  [4900, 12],
  [5400, 13],
  [5899, 13],
  [5900, 14],
  [6400, 15],
])('levelFor(%i) → %i', (xp, level) => {
  expect(levelFor(xp)).toBe(level);
});

test.each([
  [0, { level: 1, earned: 0, needed: 200 }],
  [200, { level: 2, earned: 0, needed: 300 }],
  [450, { level: 2, earned: 250, needed: 300 }],
  [800, { level: 3, earned: 300, needed: 400 }],
  [1400, { level: 5, earned: 0, needed: 500 }],
  [2000, { level: 6, earned: 100, needed: 500 }],
])('levelProgress(%i)', (xp, progress) => {
  expect(levelProgress(xp)).toEqual(progress);
});

test.each([
  [0, 0, 2],
  [200, 2, 3],
  [800, 7, 1],
  [450, 0, 1],
  [350, 3, 2],
  [1400, 12, 5],
])('booksToNextLevel(%i XP, %i this year) → %i', (xp, finishedThisYear, books) => {
  expect(booksToNextLevel(xp, finishedThisYear)).toBe(books);
});

test.each([
  [0, 0],
  [1, 1],
  [2, 2],
  [3, 0],
  [7, 1],
])('streakPips(%i) → %i', (count, pips) => {
  expect(streakPips(count)).toBe(pips);
});
