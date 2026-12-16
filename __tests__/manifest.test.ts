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
