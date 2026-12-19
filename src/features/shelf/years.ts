import { finishedBooks } from '@/features/books/bookRules';
import type { Book } from '@/features/books/types';

/** Every year the reader can flip to: from the earliest with a finished book up to this one. */
export function shelfYears(books: Book[], currentYear: number): number[] {
  const first = finishedBooks(books).reduce((min, b) => Math.min(min, b.year ?? min), currentYear);
  return Array.from({ length: currentYear - first + 1 }, (_, i) => first + i);
}
