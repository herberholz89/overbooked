import { rowsFor } from '@/features/shelf/bookcases';
import { bookcaseUnit, MIN_UNIT, scrollToRow } from '@/features/shelf/bookcaseSize';

// The 4 oak rows: 32 units wide and 53 high with the frame.
const oak = rowsFor('oak-classic');

test.each([
  ['iPhone 17: width decides', 378, 600, 11],
  ['iPhone SE: height decides', 351, 420, 7],
  ['the minimum, so it scrolls', 378, 300, 7],
  ['too narrow for the minimum', 200, 600, 6],
  ['a large screen', 560, 900, 16],
])('%s', (_what, width, height, unit) => {
  expect(bookcaseUnit({ width, height }, oak)).toBe(unit);
});

test('the minimum keeps a normal spine 14pt wide', () => {
  expect(MIN_UNIT * 2).toBe(14);
});

// Rows are 13 units with their board, under one unit of frame. At 10pt a unit, row 4 ends at 660.
test.each([
  ['a row on the first screen: the top', 0, 540, 0],
  ['the first added row: its board at the bottom of the screen', 4, 540, 120],
  ['a screen shorter than a row: the top of the row', 1, 100, 140],
])('scrolls to show %s', (_what, row, height, y) => {
  expect(scrollToRow(rowsFor('oak-classic', 2), row, 10, height)).toBe(y);
});
