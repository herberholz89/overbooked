import { readFileSync } from 'fs';
import { join } from 'path';

import {
  DECORATIONS,
  nextDecoration,
  unlockedDecorations,
  unlockedIds,
} from '@/features/rewards/decorations';

const ids = (list: { id: string }[]) => list.map((d) => d.id);
const ALL = ids(DECORATIONS);

test('ids are unique', () => {
  expect(new Set(ALL).size).toBe(ALL.length);
});

test('one decoration for each level from 1 to 15, in order', () => {
  expect(DECORATIONS.map((d) => d.unlockLevel)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  expect(ALL).toEqual([
    'bookend',
    'potted-fern',
    'tea-cup',
    'cactus',
    'candlestick',
    'mantel-clock',
    'trailing-plant',
    'fox-pair',
    'hourglass',
    'book-nook',
    'bonsai',
    'sleeping-cat',
    'reading-lamp',
    'ship-in-a-bottle',
    'desk-globe',
  ]);
});

test('every one fits the 5-unit stack footprint and the 12-unit clearance', () => {
  for (const d of DECORATIONS) {
    expect(d.variants.m.width).toBeLessThanOrEqual(5);
    expect(d.variants.m.height).toBeLessThanOrEqual(12);
  }
});

test('only the trailing plant hangs, by 4 units (1-unit board + 12 clearance − 9 standing height)', () => {
  const hanging = DECORATIONS.filter((d) => d.variants.m.hang !== undefined);
  expect(ids(hanging)).toEqual(['trailing-plant']);
  expect(hanging[0].variants.m.hang).toBe(4);
});

test('a new reader has the bookend, with the fern next', () => {
  expect(ids(unlockedDecorations([], 1))).toEqual(['bookend']);
  expect(nextDecoration([], 1)?.id).toBe('potted-fern');
  expect(unlockedIds(1)).toEqual(['bookend']);
  expect(unlockedIds(3)).toEqual(['bookend', 'potted-fern', 'tea-cup']);
});

test('keeps a decoration after the level drops', () => {
  const stored = ['bookend', 'potted-fern', 'tea-cup'];
  expect(ids(unlockedDecorations(stored, 1))).toEqual(stored);
  expect(nextDecoration(stored, 1)?.id).toBe('cactus');
});

test('ignores a stored id the app does not know', () => {
  expect(ids(unlockedDecorations(['bookend', 'from-the-future'], 1))).toEqual(['bookend']);
});

test('nothing is next once everything is unlocked', () => {
  expect(nextDecoration(ALL, 15)).toBeNull();
});

describe('art', () => {
  const svg = (id: string) => readFileSync(join(__dirname, '../assets/decorations', `${id}.svg`), 'utf8');

  test.each(ALL)('%s has a viewBox matching its size', (id) => {
    const { width, height, hang = 0 } = DECORATIONS.find((d) => d.id === id)!.variants.m;
    expect(svg(id)).toContain(`viewBox="0 0 ${width * 10} ${(height + hang) * 10}"`);
  });

  test.each(ALL)('%s never uses the reward gold', (id) => {
    expect(svg(id).toLowerCase()).not.toContain('#e0b44c');
  });
});
