import { createContext, useCallback, useContext, useMemo, useState, type PropsWithChildren } from 'react';

import { localToday, yearOf } from '@/features/books/bookRules';
import { useBooks } from '@/features/books/useBooks';

import { shelfYears } from './years';

/** A decoration asked for on Decor, and the year whose shelf its button named. */
type Placing = { decorationId: string; year: number };

type ShelfYearState = {
  /** The shelf on screen. Follows this year until another is picked. */
  year: number;
  /** null follows this year again, so an app left open over New Year moves to the new shelf. */
  pickYear: (year: number | null) => void;
  /** A decoration Decor asked to put on the shelf, waiting until that year's shelf is on screen and can be arranged. */
  placing: Placing | null;
  requestPlace: (decorationId: string, year: number) => void;
  donePlacing: () => void;
};

type Stored = Omit<ShelfYearState, 'year'> & { picked: number | null };

const ShelfYearContext = createContext<Stored | null>(null);

/** Which year's shelf is on screen, shared by Shelf and Decor (whose button names it). */
export function ShelfYearProvider({ children }: PropsWithChildren) {
  const [picked, setPicked] = useState<number | null>(null);
  const [placing, setPlacing] = useState<Placing | null>(null);
  const requestPlace = useCallback((decorationId: string, year: number) => setPlacing({ decorationId, year }), []);
  const donePlacing = useCallback(() => setPlacing(null), []);
  const value = useMemo(
    () => ({ picked, pickYear: setPicked, placing, requestPlace, donePlacing }),
    [picked, placing, requestPlace, donePlacing],
  );
  return <ShelfYearContext.Provider value={value}>{children}</ShelfYearContext.Provider>;
}

/**
 * The shelf year and placing request. The year is worked out on every render of the screen using it,
 * so a screen left open over New Year moves on when it next draws, and a year with no books left
 * falls back to this one.
 */
export function useShelfYear(): ShelfYearState {
  const stored = useContext(ShelfYearContext);
  const { books } = useBooks();
  if (!stored) throw new Error('useShelfYear needs a ShelfYearProvider');
  const { picked, ...rest } = stored;
  const currentYear = yearOf(localToday(new Date()));
  const year = picked !== null && shelfYears(books, currentYear).includes(picked) ? picked : currentYear;
  return { year, ...rest };
}
