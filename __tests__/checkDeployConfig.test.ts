import { checkDeployConfig, readEnvProjectId } from '../scripts/checkDeployConfig';

test('passes when .env and .firebaserc name the same real project', () => {
  expect(checkDeployConfig({ envProjectId: 'overbooked-1a2b', firebaseProject: 'overbooked-1a2b' })).toEqual([]);
});

test('refuses the demo project used for the emulators', () => {
  const errors = checkDeployConfig({ envProjectId: 'demo-overbooked', firebaseProject: 'demo-overbooked' });
  expect(errors.join('\n')).toMatch(/demo-overbooked/);
  expect(errors.length).toBeGreaterThan(0);
});

test('refuses when .env and .firebaserc disagree', () => {
  const errors = checkDeployConfig({ envProjectId: 'demo-overbooked', firebaseProject: 'overbooked-1a2b' });
  expect(errors.join('\n')).toMatch(/doesn't match/);
});

test('refuses when the project ID is missing', () => {
  expect(checkDeployConfig({ envProjectId: undefined, firebaseProject: 'overbooked-1a2b' })).not.toEqual([]);
});

test('reads the project ID from .env text, with the shell environment winning', () => {
  const text = '# comment\nEXPO_PUBLIC_FIREBASE_PROJECT_ID=overbooked-1a2b\nOTHER=1\n';
  expect(readEnvProjectId(text, {})).toBe('overbooked-1a2b');
  expect(readEnvProjectId(text, { EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'from-shell' })).toBe('from-shell');
  expect(readEnvProjectId('', {})).toBeUndefined();
});

test('accepts quoted values in .env, as dotenv does', () => {
  expect(readEnvProjectId('EXPO_PUBLIC_FIREBASE_PROJECT_ID="overbooked-1a2b"\n', {})).toBe('overbooked-1a2b');
  expect(readEnvProjectId("EXPO_PUBLIC_FIREBASE_PROJECT_ID='overbooked-1a2b'\n", {})).toBe('overbooked-1a2b');
});
