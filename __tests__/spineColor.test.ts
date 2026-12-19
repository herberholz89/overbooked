import { spineColor } from '@/features/shelf/spineColor';
import { roomFor } from '@/theme/rooms';

const palette = roomFor().tokens.spineColors;
const ids = Array.from({ length: 40 }, (_, i) => `book-${i + 1}`);

test('a book always gets the same color', () => {
  expect(spineColor('book-1', palette)).toBe(spineColor('book-1', palette));
});

test('colors come from the palette and spread across it', () => {
  const used = new Set(ids.map((id) => spineColor(id, palette)));
  for (const color of used) expect(palette).toContain(color);
  expect(used.size).toBeGreaterThanOrEqual(5);
});
