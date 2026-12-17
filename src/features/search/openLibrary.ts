import type { BookCandidate } from '@/features/books/types';

type Doc = {
  key?: string;
  title?: string;
  author_name?: string[];
  isbn?: string[];
  number_of_pages_median?: number;
  cover_i?: number;
};

export function openLibraryUrl(query: string): string {
  return `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=20&fields=key,title,author_name,isbn,number_of_pages_median,cover_i`;
}

/** Turns an Open Library search response into candidates; optional fields are left out, never undefined. */
export function parseOpenLibrary(json: unknown): BookCandidate[] {
  const docs = (json as { docs?: Doc[] } | null)?.docs ?? [];
  return docs.flatMap((doc) => {
    if (!doc.title) return [];
    const candidate: BookCandidate = { title: doc.title, authors: doc.author_name ?? [], source: 'openlibrary' };
    if (doc.number_of_pages_median && doc.number_of_pages_median > 0) {
      candidate.pageCount = doc.number_of_pages_median;
    }
    const isbn13 = doc.isbn?.find((i) => /^\d{13}$/.test(i));
    if (isbn13) candidate.isbn13 = isbn13;
    if (doc.cover_i) candidate.coverUrl = `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`;
    if (doc.key) candidate.sourceId = doc.key;
    return [candidate];
  });
}
