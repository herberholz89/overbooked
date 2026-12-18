import { authErrorMessage, mapAuthError } from '@/features/auth/authErrors';

test.each([
  ['auth/invalid-credential', "That email and password don't match."],
  ['auth/wrong-password', "That email and password don't match."],
  ['auth/user-not-found', "That email and password don't match."],
  ['auth/email-already-in-use', "There's already an account with that email. Try signing in."],
  ['auth/weak-password', 'Use at least 6 characters for your password.'],
  ['auth/invalid-email', "That doesn't look like an email address."],
  ['auth/network-request-failed', "Can't reach the internet right now. Try again when you're online."],
  ['auth/too-many-requests', 'Too many tries. Wait a minute and try again.'],
  ['auth/missing-password', 'Type your password.'],
  ['auth/missing-email', 'Type your email address.'],
  ['auth/internal-error', 'Something went wrong. Try again.'],
  ['', 'Something went wrong. Try again.'],
])('%s → %s', (code, message) => {
  expect(mapAuthError(code)).toBe(message);
});

describe('authErrorMessage', () => {
  test('reads the code from a thrown Firebase error', () => {
    expect(authErrorMessage({ code: 'auth/weak-password' })).toBe('Use at least 6 characters for your password.');
  });

  test('falls back for errors without a code', () => {
    expect(authErrorMessage(new Error('boom'))).toBe('Something went wrong. Try again.');
    expect(authErrorMessage(undefined)).toBe('Something went wrong. Try again.');
  });
});
