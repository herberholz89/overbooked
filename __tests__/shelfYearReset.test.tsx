import { useFonts } from 'expo-font';
import { Slot } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Pressable, Text } from 'react-native';

import RootLayout from '@/app/_layout';
import { useShelfYear } from '@/features/shelf/ShelfYear';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: jest.fn(() => [true, null]) }));
jest.mock('@/lib/firebase', () => ({ db: {} }));
jest.mock('@/features/books/bookStore', () => ({
  subscribeBooks: jest.fn((_db, _uid, onBooks) => {
    onBooks([], false, []);
    return () => {};
  }),
  syncProfileXp: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('@/features/profile/userProfile', () => ({ subscribeUnlocks: jest.fn(() => () => {}) }));
// A tiny live store, so the test can sign one reader out and another in while the app is open.
type AuthState = { user: { uid: string } | null; loading: boolean };
let mockAuth: AuthState = { user: { uid: 'alice' }, loading: false };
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

function Probe() {
  const { placing, requestPlace } = useShelfYear();
  return (
    <Pressable accessibilityRole="button" onPress={() => requestPlace('potted-fern', 2026)}>
      <Text>{`placing: ${placing?.decorationId ?? 'nothing'}`}</Text>
    </Pressable>
  );
}

beforeEach(() => (useFonts as jest.Mock).mockReturnValue([true, null]));

test("a decoration waiting to be placed doesn't carry over to the next reader", async () => {
  await renderRouter(
    {
      _layout: RootLayout,
      '(tabs)/_layout': () => <Slot />,
      '(tabs)/index': Probe,
      'sign-in': () => <Text>Sign-in screen</Text>,
    },
    { initialUrl: '/' },
  );
  await fireEvent.press(screen.getByText('placing: nothing'));
  expect(screen.getByText('placing: potted-fern')).toBeTruthy();
  await act(() => setAuth({ user: null, loading: false }));
  expect(screen.getByText('Sign-in screen')).toBeTruthy();
  await act(() => setAuth({ user: { uid: 'bob' }, loading: false }));
  expect(screen.getByText('placing: nothing')).toBeTruthy();
});
