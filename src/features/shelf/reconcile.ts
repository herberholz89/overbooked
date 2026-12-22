import type { Book } from '@/features/books/types';

import { canPlace, FACEOUT_WIDTH, firstFreeGap, footprintOf, STANDING_HEIGHT, thicknessOf } from './grid';
import {
  isKnownItem,
  type BookItem,
  type DecorationItem,
  type FaceoutItem,
  type Placed,
  type RowSpec,
  type ShelfItem,
  type StackItem,
} from './types';

const byFinishDate = (a: Book, b: Book) =>
  (a.finishedAt ?? '').localeCompare(b.finishedAt ?? '') ||
  a.addedAt.localeCompare(b.addedAt) ||
  a.id.localeCompare(b.id);

/** An emptied stack's topper, standing on the floor where the stack was. */
function topperOnFloor(stack: StackItem): DecorationItem | null {
  if (!stack.topper) return null;
  const { decorationId, ...look } = stack.topper;
  return { id: `decoration-from-${stack.id}`, kind: 'decoration', decorationId, row: stack.row, offset: stack.offset, ...look };
}

/**
 * Brings a year's saved layout in line with its books. Saved positions that still fit stay put,
 * books that left this shelf go (a stack closes up around them; an emptied stack leaves its topper
 * on the floor), a stack that grew too tall sheds books from the top, and new books take the first
 * free gap, standing. Books with no room come back as overflow. Kinds this version doesn't know are left out.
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
  const onShelf = new Map(finishedById);
  if (reading) onShelf.set(reading.id, reading);
  const kept: ShelfItem[] = [];
  const placed: Placed[] = [];
  const done = new Set<string>();

  const keep = (item: ShelfItem): boolean => {
    const spot = footprintOf(item, onShelf);
    if (!spot || !canPlace(placed, rows, spot)) return false;
    kept.push(item);
    placed.push(spot);
    return true;
  };

  /** A saved stack, trimmed to the books still on this shelf and to the row's clearance. */
  const trimmed = (stack: StackItem): ShelfItem | null => {
    const bookIds = stack.bookIds.filter((id) => finishedById.has(id) && !done.has(id));
    const clearance = rows[stack.row]?.clearance ?? 0;
    const tooTall = (ids: string[]) => (footprintOf({ ...stack, bookIds: ids }, onShelf)?.height ?? Infinity) > clearance;
    while (bookIds.length > 0 && tooTall(bookIds)) bookIds.pop();
    if (bookIds.length === 0) return topperOnFloor(stack);
    return { ...stack, bookIds };
  };

  for (const item of items) {
    if (!isKnownItem(item)) continue;
    if (item.kind === 'decoration') {
      keep(item);
      continue;
    }
    if (item.kind === 'stack') {
      const next = trimmed(item);
      if (next && keep(next) && next.kind === 'stack') next.bookIds.forEach((id) => done.add(id));
      continue;
    }
    const belongs = item.kind === 'faceout' ? item.bookId === reading?.id : finishedById.has(item.bookId);
    if (!belongs || done.has(item.bookId)) continue;
    if (keep(item)) done.add(item.bookId);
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
    done.add(book.id);
  };

  for (const book of [...finished].sort(byFinishDate)) place(book, 'book', thicknessOf(book.spine));
  if (reading) place(reading, 'faceout', FACEOUT_WIDTH);

  return { items: kept, overflow };
}
