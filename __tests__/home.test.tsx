import { fireEvent, render, screen } from '@testing-library/react-native';

import HomeScreen from '@/app/index';
import { signOutUser } from '@/features/auth/authService';
import { useAuth } from '@/features/auth/useAuth';
import { isStandalone } from '@/lib/displayMode';

jest.mock('@/features/auth/authService', () => ({ signOutUser: jest.fn().mockResolvedValue(undefined) }));
jest.mock('@/features/auth/useAuth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/displayMode', () => ({ isStandalone: jest.fn() }));

const ORIGINAL_BUILD_TIME = process.env.EXPO_PUBLIC_BUILD_TIME;

beforeEach(() => {
  (useAuth as jest.Mock).mockReturnValue({ user: { uid: 'alice', displayName: 'Alice' }, loading: false });
  (isStandalone as jest.Mock).mockReturnValue(false);
  process.env.EXPO_PUBLIC_BUILD_TIME = '2026-12-15T10:00:00Z';
});

afterAll(() => {
  process.env.EXPO_PUBLIC_BUILD_TIME = ORIGINAL_BUILD_TIME;
});

test('renders the app name', async () => {
  await render(<HomeScreen />);
  expect(screen.getByText('Overbooked')).toBeTruthy();
});

test('shows who is signed in', async () => {
  await render(<HomeScreen />);
  expect(screen.getByText('Signed in as Alice')).toBeTruthy();
});

test('says it was opened in the browser', async () => {
  await render(<HomeScreen />);
  expect(screen.getByText('Opened in browser')).toBeTruthy();
});

test('says it was opened from the home screen', async () => {
  (isStandalone as jest.Mock).mockReturnValue(true);
  await render(<HomeScreen />);
  expect(screen.getByText('Opened from home screen')).toBeTruthy();
});

test('shows the build time', async () => {
  await render(<HomeScreen />);
  expect(screen.getByText('Build 2026-12-15T10:00:00Z')).toBeTruthy();
});

test('Sign out signs the reader out', async () => {
  await render(<HomeScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
  expect(signOutUser).toHaveBeenCalled();
});
