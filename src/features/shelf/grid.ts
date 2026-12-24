import type { Book, Spine } from '@/features/books/types';
import { decorationById, sizeOf, type DecorLook } from '@/features/rewards/decorations';

import type { Placed, RowSpec, ShelfItem, StackItem, Topper } from './types';

/** Every standing book is the same height, in grid units. */
export const STANDING_HEIGHT = 9;
export const FACEOUT_WIDTH = 5;
/** Every lying book takes the same width, so stacks line up. */
export const LYING_WIDTH = 7;

const THICKNESS = { thin: 1, normal: 2, thick: 3 } as const;

export function thicknessOf(spine: Spine): 1 | 2 | 3 {
  return THICKNESS[spine];
}

/** Whether the candidate fits inside its row without overlapping anything already there. */
export function canPlace(placed: Placed[], rows: RowSpec[], candidate: Placed): boolean {
  const row = rows[candidate.row];
  if (!row || candidate.offset < 0) return false;
  const end = candidate.offset + candidate.width;
  if (end > row.width || candidate.height > row.clearance) return false;
  return placed.every(
    (p) => p.row !== candidate.row || p.offset >= end || p.offset + p.width <= candidate.offset,
  );
}

/** The first spot that fits, looking along each row from the left, top row first. */
export function firstFreeGap(
  placed: Placed[],
  rows: RowSpec[],
  width: number,
  height: number,
): { row: number; offset: number } | null {
  for (let row = 0; row < rows.length; row += 1) {
    for (let offset = 0; offset + width <= rows[row].width; offset += 1) {
      if (canPlace(placed, rows, { row, offset, width, height })) return { row, offset };
    }
  }
  return null;
}

/** A decoration's footprint for a look, or null if this version doesn't know it. */
function decorationSize(decorationId: string, look: DecorLook): { width: number; height: number } | null {
  const decoration = decorationById(decorationId);
  if (!decoration) return null;
  const { width, height } = sizeOf(decoration, look.variant);
  return { width, height };
}

/** How tall a stack's books are, or null if one of them isn't loaded. */
function booksHeight(bookIds: string[], booksById: Map<string, Book>): number | null {
  let height = 0;
  for (const id of bookIds) {
    const book = booksById.get(id);
    if (!book) return null;
    height += thicknessOf(book.spine);
  }
  return height;
}

function topperHeight(topper: Topper | undefined): number | null {
  if (!topper) return 0;
  return decorationSize(topper.decorationId, topper)?.height ?? null;
}

/** Where an item sits and how much room it takes; null when a book it needs isn't loaded or the decoration is unknown. */
export function footprintOf(item: ShelfItem, booksById: Map<string, Book>): Placed | null {
  const at = { row: item.row, offset: item.offset };
  switch (item.kind) {
    case 'book': {
      const book = booksById.get(item.bookId);
      return book ? { ...at, width: thicknessOf(book.spine), height: STANDING_HEIGHT } : null;
    }
    case 'faceout':
      return booksById.has(item.bookId) ? { ...at, width: FACEOUT_WIDTH, height: STANDING_HEIGHT } : null;
    case 'stack': {
      const books = booksHeight(item.bookIds, booksById);
      const topper = topperHeight(item.topper);
      return books === null || topper === null ? null : { ...at, width: LYING_WIDTH, height: books + topper };
    }
    case 'decoration': {
      const size = decorationSize(item.decorationId, item);
      return size ? { ...at, ...size } : null;
    }
  }
}

export type StackAddition =
  | { kind: 'book'; book: Book }
  | { kind: 'decoration'; decorationId: string; look: DecorLook };

/**
 * Whether a book can lie on top of a stack (under its topper, which rises), or a decoration can sit on
 * an uncapped one. Everything must stay under the row's clearance; a topper can't be wider than the books.
 */
export function canStack(
  stack: StackItem,
  addition: StackAddition,
  rows: RowSpec[],
  booksById: Map<string, Book>,
): boolean {
  const row = rows[stack.row];
  const books = booksHeight(stack.bookIds, booksById);
  const topper = topperHeight(stack.topper);
  if (!row || books === null || topper === null) return false;
  if (addition.kind === 'book') return books + thicknessOf(addition.book.spine) + topper <= row.clearance;
  if (stack.topper) return false;
  const decoration = decorationById(addition.decorationId);
  if (!decoration || decoration.variants.m.hang) return false;
  const size = sizeOf(decoration, addition.look.variant);
  return size.width <= LYING_WIDTH && books + size.height <= row.clearance;
}

/** The row whose space (its clearance plus the board under it) holds y, in units from the top of the first row. */
export function rowAtY(rows: RowSpec[], y: number): number | null {
  if (y < 0) return null;
  let top = 0;
  for (let row = 0; row < rows.length; row += 1) {
    const bottom = top + rows[row].clearance + 1;
    if (y < bottom) return row;
    top = bottom;
  }
  return null;
}
