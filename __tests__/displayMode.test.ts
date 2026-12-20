import { homeIndicatorHeight, isStandalone, statusBarHeight } from '@/lib/displayMode';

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

describe('statusBarHeight', () => {
  test('makes room for the clock in the installed iPhone app', () => {
    expect(statusBarHeight({ matchMedia: media(true), navigator: { standalone: true } })).toBe(62);
  });

  test.each([
    ['a browser tab', { matchMedia: media(false), navigator: { standalone: false } }],
    ['an installed app that is not on iOS', { matchMedia: media(true), navigator: {} }],
    ['native or server render', undefined],
  ])('is 0 in %s', (_where, win) => {
    expect(statusBarHeight(win)).toBe(0);
  });
});

describe('homeIndicatorHeight', () => {
  test('keeps the footer clear of the home indicator in the installed iPhone app', () => {
    expect(homeIndicatorHeight({ matchMedia: media(true), navigator: { standalone: true } })).toBe(34);
  });

  test.each([
    ['a browser tab', { matchMedia: media(false), navigator: { standalone: false } }],
    ['an installed app that is not on iOS', { matchMedia: media(true), navigator: {} }],
    ['native or server render', undefined],
  ])('is 0 in %s', (_where, win) => {
    expect(homeIndicatorHeight(win)).toBe(0);
  });
});
