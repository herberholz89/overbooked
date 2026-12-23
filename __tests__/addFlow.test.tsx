import { useFonts } from 'expo-font';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { addFinishedBook, addReadingBook } from '@/features/books/bookStore';
import type { Book } from '@/features/books/types';
import { searchBooks } from '@/features/search/searchBooks';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: jest.fn(() => [true, null]) }));
jest.mock('@/lib/firebase', () => ({ db: { fake: 'db' } }));
jest.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ user: { uid: 'alice', displayName: 'Alice' }, loading: false }),
}));
let mockBooks: Book[] = [];
jest.mock('@/features/books/bookStore', () => ({
  subscribeBooks: jest.fn((_db, _uid, onBooks) => {
    onBooks(mockBooks, false, []);
    return () => {};
  }),
  syncProfileXp: jest.fn().mockResolvedValue(undefined),
  addFinishedBook: jest.fn().mockResolvedValue(undefined),
  addReadingBook: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('@/features/profile/userProfile', () => ({
  subscribeUnlocks: jest.fn((_db, _uid, onUnlocks) => {
    onUnlocks(['bookend']);
    return () => {};
  }),
}));
jest.mock('@/features/shelf/shelfStore', () => ({
  subscribeShelf: jest.fn((_db, _uid, _year, onShelf) => {
    onShelf(null, false);
    return () => {};
  }),
  saveShelfItems: jest.fn().mockResolvedValue(undefined),
  addShelfRow: jest.fn(),
}));
jest.mock('@/features/search/searchBooks', () => ({
  ...jest.requireActual('@/features/search/searchBooks'),
  searchBooks: jest.fn(),
}));

const db = { fake: 'db' };
const dune = { title: 'Dune', authors: ['Frank Herbert'], source: 'google', sourceId: 'g1', pageCount: 412 };
const piranesi: Book = {
  id: 'p1',
  title: 'Piranesi',
  authors: ['Susanna Clarke'],
  source: 'manual',
  format: 'print',
  status: 'reading',
  spine: 'normal',
  addedAt: '2026-11-01T00:00:00.000Z',
};

beforeEach(() => {
  jest.clearAllMocks();
  (useFonts as jest.Mock).mockReturnValue([true, null]);
  (searchBooks as jest.Mock).mockResolvedValue([dune]);
  mockBooks = [];
});

const tab = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}, tab,`) });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const searchField = () => screen.getByLabelText('Search by title or author');

async function openAdd() {
  await renderRouter('./src/app', { initialUrl: '/' });
  await fireEvent.press(tab('Add a book'));
}

async function pickDune() {
  await fireEvent.changeText(searchField(), 'dune');
  await press('Search');
  await fireEvent.press(await screen.findByText('Dune'));
  expect(screen).toHavePathname('/add/confirm');
}

test('back from the confirmation returns to the results', async () => {
  await openAdd();
  await pickDune();
  await act(() => router.back());
  expect(screen).toHavePathname('/add');
  expect(searchField().props.value).toBe('dune');
  expect(screen.getByText('Dune')).toBeTruthy();
  expect(searchBooks).toHaveBeenCalledTimes(1);
});

test('back returns to the hand-entry form as typed', async () => {
  await openAdd();
  await press('Enter it by hand');
  await fireEvent.changeText(screen.getByLabelText('Title'), 'My Own Book');
  await press('Continue');
  expect(screen).toHavePathname('/add/confirm');
  expect(screen.getByText('Adding My Own Book')).toBeTruthy();
  await act(() => router.back());
  expect(screen.getByLabelText('Title').props.value).toBe('My Own Book');
});

test('leaving Add a book and coming back starts a fresh search', async () => {
  await openAdd();
  await pickDune();
  await press('Finished');
  await fireEvent.press(tab('Shelf'));
  expect(screen).toHavePathname('/');
  await act(() => jest.runOnlyPendingTimers());
  await fireEvent.press(tab('Add a book'));
  expect(screen).toHavePathname('/add');
  expect(searchField().props.value).toBe('');
  expect(screen.queryByText('Dune')).toBeNull();
  // Back from a fresh start doesn't lead to the old book.
  expect(screen.queryByLabelText('Go back')).toBeNull();
});

test('the clear button empties the search and its results', async () => {
  await openAdd();
  expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
  await fireEvent.changeText(searchField(), 'dune');
  await press('Search');
  expect(await screen.findByText('Dune')).toBeTruthy();
  await press('Clear search');
  expect(searchField().props.value).toBe('');
  expect(screen.queryByText('Dune')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
});

test('the swap question is its own page, and Cancel goes back one step', async () => {
  mockBooks = [piranesi];
  await openAdd();
  await pickDune();
  await press('Reading now');
  await press('Add to shelf');
  expect(screen).toHavePathname('/add/swap');
  expect(screen.getByText('What about Piranesi?')).toBeTruthy();
  await press('Cancel');
  expect(screen).toHavePathname('/add/confirm');
  expect(screen.getByRole('button', { name: 'Reading now' }).props.accessibilityState).toEqual({ selected: true });
  expect(addReadingBook).not.toHaveBeenCalled();
});

test('the swap question uses the current book’s custom name', async () => {
  mockBooks = [{ ...piranesi, customTitle: 'The house one' }];
  await openAdd();
  await pickDune();
  await press('Reading now');
  await press('Add to shelf');
  expect(screen.getByText('What about The house one?')).toBeTruthy();
});

test('"I finished it" finishes the current book today and starts the new one', async () => {
  jest.useFakeTimers({ doNotFake: ['setTimeout', 'setInterval', 'setImmediate', 'queueMicrotask', 'nextTick'] }).setSystemTime(
    new Date(2026, 11, 17, 21, 0),
  );
  mockBooks = [piranesi];
  await openAdd();
  await pickDune();
  await press('Reading now');
  await fireEvent.changeText(screen.getByLabelText('Pages'), '');
  await press('Add to shelf');
  await press('I finished it');
  const { pageCount: _pages, ...duneWithoutPages } = dune;
  expect(addReadingBook).toHaveBeenCalledWith(db, 'alice', duneWithoutPages, { format: 'print' }, {
    bookId: 'p1',
    action: 'finish',
    finishedAt: '2026-12-17',
  });
  expect(screen).toHavePathname('/');
  jest.useRealTimers();
});

test('"Set it aside" sets the current book aside and starts the new one, once', async () => {
  mockBooks = [piranesi];
  await openAdd();
  await pickDune();
  await press('Reading now');
  await press('Add to shelf');
  const setAside = screen.getByRole('button', { name: 'Set it aside' });
  await fireEvent.press(setAside);
  await fireEvent.press(setAside);
  expect(addReadingBook).toHaveBeenCalledTimes(1);
  expect(addReadingBook).toHaveBeenCalledWith(db, 'alice', dune, { format: 'print' }, { bookId: 'p1', action: 'setAside' });
  expect(screen).toHavePathname('/');
});

test('after adding, the shelf shows and Add a book starts fresh', async () => {
  await openAdd();
  await pickDune();
  await press('Finished');
  await press('Add to shelf');
  expect(addFinishedBook).toHaveBeenCalledTimes(1);
  expect(screen).toHavePathname('/');
  await fireEvent.press(tab('Add a book'));
  expect(screen).toHavePathname('/add');
  expect(searchField().props.value).toBe('');
  expect(screen.queryByText('Dune')).toBeNull();
});

test('adding a second book works the same way', async () => {
  await openAdd();
  await pickDune();
  await press('Finished');
  await press('Add to shelf');
  await fireEvent.press(tab('Add a book'));
  await pickDune();
  await act(() => router.back());
  expect(screen).toHavePathname('/add');
  await fireEvent.press(await screen.findByText('Dune'));
  await press('Finished');
  await press('Add to shelf');
  expect(addFinishedBook).toHaveBeenCalledTimes(2);
  expect(screen).toHavePathname('/');
});

test('back from a set-aside book shows Add a book', async () => {
  mockBooks = [{ ...piranesi, status: 'setAside' }];
  await openAdd();
  await fireEvent.press(screen.getByRole('button', { name: 'Piranesi, set aside' }));
  expect(screen).toHavePathname('/book/p1');
  await act(() => router.back());
  expect(screen).toHavePathname('/add');
  expect(searchField()).toBeTruthy();
});

test.each(['/add/confirm', '/add/swap'])('opening %s with nothing picked goes to search', async (url) => {
  await renderRouter('./src/app', { initialUrl: url });
  expect(screen).toHavePathname('/add');
  expect(searchField()).toBeTruthy();
});
