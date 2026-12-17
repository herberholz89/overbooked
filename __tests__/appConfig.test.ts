import { readFileSync } from 'fs';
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
