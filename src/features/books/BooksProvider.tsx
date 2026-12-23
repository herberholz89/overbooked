import { createContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';

import { useAuth } from '@/features/auth/useAuth';
import { db } from '@/lib/firebase';
import { isOffline } from '@/lib/network';

import { subscribeBooks, syncProfileXp } from './bookStore';
import type { Book } from './types';
import { levelFor, totalXp } from './xp';

export type BooksState = {
  books: Book[];
  loading: boolean;
  readingBook: Book | null;
  /** The server has confirmed this list, so it's safe to save things worked out from it. False again while offline. */
  synced: boolean;
  /** The latest list includes a change made on this device that the server hasn't confirmed yet. */
  localChange: boolean;
  /** The books with those changes. Books synced in from elsewhere at the same moment aren't here. */
  pendingIds: string[];
};

type State = { uid: string | null; books: Book[]; loading: boolean; synced: boolean; pendingIds: string[] };

const empty = (uid: string | null): State => ({ uid, books: [], loading: true, synced: false, pendingIds: [] });

/** How long an empty list from the phone's own copy waits for the server before it counts. */
export const EMPTY_CACHE_WAIT_MS = 3000;

export const BooksContext = createContext<BooksState | null>(null);

/**
 * The signed-in reader's books, live, shared by every screen below it (footer screens all stay
 * mounted, so one subscription each would mean duplicate reads and XP saves). Also keeps the
 * profile's cached XP and level in step.
 */
export function BooksProvider({ children }: PropsWithChildren) {
  const uid = useAuth().user?.uid ?? null;
  const [state, setState] = useState<State>(() => empty(uid));

  useEffect(() => {
    if (!uid) return;
    let wait: ReturnType<typeof setTimeout> | undefined;
    const stop = subscribeBooks(db, uid, (books, fromCache, pendingIds) => {
      clearTimeout(wait);
      const show = () => setState({ uid, books, loading: false, synced: !fromCache, pendingIds });
      // The phone's copy is empty after the app is added to the Home Screen again: wait for the
      // server rather than show an empty shelf, but not for ever, and not when there's no connection.
      if (fromCache && books.length === 0 && !isOffline()) wait = setTimeout(show, EMPTY_CACHE_WAIT_MS);
      else show();
    });
    return () => {
      clearTimeout(wait);
      stop();
    };
  }, [uid]);

  // Ignore books left over from a previous reader until the new subscription reports.
  const current = state.uid === uid ? state : empty(uid);
  const books = uid ? current.books : [];
  const loading = uid ? current.loading : false;

  const xp = totalXp(books);
  const level = levelFor(xp);
  const latestBooks = useRef(books);
  useEffect(() => {
    latestBooks.current = books;
  });

  useEffect(() => {
    if (!uid || loading) return;
    // Not awaited: the write is queued offline and shouldn't hold up the screen.
    syncProfileXp(db, uid, latestBooks.current).catch((e) => console.error('Saving XP failed', e));
  }, [uid, loading, xp, level]);

  const value: BooksState = {
    books,
    loading,
    readingBook: books.find((b) => b.status === 'reading') ?? null,
    synced: uid !== null && current.synced,
    localChange: uid !== null && current.pendingIds.length > 0,
    pendingIds: uid ? current.pendingIds : [],
  };
  return <BooksContext.Provider value={value}>{children}</BooksContext.Provider>;
}
