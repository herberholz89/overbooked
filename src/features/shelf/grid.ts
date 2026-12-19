import type { Spine } from '@/features/books/types';

import type { Placed, RowSpec } from './types';

/** Every standing book is the same height, in grid units. */
export const STANDING_HEIGHT = 9;
export const FACEOUT_WIDTH = 5;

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
