import type { Book, Spine } from './types';

/** The title shown everywhere: the reader's custom name if set, else the original. */
export function displayTitle(book: Pick<Book, 'title' | 'customTitle'>): string {
  return book.customTitle?.trim() || book.title;
}

/** The custom name to save, or null to clear it: trimmed; blank or the same as the original is null. */
export function cleanCustomTitle(name: string, originalTitle: string): string | null {
  const trimmed = name.trim();
  return trimmed === '' || trimmed === originalTitle.trim() ? null : trimmed;
}

/** Spine thickness from page count: under 200 thin, 500+ thick, otherwise (or unknown) normal. */
export function spineFor(pageCount?: number): Spine {
  if (!pageCount) return 'normal';
  if (pageCount < 200) return 'thin';
  if (pageCount >= 500) return 'thick';
  return 'normal';
}

/** The highest page count: room for a box set, but not for an ISBN typed in the wrong field. */
const MAX_PAGES = 9999;

/** "1 page", "412 pages". */
export function pagesLabel(count: number): string {
  return count === 1 ? '1 page' : `${count} pages`;
}

/** A typed page count (blank is fine: no page count), or a message for the reader. */
export function parsePages(text: string): { ok: true; pageCount?: number } | { ok: false; error: string } {
  const trimmed = text.trim();
  if (!trimmed) return { ok: true };
  if (!/^[1-9]\d*$/.test(trimmed)) return { ok: false, error: 'Pages should be a whole number, like 320.' };
  const pageCount = Number(trimmed);
  if (pageCount > MAX_PAGES) return { ok: false, error: 'Check the page count. The most it can be is 9,999.' };
  return { ok: true, pageCount };
}

/** The only books that earn XP or count toward streaks. */
export function finishedBooks(books: Book[], year?: number): Book[] {
  return books.filter((b) => b.status === 'finished' && (year === undefined || b.year === year));
}

const pad = (n: number) => String(n).padStart(2, '0');

/** The device's local calendar date as YYYY-MM-DD. */
export function localToday(now: Date): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function yearOf(date: string): number {
  return Number(date.slice(0, 4));
}

function isRealDate(date: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return false;
  const [y, m, d] = match.slice(1).map(Number);
  const parsed = new Date(y, m - 1, d);
  return parsed.getFullYear() === y && parsed.getMonth() === m - 1 && parsed.getDate() === d;
}

/** The earliest finish date. A slip like 0202 would give the year switcher every year since. */
export const EARLIEST_FINISH = '1900-01-01';

/** null when the finish date is usable; otherwise a message for the reader. */
export function checkFinishDate(date: string, today: string): string | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(date) && date < EARLIEST_FINISH) {
    return `Check the year. The earliest date is ${EARLIEST_FINISH}.`;
  }
  if (!isRealDate(date)) return "That isn't a date. Use the format 2026-12-17.";
  if (date > today) return "That date hasn't happened yet.";
  return null;
}
