import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { useReducer } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import HomeScreen from '@/app/(tabs)/index';
import type { Book } from '@/features/books/types';
import { useBooks } from '@/features/books/useBooks';
import { ShelfYearProvider } from '@/features/shelf/ShelfYear';
import { rowsFor } from '@/features/shelf/bookcases';
import { addShelfRow } from '@/features/shelf/shelfStore';
import type { ShelfItem } from '@/features/shelf/types';
import { useShelf } from '@/features/shelf/useShelf';
import { roomFor } from '@/theme/rooms';

jest.mock('@/lib/firebase', () => ({ db: { fake: 'db' } }));
jest.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ user: { uid: 'alice', displayName: 'Alice' }, loading: false }),
}));
jest.mock('@/features/books/useBooks', () => ({ useBooks: jest.fn() }));
jest.mock('@/features/shelf/useShelf', () => ({ useShelf: jest.fn() }));
jest.mock('@/features/shelf/shelfStore', () => ({ addShelfRow: jest.fn() }));

const ORIGINAL_BUILD_TIME = process.env.EXPO_PUBLIC_BUILD_TIME;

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

function withShelf(
  books: Book[],
  shelf: { items?: ShelfItem[]; overflow?: Book[]; loading?: boolean; rows?: ReturnType<typeof rowsFor> } = {},
) {
  (useBooks as jest.Mock).mockReturnValue({
    books,
    loading: false,
    readingBook: books.find((b) => b.status === 'reading') ?? null,
    synced: true,
  });
  (useShelf as jest.Mock).mockReturnValue({
    loading: false,
    items: [],
    overflow: [],
    rows: rowsFor('oak-classic'),
    caseRowCount: 4,
    room: roomFor(),
    booksById: new Map(books.map((b) => [b.id, b])),
    ...shelf,
  });
}

const layout = async (width = 378, height = 600) =>
  fireEvent(screen.getByTestId('bookcase-area'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width, height } } });
/** The app's root layout gives every screen the gesture root; this test renders the screen alone. */
// The shelf's year lives in ShelfYearProvider, shared with Decor (see the tabs layout).
function ShelfWithGestures() {
  return (
    <ShelfYearProvider>
      <GestureHandlerRootView>
        <HomeScreen />
      </GestureHandlerRootView>
    </ShelfYearProvider>
  );
}
const renderHome = async (size?: { width: number; height: number }) => {
  await renderRouter({ index: ShelfWithGestures, add: () => null }, { initialUrl: '/' });
  await layout(size?.width, size?.height);
};
const normalSpineWidth = (label: string) => StyleSheet.flatten(screen.getByLabelText(label).props.style).width;
const button = (name: string) => screen.getByRole('button', { name });
const EMPTY = "Your shelf is empty. Add a book you've finished, or the one you're reading now.";

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 11, 17, 21, 0));
  jest.clearAllMocks();
  (addShelfRow as jest.Mock).mockResolvedValue(undefined);
  process.env.EXPO_PUBLIC_BUILD_TIME = '2026-12-17T10:00:00Z';
  withShelf([]);
});
afterEach(() => jest.useRealTimers());
afterAll(() => {
  process.env.EXPO_PUBLIC_BUILD_TIME = ORIGINAL_BUILD_TIME;
});

test('draws each item on the shelf', async () => {
  withShelf(
    [
      book('p', { title: 'Piranesi', authors: ['Susanna Clarke'] }),
      book('d', { title: 'Dune', authors: ['Frank Herbert'], status: 'reading' }),
    ],
    {
      items: [
        { id: 'book-p', kind: 'book', bookId: 'p', row: 0, offset: 3 },
        { id: 'faceout-d', kind: 'faceout', bookId: 'd', row: 1, offset: 0 },
      ],
    },
  );
  await renderHome();
  expect(screen.getByLabelText('Piranesi, by Susanna Clarke')).toBeTruthy();
  expect(screen.getByLabelText('Reading now: Dune, by Frank Herbert')).toBeTruthy();

  const spine = StyleSheet.flatten(screen.getByLabelText('Piranesi, by Susanna Clarke').props.style);
  const slot = StyleSheet.flatten(screen.getByTestId('item-book-p').props.style);
  const unit = Number(spine.width) / 2;
  expect(slot).toEqual(expect.objectContaining({ position: 'absolute', left: 3 * unit, bottom: 0 }));
});

test('draws a saved stack and decoration', async () => {
  withShelf([book('a', { title: 'Piranesi' }), book('b', { title: 'Dune' })], {
    items: [
      { id: 'stack-a', kind: 'stack', row: 0, offset: 0, bookIds: ['a', 'b'], topper: { decorationId: 'tea-cup' } },
      { id: 'd1', kind: 'decoration', decorationId: 'bookend', row: 1, offset: 4, mirrored: true },
    ],
  });
  await renderHome();
  expect(screen.getByLabelText('Lying flat: Piranesi')).toBeTruthy();
  expect(screen.getByLabelText('Lying flat: Dune')).toBeTruthy();
  expect(screen.getByLabelText('Cup of tea')).toBeTruthy();
  expect(screen.getByLabelText('Bookend, mirrored')).toBeTruthy();
});

test("the trailing plant's leaves don't catch taps", async () => {
  withShelf([], { items: [{ id: 'd1', kind: 'decoration', decorationId: 'trailing-plant', row: 0, offset: 0 }] });
  await renderHome();
  const hang = screen.getByTestId('hang-d1');
  expect(hang.props.pointerEvents).toBe('none');
  expect(StyleSheet.flatten(hang.props.style).height).toBe(4 * 11);
});

test('leaves on the bottom row stop at the board', async () => {
  withShelf([], { items: [{ id: 'd1', kind: 'decoration', decorationId: 'trailing-plant', row: 3, offset: 0 }] });
  await renderHome();
  expect(StyleSheet.flatten(screen.getByTestId('hang-d1').props.style).height).toBe(11);
});

test('opens on this year and switches years', async () => {
  withShelf([book('old', { year: 2025, finishedAt: '2025-05-01' })]);
  await renderHome();
  expect(useShelf).toHaveBeenLastCalledWith(2026, expect.anything());
  await fireEvent.press(button('Previous year'));
  expect(useShelf).toHaveBeenLastCalledWith(2025, expect.anything());
  expect(screen.getByText('2025')).toBeTruthy();
});

test('moves to the new year when left open over New Year', async () => {
  withShelf([book('a')]);
  const state = (useBooks as jest.Mock)();
  let booksChanged = () => {};
  (useBooks as jest.Mock).mockImplementation(function useBooksLive() {
    const [, rerender] = useReducer((n: number) => n + 1, 0);
    booksChanged = rerender;
    return { ...state };
  });
  await renderHome();
  jest.setSystemTime(new Date(2027, 0, 1, 9, 0));
  await act(() => booksChanged());
  expect(useShelf).toHaveBeenLastCalledWith(2027, expect.anything());
});

// An empty bookcase while the books load looked like an empty shelf for a moment.
test('no bookcase while the shelf is loading', async () => {
  withShelf([], { loading: true });
  await renderHome();
  expect(screen.queryByTestId('row-0')).toBeNull();
});

test('says so only if loading takes a moment, so a quick load shows no flash of text', async () => {
  withShelf([], { loading: true });
  await renderHome();
  expect(screen.queryByText('Loading your shelf…')).toBeNull();
  await act(() => jest.advanceTimersByTime(1000));
  expect(screen.getByText('Loading your shelf…')).toBeTruthy();
});

test('offers another shelf row when books do not fit', async () => {
  withShelf([book('a'), book('b')], { overflow: [book('a'), book('b')] });
  await renderHome();
  expect(screen.getByText('No room for 2 more books on this shelf.')).toBeTruthy();
  await fireEvent.press(button('Add a shelf row'));
  expect(addShelfRow).toHaveBeenCalledWith({ fake: 'db' }, 'alice', 2026);
});

test('says "book" when only one does not fit', async () => {
  withShelf([book('a')], { overflow: [book('a')] });
  await renderHome();
  expect(screen.getByText('No room for 1 more book on this shelf.')).toBeTruthy();
});

test("says when the book being read is what doesn't fit", async () => {
  const r = book('r', { status: 'reading', finishedAt: undefined, year: undefined });
  withShelf([r], { overflow: [r] });
  await renderHome();
  expect(screen.getByText("No room for the book you're reading on this shelf.")).toBeTruthy();
});

test('counts the finished books apart from the one being read', async () => {
  const r = book('r', { status: 'reading', finishedAt: undefined, year: undefined });
  withShelf([book('a'), r], { overflow: [book('a'), r] });
  await renderHome();
  expect(screen.getByText("No room for the book you're reading and 1 more book on this shelf.")).toBeTruthy();
});

test('does not offer a row when everything fits', async () => {
  await renderHome();
  expect(screen.queryByRole('button', { name: 'Add a shelf row' })).toBeNull();
});

test('never shows set-aside books', async () => {
  withShelf([book('s', { status: 'setAside', title: 'Paused' })]);
  await renderHome();
  expect(screen.queryByText(/Paused/)).toBeNull();
  expect(screen.queryByLabelText(/Paused/)).toBeNull();
});

test('shows the empty state for a new reader', async () => {
  await renderHome();
  expect(screen.getByText(EMPTY)).toBeTruthy();
});

test('an empty shelf offers Add a book', async () => {
  withShelf([]);
  await renderHome();
  await fireEvent.press(button('Add a book'));
  expect(screen).toHavePathname('/add');
});

test('a year with nothing on it says so', async () => {
  withShelf([book('old', { year: 2025, finishedAt: '2025-05-01' })]);
  await renderHome();
  expect(screen.getByText('Nothing on the 2026 shelf yet.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Add a book' })).toBeNull();
});

test('no empty-year line while loading', async () => {
  withShelf([book('old', { year: 2025, finishedAt: '2025-05-01' })], { loading: true });
  await renderHome();
  expect(screen.queryByText(/Nothing on the/)).toBeNull();
});

test.each([
  ['while the shelf is loading', [], { loading: true }],
  ['when the reader has books in another year', [book('old', { year: 2025 })], {}],
])('no empty state %s', async (_when, books, shelf) => {
  withShelf(books, shelf);
  await renderHome();
  expect(screen.queryByText(EMPTY)).toBeNull();
});

test('no add button, sign out or build line on a shelf with books', async () => {
  withShelf([book('d', { title: 'Dune' })]);
  await renderHome();
  expect(screen.queryByRole('button', { name: 'Add a book' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull();
  expect(screen.queryByText(/Signed in as/)).toBeNull();
  expect(screen.queryByText(/^Build /)).toBeNull();
});

const piranesi = () =>
  withShelf([book('p', { title: 'Piranesi', authors: ['Susanna Clarke'] })], {
    items: [{ id: 'book-p', kind: 'book', bookId: 'p', row: 0, offset: 0 }],
  });

test('draws no bookcase until it knows how much room there is', async () => {
  piranesi();
  await renderRouter({ index: ShelfWithGestures, add: () => null }, { initialUrl: '/' });
  expect(screen.queryByLabelText('Piranesi, by Susanna Clarke')).toBeNull();
  await layout();
  expect(normalSpineWidth('Piranesi, by Susanna Clarke')).toBe(22);
});

// On the web, a screen hidden under a book's page measures 0 × 0. Dropping the bookcase then
// redrew it from scratch on the way back, and the shelf blinked.
test('keeps the bookcase while the screen is hidden under another page', async () => {
  piranesi();
  await renderHome();
  await layout(0, 0);
  expect(normalSpineWidth('Piranesi, by Susanna Clarke')).toBe(22);
});

test('the bookcase shrinks to fit a short screen', async () => {
  piranesi();
  await renderHome({ width: 351, height: 420 });
  expect(normalSpineWidth('Piranesi, by Susanna Clarke')).toBe(14);
});

test('added rows scroll inside the bookcase area', async () => {
  withShelf([book('p', { title: 'Piranesi', authors: ['Susanna Clarke'] })], {
    items: [{ id: 'book-p', kind: 'book', bookId: 'p', row: 0, offset: 0 }],
    rows: rowsFor('oak-classic', 2),
  });
  await renderHome();
  expect(normalSpineWidth('Piranesi, by Susanna Clarke')).toBe(22);
});

test('shows the streak for the year on screen; the level is lifetime', async () => {
  withShelf([book('a'), book('b'), book('old', { year: 2025, finishedAt: '2025-05-01' })]);
  await renderHome();
  expect(screen.getByLabelText('2 of 3 books toward a streak bonus')).toBeTruthy();
  expect(screen.getByText('Level 2 · ~2 books to go')).toBeTruthy();
  await fireEvent.press(button('Previous year'));
  expect(screen.getByLabelText('1 of 3 books toward a streak bonus')).toBeTruthy();
  expect(screen.getByText('Level 2 · ~2 books to go')).toBeTruthy();
});
