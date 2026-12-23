import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

type AppJson = {
  expo: {
    android: { adaptiveIcon: { backgroundColor: string } };
    plugins: (string | [string, Record<string, unknown>])[];
  };
};

const app: AppJson = JSON.parse(readFileSync(join(__dirname, '../app.json'), 'utf8'));

test('the splash screen uses the evening-study wall color', () => {
  const splash = app.expo.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-splash-screen') as [
    string,
    { backgroundColor: string },
  ];
  expect(splash[1].backgroundColor).toBe('#1f3b3a');
});

test('the Android adaptive icon uses the evening-study wall color', () => {
  expect(app.expo.android.adaptiveIcon.backgroundColor).toBe('#1f3b3a');
});

/** Every image path app.json names, anywhere in it. */
function imagePaths(value: unknown): string[] {
  if (typeof value === 'string') return /\.(png|svg|icon)$/.test(value) || value.endsWith('.icon') ? [value] : [];
  if (Array.isArray(value)) return value.flatMap(imagePaths);
  if (value && typeof value === 'object') return Object.values(value).flatMap(imagePaths);
  return [];
}

test('no template art is left', () => {
  const paths = imagePaths(app.expo);
  expect(paths.length).toBeGreaterThan(0);
  for (const p of paths) {
    expect(p).not.toMatch(/expo\.icon|android-icon|splash-icon/);
    expect(existsSync(join(__dirname, '..', p))).toBe(true);
  }
});

test('the splash shows the mark at 96', () => {
  const splash = app.expo.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-splash-screen') as [
    string,
    { backgroundColor: string; image: string; imageWidth: number },
  ];
  expect(splash[1].image).toBe('./assets/images/splash-mark.png');
  expect(splash[1].imageWidth).toBe(96);
  expect(splash[1].backgroundColor).toBe('#1f3b3a');
});

// The web build draws the mark from public/ so the first page can show it before scripts run.
test('the mark served for the first page is the same drawing as the app\'s', () => {
  const read = (path: string) => readFileSync(join(__dirname, '..', path), 'utf8');
  expect(read('public/brand/mark.svg')).toBe(read('assets/brand/mark.svg'));
});
