import type { Book } from '@/features/books/types';

import { canPlace, FACEOUT_WIDTH, firstFreeGap, footprintOf, STANDING_HEIGHT, thicknessOf } from './grid';
import {
  freshId,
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
function topperOnFloor(stack: StackItem, items: ShelfItem[]): DecorationItem | null {
  if (!stack.topper) return null;
  const { decorationId, ...look } = stack.topper;
  return { id: freshId(`decoration-from-${stack.id}`, items), kind: 'decoration', decorationId, row: stack.row, offset: stack.offset, ...look };
}

type ShelfInput = {
  items: ShelfItem[];
  rows: RowSpec[];
  /** This year's finished books. */
  finished: Book[];
  /** The book being read, only on the current year's shelf. */
  reading: Book | null;
};
type Reconciled = { items: ShelfItem[]; overflow: Book[] };

/**
 * Brings a year's saved layout in line with its books. Saved positions that still fit stay put,
 * books that left this shelf go (a stack closes up around them; an emptied stack leaves its topper
 * on the floor), a stack that grew too tall sheds books from the top, and new books take the first
 * free gap, standing. A stack or decoration that lost its spot moves to the first free gap: stacks
 * before the standing books, decorations after them, so books get room first. A stack with no gap
 * left stands its books; a decoration with none is left out. Books with no room come back as
 * overflow. The book being read comes after the finished ones, unless that leaves it no room: then it
 * goes before those new to the shelf. Kinds this version doesn't know are left out.
 */
export function reconcileShelf(shelf: ShelfInput): Reconciled {
  const { reading } = shelf;
  const usual = layOut(shelf, false);
  if (!reading || !usual.overflow.includes(reading)) return usual;
  const readingFirst = layOut(shelf, true);
  return readingFirst.overflow.includes(reading) ? usual : readingFirst;
}

function layOut({ items, rows, finished, reading }: ShelfInput, readingFirst: boolean): Reconciled {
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
  const trimmed = (stack: StackItem): StackItem | DecorationItem | null => {
    const bookIds = stack.bookIds.filter((id) => finishedById.has(id) && !done.has(id));
    // A row that's gone sets no limit here: the stack moves to a gap tall enough for it.
    const clearance = rows[stack.row]?.clearance ?? Infinity;
    const tooTall = (ids: string[]) => (footprintOf({ ...stack, bookIds: ids }, onShelf)?.height ?? Infinity) > clearance;
    while (bookIds.length > 0 && tooTall(bookIds)) bookIds.pop();
    if (bookIds.length === 0) return topperOnFloor(stack, items);
    return { ...stack, bookIds };
  };

  /** Puts a stack or decoration in the first free gap that takes it. */
  const move = (item: StackItem | DecorationItem): boolean => {
    const size = footprintOf(item, onShelf);
    const gap = size && firstFreeGap(placed, rows, size.width, size.height);
    return gap ? keep({ ...item, ...gap }) : false;
  };
  const movedStacks: StackItem[] = [];
  const movedDecorations: DecorationItem[] = [];

  for (const item of items) {
    if (!isKnownItem(item)) continue;
    if (item.kind === 'decoration') {
      if (!keep(item)) movedDecorations.push(item);
      continue;
    }
    if (item.kind === 'stack') {
      const next = trimmed(item);
      if (!next) continue;
      if (keep(next)) {
        if (next.kind === 'stack') next.bookIds.forEach((id) => done.add(id));
      } else if (next.kind === 'stack') movedStacks.push(next);
      else movedDecorations.push(next);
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

  for (const stack of movedStacks) {
    if (stack.bookIds.some((id) => done.has(id))) continue;
    if (move(stack)) stack.bookIds.forEach((id) => done.add(id));
  }
  if (reading && readingFirst) place(reading, 'faceout', FACEOUT_WIDTH);
  for (const book of [...finished].sort(byFinishDate)) place(book, 'book', thicknessOf(book.spine));
  if (reading && !readingFirst) place(reading, 'faceout', FACEOUT_WIDTH);
  for (const decoration of movedDecorations) move(decoration);

  return { items: kept, overflow };
}
