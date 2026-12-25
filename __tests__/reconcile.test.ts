import type { Book } from '@/features/books/types';
import { rowsFor } from '@/features/shelf/bookcases';
import { reconcileShelf } from '@/features/shelf/reconcile';
import type { ShelfItem } from '@/features/shelf/types';

import { decoration, stack } from '../tests/fixtures/shelf';

const book = (id: string, overrides: Partial<Book> = {}): Book => ({
  id,
  title: id,
  authors: [],
  source: 'manual',
  format: 'print',
  status: 'finished',
  spine: 'normal',
  finishedAt: '2026-03-01',
  year: 2026,
  addedAt: '2026-03-01T00:00:00.000Z',
  ...overrides,
});
const reading = (id: string) => book(id, { status: 'reading', finishedAt: undefined, year: undefined });
const spineAt = (bookId: string, row: number, offset: number): ShelfItem => ({
  id: `book-${bookId}`,
  kind: 'book',
  bookId,
  row,
  offset,
});
const faceoutAt = (bookId: string, row: number, offset: number): ShelfItem => ({
  id: `faceout-${bookId}`,
  kind: 'faceout',
  bookId,
  row,
  offset,
});

const rows = rowsFor('oak-classic');
const bookIdOf = (i: ShelfItem) => ('bookId' in i ? i.bookId : i.id);
const empty = { items: [] as ShelfItem[], rows, finished: [] as Book[], reading: null as Book | null };

test('places new books in finish-date order from the left', () => {
  const finished = [
    book('mar', { finishedAt: '2026-03-01' }),
    book('jan', { finishedAt: '2026-01-15' }),
    book('feb', { finishedAt: '2026-02-10' }),
  ];
  expect(reconcileShelf({ ...empty, finished }).items).toEqual([
    spineAt('jan', 0, 0),
    spineAt('feb', 0, 2),
    spineAt('mar', 0, 4),
  ]);
});

test('books finished the same day go in the order they were added', () => {
  const finished = [
    book('a', { addedAt: '2026-03-02T00:00:00.000Z' }),
    book('b', { addedAt: '2026-03-01T00:00:00.000Z' }),
  ];
  expect(reconcileShelf({ ...empty, finished }).items.map(bookIdOf)).toEqual(['b', 'a']);
});

test('keeps saved positions', () => {
  const items = [spineAt('a', 2, 7)];
  expect(reconcileShelf({ ...empty, items, finished: [book('a')] })).toEqual({ items, overflow: [] });
});

test('drops items whose book is no longer on this shelf', () => {
  const items = [spineAt('gone', 0, 0), spineAt('a', 0, 2)];
  expect(reconcileShelf({ ...empty, items, finished: [book('a')] }).items).toEqual([spineAt('a', 0, 2)]);
});

test('fills the gap a dropped book left', () => {
  const items = [spineAt('a', 0, 0), spineAt('gone', 0, 2), spineAt('c', 0, 4)];
  const finished = [book('a'), book('c'), book('new')];
  expect(reconcileShelf({ ...empty, items, finished }).items).toEqual([
    spineAt('a', 0, 0),
    spineAt('c', 0, 4),
    spineAt('new', 0, 2),
  ]);
});

test('re-places a saved item that no longer fits', () => {
  const items = [spineAt('a', 0, 0), spineAt('b', 0, 2)];
  const finished = [book('a', { spine: 'thick' }), book('b')];
  expect(reconcileShelf({ ...empty, items, finished }).items).toEqual([spineAt('a', 0, 0), spineAt('b', 0, 3)]);
});

test('drops a duplicate item for the same book', () => {
  const items = [spineAt('a', 0, 0), spineAt('a', 0, 8)];
  expect(reconcileShelf({ ...empty, items, finished: [book('a')] }).items).toEqual([spineAt('a', 0, 0)]);
});

test('stands the reading book face out in the first free gap', () => {
  const finished = [book('a'), book('b')];
  const first = reconcileShelf({ ...empty, finished, reading: reading('r') });
  expect(first.items).toEqual([spineAt('a', 0, 0), spineAt('b', 0, 2), faceoutAt('r', 0, 4)]);

  const next = reconcileShelf({ ...empty, items: first.items, finished: [...finished, book('c')], reading: reading('r') });
  expect(next.items).toContainEqual(spineAt('c', 0, 9));
});

test('keeps the face-out book where it was saved', () => {
  const items = [faceoutAt('r', 1, 12)];
  expect(reconcileShelf({ ...empty, items, reading: reading('r') }).items).toEqual(items);
});

test('a finished book turns from face out to spine out', () => {
  const items = [faceoutAt('r', 1, 12)];
  expect(reconcileShelf({ ...empty, items, finished: [book('r')] }).items).toEqual([spineAt('r', 0, 0)]);
});

test('drops a face-out book from a past year', () => {
  const items = [spineAt('a', 0, 0), faceoutAt('r', 0, 2)];
  expect(reconcileShelf({ ...empty, items, finished: [book('a')] }).items).toEqual([spineAt('a', 0, 0)]);
});

test("lists books that don't fit, and places them once there's room", () => {
  const narrow = [{ width: 4, clearance: 12 }];
  const finished = [book('a'), book('b'), book('c')];
  const full = reconcileShelf({ ...empty, rows: narrow, finished, reading: reading('r') });
  expect(full.items.map(bookIdOf)).toEqual(['a', 'b']);
  expect(full.overflow.map((b) => b.id)).toEqual(['c', 'r']);

  const roomier = reconcileShelf({ ...empty, rows: [...narrow, ...narrow], items: full.items, finished });
  expect(roomier).toEqual({ items: [...full.items, spineAt('c', 1, 0)], overflow: [] });
});

// A full shelf left out the book being read, so there was no cover to tap for Finished it.
test('the reading book gets a spot before finished books that are new to the shelf', () => {
  const row = [{ width: 9, clearance: 12 }];
  const finished = ['a', 'b', 'c', 'd'].map((id) => book(id));
  const { items, overflow } = reconcileShelf({ ...empty, rows: row, items: [spineAt('a', 0, 0)], finished, reading: reading('r') });
  expect(items).toEqual([spineAt('a', 0, 0), faceoutAt('r', 0, 2), spineAt('b', 0, 7)]);
  expect(overflow.map((b) => b.id)).toEqual(['c', 'd']);
});

test('books already on a full shelf keep their spots when a book is started', () => {
  const row = [{ width: 6, clearance: 12 }];
  const items = [spineAt('a', 0, 0), spineAt('b', 0, 2), spineAt('c', 0, 4)];
  const finished = ['a', 'b', 'c'].map((id) => book(id));
  const full = reconcileShelf({ ...empty, rows: row, items, finished, reading: reading('r') });
  expect(full.items).toEqual(items);
  expect(full.overflow.map((b) => b.id)).toEqual(['r']);
});

test("skips a row that's too low for a standing book", () => {
  const low = [
    { width: 30, clearance: 8 },
    { width: 30, clearance: 12 },
  ];
  expect(reconcileShelf({ ...empty, rows: low, finished: [book('a')] }).items).toEqual([spineAt('a', 1, 0)]);
});

test("skips kinds it doesn't know", () => {
  const cat = { id: 'cat-1', kind: 'shelf-cat', row: 0, offset: 0 } as unknown as ShelfItem;
  const globe = decoration('dec-1', 'snow-globe', 0, 5);
  const { items } = reconcileShelf({ ...empty, items: [cat, globe, spineAt('b', 0, 10)], finished: [book('b')] });
  expect(items).toEqual([spineAt('b', 0, 10)]);
});

describe('stacks and decorations', () => {
  const thick = (id: string) => book(id, { spine: 'thick' });

  test('keeps a stack and a floor decoration where they were', () => {
    const items = [stack('stack-a', 1, 3, ['a', 'b']), decoration('d1', 'bookend', 0, 8, { mirrored: true })];
    const result = reconcileShelf({ ...empty, items, finished: [book('a'), book('b')] });
    expect(result).toEqual({ items, overflow: [] });
  });

  test("a new book doesn't land on a stack or a decoration", () => {
    const items = [stack('stack-a', 0, 0, ['a']), decoration('d1', 'bookend', 0, 7)];
    const result = reconcileShelf({ ...empty, items, finished: [book('a'), book('new')] });
    expect(result.items).toContainEqual(spineAt('new', 0, 11));
  });

  test('a book removed from the middle of a stack closes the gap', () => {
    const items = [stack('stack-a', 0, 0, ['a', 'b', 'c'])];
    const result = reconcileShelf({ ...empty, items, finished: [book('a'), book('c')] });
    expect(result.items).toEqual([stack('stack-a', 0, 0, ['a', 'c'])]);
  });

  test('a book never shows twice', () => {
    const items = [spineAt('a', 0, 0), stack('stack-c', 0, 10, ['a', 'c'])];
    const result = reconcileShelf({ ...empty, items, finished: [book('a'), book('c')] });
    expect(result.items).toEqual([spineAt('a', 0, 0), stack('stack-c', 0, 10, ['c'])]);
  });

  test('an emptied stack leaves its topper on the floor', () => {
    const items = [stack('stack-1', 2, 6, ['gone'], { decorationId: 'tea-cup', variant: 'l', mirrored: true })];
    const result = reconcileShelf({ ...empty, items, finished: [] });
    expect(result.items).toEqual([decoration('decoration-from-stack-1', 'tea-cup', 2, 6, { variant: 'l', mirrored: true })]);
  });

  test('a stack that no longer fits sheds books from the top', () => {
    const items = [stack('stack-1', 0, 0, ['k1', 'k2', 'k3', 'k4'], { decorationId: 'tea-cup' })];
    const finished = ['k1', 'k2', 'k3', 'k4'].map(thick);
    const result = reconcileShelf({ ...empty, items, finished });
    expect(result.items).toEqual([
      stack('stack-1', 0, 0, ['k1', 'k2', 'k3'], { decorationId: 'tea-cup' }),
      spineAt('k4', 0, 7),
    ]);
  });

  test('a stack whose spot is gone moves whole to a free gap, topper and all', () => {
    const items = [stack('stack-1', 7, 0, ['a', 'b'], { decorationId: 'tea-cup' })];
    const result = reconcileShelf({ ...empty, items, finished: [book('a'), book('b')] });
    expect(result.items).toEqual([stack('stack-1', 0, 0, ['a', 'b'], { decorationId: 'tea-cup' })]);
  });

  test('a stack with no gap left stands its books, which come before decorations', () => {
    const full = (row: number, n: number) =>
      Array.from({ length: n }, (_, i) => decoration(`fox-${row}-${i}`, 'fox-pair', row, i * 5));
    const items = [
      ...full(0, 6),
      ...full(1, 6),
      ...full(2, 6),
      ...full(3, 4),
      decoration('end', 'bookend', 3, 20),
      decoration('candle', 'candlestick', 3, 24),
      stack('stack-1', 7, 0, ['a', 'b'], { decorationId: 'tea-cup' }),
    ];
    const result = reconcileShelf({ ...empty, items, finished: [book('a'), book('b')] });
    expect(result.items.slice(-2)).toEqual([spineAt('a', 3, 26), spineAt('b', 3, 28)]);
    expect(result.overflow).toEqual([]);
  });

  // Lying books were 5 units long until 2026-12-23. Shelves arranged then must open with nothing lost.
  describe('a shelf arranged when lying books were shorter', () => {
    const open = (items: ShelfItem[], ids: string[]) => reconcileShelf({ ...empty, items, finished: ids.map((id) => book(id)) });

    test('a stack with room to its right stays put', () => {
      const items = [stack('s', 0, 3, ['a', 'b']), spineAt('c', 0, 10)];
      expect(open(items, ['a', 'b', 'c'])).toEqual({ items, overflow: [] });
    });

    test('a stack up against the end of the row moves whole, topper and all', () => {
      const s = stack('s', 0, 25, ['a', 'b'], { decorationId: 'tea-cup' });
      expect(open([s], ['a', 'b'])).toEqual({ items: [{ ...s, offset: 0 }], overflow: [] });
    });

    test('of two stacks side by side, the second moves and both keep their books', () => {
      const result = open([stack('s', 0, 0, ['a', 'b']), stack('t', 0, 5, ['c', 'd'])], ['a', 'b', 'c', 'd']);
      expect(result).toEqual({ items: [stack('s', 0, 0, ['a', 'b']), stack('t', 0, 7, ['c', 'd'])], overflow: [] });
    });

    test('a book that stood right beside a stack is still on the shelf', () => {
      const result = open([stack('s', 0, 0, ['a', 'b']), spineAt('c', 0, 5)], ['a', 'b', 'c']);
      expect(result).toEqual({ items: [stack('s', 0, 0, ['a', 'b']), spineAt('c', 0, 7)], overflow: [] });
    });
  });

  test("an emptied stack's topper gets an id no other item has", () => {
    const items = [stack('s', 0, 0, ['gone'], { decorationId: 'tea-cup' }), decoration('decoration-from-s', 'cactus', 0, 10)];
    const ids = reconcileShelf({ ...empty, items }).items.map((i) => i.id);
    expect(new Set(ids).size).toBe(2);
  });

  test('a decoration pushed out of its spot moves to the next free gap', () => {
    const items = [spineAt('a', 0, 0), decoration('d1', 'bookend', 0, 1)];
    const result = reconcileShelf({ ...empty, items, finished: [book('a')] });
    expect(result.items).toEqual([spineAt('a', 0, 0), decoration('d1', 'bookend', 0, 2)]);
  });

  test('a decoration moved for room keeps its size and mirroring', () => {
    const items = [spineAt('a', 0, 0), { ...decoration('d1', 'bookend', 0, 1), variant: 's' as const, mirrored: true }];
    const result = reconcileShelf({ ...empty, items, finished: [book('a')] });
    expect(result.items[1]).toEqual({ ...decoration('d1', 'bookend', 0, 2), variant: 's', mirrored: true });
  });

  test('moving things for room settles: reconciling the result again changes nothing', () => {
    const items = [spineAt('a', 0, 0), decoration('d1', 'bookend', 0, 1), stack('stack-1', 7, 0, ['b'])];
    const once = reconcileShelf({ ...empty, items, finished: [book('a'), book('b')] });
    const twice = reconcileShelf({ ...empty, items: once.items, finished: [book('a'), book('b')] });
    expect(twice.items).toEqual(once.items);
  });
});
