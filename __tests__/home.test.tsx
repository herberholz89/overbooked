import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { useReducer } from 'react';
import { StyleSheet } from 'react-native';

import HomeScreen from '@/app/index';
import { signOutUser } from '@/features/auth/authService';
import type { Book } from '@/features/books/types';
import { useBooks } from '@/features/books/useBooks';
import { rowsFor } from '@/features/shelf/bookcases';
import { addShelfRow } from '@/features/shelf/shelfStore';
import type { ShelfItem } from '@/features/shelf/types';
import { useShelf } from '@/features/shelf/useShelf';
import { roomFor } from '@/theme/rooms';

jest.mock('@/lib/firebase', () => ({ db: { fake: 'db' } }));
jest.mock('@/features/auth/authService', () => ({ signOutUser: jest.fn().mockResolvedValue(undefined) }));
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

function withShelf(books: Book[], shelf: { items?: ShelfItem[]; overflow?: Book[]; loading?: boolean } = {}) {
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
    room: roomFor(),
    booksById: new Map(books.map((b) => [b.id, b])),
    ...shelf,
  });
}

const renderHome = () => renderRouter({ index: HomeScreen, add: () => null }, { initialUrl: '/' });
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

test('says so while the shelf is loading', async () => {
  withShelf([], { loading: true });
  await renderHome();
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

test.each([
  ['while the shelf is loading', [], { loading: true }],
  ['when the reader has books in another year', [book('old', { year: 2025 })], {}],
])('no empty state %s', async (_when, books, shelf) => {
  withShelf(books, shelf);
  await renderHome();
  expect(screen.queryByText(EMPTY)).toBeNull();
});

test('"Add a book" goes to /add', async () => {
  await renderHome();
  await fireEvent.press(screen.getByRole('button', { name: 'Add a book' }));
  expect(screen).toHavePathname('/add');
});

test('shows who is signed in and the build', async () => {
  await renderHome();
  expect(screen.getByText('Signed in as Alice')).toBeTruthy();
  expect(screen.getByText('Build 2026-12-17T10:00:00Z')).toBeTruthy();
});

test('Sign out signs the reader out', async () => {
  await renderHome();
  await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
  expect(signOutUser).toHaveBeenCalled();
});
