import type { BookCandidate } from '@/features/books/types';

type Volume = {
  id?: string;
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    pageCount?: number;
    industryIdentifiers?: { type?: string; identifier?: string }[];
    imageLinks?: { thumbnail?: string };
  };
};

export function googleBooksUrl(query: string, apiKey?: string): string {
  const base = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=20&printType=books`;
  return apiKey ? `${base}&key=${encodeURIComponent(apiKey)}` : base;
}

/** Turns a volumes search response into candidates; optional fields are left out, never undefined. */
export function parseGoogleBooks(json: unknown): BookCandidate[] {
  const items = (json as { items?: Volume[] } | null)?.items ?? [];
  return items.flatMap((item) => {
    const info = item.volumeInfo ?? {};
    if (!info.title) return [];
    const candidate: BookCandidate = {
      title: info.subtitle ? `${info.title}: ${info.subtitle}` : info.title,
      authors: info.authors ?? [],
      source: 'google',
    };
    if (info.pageCount && info.pageCount > 0) candidate.pageCount = info.pageCount;
    const isbn13 = info.industryIdentifiers?.find((i) => i.type === 'ISBN_13')?.identifier;
    if (isbn13) candidate.isbn13 = isbn13;
    const thumb = info.imageLinks?.thumbnail;
    if (thumb) candidate.coverUrl = thumb.replace(/^http:\/\//, 'https://');
    if (item.id) candidate.sourceId = item.id;
    return [candidate];
  });
}
