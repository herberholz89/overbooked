import type { Book } from '@/features/books/types';
import { rowsFor } from '@/features/shelf/bookcases';
import { reconcileShelf } from '@/features/shelf/reconcile';
import type { ShelfItem } from '@/features/shelf/types';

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

test("skips a row that's too low for a standing book", () => {
  const low = [
    { width: 30, clearance: 8 },
    { width: 30, clearance: 12 },
  ];
  expect(reconcileShelf({ ...empty, rows: low, finished: [book('a')] }).items).toEqual([spineAt('a', 1, 0)]);
});

test("skips kinds it doesn't know", () => {
  const stack = { id: 'stack-1', kind: 'stack', row: 0, offset: 0, bookIds: ['a'] } as unknown as ShelfItem;
  const decoration = { id: 'dec-1', kind: 'decoration', decorationId: 'bookend', row: 0, offset: 5 } as unknown as ShelfItem;
  const { items } = reconcileShelf({ ...empty, items: [stack, decoration, spineAt('b', 0, 10)], finished: [book('b')] });
  expect(items).toEqual([spineAt('b', 0, 10)]);
});
