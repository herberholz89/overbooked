import { isKnownItem } from '@/features/shelf/types';

import { decoration, faceout, stack, standing } from '../tests/fixtures/shelf';

test.each([
  ['a standing book', standing('a', 0, 0)],
  ['the face-out book', faceout('a', 0, 0)],
  ['a stack', stack('stack-a', 0, 0, ['a'])],
  ['a stack with a topper', stack('stack-a', 0, 0, ['a'], { decorationId: 'tea-cup' })],
  ['a decoration', decoration('d1', 'bookend', 0, 0, { variant: 'l', mirrored: true })],
])('knows %s', (_name, item) => {
  expect(isKnownItem(item)).toBe(true);
});

test('rejects a kind it has never heard of', () => {
  expect(isKnownItem({ kind: 'shelf-cat' })).toBe(false);
});

test('treats an unknown decoration as unknown', () => {
  expect(isKnownItem(decoration('d1', 'snow-globe', 0, 0))).toBe(false);
  expect(isKnownItem(stack('stack-a', 0, 0, ['a'], { decorationId: 'snow-globe' }))).toBe(false);
});

test('rejects a stack without bookIds', () => {
  expect(isKnownItem({ id: 's', kind: 'stack', row: 0, offset: 0 } as never)).toBe(false);
});
