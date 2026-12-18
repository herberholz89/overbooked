import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import HomeScreen from '@/app/index';
import { signOutUser } from '@/features/auth/authService';
import type { Book } from '@/features/books/types';
import { useBooks } from '@/features/books/useBooks';

jest.mock('@/features/auth/authService', () => ({ signOutUser: jest.fn().mockResolvedValue(undefined) }));
jest.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ user: { uid: 'alice', displayName: 'Alice' }, loading: false }),
}));
jest.mock('@/features/books/useBooks', () => ({ useBooks: jest.fn() }));

const ORIGINAL_BUILD_TIME = process.env.EXPO_PUBLIC_BUILD_TIME;

let n = 0;
function book(overrides: Partial<Book>): Book {
  n += 1;
  return {
    id: `b${n}`,
    title: `Book ${n}`,
    authors: ['Some Author'],
    source: 'manual',
    format: 'print',
    status: 'finished',
    spine: 'normal',
    addedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function withBooks(books: Book[]) {
  (useBooks as jest.Mock).mockReturnValue({
    books,
    loading: false,
    readingBook: books.find((b) => b.status === 'reading') ?? null,
  });
}

const renderHome = () => renderRouter({ index: HomeScreen, add: () => null }, { initialUrl: '/' });

beforeEach(() => {
  process.env.EXPO_PUBLIC_BUILD_TIME = '2026-12-17T10:00:00Z';
  withBooks([]);
});

afterAll(() => {
  process.env.EXPO_PUBLIC_BUILD_TIME = ORIGINAL_BUILD_TIME;
});

test('shows the reading-now book under "Reading now", by its display title', async () => {
  withBooks([book({ status: 'reading', title: 'The Fellowship of the Ring', customTitle: 'Fellowship' })]);
  await renderHome();
  expect(screen.getByText('Reading now')).toBeTruthy();
  expect(screen.getByText('Fellowship')).toBeTruthy();
  expect(screen.queryByText('The Fellowship of the Ring')).toBeNull();
});

test('groups finished books by year, newest year first, newest book first', async () => {
  withBooks([
    book({ title: 'Old', finishedAt: '2025-04-01', year: 2025 }),
    book({ title: 'Earlier', finishedAt: '2026-02-01', year: 2026 }),
    book({ title: 'Later', finishedAt: '2026-11-01', year: 2026 }),
  ]);
  await renderHome();
  const order = ['Finished in 2026', 'Later', 'Earlier', 'Finished in 2025', 'Old'].map(
    (text) => screen.getByText(text),
  );
  const all = screen.getAllByText(/Finished in|Later|Earlier|Old/);
  expect(all).toEqual(order);
});

test('never lists set-aside books', async () => {
  withBooks([book({ status: 'setAside', title: 'Paused' })]);
  await renderHome();
  expect(screen.queryByText('Paused')).toBeNull();
});

test('shows an empty state with no books', async () => {
  await renderHome();
  expect(screen.getByText("No books yet. Add one you've finished, or the one you're reading now.")).toBeTruthy();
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
