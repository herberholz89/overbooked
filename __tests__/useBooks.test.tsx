import { act, render, renderHook } from '@testing-library/react-native';
import { Text } from 'react-native';

import { BooksProvider } from '@/features/books/BooksProvider';

import { subscribeBooks, syncProfileXp } from '@/features/books/bookStore';
import type { Book } from '@/features/books/types';
import { useBooks } from '@/features/books/useBooks';

jest.mock('@/lib/firebase', () => ({ db: { fake: 'db' } }));
let mockUid = 'alice';
jest.mock('@/features/auth/useAuth', () => ({ useAuth: () => ({ user: { uid: mockUid }, loading: false }) }));
jest.mock('@/features/books/bookStore', () => ({ subscribeBooks: jest.fn(), syncProfileXp: jest.fn() }));

type OnBooks = (books: Book[], fromCache: boolean, pendingIds: string[]) => void;
let emit: (books: Book[], fromCache?: boolean, pendingIds?: string[]) => void = () => {};

beforeEach(() => {
  jest.clearAllMocks();
  mockUid = 'alice';
  (subscribeBooks as jest.Mock).mockImplementation((_db, _uid, onBooks: OnBooks) => {
    emit = (books, fromCache = false, pendingIds = []) => onBooks(books, fromCache, pendingIds);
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
  const { result } = await renderHook(() => useBooks(), { wrapper: BooksProvider });
  expect(result.current.loading).toBe(true);
  expect(subscribeBooks).toHaveBeenCalledWith({ fake: 'db' }, 'alice', expect.any(Function));
  const books = [book()];
  await act(() => emit(books));
  expect(result.current).toEqual(expect.objectContaining({ loading: false, books }));
});

// After the app is added to the Home Screen again, the phone's copy starts empty; taking that as the
// reader's whole library showed an empty shelf until the server answered.
describe("an empty list from the phone's own copy", () => {
  const setOnline = (online: boolean) =>
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => online });
  afterEach(() => {
    setOnline(true);
    jest.useRealTimers();
  });

  test('keeps loading while online, until the server answers', async () => {
    const { result } = await renderHook(() => useBooks(), { wrapper: BooksProvider });
    await act(() => emit([], true));
    expect(result.current.loading).toBe(true);
    await act(() => emit([], false));
    expect(result.current).toEqual(expect.objectContaining({ loading: false, books: [] }));
  });

  test('is the answer when offline', async () => {
    setOnline(false);
    const { result } = await renderHook(() => useBooks(), { wrapper: BooksProvider });
    await act(() => emit([], true));
    expect(result.current.loading).toBe(false);
  });

  test('is the answer after 3 seconds with no word from the server', async () => {
    jest.useFakeTimers();
    const { result } = await renderHook(() => useBooks(), { wrapper: BooksProvider });
    await act(() => emit([], true));
    await act(() => jest.advanceTimersByTime(2900));
    expect(result.current.loading).toBe(true);
    await act(() => jest.advanceTimersByTime(100));
    expect(result.current.loading).toBe(false);
  });

  test("books in the phone's copy show at once", async () => {
    const { result } = await renderHook(() => useBooks(), { wrapper: BooksProvider });
    const books = [book()];
    await act(() => emit(books, true));
    expect(result.current).toEqual(expect.objectContaining({ loading: false, books }));
  });
});

test('readingBook is the book with status reading, or null', async () => {
  const { result } = await renderHook(() => useBooks(), { wrapper: BooksProvider });
  await act(() => emit([book()]));
  expect(result.current.readingBook).toBeNull();
  const reading = book({ status: 'reading', finishedAt: undefined, year: undefined });
  await act(() => emit([book(), reading]));
  expect(result.current.readingBook).toBe(reading);
});

test('syncs profile XP when the total changes, not on every snapshot', async () => {
  await renderHook(() => useBooks(), { wrapper: BooksProvider });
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
  const { result } = await renderHook(() => useBooks(), { wrapper: BooksProvider });
  expect(result.current.synced).toBe(false);
  const books = [book()];
  await act(() => emit(books, true));
  expect(result.current).toEqual(expect.objectContaining({ loading: false, synced: false }));
  await act(() => emit(books, false));
  expect(result.current.synced).toBe(true);
  await act(() => emit(books, true));
  expect(result.current.synced).toBe(false);
});

test('useBooks needs a BooksProvider', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  await expect(renderHook(() => useBooks())).rejects.toThrow('useBooks needs a BooksProvider');
});

test('two screens share one subscription', async () => {
  const Screen = ({ name }: { name: string }) => <Text>{`${name}: ${useBooks().books.length}`}</Text>;
  const screen = await render(
    <BooksProvider>
      <Screen name="shelf" />
      <Screen name="decor" />
    </BooksProvider>,
  );
  await act(() => emit([book(), book()]));
  expect(screen.getByText('shelf: 2')).toBeTruthy();
  expect(screen.getByText('decor: 2')).toBeTruthy();
  expect(subscribeBooks).toHaveBeenCalledTimes(1);
  expect(syncProfileXp).toHaveBeenCalledTimes(1);
});

test('localChange and pendingIds follow the latest snapshot', async () => {
  const { result } = await renderHook(() => useBooks(), { wrapper: BooksProvider });
  expect(result.current.localChange).toBe(false);
  const mine = book();
  await act(() => emit([mine], true, [mine.id]));
  expect(result.current.localChange).toBe(true);
  expect(result.current.pendingIds).toEqual([mine.id]);
  await act(() => emit([mine], false, []));
  expect(result.current.localChange).toBe(false);
  expect(result.current.pendingIds).toEqual([]);
});

test("forgets the previous reader's books", async () => {
  const { result, rerender } = await renderHook(() => useBooks(), { wrapper: BooksProvider });
  await act(() => emit([book()], false, ['x']));
  expect(result.current.books).toHaveLength(1);
  mockUid = 'bob';
  await rerender({});
  expect(result.current).toEqual(expect.objectContaining({ books: [], loading: true, localChange: false, pendingIds: [] }));
});
