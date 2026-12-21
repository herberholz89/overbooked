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

/** No level costs more than this, so rewards keep coming every 4–5 books. */
const LEVEL_COST_CAP = 500;

/**
 * XP needed to reach a level. Going from level n−1 to n costs min(100·n, 500): level L starts at
 * 50·L·(L+1) − 100 up to level 5, then 500·L − 1100.
 */
function levelStart(level: number): number {
  let xp = 0;
  for (let n = 2; n <= level; n++) xp += Math.min(100 * n, LEVEL_COST_CAP);
  return xp;
}

export function levelFor(xp: number): number {
  let level = 1;
  while (levelStart(level + 1) <= xp) level += 1;
  return level;
}

/** XP into the current level, and that level's full cost. */
export function levelProgress(xp: number): { level: number; earned: number; needed: number } {
  const level = levelFor(xp);
  const start = levelStart(level);
  return { level, earned: xp - start, needed: levelStart(level + 1) - start };
}

/**
 * Roughly how many more books reach the next level: normal 100 XP books finished this year,
 * counting any streak bonus they'd earn along the way. Always at least 1.
 */
export function booksToNextLevel(xp: number, finishedThisYear: number): number {
  const left = levelStart(levelFor(xp) + 1) - xp;
  let n = 1;
  while (BASE_XP * n + streakBonus(finishedThisYear + n) - streakBonus(finishedThisYear) < left) n += 1;
  return n;
}

/** Filled pips of the 3-book streak counter: books finished since the last bonus this year. */
export function streakPips(finishedInYear: number): 0 | 1 | 2 {
  return (finishedInYear % STREAK_SIZE) as 0 | 1 | 2;
}
