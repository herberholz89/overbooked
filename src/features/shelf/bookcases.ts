import type { Bookcase, RowSpec } from './types';

export const DEFAULT_CASE_ID = 'oak-classic';

const OAK_ROW: RowSpec = { width: 30, clearance: 12 };

export const BOOKCASES: Record<string, Bookcase> = {
  [DEFAULT_CASE_ID]: { id: DEFAULT_CASE_ID, rows: [OAK_ROW, OAK_ROW, OAK_ROW, OAK_ROW] },
};

/** The bookcase's rows plus any added ones, which copy its last row. */
export function rowsFor(caseId: string = DEFAULT_CASE_ID, extraRows = 0): RowSpec[] {
  const { rows } = BOOKCASES[caseId] ?? BOOKCASES[DEFAULT_CASE_ID];
  return [...rows, ...Array.from({ length: extraRows }, () => rows[rows.length - 1])];
}
