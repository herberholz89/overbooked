import { isStandalone } from '@/lib/displayMode';

const media = (matches: boolean) => () => ({ matches });

test('true when the standalone display-mode media query matches', () => {
  expect(isStandalone({ matchMedia: media(true), navigator: {} })).toBe(true);
});

test('true when iOS reports navigator.standalone', () => {
  expect(isStandalone({ matchMedia: media(false), navigator: { standalone: true } })).toBe(true);
});

test('false in a normal browser tab', () => {
  expect(isStandalone({ matchMedia: media(false), navigator: { standalone: false } })).toBe(false);
});

test('false with no window (native or server render)', () => {
  expect(isStandalone(undefined)).toBe(false);
});
