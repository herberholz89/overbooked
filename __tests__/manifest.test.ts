import { readFileSync } from 'fs';
import { join } from 'path';

type Manifest = {
  name: string;
  short_name: string;
  display: string;
  start_url: string;
  theme_color: string;
  background_color: string;
  icons: { src: string; sizes: string; type: string }[];
};

test('manifest makes the app installable as Overbooked', () => {
  const m: Manifest = JSON.parse(readFileSync(join(__dirname, '../public/manifest.json'), 'utf8'));
  expect(m.name).toBe('Overbooked');
  expect(m.short_name).toBe('Overbooked');
  expect(m.display).toBe('standalone');
  expect(m.start_url).toBe('/');
  expect(m.icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
});

/** A PNG's width and height, from its IHDR chunk (bytes 16–23). */
function pngSize(path: string): string {
  const bytes = readFileSync(join(__dirname, '../public', path));
  return `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`;
}

test('every icon file exists at its stated size', () => {
  const m: Manifest = JSON.parse(readFileSync(join(__dirname, '../public/manifest.json'), 'utf8'));
  for (const icon of m.icons) {
    expect(pngSize(icon.src)).toBe(icon.sizes);
    expect(icon).toMatchObject({ purpose: 'any' });
  }
});

test('the apple-touch-icon is 180 × 180', () => {
  expect(pngSize('/icons/apple-touch-icon.png')).toBe('180x180');
});
