import type { Book } from '@/features/books/types';

import { canPlace, FACEOUT_WIDTH, firstFreeGap, STANDING_HEIGHT, thicknessOf } from './grid';
import { isKnownItem, type BookItem, type FaceoutItem, type Placed, type RowSpec, type ShelfItem } from './types';

const byFinishDate = (a: Book, b: Book) =>
  (a.finishedAt ?? '').localeCompare(b.finishedAt ?? '') ||
  a.addedAt.localeCompare(b.addedAt) ||
  a.id.localeCompare(b.id);

/**
 * Brings a year's saved layout in line with its books. Saved positions that still fit stay put,
 * items whose book left this shelf go, and new books take the first free gap. Books with no room
 * come back as overflow. Kinds this version doesn't know are left out.
 */
export function reconcileShelf({
  items,
  rows,
  finished,
  reading,
}: {
  items: ShelfItem[];
  rows: RowSpec[];
  /** This year's finished books. */
  finished: Book[];
  /** The book being read, only on the current year's shelf. */
  reading: Book | null;
}): { items: ShelfItem[]; overflow: Book[] } {
  const finishedById = new Map(finished.map((b) => [b.id, b]));
  const kept: ShelfItem[] = [];
  const placed: Placed[] = [];
  const done = new Set<string>();

  const widthOf = (item: BookItem | FaceoutItem): number | null => {
    if (item.kind === 'faceout') return item.bookId === reading?.id ? FACEOUT_WIDTH : null;
    const book = finishedById.get(item.bookId);
    return book ? thicknessOf(book.spine) : null;
  };

  for (const item of items) {
    if (!isKnownItem(item) || (item.kind !== 'book' && item.kind !== 'faceout')) continue;
    const width = widthOf(item);
    if (width === null || done.has(item.bookId)) continue;
    const spot = { row: item.row, offset: item.offset, width, height: STANDING_HEIGHT };
    if (!canPlace(placed, rows, spot)) continue;
    kept.push(item);
    placed.push(spot);
    done.add(item.bookId);
  }

  const overflow: Book[] = [];
  const place = (book: Book, kind: 'book' | 'faceout', width: number) => {
    if (done.has(book.id)) return;
    const gap = firstFreeGap(placed, rows, width, STANDING_HEIGHT);
    if (!gap) {
      overflow.push(book);
      return;
    }
    kept.push({ id: `${kind}-${book.id}`, kind, bookId: book.id, ...gap } as BookItem | FaceoutItem);
    placed.push({ ...gap, width, height: STANDING_HEIGHT });
  };

  for (const book of [...finished].sort(byFinishDate)) place(book, 'book', thicknessOf(book.spine));
  if (reading) place(reading, 'faceout', FACEOUT_WIDTH);

  return { items: kept, overflow };
}
