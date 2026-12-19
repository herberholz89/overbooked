import { doc, increment, onSnapshot, serverTimestamp, setDoc, type Firestore, type Unsubscribe } from 'firebase/firestore';

import { DEFAULT_ROOM_ID } from '@/theme/rooms';

import { DEFAULT_CASE_ID } from './bookcases';
import type { Shelf, ShelfItem } from './types';

const shelfRef = (db: Firestore, uid: string, year: number) => doc(db, 'users', uid, 'shelves', String(year));

/** One year's saved shelf, live; null when it has none. Also reports when the server confirms a cached copy. */
export function subscribeShelf(
  db: Firestore,
  uid: string,
  year: number,
  onShelf: (shelf: Shelf | null, fromCache: boolean) => void,
): Unsubscribe {
  return onSnapshot(shelfRef(db, uid, year), { includeMetadataChanges: true }, (snap) => {
    const defaults = { year, caseId: DEFAULT_CASE_ID, roomId: DEFAULT_ROOM_ID, items: [] };
    onShelf(snap.exists() ? { ...defaults, ...snap.data() } : null, snap.metadata.fromCache);
  });
}

export async function saveShelfItems(
  db: Firestore,
  uid: string,
  year: number,
  items: ShelfItem[],
  look: { caseId: string; roomId: string },
): Promise<void> {
  const data = { year, ...look, items, updatedAt: serverTimestamp() };
  await setDoc(shelfRef(db, uid, year), data, { merge: true });
}

export async function addShelfRow(db: Firestore, uid: string, year: number): Promise<void> {
  await setDoc(shelfRef(db, uid, year), { extraRows: increment(1) }, { merge: true });
}
