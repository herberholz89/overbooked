import { readFirebaseConfig } from '@/lib/firebaseConfig';

const fullEnv = {
  EXPO_PUBLIC_FIREBASE_API_KEY: 'key-123',
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: 'overbooked.firebaseapp.com',
  EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'overbooked',
  EXPO_PUBLIC_FIREBASE_APP_ID: '1:123:web:abc',
  EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: '123',
};

test('returns options when all keys are set', () => {
  expect(readFirebaseConfig(fullEnv)).toEqual({
    apiKey: 'key-123',
    authDomain: 'overbooked.firebaseapp.com',
    projectId: 'overbooked',
    appId: '1:123:web:abc',
    messagingSenderId: '123',
  });
});

test('lists every missing key', () => {
  const env = { ...fullEnv, EXPO_PUBLIC_FIREBASE_API_KEY: undefined, EXPO_PUBLIC_FIREBASE_APP_ID: '' };
  expect(() => readFirebaseConfig(env)).toThrow(
    /EXPO_PUBLIC_FIREBASE_API_KEY[\s\S]*EXPO_PUBLIC_FIREBASE_APP_ID/,
  );
});
