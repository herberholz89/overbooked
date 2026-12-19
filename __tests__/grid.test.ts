import { canPlace, firstFreeGap, thicknessOf } from '@/features/shelf/grid';
import type { Placed } from '@/features/shelf/types';

const rows = [
  { width: 10, clearance: 12 },
  { width: 10, clearance: 12 },
];
const at = (row: number, offset: number, width: number, height = 9): Placed => ({ row, offset, width, height });

test.each([
  ['thin', 1],
  ['normal', 2],
  ['thick', 3],
] as const)('a %s spine is %i units thick', (spine, units) => {
  expect(thicknessOf(spine)).toBe(units);
});

describe('canPlace', () => {
  test.each([
    ['fits in an empty row', [], at(0, 0, 2), true],
    ['refused past the end of the row', [], at(0, 9, 2), false],
    ['refused at a negative offset', [], at(0, -1, 2), false],
    ["refused in a row that doesn't exist", [], at(2, 0, 2), false],
    ['refused when taller than the clearance', [], at(0, 0, 2, 13), false],
    ['refused when overlapping by one unit', [at(0, 0, 2)], at(0, 1, 2), false],
    ['allowed when just touching a neighbor', [at(0, 0, 2)], at(0, 2, 2), true],
    ['not blocked by an item in another row', [at(1, 0, 2)], at(0, 0, 2), true],
  ])('%s', (_name, placed, candidate, expected) => {
    expect(canPlace(placed, rows, candidate)).toBe(expected);
  });
});

describe('firstFreeGap', () => {
  const two = [at(0, 0, 2), at(0, 4, 2)];
  test.each([
    ['an empty case starts top left', [], 2, { row: 0, offset: 0 }],
    ['a gap between two items', two, 2, { row: 0, offset: 2 }],
    ['skips a gap that is too narrow', two, 3, { row: 0, offset: 6 }],
    ['moves to the next row', [at(0, 0, 9)], 2, { row: 1, offset: 0 }],
    ['a full case has none', [at(0, 0, 10), at(1, 0, 10)], 1, null],
  ])('%s', (_name, placed, width, expected) => {
    expect(firstFreeGap(placed, rows, width, 9)).toEqual(expected);
  });
});
