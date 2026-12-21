import type { RowSpec } from './types';

/** At 7pt a normal spine is 14pt wide, the narrowest that still shows its title. */
export const MIN_UNIT = 7;

/**
 * The whole-point grid unit that fits the bookcase (rows plus one unit of frame around them) into
 * the space both ways. Never under MIN_UNIT unless the width forces it; then the bookcase scrolls.
 */
export function bookcaseUnit(space: { width: number; height: number }, caseRows: RowSpec[]): number {
  const byWidth = Math.floor(space.width / (caseRows[0].width + 2));
  const byHeight = Math.floor(space.height / (1 + caseRows.reduce((sum, row) => sum + row.clearance + 1, 0)));
  return Math.min(byWidth, Math.max(byHeight, MIN_UNIT));
}
