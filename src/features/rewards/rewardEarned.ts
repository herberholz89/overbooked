import { finishedBooks } from '@/features/books/bookRules';
import type { Book } from '@/features/books/types';
import { levelFor, totalXp } from '@/features/books/xp';

import { DECORATIONS, type Decoration } from './decorations';

export type Reward = { xp: number; streak: boolean; level: number | null; unlocked: Decoration[] };

const STREAK_SIZE = 3;

function streaksByYear(books: Book[]): Map<number | undefined, number> {
  const counts = new Map<number | undefined, number>();
  for (const b of finishedBooks(books)) counts.set(b.year, (counts.get(b.year) ?? 0) + 1);
  return new Map([...counts].map(([year, count]) => [year, Math.floor(count / STREAK_SIZE)]));
}

/**
 * What one change to the books earned: null unless a book became finished between the two lists.
 * `unlocked` is only what the new levels add that the reader doesn't have yet.
 */
export function rewardEarned(before: Book[], after: Book[], stored: string[]): Reward | null {
  const wasFinished = new Set(finishedBooks(before).map((b) => b.id));
  if (!finishedBooks(after).some((b) => !wasFinished.has(b.id))) return null;

  const beforeXp = totalXp(before);
  const afterXp = totalXp(after);
  const beforeStreaks = streaksByYear(before);
  const streak = [...streaksByYear(after)].some(([year, streaks]) => streaks > (beforeStreaks.get(year) ?? 0));

  const oldLevel = levelFor(beforeXp);
  const newLevel = levelFor(afterXp);
  const rose = newLevel > oldLevel;
  const unlocked = rose
    ? DECORATIONS.filter((d) => d.unlockLevel > oldLevel && d.unlockLevel <= newLevel && !stored.includes(d.id))
    : [];
  return { xp: afterXp - beforeXp, streak, level: rose ? newLevel : null, unlocked };
}
