# Milestone 2: Add Books — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A signed-in reader can find a book (search or by hand) and add it as **Finished** or **Reading now**. The app keeps at most one book reading, keeps set-aside books in a list off to the side, and keeps total XP and level on the profile in step with the finished books.

**Architecture:** Books live in `users/{uid}/books`, one doc per book with a `status` field (spec approach A). Pure helpers hold the rules (spine size, finished-only filter, XP, level, dates), so the shelf and rewards milestones reuse them. One store module does every Firestore write as a single batch. Screens never wait for the server, so adding a book works offline. Search calls Google Books from the browser with a referrer-restricted key and falls back to Open Library. There's no shelf yet (milestone 3): the home screen becomes a plain book list.

**Tech Stack:** Expo SDK 58 / Expo Router, TypeScript 6, Firebase JS SDK 13 (Firestore), Jest + jest-expo + React Native Testing Library 14 (async APIs), `@firebase/rules-unit-testing` 6 against the emulators.

**Spec:** `claude/technical-plan.md` (Adding books, Formats, Data model, XP and rewards, milestone 2) and `claude/specs/2026-12-14-currently-reading-and-custom-names-design.md` (Behavior, Data model changes, "Where it fits": milestone 2 gets the Finished / Reading now choice, the swap prompt, `status` + `customTitle` and the Set aside list).

**Execution:** to be chosen at handoff.

## Global Constraints
- $0 running cost: Firebase Spark only. No Cloud Functions; XP is calculated in the app.
- Tone (anti-goals): nothing nudges, reminds or makes an unfinished book feel overdue. The Set aside list appears only on the add-book screen and never prompts. No start dates, progress or reading time.
- Only `status == "finished"` books earn XP or count toward a streak, always through `finishedBooks()`.
- At most one book has `status == "reading"`.
- Displayed title = `customTitle ?? title` everywhere, through `displayTitle()`. This milestone stores `customTitle` but doesn't edit it (that's milestone 6).
- Spine: under 200 pages = `thin`; 200–499 or unknown = `normal`; 500+ = `thick`.
- XP: 100 per finished book, 150 if `pageCount >= 500`; +50 for every 3rd finished book in a calendar year: `floor(count / 3) * 50` per year. Same for every format.
- Level *(my call, from "level n needs 100·n XP")*: going from level n to n+1 costs `100·n` XP, so level L starts at `50·L·(L−1)` XP: 0 → 1, 100 → 2, 300 → 3, 600 → 4.
- Dates: `finishedAt` is a local calendar date string `YYYY-MM-DD` (no time, no time zone). `year = Number(finishedAt.slice(0, 4))`. "Today" means the device's local date.
- Formats: `print` | `ebook` | `audiobook`, default `print`.
- No DOM APIs outside `*.web.tsx` files or `Platform.OS === "web"` guards.
- Plain system styling. Theme tokens arrive in milestone 3; reuse `src/features/auth/formParts.tsx` (`Field`, `PrimaryButton`, `TextButton`, `formStyles`).
- Commits: author `herberholz89 <66396436+herberholz89@users.noreply.github.com>`, no Claude attribution lines.
- Before a task is done: `npm test`, `npm run typecheck`, `npx expo lint`; emulator tasks also `npm run test:emulator`. Typed routes regenerate only while `npx expo start` runs, so start it once after adding a route before typechecking.

## Review Focus
1. **Adding a book with no connection** (airplane mode on the phone) → the book shows in the list at once and the screen doesn't hang on a spinner. *(Task 8: `does not wait for the server before going back`.)*
2. **Google Books refuses** (429 quota, missing or wrong key, network error) or finds nothing → results come from Open Library with no error shown; only when both fail does the reader see a plain message. *(Task 4: fallback tests.)*
3. **Finish dates:** a future date, a non-date, and late evening on 31 December → a future date is refused in plain words, and the book lands on the year of the local date. *(Task 2: `localToday` and `checkFinishDate` tests.)*
4. **Starting a book while one is reading** → never two reading books. Cancel changes nothing; "I finished it" and "Set it aside" change exactly the old book. *(Task 5: one-reading emulator tests; Task 8: cancel test.)*
5. **Search results with missing fields** (no authors, no page count or `pageCount: 0`, an `http://` thumbnail, no ISBN-13, a title with a subtitle) → they still render and add cleanly: authors `[]`, spine `normal`, cover upgraded to `https://`, no `undefined` written to Firestore. *(Task 4: parser tests; Task 5: `writes no undefined fields`.)*

---

## File structure
```
src/
  features/books/
    types.ts              # Book, BookCandidate, BookFormat, BookStatus, Spine, Swap
    bookRules.ts          # displayTitle, spineFor, finishedBooks, localToday, checkFinishDate, yearOf
    xp.ts                 # bookXp, streakBonus, totalXp, levelFor
    bookStore.ts          # Firestore: subscribeBooks, addFinishedBook, addReadingBook, finishBook, pickBackUp, removeBook, syncProfileXp
    useBooks.ts           # { books, loading } for the signed-in reader, plus profile XP sync
    AddToShelf.tsx        # Finished / Reading now confirmation + swap prompt
    ManualEntryForm.tsx   # title, author, pages → BookCandidate
    SetAsideList.tsx      # set-aside books with Pick it back up / Finished it / Remove
  features/search/
    googleBooks.ts        # googleBooksUrl, parseGoogleBooks
    openLibrary.ts        # openLibraryUrl, parseOpenLibrary
    searchBooks.ts        # searchBooks with fallback
  components/
    DateField.tsx         # native/Jest: text input YYYY-MM-DD
    DateField.web.tsx     # web: <input type="date">
  app/
    index.tsx             # book list (replaces the milestone 1 check screen)
    add.tsx               # search, results, manual entry, Set aside list, confirmation
```

---

### Task 1: Milestone 1 leftovers

**Files:**
- Modify: `src/features/auth/authErrors.ts`, `src/app/sign-in.tsx`, `src/app/sign-up.tsx`, `package.json`, `app.json`
- Test: `__tests__/authErrors.test.ts`, `__tests__/signIn.test.tsx`, `__tests__/hostingConfig.test.ts`, `__tests__/appConfig.test.ts`

- [x] **Step 1: Write the failing tests:**
  - `authErrors.test.ts`: add rows `['auth/missing-password', 'Type your password.']` and `['auth/missing-email', 'Type your email address.']`.
  - `signIn.test.tsx`: `asks for both fields before calling Firebase`: press **Sign in** with both fields empty → text `Type your email and password.`, and `signIn` not called.
  - `hostingConfig.test.ts`: `the web build serves the app's not-found page as 404.html`: `scripts['build:web']` ends with `&& cp dist/+not-found.html dist/404.html`.
  - `appConfig.test.ts`: reads `app.json`. The splash plugin's `backgroundColor` and `android.adaptiveIcon.backgroundColor` are `#1f3b3a`.
- [x] **Step 2:** Run `npm test`. Expected: the new tests FAIL.
- [x] **Step 3:** Add the two codes to `mapAuthError`. In sign-in, if either field is blank after trimming, show `Type your email and password.` and return. Sign-up does the same with `Type your email and password.` after its name check. Append the `cp` to `build:web`. Set both colors in `app.json`.
- [x] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [x] **Step 5:** Commit: `tidy milestone 1 leftovers`.

---

### Task 2: Book types and rules

**Files:**
- Create: `src/features/books/types.ts`, `src/features/books/bookRules.ts`
- Test: `__tests__/bookRules.test.ts`

**Interfaces:**
- Produces (`types.ts`):
  ```ts
  export type BookFormat = 'print' | 'ebook' | 'audiobook';
  export type BookStatus = 'reading' | 'finished' | 'setAside';
  export type Spine = 'thin' | 'normal' | 'thick';
  export type BookSource = 'google' | 'openlibrary' | 'manual';
  export type BookCandidate = {
    title: string; authors: string[]; isbn13?: string; coverUrl?: string; pageCount?: number;
    source: BookSource; sourceId?: string;
  };
  export type Book = BookCandidate & {
    id: string; format: BookFormat; status: BookStatus; spine: Spine;
    customTitle?: string; finishedAt?: string; year?: number; addedAt: string; // ISO timestamp, for ordering
  };
  export type Swap =
    | { bookId: string; action: 'finish'; finishedAt: string }
    | { bookId: string; action: 'setAside' };
  ```
- Produces (`bookRules.ts`):
  - `displayTitle(book: Pick<Book, 'title' | 'customTitle'>): string`: trimmed `customTitle` if non-empty, else `title`.
  - `spineFor(pageCount?: number): Spine`
  - `finishedBooks(books: Book[], year?: number): Book[]`
  - `localToday(now: Date): string`: `YYYY-MM-DD` from the Date's *local* fields.
  - `yearOf(date: string): number`
  - `checkFinishDate(date: string, today: string): string | null`: `null` if OK; `That isn't a date. Use the format 2026-12-17.` for anything that isn't a real `YYYY-MM-DD` (including `2026-02-30`); `That date hasn't happened yet.` if `date > today`.

- [x] **Step 1: Write the failing tests** `bookRules.test.ts`:
  - `displayTitle`: `{ title: 'The Fellowship of the Ring', customTitle: 'Fellowship' }` → `Fellowship`; `customTitle: '   '` → original; no `customTitle` → original.
  - `spineFor` with `it.each`: `undefined → normal`, `0 → normal`, `199 → thin`, `200 → normal`, `499 → normal`, `500 → thick`.
  - `finishedBooks`: from one book each of `reading`, `setAside`, `finished` 2025 and `finished` 2026 → no year gives the two finished books; `2026` gives only that one.
  - `localToday`: `new Date(2026, 11, 31, 23, 30)` → `2026-12-31` (local fields, never `toISOString`); `new Date(2027, 0, 1, 0, 5)` → `2027-01-01`.
  - `checkFinishDate` with today `2026-12-17`: `2026-12-17 → null`, `2025-06-01 → null`, `2026-12-18 → "That date hasn't happened yet."`, `''`, `'17/12/2026'` and `'2026-02-30'` → the "isn't a date" message.
  - `yearOf('2025-12-31')` → `2025`.
- [x] **Step 2:** Run `npm test -- bookRules`. Expected: FAIL (module missing).
- [x] **Step 3:** Implement both files.
- [x] **Step 4:** Run `npm test -- bookRules`. Expected: PASS.
- [x] **Step 5:** Commit: `add book types and rules`.

---

### Task 3: XP and levels

**Files:**
- Create: `src/features/books/xp.ts`
- Test: `__tests__/xp.test.ts`

**Interfaces:**
- Consumes: `Book`, `finishedBooks` (Task 2).
- Produces: `bookXp(book: Pick<Book, 'pageCount'>): number`, `streakBonus(finishedInYear: number): number`, `totalXp(books: Book[]): number`, `levelFor(xp: number): number`.

- [x] **Step 1: Write the failing tests** `xp.test.ts` (a `book(overrides)` factory in the test builds finished books):
  - `bookXp`: 320 pages → 100; 500 → 150; no page count → 100.
  - `streakBonus` with `it.each`: `0 → 0, 2 → 0, 3 → 50, 5 → 50, 6 → 100, 9 → 150`.
  - `totalXp`: **spec example**: 7 normal finished books in 2026 → `800`.
  - `totalXp`: streaks count per year: 2 books in 2025 + 2 in 2026 → `400` (no bonus).
  - `totalXp`: reading and set-aside books add nothing: 3 finished + 1 reading + 1 set aside, same year → `350`.
  - `levelFor` with `it.each`: `0 → 1, 99 → 1, 100 → 2, 299 → 2, 300 → 3, 599 → 3, 600 → 4`.
- [x] **Step 2:** Run `npm test -- xp`. Expected: FAIL.
- [x] **Step 3:** Implement. `totalXp` groups `finishedBooks(books)` by `year`.
- [x] **Step 4:** Run `npm test -- xp`. Expected: PASS.
- [x] **Step 5:** Commit: `add XP and level rules`.

---

### Task 4: Book search with Open Library fallback

**Manual setup (once, by the owner):** in Google Cloud console, on the project behind Firebase `overbooked-1924c`, enable **Books API**. Then go to Credentials → Create API key. Restrict it to the Books API and to HTTP referrers `https://overbooked-1924c.web.app/*`, `https://overbooked-1924c.firebaseapp.com/*` and `http://localhost:8081/*`. Put it in `.env` as `EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY=` and add the empty key to `.env.example`. Without a key, Google answers 429 (its keyless daily quota is 0, checked 2026-12-17), and search falls back to Open Library.

**Files:**
- Create: `src/features/search/googleBooks.ts`, `src/features/search/openLibrary.ts`, `src/features/search/searchBooks.ts`
- Modify: `.env.example`
- Test: `__tests__/googleBooks.test.ts`, `__tests__/openLibrary.test.ts`, `__tests__/searchBooks.test.ts`

**Interfaces:**
- Consumes: `BookCandidate` (Task 2).
- Produces:
  - `googleBooksUrl(query: string, apiKey?: string): string`: `https://www.googleapis.com/books/v1/volumes?q=<encoded>&maxResults=20&printType=books` plus `&key=<key>` when given.
  - `parseGoogleBooks(json: unknown): BookCandidate[]`: from `items[].id` and `volumeInfo.{title, subtitle, authors, pageCount, industryIdentifiers, imageLinks.thumbnail}`.
  - `openLibraryUrl(query: string): string`: `https://openlibrary.org/search.json?q=<encoded>&limit=20&fields=key,title,author_name,isbn,number_of_pages_median,cover_i`.
  - `parseOpenLibrary(json: unknown): BookCandidate[]`: from `docs[]`; cover `https://covers.openlibrary.org/b/id/<cover_i>-M.jpg`; `sourceId` = `key`; `isbn13` = first 13-digit entry of `isbn`.
  - `searchBooks(query: string, deps: { fetch: typeof fetch; googleApiKey?: string }): Promise<BookCandidate[]>`: blank query → `[]` without fetching. Google first; on a network error, a non-2xx status or zero results, use Open Library. If Open Library also fails, throw `new Error(SEARCH_UNAVAILABLE)`, where `export const SEARCH_UNAVAILABLE = "Search isn't working right now. Try again, or add the book by hand."`
  - `googleBooksApiKey(): string | undefined` in `searchBooks.ts`: reads `process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY` by full name; empty → `undefined`.

- [x] **Step 1: Write the failing parser tests** (fixtures inline, trimmed to the fields used):
  - Google: `{ title: 'Dune', subtitle: 'Deluxe Edition', authors: ['Frank Herbert'], pageCount: 896, industryIdentifiers: [{type:'ISBN_10',…},{type:'ISBN_13', identifier:'9780593099322'}], imageLinks: { thumbnail: 'http://books.google.com/…' } }` → `{ title: 'Dune: Deluxe Edition', authors: ['Frank Herbert'], pageCount: 896, isbn13: '9780593099322', coverUrl: 'https://books.google.com/…', source: 'google', sourceId: <id> }`.
  - Google, sparse item (only `title`) → `authors: []`, no `pageCount`, `isbn13` or `coverUrl` keys. `pageCount: 0` → no `pageCount`.
  - Google: a body with no `items` (no matches) → `[]`; an item without a title is skipped.
  - Open Library: the `Dune` doc (`cover_i: 11481354`, `number_of_pages_median: 605`, `isbn: ['0425080021', '9781427202369']`, `key: '/works/OL893414W'`) → `isbn13: '9781427202369'`, `coverUrl: 'https://covers.openlibrary.org/b/id/11481354-M.jpg'`, `pageCount: 605`, `source: 'openlibrary'`.
  - URLs: `googleBooksUrl('dune herbert', 'k')` contains `q=dune%20herbert` and `&key=k`; without a key, no `key=`.
- [x] **Step 2: Write the failing `searchBooks` tests** with a `jest.fn()` fetch that returns `{ ok, status, json }` per URL:
  - `uses Google results when Google answers`: Open Library is never fetched.
  - `falls back to Open Library when Google is over quota (429)`.
  - `falls back when Google finds nothing`.
  - `falls back when Google can't be reached` (fetch rejects).
  - `says search is unavailable when both fail` → rejects with `SEARCH_UNAVAILABLE`.
  - `a blank query searches nothing` → `[]`, fetch not called.
- [x] **Step 3:** Run `npm test -- googleBooks openLibrary searchBooks`. Expected: FAIL.
- [x] **Step 4:** Implement the three modules.
- [x] **Step 5:** Run the same command. Expected: PASS.
- [x] **Step 6:** Commit: `add book search with Open Library fallback`.

---

### Task 5: Book store, XP sync and `useBooks`

**Files:**
- Create: `src/features/books/bookStore.ts`, `src/features/books/useBooks.ts`
- Test: `tests/emulator/bookStore.test.ts`, `__tests__/useBooks.test.tsx`

**Interfaces:**
- Consumes: Task 2 types and rules, `totalXp`/`levelFor` (Task 3), `db` (`@/lib/firebase`), `useAuth` (`@/features/auth/useAuth`).
- Produces (all in `bookStore.ts`; every function takes `db: Firestore, uid: string` first; each one is a single `writeBatch` commit, so the step is all-or-nothing and queues offline):
  - `subscribeBooks(db, uid, onBooks: (books: Book[]) => void): Unsubscribe`: `onSnapshot` on `users/{uid}/books`, sorted by `addedAt`.
  - `addFinishedBook(db, uid, candidate: BookCandidate, opts: { format: BookFormat; finishedAt: string; pageCount?: number }): Promise<void>`
  - `addReadingBook(db, uid, candidate: BookCandidate, opts: { format: BookFormat; pageCount?: number }, swap?: Swap): Promise<void>`
  - `finishBook(db, uid, bookId: string, finishedAt: string): Promise<void>`: sets `status: 'finished'`, `finishedAt`, `year`.
  - `pickBackUp(db, uid, bookId: string, swap?: Swap): Promise<void>`: sets `status: 'reading'`.
  - `removeBook(db, uid, bookId: string): Promise<void>`
  - `syncProfileXp(db, uid, books: Book[]): Promise<void>`: `setDoc(users/{uid}, { totalXp, level }, { merge: true })`.
  - New docs get `spine: spineFor(pageCount)`, `addedAt: new Date().toISOString()`, `status`, `format`; `pageCount` from `opts` overrides the candidate's. A `Swap` applies to the *current* book in the same batch: `finish` sets finished fields; `setAside` sets `status: 'setAside'`. No field is ever written as `undefined`: omit the key.
- Produces (`useBooks.ts`): `useBooks(): { books: Book[]; loading: boolean; readingBook: Book | null }`. It subscribes for `useAuth().user`. When `totalXp(books)`/`levelFor` change (an effect keyed on both numbers), it calls `void syncProfileXp(…)` without waiting.

- [x] **Step 1: Write the failing emulator tests** `bookStore.test.ts` (same setup as `tests/emulator/userProfile.test.ts`; read results with `getDocs`/`getDoc`):
  - `adds a finished book with spine, year and no undefined fields`: candidate without `isbn13`/`coverUrl`, 520 pages, finished `2025-12-31` → doc has `status: 'finished'`, `year: 2025`, `spine: 'thick'`, and `Object.values(doc)` contains no `undefined`.
  - `adds a reading book`: `status: 'reading'`, no `finishedAt`/`year`.
  - `finishing the current book while starting another leaves exactly one reading`: start A, then `addReadingBook(B, …, { bookId: A, action: 'finish', finishedAt: '2026-12-17' })` → A finished in 2026, B reading, one reading book in total.
  - `setting the current book aside while starting another`: A `setAside` with no `finishedAt`, B reading.
  - `picking a set-aside book back up can set the current one aside`: A reading, B set aside → `pickBackUp(B, { bookId: A, action: 'setAside' })` → B reading, A set aside.
  - `removes a book`.
  - `syncs XP and level to the profile without touching unlocks`: seed profile `{ displayName: 'A', totalXp: 0, level: 1, unlocks: ['plant-s'] }`, call `syncProfileXp` with 3 finished books in one year → profile `{ totalXp: 350, level: 3, unlocks: ['plant-s'], displayName: 'A' }`.
- [x] **Step 2:** Run `npm run test:emulator`. Expected: the new tests FAIL.
- [x] **Step 3:** Implement `bookStore.ts`.
- [x] **Step 4:** Run `npm run test:emulator`. Expected: PASS.
- [x] **Step 5: Write the failing hook test** `useBooks.test.tsx` (mock `@/lib/firebase`, `@/features/auth/useAuth` and `@/features/books/bookStore`; capture the `onBooks` callback):
  - `loading until the first snapshot, then the books`.
  - `readingBook is the book with status reading, or null`.
  - `syncs profile XP when the total changes, not on every snapshot`: emit 3 finished books → `syncProfileXp` called once; emit the same books again → still once; emit a 4th → twice.
- [x] **Step 6:** Run `npm test -- useBooks`. Expected: FAIL. Implement `useBooks.ts`. Run again. Expected: PASS.
- [x] **Step 7:** Commit: `add book store and XP sync`.

---

### Task 6: Home becomes the book list

**Files:**
- Modify: `src/app/index.tsx`, `src/app/_layout.tsx` (add `<Stack.Screen name="add" />` to the signed-in group), `__tests__/authGate.test.tsx` (add an `add` route stub)
- Test: `__tests__/home.test.tsx` (rewrite)

**Interfaces:**
- Consumes: `useBooks` (Task 5), `displayTitle`, `finishedBooks` (Task 2), `signOutUser`, `useAuth`.
- Produces: route `/` lists books; an **Add a book** button links to `/add`.

- [x] **Step 1: Write the failing tests** `home.test.tsx` (mock `useBooks`, `useAuth`, `authService`; render with `renderRouter({ index: HomeScreen, add: () => null })`):
  - `shows the reading-now book under "Reading now"`, by its `displayTitle` (give it a `customTitle` to prove it).
  - `groups finished books by year, newest year first`: books from 2025 and 2026 → headings `Finished in 2026` then `Finished in 2025`. Within a year, newest `finishedAt` first.
  - `never lists set-aside books`.
  - `shows an empty state with no books`: text `No books yet. Add one you've finished, or the one you're reading now.`
  - `"Add a book" goes to /add` → `expect(screen).toHavePathname('/add')`.
  - Keep: `Signed in as Alice`, the `Build …` line, and **Sign out** calling `signOutUser`. Drop the `Opened from …` line (its job was the milestone 1 phone check). Delete its tests; keep `displayMode.ts` and its tests for later use.
- [x] **Step 2:** Run `npm test -- home`. Expected: FAIL.
- [x] **Step 3:** Implement the list with a `ScrollView`. Each row: `displayTitle`, then authors joined with `, ` in smaller type. The footer holds the signed-in line, build line and Sign out.
- [x] **Step 4:** Run `npm test && npx expo start --web` once for typed routes, then `npm run typecheck && npx expo lint`. Expected: PASS.
- [x] **Step 5:** Commit: `list books on the home screen`.

---

### Task 7: Add screen: search, results and manual entry

**Files:**
- Create: `src/app/add.tsx`, `src/features/books/ManualEntryForm.tsx`
- Test: `__tests__/addScreen.test.tsx`, `__tests__/manualEntry.test.tsx`

**Interfaces:**
- Consumes: `searchBooks`, `SEARCH_UNAVAILABLE`, `googleBooksApiKey` (Task 4); `useBooks` (Task 5).
- Produces:
  - `ManualEntryForm({ onSubmit }: { onSubmit: (c: BookCandidate) => void })`: fields **Title** (required), **Author** (optional; split on commas, trimmed, empties dropped), **Pages** (optional whole number > 0). It produces `source: 'manual'`. Messages: `Add a title.` and `Pages should be a whole number, like 320.`
  - The add screen keeps `picked: BookCandidate | null` in state. While `picked` is set it renders `<AddToShelf>` (Task 8) in place of the search UI. Until Task 8 lands, render a placeholder `<Text>Adding {title}</Text>`, and have Task 8's test replace it.

- [x] **Step 1: Write the failing tests:**
  - `manualEntry.test.tsx`: `builds a candidate from the fields` (`Title: Piranesi`, `Author: Susanna Clarke`, `Pages: 272` → `{ title: 'Piranesi', authors: ['Susanna Clarke'], pageCount: 272, source: 'manual' }`); `title is required`; `pages must be a whole number` (`3.5`, `-2`, `abc`); `blank pages are fine` (no `pageCount` key).
  - `addScreen.test.tsx` (mock `searchBooks`; `useBooks` returns no books):
    - `searches when the reader submits`: type `dune`, press **Search** → `searchBooks` called with `'dune'`; results show title and authors.
    - `does not search on every keystroke`: typing alone doesn't call `searchBooks`.
    - `shows a plain message when search is unavailable`: rejects with `SEARCH_UNAVAILABLE` → that text shows, and **Enter it by hand** is still there.
    - `says so when nothing matches`: `[]` → `No matches. Try fewer words, or enter it by hand.`
    - `picking a result opens the confirmation`, and `Enter it by hand` shows `ManualEntryForm`.
- [x] **Step 2:** Run `npm test -- addScreen manualEntry`. Expected: FAIL.
- [x] **Step 3:** Implement. Search runs on the button and on the keyboard's submit. Show `Searching…` while waiting, and ignore results from an older search if a newer one started.
- [x] **Step 4:** Run the tests. Expected: PASS. Then run `npm run typecheck && npx expo lint`.
- [x] **Step 5:** Commit: `add search and manual entry screen`.

---

### Task 8: Add to shelf confirmation and swap prompt

**Files:**
- Create: `src/features/books/AddToShelf.tsx`, `src/components/DateField.tsx`, `src/components/DateField.web.tsx`
- Modify: `src/app/add.tsx` (render `AddToShelf` for `picked`)
- Test: `__tests__/addToShelf.test.tsx`, `__tests__/dateField.test.tsx`

**Interfaces:**
- Consumes: Task 2 rules, Task 5 store functions, `db`, `useAuth`, `localToday(new Date())`.
- Produces:
  - `DateField({ label, value, onChange, max }: { label: string; value: string; onChange: (v: string) => void; max: string })`. Native/Jest: a `Field` for `YYYY-MM-DD`. Web: `<input type="date" aria-label={label} max={max}>`, so iOS shows its date wheel.
  - `AddToShelf({ candidate, readingBook, onDone, onCancel }: { candidate: BookCandidate; readingBook: Book | null; onDone: () => void; onCancel: () => void })`

- [x] **Step 1: Write the failing tests** `addToShelf.test.tsx` (mock the store and `useAuth`; `jest.useFakeTimers().setSystemTime(new Date(2026, 11, 17, 21, 0))`):
  - `Finished: defaults to today and print, and adds the book`: press **Finished**, then **Add to shelf** → `addFinishedBook(db, 'alice', candidate, { format: 'print', finishedAt: '2026-12-17' })`, then `onDone`.
  - `Finished: refuses a future date`: date `2026-12-18` → `That date hasn't happened yet.`, store not called.
  - `Format can be changed`: choose **Audiobook** → `format: 'audiobook'`.
  - `Pages can be filled in when the result has none`: a candidate without `pageCount`; type `350` → `pageCount: 350` passed.
  - `Reading now with nothing reading adds it as reading`: `addReadingBook(…, { format: 'print' }, undefined)`.
  - `Reading now while another book is reading asks about it`: `readingBook` with title `Dune` → text `What about Dune?` with **I finished it**, **Set it aside**, **Cancel**.
  - `"I finished it" finishes the current book (date defaults to today) and starts the new one` → swap `{ bookId, action: 'finish', finishedAt: '2026-12-17' }`.
  - `"Set it aside" sets the current book aside and starts the new one` → swap `{ bookId, action: 'setAside' }`.
  - `Cancel changes nothing` → no store call, and the prompt closes back to the choice.
  - `does not wait for the server before going back`: store functions return a never-settling promise; `onDone` is still called.
  - `dateField.test.tsx`: the native field shows its value and calls `onChange` with typed text.
- [x] **Step 2:** Run `npm test -- addToShelf dateField`. Expected: FAIL.
- [x] **Step 3:** Implement. Store calls are started, not awaited: `void op.catch((e) => console.error('Saving the book failed', e))`, then `onDone()`. Firestore shows the new book through `subscribeBooks` at once, offline too. The add screen's `onDone` navigates back to `/`. The prompt titles the current book with `displayTitle`.
- [x] **Step 4:** Run the tests. Expected: PASS. Then `npm test && npm run typecheck && npx expo lint`.
- [x] **Step 5:** Manual check against the emulators (`firebase emulators:start --only auth,firestore` with `.env` `EXPO_PUBLIC_USE_EMULATORS=1`, and `npx expo start --web`). Add a finished book, then a reading book, then a second reading book choosing "Set it aside". The home list updates each time, and in the emulator UI `users/{uid}` shows `totalXp: 100`, `level: 2`.
- [x] **Step 6:** Commit: `add the add-to-shelf confirmation and swap prompt`.

---

### Task 9: Set aside list

**Files:**
- Create: `src/features/books/SetAsideList.tsx`
- Modify: `src/app/add.tsx` (show it under the search, only when non-empty)
- Test: `__tests__/setAsideList.test.tsx`

**Interfaces:**
- Consumes: `useBooks`, `pickBackUp`, `finishBook`, `removeBook` (Task 5), `DateField` (Task 8), `displayTitle`, `checkFinishDate`, `localToday`.
- Produces: `SetAsideList({ books, readingBook }: { books: Book[]; readingBook: Book | null })`. Until milestone 6 moves them to the book detail screen, the actions sit inline on each row.

- [x] **Step 1: Write the failing tests** `setAsideList.test.tsx` (mock the store; fake timers at 2026-12-17):
  - `lists only set-aside books, under "Set aside"`, by `displayTitle`.
  - `renders nothing when there are none`.
  - `Pick it back up with nothing reading` → `pickBackUp(db, uid, id, undefined)`.
  - `Pick it back up while another is reading asks first`: `What about Dune?` with the same three choices as Task 8. **Set it aside** → `pickBackUp(…, { bookId: dune.id, action: 'setAside' })`.
  - `Finished it asks for the date, defaulting to today` → `finishBook(db, uid, id, '2026-12-17')`; a future date is refused.
  - `Remove asks to confirm`: press **Remove** → `Remove Piranesi? This can't be undone.` with **Remove** and **Keep it**. Only the second **Remove** calls `removeBook`. (No `Alert.alert`: it does nothing on web.)
- [x] **Step 2:** Run `npm test -- setAsideList`. Expected: FAIL.
- [x] **Step 3:** Implement, reusing the swap prompt from Task 8. If `AddToShelf` holds it, extract it to `src/features/books/SwapPrompt.tsx` with props `{ current: Book; onFinish: (finishedAt: string) => void; onSetAside: () => void; onCancel: () => void }`. Use the same fire-and-forget pattern as Task 8.
- [x] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [x] **Step 5:** Commit: `add the set aside list`.

---

### Task 10: Deploy and phone check

- [x] **Step 1:** Run `npm run test:emulator`. Expected: PASS. Then run `npm run deploy`. Expected: a deploy to `overbooked-1924c` (the guard passes), and the Hosting URL printed.
- [x] **Step 2 (manual, on the iPhone home-screen app):** record pass/fail and the iOS version in a "Milestone 2 results" section at the bottom of this plan:
  1. Search finds a book with a cover; add it as **Finished** with today's date. It's listed under `Finished in 2026`.
  2. Add a book by hand with no pages as **Finished** with a date last year. It's listed under `Finished in 2025`.
  3. Add a book as **Reading now**. It shows under "Reading now".
  4. Add another as **Reading now** and choose **Set it aside**. The new one is reading, and the old one shows only in the Set aside list on the add screen.
  5. **Pick it back up** on the set-aside book and choose **I finished it**. Both books are right.
  6. With airplane mode on, add a book by hand. It shows at once. Turn airplane mode off and reopen the app: it's still there, and it's in Firestore.
  7. The date picker is the iOS wheel, and it won't pick a future date.
  8. In the Firebase console, `users/{uid}` has `totalXp` and `level` matching the finished books (100 each, 150 for 500+ pages, +50 per 3 in a year).
- [x] **Step 3:** Mark milestone 2 done in `claude/technical-plan.md` and add a decisions-log line for the level curve (level L starts at `50·L·(L−1)` XP). Commit: `record milestone 2 results`.

---

## Milestone 2 results
Checked 2026-12-17 on an iPhone 17 against https://overbooked-1924c.web.app, build 2026-12-18T00:37:59Z (iOS version not recorded).

| Step | Check | Result |
|---|---|---|
| 1 | Search finds a book with a cover; added as Finished today, listed under Finished in 2026 | Pass |
| 2 | Book added by hand, no pages, finished last year, listed under Finished in 2025 | Pass |
| 3 | Book added as Reading now shows under Reading now | Pass |
| 4 | Second Reading now book, Set it aside: new one reading, old one only in the Set aside list | Pass |
| 5 | Pick it back up, I finished it: both books right | Pass |
| 6 | Airplane mode: book added by hand shows at once, still there and in Firestore after reconnecting | Pass |
| 7 | Date picker is the iOS wheel and won't pick a future date | Pass |
| 8 | `users/{uid}` totalXp and level match the finished books | Pass |

Fixed during the phone check:
- The screens had no header, so the add screen had no way back. They now use the stack header with a back button.
- The page drew under the status bar while iOS 26 reported a top safe-area inset of 0, so titles sat under the clock. The status bar style is now `default`, with 12pt of extra space above the header on web to clear the blur iOS adds under the status bar. Changing the style needed the app removed and re-added to the Home Screen.
- Firebase Hosting ignored `**/node_modules/**`, which left out the images Expo exports to `dist/assets/node_modules/` (including the back arrow). The rule is gone.
