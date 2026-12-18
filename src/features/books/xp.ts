import { finishedBooks } from './bookRules';
import type { Book } from './types';

const BASE_XP = 100;
const LONG_BOOK_XP = 150;
const LONG_BOOK_PAGES = 500;
const STREAK_SIZE = 3;
const STREAK_XP = 50;

/** XP for one finished book: 150 for 500+ pages, otherwise 100 (including unknown length). */
export function bookXp(book: Pick<Book, 'pageCount'>): number {
  return (book.pageCount ?? 0) >= LONG_BOOK_PAGES ? LONG_BOOK_XP : BASE_XP;
}

/** +50 for every 3rd finished book in one calendar year. */
export function streakBonus(finishedInYear: number): number {
  return Math.floor(finishedInYear / STREAK_SIZE) * STREAK_XP;
}

/** Per-book XP plus each year's streak bonus, from finished books only. */
export function totalXp(books: Book[]): number {
  const finished = finishedBooks(books);
  const perYear = new Map<number | undefined, number>();
  for (const b of finished) perYear.set(b.year, (perYear.get(b.year) ?? 0) + 1);
  const bookTotal = finished.reduce((sum, b) => sum + bookXp(b), 0);
  const streakTotal = [...perYear.values()].reduce((sum, count) => sum + streakBonus(count), 0);
  return bookTotal + streakTotal;
}

/** XP needed to reach a level: going from level n−1 to n costs 100·n, so level L starts at 50·L·(L+1) − 100. */
function levelStart(level: number): number {
  return 50 * level * (level + 1) - 100;
}

export function levelFor(xp: number): number {
  let level = 1;
  while (levelStart(level + 1) <= xp) level += 1;
  return level;
}
