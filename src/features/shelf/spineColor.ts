/** A color picked from the book's id (FNV-1a hash), so renaming a book doesn't recolor it. */
export function spineColor(bookId: string, palette: string[]): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < bookId.length; i += 1) {
    hash = Math.imul(hash ^ bookId.charCodeAt(i), 0x01000193);
  }
  return palette[(hash >>> 0) % palette.length];
}
