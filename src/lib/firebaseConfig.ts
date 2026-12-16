import type { FirebaseOptions } from 'firebase/app';

type Env = Record<string, string | undefined>;

const KEYS = {
  apiKey: 'EXPO_PUBLIC_FIREBASE_API_KEY',
  authDomain: 'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN',
  projectId: 'EXPO_PUBLIC_FIREBASE_PROJECT_ID',
  appId: 'EXPO_PUBLIC_FIREBASE_APP_ID',
  messagingSenderId: 'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
} as const;

/** Builds Firebase options from EXPO_PUBLIC_FIREBASE_* values, naming every missing key. */
export function readFirebaseConfig(env: Env): FirebaseOptions {
  const missing = Object.values(KEYS).filter((name) => !env[name]);
  if (missing.length > 0) {
    throw new Error(`Missing Firebase settings in .env: ${missing.join(', ')}`);
  }
  return {
    apiKey: env[KEYS.apiKey],
    authDomain: env[KEYS.authDomain],
    projectId: env[KEYS.projectId],
    appId: env[KEYS.appId],
    messagingSenderId: env[KEYS.messagingSenderId],
  };
}

/**
 * The app's env. Expo only inlines EXPO_PUBLIC_* variables read by their full name,
 * so each one is spelled out here rather than read with env[name].
 */
export function appEnv(): Env {
  return {
    EXPO_PUBLIC_FIREBASE_API_KEY: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    EXPO_PUBLIC_FIREBASE_PROJECT_ID: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    EXPO_PUBLIC_FIREBASE_APP_ID: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  };
}
