import { assertFails, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { doc, getDoc, Timestamp, type Firestore } from 'firebase/firestore';
import { join } from 'path';

import { addShelfRow, saveShelfItems, subscribeShelf } from '@/features/shelf/shelfStore';
import type { Shelf, ShelfItem } from '@/features/shelf/types';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-overbooked-shelves',
    firestore: { rules: readFileSync(join(__dirname, '../../firestore.rules'), 'utf8') },
  });
});

afterEach(() => env.clearFirestore());
afterAll(() => env.cleanup());

const dbFor = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore;
const item: ShelfItem = { id: 'book-a', kind: 'book', bookId: 'a', row: 0, offset: 4 };
const look = { caseId: 'oak-classic', roomId: 'evening-study' };

/** Resolves with the first shelf the server confirms that passes the check. */
const nextShelf = (db: Firestore, check: (shelf: Shelf | null) => boolean) =>
  new Promise<Shelf | null>((resolve) => {
    const stop = subscribeShelf(db, 'alice', 2026, (shelf, fromCache) => {
      if (fromCache || !check(shelf)) return;
      resolve(shelf);
      setTimeout(() => stop(), 0);
    });
  });

test('saves items with the case and room', async () => {
  const db = dbFor('alice');
  await saveShelfItems(db, 'alice', 2026, [item], look);
  const data = (await getDoc(doc(db, 'users/alice/shelves/2026'))).data()!;
  expect(data).toEqual({ year: 2026, ...look, items: [item], updatedAt: expect.any(Timestamp) });
});

test('subscribeShelf reports null for a year with no shelf, then the shelf after a save', async () => {
  const db = dbFor('alice');
  expect(await nextShelf(db, () => true)).toBeNull();
  await saveShelfItems(db, 'alice', 2026, [item], look);
  expect(await nextShelf(db, (s) => s !== null)).toEqual(expect.objectContaining({ year: 2026, ...look, items: [item] }));
});

test('addShelfRow adds one row each time and keeps the items', async () => {
  const db = dbFor('alice');
  await saveShelfItems(db, 'alice', 2026, [item], look);
  await addShelfRow(db, 'alice', 2026);
  await addShelfRow(db, 'alice', 2026);
  expect((await getDoc(doc(db, 'users/alice/shelves/2026'))).data()).toEqual(
    expect.objectContaining({ extraRows: 2, items: [item] }),
  );
});

test('a shelf with only an added row reads with the defaults filled in', async () => {
  const db = dbFor('alice');
  await addShelfRow(db, 'alice', 2026);
  expect(await nextShelf(db, (s) => s !== null)).toEqual({ year: 2026, ...look, items: [], extraRows: 1 });
});

test("another reader can't read or write this shelf", async () => {
  await saveShelfItems(dbFor('alice'), 'alice', 2026, [item], look);
  const bob = dbFor('bob');
  await assertFails(getDoc(doc(bob, 'users/alice/shelves/2026')));
  await assertFails(saveShelfItems(bob, 'alice', 2026, [], look));
});
