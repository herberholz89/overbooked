import { useContext } from 'react';

import { BooksContext, type BooksState } from './BooksProvider';

export type { BooksState };

/** The signed-in reader's books, from the nearest BooksProvider. */
export function useBooks(): BooksState {
  const state = useContext(BooksContext);
  if (!state) throw new Error('useBooks needs a BooksProvider');
  return state;
}
