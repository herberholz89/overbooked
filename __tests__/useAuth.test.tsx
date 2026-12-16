import { act, render, renderHook, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import type { User } from 'firebase/auth';

import { refreshAuthUser, useAuth } from '@/features/auth/useAuth';
import { ensureUserProfile } from '@/features/profile/userProfile';

let emit: (user: User | null) => void = () => {};

jest.mock('@/lib/firebase', () => ({ auth: {}, db: { fake: 'db' } }));
jest.mock('@/features/profile/userProfile', () => ({ ensureUserProfile: jest.fn() }));

const ensure = ensureUserProfile as jest.Mock;
beforeEach(() => ensure.mockReset().mockResolvedValue(undefined));
jest.mock('firebase/auth', () => ({
  onAuthStateChanged: (_auth: unknown, cb: (user: User | null) => void) => {
    emit = cb;
    return () => {};
  },
}));

test('is loading until Firebase reports the signed-in state', async () => {
  const { result } = await renderHook(() => useAuth());
  expect(result.current).toEqual({ user: null, loading: true });

  await act(() => emit(null));
  expect(result.current).toEqual({ user: null, loading: false });
});

test('returns the signed-in user', async () => {
  const { result } = await renderHook(() => useAuth());
  const user = { uid: 'alice', displayName: 'Alice' } as User;
  await act(() => emit(user));
  expect(result.current.user?.displayName).toBe('Alice');
});

test('re-renders with a display name set after sign-up once refreshed', async () => {
  function Name() {
    const { user } = useAuth();
    return <Text>{user?.displayName ?? 'no name'}</Text>;
  }
  const user = { uid: 'alice', displayName: null as string | null };
  await render(<Name />);
  await act(() => emit(user as unknown as User));
  expect(screen.getByText('no name')).toBeTruthy();

  user.displayName = 'Alice';
  await act(() => refreshAuthUser());
  expect(screen.getByText('Alice')).toBeTruthy();
});

describe('profile repair on launch', () => {
  test('a session restored at launch makes sure the profile exists', async () => {
    await renderHook(() => useAuth());
    await act(() => emit({ uid: 'alice', displayName: 'Alice', email: 'a@x.test' } as User));
    expect(ensure).toHaveBeenCalledWith({ fake: 'db' }, 'alice', 'Alice');
  });

  test('falls back to the email when there is no display name', async () => {
    await renderHook(() => useAuth());
    await act(() => emit({ uid: 'alice', displayName: null, email: 'a@x.test' } as unknown as User));
    expect(ensure).toHaveBeenCalledWith({ fake: 'db' }, 'alice', 'a@x.test');
  });

  test('a sign-up after a signed-out launch is left to sign-up itself', async () => {
    await renderHook(() => useAuth());
    await act(() => emit(null));
    await act(() => emit({ uid: 'alice', displayName: null, email: 'a@x.test' } as unknown as User));
    expect(ensure).not.toHaveBeenCalled();
  });

  test('a failed repair does not break the hook', async () => {
    ensure.mockRejectedValue(new Error('offline'));
    const { result } = await renderHook(() => useAuth());
    await act(() => emit({ uid: 'alice', displayName: 'Alice' } as User));
    expect(result.current.user?.uid).toBe('alice');
  });
});
