import type { RowSpec } from './types';

/** At 7pt a normal spine is 14pt wide, the narrowest that still shows its title. */
export const MIN_UNIT = 7;

/** Where each row's top edge is, in units from the top of the frame (the frame is one unit thick). */
export function rowTops(rows: RowSpec[]): number[] {
  const tops: number[] = [];
  let top = 1;
  for (const row of rows) {
    tops.push(top);
    top += row.clearance + 1;
  }
  return tops;
}

/** How far to scroll the bookcase to show a row: its board at the bottom of the area, or its top if it's taller. */
export function scrollToRow(rows: RowSpec[], row: number, unit: number, areaHeight: number): number {
  const top = rowTops(rows)[row];
  const bottom = top + rows[row].clearance + 1;
  return Math.max(0, Math.min(top * unit, bottom * unit - areaHeight));
}

/**
 * The whole-point grid unit that fits the bookcase (rows plus one unit of frame around them) into
 * the space both ways. Never under MIN_UNIT unless the width forces it; then the bookcase scrolls.
 */
export function bookcaseUnit(space: { width: number; height: number }, caseRows: RowSpec[]): number {
  const byWidth = Math.floor(space.width / (caseRows[0].width + 2));
  const byHeight = Math.floor(space.height / (1 + caseRows.reduce((sum, row) => sum + row.clearance + 1, 0)));
  return Math.min(byWidth, Math.max(byHeight, MIN_UNIT));
}
