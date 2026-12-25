export type BookFormat = 'print' | 'ebook' | 'audiobook';
export type BookStatus = 'reading' | 'finished' | 'setAside';
export type Spine = 'thin' | 'normal' | 'thick';
export type BookSource = 'google' | 'openlibrary' | 'manual';

/** A book found by search or typed in by hand, before it's added. */
export type BookCandidate = {
  title: string;
  authors: string[];
  isbn13?: string;
  coverUrl?: string;
  pageCount?: number;
  source: BookSource;
  sourceId?: string;
};

/** A book saved in users/{uid}/books. */
export type Book = BookCandidate & {
  id: string;
  format: BookFormat;
  status: BookStatus;
  spine: Spine;
  customTitle?: string;
  /** The spine color the reader picked, #rrggbb. Without one, the color comes from the id. */
  customColor?: string;
  /** Local calendar date YYYY-MM-DD; set only when finished. */
  finishedAt?: string;
  year?: number;
  /** ISO timestamp, for ordering. */
  addedAt: string;
};

/** What to do with the book being read when another one starts. */
export type Swap =
  | { bookId: string; action: 'finish'; finishedAt: string }
  | { bookId: string; action: 'setAside' };
