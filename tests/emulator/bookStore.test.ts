import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { collection, doc, getDoc, getDocs, setDoc, type Firestore } from 'firebase/firestore';
import { join } from 'path';

import {
  addFinishedBook,
  addReadingBook,
  finishBook,
  pickBackUp,
  removeBook,
  setAsideBook,
  syncProfileXp,
  updateBook,
} from '@/features/books/bookStore';
import type { Book, BookCandidate } from '@/features/books/types';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-overbooked-books',
    firestore: { rules: readFileSync(join(__dirname, '../../firestore.rules'), 'utf8') },
  });
});

afterEach(() => env.clearFirestore());
afterAll(() => env.cleanup());

const aliceDb = () => env.authenticatedContext('alice').firestore() as unknown as Firestore;

const candidate = (title: string, extra: Partial<BookCandidate> = {}): BookCandidate => ({
  title,
  authors: ['Someone'],
  source: 'manual',
  ...extra,
});

async function allBooks(db: Firestore): Promise<Book[]> {
  const snap = await getDocs(collection(db, 'users', 'alice', 'books'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Book);
}

const byTitle = (books: Book[], title: string) => books.find((b) => b.title === title)!;

test('adds a finished book with spine, year and no undefined fields', async () => {
  const db = aliceDb();
  await addFinishedBook(db, 'alice', candidate('Long One', { pageCount: 520 }), {
    format: 'ebook',
    finishedAt: '2025-12-31',
  });
  const [book] = await allBooks(db);
  expect(book).toEqual(
    expect.objectContaining({
      title: 'Long One',
      status: 'finished',
      format: 'ebook',
      finishedAt: '2025-12-31',
      year: 2025,
      spine: 'thick',
      pageCount: 520,
    }),
  );
  expect(typeof book.addedAt).toBe('string');
  expect(Object.values(book)).not.toContain(undefined);
  expect(Object.keys(book)).not.toEqual(expect.arrayContaining(['isbn13']));
});

test('adds a reading book', async () => {
  const db = aliceDb();
  await addReadingBook(db, 'alice', candidate('Now'), { format: 'print' });
  const [book] = await allBooks(db);
  expect(book.status).toBe('reading');
  expect(book.finishedAt).toBeUndefined();
  expect(book.year).toBeUndefined();
});

test('pages typed on the confirmation override the search result', async () => {
  const db = aliceDb();
  await addReadingBook(db, 'alice', candidate('Audio'), { format: 'audiobook', pageCount: 350 });
  const [book] = await allBooks(db);
  expect(book.pageCount).toBe(350);
  expect(book.spine).toBe('normal');
});

test('finishing the current book while starting another leaves exactly one reading', async () => {
  const db = aliceDb();
  await addReadingBook(db, 'alice', candidate('A'), { format: 'print' });
  const a = byTitle(await allBooks(db), 'A');
  await addReadingBook(db, 'alice', candidate('B'), { format: 'print' }, {
    bookId: a.id,
    action: 'finish',
    finishedAt: '2026-12-17',
  });
  const books = await allBooks(db);
  expect(byTitle(books, 'A')).toEqual(expect.objectContaining({ status: 'finished', finishedAt: '2026-12-17', year: 2026 }));
  expect(byTitle(books, 'B').status).toBe('reading');
  expect(books.filter((b) => b.status === 'reading')).toHaveLength(1);
});

test('setting the current book aside while starting another', async () => {
  const db = aliceDb();
  await addReadingBook(db, 'alice', candidate('A'), { format: 'print' });
  const a = byTitle(await allBooks(db), 'A');
  await addReadingBook(db, 'alice', candidate('B'), { format: 'print' }, { bookId: a.id, action: 'setAside' });
  const books = await allBooks(db);
  expect(byTitle(books, 'A').status).toBe('setAside');
  expect(byTitle(books, 'A').finishedAt).toBeUndefined();
  expect(byTitle(books, 'B').status).toBe('reading');
});

test('picking a set-aside book back up can set the current one aside', async () => {
  const db = aliceDb();
  await addReadingBook(db, 'alice', candidate('B'), { format: 'print' });
  const b = byTitle(await allBooks(db), 'B');
  await addReadingBook(db, 'alice', candidate('A'), { format: 'print' }, { bookId: b.id, action: 'setAside' });
  const a = byTitle(await allBooks(db), 'A');
  await pickBackUp(db, 'alice', b.id, { bookId: a.id, action: 'setAside' });
  const books = await allBooks(db);
  expect(byTitle(books, 'B').status).toBe('reading');
  expect(byTitle(books, 'A').status).toBe('setAside');
});

test('finishes a book on its own', async () => {
  const db = aliceDb();
  await addReadingBook(db, 'alice', candidate('A'), { format: 'print' });
  const a = byTitle(await allBooks(db), 'A');
  await finishBook(db, 'alice', a.id, '2026-01-02');
  expect(byTitle(await allBooks(db), 'A')).toEqual(
    expect.objectContaining({ status: 'finished', finishedAt: '2026-01-02', year: 2026 }),
  );
});

test('removes a book', async () => {
  const db = aliceDb();
  await addReadingBook(db, 'alice', candidate('A'), { format: 'print' });
  const a = byTitle(await allBooks(db), 'A');
  await removeBook(db, 'alice', a.id);
  expect(await allBooks(db)).toEqual([]);
});

const finishedBook = (id: string): Book => ({
  id,
  title: id,
  authors: [],
  source: 'manual',
  format: 'print',
  status: 'finished',
  spine: 'normal',
  finishedAt: '2026-03-01',
  year: 2026,
  addedAt: '2026-03-01T00:00:00.000Z',
});

test('syncs XP and level, adding unlocks and keeping one it does not know', async () => {
  const db = aliceDb();
  await setDoc(doc(db, 'users/alice'), { displayName: 'A', totalXp: 0, level: 1, unlocks: ['plant-s'] });
  await syncProfileXp(db, 'alice', [finishedBook('a'), finishedBook('b'), finishedBook('c')]);
  expect((await getDoc(doc(db, 'users/alice'))).data()).toEqual({
    displayName: 'A',
    totalXp: 350,
    level: 2,
    unlocks: ['plant-s', 'bookend', 'potted-fern'],
  });
});

test('syncProfileXp unlocks up to the current level', async () => {
  const db = aliceDb();
  await syncProfileXp(db, 'alice', ['a', 'b', 'c', 'd', 'e'].map(finishedBook));
  expect((await getDoc(doc(db, 'users/alice'))).data()).toEqual(
    expect.objectContaining({ totalXp: 550, level: 3, unlocks: ['bookend', 'potted-fern', 'tea-cup'] }),
  );
});

test('unlocks survive a lower level', async () => {
  const db = aliceDb();
  await syncProfileXp(db, 'alice', ['a', 'b', 'c', 'd', 'e'].map(finishedBook));
  await syncProfileXp(db, 'alice', []);
  expect((await getDoc(doc(db, 'users/alice'))).data()).toEqual(
    expect.objectContaining({ totalXp: 0, level: 1, unlocks: ['bookend', 'potted-fern', 'tea-cup'] }),
  );
});

test('updateBook saves a custom name and clears it', async () => {
  const db = aliceDb();
  await addFinishedBook(db, 'alice', candidate('Dune (Deluxe Edition)'), { format: 'print', finishedAt: '2026-12-03' });
  const [book] = await allBooks(db);
  await updateBook(db, 'alice', book.id, { customTitle: 'Dune' });
  expect((await allBooks(db))[0].customTitle).toBe('Dune');
  await updateBook(db, 'alice', book.id, { customTitle: null });
  expect('customTitle' in (await allBooks(db))[0]).toBe(false);
});

test('updateBook saves a spine color and clears it', async () => {
  const db = aliceDb();
  await addFinishedBook(db, 'alice', candidate('Dune'), { format: 'print', finishedAt: '2026-12-03' });
  const [before] = await allBooks(db);
  await updateBook(db, 'alice', before.id, { customColor: '#e8c33a' });
  expect((await allBooks(db))[0]).toEqual({ ...before, customColor: '#e8c33a' });
  await updateBook(db, 'alice', before.id, { customColor: null });
  expect('customColor' in (await allBooks(db))[0]).toBe(false);
});

test('changing the finish date changes the year', async () => {
  const db = aliceDb();
  await addFinishedBook(db, 'alice', candidate('Dune'), { format: 'print', finishedAt: '2026-12-03' });
  const [book] = await allBooks(db);
  await updateBook(db, 'alice', book.id, { finishedAt: '2025-06-01' });
  expect((await allBooks(db))[0]).toEqual(expect.objectContaining({ finishedAt: '2025-06-01', year: 2025 }));
});

test('updateBook changes the format only', async () => {
  const db = aliceDb();
  await addFinishedBook(db, 'alice', candidate('Dune', { pageCount: 412 }), { format: 'print', finishedAt: '2026-12-03' });
  const [before] = await allBooks(db);
  await updateBook(db, 'alice', before.id, { format: 'audiobook' });
  expect((await allBooks(db))[0]).toEqual({ ...before, format: 'audiobook' });
});

test('setAsideBook sets the reading book aside', async () => {
  const db = aliceDb();
  await addReadingBook(db, 'alice', candidate('Piranesi'), { format: 'print' });
  const [book] = await allBooks(db);
  await setAsideBook(db, 'alice', book.id);
  const [after] = await allBooks(db);
  expect(after.status).toBe('setAside');
  expect('finishedAt' in after).toBe(false);
});
