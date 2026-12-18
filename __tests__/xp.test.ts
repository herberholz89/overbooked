import type { Book } from '@/features/books/types';
import { bookXp, levelFor, streakBonus, totalXp } from '@/features/books/xp';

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

// Going from level n−1 to n costs 100·n XP, so level L starts at 50·L·(L+1) − 100.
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
  [2000, 6],
  [2700, 7],
  [3500, 8],
  [4400, 9],
  [5399, 9],
  [5400, 10],
  [7700, 12],
  [11900, 15],
])('levelFor(%i) → %i', (xp, level) => {
  expect(levelFor(xp)).toBe(level);
});
