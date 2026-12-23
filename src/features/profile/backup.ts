import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  Timestamp,
  type DocumentData,
  type DocumentSnapshot,
  type Firestore,
} from 'firebase/firestore';

import { localToday } from '@/features/books/bookRules';

type Saved = Record<string, unknown>;

/** Everything a reader has saved, copied as stored, so fields this version doesn't know are kept. */
export type Backup = {
  app: 'overbooked';
  /** Of this file's layout. */
  version: 1;
  exportedAt: string;
  profile: Saved | null;
  books: ({ id: string } & Saved)[];
  /** One per year; the id is the year. */
  shelves: ({ id: string } & Saved)[];
};

/** A document's fields, with times as ISO text. A save the server hasn't confirmed gets an estimated time. */
function fieldsOf(snap: DocumentSnapshot<DocumentData>): Saved {
  const data = snap.data({ serverTimestamps: 'estimate' }) ?? {};
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [key, value instanceof Timestamp ? value.toDate().toISOString() : value]),
  );
}

/**
 * The reader's whole library. Always read from the server: the phone's own copy may lack past
 * years, and with no connection this fails rather than return part of it.
 */
export async function readBackup(db: Firestore, uid: string, now: Date): Promise<Backup> {
  const [profile, books, shelves] = await Promise.all([
    getDocFromServer(doc(db, 'users', uid)),
    getDocsFromServer(collection(db, 'users', uid, 'books')),
    getDocsFromServer(collection(db, 'users', uid, 'shelves')),
  ]);
  return {
    app: 'overbooked',
    version: 1,
    exportedAt: now.toISOString(),
    profile: profile.exists() ? fieldsOf(profile) : null,
    books: books.docs.map((d) => ({ ...fieldsOf(d), id: d.id })),
    shelves: shelves.docs.map((d) => ({ ...fieldsOf(d), id: d.id })),
  };
}

export function backupFileName(now: Date): string {
  return `overbooked-${localToday(now)}.json`;
}
