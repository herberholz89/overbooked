import { assertFails, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { doc, getDoc, Timestamp, type Firestore } from 'firebase/firestore';
import { join } from 'path';

import type { Book } from '@/features/books/types';
import { applyDrop, placeDecoration, setLook, toggleLie, type Layout } from '@/features/shelf/arrange';
import { rowsFor } from '@/features/shelf/bookcases';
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

test('saves stacks and decorations and reads them back', async () => {
  const db = dbFor('alice');
  const book = (id: string): Book => ({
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
  const booksById = new Map(['a', 'b'].map((id) => [id, book(id)]));
  const rows = rowsFor('oak-classic');
  const at = (items: ShelfItem[]): Layout => ({ items, rows, booksById });

  // Built with the same functions the shelf uses, so a field left undefined would make the save fail.
  let items: ShelfItem[] = [
    { id: 'book-a', kind: 'book', bookId: 'a', row: 0, offset: 0 },
    { id: 'book-b', kind: 'book', bookId: 'b', row: 0, offset: 10 },
  ];
  items = toggleLie(at(items), 'book-a')!;
  items = applyDrop(at(items), { itemId: 'book-b', part: 'whole' }, { kind: 'stack', itemId: 'stack-a' })!;
  items = placeDecoration(at(items), 'bookend')!;
  const bookend = items.find((i) => i.kind === 'decoration')!;
  items = setLook(at(items), bookend.id, { variant: 'm', mirrored: true })!;
  items = placeDecoration(at(items), 'tea-cup')!;
  const cup = items.find((i) => i.kind === 'decoration' && i.decorationId === 'tea-cup')!;
  items = applyDrop(at(items), { itemId: cup.id, part: 'whole' }, { kind: 'stack', itemId: 'stack-a' })!;

  await saveShelfItems(db, 'alice', 2026, items, look);
  const saved = await nextShelf(db, (s) => s !== null);
  expect(saved?.items).toEqual([
    { id: 'stack-a', kind: 'stack', row: 0, offset: 0, bookIds: ['a', 'b'], topper: { decorationId: 'tea-cup' } },
    { id: bookend.id, kind: 'decoration', decorationId: 'bookend', row: bookend.row, offset: bookend.offset, mirrored: true },
  ]);
});
