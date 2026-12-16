import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { join } from 'path';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-overbooked-rules',
    firestore: { rules: readFileSync(join(__dirname, '../../firestore.rules'), 'utf8') },
  });
});

afterEach(() => env.clearFirestore());
afterAll(() => env.cleanup());

const alice = () => env.authenticatedContext('alice').firestore();
const bob = () => env.authenticatedContext('bob').firestore();

async function seedAlice() {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'users/alice'), { displayName: 'Alice' });
    await setDoc(doc(ctx.firestore(), 'users/alice/books/b1'), { title: 'Book' });
  });
}

test('owner can write and read own profile', async () => {
  await assertSucceeds(setDoc(doc(alice(), 'users/alice'), { displayName: 'Alice' }));
  await assertSucceeds(getDoc(doc(alice(), 'users/alice')));
});

test('owner can write a nested book', async () => {
  await assertSucceeds(setDoc(doc(alice(), 'users/alice/books/b1'), { title: 'Book' }));
});

test('other user cannot read', async () => {
  await seedAlice();
  await assertFails(getDoc(doc(bob(), 'users/alice')));
  await assertFails(getDoc(doc(bob(), 'users/alice/books/b1')));
});

test('other user cannot write', async () => {
  await assertFails(setDoc(doc(bob(), 'users/alice/books/b2'), { title: 'Sneaky' }));
});

test('signed-out user is denied', async () => {
  await seedAlice();
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'users/alice')));
});

test('unknown top-level collection is denied', async () => {
  await assertFails(setDoc(doc(alice(), 'other/x'), { a: 1 }));
});
