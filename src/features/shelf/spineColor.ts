import type { Book } from '@/features/books/types';
import { mostReadable } from '@/theme/contrast';
import type { RoomTokens } from '@/theme/rooms';

/** A color picked from the book's id (FNV-1a hash), so renaming a book doesn't recolor it. */
export function spineColor(bookId: string, palette: string[]): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < bookId.length; i += 1) {
    hash = Math.imul(hash ^ bookId.charCodeAt(i), 0x01000193);
  }
  return palette[(hash >>> 0) % palette.length];
}

/** A color this app can draw and compare: #rrggbb, lowercase. */
export function isColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/.test(value);
}

type Colored = Pick<Book, 'id' | 'customColor'>;

/** The color the reader picked, or the book's original one. */
export function bookColor(book: Colored, palette: string[]): string {
  return isColor(book.customColor) ? book.customColor : spineColor(book.id, palette);
}

/** A book's color, with the title and line colors that show on it. */
export function spineLook(book: Colored, tokens: RoomTokens): { color: string; text: string; band: string } {
  const color = bookColor(book, tokens.spineColors);
  return {
    color,
    text: mostReadable(color, [tokens.spineText, tokens.spineTextDark]),
    band: mostReadable(color, [tokens.spineBand, tokens.spineBandDark]),
  };
}
