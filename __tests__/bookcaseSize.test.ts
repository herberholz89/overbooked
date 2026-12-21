import { rowsFor } from '@/features/shelf/bookcases';
import { bookcaseUnit, MIN_UNIT } from '@/features/shelf/bookcaseSize';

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
