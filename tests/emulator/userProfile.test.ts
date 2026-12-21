import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { doc, getDoc, setDoc, type Firestore } from 'firebase/firestore';
import { join } from 'path';

import { ensureUserProfile, subscribeUnlocks } from '@/features/profile/userProfile';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-overbooked-profile',
    firestore: { rules: readFileSync(join(__dirname, '../../firestore.rules'), 'utf8') },
  });
});

afterEach(() => env.clearFirestore());
afterAll(() => env.cleanup());

// The test context's Firestore is the compat instance; the modular API accepts it.
const aliceDb = () => env.authenticatedContext('alice').firestore() as unknown as Firestore;

test('creates the profile with starting values', async () => {
  const db = aliceDb();
  await ensureUserProfile(db, 'alice', 'Alice');
  const snap = await getDoc(doc(db, 'users/alice'));
  expect(snap.data()).toEqual({ displayName: 'Alice', totalXp: 0, level: 1, unlocks: [] });
});

test('does not overwrite an existing profile', async () => {
  const db = aliceDb();
  const existing = { displayName: 'Alice', totalXp: 450, level: 4, unlocks: ['plant-s'] };
  await setDoc(doc(db, 'users/alice'), existing);
  await ensureUserProfile(db, 'alice', 'Someone Else');
  const snap = await getDoc(doc(db, 'users/alice'));
  expect(snap.data()).toEqual(existing);
});

test('subscribeUnlocks gives [] with no profile, then the ids', async () => {
  const db = aliceDb();
  const seen: string[][] = [];
  const unsubscribe = subscribeUnlocks(db, 'alice', (ids) => seen.push(ids));
  await waitFor(() => seen.length >= 1);
  expect(seen[0]).toEqual([]);
  await setDoc(doc(db, 'users/alice'), { displayName: 'Alice', totalXp: 200, level: 2, unlocks: ['bookend', 'potted-fern'] });
  await waitFor(() => seen.some((ids) => ids.length === 2));
  expect(seen.at(-1)).toEqual(['bookend', 'potted-fern']);
  unsubscribe();
});

async function waitFor(check: () => boolean) {
  for (let i = 0; i < 100 && !check(); i++) await new Promise((r) => setTimeout(r, 20));
  expect(check()).toBe(true);
}
