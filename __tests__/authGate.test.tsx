import { useFonts } from 'expo-font';
import { Slot } from 'expo-router';
import { renderRouter, screen } from 'expo-router/testing-library';
import { within } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import RootLayout from '@/app/_layout';
import { useAuth } from '@/features/auth/useAuth';
import { subscribeBooks } from '@/features/books/bookStore';
import { subscribeUnlocks } from '@/features/profile/userProfile';

jest.mock('@/features/auth/useAuth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/firebase', () => ({ db: {} }));
jest.mock('@/features/books/bookStore', () => ({ subscribeBooks: jest.fn(() => () => {}), syncProfileXp: jest.fn() }));
// The rewards provider is in the root layout now, so signed-in tests start its unlocks subscription.
jest.mock('@/features/profile/userProfile', () => ({ subscribeUnlocks: jest.fn(() => () => {}) }));

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: jest.fn() }));

const mockUseAuth = useAuth as jest.Mock;
const mockUseFonts = useFonts as jest.Mock;

beforeEach(() => mockUseFonts.mockReturnValue([true, null]));

const routes = {
  _layout: RootLayout,
  '(tabs)/_layout': () => <Slot />,
  '(tabs)/index': () => <Text>Home screen</Text>,
  '(tabs)/add': () => <Text>Add screen</Text>,
  '(tabs)/profile': () => <Text>Profile screen</Text>,
  'sign-in': () => <Text>Sign-in screen</Text>,
  'sign-up': () => <Text>Sign-up screen</Text>,
};

test('signed out → sign-in is shown', async () => {
  mockUseAuth.mockReturnValue({ user: null, loading: false });
  await renderRouter(routes, { initialUrl: '/' });
  expect(screen.getByText('Sign-in screen')).toBeTruthy();
  expect(screen.queryByText('Home screen')).toBeNull();
  expect(screen).toHavePathname('/sign-in');
});

test('signed out → no books or unlocks are read', async () => {
  mockUseAuth.mockReturnValue({ user: null, loading: false });
  await renderRouter(routes, { initialUrl: '/' });
  expect(subscribeBooks).not.toHaveBeenCalled();
  expect(subscribeUnlocks).not.toHaveBeenCalled();
});

test('signed in → home is shown', async () => {
  mockUseAuth.mockReturnValue({ user: { uid: 'alice' }, loading: false });
  await renderRouter(routes, { initialUrl: '/' });
  expect(screen.getByText('Home screen')).toBeTruthy();
  expect(screen.queryByText('Sign-in screen')).toBeNull();
});

test('signed in at /sign-in → sent home', async () => {
  mockUseAuth.mockReturnValue({ user: { uid: 'alice' }, loading: false });
  await renderRouter(routes, { initialUrl: '/sign-in' });
  expect(screen.getByText('Home screen')).toBeTruthy();
  expect(screen).toHavePathname('/');
});

test('loading → the mark on the wall', async () => {
  mockUseAuth.mockReturnValue({ user: null, loading: true });
  await renderRouter(routes, { initialUrl: '/' });
  expect(screen.queryByText('Home screen')).toBeNull();
  expect(screen.queryByText('Sign-in screen')).toBeNull();
  expect(within(screen.getByTestId('auth-splash')).getByTestId('brand-mark')).toBeTruthy();
});

test('signed out at /add → sent to sign-in', async () => {
  mockUseAuth.mockReturnValue({ user: null, loading: false });
  await renderRouter(routes, { initialUrl: '/add' });
  expect(screen.getByText('Sign-in screen')).toBeTruthy();
  expect(screen.queryByText('Add screen')).toBeNull();
});

test('waits for the fonts', async () => {
  mockUseAuth.mockReturnValue({ user: { uid: 'alice' }, loading: false });
  mockUseFonts.mockReturnValue([false, null]);
  await renderRouter(routes, { initialUrl: '/' });
  expect(screen.getByTestId('auth-splash')).toBeTruthy();
  expect(screen.queryByText('Home screen')).toBeNull();
});

test('carries on with system fonts when loading them fails', async () => {
  mockUseAuth.mockReturnValue({ user: { uid: 'alice' }, loading: false });
  mockUseFonts.mockReturnValue([false, new Error('offline')]);
  await renderRouter(routes, { initialUrl: '/' });
  expect(screen.getByText('Home screen')).toBeTruthy();
});

test('the shelf has no title bar', async () => {
  mockUseAuth.mockReturnValue({ user: { uid: 'alice' }, loading: false });
  await renderRouter(routes, { initialUrl: '/' });
  const bars = screen.root!.queryAll((n) => n.props.title !== undefined).map((n) => [n.props.title, !!n.props.hidden]);
  expect(bars.every(([, hidden]) => hidden)).toBe(true);
});

test('signed out at /profile → sent to sign-in', async () => {
  mockUseAuth.mockReturnValue({ user: null, loading: false });
  await renderRouter(routes, { initialUrl: '/profile' });
  expect(screen.getByText('Sign-in screen')).toBeTruthy();
  expect(screen.queryByText('Profile screen')).toBeNull();
});

describe('in the installed iPhone app, where iOS draws a white clock over the page', () => {
  const nav = globalThis.navigator as { standalone?: boolean };
  beforeEach(() => {
    nav.standalone = true;
  });
  afterEach(() => {
    delete nav.standalone;
  });

  test.each([
    ['signed in', { uid: 'alice' }, 'Home screen'],
    ['signed out', null, 'Sign-in screen'],
  ])('%s: the screen starts below the clock, with the dark wall behind it', async (_who, user, text) => {
    mockUseAuth.mockReturnValue({ user, loading: false });
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen.getByText(text)).toBeTruthy();
    const style = StyleSheet.flatten(screen.getByTestId('app-frame').props.style);
    expect(style).toEqual(expect.objectContaining({ paddingTop: 62, backgroundColor: '#1f3b3a' }));
  });
});

// The page under the clock strip is the wall too, so iOS's blur under the clock has nothing light to smear.
test.each([
  ['/sign-in', 'Sign-in screen'],
  ['/sign-up', 'Sign-up screen'],
])('signed out: %s sits on the wall', async (url, text) => {
  mockUseAuth.mockReturnValue({ user: null, loading: false });
  await renderRouter(routes, { initialUrl: url });
  let node = screen.getByText(text).parent;
  let background: unknown;
  while (node && background === undefined) {
    background = StyleSheet.flatten(node.props.style)?.backgroundColor;
    node = node.parent;
  }
  expect(background).toBe('#1f3b3a');
});
