// Shared builders for shelf tests. Not a test file itself.
import type { Book } from '@/features/books/types';
import type { DecorationItem, ShelfItem, StackItem } from '@/features/shelf/types';

export const book = (id: string, overrides: Partial<Book> = {}): Book => ({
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

export const byId = (...books: Book[]) => new Map(books.map((b) => [b.id, b]));

export const standing = (bookId: string, row: number, offset: number): ShelfItem => ({
  id: `book-${bookId}`,
  kind: 'book',
  bookId,
  row,
  offset,
});

export const faceout = (bookId: string, row: number, offset: number): ShelfItem => ({
  id: `faceout-${bookId}`,
  kind: 'faceout',
  bookId,
  row,
  offset,
});

export const stack = (
  id: string,
  row: number,
  offset: number,
  bookIds: string[],
  topper?: StackItem['topper'],
): StackItem => ({ id, kind: 'stack', row, offset, bookIds, ...(topper && { topper }) });

export const decoration = (
  id: string,
  decorationId: string,
  row: number,
  offset: number,
  look: { variant?: 's' | 'm' | 'l'; mirrored?: boolean } = {},
): DecorationItem => ({ id, kind: 'decoration', decorationId, row, offset, ...look });
