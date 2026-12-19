import { act, renderHook } from '@testing-library/react-native';

import { subscribeBooks, syncProfileXp } from '@/features/books/bookStore';
import type { Book } from '@/features/books/types';
import { useBooks } from '@/features/books/useBooks';

jest.mock('@/lib/firebase', () => ({ db: { fake: 'db' } }));
jest.mock('@/features/auth/useAuth', () => ({ useAuth: () => ({ user: { uid: 'alice' }, loading: false }) }));
jest.mock('@/features/books/bookStore', () => ({ subscribeBooks: jest.fn(), syncProfileXp: jest.fn() }));

let emit: (books: Book[], fromCache?: boolean) => void = () => {};

beforeEach(() => {
  jest.clearAllMocks();
  (subscribeBooks as jest.Mock).mockImplementation((_db, _uid, onBooks: (books: Book[], fromCache: boolean) => void) => {
    emit = (books, fromCache = false) => onBooks(books, fromCache);
    return () => {};
  });
  (syncProfileXp as jest.Mock).mockResolvedValue(undefined);
});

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
    finishedAt: '2026-03-01',
    year: 2026,
    addedAt: `2026-03-0${n % 9}T00:00:00.000Z`,
    ...overrides,
  };
};

test('loading until the first snapshot, then the books', async () => {
  const { result } = await renderHook(() => useBooks());
  expect(result.current.loading).toBe(true);
  expect(subscribeBooks).toHaveBeenCalledWith({ fake: 'db' }, 'alice', expect.any(Function));
  const books = [book()];
  await act(() => emit(books));
  expect(result.current).toEqual(expect.objectContaining({ loading: false, books }));
});

test('readingBook is the book with status reading, or null', async () => {
  const { result } = await renderHook(() => useBooks());
  await act(() => emit([book()]));
  expect(result.current.readingBook).toBeNull();
  const reading = book({ status: 'reading', finishedAt: undefined, year: undefined });
  await act(() => emit([book(), reading]));
  expect(result.current.readingBook).toBe(reading);
});

test('syncs profile XP when the total changes, not on every snapshot', async () => {
  await renderHook(() => useBooks());
  const three = [book(), book(), book()];
  await act(() => emit(three));
  expect(syncProfileXp).toHaveBeenCalledTimes(1);
  expect(syncProfileXp).toHaveBeenLastCalledWith({ fake: 'db' }, 'alice', three);
  await act(() => emit([...three]));
  expect(syncProfileXp).toHaveBeenCalledTimes(1);
  await act(() => emit([...three, book()]));
  expect(syncProfileXp).toHaveBeenCalledTimes(2);
});

// Coming back online, the shelf can be confirmed before the books; a stale list must not count as synced.
test('synced only while the latest snapshot is from the server', async () => {
  const { result } = await renderHook(() => useBooks());
  expect(result.current.synced).toBe(false);
  const books = [book()];
  await act(() => emit(books, true));
  expect(result.current).toEqual(expect.objectContaining({ loading: false, synced: false }));
  await act(() => emit(books, false));
  expect(result.current.synced).toBe(true);
  await act(() => emit(books, true));
  expect(result.current.synced).toBe(false);
});
