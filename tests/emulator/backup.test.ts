import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { collection, disableNetwork, doc, getDocs, setDoc, type Firestore } from 'firebase/firestore';
import { join } from 'path';

import { addFinishedBook, addReadingBook } from '@/features/books/bookStore';
import type { BookCandidate } from '@/features/books/types';
import { backupFileName, readBackup } from '@/features/profile/backup';
import { ensureUserProfile } from '@/features/profile/userProfile';
import { saveShelfItems } from '@/features/shelf/shelfStore';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-overbooked-backup',
    firestore: { rules: readFileSync(join(__dirname, '../../firestore.rules'), 'utf8') },
  });
});

afterEach(() => env.clearFirestore());
afterAll(() => env.cleanup());

const aliceDb = () => env.authenticatedContext('alice').firestore() as unknown as Firestore;
const now = new Date('2026-12-23T12:00:00Z');
const look = { caseId: 'oak-classic', roomId: 'evening-study' };
const book = (title: string): BookCandidate => ({ title, authors: ['Someone'], source: 'manual' });

test("copies the profile, every book and every year's shelf", async () => {
  const db = aliceDb();
  await ensureUserProfile(db, 'alice', 'Alice');
  await addFinishedBook(db, 'alice', book('Dune'), { format: 'print', finishedAt: '2025-03-01' });
  await addReadingBook(db, 'alice', book('Emma'), { format: 'ebook' });
  await saveShelfItems(db, 'alice', 2025, [], look);
  await saveShelfItems(db, 'alice', 2026, [], look);

  const backup = await readBackup(db, 'alice', now);
  expect(backup).toEqual(expect.objectContaining({ app: 'overbooked', version: 1, exportedAt: '2026-12-23T12:00:00.000Z' }));
  expect(backup.profile).toEqual({ displayName: 'Alice', totalXp: 0, level: 1, unlocks: [] });
  expect(backup.books.map((b) => b.title).sort()).toEqual(['Dune', 'Emma']);
  const stored = await getDocs(collection(db, 'users/alice/books'));
  expect(backup.books.map((b) => b.id).sort()).toEqual(stored.docs.map((d) => d.id).sort());
  expect(backup.shelves.map((s) => s.id)).toEqual(['2025', '2026']);
});

test("keeps fields and item kinds this version doesn't know", async () => {
  const db = aliceDb();
  const items = [{ id: 'x', kind: 'hologram', row: 0, offset: 0 }];
  await setDoc(doc(db, 'users/alice/shelves/2026'), { year: 2026, items, futureField: 'kept' });
  expect((await readBackup(db, 'alice', now)).shelves).toEqual([{ id: '2026', year: 2026, items, futureField: 'kept' }]);
});

test('writes times as text', async () => {
  const db = aliceDb();
  await saveShelfItems(db, 'alice', 2026, [], look);
  const backup = await readBackup(db, 'alice', now);
  expect(backup.shelves[0].updatedAt).toMatch(/^\d{4}-\d\d-\d\dT.*Z$/);
  expect(JSON.parse(JSON.stringify(backup))).toEqual(backup);
});

test('a new reader gets empty lists', async () => {
  expect(await readBackup(aliceDb(), 'alice', now)).toEqual(
    expect.objectContaining({ profile: null, books: [], shelves: [] }),
  );
});

test('names the file by local date', () => {
  expect(backupFileName(new Date(2026, 11, 31, 23, 30))).toBe('overbooked-2026-12-31.json');
});

test('with no connection it fails, even with books and shelves on the device', async () => {
  const db = aliceDb();
  await ensureUserProfile(db, 'alice', 'Alice');
  await addFinishedBook(db, 'alice', book('Dune'), { format: 'print', finishedAt: '2025-03-01' });
  await saveShelfItems(db, 'alice', 2025, [], look);
  await readBackup(db, 'alice', now);
  await disableNetwork(db);
  await expect(readBackup(db, 'alice', now)).rejects.toThrow();
});
