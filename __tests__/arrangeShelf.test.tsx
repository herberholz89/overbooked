import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { ScrollView, StyleSheet } from 'react-native';
import { GestureHandlerRootView, State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { useEffect } from 'react';

import HomeScreen from '@/app/(tabs)/index';
import type { Book } from '@/features/books/types';
import { useBooks } from '@/features/books/useBooks';
import { HOLD_MS } from '@/features/shelf/Draggable';
import { ShelfYearProvider, useShelfYear } from '@/features/shelf/ShelfYear';
import { addShelfRow, saveShelfItems, subscribeShelf } from '@/features/shelf/shelfStore';
import type { Shelf, ShelfItem } from '@/features/shelf/types';

jest.mock('@/lib/firebase', () => ({ db: { fake: 'db' } }));
jest.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ user: { uid: 'alice', displayName: 'Alice' }, loading: false }),
}));
jest.mock('@/features/books/useBooks', () => ({ useBooks: jest.fn() }));
jest.mock('@/features/shelf/shelfStore', () => ({
  subscribeShelf: jest.fn(),
  saveShelfItems: jest.fn(),
  addShelfRow: jest.fn(),
}));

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
  addedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});
const standing = (bookId: string, offset: number, row = 0): ShelfItem => ({
  id: `book-${bookId}`,
  kind: 'book',
  bookId,
  row,
  offset,
});
const pile = (id: string, offset: number, bookIds: string[]): ShelfItem => ({ id, kind: 'stack', row: 0, offset, bookIds });
const deco = (id: string, offset: number, row = 0, decorationId = 'bookend'): ShelfItem => ({
  id,
  kind: 'decoration',
  decorationId,
  row,
  offset,
});

/** Asks for a decoration to be placed, as Decor's button does. */
function PlaceOnMount({ id }: { id: string }) {
  const { requestPlace } = useShelfYear();
  useEffect(() => requestPlace(id, 2026), [id, requestPlace]);
  return null;
}
/** Sends the shelf again, as Firestore would; set by renderShelf. */
let emitShelf: (fromCache: boolean, changes?: Partial<Shelf>) => void = () => {};

/** Unit 11 at 378 × 600 (see home.test). */
const U = 11;

async function renderShelf(
  books: Book[],
  items: ShelfItem[],
  { fromCache = false, placing }: { fromCache?: boolean; placing?: string } = {},
) {
  (useBooks as jest.Mock).mockReturnValue({
    books,
    loading: false,
    readingBook: books.find((b) => b.status === 'reading') ?? null,
    synced: true,
    localChange: false,
    pendingIds: [],
  });
  (subscribeShelf as jest.Mock).mockImplementation((_db, _uid, year, onShelf) => {
    const shelf: Shelf = { year, caseId: 'oak-classic', roomId: 'evening-study', items };
    emitShelf = (cached, changes) => onShelf({ ...shelf, ...changes }, cached);
    onShelf(shelf, fromCache);
    return () => {};
  });
  const Wrapped = () => (
    <ShelfYearProvider>
      <GestureHandlerRootView>
        {placing && <PlaceOnMount id={placing} />}
        <HomeScreen />
      </GestureHandlerRootView>
    </ShelfYearProvider>
  );
  await renderRouter({ index: Wrapped, add: () => null, 'book/[id]': () => null }, { initialUrl: '/' });
  await fireEvent(screen.getByTestId('bookcase-area'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 378, height: 600 } },
  });
  // A decoration asked for from Decor is saved while the shelf renders: keep that save.
  if (!placing) (saveShelfItems as jest.Mock).mockClear();
}

// Jest's ScrollView has one scrollTo, shared by every copy.
const { scrollTo } = ScrollView.prototype as unknown as { scrollTo: jest.Mock };
/** Where the bookcase was last scrolled to. */
const scrolledTo = () => scrollTo.mock.lastCall?.[0].y;

/** A hold, then a drag by (dx, dy) points, from a touch at (x, y) inside the piece. */
async function drag(testID: string, dx: number, dy = 0, at = { x: 5, y: 5 }) {
  await act(() =>
    fireGestureHandler(getByGestureTestId(`${testID}-drag`), [
      { state: State.BEGAN, x: at.x, y: at.y, translationX: 0, translationY: 0 },
      { state: State.ACTIVE, x: at.x, y: at.y, translationX: 0, translationY: 0 },
      { state: State.ACTIVE, translationX: dx / 2, translationY: dy / 2 },
      { state: State.ACTIVE, translationX: dx, translationY: dy },
      { state: State.END, translationX: dx, translationY: dy },
    ]),
  );
  // A drop is made two frames later (see Draggable).
  await act(() => jest.advanceTimersByTime(50));
}
async function tap(testID: string) {
  await act(() =>
    fireGestureHandler(getByGestureTestId(`${testID}-tap`), [
      { state: State.BEGAN },
      { state: State.ACTIVE },
      { state: State.END },
    ]),
  );
}
async function doubleTap(testID: string) {
  await act(() =>
    fireGestureHandler(getByGestureTestId(`${testID}-double-tap`), [
      { state: State.BEGAN },
      { state: State.ACTIVE },
      { state: State.END },
    ]),
  );
}
const lastSaved = (): ShelfItem[] => (saveShelfItems as jest.Mock).mock.lastCall[3];
const savedItem = (id: string) => lastSaved().find((i) => i.id === id);

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 11, 17, 21, 0));
  jest.clearAllMocks();
  (saveShelfItems as jest.Mock).mockResolvedValue(undefined);
  (addShelfRow as jest.Mock).mockResolvedValue(undefined);
});
afterEach(() => jest.useRealTimers());

test('dragging a book four units right saves it there', async () => {
  await renderShelf([book('a')], [standing('a', 0)]);
  await drag('drag-book-a', 4 * U);
  expect(saveShelfItems).toHaveBeenCalledTimes(1);
  expect(savedItem('book-a')).toEqual(standing('a', 4));
});

test('a drop with no room springs back and saves nothing', async () => {
  await renderShelf([book('a')], [standing('a', 0)]);
  await drag('drag-book-a', 0, -20 * U);
  expect(saveShelfItems).not.toHaveBeenCalled();
});

test('two same-thickness books swap', async () => {
  await renderShelf([book('a'), book('b')], [standing('a', 0), standing('b', 6)]);
  await drag('drag-book-a', 6 * U);
  expect(savedItem('book-a')).toEqual(standing('a', 6));
  expect(savedItem('book-b')).toEqual(standing('b', 0));
});

// A single tap opens the book only once a second tap can no longer come, so this gap is the wait
// before a book's page opens. The gesture library's default, 500 ms, felt slow on the phone.
test('a second tap must come within 250 ms to count as a double-tap', async () => {
  await renderShelf([book('a')], [standing('a', 3)]);
  const { config } = getByGestureTestId('drag-book-a-double-tap') as unknown as { config: { maxDelayMs?: number } };
  expect(config.maxDelayMs).toBe(250);
});

test('a double-tap lays a book flat, and another stands it up', async () => {
  await renderShelf([book('a')], [standing('a', 3)]);
  await doubleTap('drag-book-a');
  expect(savedItem('stack-a')).toEqual(pile('stack-a', 3, ['a']));
  await doubleTap('drag-stack-a-a');
  expect(savedItem('book-a')).toEqual(standing('a', 3));
  expect(saveShelfItems).toHaveBeenCalledTimes(2);
});

test('a book dropped on a stack lies on top of it', async () => {
  await renderShelf([book('a'), book('c')], [standing('a', 0), pile('s', 10, ['c'])]);
  await drag('drag-book-a', 10 * U);
  expect(lastSaved()).toEqual([pile('s', 10, ['c', 'a'])]);
});

test('taking the top book off a stack', async () => {
  await renderShelf([book('c'), book('d')], [pile('s', 10, ['c', 'd'])]);
  await drag('drag-s-d', -10 * U);
  expect(savedItem('s')).toEqual(pile('s', 10, ['c']));
  // It stands where its middle was: 10 − 10 + (7 − 2) / 2 rounds to 3.
  expect(lastSaved().find((i) => i.kind === 'book')).toEqual(expect.objectContaining({ bookId: 'd', row: 0, offset: 3 }));
});

test('pressing the bottom book moves the whole stack', async () => {
  await renderShelf([book('c'), book('d')], [pile('s', 10, ['c', 'd'])]);
  await drag('drag-s-c', 5 * U);
  expect(lastSaved()).toEqual([pile('s', 15, ['c', 'd'])]);
});

test('a decoration taken off a stack lands where it was let go', async () => {
  const s: ShelfItem = { id: 's', kind: 'stack', row: 0, offset: 10, bookIds: ['c'], topper: { decorationId: 'tea-cup' } };
  await renderShelf([book('c')], [s]);
  await drag('drag-s-topper', 10 * U);
  // It sat centered on the stack, at 10 + (7 − 3) / 2.
  expect(lastSaved().find((i) => i.kind === 'decoration')).toEqual(expect.objectContaining({ row: 0, offset: 22 }));
});

test("the face-out book moves but doesn't lie down", async () => {
  const reading = book('r', { status: 'reading', finishedAt: undefined, year: undefined });
  await renderShelf([reading], [{ id: 'faceout-r', kind: 'faceout', bookId: 'r', row: 0, offset: 0 }]);
  await doubleTap('drag-faceout-r');
  expect(saveShelfItems).not.toHaveBeenCalled();
  await drag('drag-faceout-r', 0, 13 * U);
  expect(lastSaved()).toEqual([{ id: 'faceout-r', kind: 'faceout', bookId: 'r', row: 1, offset: 0 }]);
});

test('no dragging while offline', async () => {
  await renderShelf([book('a')], [standing('a', 0)], { fromCache: true });
  expect(screen.queryByText('Arranging needs a connection.')).toBeNull();
  await drag('drag-book-a', 4 * U);
  expect(saveShelfItems).not.toHaveBeenCalled();
  expect(screen.getByText('Arranging needs a connection.')).toBeTruthy();
});

test("a newer shelf can't be arranged", async () => {
  const cat = { id: 'cat-1', kind: 'shelf-cat', row: 1, offset: 0 } as unknown as ShelfItem;
  await renderShelf([book('a')], [standing('a', 0), cat]);
  await drag('drag-book-a', 4 * U);
  expect(saveShelfItems).not.toHaveBeenCalled();
  expect(
    screen.getByText('This shelf was arranged in a newer version of Overbooked. Reload the app to arrange it.'),
  ).toBeTruthy();
});

test('a drop is made two frames later', async () => {
  // Draggable hides the piece and puts it back first: iOS Safari left a picture behind of a piece
  // taken off the shelf while it was still moved. (Reanimated's styles don't reach props in Jest.)
  await renderShelf([book('a'), book('c')], [standing('a', 0), pile('s', 10, ['c'])]);
  await act(() =>
    fireGestureHandler(getByGestureTestId('drag-book-a-drag'), [
      { state: State.BEGAN, x: 5, y: 5, translationX: 0, translationY: 0 },
      { state: State.ACTIVE, x: 5, y: 5, translationX: 0, translationY: 0 },
      { state: State.ACTIVE, translationX: 10 * U, translationY: 0 },
      { state: State.END, translationX: 10 * U, translationY: 0 },
    ]),
  );
  expect(saveShelfItems).not.toHaveBeenCalled();
  await act(() => jest.advanceTimersByTime(50));
  expect(lastSaved()).toEqual([pile('s', 10, ['c', 'a'])]);
});

test('every piece keeps the browser from scrolling or zooming under it, so a hold can turn into a drag', async () => {
  // Gesture Handler sets touch-action on a piece once per gesture, and a disabled one (the tap on a
  // book) puts the page's pan-x pan-y back: iOS then scrolled a bookcase with added rows instead.
  await renderShelf([book('a'), book('c')], [standing('a', 0), pile('s', 10, ['c'])]);
  for (const id of ['drag-book-a', 'drag-s-c']) {
    const inner = screen.getByTestId(`${id}-touch`);
    expect(StyleSheet.flatten(inner.props.style)).toMatchObject({ touchAction: 'none' });
  }
});

// The owner's phone check found 300 ms slow to start.
test('a drag starts after a fifth of a second', () => {
  expect(HOLD_MS).toBe(200);
});

// The new row was below the screen, so the button seemed to do nothing.
test('Add a shelf row scrolls to the new row', async () => {
  const books = Array.from({ length: 61 }, (_, i) => book(`b${i}`));
  await renderShelf(books, []);
  await fireEvent.press(screen.getByRole('button', { name: 'Add a shelf row' }));
  await act(() => emitShelf(false, { extraRows: 1 }));
  expect(screen.queryByRole('button', { name: 'Add a shelf row' })).toBeNull();
  expect(scrolledTo()).toBe(66 * U - 600);
});

describe('decorations', () => {
  test('a decoration from Decor lands in the first free spot', async () => {
    await renderShelf([book('a')], [standing('a', 0)], { placing: 'bookend' });
    expect(saveShelfItems).toHaveBeenCalledTimes(1);
    const placed = lastSaved().find((i) => i.kind === 'decoration');
    expect(placed).toMatchObject({ kind: 'decoration', decorationId: 'bookend', row: 0, offset: 2 });
    // Lit up for a moment, so it's easy to find.
    expect(screen.getByTestId('drop-target')).toBeTruthy();
    await act(() => jest.advanceTimersByTime(2000));
    expect(screen.queryByTestId('drop-target')).toBeNull();
  });

  // Seven bookends (4 wide) fill each 30-unit row but for 2 units.
  const full = [0, 1, 2, 3].flatMap((row) => [0, 4, 8, 12, 16, 20, 24].map((o) => deco(`d${row}-${o}`, o, row)));

  test('no room shows a message, saves nothing', async () => {
    await renderShelf([], full, { placing: 'potted-fern' });
    expect(saveShelfItems).not.toHaveBeenCalled();
    expect(screen.getByText('No room for the Potted fern on this shelf.')).toBeTruthy();
  });

  // There was no way to make room: the button only came with a book that didn't fit.
  test('no room offers a shelf row, and the decoration goes on it', async () => {
    await renderShelf([], full, { placing: 'potted-fern' });
    await fireEvent.press(screen.getByRole('button', { name: 'Add a shelf row' }));
    expect(addShelfRow).toHaveBeenCalledWith({ fake: 'db' }, 'alice', 2026);
    expect(saveShelfItems).not.toHaveBeenCalled();
    await act(() => emitShelf(false, { extraRows: 1 }));
    expect(saveShelfItems).toHaveBeenCalledTimes(1);
    expect(lastSaved().at(-1)).toMatchObject({ kind: 'decoration', decorationId: 'potted-fern', row: 4, offset: 0 });
    expect(screen.queryByText('No room for the Potted fern on this shelf.')).toBeNull();
    // Row 4 ends at 66 units; the bookcase area is 600pt tall.
    expect(scrolledTo()).toBe(66 * U - 600);
  });

  test('a row added on another device does not place a decoration', async () => {
    await renderShelf([], full, { placing: 'potted-fern' });
    await act(() => emitShelf(false, { extraRows: 1 }));
    expect(saveShelfItems).not.toHaveBeenCalled();
  });

  test('placing waits until the shelf can be arranged', async () => {
    await renderShelf([book('a')], [standing('a', 0)], { placing: 'bookend', fromCache: true });
    expect(saveShelfItems).not.toHaveBeenCalled();
    // Says why nothing happened yet.
    expect(screen.getByText('Arranging needs a connection.')).toBeTruthy();
    await act(() => emitShelf(false));
    expect(screen.queryByText('Arranging needs a connection.')).toBeNull();
    expect(saveShelfItems).toHaveBeenCalledTimes(1);
    expect(lastSaved().filter((i) => i.kind === 'decoration')).toHaveLength(1);
  });

  test('a decoration waiting for a connection goes on the year it was meant for', async () => {
    const old = book('z', { finishedAt: '2025-03-01', year: 2025 });
    await renderShelf([book('a'), old], [standing('a', 0)], { placing: 'bookend', fromCache: true });
    await fireEvent.press(screen.getByRole('button', { name: 'Previous year' }));
    expect(screen.getByText('2025')).toBeTruthy();
    // Nothing is waiting on this shelf, so there's nothing to explain.
    expect(screen.queryByText('Arranging needs a connection.')).toBeNull();
    const placedOn = () =>
      (saveShelfItems as jest.Mock).mock.calls
        .filter(([, , , items]) => items.some((i: ShelfItem) => i.kind === 'decoration'))
        .map(([, , year]) => year);
    await act(() => emitShelf(false));
    expect(placedOn()).toEqual([]);
    await fireEvent.press(screen.getByRole('button', { name: 'Next year' }));
    await act(() => emitShelf(false));
    expect(placedOn()).toEqual([2026]);
  });

  test('tapping a decoration opens its sheet', async () => {
    await renderShelf([], [deco('d1', 10)]);
    await tap('drag-d1');
    expect(screen.getByText('Take off the shelf')).toBeTruthy();
    expect(screen.getByRole('switch', { name: 'Mirror' })).toBeTruthy();
  });

  test('Take off the shelf removes this copy only', async () => {
    await renderShelf([], [deco('d1', 0), deco('d2', 10)]);
    await tap('drag-d2');
    await fireEvent.press(screen.getByText('Take off the shelf'));
    expect(lastSaved()).toEqual([deco('d1', 0)]);
    expect(screen.queryByText('Take off the shelf')).toBeNull();
  });

  test('a new size from the sheet is saved', async () => {
    await renderShelf([], [deco('d1', 10)]);
    await tap('drag-d1');
    await fireEvent.press(screen.getByRole('button', { name: 'Large' }));
    expect(lastSaved()).toEqual([{ ...deco('d1', 10), variant: 'l' }]);
  });

  test('a topper can be resized and taken off from the stack', async () => {
    await renderShelf([book('c')], [{ id: 's', kind: 'stack', row: 0, offset: 0, bookIds: ['c'], topper: { decorationId: 'bookend' } }]);
    await tap('drag-s-topper');
    await fireEvent.press(screen.getByRole('switch', { name: 'Mirror' }));
    expect(lastSaved()).toEqual([{ ...pile('s', 0, ['c']), topper: { decorationId: 'bookend', mirrored: true } }]);
    await fireEvent.press(screen.getByText('Take off the shelf'));
    expect(lastSaved()).toEqual([pile('s', 0, ['c'])]);
  });

  test('dragging a decoration onto a stack makes it the topper', async () => {
    await renderShelf([book('c')], [pile('s', 0, ['c']), deco('d1', 20)]);
    await drag('drag-d1', -18 * U);
    expect(lastSaved()).toEqual([{ ...pile('s', 0, ['c']), topper: { decorationId: 'bookend' } }]);
  });
});

describe('opening a book', () => {
  test('tapping a spine opens its page', async () => {
    await renderShelf([book('a')], [standing('a', 0)]);
    await tap('drag-book-a');
    expect(screen).toHavePathname('/book/a');
  });

  test('tapping a book in a stack opens that book', async () => {
    await renderShelf([book('a'), book('b'), book('c')], [pile('s', 0, ['a', 'b', 'c'])]);
    await tap('drag-s-b');
    expect(screen).toHavePathname('/book/b');
  });

  test('tapping the face-out book opens it', async () => {
    await renderShelf([book('r', { status: 'reading', finishedAt: undefined, year: undefined })], []);
    await tap('drag-faceout-r');
    expect(screen).toHavePathname('/book/r');
  });

  test('a tap opens the page while offline', async () => {
    await renderShelf([book('a')], [standing('a', 0)], { fromCache: true });
    await tap('drag-book-a');
    expect(screen).toHavePathname('/book/a');
  });

  test('tapping a decoration still opens its sheet', async () => {
    await renderShelf([book('a')], [standing('a', 0), deco('d', 10)]);
    await tap('drag-d');
    expect(screen).toHavePathname('/');
    expect(screen.getByText('Take off the shelf')).toBeTruthy();
  });

  test('a double-tap still lays a book flat and opens nothing', async () => {
    await renderShelf([book('a')], [standing('a', 3)]);
    await doubleTap('drag-book-a');
    expect(screen).toHavePathname('/');
    expect(savedItem('stack-a')).toEqual(pile('stack-a', 3, ['a']));
  });
});
