import {
  applyDrop,
  dropTarget,
  grabFor,
  placeDecoration,
  removeDecoration,
  setLook,
  stacksTaking,
  toggleLie,
  type Layout,
} from '@/features/shelf/arrange';
import { footprintOf } from '@/features/shelf/grid';
import type { RowSpec, ShelfItem, StackItem } from '@/features/shelf/types';

import { book, byId, decoration, faceout, stack, standing } from '../tests/fixtures/shelf';

const ONE_ROW: RowSpec[] = [{ width: 30, clearance: 12 }];
const TWO_ROWS: RowSpec[] = [...ONE_ROW, ...ONE_ROW];
const books = byId(
  ...['a', 'b', 'c', 'd', 'x', 'y', 'f', 'n1', 'n2'].map((id) => book(id)),
  ...['k1', 'k2', 'k3', 'k4'].map((id) => book(id, { spine: 'thick' })),
  book('t', { spine: 'thin' }),
);
const layout = (items: ShelfItem[], rows: RowSpec[] = ONE_ROW): Layout => ({ items, rows, booksById: books });
const whole = (itemId: string) => ({ itemId, part: 'whole' }) as const;
const top = (itemId: string) => ({ itemId, part: 'top' }) as const;
const at = (leftX: number, x: number, y = 5) => ({ leftX, finger: { x, y } });

describe('dropTarget', () => {
  test('snaps to the nearest unit', () => {
    const shelf = layout([standing('a', 0, 0)]);
    expect(dropTarget(shelf, whole('book-a'), at(6.4, 7))).toEqual({ kind: 'floor', row: 0, offset: 6 });
    expect(dropTarget(shelf, whole('book-a'), at(6.5, 7))).toEqual({ kind: 'floor', row: 0, offset: 7 });
  });

  test('moves aside to the nearest free spot within 2 units', () => {
    const one = layout([standing('a', 0, 0), standing('b', 0, 6)]);
    expect(dropTarget(one, whole('book-a'), at(7, 9))).toEqual({ kind: 'floor', row: 0, offset: 8 });
    const three = layout([standing('a', 0, 0), standing('c', 0, 4), standing('b', 0, 6), standing('d', 0, 8)]);
    expect(dropTarget(three, whole('book-a'), at(7, 12))).toBeNull();
  });

  test('goes to the row under the finger', () => {
    const shelf = layout([standing('a', 0, 0)], TWO_ROWS);
    expect(dropTarget(shelf, whole('book-a'), at(3, 4, 14))).toEqual({ kind: 'floor', row: 1, offset: 3 });
  });

  test('nothing outside the rows', () => {
    const shelf = layout([standing('a', 0, 0)], TWO_ROWS);
    expect(dropTarget(shelf, whole('book-a'), at(3, 4, 30))).toBeNull();
  });

  test('swaps two standing books of the same thickness', () => {
    const shelf = layout([standing('a', 0, 0), standing('b', 0, 4)]);
    expect(dropTarget(shelf, whole('book-a'), at(4, 4.5))).toEqual({ kind: 'swap', itemId: 'book-b' });
  });

  test('a book of another thickness is not swapped; the drop finds floor nearby', () => {
    const shelf = layout([standing('a', 0, 0), standing('k1', 0, 4)]);
    expect(dropTarget(shelf, whole('book-a'), at(4, 4.5))).toEqual({ kind: 'floor', row: 0, offset: 2 });
  });

  test('the face-out book never swaps', () => {
    const shelf = layout([faceout('f', 0, 0), standing('a', 0, 10)]);
    expect(dropTarget(shelf, whole('faceout-f'), at(10, 10.5))?.kind).not.toBe('swap');
    expect(dropTarget(shelf, whole('book-a'), at(1, 1.5))?.kind).not.toBe('swap');
  });

  test('a book over a stack that takes it joins the stack', () => {
    const shelf = layout([standing('a', 0, 0), stack('s', 0, 10, ['x'])]);
    expect(dropTarget(shelf, whole('book-a'), at(11, 12))).toEqual({ kind: 'stack', itemId: 's' });
  });

  test("a book over a stack that can't take it springs back", () => {
    const shelf = layout([standing('a', 0, 0), stack('s', 0, 10, ['k1', 'k2', 'k3', 'k4'])]);
    expect(dropTarget(shelf, whole('book-a'), at(8, 12))).toBeNull();
  });

  test('a decoration over a stack becomes its topper', () => {
    const shelf = layout([decoration('d', 'tea-cup', 0, 20), stack('s', 0, 10, ['x'])]);
    expect(dropTarget(shelf, whole('d'), at(11, 12))).toEqual({ kind: 'stack', itemId: 's' });
  });

  test('the trailing plant over a stack springs back', () => {
    const shelf = layout([decoration('d', 'trailing-plant', 0, 20), stack('s', 0, 10, ['x'])]);
    expect(dropTarget(shelf, whole('d'), at(11, 12))).toBeNull();
  });

  test('a whole stack goes only to the floor', () => {
    const shelf = layout([stack('s1', 0, 0, ['x', 'y']), stack('s2', 0, 10, ['a'])]);
    expect(dropTarget(shelf, whole('s1'), at(11, 12))).toBeNull();
    expect(dropTarget(shelf, whole('s1'), at(20, 21))).toEqual({ kind: 'floor', row: 0, offset: 20 });
  });

  test('a stack of one book joins another stack', () => {
    const shelf = layout([stack('s1', 0, 0, ['x']), stack('s2', 0, 10, ['a'])]);
    expect(dropTarget(shelf, whole('s1'), at(11, 12))).toEqual({ kind: 'stack', itemId: 's2' });
  });
});

describe('applyDrop', () => {
  test('a floor move keeps the id', () => {
    const shelf = layout([standing('a', 0, 0), standing('b', 0, 4)]);
    expect(applyDrop(shelf, whole('book-a'), { kind: 'floor', row: 0, offset: 10 })).toEqual([
      standing('a', 0, 10),
      standing('b', 0, 4),
    ]);
  });

  test('a swap exchanges the two places', () => {
    const shelf = layout([standing('a', 0, 0), standing('b', 0, 4)], TWO_ROWS);
    const moved = layout([standing('a', 0, 0), standing('b', 1, 4)], TWO_ROWS);
    expect(applyDrop(shelf, whole('book-a'), { kind: 'swap', itemId: 'book-b' })).toEqual([
      standing('a', 0, 4),
      standing('b', 0, 0),
    ]);
    expect(applyDrop(moved, whole('book-a'), { kind: 'swap', itemId: 'book-b' })).toEqual([
      standing('a', 1, 4),
      standing('b', 0, 0),
    ]);
  });

  test('a book onto a stack goes on top, under the topper', () => {
    const shelf = layout([standing('a', 0, 0), stack('s', 0, 10, ['x'], { decorationId: 'tea-cup' })]);
    expect(applyDrop(shelf, whole('book-a'), { kind: 'stack', itemId: 's' })).toEqual([
      stack('s', 0, 10, ['x', 'a'], { decorationId: 'tea-cup' }),
    ]);
  });

  test('a book taken off a stack stands', () => {
    const shelf = layout([stack('s', 0, 0, ['x', 'y'])]);
    expect(applyDrop(shelf, top('s'), { kind: 'floor', row: 0, offset: 20 })).toEqual([
      stack('s', 0, 0, ['x']),
      standing('y', 0, 20),
    ]);
  });

  test('moving a stack moves its topper with it', () => {
    const shelf = layout([stack('s', 0, 0, ['x', 'y'], { decorationId: 'tea-cup' })]);
    expect(applyDrop(shelf, whole('s'), { kind: 'floor', row: 0, offset: 12 })).toEqual([
      stack('s', 0, 12, ['x', 'y'], { decorationId: 'tea-cup' }),
    ]);
  });

  test('a stack of one book joining another stack lies on top of it', () => {
    const shelf = layout([stack('s1', 0, 0, ['x']), stack('s2', 0, 10, ['a'])]);
    expect(applyDrop(shelf, whole('s1'), { kind: 'stack', itemId: 's2' })).toEqual([stack('s2', 0, 10, ['a', 'x'])]);
  });

  test('a decoration dropped on a stack becomes its topper, look kept', () => {
    const shelf = layout([decoration('d', 'tea-cup', 0, 20, { mirrored: true }), stack('s', 0, 10, ['x'])]);
    expect(applyDrop(shelf, whole('d'), { kind: 'stack', itemId: 's' })).toEqual([
      stack('s', 0, 10, ['x'], { decorationId: 'tea-cup', mirrored: true }),
    ]);
  });

  test('a topper dropped on the floor becomes a decoration', () => {
    const shelf = layout([stack('s', 0, 0, ['x'], { decorationId: 'tea-cup', variant: 's', mirrored: true })]);
    const items = applyDrop(shelf, top('s'), { kind: 'floor', row: 0, offset: 20 })!;
    expect(items[0]).toEqual(stack('s', 0, 0, ['x']));
    expect(items[1]).toMatchObject({ kind: 'decoration', decorationId: 'tea-cup', row: 0, offset: 20, variant: 's', mirrored: true });
    expect(items[1].id).toMatch(/^decoration-/);
  });

  test('a target that no longer takes the piece gives null', () => {
    const shelf = layout([standing('a', 0, 0), stack('s', 0, 10, ['k1', 'k2', 'k3', 'k4'])]);
    expect(applyDrop(shelf, whole('book-a'), { kind: 'stack', itemId: 's' })).toBeNull();
    expect(applyDrop(shelf, whole('book-a'), { kind: 'floor', row: 0, offset: 9 })).toBeNull();
  });
});

describe('grabFor', () => {
  const two = stack('s', 0, 0, ['x', 'y']);
  test.each([
    ['the top book of a 2-book stack', grabFor(two, 'book', 'y'), top('s')],
    ['the bottom book of a 2-book stack', grabFor(two, 'book', 'x'), whole('s')],
    ['the only book of a one-book stack', grabFor(stack('s', 0, 0, ['x']), 'book', 'x'), whole('s')],
    ['a book under a topper', grabFor(stack('s', 0, 0, ['x', 'y'], { decorationId: 'tea-cup' }), 'book', 'y'), whole('s')],
    ['the topper', grabFor(stack('s', 0, 0, ['x'], { decorationId: 'tea-cup' }), 'topper'), top('s')],
    ['a standing book', grabFor(standing('a', 0, 0), 'book', 'a'), whole('book-a')],
  ])('%s', (_name, grab, expected) => {
    expect(grab).toEqual(expected);
  });
});

describe('toggleLie', () => {
  test('lays a standing book flat where it stands', () => {
    expect(toggleLie(layout([standing('a', 0, 3)]), 'book-a')).toEqual([stack('stack-a', 0, 3, ['a'])]);
  });

  test("moves it to the nearest spot in the row when 5 units don't fit there", () => {
    const shelf = layout([standing('b', 0, 0), standing('a', 0, 2), standing('c', 0, 6)]);
    expect(toggleLie(shelf, 'book-a')).toEqual([standing('b', 0, 0), stack('stack-a', 0, 8, ['a']), standing('c', 0, 6)]);
  });

  test("never reuses an id that's on the shelf already", () => {
    // stack-a was laid down by a earlier, and a has since left it.
    const shelf = layout([standing('a', 0, 0), stack('stack-a', 0, 10, ['b'])]);
    const ids = toggleLie(shelf, 'book-a')!.map((i) => i.id);
    expect(new Set(ids).size).toBe(2);
  });

  test('null when the row has no 5-unit spot', () => {
    expect(toggleLie(layout([standing('a', 0, 0), standing('b', 0, 3)], [{ width: 6, clearance: 12 }]), 'book-a')).toBeNull();
  });

  test('stands a lone lying book back up at the same offset', () => {
    expect(toggleLie(layout([stack('stack-a', 0, 7, ['a'])]), 'stack-a')).toEqual([standing('a', 0, 7)]);
  });

  test.each([
    ['the face-out book', faceout('f', 0, 0), 'faceout-f'],
    ['a stack of 2', stack('s', 0, 0, ['x', 'y']), 's'],
    ['a capped stack', stack('s', 0, 0, ['x'], { decorationId: 'tea-cup' }), 's'],
    ['a decoration', decoration('d', 'bookend', 0, 0), 'd'],
  ])('null for %s', (_name, item, id) => {
    expect(toggleLie(layout([item]), id)).toBeNull();
  });
});

describe('placeDecoration', () => {
  test('first free spot, top row first', () => {
    const items = placeDecoration(layout([standing('a', 0, 0)], TWO_ROWS), 'bookend')!;
    expect(items[1]).toMatchObject({ kind: 'decoration', decorationId: 'bookend', row: 0, offset: 2 });
    expect(items[1].id).toMatch(/^decoration-/);
    expect(Object.keys(items[1])).not.toContain('variant');
  });

  test('null when nothing has room', () => {
    expect(placeDecoration(layout([], [{ width: 3, clearance: 12 }]), 'bookend')).toBeNull();
  });

  test('two copies get different ids', () => {
    const once = placeDecoration(layout([]), 'bookend')!;
    const twice = placeDecoration(layout(once), 'bookend')!;
    expect(twice[0].id).not.toBe(twice[1].id);
  });
});

describe('setLook', () => {
  test("a size that doesn't fit is refused", () => {
    const shelf = layout([decoration('d', 'tea-cup', 0, 0), standing('b', 0, 3)]);
    expect(setLook(shelf, 'd', { variant: 'l' })).toBeNull();
    expect(setLook(shelf, 'd', { variant: 's' })).toEqual([decoration('d', 'tea-cup', 0, 0, { variant: 's' }), standing('b', 0, 3)]);
  });

  test('a topper stays centered', () => {
    const shelf = layout([stack('s', 0, 10, ['x'], { decorationId: 'tea-cup' })]);
    const [next] = setLook(shelf, 's', { variant: 'l' })! as StackItem[];
    expect(next).toEqual(stack('s', 0, 10, ['x'], { decorationId: 'tea-cup', variant: 'l' }));
    expect(footprintOf(next, books)?.width).toBe(7);
  });

  test('mirroring always works; growing past the clearance does not', () => {
    const shelf = layout([stack('s', 0, 0, ['k1', 'k2', 'k3'], { decorationId: 'tea-cup' })]);
    expect(setLook(shelf, 's', { mirrored: true })).toEqual([
      stack('s', 0, 0, ['k1', 'k2', 'k3'], { decorationId: 'tea-cup', mirrored: true }),
    ]);
    expect(setLook(shelf, 's', { variant: 'l' })).toBeNull();
  });

  test('medium and not mirrored are left out of the saved item', () => {
    const shelf = layout([decoration('d', 'tea-cup', 0, 0, { variant: 'l', mirrored: true })]);
    const [next] = setLook(shelf, 'd', { variant: 'm', mirrored: false })!;
    expect(Object.keys(next)).not.toContain('variant');
    expect(Object.keys(next)).not.toContain('mirrored');
  });
});

describe('removeDecoration', () => {
  test('a floor copy goes, and only that one', () => {
    const shelf = layout([decoration('d1', 'bookend', 0, 0), decoration('d2', 'bookend', 0, 10)]);
    expect(removeDecoration(shelf, 'd1')).toEqual([decoration('d2', 'bookend', 0, 10)]);
  });

  test("a stack's topper goes and the stack stays", () => {
    const shelf = layout([stack('s', 0, 0, ['x'], { decorationId: 'tea-cup' })]);
    const [next] = removeDecoration(shelf, 's');
    expect(next).toEqual(stack('s', 0, 0, ['x']));
    expect(Object.keys(next)).not.toContain('topper');
  });
});

describe('stacksTaking', () => {
  test('a dragged decoration lights up only the stacks it would fit on', () => {
    const items = [
      stack('s', 0, 0, ['a']),
      stack('full', 0, 8, ['k1', 'k2', 'k3', 'k4']),
      stack('capped', 0, 16, ['b'], { decorationId: 'tea-cup' }),
      decoration('d', 'bookend', 0, 24),
    ];
    expect(stacksTaking(layout(items), whole('d'))).toEqual([{ row: 0, offset: 0, width: 7, height: 2 }]);
  });

  test('a book lights up nothing', () => {
    expect(stacksTaking(layout([stack('s', 0, 0, ['a']), standing('b', 0, 10)]), whole('book-b'))).toEqual([]);
  });
});
