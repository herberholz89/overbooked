import { rowsFor } from '@/features/shelf/bookcases';

const row = { width: 30, clearance: 12 };

test('the oak bookcase has four rows', () => {
  expect(rowsFor('oak-classic')).toEqual([row, row, row, row]);
});

test('extra rows copy the last row', () => {
  expect(rowsFor('oak-classic', 2)).toEqual([row, row, row, row, row, row]);
});

test('an unknown bookcase is the oak one', () => {
  expect(rowsFor('nope')).toEqual(rowsFor('oak-classic'));
});
