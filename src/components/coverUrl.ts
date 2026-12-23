const GOOGLE_HOSTS = new Set(['books.google.com', 'books.googleusercontent.com']);
const GOOGLE_PATHS = new Set(['/books/content', '/books/publisher/content']);
const OPEN_LIBRARY = /^(https:\/\/covers\.openlibrary\.org\/b\/(?:id|isbn|olid)\/[^/]+)-[SML]\.jpg$/;
/** Open Library's medium picture is 180 px wide; anything bigger gets the large one. */
const OPEN_LIBRARY_MEDIUM = 180;

/**
 * The saved cover address, asking for a picture at least widthPx wide. Saved addresses are the
 * smallest picture each service offers (Google's is 128 px wide), so a big cover was blurry.
 * Other addresses come back unchanged.
 */
export function sizedCoverUrl(url: string, widthPx: number): string {
  const openLibrary = OPEN_LIBRARY.exec(url);
  if (openLibrary) return `${openLibrary[1]}-${widthPx <= OPEN_LIBRARY_MEDIUM ? 'M' : 'L'}.jpg`;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (!GOOGLE_HOSTS.has(parsed.hostname) || !GOOGLE_PATHS.has(parsed.pathname)) return url;
  parsed.searchParams.delete('zoom');
  parsed.searchParams.delete('edge'); // the page-curl effect
  // Rounded so the same few sizes are fetched and cached.
  parsed.searchParams.set('fife', `w${Math.ceil(widthPx / 100) * 100}`);
  return parsed.toString();
}
