export type DisplayWindow = {
  matchMedia?: (query: string) => { matches: boolean };
  navigator?: { standalone?: boolean };
};

/** True when the app was opened from the home screen (installed PWA), not a browser tab. */
export function isStandalone(win?: DisplayWindow): boolean {
  if (!win) return false;
  if (win.matchMedia?.('(display-mode: standalone)').matches) return true;
  return win.navigator?.standalone === true;
}

/** The status bar on iPhones with a Dynamic Island. */
const IPHONE_STATUS_BAR = 62;

/**
 * Space to leave for the clock. The installed iPhone app draws behind it ("black-translucent" in
 * +html.tsx), but iOS 26 reports a top safe-area inset of 0 there, so the height is fixed.
 * Only iOS sets navigator.standalone.
 */
export function statusBarHeight(win?: DisplayWindow): number {
  return win?.navigator?.standalone === true ? IPHONE_STATUS_BAR : 0;
}

/** The home indicator strip on iPhones without a Home button. */
const IPHONE_HOME_INDICATOR = 34;

/**
 * Space to leave under the footer. As with the clock, the installed iPhone app reports a bottom
 * safe-area inset of 0, so without this the footer labels sit on the home indicator.
 */
export function homeIndicatorHeight(win?: DisplayWindow): number {
  return win?.navigator?.standalone === true ? IPHONE_HOME_INDICATOR : 0;
}
