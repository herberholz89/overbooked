import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import AddScreen from '@/app/add';
import { searchBooks } from '@/features/search/searchBooks';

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
const { SEARCH_UNAVAILABLE } = jest.requireActual('@/features/search/searchBooks');

const dune = { title: 'Dune', authors: ['Frank Herbert'], source: 'google', sourceId: 'g1' };

beforeEach(() => jest.clearAllMocks());

async function searchFor(text: string) {
  await renderRouter({ add: AddScreen, index: () => null }, { initialUrl: '/add' });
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

test('does not search on every keystroke', async () => {
  await renderRouter({ add: AddScreen, index: () => null }, { initialUrl: '/add' });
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
  await renderRouter({ add: AddScreen, index: () => null }, { initialUrl: '/add' });
  await fireEvent.press(screen.getByRole('button', { name: 'Enter it by hand' }));
  expect(screen.getByLabelText('Title')).toBeTruthy();
});
