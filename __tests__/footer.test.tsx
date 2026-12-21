import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { useFonts } from 'expo-font';
import { StyleSheet } from 'react-native';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: jest.fn(() => [true, null]) }));
jest.mock('@/lib/firebase', () => ({ db: {} }));
// A tiny live store, so a test can sign the reader out and back in while the app is open.
type AuthState = { user: { uid: string; displayName: string } | null; loading: boolean };
let mockAuth: AuthState = { user: null, loading: false };
const mockListeners = new Set<() => void>();
jest.mock('@/features/auth/useAuth', () => {
  const { useSyncExternalStore } = jest.requireActual('react');
  return {
    useAuth: () =>
      useSyncExternalStore(
        (l: () => void) => (mockListeners.add(l), () => mockListeners.delete(l)),
        () => mockAuth,
      ),
  };
});
function setAuth(next: AuthState) {
  mockAuth = next;
  mockListeners.forEach((l) => l());
}
jest.mock('@/features/auth/authService', () => ({ signOutUser: jest.fn() }));
jest.mock('@/features/books/bookStore', () => ({
  subscribeBooks: jest.fn((_db, _uid, onBooks) => {
    onBooks([], false, false);
    return () => {};
  }),
  syncProfileXp: jest.fn().mockResolvedValue(undefined),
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
  searchBooks: jest.fn().mockResolvedValue([]),
}));

const signedIn = (uid: string) => setAuth({ user: { uid, displayName: uid }, loading: false });

beforeEach(() => {
  (useFonts as jest.Mock).mockReturnValue([true, null]);
  mockAuth = { user: { uid: 'alice', displayName: 'alice' }, loading: false };
});

// React Navigation labels each footer button "Shelf, tab, 1 of 4".
const tab = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}, tab,`) });
const searchField = () => screen.getByLabelText('Search by title or author');

test('shows four screens in order', async () => {
  await renderRouter('./src/app', { initialUrl: '/' });
  const labels = screen.getAllByRole('button', { name: /, tab, \d of 4$/ }).map((t) => t.props.accessibilityLabel);
  expect(labels).toEqual(['Shelf, tab, 1 of 4', 'Add a book, tab, 2 of 4', 'Decor, tab, 3 of 4', 'Profile, tab, 4 of 4']);
});

test('each one opens its screen', async () => {
  await renderRouter('./src/app', { initialUrl: '/' });
  await fireEvent.press(tab('Add a book'));
  expect(screen).toHavePathname('/add');
  await fireEvent.press(tab('Decor'));
  expect(screen).toHavePathname('/decor');
  await fireEvent.press(tab('Profile'));
  expect(screen).toHavePathname('/profile');
  await fireEvent.press(tab('Shelf'));
  expect(screen).toHavePathname('/');
});

test('the add screen has no back arrow', async () => {
  await renderRouter('./src/app', { initialUrl: '/' });
  await fireEvent.press(tab('Add a book'));
  expect(searchField()).toBeTruthy();
  expect(screen.queryByLabelText(/back/i)).toBeNull();
});

test('switching screens keeps the search', async () => {
  await renderRouter('./src/app', { initialUrl: '/' });
  await fireEvent.press(tab('Add a book'));
  await fireEvent.changeText(searchField(), 'dune');
  await fireEvent.press(tab('Shelf'));
  await fireEvent.press(tab('Add a book'));
  expect(searchField().props.value).toBe('dune');
});

test('signing out clears a half-added book', async () => {
  await renderRouter('./src/app', { initialUrl: '/' });
  await fireEvent.press(tab('Add a book'));
  await fireEvent.changeText(searchField(), 'dune');
  await act(() => setAuth({ user: null, loading: false }));
  expect(screen).toHavePathname('/sign-in');
  await act(() => signedIn('bob'));
  await fireEvent.press(tab('Add a book'));
  expect(searchField().props.value).toBe('');
});

describe('in the installed iPhone app, where iOS reports no room for the home indicator', () => {
  const nav = globalThis.navigator as { standalone?: boolean };
  beforeEach(() => {
    nav.standalone = true;
  });
  afterEach(() => {
    delete nav.standalone;
  });

  test('the footer leaves room for it', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    // The tab buttons sit in a tablist; the bar around them carries the padding.
    const [buttons] = screen.root!.queryAll((n) => n.props.role === 'tablist');
    expect(StyleSheet.flatten(buttons.parent!.props.style).paddingBottom).toBe(34);
  });
});
