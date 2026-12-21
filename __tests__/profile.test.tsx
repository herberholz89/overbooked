import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import ProfileScreen from '@/app/(tabs)/profile';
import { signOutUser } from '@/features/auth/authService';

jest.mock('@/features/auth/authService', () => ({ signOutUser: jest.fn().mockResolvedValue(undefined) }));
jest.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({ user: { uid: 'alice', displayName: 'Alice' }, loading: false }),
}));

const ORIGINAL_BUILD_TIME = process.env.EXPO_PUBLIC_BUILD_TIME;
beforeEach(() => {
  process.env.EXPO_PUBLIC_BUILD_TIME = '2026-12-17T10:00:00Z';
});
afterEach(() => {
  process.env.EXPO_PUBLIC_BUILD_TIME = ORIGINAL_BUILD_TIME;
});

const renderProfile = () => renderRouter({ profile: ProfileScreen }, { initialUrl: '/profile' });

test('shows who is signed in and the build', async () => {
  await renderProfile();
  expect(screen.getByText('Profile')).toBeTruthy();
  expect(screen.getByText('Signed in as Alice')).toBeTruthy();
  expect(screen.getByText('Build 2026-12-17T10:00:00Z')).toBeTruthy();
});

test('Sign out signs the reader out', async () => {
  await renderProfile();
  await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
  expect(signOutUser).toHaveBeenCalled();
});
