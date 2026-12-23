import type { DisplayWindow } from './displayMode';

/** Object URLs are kept this long, so the browser has time to read the file. */
const URL_LIFETIME_MS = 60_000;

/** Whether this device can save a file. Native can't yet. */
export function canSaveFiles(): boolean {
  return typeof document !== 'undefined';
}

/**
 * Hands the reader a JSON file. The installed iPhone app uses the share sheet (Save to Files),
 * because ordinary downloads do nothing there; everywhere else it's a normal download.
 * Call it straight from a tap: nothing may be waited for before the sheet, or Safari refuses it.
 */
export async function saveFile(name: string, text: string): Promise<'done' | 'cancelled'> {
  const file = new File([text], name, { type: 'application/json' });
  // Only iOS sets navigator.standalone, so an app installed on a computer still downloads.
  const iphoneApp = (window as unknown as DisplayWindow).navigator?.standalone === true;
  if (iphoneApp && navigator.canShare?.({ files: [file] })) {
    try {
      // Only the file: a title or text could be saved as a second item.
      await navigator.share({ files: [file] });
      return 'done';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
      throw e;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), URL_LIFETIME_MS);
  return 'done';
}
