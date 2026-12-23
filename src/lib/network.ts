/** True when the browser knows it has no connection. Native has no navigator.onLine, so never there. */
export function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}
