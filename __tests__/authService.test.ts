import { signInWithEmailAndPassword } from 'firebase/auth';

import { signIn } from '@/features/auth/authService';
import { ensureUserProfile } from '@/features/profile/userProfile';

jest.mock('@/lib/firebase', () => ({ auth: { fake: 'auth' }, db: { fake: 'db' } }));
jest.mock('@/features/profile/userProfile', () => ({ ensureUserProfile: jest.fn() }));
jest.mock('@/features/auth/useAuth', () => ({ refreshAuthUser: jest.fn() }));
jest.mock('firebase/auth', () => ({ signInWithEmailAndPassword: jest.fn() }));

const ensure = ensureUserProfile as jest.Mock;
const firebaseSignIn = signInWithEmailAndPassword as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  firebaseSignIn.mockResolvedValue({ user: { uid: 'alice', displayName: 'Alice', email: 'a@x.test' } });
  ensure.mockResolvedValue(undefined);
});

test('signing in trims the email', async () => {
  await signIn('  a@x.test ', 'pw');
  expect(firebaseSignIn).toHaveBeenCalledWith({ fake: 'auth' }, 'a@x.test', 'pw');
});

test('signing in recreates a missing profile', async () => {
  await signIn('a@x.test', 'pw');
  expect(ensure).toHaveBeenCalledWith({ fake: 'db' }, 'alice', 'Alice');
});

test('a failed profile repair does not fail the sign-in', async () => {
  ensure.mockRejectedValue(new Error('offline'));
  await expect(signIn('a@x.test', 'pw')).resolves.toEqual(expect.objectContaining({ uid: 'alice' }));
});
