import { displayTitle } from '@/features/books/bookRules';
import type { Book } from '@/features/books/types';

/** What a screen reader says for a book on the shelf. */
export function bookLabel(book: Book): string {
  const authors = book.authors.length > 0 ? `, by ${book.authors.join(', ')}` : '';
  return `${displayTitle(book)}${authors}`;
}
