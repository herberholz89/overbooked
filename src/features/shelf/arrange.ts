import type { Book } from '@/features/books/types';
import { decorationById, sizeOf, type DecorLook } from '@/features/rewards/decorations';

import {
  canPlace,
  canStack,
  firstFreeGap,
  footprintOf,
  LYING_WIDTH,
  rowAtY,
  STANDING_HEIGHT,
  thicknessOf,
  type StackAddition,
} from './grid';
import { freshId, type BookItem, type DecorationItem, type Placed, type RowSpec, type ShelfItem, type StackItem, type Topper } from './types';

/** What's being dragged: a whole item, or just the top piece of a stack (its top book, or its topper). */
export type Grab = { itemId: string; part: 'whole' | 'top' };
export type Target =
  | { kind: 'floor'; row: number; offset: number }
  | { kind: 'swap'; itemId: string }
  | { kind: 'stack'; itemId: string };
export type Layout = { items: ShelfItem[]; rows: RowSpec[]; booksById: Map<string, Book> };

/** How far a drop may move aside to find room, in units either way. */
export const SNAP_RANGE = 2;

/** The piece a grab lifts, and the shelf without it. */
type Lifted = {
  /** What lands on the floor if it's dropped there: its width and height, and the item it becomes. */
  floor: { width: number; height: number; at: (row: number, offset: number) => ShelfItem };
  /** What joins a stack if it's dropped on one; null if it can't. */
  addition: StackAddition | null;
  /** A standing book, for swaps. */
  standing: BookItem | null;
  /** The items left behind, in order; `index` is where a whole item was. */
  rest: ShelfItem[];
  index: number;
};

const newDecorationId = () =>
  `decoration-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6).padEnd(4, '0')}`;

/** Medium and not mirrored are the defaults, so they're never written. */
function cleanLook(look: DecorLook): DecorLook {
  return { ...(look.variant && look.variant !== 'm' && { variant: look.variant }), ...(look.mirrored && { mirrored: true }) };
}

function withoutTopper(stack: StackItem): StackItem {
  const { topper: _topper, ...rest } = stack;
  return rest;
}

const placedOf = (items: ShelfItem[], booksById: Map<string, Book>): Placed[] =>
  items.flatMap((item) => footprintOf(item, booksById) ?? []);

/** Offsets to try, nearest first, ties to the left. */
function nearby(start: number, range: number): number[] {
  const offsets = [start];
  for (let d = 1; d <= range; d += 1) offsets.push(start - d, start + d);
  return offsets.filter((o) => o >= 0);
}

export function grabFor(item: ShelfItem, piece: 'book' | 'topper', bookId?: string): Grab {
  if (item.kind !== 'stack') return { itemId: item.id, part: 'whole' };
  if (piece === 'topper') return { itemId: item.id, part: 'top' };
  const isTop = !item.topper && item.bookIds.length > 1 && item.bookIds[item.bookIds.length - 1] === bookId;
  return { itemId: item.id, part: isTop ? 'top' : 'whole' };
}

function lift({ items, booksById }: Layout, grab: Grab): Lifted | null {
  const index = items.findIndex((i) => i.id === grab.itemId);
  const item = items[index];
  if (!item) return null;
  const without = items.filter((_, i) => i !== index);
  const moved = <T extends ShelfItem>(it: T) => (row: number, offset: number) => ({ ...it, row, offset });

  if (grab.part === 'top' && item.kind === 'stack') {
    if (item.topper) {
      const { decorationId, ...look } = item.topper;
      const decoration = decorationById(decorationId);
      if (!decoration) return null;
      const size = sizeOf(decoration, look.variant);
      return {
        floor: {
          width: size.width,
          height: size.height,
          at: (row, offset) => ({ id: newDecorationId(), kind: 'decoration', decorationId, row, offset, ...cleanLook(look) }),
        },
        addition: { kind: 'decoration', decorationId, look },
        standing: null,
        rest: items.map((i) => (i === item ? withoutTopper(item) : i)),
        index: -1,
      };
    }
    const bookId = item.bookIds[item.bookIds.length - 1];
    const book = booksById.get(bookId);
    if (!book || item.bookIds.length < 2) return null;
    return {
      floor: {
        width: thicknessOf(book.spine),
        height: STANDING_HEIGHT,
        at: (row, offset) => ({ id: `book-${bookId}`, kind: 'book', bookId, row, offset }),
      },
      addition: { kind: 'book', book },
      standing: null,
      rest: items.map((i) => (i === item ? { ...item, bookIds: item.bookIds.slice(0, -1) } : i)),
      index: -1,
    };
  }

  const spot = footprintOf(item, booksById);
  if (!spot) return null;
  const base = { rest: without, index, floor: { width: spot.width, height: spot.height, at: moved(item) } };
  switch (item.kind) {
    case 'book': {
      const book = booksById.get(item.bookId)!;
      return { ...base, addition: { kind: 'book', book }, standing: item };
    }
    case 'faceout':
      return { ...base, addition: null, standing: null };
    case 'decoration': {
      const { decorationId, variant, mirrored } = item;
      return { ...base, addition: { kind: 'decoration', decorationId, look: { variant, mirrored } }, standing: null };
    }
    case 'stack': {
      const lone = item.bookIds.length === 1 && !item.topper ? booksById.get(item.bookIds[0]) : undefined;
      return { ...base, addition: lone ? { kind: 'book', book: lone } : null, standing: null };
    }
  }
}

/** What a grab lifts: its floor size, what it could add to a stack, and the shelf without it. */
export function liftPiece(
  layout: Layout,
  grab: Grab,
): { width: number; height: number; addition: StackAddition | null; rest: ShelfItem[] } | null {
  const lifted = lift(layout, grab);
  if (!lifted) return null;
  return { width: lifted.floor.width, height: lifted.floor.height, addition: lifted.addition, rest: lifted.rest };
}

/** The stacks a grabbed decoration would fit on top of, to light up while it's dragged. */
export function stacksTaking(layout: Layout, grab: Grab): Placed[] {
  const lifted = lift(layout, grab);
  const addition = lifted?.addition;
  if (!lifted || addition?.kind !== 'decoration') return [];
  return lifted.rest.flatMap((i) =>
    i.kind === 'stack' && canStack(i, addition, layout.rows, layout.booksById) ? (footprintOf(i, layout.booksById) ?? []) : [],
  );
}

/** The item in a row whose span covers x, if any. */
function itemUnder(items: ShelfItem[], booksById: Map<string, Book>, row: number, x: number): ShelfItem | null {
  return (
    items.find((item) => {
      const spot = footprintOf(item, booksById);
      return spot !== null && spot.row === row && x >= spot.offset && x < spot.offset + spot.width;
    }) ?? null
  );
}

/**
 * Where a drop lands. Over a stack, it joins the stack or springs back; over a standing book of the same
 * thickness (when a standing book is dragged), the two swap; otherwise the nearest free spot within
 * SNAP_RANGE of the dropped left edge, in the row under the finger. null means spring back.
 */
export function dropTarget(
  layout: Layout,
  grab: Grab,
  at: { leftX: number; finger: { x: number; y: number } },
): Target | null {
  const lifted = lift(layout, grab);
  const row = rowAtY(layout.rows, at.finger.y);
  if (!lifted || row === null) return null;
  const { rest } = lifted;

  const under = itemUnder(rest, layout.booksById, row, at.finger.x);
  if (under?.kind === 'stack') {
    const takes = lifted.addition && canStack(under, lifted.addition, layout.rows, layout.booksById);
    return takes ? { kind: 'stack', itemId: under.id } : null;
  }
  if (under?.kind === 'book' && lifted.standing) {
    const mine = layout.booksById.get(lifted.standing.bookId);
    const theirs = layout.booksById.get(under.bookId);
    if (mine && theirs && mine.spine === theirs.spine) return { kind: 'swap', itemId: under.id };
  }

  const placed = placedOf(rest, layout.booksById);
  const { width, height } = lifted.floor;
  for (const offset of nearby(Math.round(at.leftX), SNAP_RANGE)) {
    if (canPlace(placed, layout.rows, { row, offset, width, height })) return { kind: 'floor', row, offset };
  }
  return null;
}

/** The items after a drop, or null if the target doesn't take this grab. */
export function applyDrop(layout: Layout, grab: Grab, target: Target): ShelfItem[] | null {
  const lifted = lift(layout, grab);
  if (!lifted) return null;
  const { rest, index } = lifted;

  if (target.kind === 'floor') {
    const { width, height, at } = lifted.floor;
    const spot = { row: target.row, offset: target.offset, width, height };
    if (!canPlace(placedOf(rest, layout.booksById), layout.rows, spot)) return null;
    const landed = at(target.row, target.offset);
    return index < 0 ? [...rest, landed] : [...rest.slice(0, index), landed, ...rest.slice(index)];
  }

  if (target.kind === 'swap') {
    const mine = lifted.standing;
    const theirs = rest.find((i) => i.id === target.itemId);
    if (!mine || theirs?.kind !== 'book') return null;
    return layout.items.map((i) => {
      if (i.id === mine.id) return { ...mine, row: theirs.row, offset: theirs.offset };
      if (i.id === theirs.id) return { ...theirs, row: mine.row, offset: mine.offset };
      return i;
    });
  }

  const stack = rest.find((i) => i.id === target.itemId);
  const addition = lifted.addition;
  if (stack?.kind !== 'stack' || !addition || !canStack(stack, addition, layout.rows, layout.booksById)) return null;
  const grown: StackItem =
    addition.kind === 'book'
      ? { ...stack, bookIds: [...stack.bookIds, addition.book.id] }
      : { ...stack, topper: { decorationId: addition.decorationId, ...cleanLook(addition.look) } };
  return rest.map((i) => (i === stack ? grown : i));
}

/** Lays a standing book flat (in place, or the nearest spot in its row), or stands a lone lying book up. */
export function toggleLie({ items, rows, booksById }: Layout, itemId: string): ShelfItem[] | null {
  const item = items.find((i) => i.id === itemId);
  const replace = (next: ShelfItem) => items.map((i) => (i === item ? next : i));

  if (item?.kind === 'book') {
    const book = booksById.get(item.bookId);
    const row = rows[item.row];
    if (!book || !row) return null;
    const placed = placedOf(
      items.filter((i) => i !== item),
      booksById,
    );
    const height = thicknessOf(book.spine);
    for (const offset of nearby(item.offset, row.width)) {
      if (canPlace(placed, rows, { row: item.row, offset, width: LYING_WIDTH, height })) {
        return replace({ id: freshId(`stack-${item.bookId}`, items), kind: 'stack', row: item.row, offset, bookIds: [item.bookId] });
      }
    }
    return null;
  }

  if (item?.kind === 'stack' && item.bookIds.length === 1 && !item.topper) {
    const bookId = item.bookIds[0];
    return replace({ id: `book-${bookId}`, kind: 'book', bookId, row: item.row, offset: item.offset });
  }
  return null;
}

/** A new copy of a decoration, medium, in the first free floor spot (top row first). */
export function placeDecoration({ items, rows, booksById }: Layout, decorationId: string): ShelfItem[] | null {
  const decoration = decorationById(decorationId);
  if (!decoration) return null;
  const { width, height } = sizeOf(decoration);
  const gap = firstFreeGap(placedOf(items, booksById), rows, width, height);
  if (!gap) return null;
  const copy: DecorationItem = { id: newDecorationId(), kind: 'decoration', decorationId, ...gap };
  return [...items, copy];
}

/** A new size or mirroring for a floor decoration, or for the topper of the stack with this id. */
export function setLook({ items, rows, booksById }: Layout, itemId: string, look: DecorLook): ShelfItem[] | null {
  const item = items.find((i) => i.id === itemId);
  const merge = (was: DecorLook): DecorLook =>
    cleanLook({ variant: look.variant ?? was.variant, mirrored: look.mirrored ?? was.mirrored });

  if (item?.kind === 'decoration') {
    const { variant: _v, mirrored: _m, ...plain } = item;
    const next: DecorationItem = { ...plain, ...merge(item) };
    const spot = footprintOf(next, booksById);
    const others = placedOf(
      items.filter((i) => i !== item),
      booksById,
    );
    if (!spot || !canPlace(others, rows, spot)) return null;
    return items.map((i) => (i === item ? next : i));
  }

  if (item?.kind === 'stack' && item.topper) {
    const { decorationId } = item.topper;
    const nextLook = merge(item.topper);
    const bare = withoutTopper(item);
    if (!canStack(bare, { kind: 'decoration', decorationId, look: nextLook }, rows, booksById)) return null;
    const topper: Topper = { decorationId, ...nextLook };
    return items.map((i) => (i === item ? { ...bare, topper } : i));
  }
  return null;
}

/** Takes one decoration copy off the shelf: a floor decoration, or the topper of the stack with this id. */
export function removeDecoration({ items }: Layout, itemId: string): ShelfItem[] {
  return items.flatMap((i) => {
    if (i.id !== itemId) return [i];
    if (i.kind === 'decoration') return [];
    if (i.kind === 'stack') return [withoutTopper(i)];
    return [i];
  });
}
