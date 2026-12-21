import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';

import { useAuth } from '@/features/auth/useAuth';
import type { Book } from '@/features/books/types';
import { useBooks } from '@/features/books/useBooks';
import { levelFor, totalXp } from '@/features/books/xp';
import { subscribeUnlocks } from '@/features/profile/userProfile';
import { db } from '@/lib/firebase';

import { nextDecoration, unlockedDecorations, type Decoration } from './decorations';
import { rewardEarned, type Reward } from './rewardEarned';

const BANNER_MS = 6000;
const NONE: string[] = [];

type Rewards = {
  unlocked: Decoration[];
  next: Decoration | null;
  /** What the latest book finished on this device earned, while it's showing. */
  banner: Reward | null;
  dismiss(): void;
};

const RewardsContext = createContext<Rewards | null>(null);

/** Unlocked decorations and the "you earned something" banner. Goes inside BooksProvider. */
export function RewardsProvider({ children }: PropsWithChildren) {
  const uid = useAuth().user?.uid ?? null;
  const { books, loading, pendingIds } = useBooks();
  // Each is tagged with its reader, so nothing carries over to the next one who signs in.
  const [unlocks, setUnlocks] = useState<{ uid: string; ids: string[] } | null>(null);
  const [shown, setShown] = useState<{ uid: string; reward: Reward } | null>(null);
  const stored = unlocks && unlocks.uid === uid ? unlocks.ids : NONE;
  const banner = shown && shown.uid === uid ? shown.reward : null;
  const previous = useRef<{ uid: string; books: Book[] } | null>(null);
  const storedNow = useRef(stored);
  useEffect(() => {
    storedNow.current = stored;
  });

  useEffect(() => {
    if (!uid) return;
    return subscribeUnlocks(db, uid, (ids) => setUnlocks({ uid, ids }));
  }, [uid]);

  // Compare each list with the one before. Only books changed on this device are announced; the
  // first list, and anything synced from elsewhere (even alongside a local change), is just the new
  // starting point.
  useEffect(() => {
    if (!uid || loading) return;
    const before = previous.current?.uid === uid ? previous.current.books : null;
    previous.current = { uid, books };
    if (!before || pendingIds.length === 0) return;
    const reward = rewardEarned(before, books, storedNow.current, new Set(pendingIds));
    if (reward) setShown({ uid, reward });
  }, [uid, books, loading, pendingIds]);

  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setShown(null), BANNER_MS);
    return () => clearTimeout(timer);
  }, [banner]);

  const dismiss = useCallback(() => setShown(null), []);
  const level = levelFor(totalXp(books));
  const value: Rewards = {
    unlocked: unlockedDecorations(stored, level),
    next: nextDecoration(stored, level),
    banner,
    dismiss,
  };
  return <RewardsContext.Provider value={value}>{children}</RewardsContext.Provider>;
}

export function useRewards(): Rewards {
  const rewards = useContext(RewardsContext);
  if (!rewards) throw new Error('useRewards needs a RewardsProvider');
  return rewards;
}
