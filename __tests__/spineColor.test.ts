import { bookColor, isColor, spineColor, spineLook } from '@/features/shelf/spineColor';
import { contrast } from '@/theme/contrast';
import { roomFor } from '@/theme/rooms';
import { SPINE_SWATCHES } from '@/theme/spineSwatches';

const { tokens } = roomFor();
const palette = tokens.spineColors;
const ids = Array.from({ length: 40 }, (_, i) => `book-${i + 1}`);

test('a book always gets the same color', () => {
  expect(spineColor('book-1', palette)).toBe(spineColor('book-1', palette));
});

test('colors come from the palette and spread across it', () => {
  const used = new Set(ids.map((id) => spineColor(id, palette)));
  for (const color of used) expect(palette).toContain(color);
  expect(used.size).toBeGreaterThanOrEqual(5);
});

test('a picked color replaces the original', () => {
  expect(bookColor({ id: 'book-1', customColor: '#e8c33a' }, palette)).toBe('#e8c33a');
});

test.each([undefined, '', 'red', '#fff', '#12345g', 7])('%p is not a color, so the original shows', (bad) => {
  expect(bookColor({ id: 'book-1', customColor: bad as string }, palette)).toBe(spineColor('book-1', palette));
});

test('untouched books keep cream titles and the usual gold', () => {
  for (const color of palette) {
    expect(spineLook({ id: 'x', customColor: color }, tokens)).toEqual({ color, text: tokens.spineText, band: tokens.spineBand });
  }
});

test('there are 24 different swatches, including every original color', () => {
  const colors = SPINE_SWATCHES.map((s) => s.color);
  expect(new Set(colors).size).toBe(24);
  expect(new Set(SPINE_SWATCHES.map((s) => s.name)).size).toBe(24);
  expect(colors).toEqual(expect.arrayContaining(palette));
  expect(colors.every(isColor)).toBe(true);
});

test('titles and lines show on every swatch and on any gray', () => {
  const grays = Array.from({ length: 256 }, (_, i) => `#${i.toString(16).padStart(2, '0').repeat(3)}`);
  for (const color of [...SPINE_SWATCHES.map((s) => s.color), ...grays]) {
    const look = spineLook({ id: 'x', customColor: color }, tokens);
    expect(contrast(color, look.text)).toBeGreaterThan(3.8);
    expect(contrast(color, look.band)).toBeGreaterThan(1.7);
  }
});
