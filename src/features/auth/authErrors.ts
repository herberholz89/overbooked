const MISMATCH = "That email and password don't match.";

const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': MISMATCH,
  'auth/wrong-password': MISMATCH,
  'auth/user-not-found': MISMATCH,
  'auth/email-already-in-use': "There's already an account with that email. Try signing in.",
  'auth/weak-password': 'Use at least 6 characters for your password.',
  'auth/invalid-email': "That doesn't look like an email address.",
  'auth/network-request-failed': "Can't reach the internet right now. Try again when you're online.",
  'auth/too-many-requests': 'Too many tries. Wait a minute and try again.',
  'auth/missing-password': 'Type your password.',
  'auth/missing-email': 'Type your email address.',
};

/** Turns a Firebase Auth error code into a message a reader can act on. */
export function mapAuthError(code: string): string {
  return MESSAGES[code] ?? 'Something went wrong. Try again.';
}

/** Reads the code from anything thrown by Firebase Auth, then maps it. */
export function authErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
      ? error.code
      : '';
  return mapAuthError(code);
}
