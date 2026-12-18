import { renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import RootLayout from '@/app/_layout';
import { useAuth } from '@/features/auth/useAuth';

jest.mock('@/features/auth/useAuth', () => ({ useAuth: jest.fn() }));

const mockUseAuth = useAuth as jest.Mock;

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
