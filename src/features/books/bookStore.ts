import {
  arrayUnion,
  collection,
  deleteField,
  doc,
  onSnapshot,
  setDoc,
  writeBatch,
  type Firestore,
  type Unsubscribe,
  type WriteBatch,
} from 'firebase/firestore';

import { unlockedIds } from '@/features/rewards/decorations';

import { spineFor, yearOf } from './bookRules';
import type { Book, BookCandidate, BookFormat, Swap } from './types';
import { levelFor, totalXp } from './xp';

// Every change is one batch: all-or-nothing, and queued locally when offline.

const booksCol = (db: Firestore, uid: string) => collection(db, 'users', uid, 'books');
const bookRef = (db: Firestore, uid: string, bookId: string) => doc(db, 'users', uid, 'books', bookId);

/** Firestore rejects undefined values, so optional fields are left out instead. */
function withoutUndefined<T extends Record<string, unknown>>(data: T): Partial<T> {
  return Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined)) as Partial<T>;
}

const finishedFields = (finishedAt: string) => ({ status: 'finished' as const, finishedAt, year: yearOf(finishedAt) });

function newBookData(
  candidate: BookCandidate,
  opts: { format: BookFormat; pageCount?: number },
  status: Book['status'],
) {
  const pageCount = opts.pageCount ?? candidate.pageCount;
  return withoutUndefined({
    ...candidate,
    pageCount,
    format: opts.format,
    status,
    spine: spineFor(pageCount),
    addedAt: new Date().toISOString(),
  });
}

function applySwap(batch: WriteBatch, db: Firestore, uid: string, swap?: Swap) {
  if (!swap) return;
  const ref = bookRef(db, uid, swap.bookId);
  if (swap.action === 'finish') batch.update(ref, finishedFields(swap.finishedAt));
  else batch.update(ref, { status: 'setAside' });
}

/**
 * The reader's books, live. Also reports when the server confirms a cached copy, and whether the
 * list includes changes made on this device that the server hasn't confirmed yet: the ids of those books.
 */
export function subscribeBooks(
  db: Firestore,
  uid: string,
  onBooks: (books: Book[], fromCache: boolean, pendingIds: string[]) => void,
): Unsubscribe {
  return onSnapshot(booksCol(db, uid), { includeMetadataChanges: true }, (snap) => {
    const books = snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Book);
    books.sort((a, b) => a.addedAt.localeCompare(b.addedAt));
    onBooks(
      books,
      snap.metadata.fromCache,
      snap.docs.filter((d) => d.metadata.hasPendingWrites).map((d) => d.id),
    );
  });
}

export async function addFinishedBook(
  db: Firestore,
  uid: string,
  candidate: BookCandidate,
  opts: { format: BookFormat; finishedAt: string; pageCount?: number },
): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(booksCol(db, uid)), { ...newBookData(candidate, opts, 'finished'), ...finishedFields(opts.finishedAt) });
  await batch.commit();
}

export async function addReadingBook(
  db: Firestore,
  uid: string,
  candidate: BookCandidate,
  opts: { format: BookFormat; pageCount?: number },
  swap?: Swap,
): Promise<void> {
  const batch = writeBatch(db);
  applySwap(batch, db, uid, swap);
  batch.set(doc(booksCol(db, uid)), newBookData(candidate, opts, 'reading'));
  await batch.commit();
}

export async function finishBook(db: Firestore, uid: string, bookId: string, finishedAt: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(bookRef(db, uid, bookId), finishedFields(finishedAt));
  await batch.commit();
}

export async function pickBackUp(db: Firestore, uid: string, bookId: string, swap?: Swap): Promise<void> {
  const batch = writeBatch(db);
  applySwap(batch, db, uid, swap);
  batch.update(bookRef(db, uid, bookId), { status: 'reading' });
  await batch.commit();
}

export type BookEdit = { customTitle?: string | null; customColor?: string | null; format?: BookFormat; finishedAt?: string };

/** One update. customTitle or customColor null deletes the field; finishedAt also sets year. */
export async function updateBook(db: Firestore, uid: string, bookId: string, edit: BookEdit): Promise<void> {
  const changes: Record<string, unknown> = {};
  if (edit.customTitle !== undefined) changes.customTitle = edit.customTitle ?? deleteField();
  if (edit.customColor !== undefined) changes.customColor = edit.customColor ?? deleteField();
  if (edit.format !== undefined) changes.format = edit.format;
  if (edit.finishedAt !== undefined) Object.assign(changes, { finishedAt: edit.finishedAt, year: yearOf(edit.finishedAt) });
  const batch = writeBatch(db);
  batch.update(bookRef(db, uid, bookId), changes);
  await batch.commit();
}

/** The reading book goes to Set aside. */
export async function setAsideBook(db: Firestore, uid: string, bookId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(bookRef(db, uid, bookId), { status: 'setAside' });
  await batch.commit();
}

export async function removeBook(db: Firestore, uid: string, bookId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(bookRef(db, uid, bookId));
  await batch.commit();
}

/**
 * Caches total XP and level on users/{uid} and adds what that level unlocks. Unlocks are only ever
 * added, so a lower level never takes a decoration away. Leaves every other profile field alone.
 */
export async function syncProfileXp(db: Firestore, uid: string, books: Book[]): Promise<void> {
  const xp = totalXp(books);
  const level = levelFor(xp);
  await setDoc(doc(db, 'users', uid), { totalXp: xp, level, unlocks: arrayUnion(...unlockedIds(level)) }, { merge: true });
}
