import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import ProfileScreen from '@/app/(tabs)/profile';
import { signOutUser } from '@/features/auth/authService';
import { useAuth } from '@/features/auth/useAuth';

jest.mock('@/features/auth/authService', () => ({ signOutUser: jest.fn().mockResolvedValue(undefined) }));
jest.mock('@/features/auth/useAuth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/firebase', () => ({ db: 'db' }));
jest.mock('@/lib/saveFile', () => ({ canSaveFiles: () => true, saveFile: jest.fn() }));
jest.mock('@/features/profile/backup', () => ({
  readBackup: jest.fn().mockResolvedValue({}),
  backupFileName: () => 'books.json',
}));

const signedIn = (uid: string, displayName: string) =>
  (useAuth as jest.Mock).mockReturnValue({ user: { uid, displayName }, loading: false });

const ORIGINAL_BUILD_TIME = process.env.EXPO_PUBLIC_BUILD_TIME;
beforeEach(() => {
  signedIn('alice', 'Alice');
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

test("another reader is never offered the first reader's file", async () => {
  await renderProfile();
  await fireEvent.press(screen.getByRole('button', { name: 'Download my books' }));
  expect(screen.getByRole('button', { name: 'Save the file' })).toBeTruthy();
  signedIn('bob', 'Bob');
  // Draws the same screen again, without leaving it.
  await act(async () => router.setParams({ again: '1' }));
  expect(screen.getByText('Signed in as Bob')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Download my books' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Save the file' })).toBeNull();
});
