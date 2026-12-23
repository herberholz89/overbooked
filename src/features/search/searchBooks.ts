import type { BookCandidate } from '@/features/books/types';

import { googleBooksUrl, parseGoogleBooks } from './googleBooks';
import { openLibraryUrl, parseOpenLibrary } from './openLibrary';

export const SEARCH_UNAVAILABLE = "Search isn't working right now. Try again, or add the book by hand.";
export const SEARCH_OFFLINE = 'Search needs a connection. You can still add the book by hand.';

/** True when the browser knows it has no connection. Native has no navigator.onLine, so never there. */
export function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

type Deps = { fetch: typeof fetch; googleApiKey?: string };

/** The Google Books key from .env. Expo only inlines EXPO_PUBLIC_* values read by full name. */
export function googleBooksApiKey(): string | undefined {
  return process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY || undefined;
}

async function getJson(fetchFn: typeof fetch, url: string): Promise<unknown> {
  const response = await fetchFn(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/**
 * Searches Google Books, falling back to Open Library when Google fails (quota, bad key,
 * no connection) or finds nothing. Without a key Google refuses every request, so it's
 * skipped and only Open Library is asked. Throws SEARCH_UNAVAILABLE only when both fail.
 */
export async function searchBooks(query: string, deps: Deps): Promise<BookCandidate[]> {
  const q = query.trim();
  if (!q) return [];
  if (deps.googleApiKey) {
    try {
      const results = parseGoogleBooks(await getJson(deps.fetch, googleBooksUrl(q, deps.googleApiKey)));
      if (results.length > 0) return results;
    } catch {
      // Fall through to Open Library.
    }
  }
  try {
    return parseOpenLibrary(await getJson(deps.fetch, openLibraryUrl(q)));
  } catch {
    throw new Error(SEARCH_UNAVAILABLE);
  }
}
