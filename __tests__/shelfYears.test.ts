import type { Book } from '@/features/books/types';
import { shelfYears } from '@/features/shelf/years';

const book = (overrides: Partial<Book>) => ({ status: 'finished', ...overrides }) as Book;

test('runs from the earliest finished year to this one, gaps included', () => {
  expect(shelfYears([book({ year: 2026 }), book({ year: 2024 })], 2026)).toEqual([2024, 2025, 2026]);
});

test('is just this year with no books', () => {
  expect(shelfYears([], 2026)).toEqual([2026]);
});

test('ignores books that are not finished', () => {
  expect(shelfYears([book({ status: 'reading' }), book({ status: 'setAside' })], 2026)).toEqual([2026]);
});
