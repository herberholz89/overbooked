# Milestone 6: Book detail — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tap any book (on the shelf, lying in a stack, face out, or in the Set aside list) to open its page. The cover turns to face you, and you can see its details, give it a custom name, change its format or finish date, finish the book you're reading, set it aside, pick a set-aside book back up, or remove a book.

**Architecture:** One new root-level route, `src/app/book/[id].tsx`, pushed over the footer screens, so back returns to wherever you came from. To reach it, the three providers that wrap the footer screens (`BooksProvider`, `ShelfYearProvider`, `RewardsProvider`) move up to the root layout, around the signed-in stack. Writes are new small functions in `bookStore.ts`, each one batch, started with `save()` and never awaited. The shelf needs no new layout code: `reconcileShelf` already works the shelf out from the books, so a book that changes year, status or is removed leaves its old spot (a stack closes up) and takes the first free gap where it now belongs.

**Tech Stack:** Expo SDK 58 (expo-router 58), TypeScript 6, Firebase JS SDK 13 (`deleteField` for clearing a custom name), `react-native-reanimated` 4.7 for the flip, `react-native-gesture-handler` 3.3 (the single-tap gesture `Draggable` already has), Jest + RNTL 14, `expo-router/testing-library`. **No new packages.**

**Spec:** `claude/technical-plan.md` (milestone 6; Currently reading and custom names; Notes, quotes and reviews: "tap a spine → flip to the cover → notes underneath"; Formats: "The format can be changed later from the book detail screen"; Yearly shelves: "Editing the finished date to a different year moves the book"), and `claude/specs/2026-12-14-currently-reading-and-custom-names-design.md` (Finishing, Set aside, Custom names).

**Execution:** proposed native, like milestones 3–5 (superpowers:executing-plans on a `milestone-6-book-detail` branch, then one review of the whole branch). Start only when the owner says go.

## Global Constraints
- $0 running cost: Firebase Spark only. Every change is one batch write; nothing is written while the page just opens.
- Tone: no dates beyond the finish date, no progress, nothing that nudges. Only `status == finished` books earn XP; a set-aside or reading book never does.
- Displayed title is `displayTitle(book)` (custom name, trimmed, else the original) everywhere. The original title shows in small type under a custom name on the book page only.
- Only one book may be `reading`. Starting one while another is reading always asks **"What about *[current book]*?"** (`SwapPrompt`: **I finished it** / **Set it aside** / **Cancel**).
- Finish dates are local `YYYY-MM-DD`, never in the future (`checkFinishDate`), default today; `year` is always `yearOf(finishedAt)`, written in the same update.
- Removing a book never takes back unlocked decorations (unlocks are only ever added).
- Firestore: never write `undefined`. Clearing a custom name deletes the field (`deleteField()`), it doesn't write `''`.
- Colors come from room tokens; `reward` only for XP and unlocks.
- No DOM APIs outside `*.web.tsx` files or `Platform.OS === 'web'` / `typeof window` guards.
- Commits: author `herberholz89 <66396436+herberholz89@users.noreply.github.com>`, no Claude attribution lines.
- Before a task is done: `npm test`, `npm run typecheck`, `npx expo lint`. Store tasks also run `npm run test:emulator`.

## Decisions this plan makes *(my calls: change any of them before work starts)*
- **The book page is its own page over the footer screens** (`/book/{id}`, header title `Book`, back arrow and iPhone swipe back), not a sheet on the shelf. There's room for the cover, details, edits and actions, and in Phase 2 the notes go underneath. The footer isn't shown on it.
- **The flip:** the cover starts edge-on (`rotateY` 90°, like the spine you tapped) and turns to face you over 350 ms, once, when the page opens. With Reduce Motion on (`useReducedMotion()`), it simply shows. It's one transform on a view, so it runs the same on web and native.
- **A single tap opens a book; a double-tap still lays it flat.** The tap waits for the double-tap to fail (about 250 ms), as milestone 5 expected. This holds for standing books, the face-out book and every book in a stack (each lying book opens itself). Taps work offline and on a shelf from a newer version: opening a book isn't arranging.
- **Edits save as you make them, with no Save button:** a format pill saves on tap; the finish date saves when it's a usable date different from the saved one (otherwise the `checkFinishDate` message shows and nothing is saved); the custom name saves when the field loses focus or on Return. A name that's blank, or the same as the original title, clears the custom name.
- **Page count isn't editable here.** The milestone lists finish date, format and custom name only.
- **The reading book's page also offers "Set it aside"**, not only **Finished it**. Without it, the only way to stop reading a book without finishing it is to start another or remove it. It asks nothing and says nothing more.
- **After Finished it, Pick it back up, Set it aside or Remove, the app goes to the shelf.** After Finished it, the shelf shows the finish year, so you see the book land; that's also where the reward banner shows. After Pick it back up, it shows this year (where the face-out book is). After Set it aside or Remove, it shows the year that was on screen.
- **Remove asks first**, on the page: `Remove {title}? This can't be undone.` with **Remove** / **Keep it** (the wording the Set aside list uses today).
- **The Set aside list becomes a list of books you tap**, each opening its page; its inline Pick it back up / Finished it / Remove buttons and the finish form move to the book page. It stays on the add-book screen only, and never prompts.
- **Opening a set-aside book from Add a book clears the search**, because leaving Add a book starts it fresh (2026-12-20). The list is shown on the empty search page, so there's usually nothing to lose. Accepted.
- **The book page is drawn on the wall** (light text, `wallShade` fields), like Decor and Profile.
- **A book that's gone** (removed on another device, or a stale link) shows `This book isn't on your shelves anymore.` and a **Back to the shelf** button, and writes nothing.

## Review Focus
1. **The book is removed or changed on another device while its page is open** → the page shows the "isn't on your shelves anymore" line, or the new details, without a crash or a write. *(Task 2: `a book that's gone says so`; `follows changes from elsewhere`.)*
2. **A second tap on an action before the books update** (Finished it, Remove, Pick it back up twice) → one write, one trip to the shelf. *(Task 4: `a second tap does nothing`.)*
3. **Moving a finished book's date to another year** → one update with both `finishedAt` and `year`; it leaves this year's shelf (a stack closes up) and stands in the first free gap on that year's shelf. *(Task 1 emulator: `changing the finish date changes the year`; Task 3: `a new date in 2025 saves it`; layout: existing `reconcile` stack tests.)*
4. **A custom name that's only spaces, or the same as the original** → the field is deleted, the original shows, and no `customTitle: ''` is saved. *(Task 1: `cleanCustomTitle`; Task 3: `clearing the name restores the original`.)*
5. **Picking a set-aside book back up while another book is reading** (including one started on another device since the page opened) → the swap prompt names the book reading now; Cancel changes nothing. *(Task 4: `picking up while another book is reading asks about it`.)*

---

## File structure
```
src/
  app/_layout.tsx                    # + providers around the signed-in stack; + book/[id] screen
  app/(tabs)/_layout.tsx             # providers move out
  app/book/[id].tsx                  # the book page (route only: loads the book, handles gone/loading)
  features/books/
    bookRules.ts                     # + cleanCustomTitle
    bookStore.ts                     # + updateBook, setAsideBook
    BookPage.tsx                     # details, edits, actions
    FlipCover.tsx                    # the cover turning to face you
    FinishForm.tsx                   # moved out of SetAsideList
    FormatOptions.tsx                # the format pills, shared with AddToShelf
    SetAsideList.tsx                 # rows that open the book page
  features/shelf/BookcaseView.tsx    # + onBookTap
  app/(tabs)/index.tsx               # passes onBookTap
```

---

### Task 1: Book edits in the store

**Files:**
- Modify: `src/features/books/bookRules.ts`, `src/features/books/bookStore.ts`
- Test: `__tests__/bookRules.test.ts`, `tests/emulator/bookStore.test.ts`

**Interfaces:**
- Produces (`bookRules.ts`):
  ```ts
  /** The custom name to save, or null to clear it: trimmed; blank or the same as the original is null. */
  export function cleanCustomTitle(name: string, originalTitle: string): string | null;
  ```
- Produces (`bookStore.ts`):
  ```ts
  export type BookEdit = { customTitle?: string | null; format?: BookFormat; finishedAt?: string };
  /** One update. customTitle null deletes the field; finishedAt also sets year. */
  export function updateBook(db: Firestore, uid: string, bookId: string, edit: BookEdit): Promise<void>;
  /** The reading book goes to Set aside. */
  export function setAsideBook(db: Firestore, uid: string, bookId: string): Promise<void>;
  ```
  `finishBook`, `pickBackUp` (with its optional `Swap`) and `removeBook` stay as they are.

- [ ] **Step 1: Write the failing tests:**
  - `bookRules.test.ts`, `cleanCustomTitle`: `('  Dune  ', 'Dune Messiah') → 'Dune'`; `('   ', 'Dune') → null`; `('Dune', 'Dune') → null`; `(' Dune ', 'Dune') → null`; `('', 'Dune') → null`.
  - `bookStore.test.ts` (emulator): `updateBook saves a custom name and clears it` (after `null` the doc has no `customTitle` key); `changing the finish date changes the year` (`'2025-06-01'` → `year: 2025`); `updateBook changes the format only` (other fields untouched); `setAsideBook sets the reading book aside` (`status: 'setAside'`, no `finishedAt`).
- [ ] **Step 2:** Run `npm test -- bookRules` and `npm run test:emulator`. Expected: FAIL.
- [ ] **Step 3:** Implement. `updateBook` builds the update from the keys present: `customTitle: null → deleteField()`, `finishedAt → { finishedAt, year: yearOf(finishedAt) }`.
- [ ] **Step 4:** Run both again, then `npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** Commit: `save custom names, formats and finish dates`.

---

### Task 2: The book page and its flip

**Files:**
- Create: `src/app/book/[id].tsx`, `src/features/books/BookPage.tsx`, `src/features/books/FlipCover.tsx`
- Modify: `src/app/_layout.tsx`, `src/app/(tabs)/_layout.tsx`
- Test: `__tests__/bookPage.test.tsx` (new), `__tests__/authGate.test.tsx`, `__tests__/footer.test.tsx`

**Interfaces:**
- Root layout: when signed in, `BooksProvider > ShelfYearProvider > RewardsProvider` wrap the `Stack` (moved from `(tabs)/_layout.tsx`, order kept). Add `<Stack.Screen name="book/[id]" options={{ headerShown: true, title: 'Book', headerBackTitle: 'Back', ...wallHeader, ...webHeaderGap, contentStyle: { backgroundColor: tokens.wall } }} />` inside the signed-in `Stack.Protected`.
- `src/app/book/[id].tsx`: reads `id` with `useLocalSearchParams`, finds it in `useBooks().books`. While `loading`: `Loading…`. Not found: `This book isn't on your shelves anymore.` and **Back to the shelf** (`router.dismissTo('/')`). Otherwise `<BookPage book={book} />`.
- `FlipCover({ book, width, height, tokens })`: `BookCover` with the `GeneratedCover` fallback (spine color from `spineColor(book.id, …)`), inside an `Animated.View` with `transform: [{ perspective: 800 }, { rotateY }]`, from `90deg` to `0deg` over `FLIP_MS = 350` (`withTiming`, ease out) on mount; `0deg` from the start when `useReducedMotion()`. `testID="flip-cover"`, hidden from screen readers (the title says it).
- `BookPage({ book })` (this task: the read-only part): cover 160 × 240; `displayTitle(book)` in serif 26; when `customTitle` is set, `Originally {title}` in small muted type; authors; `{pageCount} pages` when known; status line: `Finished {d MMMM yyyy, e.g. 3 December 2026}` / `Reading now` / `Set aside`. Format the date from its `YYYY-MM-DD` parts with an English month list, not `new Date(finishedAt)`, which reads it as UTC and can show the day before. Tasks 3 and 4 add the edits and actions below it.

- [ ] **Step 1: Write the failing tests** in `bookPage.test.tsx` (`renderRouter` with the real root layout, books mocked as in `addFlow.test.tsx`, starting at `/book/{id}`):
  - `shows a finished book`: title, authors, `412 pages`, `Finished 3 December 2026`.
  - `shows the original title under a custom name`: `customTitle: 'Dune'`, `title: 'Dune (Deluxe Edition)'` → both, the original as `Originally Dune (Deluxe Edition)`.
  - `a book that's gone says so`: unknown id → the line, and **Back to the shelf** goes to `/`.
  - `follows changes from elsewhere`: the subscription reports the book renamed → the new title shows; reports it removed → the gone line.
  - `the cover turns to face the reader`: right after render `flip-cover` has `rotateY: '90deg'`; after `jest.advanceTimersByTime(350)` it has `'0deg'` (Reanimated's `toHaveAnimatedStyle`).
  - `with Reduce Motion the cover just shows`: `useReducedMotion` mocked to true → `'0deg'` straight away.
  - `authGate.test.tsx` / `footer.test.tsx`: still pass with the providers moved (signed out: no book subscription is started).
- [ ] **Step 2:** Run `npm test -- bookPage authGate footer`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS. Open `/book/{id}` in the browser pane (emulators running) and check the flip and the back arrow.
- [ ] **Step 5:** Commit: `add the book page, with the cover turning to face you`.

---

### Task 3: Editing on the book page

**Files:**
- Create: `src/features/books/FormatOptions.tsx`
- Modify: `src/features/books/BookPage.tsx`, `src/features/books/AddToShelf.tsx`
- Test: `__tests__/bookPage.test.tsx`, `__tests__/addToShelf.test.tsx` (still passes)

**Interfaces:**
- Consumes: `updateBook`, `cleanCustomTitle` (Task 1), `checkFinishDate`, `localToday`, `DateField`, `Field` (`tone="wall"`).
- Adds to `BookPage`, under the status line:
  - **Custom name** field (`Field`, label `Custom name`, placeholder the original title, `maxLength={120}`, `returnKeyType="done"`). On blur or submit: `next = cleanCustomTitle(text, book.title)`; saves `{ customTitle: next }` only if `next !== (book.customTitle ?? null)`. A small **Use the original title** text button shows while a custom name is saved, and saves `{ customTitle: null }`.
  - **Format**: the three pills (Print / Ebook / Audiobook) from `AddToShelf`; move `Option` and `FORMATS` into `FormatOptions({ value, onChange, tone?: 'wall' })` and use it in both, with wall colors here. A tap on another format saves `{ format }`.
  - **Finished on** (finished books only): `DateField` with `max` today; on change, `checkFinishDate` → message under the field, or save `{ finishedAt }` if it differs from the saved one.

- [ ] **Step 1: Write the failing tests:**
  - `a custom name saves when you leave the field`: type `Dune` then blur → `updateBook(db, 'alice', id, { customTitle: 'Dune' })` once.
  - `clearing the name restores the original`: a saved custom name, field emptied, blur → `{ customTitle: null }`; **Use the original title** does the same.
  - `an unchanged name saves nothing`: focus and blur with no change → no call.
  - `a format tap saves it`: **Audiobook** → `{ format: 'audiobook' }`; tapping the selected one saves nothing.
  - `a new date in 2025 saves it`: `2025-06-01` → `{ finishedAt: '2025-06-01' }`.
  - `a date that hasn't happened yet isn't saved`: `2026-12-25` (today 2026-12-21) → the message, no call.
  - `no finish date on a reading or set-aside book`.
- [ ] **Step 2:** Run `npm test -- bookPage`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** Commit: `edit a book's name, format and finish date`.

---

### Task 4: Finishing, setting aside, picking up and removing

**Files:**
- Create: `src/features/books/FinishForm.tsx` (moved out of `SetAsideList.tsx` unchanged, plus a `tone="wall"` look)
- Modify: `src/features/books/BookPage.tsx`
- Test: `__tests__/bookPage.test.tsx`

**Interfaces:**
- Consumes: `finishBook`, `setAsideBook`, `pickBackUp`, `removeBook`, `SwapPrompt`, `useShelfYear().pickYear`, `useBooks().readingBook`.
- Actions by status, at the bottom of `BookPage`:
  | Status | Actions |
  |---|---|
  | reading | **Finished it** (opens `FinishForm`, date today), **Set it aside**, **Remove** |
  | setAside | **Pick it back up**, **Finished it**, **Remove** |
  | finished | **Remove** |
- After each action, `leaveToShelf(year: number | null)`: `pickYear(year)` (null = this year), then `router.dismissTo('/')`. Finished it → the finish year (`null` if it's this year); Pick it back up → `null`; Set it aside / Remove → leave the year as it was (don't call `pickYear`).
- **Pick it back up** with another book reading shows `SwapPrompt` for `readingBook` in place of the actions; its answers call `pickBackUp(db, uid, id, swap)`, Cancel hides it.
- A `useRef` guard: once an action has saved, further taps do nothing.

- [ ] **Step 1: Write the failing tests:**
  - `finishing the reading book`: **Finished it**, date `2026-12-20`, **Save** → `finishBook(db, 'alice', id, '2026-12-20')`, then the shelf (`/`) shows.
  - `finishing on a past year's date shows that year's shelf`: `2025-12-30` → the year switcher shows 2025.
  - `setting the reading book aside` → `setAsideBook`, then `/`.
  - `picking a set-aside book back up` (nothing reading) → `pickBackUp(db, 'alice', id, undefined)`.
  - `picking up while another book is reading asks about it`: `What about Piranesi?`; **Set it aside** → `pickBackUp(..., { bookId: 'p1', action: 'setAside' })`; **Cancel** → no call, actions back.
  - `remove asks first`: **Remove** → `Remove Dune? This can't be undone.`; **Keep it** → no call; **Remove** → `removeBook`, then `/`.
  - `a second tap does nothing`: two quick **Remove** confirms → one `removeBook`.
  - `a finished book has only Remove`.
- [ ] **Step 2:** Run `npm test -- bookPage`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** Commit: `finish, set aside, pick up and remove from the book page`.

---

### Task 5: Ways in — the shelf and the Set aside list

**Files:**
- Modify: `src/features/shelf/BookcaseView.tsx`, `src/app/(tabs)/index.tsx`, `src/features/books/SetAsideList.tsx`, `src/app/(tabs)/add/index.tsx` (stops passing `readingBook`)
- Test: `__tests__/arrangeShelf.test.tsx`, `__tests__/setAsideList.test.tsx`, `__tests__/addScreen.test.tsx`

**Interfaces:**
- `BookcaseView` gains `onBookTap?: (bookId: string) => void`. In `handlers`, `onTap` is the decoration sheet for a decoration or topper (as today), else `onBookTap` for the pressed book: the item's `bookId` for `book` / `faceout`, the stack piece's `bookId` for a book in a stack. Taps don't depend on `canArrange`.
- Shelf screen passes `onBookTap={(id) => router.push(\`/book/${id}\`)}`.
- `SetAsideList({ books })`: heading **Set aside**, then one `Pressable` row per set-aside book (`accessibilityRole="button"`, label `{displayTitle}, set aside`) with title and authors, pushing `/book/{id}`. No actions inline; `readingBook` prop removed.

- [ ] **Step 1: Write the failing tests:**
  - `arrangeShelf.test.tsx`: `tapping a spine opens its page` (`fireGestureHandler` on `drag-{itemId}-tap` → path `/book/{bookId}`); `tapping a book in a stack opens that book` (the middle one of three); `tapping the face-out book opens it`; `a tap opens the page while offline` (shelf `fromCache: true`); `tapping a decoration still opens its sheet`; `a double-tap still lays a book flat and opens nothing`.
  - `setAsideList.test.tsx` (rewritten): `lists set-aside books only`; `tapping one opens its page`; `shows nothing when no book is set aside`.
  - `addScreen.test.tsx`: `back from a set-aside book shows Add a book`.
- [ ] **Step 2:** Run `npm test -- arrangeShelf setAsideList addScreen`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** Commit: `open a book's page from the shelf and the Set aside list`.

---

### Task 6: Simulator, review, deploy, phone check and docs

- [ ] **Step 1:** Run `npm run test:emulator`, then `npm run build:web && npm test -- exportedHtml hostingConfig`. Expected: PASS.
- [ ] **Step 2:** Whole-branch review (superpowers:requesting-code-review); fix what it confirms.
- [ ] **Step 3: Simulator** (iPhone 17, iOS 27.3), installed to the Home Screen from `http://localhost:8081` with the emulators running. Record results in "Milestone 6 results" below:
  1. Tap a standing spine, a lying book in a stack and the face-out book: each opens its page, and the cover turns to face you. A hold still drags, a double-tap still lays a book flat.
  2. Give a book a custom name: the spine shows it; **Use the original title** brings the original back.
  3. Change a format: the spine's format mark changes.
  4. Move a finished book in a stack to last year: the stack closes up, and the book stands on last year's shelf.
  5. Finish the reading book: the shelf shows its year with the book spine out, and the banner shows.
  6. Set a book aside from its page; open it from Add a book's Set aside list; pick it back up with another book reading (swap prompt).
  7. Remove a book: it's gone from the shelf; decorations stay unlocked.
  8. Swipe back from the left edge on the book page returns to the shelf; the header sits below the clock.
- [ ] **Step 4:** With the owner's go-ahead, run `npm run deploy`. Expected: a deploy to `overbooked-1924c` and the Hosting URL.
- [x] **Step 5 (manual, on the owner's iPhone):** items 1, 2, 5 and 8 above. Does the ~250 ms wait before a tap opens a book feel slow?
- [x] **Step 6:** Update `claude/technical-plan.md`: mark milestone 6 done; decisions log entries for this plan's Decisions that add to the spec (the book page is its own page; edits save as you make them; Set it aside on the reading book; back to the shelf after an action; the Set aside list opens book pages; providers at the root). Add this plan to the list in `CLAUDE.md`. Commit: `record milestone 6 results`.

---

## Milestone 6 results

### Simulator (iPhone 17, iOS 27.3), 2026-12-22
Run in Safari at `http://127.0.0.1:8082`, against the emulators, with a throwaway test account and four seeded books.
1. **Taps:** a tap on a standing spine, on the face-out book and on a set-aside book's row each opened that book's page. Holds and double-taps are unchanged (covered by tests).
2. **Custom name:** "Spice" for Dune showed on the spine and the cover, with "Originally Dune" under it; **Use the original title** brought "Dune" back on the spine.
3. **Format:** covered by tests; not changed in the simulator.
4. **Finish date:** the date popover changes the field on every pick, so the date now saves when the popover closes. Moving Dune from 3 December to 10 November saved once, on ✓. Moving a book to another year is covered by tests and `reconcileShelf`, not tried here.
5. **Finished it** on Piranesi (reading): back on the shelf, Piranesi spine out, and the banner showed "+150 XP · 3-book streak!".
6. **Set aside list:** Middlemarch opened from Add a book; **Pick it back up** (nothing else reading) went to the shelf with it face out. The swap prompt was checked in the browser pane and by tests.
7. **Remove:** covered by tests; not done here.
8. **Back:** the header arrow and a swipe from the left edge both return to the shelf; the header sits below the clock.

The flip is too quick to catch in screenshots, and the hidden browser pane runs it in one frame. It's on the phone checklist.

### Final review
An Opus reviewer read the whole branch (479ed89..28c0ddb): no Critical issues, two Important, both fixed in `eb6bcee` with tests that failed first:
- **Finish date saved on every change.** A date part-way through an edit, or one passed on the way to another, could land in another year and move the book off its spot (and out of its stack). It now saves when the field is left.
- **Shelf-year state outlived sign-out.** A decoration waiting to be placed could land on the next reader's shelf. The provider is now reset for each reader.

Deferred: a typed custom name is dropped if the page closes without the field losing focus; a blank stored custom name would break native (web is fine, and nothing writes one); the date error can stay after another device changes the date; an open finish form or remove confirm acts on a book even if another device changed it meanwhile; leaving to the shelf from over the footer screens has no automated test (checked live); two pre-existing hard-coded colours; the "gone" line can flash while the page closes after Remove.

### Deploy, 2026-12-22
The first deploy served 404 for `/book/<id>` loaded directly (a reload, or iOS reopening the installed app on a book page): the export only has `book/[id].html`. Hosting now rewrites `/book/*` to it (`firebase.json`, with a test); redeployed, `/book/abc` gives 200 and unknown paths still 404.

### Owner's iPhone, 2026-12-22
- **Taps, the flip, custom name, Finished it and swipe back** all work.
- **The wait before a tap opens a book felt a little slow** (not a dealbreaker). The real wait was about 500 ms, not the 250 ms planned: the gesture library waits up to 500 ms for a second tap by default. A double-tap's second tap now has to come within 250 ms, so a book opens about 290 ms after the finger lifts (measured in the browser pane). A double-tap still lays a book flat.
- **The shelf blinked after swiping back.** While a book's page was open, the hidden shelf measured 0 × 0 and dropped the bookcase, then drew it again from scratch on the way back. The shelf now keeps its last real size while it's hidden; in the browser pane nothing in the bookcase changes when a book page opens and closes.

Both fixes have tests that failed first (602 tests pass). Deployed; on a second look the tap opens a book sooner, a double-tap still lays it flat, and the shelf no longer blinks after swiping back. **Milestone 6 done.**
