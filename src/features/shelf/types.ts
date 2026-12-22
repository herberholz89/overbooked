import { decorationById, type DecorLook } from '@/features/rewards/decorations';

/** One shelf row: how wide it is and how much headroom it has, in grid units. */
export type RowSpec = { width: number; clearance: number };

export type Bookcase = { id: string; rows: RowSpec[] };

/** A finished book standing spine out. */
export type BookItem = { id: string; kind: 'book'; bookId: string; row: number; offset: number };
/** The book being read, standing with its cover showing. */
export type FaceoutItem = { id: string; kind: 'faceout'; bookId: string; row: number; offset: number };
/** A decoration sitting on top of a stack. */
export type Topper = { decorationId: string } & DecorLook;
/** Books lying flat, bottom first, with an optional decoration on top. */
export type StackItem = { id: string; kind: 'stack'; row: number; offset: number; bookIds: string[]; topper?: Topper };
/** A decoration standing on the shelf floor. Any number of copies of one decoration can be out. */
export type DecorationItem = { id: string; kind: 'decoration'; decorationId: string; row: number; offset: number } & DecorLook;

/** Something on a shelf, at a grid position (never pixels). */
export type ShelfItem = BookItem | FaceoutItem | StackItem | DecorationItem;

const KNOWN_KINDS: readonly string[] = ['book', 'faceout', 'stack', 'decoration'] satisfies ShelfItem['kind'][];

/**
 * Whether this version of the app understands an item, including the decoration it names. A newer
 * version may save kinds or decorations this one doesn't know; those must never be overwritten from here.
 */
export function isKnownItem(item: { kind: string }): item is ShelfItem {
  if (!KNOWN_KINDS.includes(item.kind)) return false;
  const known = item as ShelfItem;
  if (known.kind === 'decoration') return decorationById(known.decorationId) !== undefined;
  if (known.kind === 'stack') {
    if (!Array.isArray(known.bookIds)) return false;
    return !known.topper || decorationById(known.topper.decorationId) !== undefined;
  }
  return true;
}

/** One year's shelf, saved in users/{uid}/shelves/{year}. */
export type Shelf = {
  year: number;
  caseId: string;
  roomId: string;
  items: ShelfItem[];
  /** Rows added below the bookcase's own when it filled up. */
  extraRows?: number;
};

/** An item's footprint on the grid. */
/** `base`, or `base-2`, `base-3`… if an item already has it. */
export function freshId(base: string, items: { id: string }[]): string {
  const taken = new Set(items.map((i) => i.id));
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  return id;
}

export type Placed = { row: number; offset: number; width: number; height: number };
