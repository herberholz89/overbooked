import {
  checkFinishDate,
  cleanCustomTitle,
  displayTitle,
  finishedBooks,
  localToday,
  pagesLabel,
  parsePages,
  spineFor,
  yearOf,
} from '@/features/books/bookRules';
import type { Book } from '@/features/books/types';

function book(overrides: Partial<Book>): Book {
  return {
    id: 'b',
    title: 'A Book',
    authors: [],
    source: 'manual',
    format: 'print',
    status: 'finished',
    spine: 'normal',
    addedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('displayTitle', () => {
  test('uses the custom name when set', () => {
    expect(displayTitle({ title: 'The Fellowship of the Ring', customTitle: 'Fellowship' })).toBe('Fellowship');
  });
  test('ignores a blank custom name', () => {
    expect(displayTitle({ title: 'The Fellowship of the Ring', customTitle: '   ' })).toBe('The Fellowship of the Ring');
  });
  test('falls back to the original title', () => {
    expect(displayTitle({ title: 'Piranesi' })).toBe('Piranesi');
  });
});

test.each([
  [undefined, 'normal'],
  [0, 'normal'],
  [199, 'thin'],
  [200, 'normal'],
  [499, 'normal'],
  [500, 'thick'],
])('spineFor(%s) → %s', (pages, spine) => {
  expect(spineFor(pages)).toBe(spine);
});

describe('finishedBooks', () => {
  const books = [
    book({ id: 'r', status: 'reading' }),
    book({ id: 's', status: 'setAside' }),
    book({ id: 'f25', finishedAt: '2025-03-01', year: 2025 }),
    book({ id: 'f26', finishedAt: '2026-03-01', year: 2026 }),
  ];
  test('keeps only finished books', () => {
    expect(finishedBooks(books).map((b) => b.id)).toEqual(['f25', 'f26']);
  });
  test('filters by year', () => {
    expect(finishedBooks(books, 2026).map((b) => b.id)).toEqual(['f26']);
  });
});

describe('localToday', () => {
  test('uses the local date late on New Year’s Eve', () => {
    expect(localToday(new Date(2026, 11, 31, 23, 30))).toBe('2026-12-31');
  });
  test('uses the local date just after midnight', () => {
    expect(localToday(new Date(2027, 0, 1, 0, 5))).toBe('2027-01-01');
  });
});

describe('checkFinishDate', () => {
  const today = '2026-12-17';
  test.each(['2026-12-17', '2025-06-01', '1900-01-01'])('accepts %s', (date) => {
    expect(checkFinishDate(date, today)).toBeNull();
  });
  test('refuses a future date', () => {
    expect(checkFinishDate('2026-12-18', today)).toBe("That date hasn't happened yet.");
  });
  // A slip like 0202 would give the year switcher every year since.
  test.each(['1899-12-31', '1026-12-17', '0202-06-01', '0026-12-17'])('refuses %s as too long ago', (date) => {
    expect(checkFinishDate(date, today)).toBe('Check the year. The earliest date is 1900-01-01.');
  });
  test.each(['', '17/12/2026', '2026-02-30'])('refuses %j as not a date', (date) => {
    expect(checkFinishDate(date, today)).toBe("That isn't a date. Use the format 2026-12-17.");
  });
});

test('yearOf reads the year from a date', () => {
  expect(yearOf('2025-12-31')).toBe(2025);
});

describe('cleanCustomTitle', () => {
  test('trims the name', () => expect(cleanCustomTitle('  Dune  ', 'Dune Messiah')).toBe('Dune'));
  test('a blank name clears it', () => expect(cleanCustomTitle('   ', 'Dune')).toBeNull());
  test('an empty name clears it', () => expect(cleanCustomTitle('', 'Dune')).toBeNull());
  test('the original title clears it', () => expect(cleanCustomTitle('Dune', 'Dune')).toBeNull());
  test('the original title with spaces clears it', () => expect(cleanCustomTitle(' Dune ', 'Dune')).toBeNull());
});

test.each([
  [1, '1 page'],
  [2, '2 pages'],
  [412, '412 pages'],
])('pagesLabel(%s) is "%s"', (count, label) => expect(pagesLabel(count)).toBe(label));

describe('parsePages', () => {
  test('blank means no page count', () => expect(parsePages('  ')).toEqual({ ok: true }));
  test.each([
    ['1', 1],
    [' 320 ', 320],
    ['9999', 9999],
  ])('takes "%s"', (text, pageCount) => expect(parsePages(text)).toEqual({ ok: true, pageCount }));
  test.each(['0', '-2', '3.5', 'abc'])('refuses "%s"', (text) =>
    expect(parsePages(text)).toEqual({ ok: false, error: 'Pages should be a whole number, like 320.' }),
  );
  test.each(['10000', '9780141439587'])('refuses "%s", more than any book has', (text) =>
    expect(parsePages(text)).toEqual({ ok: false, error: 'Check the page count. The most it can be is 9,999.' }),
  );
});
