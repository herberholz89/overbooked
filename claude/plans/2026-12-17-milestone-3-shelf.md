# Milestone 3: Shelf — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The home screen becomes a bookcase in the `evening-study` room. Each finished book stands spine out on its finish year's shelf, sized by page count and marked by format; the book being read stands face out on this year's shelf. A year switcher flips between shelves, and a book added to a past year shows up on that year's shelf.

**Architecture:** One pure function, `reconcileShelf`, turns a year's books and its saved items into the items to draw: it keeps every saved position that still fits, drops items whose book left the year (finished elsewhere, set aside, removed), and puts new books in the first free gap. The screen always draws the reconciled items, so it's right at once, offline too. `useShelf` saves them to `users/{uid}/shelves/{year}` only when both the books and the shelf have come from the server, so a half-loaded cache never overwrites a saved layout. Grid rules (`canPlace`, `firstFreeGap`) are pure and unit-tested; milestone 5's drag code reuses them. Colors come from room tokens; the bookcase is drawn with Views from its row specs (no image art yet).

**Tech Stack:** Expo SDK 58 / Expo Router, TypeScript 6, Firebase JS SDK 13 (Firestore), `expo-font` + `@expo-google-fonts/young-serif`, `expo-image`, Jest + jest-expo + React Native Testing Library 14 (async APIs), `@firebase/rules-unit-testing` 6 against the emulators.

**Spec:** `claude/technical-plan.md` (Shelf layout → Grid, Yearly shelves, Rooms, Data model, milestone 3) and `claude/specs/2026-12-14-currently-reading-and-custom-names-design.md` ("Reading now" placement, New year, "Where it fits": milestone 3 gets `faceout` rendering and automatic placement).

**Execution:** native — built in one session (superpowers:executing-plans), then one review of the whole branch. Chosen 2026-12-17; start only when the owner says go.

## Global Constraints
- $0 running cost: Firebase Spark only. No Cloud Functions, no Cloud Storage; covers load by URL.
- Tone: no nudges, counts of unread books, or anything that makes the reading book look overdue. Set-aside books never appear on the shelf.
- Only `finishedBooks(books, year)` decides which spines go on a year's shelf. Displayed title is always `displayTitle(book)`.
- Grid units *(from the technical plan)*: thickness thin = 1, normal = 2, thick = 3; standing height 9; face-out width 5 (the lying footprint), height 9; row clearance 12. Width and height units are the same size on screen.
- Placement: new items go standing in the **first free gap**: rows top to bottom, offsets left to right. Saved positions are never moved unless they no longer fit.
- The reading book is face out on **this** year's shelf only (`yearOf(localToday(new Date()))`). It never appears on a past year's shelf.
- Positions are grid coordinates (`row`, `offset`), never pixels.
- All colors come from room tokens (`src/theme/rooms.ts`). `reward` is `REWARD_GOLD` in every room and is not used on the shelf screen yet (it's for milestone 4).
- Fonts: Young Serif (`YoungSerif_400Regular`) for spines, generated covers, the year switcher and shelf headings; system font for everything else.
- No DOM APIs outside `*.web.tsx` files or `Platform.OS === "web"` guards.
- Firestore: never write `undefined` (omit the key). Writes are started, not awaited (`save()` pattern from `src/features/books/save.ts`).
- Commits: author `herberholz89 <66396436+herberholz89@users.noreply.github.com>`, no Claude attribution lines.
- Before a task is done: `npm test`, `npm run typecheck`, `npx expo lint`; emulator tasks also `npm run test:emulator`.

## Decisions this plan makes *(my calls — record them in the technical plan's decisions log in Task 8)*
- **Layout is reconciled, not written at add time.** Adding, finishing, setting aside, removing or (later) re-dating a book doesn't touch the shelf doc; `reconcileShelf` catches up. Books added in milestone 2 get placed the first time their shelf opens, in finish-date order.
- **Only write when synced.** The shelf doc is saved only when the books and shelf snapshots are both `fromCache: false`. Offline, the shelf still draws correctly; it saves once back online.
- **Full bookcase:** books that don't fit are listed as overflow under the case with **Add a shelf row**, which adds 1 to a new `extraRows` field on the shelf doc. Extra rows copy the case's last row. Nothing is ever dropped.
- **Item ids** are `book-<bookId>` and `faceout-<bookId>`, so reconciling is deterministic.
- **Bookcase `oak-classic`:** 4 rows, each 30 units wide with clearance 12. Drawn with Views (oak frame, dark back, shelf boards); image art can replace it later without changing the grid.
- **Spine color** comes from a hash of the book id into the room's `spineColors`, so renaming a book doesn't recolor it.
- **Format marks** are drawn with Views until there's art: audiobook = a small headphone arc, ebook = a small outlined tablet, print = none.
- **Year switcher range:** from the earliest year with a finished book (or this year, if earlier ones are empty) up to this year. It opens on this year.

## Review Focus
1. **A fresh device or slow network** (cache empty or stale when the app opens) → the saved layout is never overwritten by one built from partial data. *(Task 5: `does not save while either snapshot is from the cache`.)*
2. **A book's thickness changes** (page count edited later, or an old doc with a different spine) so it now overlaps its neighbor → it's moved to the first free gap; nothing overlaps. *(Task 3: `re-places a saved item that no longer fits`.)*
3. **New year with a book being read** → on 1 January the face-out book shows on the new year's shelf and not on last year's, and last year's spines don't move. *(Task 3: `drops a faceout from a past year`; Task 5: `places the reading book on this year only`.)*
4. **A full bookcase** (many short books, or a long year) → extra books are listed under the case, never lost, and **Add a shelf row** places them. *(Task 3: overflow test; Task 7: `add a shelf row`.)*
5. **Awkward books:** a 120-character title, no authors, no cover, or a cover URL that fails to load → the spine truncates its title, and the face-out book falls back to the generated cover. *(Task 6: `falls back to the generated cover when the image fails`, `long titles stay on one line`.)*

---

## File structure
```
src/
  theme/
    rooms.ts              # REWARD_GOLD, RoomTokens, ROOMS['evening-study'], DEFAULT_ROOM_ID, roomFor
    fonts.ts              # SERIF = 'YoungSerif_400Regular'
  features/shelf/
    types.ts              # RowSpec, Bookcase, ShelfItem, Shelf, Placed
    grid.ts               # STANDING_HEIGHT, FACEOUT_WIDTH, thicknessOf, canPlace, firstFreeGap
    bookcases.ts          # BOOKCASES['oak-classic'], DEFAULT_CASE_ID, rowsFor
    spineColor.ts         # spineColor
    reconcile.ts          # reconcileShelf
    years.ts              # shelfYears
    shelfStore.ts         # subscribeShelf, saveShelfItems, addShelfRow
    useShelf.ts           # reconciled items for one year + save-when-synced
    Spine.tsx             # standing book, spine out, with FormatMark
    FormatMark.tsx
    FaceOutBook.tsx       # cover (expo-image) or GeneratedCover
    GeneratedCover.tsx
    BookcaseView.tsx      # frame, rows, items
    YearSwitcher.tsx
  features/books/
    bookStore.ts          # subscribeBooks reports fromCache
    useBooks.ts           # + synced
  app/
    _layout.tsx           # load Young Serif; home header in room colors
    index.tsx             # the shelf (replaces the milestone 2 list)
```

---

### Task 1: Grid rules

**Files:**
- Create: `src/features/shelf/types.ts`, `src/features/shelf/grid.ts`
- Test: `__tests__/grid.test.ts`

**Interfaces:**
- Consumes: `Spine` (`@/features/books/types`).
- Produces (`types.ts`):
  ```ts
  export type RowSpec = { width: number; clearance: number };
  export type Bookcase = { id: string; rows: RowSpec[] };
  export type ShelfItem =
    | { id: string; kind: 'book'; bookId: string; row: number; offset: number }
    | { id: string; kind: 'faceout'; bookId: string; row: number; offset: number };
  export type Shelf = { year: number; caseId: string; roomId: string; items: ShelfItem[]; extraRows?: number };
  /** An item's footprint on the grid. */
  export type Placed = { row: number; offset: number; width: number; height: number };
  ```
  (Milestone 5 adds `stack` and `decoration` to `ShelfItem`.)
- Produces (`grid.ts`):
  - `STANDING_HEIGHT = 9`, `FACEOUT_WIDTH = 5`
  - `thicknessOf(spine: Spine): 1 | 2 | 3`
  - `canPlace(placed: Placed[], rows: RowSpec[], candidate: Placed): boolean`: the row exists, `offset >= 0`, `offset + width <= row.width`, `height <= row.clearance`, and the span `[offset, offset + width)` overlaps nothing else in that row.
  - `firstFreeGap(placed: Placed[], rows: RowSpec[], width: number, height: number): { row: number; offset: number } | null`

- [x] **Step 1: Write the failing tests** `grid.test.ts` (rows `[{ width: 10, clearance: 12 }, { width: 10, clearance: 12 }]`):
  - `thicknessOf` with `it.each`: `thin → 1, normal → 2, thick → 3`.
  - `canPlace`: fits in an empty row; refused past the row's end (`offset 9, width 2`); refused at a negative offset; refused in a row that doesn't exist (`row 2`); refused when taller than the clearance (`height 13`); refused when overlapping by one unit; allowed exactly touching a neighbor (`[0,2)` then `[2,4)`).
  - `firstFreeGap`: empty case → `{ row: 0, offset: 0 }`; after items at `[0,2)` and `[4,6)` in row 0, width 2 → `{ row: 0, offset: 2 }`; width 3 → `{ row: 0, offset: 6 }`; row 0 full to 9 units, width 2 → `{ row: 1, offset: 0 }`; everything full → `null`.
- [x] **Step 2:** Run `npm test -- grid`. Expected: FAIL (module missing).
- [x] **Step 3:** Implement both files.
- [x] **Step 4:** Run `npm test -- grid`. Expected: PASS.
- [x] **Step 5:** Commit: `add shelf grid rules`.

---

### Task 2: Room tokens, bookcase and spine colors

**Files:**
- Create: `src/theme/rooms.ts`, `src/features/shelf/bookcases.ts`, `src/features/shelf/spineColor.ts`
- Test: `__tests__/rooms.test.ts`, `__tests__/bookcases.test.ts`, `__tests__/spineColor.test.ts`

**Interfaces:**
- Consumes: `RowSpec`, `Bookcase` (Task 1).
- Produces (`rooms.ts`):
  ```ts
  export const REWARD_GOLD = '#e0b44c';
  export type RoomTokens = {
    wall: string; wallShade: string; light: string; shadow: string;
    text: string; textMuted: string;
    caseWood: string; caseWoodDark: string; caseBack: string;
    spineText: string; spineColors: string[]; reward: string;
  };
  export type Room = { id: string; name: string; tokens: RoomTokens };
  export const DEFAULT_ROOM_ID = 'evening-study';
  export const ROOMS: Record<string, Room>;
  export function roomFor(roomId?: string): Room; // unknown or missing id → evening-study
  ```
  `evening-study` starting values (tune on the phone): wall `#1f3b3a`, wallShade `#16302f`, light `#f3d9a4`, shadow `#0c1a19`, text `#f4ede0`, textMuted `#c9bfae`, caseWood `#8a5a33`, caseWoodDark `#5e3b20`, caseBack `#2a1c12`, spineText `#f4ede0`, spineColors `['#7a2e2a', '#2f4f6f', '#4f6b3a', '#8c6a2f', '#5b3a5e', '#2e5e5a', '#6e4a2f', '#3f3f5c']`, reward `REWARD_GOLD`.
- Produces (`bookcases.ts`): `DEFAULT_CASE_ID = 'oak-classic'`; `BOOKCASES: Record<string, Bookcase>` with `oak-classic` = 4 × `{ width: 30, clearance: 12 }`; `rowsFor(caseId: string | undefined, extraRows = 0): RowSpec[]`: the case's rows (unknown id → `oak-classic`) plus `extraRows` copies of its last row.
- Produces (`spineColor.ts`): `spineColor(bookId: string, palette: string[]): string`: a string hash (e.g. FNV-1a) of the id, mod the palette length.

- [x] **Step 1: Write the failing tests:**
  - `rooms.test.ts`: `every room's reward is REWARD_GOLD`; `every token is a hex color` (`/^#[0-9a-f]{6}$/i`, including each `spineColors` entry); `roomFor('nope')` and `roomFor()` return `evening-study`.
  - `bookcases.test.ts`: `rowsFor('oak-classic')` has 4 rows of `{ width: 30, clearance: 12 }`; `rowsFor('oak-classic', 2)` has 6; `rowsFor('nope')` equals `rowsFor('oak-classic')`.
  - `spineColor.test.ts`: same id → same color; result is always in the palette; ids `book-1`…`book-40` use at least 5 of the 8 colors.
- [x] **Step 2:** Run `npm test -- rooms bookcases spineColor`. Expected: FAIL.
- [x] **Step 3:** Implement the three files.
- [x] **Step 4:** Run the same command. Expected: PASS.
- [x] **Step 5:** Commit: `add room tokens, the oak bookcase and spine colors`.

---

### Task 3: Reconcile a year's shelf

**Files:**
- Create: `src/features/shelf/reconcile.ts`, `src/features/shelf/years.ts`
- Test: `__tests__/reconcile.test.ts`, `__tests__/shelfYears.test.ts`

**Interfaces:**
- Consumes: Task 1 (`canPlace`, `firstFreeGap`, `thicknessOf`, `STANDING_HEIGHT`, `FACEOUT_WIDTH`, types), `Book`.
- Produces:
  - `reconcileShelf(input: { items: ShelfItem[]; rows: RowSpec[]; finished: Book[]; reading: Book | null }): { items: ShelfItem[]; overflow: Book[] }`. `finished` is this year's finished books; `reading` is non-null only when the year is the current year.
  - `shelfYears(books: Book[], currentYear: number): number[]`: ascending, from `min(earliest finished year, currentYear)` to `currentYear`, every year in between included.
- Algorithm (the tests pin it):
  1. Walk the saved `items` in order. Keep a `book` item if its `bookId` is in `finished`, it's the first item for that book, and `canPlace` passes against the items kept so far (width from that book's current `spine`). Keep a `faceout` item under the same rules if its `bookId` is `reading?.id`. Everything else is dropped.
  2. Place each finished book with no kept item, in order of `finishedAt`, then `addedAt`, then `id`, at `firstFreeGap` (width `thicknessOf(spine)`, height `STANDING_HEIGHT`), as `{ id: 'book-' + id, kind: 'book', … }`.
  3. Then, if `reading` has no kept item, place it at `firstFreeGap` (width `FACEOUT_WIDTH`, height `STANDING_HEIGHT`) as `{ id: 'faceout-' + id, kind: 'faceout', … }`.
  4. A book with no gap goes in `overflow` (same order).
  5. Output order: kept items in their saved order, then new ones in placement order.

- [x] **Step 1: Write the failing tests** `reconcile.test.ts` (a `book(overrides)` factory like `__tests__/useBooks.test.tsx`; rows `rowsFor('oak-classic')` unless stated):
  - `places new books in finish-date order from the left`: three normal books finished 03-01, 01-15, 02-10 → offsets `0, 2, 4` in that date order (01-15 first).
  - `keeps saved positions`: a saved item at `{ row: 2, offset: 7 }` for a finished book stays exactly there.
  - `drops items whose book is no longer on this shelf`: saved items for a removed book, a set-aside book and a book now finished in another year are gone.
  - `fills the gap a dropped book left`: books at `[0,2)`, `[2,4)`, `[4,6)`; the middle one is removed and a new normal book added → the new one gets offset `2`.
  - `re-places a saved item that no longer fits`: saved `A` at offset 0 and `B` at offset 2; `A` is now `thick` (3 units) → `A` kept at 0, `B` (now overlapping) moves to the first free gap (offset 3), no overlaps.
  - `drops a duplicate item for the same book`.
  - `stands the reading book face out in the first free gap`: two normal books + reading → faceout at offset `4`, width 5 (next new book would go at offset 9).
  - `keeps the faceout where it was saved`, and `drops a faceout whose book isn't reading` (finished: the faceout goes, and its book gets a `book-` item instead).
  - `drops a faceout from a past year`: saved faceout, `reading: null` → no faceout item.
  - `lists books that don't fit as overflow`: rows `[{ width: 4, clearance: 12 }]`, three normal books → two placed, the third in `overflow`; with `rowsFor('oak-classic', 1)`-style extra room, all fit.
  - `skips a row that's too low for a standing book`: rows `[{ width: 30, clearance: 8 }, { width: 30, clearance: 12 }]` → first book in row 1.
  - `shelfYears.test.ts`: finished books in 2024 and 2026, current 2026 → `[2024, 2025, 2026]`; no books → `[2026]`; only reading/set-aside books → `[2026]`.
- [x] **Step 2:** Run `npm test -- reconcile shelfYears`. Expected: FAIL.
- [x] **Step 3:** Implement both modules.
- [x] **Step 4:** Run the same command. Expected: PASS.
- [x] **Step 5:** Commit: `reconcile a year's shelf with its books`.

---

### Task 4: Shelf store and book sync state

**Files:**
- Create: `src/features/shelf/shelfStore.ts`
- Modify: `src/features/books/bookStore.ts`, `src/features/books/useBooks.ts`, `__tests__/useBooks.test.tsx`
- Test: `tests/emulator/shelfStore.test.ts`, `__tests__/useBooks.test.tsx`

**Interfaces:**
- Consumes: Task 1 types, `DEFAULT_CASE_ID` (Task 2), `DEFAULT_ROOM_ID` (Task 2).
- Produces (`shelfStore.ts`; doc `users/{uid}/shelves/{year}` with the year as a string id):
  - `subscribeShelf(db, uid, year: number, onShelf: (shelf: Shelf | null, fromCache: boolean) => void): Unsubscribe`: `onSnapshot` with `{ includeMetadataChanges: true }`; a missing doc gives `null`. Missing `caseId`/`roomId` read as the defaults.
  - `saveShelfItems(db, uid, year: number, items: ShelfItem[], look: { caseId: string; roomId: string }): Promise<void>`: `setDoc(…, { year, ...look, items, updatedAt: serverTimestamp() }, { merge: true })`. The caller passes the shelf's current `caseId`/`roomId`, or `DEFAULT_CASE_ID`/`DEFAULT_ROOM_ID` when there's no doc yet.
  - `addShelfRow(db, uid, year: number): Promise<void>`: `setDoc(…, { extraRows: increment(1) }, { merge: true })`.
- Changes (`bookStore.ts`): `subscribeBooks(db, uid, onBooks: (books: Book[], fromCache: boolean) => void)` with `{ includeMetadataChanges: true }`, passing `snap.metadata.fromCache`.
- Changes (`useBooks.ts`): returns `{ books, loading, readingBook, synced }`; `synced` is true while the latest snapshot for the current reader has `fromCache === false`. *(Changed after review: it first stayed true, which could save a layout from a stale book list after reconnecting.)*

- [x] **Step 1: Write the failing emulator tests** `shelfStore.test.ts` (same setup as `tests/emulator/bookStore.test.ts`):
  - `saves items with the default case and room`: `saveShelfItems(…, 2026, [item], { caseId: 'oak-classic', roomId: 'evening-study' })` → doc has `year: 2026`, `caseId: 'oak-classic'`, `roomId: 'evening-study'`, the item, and an `updatedAt` timestamp; no `undefined` values.
  - `subscribeShelf reports null for a year with no shelf`, then the shelf after a save.
  - `addShelfRow adds one row each time and keeps the items`: two calls → `extraRows: 2`, items unchanged.
  - `another reader can't read or write this shelf` (rules: `assertFails` for user `bob`).
- [x] **Step 2:** Run `npm run test:emulator`. Expected: the new tests FAIL.
- [x] **Step 3:** Implement `shelfStore.ts` and the `subscribeBooks` change.
- [x] **Step 4:** Run `npm run test:emulator`. Expected: PASS.
- [x] **Step 5: Update and extend** `useBooks.test.tsx`: `emit(books, fromCache)`; existing tests emit with `false`. New: `synced is false until a snapshot comes from the server`: emit with `true` → `loading: false, synced: false`; emit again with `false` → `synced: true`.
- [x] **Step 6:** Run `npm test -- useBooks`, implement, run again. Expected: PASS. Then `npm test && npm run typecheck`.
- [x] **Step 7:** Commit: `add the shelf store and track when books are synced`.

---

### Task 5: `useShelf`

**Files:**
- Create: `src/features/shelf/useShelf.ts`
- Test: `__tests__/useShelf.test.tsx`

**Interfaces:**
- Consumes: `useBooks` (Task 4), `subscribeShelf`/`saveShelfItems` (Task 4), `reconcileShelf` (Task 3), `rowsFor` (Task 2), `roomFor` (Task 2), `finishedBooks`, `localToday`, `yearOf`, `save`, `db`, `useAuth`.
- Produces: `useShelf(year: number, booksState: BooksState): { loading: boolean; items: ShelfItem[]; overflow: Book[]; rows: RowSpec[]; room: Room; booksById: Map<string, Book> }`.
  - `loading` until both the books and this year's shelf have reported once (from cache is fine).
  - `items`/`overflow` from `reconcileShelf` with `finished = finishedBooks(books, year)` and `reading = year === yearOf(localToday(new Date())) ? readingBook : null`; `rows = rowsFor(shelf?.caseId, shelf?.extraRows)`; `room = roomFor(shelf?.roomId)`.
  - Saves with `save(saveShelfItems(…))` only when: both snapshots are from the server (`useBooks().synced` and the shelf's latest `fromCache === false`), the reconciled items differ from the saved ones (compare `JSON.stringify`), and either a shelf doc exists or there's at least one item. Resubscribes when `year` changes and ignores a previous year's shelf until the new one reports.

- [x] **Step 1: Write the failing tests** `useShelf.test.tsx` (mock `useBooks`, `useAuth`, `@/lib/firebase` and `shelfStore`; capture `onShelf`; fake timers at `new Date(2026, 11, 17, 21, 0)`):
  - `loading until the shelf reports`.
  - `places books without waiting for the server`: shelf `null` from cache, one finished 2026 book → one `book` item at `{ row: 0, offset: 0 }`, and `saveShelfItems` not called.
  - `does not save while either snapshot is from the cache`: books `synced: false` + shelf from server → no save; books synced + shelf from cache → no save.
  - `saves once both are synced and the layout changed`: both synced, shelf `null`, one book → `saveShelfItems(db, 'alice', 2026, items, { caseId: 'oak-classic', roomId: 'evening-study' })` once; emitting the saved shelf back → no second save.
  - `does not create a shelf doc for an empty year`: synced, shelf `null`, no books for 2025 → no save.
  - `places the reading book on this year only`: `useShelf(2026)` has a `faceout`; `useShelf(2025)` with a saved faceout for it does not, and saves the items without it.
  - `uses extra rows from the shelf doc`: `extraRows: 1` → `rows.length === 5`.
- [x] **Step 2:** Run `npm test -- useShelf`. Expected: FAIL.
- [x] **Step 3:** Implement.
- [x] **Step 4:** Run `npm test -- useShelf`. Expected: PASS.
- [x] **Step 5:** Commit: `add useShelf`.

---

### Task 6: Fonts, spines and face-out covers

**Files:**
- Create: `src/theme/fonts.ts`, `src/features/shelf/Spine.tsx`, `src/features/shelf/FormatMark.tsx`, `src/features/shelf/FaceOutBook.tsx`, `src/features/shelf/GeneratedCover.tsx`
- Modify: `src/app/_layout.tsx`, `package.json` (via `npx expo install @expo-google-fonts/young-serif`), `__tests__/authGate.test.tsx` if `useFonts` needs mocking
- Test: `__tests__/shelfPieces.test.tsx`, `__tests__/authGate.test.tsx`

**Interfaces:**
- Consumes: `Book`, `displayTitle`, `RoomTokens`, `spineColor`, `thicknessOf`, `STANDING_HEIGHT`, `FACEOUT_WIDTH`.
- Produces:
  - `fonts.ts`: `export const SERIF = 'YoungSerif_400Regular';`
  - `Spine({ book, unit, tokens }: { book: Book; unit: number; tokens: RoomTokens })`: a View `thicknessOf(book.spine) * unit` wide and `STANDING_HEIGHT * unit` tall, `backgroundColor: spineColor(book.id, tokens.spineColors)`; the title in `SERIF`, `tokens.spineText`, rotated −90° to read bottom to top, `numberOfLines={1}`; hidden (color only) when the spine is under 14pt wide. `accessibilityLabel`: `${displayTitle(book)}${authors ? ', by ' + authors.join(', ') : ''}`. `FormatMark` at the foot.
  - `FormatMark({ format, color, size }: { format: BookFormat; color: string; size: number })`: `null` for `print`; testIDs `format-mark-audiobook` / `format-mark-ebook`.
  - `GeneratedCover({ book, width, height, tokens })`: spine color background, title in `SERIF`, up to 4 lines, authors under it in the system font.
  - `FaceOutBook({ book, unit, tokens })`: `FACEOUT_WIDTH * unit` × `STANDING_HEIGHT * unit`. With `coverUrl`, an `expo-image` `Image` (`contentFit="cover"`); on its `onError`, or with no `coverUrl`, `GeneratedCover`. Same `accessibilityLabel` as a spine, prefixed `Reading now: `.
  - `_layout.tsx`: `useFonts({ YoungSerif_400Regular })`; keep showing the `auth-splash` View while fonts load, unless loading failed (then carry on with system fonts).

- [x] **Step 1:** Run `npx expo install @expo-google-fonts/young-serif`. Expected: it lands in `dependencies`.
- [x] **Step 2: Write the failing tests** `shelfPieces.test.tsx` (tokens from `roomFor()`):
  - `a spine is as wide as its thickness`: `unit 12` → thin 12, normal 24, thick 36 wide; 108 tall.
  - `a spine shows the displayed title`: a `customTitle` shows instead of `title`; label `Piranesi, by Susanna Clarke`.
  - `long titles stay on one line`: a 120-character title renders with `numberOfLines` 1.
  - `format marks`: audiobook and ebook show their testID; print shows neither.
  - `the face-out book shows its cover`: `coverUrl` set → an image with that source; label starts `Reading now: `.
  - `falls back to the generated cover when the image fails`: fire the image's `error` event → the title text shows.
  - `with no cover it shows the generated cover`.
  - `authGate.test.tsx`: `waits for the fonts`: with `useFonts` mocked to `[false, null]` the splash shows; with `[false, new Error()]` the app renders.
- [x] **Step 3:** Run `npm test -- shelfPieces authGate`. Expected: FAIL.
- [x] **Step 4:** Implement.
- [x] **Step 5:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [x] **Step 6:** Commit: `draw spines and face-out covers`.

---

### Task 7: The shelf screen

**Files:**
- Create: `src/features/shelf/BookcaseView.tsx`, `src/features/shelf/YearSwitcher.tsx`
- Modify: `src/app/index.tsx` (replace the list), `src/app/_layout.tsx` (home header in room colors)
- Test: `__tests__/home.test.tsx` (rewrite), `__tests__/yearSwitcher.test.tsx`

**Interfaces:**
- Consumes: `useShelf` (Task 5), `useBooks`, `shelfYears` (Task 3), `addShelfRow` (Task 4), Task 6 components, `roomFor`, `SERIF`, `localToday`, `yearOf`, `save`.
- Produces:
  - `YearSwitcher({ years, year, onChange, tokens })`: `‹ 2026 ›`. The arrows are buttons labelled `Previous year` / `Next year`, disabled at the ends of `years`; the year in `SERIF`.
  - `BookcaseView({ rows, items, booksById, tokens, width })`: `unit = Math.floor(width / (rows[0].width + 2))`, leaving one unit of oak frame on each side. One View per row, `clearance * unit` tall, `caseBack` background, a `caseWood` board under it; each item absolutely positioned at `left: offset * unit`, `bottom: 0`. `book` → `Spine`, `faceout` → `FaceOutBook`. The width is the window width (`useWindowDimensions`) minus 12pt padding each side, capped at 560.
  - Home (`/`): background `room.tokens.wall` (the `room` from `useShelf`); `YearSwitcher` (starts on this year); `BookcaseView`; under it, when `overflow.length > 0`, `No room for {n} more book(s) on this shelf.` and a button **Add a shelf row** → `save(addShelfRow(db, uid, year))`; **Add a book** button; the footer (signed in, build, sign out) in `textMuted`. Empty state, only when this year's shelf has no items and the reader has no books at all: `Your shelf is empty. Add a book you've finished, or the one you're reading now.`
  - `_layout.tsx`: the `index` screen's header uses `headerStyle: { backgroundColor: tokens.wall }`, `headerTintColor: tokens.text`, `headerTitleStyle: { fontFamily: SERIF }`.

- [x] **Step 1: Write the failing tests:**
  - `yearSwitcher.test.tsx`: shows `2026`; **Previous year** calls `onChange(2025)`; **Next year** is disabled on the last year; **Previous year** is disabled on the first.
  - `home.test.tsx` (mock `useShelf`, `useBooks`, `useAuth`, `authService`, `shelfStore`; `renderRouter({ index: HomeScreen, add: () => null })`; fake timers at 2026-12-17):
    - `draws each item on the shelf`: one `book` and one `faceout` item → labels `Piranesi, by Susanna Clarke` and `Reading now: Dune, by Frank Herbert`.
    - `opens on this year and switches years`: `useShelf` called with `2026`; press **Previous year** (books from 2025 exist) → called with `2025`.
    - `add a shelf row`: `overflow` of 2 books → `No room for 2 more books on this shelf.`; pressing **Add a shelf row** calls `addShelfRow(db, 'alice', 2026)`. Singular with 1: `No room for 1 more book on this shelf.`
    - `never shows set-aside books`: a set-aside book in `useBooks` but not in items → its title isn't on screen.
    - `shows the empty state for a new reader`.
    - `"Add a book" goes to /add`; keep `Signed in as Alice`, the `Build …` line and **Sign out**.
- [x] **Step 2:** Run `npm test -- home yearSwitcher`. Expected: FAIL.
- [x] **Step 3:** Implement.
- [x] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [x] **Step 5:** Manual check against the emulators (`firebase emulators:start --only auth,firestore`, `.env` `EXPO_PUBLIC_USE_EMULATORS=1`, `npx expo start --web`, narrow the window to 390pt): add a thin, a normal and a thick book finished this year, one finished last year, and one reading. This year shows three spines of different widths and a face-out cover; last year shows one spine; the emulator UI has `users/{uid}/shelves/2026` and `/2025` with matching items. Set the reading book aside: its faceout disappears and the doc updates.
- [x] **Step 6:** Commit: `show the shelf on the home screen`.

---

### Task 8: Deploy, phone check and docs

- [x] **Step 1:** Run `npm run test:emulator`. Expected: PASS. Then `npm run deploy`. Expected: a deploy to `overbooked-1924c` and the Hosting URL printed.
- [x] **Step 2 (manual, on the iPhone home-screen app):** record pass/fail and the iOS version in a "Milestone 3 results" section at the bottom of this plan:
  1. The milestone 2 books appear on their years' shelves in finish-date order, with no gaps between them.
  2. Spines are visibly thin / normal / thick, titles read bottom to top in Young Serif, and the audiobook and ebook marks show.
  3. The reading book stands face out with its cover; a book with no cover shows the generated cover.
  4. `‹ ›` flips between years; next is disabled on this year.
  5. Add a book finished last year: it appears at the end of last year's shelf.
  6. Start a new reading book and choose **I finished it**: the old one leaves the face-out spot and stands spine out on this year's shelf; the new one is face out.
  7. Airplane mode: add a book; it appears on the shelf at once. Reconnect and reopen: same layout, and `users/{uid}/shelves/{year}` in the Firebase console matches.
  8. Close and reopen the app twice: nothing moves.
  9. The shelf fits the screen width with no sideways scrolling and no page zoom.
- [x] **Step 3: Status bar (open decision).** Look at the light status-bar strip above the dark header with the current `default` style. Show the owner and let them pick:
  - **Keep `default`** (the light strip stays): nothing to change.
  - **Wall behind the clock:** set `apple-mobile-web-app-status-bar-style` to `black-translucent` in `src/app/+html.tsx` (and its `exportedHtml` test), replace the 12pt `WEB_STATUS_BAR_GAP` with a fixed top padding that clears the clock (start at 56pt), redeploy, remove and re-add the app to the Home Screen, and check every screen's header sits below the clock.
  Record the choice under the results.
- [x] **Step 4:** Update `claude/technical-plan.md`: mark milestone 3 done; add `extraRows?` to `users/{uid}/shelves/{year}` in the data model; move the status bar item from Open decisions into the decisions log; add decisions-log lines for: reconciled layout saved only when synced, overflow + **Add a shelf row** (`extraRows`), `oak-classic` 4 × 30 units, spine color from book id. Commit: `record milestone 3 results`.

---

## Milestone 3 results
Checked 2026-12-18. **Phone:** iPhone 17, iOS 27.2.1, against https://overbooked-1924c.web.app (last build 2026-12-19T02:50:54Z). **Simulator:** iPhone 17, iOS 27.3, installed to its Home Screen from the dev server, with test books in the emulators.

| Step | Check | Result | Where |
|---|---|---|---|
| 1 | Books in finish-date order, no gaps | Pass | Simulator |
| 2 | Thin / normal / thick spines, titles bottom to top, audiobook and ebook marks | Pass; thin spines are too narrow for a title and show none | Simulator |
| 3 | Reading book face out with its cover, or a generated one | Pass | Simulator; real cover also on the phone |
| 4 | `‹ ›` flips between years, next disabled on this year | Pass | Simulator |
| 5 | Book finished last year goes at the end of last year's shelf | Pass | Simulator |
| 6 | New reading book, **I finished it**: old one spine out, new one face out | Pass | Simulator |
| 7 | Book added offline shows at once, same layout after reconnecting and reopening | Pass | Phone in airplane mode; saved shelf compared in the simulator, with the database paused |
| 8 | Close and reopen twice: nothing moves | Pass | Simulator |
| 9 | Fits the width, no sideways scrolling, no page zoom | Pass after a fix: pinching zoomed the page | Simulator |

Status bar: the owner picked **wall behind the clock**. The green top on the add-book screen was confirmed on the phone.

Fixed during the check:
- The page stopped 62pt short of the screen in the installed app, and the area behind the clock turned blurry white on light screens. The page background is now the wall color everywhere and the app is `100lvh` tall.
- Page zoom is off on every element; setting it on `html` alone didn't reach the scrolling areas.
- The finish date showed in the browser's serif font.
- Search results and the "Adding …" screen now show covers, and the app title is gone from the shelf.

Left for later:
- Before milestone 5: don't save a shelf with item kinds the app doesn't know, or one that names a book that isn't loaded yet (in the technical plan under milestone 5).
- There's no earliest finish date, so a mistyped year like 0202 gives the year switcher about 1,800 empty years.
