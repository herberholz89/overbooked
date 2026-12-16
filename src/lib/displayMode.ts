type DisplayWindow = {
  matchMedia?: (query: string) => { matches: boolean };
  navigator?: { standalone?: boolean };
};

/** True when the app was opened from the home screen (installed PWA), not a browser tab. */
export function isStandalone(win?: DisplayWindow): boolean {
  if (!win) return false;
  if (win.matchMedia?.('(display-mode: standalone)').matches) return true;
  return win.navigator?.standalone === true;
}
