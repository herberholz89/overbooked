import { useFonts } from 'expo-font';
import { router } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import { StyleSheet, Text } from 'react-native';

import RootLayout from '@/app/_layout';
import { useAuth } from '@/features/auth/useAuth';
import { setPageBackground } from '@/lib/pageBackground';

jest.mock('@/features/auth/useAuth', () => ({ useAuth: jest.fn() }));

jest.mock('@/lib/pageBackground', () => ({ setPageBackground: jest.fn() }));
jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: jest.fn() }));

const mockUseAuth = useAuth as jest.Mock;
const mockUseFonts = useFonts as jest.Mock;

beforeEach(() => mockUseFonts.mockReturnValue([true, null]));

const routes = {
  _layout: RootLayout,
  index: () => <Text>Home screen</Text>,
  add: () => <Text>Add screen</Text>,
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

test('loading → neither, just a blank splash', async () => {
  mockUseAuth.mockReturnValue({ user: null, loading: true });
  await renderRouter(routes, { initialUrl: '/' });
  expect(screen.queryByText('Home screen')).toBeNull();
  expect(screen.queryByText('Sign-in screen')).toBeNull();
  expect(screen.getByTestId('auth-splash')).toBeTruthy();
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

test('the shelf has no title bar; the add screen keeps its own, with the back button', async () => {
  mockUseAuth.mockReturnValue({ user: { uid: 'alice' }, loading: false });
  await renderRouter(routes, { initialUrl: '/' });
  const bars = () => screen.root!.queryAll((n) => n.props.title !== undefined).map((n) => [n.props.title, !!n.props.hidden]);
  expect(bars()).toEqual([['Overbooked', true]]);
  await act(() => router.push('/add'));
  expect(bars()).toContainEqual(['Add a book', false]);
});

// iOS ends the page early and fills the strip below with the page background.
test('the page background follows the screen: wall for the shelf, light for the others', async () => {
  mockUseAuth.mockReturnValue({ user: { uid: 'alice' }, loading: false });
  await renderRouter(routes, { initialUrl: '/' });
  expect(setPageBackground).toHaveBeenLastCalledWith('#1f3b3a');
  await act(() => router.push('/add'));
  expect(setPageBackground).toHaveBeenLastCalledWith('#f2f2f2');
  await act(() => router.back());
  expect(setPageBackground).toHaveBeenLastCalledWith('#1f3b3a');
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

// iOS tints the area behind the clock with a fixed element found there, or else the page background,
// which is light on these screens.
describe('the strip behind the clock', () => {
  const nav = globalThis.navigator as { standalone?: boolean };
  afterEach(() => {
    delete nav.standalone;
  });

  test.each([
    ['/add', { uid: 'alice' }],
    ['/sign-in', null],
  ])('is a fixed wall-colored bar on %s in the installed iPhone app', async (initialUrl, user) => {
    nav.standalone = true;
    mockUseAuth.mockReturnValue({ user, loading: false });
    await renderRouter(routes, { initialUrl });
    expect(screen.getByTestId('clock-strip')).toHaveStyle({
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      height: 62,
      backgroundColor: '#1f3b3a',
    });
  });

  test('is absent elsewhere', async () => {
    mockUseAuth.mockReturnValue({ user: null, loading: false });
    await renderRouter(routes, { initialUrl: '/sign-in' });
    expect(screen.queryByTestId('clock-strip')).toBeNull();
  });
});
