/** One shelf row: how wide it is and how much headroom it has, in grid units. */
export type RowSpec = { width: number; clearance: number };

export type Bookcase = { id: string; rows: RowSpec[] };

/** Something on a shelf, at a grid position (never pixels). */
export type ShelfItem =
  | { id: string; kind: 'book'; bookId: string; row: number; offset: number }
  | { id: string; kind: 'faceout'; bookId: string; row: number; offset: number };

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
export type Placed = { row: number; offset: number; width: number; height: number };
