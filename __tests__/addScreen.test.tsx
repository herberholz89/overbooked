import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';

import AddLayout from '@/app/(tabs)/add/_layout';
import ConfirmScreen from '@/app/(tabs)/add/confirm';
import AddScreen from '@/app/(tabs)/add/index';
import { searchBooks } from '@/features/search/searchBooks';
import { roomFor } from '@/theme/rooms';

jest.mock('@/features/search/searchBooks', () => ({
  ...jest.requireActual('@/features/search/searchBooks'),
  searchBooks: jest.fn(),
}));
jest.mock('@/features/books/useBooks', () => ({
  useBooks: () => ({ books: [], loading: false, readingBook: null }),
}));
jest.mock('@/features/auth/useAuth', () => ({ useAuth: () => ({ user: { uid: 'alice' }, loading: false }) }));
jest.mock('@/lib/firebase', () => ({ db: {} }));

const mockSearch = searchBooks as jest.Mock;
const addRoutes = {
  'add/_layout': AddLayout,
  'add/index': AddScreen,
  'add/confirm': ConfirmScreen,
  index: () => null,
};
const { SEARCH_UNAVAILABLE, SEARCH_OFFLINE } = jest.requireActual('@/features/search/searchBooks');
const setOnLine = (value: boolean | undefined) =>
  Object.defineProperty(globalThis.navigator, 'onLine', { configurable: true, get: () => value });
afterEach(() => setOnLine(undefined));

const dune = { title: 'Dune', authors: ['Frank Herbert'], source: 'google', sourceId: 'g1' };

beforeEach(() => jest.clearAllMocks());

async function searchFor(text: string) {
  await renderRouter(addRoutes, { initialUrl: '/add' });
  await fireEvent.changeText(screen.getByLabelText('Search by title or author'), text);
  await fireEvent.press(screen.getByRole('button', { name: 'Search' }));
}

test('searches when the reader submits', async () => {
  mockSearch.mockResolvedValue([dune]);
  await searchFor('dune');
  expect(mockSearch).toHaveBeenCalledWith('dune', expect.objectContaining({ fetch: expect.any(Function) }));
  expect(await screen.findByText('Dune')).toBeTruthy();
  expect(screen.getByText('Frank Herbert')).toBeTruthy();
});

test('the search page is on the wall', async () => {
  await renderRouter(addRoutes, { initialUrl: '/add' });
  const page = screen.getByTestId('add-search');
  expect(StyleSheet.flatten(page.props.style).backgroundColor).toBe(roomFor().tokens.wall);
});

test('does not search on every keystroke', async () => {
  await renderRouter(addRoutes, { initialUrl: '/add' });
  await fireEvent.changeText(screen.getByLabelText('Search by title or author'), 'du');
  await fireEvent.changeText(screen.getByLabelText('Search by title or author'), 'dune');
  expect(mockSearch).not.toHaveBeenCalled();
});

test('shows a plain message when search is unavailable', async () => {
  mockSearch.mockRejectedValue(new Error(SEARCH_UNAVAILABLE));
  await searchFor('dune');
  expect(await screen.findByText(SEARCH_UNAVAILABLE)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Enter it by hand' })).toBeTruthy();
});

test('offline search says it needs a connection', async () => {
  setOnLine(false);
  mockSearch.mockRejectedValue(new Error(SEARCH_UNAVAILABLE));
  await searchFor('dune');
  expect(await screen.findByText(SEARCH_OFFLINE)).toBeTruthy();
  expect(SEARCH_OFFLINE).toBe('Search needs a connection. You can still add the book by hand.');
  expect(screen.queryByText(SEARCH_UNAVAILABLE)).toBeNull();
  expect(screen.getByLabelText('Search by title or author').props.value).toBe('dune');
  expect(screen.getByRole('button', { name: 'Enter it by hand' })).toBeTruthy();
});

test('a failed search online keeps the old message', async () => {
  setOnLine(true);
  mockSearch.mockRejectedValue(new Error(SEARCH_UNAVAILABLE));
  await searchFor('dune');
  expect(await screen.findByText(SEARCH_UNAVAILABLE)).toBeTruthy();
});

test('says so when nothing matches', async () => {
  mockSearch.mockResolvedValue([]);
  await searchFor('zzqx');
  expect(await screen.findByText('No matches. Try fewer words, or enter it by hand.')).toBeTruthy();
});

test('picking a result opens the confirmation', async () => {
  mockSearch.mockResolvedValue([dune]);
  await searchFor('dune');
  await fireEvent.press(await screen.findByText('Dune'));
  expect(screen.getByText('Adding Dune')).toBeTruthy();
});

test('"Enter it by hand" shows the manual form', async () => {
  await renderRouter(addRoutes, { initialUrl: '/add' });
  await fireEvent.press(screen.getByRole('button', { name: 'Enter it by hand' }));
  expect(screen.getByLabelText('Title')).toBeTruthy();
});

const coverUrl = 'https://books.google.com/dune.jpg';
// The picked book's cover is hidden from screen readers, as the heading names the book.
const coverSources = () =>
  screen.queryAllByTestId('cover-image', { includeHiddenElements: true }).map((i) => JSON.stringify(i.props.source));

test('results show their covers, with a blank one when there is none or it fails', async () => {
  mockSearch.mockResolvedValue([
    { ...dune, coverUrl },
    { ...dune, title: 'Dune Messiah', sourceId: 'g2' },
  ]);
  await searchFor('dune');
  await screen.findByText('Dune Messiah');
  expect(coverSources()).toEqual([expect.stringContaining(coverUrl)]);
  expect(screen.getAllByTestId('blank-cover')).toHaveLength(1);
  await fireEvent(screen.getByTestId('cover-image'), 'error', { nativeEvent: { error: 'gone' } });
  expect(screen.getAllByTestId('blank-cover')).toHaveLength(2);
});

test('the picked book shows its cover before it is added', async () => {
  mockSearch.mockResolvedValue([{ ...dune, coverUrl }]);
  await searchFor('dune');
  await screen.findByText('Dune');
  expect(coverSources()).toHaveLength(1);
  await fireEvent.press(screen.getByText('Dune'));
  expect(screen.getByText('Adding Dune')).toBeTruthy();
  // The results stay underneath, so the confirmation adds a second copy of the cover.
  expect(coverSources()).toEqual([expect.stringContaining(coverUrl), expect.stringContaining(coverUrl)]);
});

test('a result with a long title and many authors stays short, its cover level with the title', async () => {
  const title = 'The Strange Case of the Alchemist’s Daughter and Other Extraordinary Adventures of the Athena Club';
  mockSearch.mockResolvedValue([{ ...dune, title, authors: ['Neil Gaiman', 'Ursula K. Le Guin', 'N. K. Jemisin'] }]);
  await searchFor('athena');
  expect((await screen.findByText(title)).props.numberOfLines).toBe(3);
  expect(screen.getByText('Neil Gaiman, Ursula K. Le Guin, N. K. Jemisin').props.numberOfLines).toBe(1);
  const row = screen.getByRole('button', { name: new RegExp('^The Strange Case') });
  expect(StyleSheet.flatten(row.props.style).alignItems).toBe('flex-start');
});

test('a one-page result says "1 page"', async () => {
  mockSearch.mockResolvedValue([{ ...dune, pageCount: 1 }]);
  await searchFor('dune');
  expect(await screen.findByText('1 page')).toBeTruthy();
});

test('the search label keeps clear of its field', async () => {
  await renderRouter(addRoutes, { initialUrl: '/add' });
  const field = screen.getByLabelText('Search by title or author');
  expect(StyleSheet.flatten(field.parent?.props.style)?.gap).toBeGreaterThan(0);
});
