import { useEffect, useRef, useState } from 'react';

import { useAuth } from '@/features/auth/useAuth';
import { db } from '@/lib/firebase';

import { subscribeBooks, syncProfileXp } from './bookStore';
import type { Book } from './types';
import { levelFor, totalXp } from './xp';

type State = { uid: string | null; books: Book[]; loading: boolean; synced: boolean };

export type BooksState = {
  books: Book[];
  loading: boolean;
  readingBook: Book | null;
  /** The server has confirmed the full list, so it's safe to save things worked out from it. */
  synced: boolean;
};

/** The signed-in reader's books, live. Also keeps the profile's cached XP and level in step. */
export function useBooks(): BooksState {
  const uid = useAuth().user?.uid ?? null;
  const [state, setState] = useState<State>({ uid, books: [], loading: true, synced: false });

  useEffect(() => {
    if (!uid) return;
    return subscribeBooks(db, uid, (books, fromCache) =>
      setState((prev) => ({
        uid,
        books,
        loading: false,
        synced: !fromCache || (prev.uid === uid && prev.synced),
      })),
    );
  }, [uid]);

  // Ignore books left over from a previous reader until the new subscription reports.
  const current = state.uid === uid ? state : { uid, books: [], loading: true, synced: false };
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

  return {
    books,
    loading,
    readingBook: books.find((b) => b.status === 'reading') ?? null,
    synced: uid !== null && current.synced,
  };
}
