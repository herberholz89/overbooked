import { canPlace, canStack, firstFreeGap, footprintOf, rowAtY, thicknessOf } from '@/features/shelf/grid';
import type { Placed } from '@/features/shelf/types';

import { book, byId, decoration, faceout, stack, standing } from '../tests/fixtures/shelf';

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

describe('footprintOf', () => {
  const books = byId(book('n'), book('t', { spine: 'thin' }), book('k', { spine: 'thick' }));
  test.each([
    ['a standing normal book', standing('n', 0, 3), { row: 0, offset: 3, width: 2, height: 9 }],
    ['the face-out book', faceout('n', 1, 0), { row: 1, offset: 0, width: 5, height: 9 }],
    ['a stack of thin and thick', stack('s', 0, 4, ['t', 'k']), { row: 0, offset: 4, width: 5, height: 4 }],
    [
      'the same stack with a cup of tea',
      stack('s', 0, 4, ['t', 'k'], { decorationId: 'tea-cup' }),
      { row: 0, offset: 4, width: 5, height: 7 },
    ],
    ['a large bookend', decoration('d', 'bookend', 0, 2, { variant: 'l' }), { row: 0, offset: 2, width: 5, height: 8 }],
  ])('%s', (_name, item, expected) => {
    expect(footprintOf(item, books)).toEqual(expected);
  });

  test('null for a missing book or an unknown decoration', () => {
    expect(footprintOf(standing('gone', 0, 0), books)).toBeNull();
    expect(footprintOf(stack('s', 0, 0, ['n', 'gone']), books)).toBeNull();
    expect(footprintOf(decoration('d', 'snow-globe', 0, 0), books)).toBeNull();
  });
});

describe('canStack', () => {
  const caseRows = [{ width: 30, clearance: 12 }];
  const thick = ['k1', 'k2', 'k3', 'k4', 'k5'].map((id) => book(id, { spine: 'thick' }));
  const normal = ['n1', 'n2', 'n3', 'n4'].map((id) => book(id));
  const books = byId(...thick, ...normal);
  const onBook = (b: string) => ({ kind: 'book', book: books.get(b)! }) as const;
  const onDec = (decorationId: string, variant?: 's' | 'm' | 'l') =>
    ({ kind: 'decoration', decorationId, look: variant ? { variant } : {} }) as const;
  const pile = (ids: string[], topper?: { decorationId: string }) => stack('s', 0, 0, ids, topper);

  test.each([
    ['a thick book on 3 thick books (12)', pile(['k1', 'k2', 'k3']), onBook('k4'), true],
    ['a thick book on 4 thick books (15)', pile(['k1', 'k2', 'k3', 'k4']), onBook('k5'), false],
    ['a cup of tea on 9 units of books (12)', pile(['k1', 'k2', 'k3']), onDec('tea-cup'), true],
    ['a bookend on 7 units of books (13)', pile(['k1', 'n1', 'n2']), onDec('bookend'), false],
    ['a large desk globe (6 wide)', pile(['n1']), onDec('desk-globe', 'l'), false],
    ['the trailing plant', pile(['n1']), onDec('trailing-plant'), false],
    ['a second topper', pile(['n1'], { decorationId: 'tea-cup' }), onDec('tea-cup'), false],
    ['a book under a cup of tea (2 + 3 + 3)', pile(['n1'], { decorationId: 'tea-cup' }), onBook('k1'), true],
    ['a book under a cup of tea that would reach 13', pile(['k1', 'k2', 'n1'], { decorationId: 'tea-cup' }), onBook('n2'), false],
  ])('%s', (_name, target, addition, expected) => {
    expect(canStack(target, addition, caseRows, books)).toBe(expected);
  });
});

describe('rowAtY', () => {
  test.each([
    [0, 0],
    [12.9, 0],
    [13, 1],
    [-1, null],
    [26, null],
  ])('%p → %p', (y, expected) => {
    expect(rowAtY(rows.map(() => ({ width: 10, clearance: 12 })), y)).toBe(expected);
  });
});
