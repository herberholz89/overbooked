import { act, renderHook } from '@testing-library/react-native';

import type { Book } from '@/features/books/types';
import type { BooksState } from '@/features/books/useBooks';
import { saveShelfItems, subscribeShelf } from '@/features/shelf/shelfStore';
import type { Shelf, ShelfItem } from '@/features/shelf/types';
import { useShelf } from '@/features/shelf/useShelf';

jest.mock('@/lib/firebase', () => ({ db: { fake: 'db' } }));
jest.mock('@/features/auth/useAuth', () => ({ useAuth: () => ({ user: { uid: 'alice' }, loading: false }) }));
jest.mock('@/features/shelf/shelfStore', () => ({ subscribeShelf: jest.fn(), saveShelfItems: jest.fn() }));

const look = { caseId: 'oak-classic', roomId: 'evening-study' };
const db = { fake: 'db' };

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
const readingBook = book('r', { status: 'reading', finishedAt: undefined, year: undefined });
const booksState = (books: Book[], overrides: Partial<BooksState> = {}): BooksState => ({
  books,
  loading: false,
  readingBook: books.find((b) => b.status === 'reading') ?? null,
  synced: true,
  localChange: false,
  pendingIds: [],
  ...overrides,
});
const item = (bookId: string, offset: number): ShelfItem => ({
  id: `book-${bookId}`,
  kind: 'book',
  bookId,
  row: 0,
  offset,
});
const shelf = (items: ShelfItem[], overrides: Partial<Shelf> = {}): Shelf => ({ year: 2026, ...look, items, ...overrides });

let emit: Record<number, (shelf: Shelf | null, fromCache: boolean) => void>;

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 11, 17, 21, 0));
  jest.clearAllMocks();
  emit = {};
  (subscribeShelf as jest.Mock).mockImplementation((_db, _uid, year, onShelf) => {
    emit[year] = onShelf;
    return () => {};
  });
  (saveShelfItems as jest.Mock).mockResolvedValue(undefined);
});
afterEach(() => jest.useRealTimers());

const render = (year: number, state: BooksState) =>
  renderHook((props: { year: number; state: BooksState }) => useShelf(props.year, props.state), {
    initialProps: { year, state },
  });

test('loading until both the books and the shelf report', async () => {
  const { result, rerender } = await render(2026, booksState([], { loading: true }));
  expect(result.current.loading).toBe(true);
  await act(() => emit[2026](null, true));
  expect(result.current.loading).toBe(true);
  await rerender({ year: 2026, state: booksState([]) });
  expect(result.current.loading).toBe(false);
});

test('places books without waiting for the server', async () => {
  const { result } = await render(2026, booksState([book('a')], { synced: false }));
  await act(() => emit[2026](null, true));
  expect(result.current.items).toEqual([item('a', 0)]);
  expect(result.current.booksById.get('a')?.title).toBe('a');
  expect(saveShelfItems).not.toHaveBeenCalled();
});

test.each([
  ['books', false, false],
  ['shelf', true, true],
])('does not save while the %s snapshot is from the cache', async (_which, synced, shelfFromCache) => {
  await render(2026, booksState([book('a')], { synced }));
  await act(() => emit[2026](null, shelfFromCache));
  expect(saveShelfItems).not.toHaveBeenCalled();
});

test('saves once both are synced and the layout changed', async () => {
  await render(2026, booksState([book('a')]));
  await act(() => emit[2026](null, false));
  expect(saveShelfItems).toHaveBeenCalledTimes(1);
  expect(saveShelfItems).toHaveBeenCalledWith(db, 'alice', 2026, [item('a', 0)], look);
  await act(() => emit[2026](shelf([item('a', 0)]), false));
  expect(saveShelfItems).toHaveBeenCalledTimes(1);
});

test('does not create a shelf for an empty year', async () => {
  await render(2025, booksState([book('a')]));
  await act(() => emit[2025](null, false));
  expect(saveShelfItems).not.toHaveBeenCalled();
});

test('places the reading book on this year only', async () => {
  const faceout: ShelfItem = { id: 'faceout-r', kind: 'faceout', bookId: 'r', row: 0, offset: 0 };
  const { result, rerender } = await render(2026, booksState([readingBook]));
  await act(() => emit[2026](shelf([faceout]), false));
  expect(result.current.items).toEqual([faceout]);

  await rerender({ year: 2025, state: booksState([readingBook]) });
  await act(() => emit[2025](shelf([faceout], { year: 2025 }), false));
  expect(result.current.items).toEqual([]);
  expect(saveShelfItems).toHaveBeenCalledWith(db, 'alice', 2025, [], look);
});

test("never mixes one year's layout into another while switching", async () => {
  const state = booksState([book('a'), book('b', { year: 2025, finishedAt: '2025-05-01' })]);
  const { result, rerender } = await render(2026, state);
  await act(() => emit[2026](shelf([item('a', 9)]), false));
  await rerender({ year: 2025, state });
  expect(result.current.loading).toBe(true);
  expect(result.current.items).toEqual([]);
  expect(saveShelfItems).not.toHaveBeenCalled();
});

test('uses extra rows from the shelf', async () => {
  const { result } = await render(2026, booksState([]));
  await act(() => emit[2026](shelf([], { extraRows: 1 }), false));
  expect(result.current.rows).toHaveLength(5);
});

test('says how many rows the bookcase itself has, so added rows can scroll', async () => {
  const { result } = await render(2026, booksState([]));
  await act(() => emit[2026](shelf([], { extraRows: 2 }), false));
  expect(result.current.rows).toHaveLength(6);
  expect(result.current.caseRowCount).toBe(4);
});

describe('holding saves that could lose items', () => {
  const stack = { id: 'cat-1', kind: 'shelf-cat', row: 1, offset: 0 } as unknown as ShelfItem;

  test("never saves a shelf with a kind it doesn't know", async () => {
    const { result } = await render(2026, booksState([book('a')]));
    await act(() => emit[2026](shelf([stack]), false));
    expect(result.current.items).toEqual([item('a', 0)]);
    await act(() => jest.advanceTimersByTime(10_000));
    expect(saveShelfItems).not.toHaveBeenCalled();
  });

  test("waits for a book the shelf names but the list doesn't have yet", async () => {
    const { rerender } = await render(2026, booksState([book('a')]));
    await act(() => emit[2026](shelf([item('a', 0), item('b', 4)]), false));
    await act(() => jest.advanceTimersByTime(4000));
    expect(saveShelfItems).not.toHaveBeenCalled();
    await rerender({ year: 2026, state: booksState([book('a'), book('b')]) });
    await act(() => jest.advanceTimersByTime(10_000));
    expect(saveShelfItems).not.toHaveBeenCalled();
  });

  test("waits for a book a stack names but the list doesn't have yet", async () => {
    const pile = { id: 'stack-a', kind: 'stack', row: 0, offset: 0, bookIds: ['a', 'b'] } as ShelfItem;
    await render(2026, booksState([book('a')]));
    await act(() => emit[2026](shelf([pile]), false));
    await act(() => jest.advanceTimersByTime(4000));
    expect(saveShelfItems).not.toHaveBeenCalled();
    await act(() => jest.advanceTimersByTime(1000));
    expect(saveShelfItems).toHaveBeenCalledTimes(1);
  });

  test('keeps the late book where it was saved', async () => {
    const { result, rerender } = await render(2026, booksState([book('a')]));
    await act(() => emit[2026](shelf([item('a', 0), item('b', 4)]), false));
    await rerender({ year: 2026, state: booksState([book('a'), book('b')]) });
    expect(result.current.items).toEqual([item('a', 0), item('b', 4)]);
  });

  test('saves without a removed book after the wait', async () => {
    await render(2026, booksState([book('a')]));
    await act(() => emit[2026](shelf([item('a', 0), item('b', 4)]), false));
    await act(() => jest.advanceTimersByTime(5000));
    expect(saveShelfItems).toHaveBeenCalledTimes(1);
    expect(saveShelfItems).toHaveBeenCalledWith(db, 'alice', 2026, [item('a', 0)], look);
  });

  test('changing year cancels the wait', async () => {
    const state = booksState([book('a'), book('old', { year: 2025, finishedAt: '2025-03-01' })]);
    const { rerender } = await render(2026, state);
    await act(() => emit[2026](shelf([item('a', 0), item('b', 4)]), false));
    await act(() => jest.advanceTimersByTime(3000));
    await rerender({ year: 2025, state });
    await act(() => jest.advanceTimersByTime(10_000));
    expect(saveShelfItems).not.toHaveBeenCalledWith(db, 'alice', 2026, expect.anything(), expect.anything());
  });

  test("the wait doesn't run out while offline", async () => {
    const { rerender } = await render(2026, booksState([book('a')], { synced: false }));
    await act(() => emit[2026](shelf([item('a', 0), item('b', 4)]), true));
    await act(() => jest.advanceTimersByTime(10_000));
    await rerender({ year: 2026, state: booksState([book('a')]) });
    await act(() => emit[2026](shelf([item('a', 0), item('b', 4)]), false));
    await act(() => jest.advanceTimersByTime(1000));
    expect(saveShelfItems).not.toHaveBeenCalled();
    await rerender({ year: 2026, state: booksState([book('a'), book('b')]) });
    await act(() => jest.advanceTimersByTime(10_000));
    expect(saveShelfItems).not.toHaveBeenCalled();
  });
});

describe('arranging', () => {
  const synced = async (items: ShelfItem[], books: Book[]) => {
    const hook = await render(2026, booksState(books));
    await act(() => emit[2026](shelf(items), false));
    (saveShelfItems as jest.Mock).mockClear();
    return hook;
  };

  test('can arrange once both lists come from the server', async () => {
    const { result } = await synced([item('a', 0)], [book('a')]);
    expect(result.current.canArrange).toBe(true);
    expect(result.current.arrangeBlocked).toBeNull();
  });

  test('not while the shelf is only cached', async () => {
    const { result } = await render(2026, booksState([book('a')]));
    await act(() => emit[2026](shelf([item('a', 0)]), true));
    expect(result.current.canArrange).toBe(false);
    expect(result.current.arrangeBlocked).toBe('offline');
  });

  test('not on a shelf from a newer version', async () => {
    const cat = { id: 'cat-1', kind: 'shelf-cat', row: 1, offset: 0 } as unknown as ShelfItem;
    const { result } = await synced([item('a', 0), cat], [book('a')]);
    expect(result.current.canArrange).toBe(false);
    expect(result.current.arrangeBlocked).toBe('newer');
  });

  test('arrange shows the new layout at once and saves it once', async () => {
    const { result } = await synced([item('a', 0)], [book('a')]);
    await act(() => result.current.arrange([item('a', 10)]));
    expect(result.current.items).toEqual([item('a', 10)]);
    await act(() => jest.advanceTimersByTime(10_000));
    expect(saveShelfItems).toHaveBeenCalledTimes(1);
    expect(saveShelfItems).toHaveBeenCalledWith(db, 'alice', 2026, [item('a', 10)], look);
  });

  test("a second drop builds on the first before it's saved", async () => {
    const { result } = await synced([item('a', 0), item('b', 4)], [book('a'), book('b')]);
    await act(() => result.current.arrange([item('a', 10), item('b', 4)]));
    await act(() => result.current.arrange(result.current.items.map((i) => (i.id === 'book-b' ? item('b', 20) : i))));
    expect(saveShelfItems).toHaveBeenCalledTimes(2);
    expect(saveShelfItems).toHaveBeenLastCalledWith(db, 'alice', 2026, [item('a', 10), item('b', 20)], look);
  });

  test('the held layout ends when the saved shelf catches up, and later changes show', async () => {
    const { result } = await synced([item('a', 0)], [book('a')]);
    await act(() => result.current.arrange([item('a', 10)]));
    await act(() => emit[2026](shelf([item('a', 10)]), false));
    expect(result.current.items).toEqual([item('a', 10)]);
    await act(() => emit[2026](shelf([item('a', 3)]), false));
    expect(result.current.items).toEqual([item('a', 3)]);
    expect(saveShelfItems).toHaveBeenCalledTimes(1);
  });

  test('an ended hold stays ended when the saved shelf goes back to where it started', async () => {
    const { result } = await synced([item('a', 0)], [book('a')]);
    await act(() => result.current.arrange([item('a', 10)]));
    await act(() => emit[2026](shelf([item('a', 10)]), false));
    // Another device moves the book back.
    await act(() => emit[2026](shelf([item('a', 0)]), false));
    expect(result.current.items).toEqual([item('a', 0)]);
    await act(() => result.current.arrange([item('a', 0), item('b', 20)]));
    expect(saveShelfItems).toHaveBeenLastCalledWith(db, 'alice', 2026, [item('a', 0), item('b', 20)], look);
  });

  test('a rejected save shows the shelf as it was, not the rejected layout', async () => {
    const { result } = await synced([item('a', 0)], [book('a')]);
    await act(() => result.current.arrange([item('a', 10)]));
    // Firestore shows the write at once, then rolls it back when the server refuses it.
    await act(() => emit[2026](shelf([item('a', 10)]), true));
    await act(() => emit[2026](shelf([item('a', 0)]), false));
    expect(result.current.items).toEqual([item('a', 0)]);
  });
});
