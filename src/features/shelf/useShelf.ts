import { useEffect, useEffectEvent, useMemo, useState } from 'react';

import { useAuth } from '@/features/auth/useAuth';
import { finishedBooks, localToday, yearOf } from '@/features/books/bookRules';
import { save } from '@/features/books/save';
import type { Book } from '@/features/books/types';
import type { BooksState } from '@/features/books/useBooks';
import { db } from '@/lib/firebase';
import { DEFAULT_ROOM_ID, roomFor, type Room } from '@/theme/rooms';

import { DEFAULT_CASE_ID, rowsFor } from './bookcases';
import { reconcileShelf } from './reconcile';
import { saveShelfItems, subscribeShelf } from './shelfStore';
import { isKnownItem, type RowSpec, type Shelf, type ShelfItem } from './types';

type Saved = { uid: string; year: number; shelf: Shelf | null; fromCache: boolean };

/** The books an item stands for. */
const bookIdsOf = (item: ShelfItem): string[] =>
  item.kind === 'stack' ? item.bookIds : item.kind === 'decoration' ? [] : [item.bookId];

const NOTHING = { items: [] as ShelfItem[], overflow: [] as Book[] };

/** How long a save waits for a book the saved shelf names but the book list doesn't have yet. */
export const MISSING_BOOK_WAIT_MS = 5000;

/** One year's shelf, always in line with the reader's books, and saved once both have synced. */
export function useShelf(
  year: number,
  { books, loading: booksLoading, readingBook, synced }: BooksState,
): {
  loading: boolean;
  items: ShelfItem[];
  overflow: Book[];
  rows: RowSpec[];
  /** Rows before any added ones: only these are fitted to the screen, so added rows scroll. */
  caseRowCount: number;
  room: Room;
  booksById: Map<string, Book>;
  /** Whether the reader can move things now: the same condition as saving. */
  canArrange: boolean;
  /** Why arranging is off, once the shelf has loaded. */
  arrangeBlocked: 'offline' | 'newer' | null;
  /** Shows a new layout at once and saves it; held on screen until the saved shelf changes. */
  arrange: (items: ShelfItem[]) => void;
} {
  const uid = useAuth().user?.uid ?? null;
  const [saved, setSaved] = useState<Saved | null>(null);

  useEffect(() => {
    if (!uid) return;
    return subscribeShelf(db, uid, year, (shelf, fromCache) => setSaved({ uid, year, shelf, fromCache }));
  }, [uid, year]);

  // Ignore another year's shelf until this year's reports.
  const current = saved?.uid === uid && saved.year === year ? saved : null;
  const shelf = current?.shelf ?? null;
  const loading = booksLoading || !current;
  const isThisYear = year === yearOf(localToday(new Date()));

  // A layout the reader just arranged, shown until the saved shelf changes (to it, or to something newer).
  const savedJson = JSON.stringify(shelf?.items ?? []);
  const holdKey = `${uid}/${year}`;
  const [held, setHeld] = useState<{ key: string; base: string; items: ShelfItem[] } | null>(null);
  const holding = held !== null && held.key === holdKey && held.base === savedJson ? held : null;
  // Once the saved shelf moves on, the hold is over for good: if the shelf later comes back to where
  // it started (another device, or a save the server refused), that's what shows.
  if (held !== null && !holding) setHeld(null);

  const rows = useMemo(() => rowsFor(shelf?.caseId, shelf?.extraRows), [shelf?.caseId, shelf?.extraRows]);
  const booksById = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);
  const { items, overflow } = useMemo(
    () =>
      loading
        ? NOTHING
        : reconcileShelf({
            items: holding?.items ?? shelf?.items ?? [],
            rows,
            finished: finishedBooks(books, year),
            reading: isThisYear ? readingBook : null,
          }),
    [loading, shelf, holding, rows, books, year, isThisYear, readingBook],
  );

  // A shelf saved by a newer version may hold kinds this one can't draw; saving would delete them.
  const savedItems: { kind: string }[] = shelf?.items ?? [];
  const holdsUnknown = savedItems.some((i) => !isKnownItem(i));
  // A saved item naming a book that isn't loaded may be a book still on its way, so wait a little
  // before saving without it. If it never comes, it was removed, and the save goes ahead.
  const missingKey = savedItems
    .filter(isKnownItem)
    .flatMap(bookIdsOf)
    .filter((id) => !booksById.has(id))
    .sort()
    .join(',');
  // The clock only runs once both lists are from the server, so time spent offline doesn't count.
  const fromServer = !loading && synced && current?.fromCache === false;
  const waitFor = uid && missingKey && fromServer ? `${uid}/${year}/${missingKey}` : null;
  const [waited, setWaited] = useState<string | null>(null);
  useEffect(() => {
    if (!waitFor) return;
    const timer = setTimeout(() => setWaited(waitFor), MISSING_BOOK_WAIT_MS);
    return () => clearTimeout(timer);
  }, [waitFor]);
  const missingSettled = !missingKey || (waitFor !== null && waited === waitFor);

  // Saving from a half-loaded cache could overwrite a good layout, so both must come from the server.
  const ready = fromServer && !holdsUnknown && missingSettled;
  const layout = JSON.stringify(items);
  // While a just-arranged layout is held, its own save is on the way; don't send a second.
  const changed = !holding && layout !== savedJson;
  const look = { caseId: shelf?.caseId ?? DEFAULT_CASE_ID, roomId: shelf?.roomId ?? DEFAULT_ROOM_ID };

  const saveItems = useEffectEvent(() => {
    if (!uid) return;
    save(saveShelfItems(db, uid, year, items, look));
  });
  useEffect(() => {
    if (ready && changed) saveItems();
  }, [ready, changed, layout, year]);

  const arrange = (next: ShelfItem[]) => {
    if (!uid || !ready) return;
    setHeld({ key: holdKey, base: savedJson, items: next });
    save(saveShelfItems(db, uid, year, next, look));
  };
  const arrangeBlocked = loading ? null : holdsUnknown ? 'newer' : fromServer ? null : 'offline';

  const caseRowCount = rowsFor(shelf?.caseId).length;
  return {
    loading,
    items,
    overflow,
    rows,
    caseRowCount,
    room: roomFor(shelf?.roomId),
    booksById,
    canArrange: ready,
    arrangeBlocked,
    arrange,
  };
}
