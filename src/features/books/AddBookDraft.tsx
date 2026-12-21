import { useRouter } from 'expo-router';
import { createContext, useCallback, useContext, useMemo, useState, type PropsWithChildren } from 'react';

import type { BookCandidate, BookFormat } from './types';

/** A book to start reading, waiting on the answer to "What about [current book]?". */
export type ReadingChoice = { candidate: BookCandidate; format: BookFormat; pageCount?: number };

type Draft = {
  /** What the confirmation page is about. */
  picked: BookCandidate | null;
  pick(candidate: BookCandidate): void;
  /** Ready to start, waiting on the swap answer. */
  reading: ReadingChoice | null;
  askAboutSwap(choice: ReadingChoice): void;
  /** Goes up after a book is added or the reader leaves Add a book, so the search page starts fresh. */
  session: number;
  startFresh(): void;
};

const DraftContext = createContext<Draft | null>(null);

/** What's being added, shared by the add-a-book pages. Lives as long as the footer screens do. */
export function AddBookDraftProvider({ children }: PropsWithChildren) {
  const [picked, setPicked] = useState<BookCandidate | null>(null);
  const [reading, setReading] = useState<ReadingChoice | null>(null);
  const [session, setSession] = useState(0);
  const startFresh = useCallback(() => {
    setPicked(null);
    setReading(null);
    setSession((s) => s + 1);
  }, []);

  const draft = useMemo<Draft>(
    () => ({
      picked,
      pick: setPicked,
      reading,
      askAboutSwap: setReading,
      session,
      startFresh,
    }),
    [picked, reading, session, startFresh],
  );
  return <DraftContext.Provider value={draft}>{children}</DraftContext.Provider>;
}

export function useAddBookDraft(): Draft {
  const draft = useContext(DraftContext);
  if (!draft) throw new Error('useAddBookDraft needs an AddBookDraftProvider');
  return draft;
}

/**
 * After a book is added: close the add pages, clear the draft, then show the shelf. In this order,
 * so back still works for the next book and Add a book opens on a fresh search.
 */
export function useFinishAdding(): () => void {
  const router = useRouter();
  const { startFresh } = useAddBookDraft();
  return () => {
    router.dismissTo('/add');
    startFresh();
    router.navigate('/');
  };
}
