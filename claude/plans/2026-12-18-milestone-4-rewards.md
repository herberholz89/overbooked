# Milestone 4: Rewards and the footer — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finishing a book visibly earns something. The shelf shows the year's 3-book streak, the reader's level and roughly how many books are left to the next one; a short gold banner marks XP, streaks and unlocks; a Decor screen shows the decorations unlocked and what's next. A footer (Shelf, Add a book, Decor, Profile) ties the app together, the shelf fits one screen, and Back in adding a book goes one step at a time.

**Architecture:** The signed-in app moves into a `(tabs)` route group using Expo Router's `Tabs`, with a nested `Stack` for adding a book (search → confirmation → swap question). Each page stays mounted under the next, which is what keeps the search, scroll position and typed values. One `BooksProvider` above the tabs holds the single book subscription, since every footer screen stays mounted. Rewards are worked out from the books by pure functions; only `unlocks` is stored, and it only ever grows.

**Tech Stack:** Expo SDK 58 / Expo Router (`Tabs`, `Stack`), TypeScript 6, Firebase JS SDK 13, `expo-image` (SVG art), Jest + jest-expo + React Native Testing Library 14 (async APIs). **No new packages.**

**Spec:** `claude/technical-plan.md` (Navigation and screen layout, XP and rewards, Decoration copies, Rooms, Data model, milestone 4, and the "before adding new item kinds" note under milestone 5).

**Execution:** proposed native, like milestone 3 (superpowers:executing-plans on a `milestone-4-rewards` branch, then one review of the whole branch). Start only when the owner says go.

## Global Constraints
- $0 running cost: Firebase Spark only. No Cloud Functions, no Cloud Storage.
- Tone: no goals, targets, deadlines or reminders. Never say a streak is "at risk", "lost" or "behind". Set-aside books never count or appear in rewards.
- Only `finishedBooks()` counts toward XP and streaks. XP: 100 per book, 150 for 500+ pages, +50 for every 3rd finished book in a year. Going from level n−1 to n costs `min(100·n, 500)` XP, so level L starts at `50·L·(L+1) − 100` XP up to level 5 and `500·L − 1100` from there (decided 2026-12-19).
- `unlocks` is lifetime: nothing ever removes an id from it. Each unlocked decoration can be used any number of times.
- Colors come from room tokens. `tokens.reward` (`#e0b44c`) is used **only** for XP, streaks and unlocks, and decoration art never uses it.
- Fonts: Young Serif (`SERIF`) for screen headings and the year; system font for everything else.
- No DOM APIs outside `*.web.tsx` files or `Platform.OS === 'web'` / `typeof window` guards.
- Firestore: never write `undefined`. Writes are started, not awaited (`save()`).
- Commits: author `herberholz89 <66396436+herberholz89@users.noreply.github.com>`, no Claude attribution lines.
- Before a task is done: `npm test`, `npm run typecheck`, `npx expo lint`; Firestore tasks also `npm run test:emulator`.

## Decisions this plan makes *(my calls: change any of them before work starts)*
- **Decor is look-only in this milestone.** Placing decorations needs milestone 5's dragging, so the tray shows what's unlocked and says `You'll be able to arrange these on your shelves soon.` No decoration shelf items are written yet.
- **Fifteen decorations, one per level from 1 to 15** (list in Task 4; lineup and capped curve agreed with the owner 2026-12-19). At 12 normal books a year, level 5 takes 12 books, level 10 takes 34 and level 15 takes 55. Names and order are easy to change until this ships; after that an `id` is permanent, because it's stored in `unlocks`. Bookcase unlocks wait until there's a second bookcase.
- **Everyone starts with the bookend** (level 1, no books needed), so Decor is never empty. It's simply there: no banner announces it. It's a single piece and works alone: books that start at the left side of the shelf and end partway need just one, at their right end. For books standing in the middle, use two, one mirrored (milestone 5). Nothing ever requires or adds a second one.
- **The trailing plant's leaves are only drawn** (`hang`): they cross the 1-unit board and the 3 units of air above standing books, take no grid space and never catch taps. It stands on a shelf floor, not on a stack, where the leaves would cover the stack's titles. Milestone 5 draws the leaves in front of the row below, and cuts them short on the bottom row.
- **Art is flat SVG files** drawn by the implementer, bundled in `assets/decorations/` and shown with `expo-image`. They can be replaced by better art at the same size later.
- **"~N books to go"** counts normal 100 XP books finished this year, including any streak bonus they'd trigger.
- **The streak pips follow the year on screen;** level and XP are lifetime and stay the same on every shelf.
- **Celebration is one small banner** above the footer, gone after 6 seconds or a tap. It appears only for a change made on this device, never when books load or sync from elsewhere.
- **Tapping Add a book while already in it** returns to the search screen with the search kept. That's the standard footer behavior.
- **Milestone 5's two save guards ship now** (Task 7). They only protect layouts if the version people already have open contains them, so they must go out before any new item kinds.

## Checked in a prototype (2026-12-18, desktop browser, SDK 58)
- Footer taps keep the place in adding a book, and the header arrow then goes back one step to the results with search and scroll position kept.
- Browser back (the iPhone's swipe back) does the same from confirmation → results and swap → confirmation.
- **Use footer presses, not `router.navigate('/add')`, to return to a half-added book:** the latter pushes a second search page on top.
- After leaving for another footer screen and coming back, browser back goes to the Shelf rather than the results. The header arrow is still right. Accepted: Expo Router keeps one history entry per footer screen.
- Finishing with `router.dismissTo('/add')`, then `startFresh()`, then `router.navigate('/')`, in that order, lands on the shelf with a fresh add screen, and back still works for the next book.
- Opening `/add/confirm` directly (a reload) redirects to `/add`.
- `expo-symbols` downloads a ~1 MB icon font on web, so footer icons are small SVGs instead.

Not checked yet: the footer against the iPhone's home indicator, and the keyboard with the footer present (Tasks 2 and 8).

## Review Focus
1. **A book removed after an unlock** → level and XP drop, but the decoration stays in the tray, and re-earning the level doesn't announce it again. *(Task 4: `keeps a decoration after the level drops`; Task 5: `does not announce something already unlocked`.)*
2. **Opening the app, or reconnecting after reading on another device** → no banner for books that simply loaded. *(Task 5: `says nothing when books load or sync`.)*
3. **Reloading or swiping back into `/add/confirm` or `/add/swap` after the book was added** → the search screen, never a blank page or a second copy of the book. *(Task 3: `opening a later page with nothing picked goes to search`.)*
4. **A small phone, or a shelf with added rows** → footer and year switcher stay on screen, spines stay readable, and only the bookcase area scrolls. *(Task 6: `bookcaseUnit` cases and `added rows scroll inside the bookcase area`.)*
5. **Signing out and in as another reader** → no books, half-added book or banner left from the first. *(Task 1: `forgets the previous reader's books`; Task 2: `signing out clears a half-added book`.)*

---

## File structure
```
assets/
  footer/{shelf,add,decor,profile}.svg
  decorations/<id>.svg            # fifteen files
src/
  theme/headers.ts                # wallHeader, webHeaderGap (moved out of app/_layout.tsx)
  components/FooterIcon.tsx
  features/books/
    BooksProvider.tsx             # one subscription for every screen
    useBooks.ts                   # reads the provider
    bookStore.ts                  # subscribeBooks + hasPendingWrites; syncProfileXp + unlocks
    xp.ts                         # + levelProgress, booksToNextLevel, streakPips
    AddBookDraft.tsx              # what's being added, shared by the add pages
    AddToShelf.tsx                # confirmation only; swap moves to its own page
  features/profile/userProfile.ts # + subscribeUnlocks
  features/rewards/
    decorations.ts                # catalog, unlockedDecorations, nextDecoration
    rewardEarned.ts               # what one change to the books earned
    RewardsProvider.tsx           # unlocks + the current banner
    RewardBanner.tsx
    ShelfStatus.tsx               # pips, level, progress under the shelf
    DecorationArt.tsx
  features/shelf/
    bookcaseSize.ts               # bookcaseUnit
    BookcaseView.tsx              # takes unit instead of width
    useShelf.ts                   # + caseRowCount, save guards
  app/
    _layout.tsx                   # auth gate only
    (tabs)/_layout.tsx            # providers, footer, banner
    (tabs)/index.tsx              # shelf (moved from app/index.tsx)
    (tabs)/decor.tsx
    (tabs)/profile.tsx
    (tabs)/add/_layout.tsx        # stack + draft provider
    (tabs)/add/index.tsx          # search (moved from app/add.tsx)
    (tabs)/add/confirm.tsx
    (tabs)/add/swap.tsx
```

---

### Task 1: One shared book list

Every footer screen stays mounted, so today's `useBooks()` would subscribe and save XP once per screen.

**Files:**
- Create: `src/features/books/BooksProvider.tsx`
- Modify: `src/features/books/useBooks.ts`, `src/features/books/bookStore.ts`, `src/app/_layout.tsx`
- Test: `__tests__/useBooks.test.tsx`

**Interfaces:**
- Produces:
  - `BooksProvider({ children })`: holds the state and effects now in `useBooks`.
  - `useBooks(): BooksState`: reads the context; throws `useBooks needs a BooksProvider` without one. Same import path, so existing mocks keep working.
  - `BooksState` gains `localChange: boolean`: the latest snapshot includes a change made on this device that the server hasn't confirmed.
  - `subscribeBooks(db, uid, onBooks: (books, fromCache, localChange) => void)`, third value from `snap.metadata.hasPendingWrites`.
- In this task `BooksProvider` wraps the root `Stack` when signed in; Task 2 moves it to `(tabs)/_layout.tsx`.

- [ ] **Step 1: Write the failing tests** in `useBooks.test.tsx`: render every existing hook test with `{ wrapper: BooksProvider }`, let `emit(books, fromCache = false, localChange = false)` pass the third value, and add:
  - `two screens share one subscription`: two components calling `useBooks` under one provider → `subscribeBooks` called once, `syncProfileXp` called once.
  - `localChange follows the latest snapshot`: emit with `true` → `true`; emit with `false` → `false`.
  - `forgets the previous reader's books`: make the `useAuth` mock switchable; alice's books, then uid `bob` → `books: []`, `loading: true`, `localChange: false`.
- [ ] **Step 2:** Run `npm test -- useBooks`. Expected: FAIL (no `BooksProvider`).
- [ ] **Step 3:** Implement. Mock `BooksProvider`'s `bookStore` in `authGate.test.tsx` if the layout now needs it.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** Commit: `share one book list between screens`.

---

### Task 2: The footer and Profile

**Files:**
- Create: `src/app/(tabs)/_layout.tsx`, `src/app/(tabs)/decor.tsx`, `src/app/(tabs)/profile.tsx`, `src/app/(tabs)/add/_layout.tsx`, `src/components/FooterIcon.tsx`, `src/theme/headers.ts`, `src/features/books/AddBookDraft.tsx`, `assets/footer/*.svg`
- Move: `src/app/index.tsx` → `src/app/(tabs)/index.tsx`; `src/app/add.tsx` → `src/app/(tabs)/add/index.tsx`
- Modify: `src/app/_layout.tsx`
- Test: `__tests__/footer.test.tsx`, `__tests__/profile.test.tsx`, `__tests__/authGate.test.tsx`, `__tests__/home.test.tsx`, `__tests__/addScreen.test.tsx` (import paths)

**Interfaces:**
- Consumes: `BooksProvider` (Task 1).
- Produces:
  - `headers.ts`: `wallHeader` and `webHeaderGap` (the `headerStatusBarHeight: 12` screen options), moved unchanged from `app/_layout.tsx`.
  - Root `_layout.tsx`: `(tabs)` (title `Overbooked`) for signed-in readers, `sign-in`/`sign-up` otherwise, all with `headerShown: false`. The `app-frame` clock padding and font loading stay here.
  - `(tabs)/_layout.tsx`: `<BooksProvider><Tabs>` with screens in this order: `index` **Shelf**, `add` **Add a book**, `decor` **Decor**, `profile` **Profile**. `headerShown: false`; footer background `wallShade`, top border `shadow`, active `text`, inactive `textMuted`.
  - `FooterIcon({ name, focused }: { name: 'shelf' | 'add' | 'decor' | 'profile'; focused: boolean })`: a 24pt `expo-image`; opacity 1 when focused, otherwise 0.6. The SVGs are 24×24 line icons in `#f4ede0`, 2pt strokes.
  - `(tabs)/add/_layout.tsx`: `<AddBookDraftProvider><Stack screenOptions={{ ...webHeaderGap, ...wallHeader }}>`, `export const unstable_settings = { anchor: 'index' }`, screen `index` titled `Add a book`.
  - `AddBookDraft.tsx`:
    ```ts
    export type ReadingChoice = { candidate: BookCandidate; format: BookFormat; pageCount?: number };
    type Draft = {
      picked: BookCandidate | null;        // what the confirmation page is about
      pick(candidate: BookCandidate): void;
      reading: ReadingChoice | null;       // ready to start, waiting on the swap answer
      askAboutSwap(choice: ReadingChoice): void;
      session: number;                     // goes up after a book is added
      startFresh(): void;                  // clears both and raises session
    };
    export function AddBookDraftProvider({ children }: PropsWithChildren): JSX.Element;
    export function useAddBookDraft(): Draft;
    ```
  - Profile: heading `Profile`, `Signed in as {displayName ?? email ?? 'unknown'}`, **Sign out**, `Build {time}`, on the wall color. All three leave the shelf screen, as does its **Add a book** button.
  - Decor: heading `Decor` only; Task 5 fills it in.

- [ ] **Step 1: Write the failing tests:**
  - `footer.test.tsx` (real layouts and screens through `renderRouter('./src/app')`; mock `useAuth`, `bookStore`, `shelfStore`, `searchBooks`, `@/lib/firebase`):
    - `shows four screens in order`: the footer reads Shelf, Add a book, Decor, Profile.
    - `each one opens its screen`: pressing them gives pathnames `/add`, `/decor`, `/profile`, `/`.
    - `the add screen has no back arrow`.
    - `switching screens keeps the search`: type `dune`, press Shelf, press Add a book → the field still says `dune`.
    - `signing out clears a half-added book`: type `dune`, switch the auth mock to signed out, then to `bob`, open Add a book → the field is empty.
  - `profile.test.tsx`: the signed-in line, build line and Sign out tests, moved from `home.test.tsx`.
  - `home.test.tsx`: drop those tests and `"Add a book" goes to /add`; add `no sign out or build line on the shelf`.
  - `authGate.test.tsx`: routes become `(tabs)/index` and so on; replace the title-bar test with `the shelf has no title bar`; signed out at `/add` and at `/profile` both go to sign-in.
- [ ] **Step 2:** Run `npm test -- footer profile home authGate addScreen`. Expected: FAIL.
- [ ] **Step 3:** Implement. The add screen keeps its current inline confirmation until Task 3.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5: Simulator check** (installed to the Home Screen from `http://localhost:8081`, emulators running): labels clear the home indicator; the footer reaches the bottom edge with no strip beneath it; with the keyboard open in search, the field stays visible and the footer returns to its place afterwards. If iOS reports a bottom inset of 0 here, as it does for the top, add `homeIndicatorHeight(win)` next to `statusBarHeight` in `src/lib/displayMode.ts` (34 when `navigator.standalone === true`, else 0), pass it as the footer's bottom padding, and test it like `statusBarHeight`.
- [ ] **Step 6:** Commit: `add the footer and a profile screen`.

---

### Task 3: Adding a book, one step at a time

**Files:**
- Create: `src/app/(tabs)/add/confirm.tsx`, `src/app/(tabs)/add/swap.tsx`
- Modify: `src/app/(tabs)/add/_layout.tsx`, `src/app/(tabs)/add/index.tsx`, `src/features/books/AddToShelf.tsx`
- Test: `__tests__/addFlow.test.tsx`, `__tests__/addToShelf.test.tsx`, `__tests__/addScreen.test.tsx`

**Interfaces:**
- Consumes: `useAddBookDraft` (Task 2), `useBooks`, `SwapPrompt`, `addReadingBook`.
- Produces:
  - `AddToShelf({ candidate, readingBook, booksLoading, onDone, onAskSwap })`: `onAskSwap(choice: ReadingChoice): void` replaces the inline prompt, `onCancel` and the **Pick a different book** link are gone. `choice.candidate` has no `pageCount` when the reader cleared Pages.
  - `/add/confirm` (title `Add to shelf`): `AddToShelf` for `picked`. `/add/swap` (title `Already reading`): `SwapPrompt` for `readingBook`; **Cancel** is `router.back()`; both answers call `addReadingBook` once, guarded by a `saved` ref as `AddToShelf` is today.
  - `useFinishAdding(): () => void` (exported from `AddBookDraft.tsx`): `router.dismissTo('/add')`, `startFresh()`, `router.navigate('/')`, in that order.
  - Search screen: picking a result or submitting the manual form calls `pick(candidate)` then `router.push('/add/confirm')`. The screen body is keyed by `session`, so it resets after a book is added.
  - Both later pages decide **once, on mount**, whether their draft is missing, and if so render `<Redirect href="/add" />`. Deciding on every render would fight the navigation after a save, which clears the draft. While the draft is empty after a save they render nothing. `/add/swap` also renders nothing if `readingBook` becomes null.

- [ ] **Step 1: Write the failing tests:**
  - `addFlow.test.tsx` (same setup as `footer.test.tsx`; one search result, Dune):
    - `back from the confirmation returns to the results`: search `dune`, pick, `router.back()` → `/add`, the field says `dune`, the result shows, and `searchBooks` was called once.
    - `back returns to the hand-entry form as typed`.
    - `a half-added book survives switching screens`: pick Dune, change Pages to `99`, press Shelf, press Add a book → `/add/confirm`, Pages `99`.
    - `the swap question is its own page, and Cancel goes back one step`: with Piranesi reading, Reading now → Add to shelf → `/add/swap`, `What about Piranesi?`; **Cancel** → `/add/confirm` with **Reading now** still selected and nothing saved.
    - `after adding, the shelf shows and Add a book starts fresh`: → `/`; press Add a book → `/add`, empty field, no results.
    - `adding a second book works the same way`.
    - `opening a later page with nothing picked goes to search`: `test.each(['/add/confirm', '/add/swap'])` → `/add`.
  - `addToShelf.test.tsx`: the prompt tests now expect `onAskSwap` with `{ candidate, format, pageCount? }`; move "I finished it", "Set it aside", the custom-name and the double-tap prompt tests to `addFlow.test.tsx`; delete the **Pick a different book** test.
- [ ] **Step 2:** Run `npm test -- addFlow addToShelf addScreen`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** In the browser pane, scroll a long result list, pick a book and go back with the header arrow, then again with browser back. Expected: the same scroll position both times (Jest can't show this).
- [ ] **Step 6:** Commit: `go back one step at a time when adding a book`.

---

### Task 4: Levels, streaks and unlocks

**Files:**
- Create: `src/features/rewards/decorations.ts`, `assets/decorations/*.svg`
- Modify: `src/features/books/xp.ts`, `src/features/books/bookStore.ts`, `src/features/profile/userProfile.ts`
- Test: `__tests__/xp.test.ts`, `__tests__/decorations.test.ts`, `tests/emulator/bookStore.test.ts`, `tests/emulator/userProfile.test.ts`

**Interfaces:**
- Changes (`xp.ts`): `levelStart` uses the capped curve, with `LEVEL_COST_CAP = 500`; `levelFor` keeps its signature.
- Produces (`xp.ts`):
  - `levelProgress(xp: number): { level: number; earned: number; needed: number }`: XP into this level, and this level's full cost.
  - `booksToNextLevel(xp: number, finishedThisYear: number): number`: the smallest `n ≥ 1` where `100·n + streakBonus(finishedThisYear + n) − streakBonus(finishedThisYear)` covers what's left.
  - `streakPips(finishedInYear: number): 0 | 1 | 2`: filled pips, `finishedInYear % 3`.
- Produces (`decorations.ts`):
  ```ts
  export type Decoration = {
    id: string; name: string; unlockLevel: number;
    /** Milestone 5 adds s and l. Sizes are grid units. */
    variants: { m: { width: number; height: number; art: number; /** drawn below the floor line, takes no grid space */ hang?: number } };
  };
  export const DECORATIONS: Decoration[]; // by unlockLevel
  export function unlockedIds(level: number): string[];
  export function unlockedDecorations(stored: string[], level: number): Decoration[]; // stored or reached
  export function nextDecoration(stored: string[], level: number): Decoration | null; // first not unlocked
  ```
  | Level | id | Name | Units (w × h) |
  |---|---|---|---|
  | 1 | `bookend` | Bookend | 4 × 6 |
  | 2 | `potted-fern` | Potted fern | 4 × 6 |
  | 3 | `tea-cup` | Cup of tea | 3 × 3 |
  | 4 | `cactus` | Cactus | 3 × 4 |
  | 5 | `candlestick` | Candlestick | 2 × 6 |
  | 6 | `mantel-clock` | Mantel clock | 5 × 6 |
  | 7 | `trailing-plant` | Trailing plant | 4 × 5, hang 4 |
  | 8 | `fox-pair` | Pair of foxes | 5 × 3 |
  | 9 | `hourglass` | Hourglass | 3 × 5 |
  | 10 | `book-nook` | Book nook | 4 × 9 |
  | 11 | `bonsai` | Bonsai | 5 × 6 |
  | 12 | `sleeping-cat` | Sleeping cat | 5 × 3 |
  | 13 | `reading-lamp` | Reading lamp | 4 × 9 |
  | 14 | `ship-in-a-bottle` | Ship in a bottle | 5 × 4 |
  | 15 | `desk-globe` | Desk globe | 5 × 7 |

  All fit the 5-unit stack footprint and the 12-unit clearance, so milestone 5 can place any of them except the trailing plant on a stack that leaves enough headroom. Each SVG's `viewBox` is `0 0 (width·10) ((height + hang)·10)`, rests on the line `y = height·10` (the bottom edge unless it hangs; only the trailing plant's leaves go below it), has a transparent background and flat shapes, and must read clearly at 8pt per unit on `caseBack` (`#2a1c12`).

  **Book nook art**, from the owner's photo of a kit: a book-height wooden box seen straight on, open at the front, with a little lantern-lit alley inside. Dark wood frame and a plain wooden base strip with a small red button; red brick up the left edge and tan brick low on the right; a red-roofed shop with a glowing doorway set back on the right; two strings of warm lanterns across the dark upper half; one tall purple lit sign; a sprig of red maple leaves; a stool on the left and pale steps on the right. Draw our own simplified scene: no lettering and no kit branding. At 8pt per unit (32 × 72pt) the frame, lanterns, roof and purple sign must still read; leave out smaller details that turn to noise.

  **Fox pair art**, from the owner's photo of two small ceramic foxes: both white and round-bodied, seen from the side and facing each other with noses almost touching, tails curving up at the outer edges. Red inner ears, closed eyes drawn as small dark arcs, two whisker strokes each. The left fox has a small red square seal on its body (outline and a few marks, no readable lettering); the right one has a pale straw-colored sprig of rice over two green leaves. Leave out the red cords. At 8pt per unit (40 × 24pt) the two outlines, red ears and closed eyes must still read.

  **Bookend art:** a carved wooden bracket (changed 2026-12-20 from a plain dark-metal L, after the owner's photo): an upright with a scalloped, diamond-carved edge, a small ogee step under its cap, a concave brace sweeping down to a foot with a recessed panel, and a scallop-carved base. Its upright is on the left with the books to its left, because books fill a shelf from the left and a single bookend goes at their right end; mirrored, it matches the photo. 4 × 6 so the curve reads (it was 2 × 5).
- Changes: `syncProfileXp` also writes `unlocks: arrayUnion(...unlockedIds(level))`, which always includes `bookend`. `subscribeUnlocks(db, uid, onUnlocks: (ids: string[]) => void): Unsubscribe` reads `users/{uid}`; a missing doc or field gives `[]`.

- [ ] **Step 1: Write the failing unit tests:**
  - `levelFor`: keep the existing cases up to `1400 → 5` and replace those above it with `1899 → 5`, `1900 → 6`, `2400 → 7`, `2900 → 8`, `3400 → 9`, `3899 → 9`, `3900 → 10`, `4400 → 11`, `4900 → 12`, `5400 → 13`, `5899 → 13`, `5900 → 14`, `6400 → 15`. Update the comment above them.
  - `levelProgress`: `0 → { level: 1, earned: 0, needed: 200 }`, `200 → { 2, 0, 300 }`, `450 → { 2, 250, 300 }`, `800 → { 3, 300, 400 }`, `1400 → { 5, 0, 500 }`, `2000 → { 6, 100, 500 }`.
  - `booksToNextLevel(xp, finishedThisYear)`: `(0, 0) → 2`; `(200, 2) → 3`; `(800, 7) → 1`; `(450, 0) → 1`; `(350, 3) → 2`; `(1400, 12) → 5`.
  - `streakPips`: `0→0, 1→1, 2→2, 3→0, 7→1`.
  - `decorations.test.ts`: ids are unique; levels are exactly 1–15; `unlockedDecorations([], 1)` is just `bookend` and `nextDecoration([], 1)` is `potted-fern`; every item fits 5 × 12; only `trailing-plant` has a `hang`, and it's 4 (1-unit board + 12 clearance − 9 standing height); each SVG's `viewBox` matches its size; `keeps a decoration after the level drops`: `unlockedDecorations(['bookend', 'potted-fern', 'tea-cup'], 1)` has all three and `nextDecoration` of the same is `cactus`; a stored id the app doesn't know is ignored; `nextDecoration(all ids, 15)` is `null`; no SVG file contains `#e0b44c` (read with `fs`).
- [ ] **Step 2: Write the failing emulator tests:** `syncProfileXp unlocks up to the current level` (5 normal books in one year, 550 XP → level 3 → `['bookend', 'potted-fern', 'tea-cup']`); `unlocks survive a lower level` (sync again with no books → same unlocks, `level: 1`); `keeps an unlock it doesn't know`; `subscribeUnlocks gives [] with no profile, then the ids`.
- [ ] **Step 3:** Run `npm test -- xp decorations` and `npm run test:emulator`. Expected: FAIL.
- [ ] **Step 4:** Implement, and draw the fifteen SVGs. View them together at 8pt and 11pt per unit on `caseBack` in the browser pane, and send the owner a screenshot.
- [ ] **Step 5:** Run both commands again, then `npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 6:** Commit: `work out levels, streaks and unlocks`.

---

### Task 5: The banner and the Decor screen

**Files:**
- Create: `src/features/rewards/rewardEarned.ts`, `RewardsProvider.tsx`, `RewardBanner.tsx`, `DecorationArt.tsx`
- Modify: `src/app/(tabs)/_layout.tsx`, `src/app/(tabs)/decor.tsx`
- Test: `__tests__/rewardEarned.test.ts`, `__tests__/rewards.test.tsx`, `__tests__/decor.test.tsx`

**Interfaces:**
- Consumes: Task 4's functions, `useBooks().localChange` (Task 1).
- Produces:
  ```ts
  export type Reward = { xp: number; streak: boolean; level: number | null; unlocked: Decoration[] };
  /** null unless a book became finished between the two lists. */
  export function rewardEarned(before: Book[], after: Book[], stored: string[]): Reward | null;
  ```
  `xp` is the difference in `totalXp`; `streak` when some year's `floor(count / 3)` went up; `level` is the new level if it rose; `unlocked` is what the levels above the old one, up to the new one, add that `stored` lacks (so never the bookend).
  - `RewardsProvider` (inside `BooksProvider`) and `useRewards(): { unlocked: Decoration[]; next: Decoration | null; banner: Reward | null; dismiss(): void }`. It compares each book list with the one before it, only when `localChange` is true; the first loaded list is just the starting point. A change that earns nothing leaves the current banner up.
  - `RewardBanner`: floats above the footer on every screen without moving anything; `wallShade` background, `reward` border and XP text; a button with `accessibilityLiveRegion="polite"`; gone after 6000 ms or a tap. Lines, where they apply: `+150 XP`, `3-book streak!`, `Level 3`, `Cup of tea unlocked`.
  - `DecorationArt({ decoration, unit, locked? })`: the art at `width·unit × (height + hang)·unit`; locked art is 25% opacity.
  - Decor screen: heading `Decor`; `Level {n}` with a `reward`-colored progress bar and `~{n} book(s) to go`; **Next** (art, name, `Unlocks at level {n}`), or `You've unlocked everything there is so far.`; **Yours**, a wrapping grid of art and names, with `Use each one as many times as you like.` and the "soon" line from the decisions above. A new reader sees the bookend under **Yours** and the fern under **Next**, so there's no empty state.

- [ ] **Step 1: Write the failing tests:**
  - `rewardEarned.test.ts`: a first normal book → `{ xp: 100, streak: false, level: null, unlocked: [] }`; the 2nd → level 2 with the fern; the 3rd in a year → `xp: 150, streak: true`; the 3rd overall but split across two years → `streak: false`; a 500-page book → `xp: 150`; a reading book becoming finished counts; adding a reading book, setting one aside or removing one → `null`; `does not announce something already unlocked` (fern in `stored`, level 1 → 2 → `level: 2, unlocked: []`).
  - `rewards.test.tsx` (mock `subscribeBooks`, `subscribeUnlocks`; fake timers): `shows what a finished book earned`; `says nothing when books load or sync` (first list, then a longer one with `localChange: false`); `works offline` (`fromCache: true, localChange: true` → shows); `goes away after 6 seconds`; `goes away when tapped`; `the server confirming the book doesn't repeat or hide it`.
  - `decor.test.tsx`: a new reader has the bookend, with the fern next; three unlocked plus the next one; everything unlocked; `1 book` in the singular.
- [ ] **Step 2:** Run `npm test -- rewardEarned rewards decor`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** Commit: `celebrate finished books and show decorations`.

---

### Task 6: The shelf fits one screen

**Files:**
- Create: `src/features/shelf/bookcaseSize.ts`, `src/features/rewards/ShelfStatus.tsx`
- Modify: `src/features/shelf/BookcaseView.tsx`, `src/features/shelf/useShelf.ts`, `src/app/(tabs)/index.tsx`
- Test: `__tests__/bookcaseSize.test.ts`, `__tests__/shelfStatus.test.tsx`, `__tests__/home.test.tsx`, `__tests__/useShelf.test.tsx`

**Interfaces:**
- Produces:
  - `bookcaseUnit(space: { width: number; height: number }, caseRows: RowSpec[]): number`: the whole-pixel unit that fits both ways: `width / (row width + 2)` and `height / (1 + Σ(clearance + 1))`, rounded down, never under `MIN_UNIT = 7` unless the width forces it. At 7pt a normal spine is 14pt wide, the narrowest that still shows its title.
  - `useShelf` also returns `caseRowCount: number`: the rows before any `extraRows`. Only those are used for fitting, so added rows scroll.
  - `BookcaseView` takes `unit` instead of `width`.
  - `ShelfStatus({ finishedInYear, finishedThisYear, xp, tokens })`: one line with three pips and `Level 3 · ~2 books to go`, over a thin progress bar. Filled pips and the bar use `reward`. The pips' label is `{0–2} of 3 books toward a streak bonus`.
  - Shelf screen, top to bottom, no page scroll: `YearSwitcher`; a `flex: 1` bookcase area (`testID="bookcase-area"`, measured with `onLayout`, width capped at 560 and 12pt side padding, holding a `ScrollView`); the "No room for…" line and **Add a shelf row** when needed; `ShelfStatus`. `Loading your shelf…` and the empty-shelf text sit over the bookcase, so nothing resizes when they go. Until the area is measured, no bookcase is drawn.

- [ ] **Step 1: Write the failing tests:**
  - `bookcaseUnit` with the 4 oak rows (32 units wide, 53 high with the frame): `378 × 600 → 11` (iPhone 17: width decides); `351 × 420 → 7` (iPhone SE: height decides); `378 × 300 → 7` (the minimum, so it scrolls); `200 × 600 → 6` (too narrow for the minimum); `560 × 900 → 16`.
  - `shelfStatus.test.tsx`: 2 finished, 200 XP → two filled pips, `Level 2 · ~3 books to go`; singular `~1 book to go`; 3 finished → no filled pips.
  - `useShelf.test.tsx`: `extraRows: 2` → `rows.length 6`, `caseRowCount 4`.
  - `home.test.tsx`: a helper fires `layout` on `bookcase-area` (378 × 600) after rendering; `the bookcase shrinks to fit a short screen` (351 × 420 → a normal spine is 14 wide); `added rows scroll inside the bookcase area` (6 rows, 378 × 600 → still unit 11); `shows the streak for the year on screen` (2 in 2026, 1 in 2025: pips change with the year, level doesn't).
- [ ] **Step 2:** Run `npm test -- bookcaseSize shelfStatus useShelf home`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5: Simulator check**, installed to the Home Screen, on an iPhone 17 and the smallest iPhone available: year switcher, all four rows, streak and level, and the footer are on screen together with no scrolling; thick and normal spines show titles. Add two rows: only the bookcase scrolls.
- [ ] **Step 6:** Commit: `fit the shelf on one screen with streak and level`.

---

### Task 7: Safe shelf saves before milestone 5

**Files:**
- Modify: `src/features/shelf/useShelf.ts`, `src/features/shelf/reconcile.ts`, `src/features/shelf/types.ts`
- Test: `__tests__/useShelf.test.tsx`, `__tests__/reconcile.test.ts`

**Interfaces:**
- Produces: `isKnownItem(item: { kind: string }): item is ShelfItem` in `types.ts` (`book` or `faceout`). Two new conditions on saving in `useShelf`; drawing doesn't change:
  1. A saved shelf holding any item `isKnownItem` rejects is **never saved** by this version. `reconcileShelf` skips those items when drawing.
  2. If a saved item names a book that isn't in the list, the save waits `MISSING_BOOK_WAIT_MS = 5000`. If the book arrives, its position is kept; if it doesn't, it was removed and the save goes ahead. Holding forever would stop a shelf from ever saving after a removal.

- [ ] **Step 1: Write the failing tests** (`useShelf.test.tsx`, everything synced, fake timers):
  - `never saves a shelf with a kind it doesn't know`: a `stack` item plus a new book → the book is drawn, no save, even after 10 seconds.
  - `waits for a book the shelf names but the list doesn't have yet`: no save at 4 s; the book arrives → its saved position is kept and nothing is saved.
  - `saves without a removed book after the wait`: at 5 s → one save without it.
  - `changing year cancels the wait`: no save for the first year afterwards.
  - `reconcile.test.ts`: `skips kinds it doesn't know` without throwing.
- [ ] **Step 2:** Run `npm test -- useShelf reconcile`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** Commit: `hold shelf saves that could lose items`.

---

### Task 8: Simulator, deploy, phone check and docs

- [ ] **Step 1:** Run `npm run test:emulator`, then `npm run build:web && npm test -- exportedHtml hostingConfig`. Expected: PASS, and `dist/add/confirm.html`, `dist/decor.html` and `dist/profile.html` exist.
- [ ] **Step 2:** Whole-branch review (superpowers:requesting-code-review); fix what it confirms.
- [ ] **Step 3: Simulator**, installed to the Home Screen with the emulators running. Record results in "Milestone 4 results" below:
  1. Every footer screen: wall color behind the clock, labels clear of the home indicator, no strip at the bottom.
  2. Search, scroll, pick, then the header arrow: same results, same position. Again with a swipe back. Same for hand entry.
  3. Pick a book, tap Shelf, tap Add a book: still on that book.
  4. Swap question: **Cancel** goes back one step; **I finished it** adds the book, shows the shelf and the banner.
  5. After adding, swipe back on the shelf: never a blank page, and the book isn't added twice.
  6. New account: the bookend is in Decor and no banner shows. 2nd book: level 2 and the fern. 3rd: the streak line. Both show in Decor.
  7. Remove a set-aside or finished book through the emulator UI: XP drops, the fern stays.
  8. The shelf fits with no page scrolling, on both phone sizes.
- [ ] **Step 4:** With the owner's go-ahead, run `npm run deploy`. Expected: a deploy to `overbooked-1924c` and the Hosting URL.
- [x] **Step 5 (manual, on the owner's iPhone):** items 1, 2, 4 and 8 above, plus: existing books give the expected level and decorations on first launch with **no** banner; add a finished book in airplane mode → banner and XP show at once, and after reconnecting `users/{uid}` in the Firebase console has matching `totalXp`, `level` and `unlocks`.
- [x] **Step 6:** Update `claude/technical-plan.md`: mark milestone 4 done; move the two save guards from milestone 5 to done; add the decorations table and the decisions above to the decisions log. Update the plan list in `CLAUDE.md`. Commit: `record milestone 4 results`.

---

## Milestone 4 results
**Checks (2026-12-20):** `npm test` 408/408, typecheck and lint clean; emulator suite 25/25; `npm run build:web` writes `dist/add/confirm.html`, `dist/decor.html` and `dist/profile.html`.

**Whole-branch review:** fresh reviewer; one Important finding, fixed: when the phone had an unconfirmed book of its own, books synced in from another device at the same moment were announced as earned here. The book list now reports which books have unconfirmed writes, and only those count. Also fixed: the 5-second wait for a missing book now starts only once the shelf and books come from the server, so time offline doesn't use it up. Deferred: re-earning a lost level says "Level N" again; footer icons hard-code their cream stroke; the swap page shows only its header if the reading book is removed elsewhere while it's open; a Home-button iPhone loses about 76pt to the fixed insets.

**Simulator (iPhone 17, iOS 27.3, installed from `localhost:8081`, emulators running):**
1. Shelf, Add a book, Decor and Profile: wall behind the clock, footer labels clear of the home indicator, no strip at the bottom. Pass.
2. Search "dune", scroll, pick, header arrow: same results at the same position. Same with a swipe from the left edge, and for hand entry (the typed title stays). Pass.
3. Pick a book, tap Shelf, tap Add a book: still on "Adding Dune". Pass.
4. Swap question: Cancel goes back to "Adding Beloved"; I finished it finishes Dune (spine out), stands Beloved face out, and shows "+150 XP · Level 4 · Cactus unlocked". Pass.
5. Swipe back on the shelf after adding: stays on the shelf, one copy of the book. After adding, Add a book starts fresh. Pass.
6. New account (checked in the browser pane; the simulator's keyboard kept mixing the sign-up fields when driven by the tools): nothing from the previous reader, no banner, the bookend in Decor with the fern next. 1st book "+100 XP"; 2nd "+100 XP · Level 2 · Potted fern unlocked"; 3rd "+150 XP · 3-book streak!", pips reset. Decor: bookend and fern, cup of tea next. Pass.
7. Removing two books in the emulator drops level 4 to 3; the cactus stays in Yours and Next becomes the candlestick. Pass.
8. Fits with no page scrolling on the iPhone 17 (unit 11). At iPhone SE size (375×667, browser pane) the bookcase shrinks to fit (unit 9) with titles readable; with two added rows only the bookcase scrolls. Pass. The banner was moved up to clear the streak line after the first look.

**Deployed 2026-12-20** to overbooked-1924c.

**Changed after the owner's first look (2026-12-20):** leaving Add a book for another footer screen now starts it fresh instead of keeping the half-added book (`popToTopOnBlur` on the add tab, and the draft cleared on blur). The search field has a clear (×) button. Tests `switching screens keeps the search` and `a half-added book survives switching screens` became `switching screens clears the search` and `leaving Add a book and coming back starts a fresh search`; added `the clear button empties the search and its results`. Checked in the browser pane: back from "Adding …" still shows the results; Shelf and back gives an empty search with no back arrow; × empties the field and the results.

**Phone check (2026-12-20, owner's iPhone):** passed: footer screens, back one step, the swap question, the shelf on one screen, no banner on first launch, and the airplane-mode book with matching `totalXp`, `level` and `unlocks` after reconnecting.

**Milestone 4 done 2026-12-20.**
