# Milestone 5: Arrange — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The reader arranges their shelves by hand. Books (the face-out one too) and decorations can be dragged, and they snap to the grid or spring back. Two standing books of the same thickness swap places. A double-tap lays a book flat, books dropped on a lying book form a stack, a decoration can sit on top of a stack when it fits, decorations come in three sizes and can be mirrored, and every change is saved.

**Architecture:** Every rule lives in pure functions over grid units: `grid.ts` (footprints, `canPlace`, `canStack`) and a new `arrange.ts` (what a drop means and the layout it produces). They are unit-tested without gestures. The view only turns a finger's movement into grid units, asks `dropTarget` what's under it, and hands `applyDrop`'s result to `useShelf().arrange`. That writes the whole `items` array once per drop and shows the new layout straight away. Items are drawn in one layer over the bookcase instead of inside each row, so a trailing plant's leaves can hang in front of the row below.

**Tech Stack:** Expo SDK 58, TypeScript 6, `react-native-gesture-handler` 3.3 (v3 hook API: `usePanGesture` with `activateAfterLongPress`, `useTapGesture`, `useExclusiveGestures`, `GestureDetector`; Jest helpers `fireGestureHandler` and `getByGestureTestId` from `react-native-gesture-handler/jest-utils`), `react-native-reanimated` 4.7 / `react-native-worklets` 0.13 for the drag transform and the shake, Firebase JS SDK 13, Jest + RNTL 14. **No new packages:** all three are already installed and unused. Zustand isn't needed (see Decisions).

**Spec:** `claude/technical-plan.md` (Shelf layout: Grid, Standing and lying books, Stacks, Decorations on top of a stack, Decoration copies, Arranging; Data model `shelves/{year}`; milestone 5), and `claude/specs/2026-12-14-currently-reading-and-custom-names-design.md` (a face-out book can be dragged, but not laid flat, stacked or swapped).

**Execution:** proposed native, like milestones 3 and 4 (superpowers:executing-plans on a `milestone-5-arrange` branch, then one review of the whole branch). Start only when the owner says go.

## Global Constraints
- $0 running cost: Firebase Spark only. One Firestore write per drop, never one per frame.
- Tone: nothing here earns XP, and nothing nags. Refusals are a gentle shake, never an error message.
- Positions are grid units, never pixels. Units: standing height 9, lying footprint 5 wide, face-out 5 × 9, thickness 1/2/3 (thin/normal/thick), oak rows 30 wide with clearance 12.
- A stack fits when the sum of its books' thicknesses, plus its topper's height, is ≤ the row's clearance. A topper needs width ≤ 5. The trailing plant never goes on a stack.
- A face-out book can be dragged but never laid flat, stacked or swapped.
- Decorations: any number of copies, any year's shelf, only ids in `unlockedDecorations`. Removing a copy just deletes it.
- A shelf holding an item this version doesn't understand is never saved or arranged. That now includes a decoration or topper whose `decorationId` isn't in `DECORATIONS`.
- Colors come from room tokens. `reward` is never used for highlights.
- No DOM APIs outside `*.web.tsx` files or `Platform.OS === 'web'` / `typeof window` guards.
- Firestore: never write `undefined` (leave `variant: 'm'` and `mirrored: false` out). Writes are started, not awaited (`save()`).
- Commits: author `herberholz89 <66396436+herberholz89@users.noreply.github.com>`, no Claude attribution lines.
- Before a task is done: `npm test`, `npm run typecheck`, `npx expo lint`. Firestore tasks also run `npm run test:emulator`.

## Decisions this plan makes *(my calls: change any of them before work starts)*
- **Drags start with a short hold (300 ms), then follow the finger.** An instant drag would fight the bookcase's scroll (added rows) and turn every tap into a nudge. Task 1 checks the timing on the simulator.
- **Double-tap lays a standing book flat, and stands a single lying book back up.** This settles the open decision, subject to the phone check in Task 8. The fallback, if double-tap misfires on the phone, is a long-press menu with **Lay flat / Stand up**; only the gesture changes, since both call `toggleLie`. A double-tap on anything else (the face-out book, a stack of two or more, a decoration) shakes it.
- **A book laid flat stays in its spot** when the 5-unit footprint fits there. If it doesn't, it moves to the nearest spot in the same row that fits; if there's none, it shakes.
- **What's under your finger decides what moves in a stack:** the top piece (the top book, or the topper on a capped stack) comes off on its own; pressing any piece below it moves the whole stack, topper included. The spec says "drag its bottom book"; this is the same for two-book stacks and less fiddly for taller ones. A stack of one book moves as itself, and can be dropped onto another stack to join it.
- **A book taken off a stack lands standing.** Lie it down again with a double-tap. Only a drop on a stack makes a book lie.
- **Dropping on something counts only when your finger is over it.** Over a stack that can take the piece, it joins the stack. Over a standing book of the same thickness (when dragging a standing book), the two swap. Over a stack that can't take it, the piece springs back with a shake, even if there's floor nearby. Anywhere else, the piece snaps to the nearest free spot within 2 units of where its left edge was dropped, in the row under the finger. With no free spot in that range, it springs back.
- **A capped stack takes a new book under its topper when the topper still fits** (the topper rises), and refuses it with a shake when it doesn't.
- **Decorations are put on a shelf from the Decor screen.** Each decoration in **Yours** gets a **Put on the {year} shelf** button (the year last shown on Shelf). It goes to Shelf and places a new copy in the first free floor spot, top row first, where it can then be dragged. If there's no room: `No room for the {name} on this shelf.` The spec's "drag from the tray" would need a tray on the shelf screen, which no longer has room to spare since milestone 4 fitted it to one screen.
- **Tapping a decoration on the shelf opens a small sheet:** **Small / Medium / Large**, **Mirror**, **Take off the shelf**, **Done**. A size that doesn't fit where the decoration stands is greyed out. Its left edge stays put; a topper stays centered on its stack.
- **Sizes are derived, not drawn:** S is 0.75× and L is 1.25× the medium size, each side rounded (halves round up), never under 1 unit. The same SVG is scaled. The trailing plant's hang scales too, but never past 4 units (the board plus the air above standing books). Medium stays exactly as shipped, so saved items with no `variant` look the same.
- **Hanging leaves on the bottom row are cut off at the board**, since there's no row below them.
- **Arranging needs the shelf confirmed by the server.** That's the same `ready` condition the automatic save already uses, so a stale cached layout can never overwrite a newer one. While offline or loading, a hold does nothing and the line under the bookcase says `Arranging needs a connection.` (offline only). On a shelf from a newer version, it says `This shelf was arranged in a newer version of Overbooked. Reload the app to arrange it.` Milestone 7 (offline behavior) can revisit this.
- **No Zustand.** Each drop writes the whole `items` array once. `useShelf` keeps that layout locally until the saved shelf matches it, so the item doesn't flick back while the write is pending. The technical plan's State row changes to match.
- **Tapping a book does nothing yet**: milestone 6 opens its detail page. Double-tap detection will delay that single tap by about 250 ms, which milestone 6 accepts or changes.
- **No auto-scroll while dragging.** With added rows, scroll first, then drag.

## Review Focus
1. **A shelf saved by a newer version with a decoration this one doesn't know** → it's drawn without it, never saved, and can't be arranged. *(Task 2: `treats an unknown decoration as unknown`; Task 6: `a newer shelf can't be arranged`.)*
2. **A book in a stack is removed, moved to another year or set aside elsewhere** → the stack closes the gap; an emptied stack's topper becomes a floor decoration in the same spot; the book never shows twice. *(Task 3: the stack reconcile cases.)*
3. **A drop while the write from the last drop is still pending, or while offline** → the second drop starts from the layout on screen, not the older saved one; offline, nothing moves. *(Task 6: `a second drop builds on the first before it's saved`, `no dragging while offline`.)*
4. **A book that changes thickness or finish year while it's in a stack** (milestone 6 edits, or another device now) → a stack that has grown too tall loses books from the top until it fits, and those books stand in free gaps. *(Task 3: `a stack that no longer fits sheds books from the top`.)*
5. **Mirroring or resizing a topper on a stack that's nearly full** → a size that would pass the clearance is greyed out; mirroring always works. *(Task 7: `a size that doesn't fit is disabled`.)*

---

## File structure
```
src/
  app/_layout.tsx                    # + GestureHandlerRootView
  app/(tabs)/_layout.tsx             # + ShelfYearProvider
  app/(tabs)/index.tsx               # year from context, placing, arrange messages
  app/(tabs)/decor.tsx               # "Put on the {year} shelf"
  features/rewards/decorations.ts    # + Variant, sizeOf, decorationById
  features/rewards/DecorationArt.tsx # + variant, mirrored
  features/shelf/
    types.ts                         # + stack, decoration items; isKnownItem checks decorationId
    grid.ts                          # + footprintOf, canStack, rowAtY, LYING_WIDTH
    reconcile.ts                     # stacks and decorations
    arrange.ts                       # dropTarget, applyDrop, toggleLie, placeDecoration, setLook, removeDecoration
    ShelfYear.tsx                    # ShelfYearProvider, useShelfYear
    useShelf.ts                      # + canArrange, arrangeBlocked, arrange()
    BookcaseView.tsx                 # case layer, item layer, hang layer, highlight
    LyingBook.tsx, StackView.tsx, DecorationPiece.tsx
    Draggable.tsx                    # hold-to-drag, double-tap, tap, shake
    DecorationSheet.tsx              # size, mirror, take off
```

---

### Task 1: Gesture check (prototype, then keep the root view)

Gesture Handler and Reanimated have never run in this app, on web or in the installed iPhone app. Settle how they behave before building on them.

**Files:**
- Modify: `src/app/_layout.tsx` (wrap the app frame in `<GestureHandlerRootView style={{ flex: 1 }}>`)
- Scratch: a throwaway `src/app/(tabs)/drag-check.tsx`, deleted at the end of this task

- [ ] **Step 1:** Add `GestureHandlerRootView`. Run `npm test`. Expected: PASS. If Jest can't load Gesture Handler or Reanimated, add `react-native-gesture-handler/jestSetup` and Reanimated's Jest setup to the Jest `setupFiles`.
- [ ] **Step 2:** Build the scratch screen: a `ScrollView` taller than the screen holding three boxes, each wrapped in `GestureDetector` with `useExclusiveGestures(doubleTap, pan)` (pan: `activateAfterLongPress: 300`) plus a single tap that waits for the double tap. Move with `useSharedValue` + `useAnimatedStyle`, report to React with `scheduleOnRN`, and shake with `withSequence`.
- [ ] **Step 3: Check in the browser pane and in the iOS Simulator** (installed to the Home Screen from `http://localhost:8081`). Record each result under "Gesture check" below:
  1. A quick swipe on a box scrolls the page; a hold then move drags the box and doesn't scroll.
  2. A double-tap fires once, with no drag and no single tap; a single tap arrives after the double-tap wait.
  3. The drag follows the finger smoothly, and `onFinalize` reports the translation in points.
  4. The shake plays on web and in the simulator.
  5. No pinch zoom or text selection during a hold (the `touch-action` rules from milestone 3 still apply).
  6. Which `useExclusiveGestures` order and tap config gave 1–2. Tasks 6 and 7 use exactly that.
- [ ] **Step 4:** Delete the scratch screen. Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** Commit: `add the gesture root view`. **If 1 or 2 fails on the simulator, stop and tell the owner before Task 2.** The fallback is a long-press menu instead of double-tap, and it changes Tasks 6 and 7.

**Gesture check** *(2026-12-21, desktop browser pane and iOS Simulator Safari, iPhone 17, iOS 27.3)*:
1. A hold of 300 ms then a move drags the box, and the page doesn't scroll. **A quick swipe that starts on a box doesn't scroll the page either**; one that starts on empty space does. Gesture Handler sets `touch-action: none` on every view with a gesture, and the detector's `touchAction` prop didn't change that on web. Accepted (see the ruling in Task 6): with added rows, scroll from the frame, a board or a gap. Allowing the page to pan would let iOS take over a vertical drag between rows.
2. A double-tap fires once, with no drag, no single tap and no page zoom. A single tap arrives after the double-tap wait.
3. The drag follows the finger; `onDeactivate` reports the translation in points (simulator: 108, −106).
4. The shake (Reanimated `withSequence`) runs without errors on web; it is too quick to judge from screenshots, so Task 6's simulator check looks at it again on the shelf.
5. No text selection or callout during a hold in the simulator.
6. Used: `useExclusiveGestures(doubleTap, tap, pan)` with every callback on the JS side (`runOnJS: true`, which is all the web build has anyway), pan `activateAfterLongPress: 300`, taps `maxDistance: 10`, and `GestureHandlerRootView` around the app. Tasks 6 and 7 use exactly this.

---

### Task 2: The new item kinds and their footprints

**Files:**
- Modify: `src/features/shelf/types.ts`, `src/features/shelf/grid.ts`, `src/features/rewards/decorations.ts`
- Test: `__tests__/grid.test.ts`, `__tests__/decorations.test.ts`, `__tests__/shelfTypes.test.ts` (new)

**Interfaces:**
- Produces (`decorations.ts`):
  ```ts
  export type Variant = 's' | 'm' | 'l';
  export type DecorLook = { variant?: Variant; mirrored?: boolean }; // missing = 'm', not mirrored
  export function decorationById(id: string): Decoration | undefined;
  export function sizeOf(decoration: Decoration, variant: Variant = 'm'): { width: number; height: number; hang: number };
  ```
- Produces (`types.ts`):
  ```ts
  export type Topper = { decorationId: string } & DecorLook;
  export type BookItem = { id: string; kind: 'book'; bookId: string; row: number; offset: number };
  export type FaceoutItem = { id: string; kind: 'faceout'; bookId: string; row: number; offset: number };
  /** Lying books, bottom first. */
  export type StackItem = { id: string; kind: 'stack'; row: number; offset: number; bookIds: string[]; topper?: Topper };
  export type DecorationItem = { id: string; kind: 'decoration'; decorationId: string; row: number; offset: number } & DecorLook;
  export type ShelfItem = BookItem | FaceoutItem | StackItem | DecorationItem;
  ```
  `isKnownItem` also requires `decorationById` to know the decoration's id and the topper's id, and `bookIds` to be an array.
- Produces (`grid.ts`):
  ```ts
  export const LYING_WIDTH = 5;
  /** null when a book it needs isn't in booksById, or the decoration is unknown. */
  export function footprintOf(item: ShelfItem, booksById: Map<string, Book>): Placed | null;
  export type StackAddition = { kind: 'book'; book: Book } | { kind: 'decoration'; decorationId: string; look: DecorLook };
  export function canStack(stack: StackItem, addition: StackAddition, rows: RowSpec[], booksById: Map<string, Book>): boolean;
  /** The row whose space (clearance plus its board) holds y, in units from the top of the first row; null outside. */
  export function rowAtY(rows: RowSpec[], y: number): number | null;
  ```
  Heights: book and face-out 9; stack = sum of thicknesses + topper height; decoration = its size's height (hang takes no space).

- [ ] **Step 1: Write the failing tests:**
  - `sizeOf`: medium is the catalog size for all fifteen; bookend `s` 3 × 5, `l` 5 × 8; candlestick `s` 2 × 5, `l` 3 × 8; tea cup `s` 2 × 2, `l` 4 × 4; desk globe `l` 6 × 9; trailing plant `s` 3 × 4 hang 3, `l` 5 × 6 hang 4; every size is at least 1 × 1 and at most 12 high.
  - `footprintOf`: standing normal book → width 2, height 9; face-out → 5 × 9; a stack of thin + thick → 5 × 4; plus a tea cup topper → 5 × 7; a large bookend → 5 × 8; a missing book or an unknown decoration → `null`.
  - `canStack` (clearance 12): a thick book on 3 thick books (9) → true; on 4 thick books (12) → false; tea cup on 9 units of books → true (12); a medium bookend on 7 units → false (13); desk globe large (6 wide) → false; trailing plant → false; a second topper → false; a book under a tea cup topper when 2 + 3 + 3 ≤ 12 → true; when it would reach 13 → false.
  - `rowAtY` (two rows, clearance 12): `0 → 0`, `12.9 → 0` (the board belongs to its row), `13 → 1`, `-1 → null`, `26 → null`.
  - `shelfTypes.test.ts`: `isKnownItem` accepts each of the four kinds; rejects `{ kind: 'shelf-cat' }`; `treats an unknown decoration as unknown` (floor item, and a stack topper, with id `snow-globe`); rejects a stack without `bookIds`.
- [ ] **Step 2:** Run `npm test -- grid decorations shelfTypes`. Expected: FAIL.
- [ ] **Step 3:** Implement. Switch `reconcile.ts` and `BookcaseView.tsx` to narrow on `kind` so they still compile; Task 3 and Task 5 give the new kinds their real handling.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** Commit: `describe stacks and decorations on the grid`.

---

### Task 3: Reconcile stacks and decorations

**Files:**
- Modify: `src/features/shelf/reconcile.ts`, `src/features/shelf/useShelf.ts` (the missing-book wait also reads `bookIds`)
- Test: `__tests__/reconcile.test.ts`, `__tests__/useShelf.test.tsx`

**Interfaces:**
- Consumes: `footprintOf`, `canStack`, `canPlace` (Task 2).
- `reconcileShelf` keeps its signature and now handles each saved item in saved order:
  - **stack:** keep the `bookIds` that are finished this year and not already placed. Drop books from the top until it fits under the clearance (the dropped books go to free gaps, standing). If no books are left, a topper becomes a floor `DecorationItem` at the stack's row and offset (id `decoration-from-${stack.id}`) when that fits, and is dropped otherwise. A stack that no longer fits its spot is dropped, and its books stand in free gaps.
  - **decoration:** kept when it fits.
  - New books and the reading book still take the first free gap after every kept item, standing.
- Generated ids: standing `book-${bookId}`, face-out `faceout-${bookId}` (unchanged).

- [ ] **Step 1: Write the failing tests** in `reconcile.test.ts`:
  - `keeps a stack and a floor decoration where they were`.
  - `a new book doesn't land on a stack or a decoration`: a stack at 0–4 and a decoration at 5–8 → a new normal book goes to offset 9.
  - `a book removed from the middle of a stack closes the gap`: `[a, b, c]` without `b` → `[a, c]`.
  - `a book never shows twice`: the same id standing and in a stack → only the first saved one is kept.
  - `an emptied stack leaves its topper on the floor`, with id `decoration-from-stack-1`.
  - `a stack that no longer fits sheds books from the top`: four normal books (8) that became thick (12) with a tea cup (15) → the top book stands elsewhere, then the next, until 3 thick books plus the cup (12) fit.
  - `skips kinds it doesn't know` (existing) and an unknown decoration.
  - `useShelf.test.tsx`: `waits for a book a stack names but the list doesn't have yet`.
- [ ] **Step 2:** Run `npm test -- reconcile useShelf`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** Commit: `keep stacks and decorations in line with the books`.

---

### Task 4: What a drop means

All the arranging rules, as pure functions. No gestures here.

**Files:**
- Create: `src/features/shelf/arrange.ts`
- Test: `__tests__/arrange.test.ts`

**Interfaces:**
- Consumes: Task 2's functions and types.
- Produces:
  ```ts
  /** What's being dragged: a whole item, or just the top piece of a stack (top book, or its topper). */
  export type Grab = { itemId: string; part: 'whole' | 'top' };
  export type Target =
    | { kind: 'floor'; row: number; offset: number }
    | { kind: 'swap'; itemId: string }
    | { kind: 'stack'; itemId: string };
  export type Layout = { items: ShelfItem[]; rows: RowSpec[]; booksById: Map<string, Book> };

  /** The grab a press on this piece starts: 'top' for the top piece of a stack of 2+ or a capped stack, else 'whole'. */
  export function grabFor(item: ShelfItem, piece: 'book' | 'topper', bookId?: string): Grab;
  /** leftX: the dragged piece's left edge in units; finger: the finger, in units from the top-left of the first row. */
  export function dropTarget(layout: Layout, grab: Grab, at: { leftX: number; finger: { x: number; y: number } }): Target | null;
  /** The new items, or null if the target doesn't take this grab. */
  export function applyDrop(layout: Layout, grab: Grab, target: Target): ShelfItem[] | null;
  export function toggleLie(layout: Layout, itemId: string): ShelfItem[] | null;
  export function placeDecoration(layout: Layout, decorationId: string): ShelfItem[] | null;
  /** For a floor decoration, or the topper of the stack with this id. */
  export function setLook(layout: Layout, itemId: string, look: DecorLook): ShelfItem[] | null;
  export function removeDecoration(layout: Layout, itemId: string): ShelfItem[];
  export const SNAP_RANGE = 2;
  ```
- Rules (from the Decisions): a piece is never a target for itself. Swap is only between two whole standing `book` items of the same thickness. A face-out book or a whole stack only goes on the floor, except a stack of one uncapped book, which can join another stack. `floor` looks at offsets in order of distance from `round(leftX)` (ties go left) within `SNAP_RANGE`, in the row `rowAtY(finger.y)`. New ids: a lone book off a stack is `book-${bookId}`; a laid-flat book's stack is `stack-${bookId}`; a new decoration is `decoration-${Date.now().toString(36)}${random 4 base-36 chars}`; a topper dropped on the floor gets a new decoration id.

- [ ] **Step 1: Write the failing tests**, a small `layout()` builder at the top, one row of width 30 unless stated:
  - `dropTarget`:
    - `snaps to the nearest unit`: a normal book dropped at `leftX 6.4` in an empty row → floor 6; `6.5` → 7.
    - `moves aside to the nearest free spot within 2 units`: something at 6–7, dropped at 7 → floor 8; at 7 with things at 4–5, 6–7 and 8–9 → null.
    - `goes to the row under the finger`: finger y 14 in two rows → row 1.
    - `swaps two standing books of the same thickness`, finger over the other; different thickness → floor nearby instead; `the face-out book never swaps`.
    - `a book over a stack that takes it joins the stack`; `a book over a stack that can't take it springs back` (null, even with floor next to it).
    - `a decoration over a stack becomes its topper`; `the trailing plant over a stack springs back`.
    - `a whole stack goes only to the floor`; `a stack of one book joins another stack`.
  - `applyDrop`:
    - floor move keeps the id; swap exchanges `row`/`offset`; a book onto a stack is added on top (under the topper if there is one).
    - `a book taken off a stack stands`, with id `book-{bookId}`, and the stack loses it.
    - `grabFor`: the top book of a 2-book stack → `top`; the bottom one → `whole`; the only book of a one-book stack → `whole`; a book under a topper → `whole`; the topper → `top`.
    - `moving a stack moves its topper with it`.
    - `a topper dropped on the floor becomes a decoration` with its variant and mirroring kept.
  - `toggleLie`: `lays a standing book flat where it stands` (→ `stack-{id}`, same offset); `moves it to the nearest spot in the row when 5 units don't fit there`; `null when the row has no 5-unit spot`; `stands a lone lying book back up at the same offset`; null for the face-out book, a stack of 2, a capped stack, a decoration.
  - `placeDecoration`: `first free spot, top row first`; `null when nothing has room`.
  - `setLook`: `a size that doesn't fit is refused` (null); `a topper stays centered`: the stack's offset doesn't change and `footprintOf` stays 5 wide; mirroring always works; `m` and `false` are left out of the saved item, not written as values.
  - `removeDecoration`: a floor copy goes; a stack's topper goes and the stack stays.
- [ ] **Step 2:** Run `npm test -- arrange`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** Commit: `work out what a drop on the shelf means`.

---

### Task 5: Drawing stacks, decorations and hanging leaves

**Files:**
- Create: `src/features/shelf/LyingBook.tsx`, `src/features/shelf/StackView.tsx`, `src/features/shelf/DecorationPiece.tsx`
- Modify: `src/features/shelf/BookcaseView.tsx`, `src/features/rewards/DecorationArt.tsx`
- Test: `__tests__/shelfPieces.test.tsx`, `__tests__/home.test.tsx`

**Interfaces:**
- Consumes: `footprintOf`, `sizeOf`.
- Produces:
  - `DecorationArt({ decoration, unit, locked?, variant?, mirrored? })`: sized by `sizeOf`; `mirrored` adds `transform: [{ scaleX: -1 }]`.
  - `LyingBook({ book, unit, tokens })`: `5·unit × thickness·unit`, spine color from `spineColor`, the title reading left to right when the thickness is at least 2 units (at 1 unit it's too thin, like thin standing spines), format mark at the right end, `accessibilityLabel` `Lying flat: {bookLabel}`.
  - `StackView({ stack, booksById, unit, tokens })`: books bottom-up, then the topper centered on the 5-unit footprint.
  - `DecorationPiece({ item | topper, unit })`: `accessibilityLabel` `{name}`, plus `, mirrored` when mirrored. The touchable area is the decoration's height only; the hang is drawn in the hang layer.
  - `BookcaseView`: same props plus `highlight?: { placed: Placed[]; target: Placed | null }`. Three layers inside the frame: the case (rows and boards), the items (each absolutely placed at `left = (1 + offset)·unit`, bottom on its row's floor), then the hang layer (`pointerEvents="none"`): each floor decoration's hang, clipped at the frame bottom on the last row. `highlight.placed` draws a faint `light` outline on every valid target (stacks that can take a dragged decoration); `highlight.target` fills the spot the drop would take with `light` at 30% opacity.

- [ ] **Step 1: Write the failing tests:**
  - `shelfPieces.test.tsx`: a lying normal book is 5u × 2u with its title; a thin one has no title; a stack of three draws bottom-first with the topper above; a mirrored decoration has `scaleX: -1`; a large bookend is `5u × 8u`; labels as above.
  - `home.test.tsx`: `draws a saved stack and decoration`; `the trailing plant's leaves don't catch taps` (the hang element has `pointerEvents="none"`); `leaves on the bottom row stop at the board` (the hang height there is `1·unit`).
- [ ] **Step 2:** Run `npm test -- shelfPieces home`. Expected: FAIL.
- [ ] **Step 3:** Implement. Draw a test shelf (two stacks, one capped, a mirrored large bookend, the trailing plant on row 1 and on the bottom row) in the browser pane at unit 11 and 7, and send the owner a screenshot.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** Commit: `draw stacks, decorations and hanging leaves`.

---

### Task 6: Dragging on the shelf

**Files:**
- Create: `src/features/shelf/Draggable.tsx`
- Modify: `src/features/shelf/BookcaseView.tsx`, `src/features/shelf/useShelf.ts`, `src/app/(tabs)/index.tsx`
- Test: `__tests__/arrangeShelf.test.tsx` (new), `__tests__/useShelf.test.tsx`, `tests/emulator/shelfStore.test.ts`

**Interfaces:**
- Consumes: Task 4's functions, Task 1's gesture setup.
- Produces:
  - `Draggable({ testID, enabled, onMove, onDrop, onDoubleTap?, onTap?, shakeKey, children })`:
    - `onMove(t: { dx: number; dy: number; x: number; y: number })`: translation, and the touch point inside the piece, all in points. Called on the JS side only when the rounded unit position changes (the parent passes the unit-rounding in).
    - `onDrop(t) => boolean`: true keeps the piece where it landed until the new layout arrives; false springs it back.
    - The hold is `HOLD_MS = 300`. A change of `shakeKey` plays the shake. Gesture testIDs are `${testID}-drag`, `${testID}-double-tap` and `${testID}-tap`.
  - `useShelf` also returns:
    - `canArrange: boolean`: the same `ready` as saving.
    - `arrangeBlocked: 'offline' | 'newer' | null`: `newer` when the saved shelf holds unknown items, `offline` when loaded but not from the server, otherwise null.
    - `arrange(items: ShelfItem[]): void`: holds `items` as the layout on screen and calls `save(saveShelfItems(...))` once. The hold ends when the saved shelf's items equal it, or when the year or reader changes.
  - `BookcaseView` gains `onArrange?: (items: ShelfItem[]) => void`, `canArrange: boolean`, `onDecorationTap?: (itemId: string) => void` and wraps every piece in `Draggable`. A press on a stack book that's the top piece drags `{ itemId, part: 'top' }`; any other stack book drags the whole stack (`grabFor`). While dragging, it calls `dropTarget` on each unit change and shows the result as `highlight`; when dragging a decoration, every stack that `canStack` it is in `highlight.placed`. On drop it calls `applyDrop` and either `onArrange` or a shake. A double-tap calls `toggleLie`, then `onArrange` or a shake.
  - Shelf screen: under the bookcase, `Arranging needs a connection.` or the newer-version line, shown only after a hold while `arrangeBlocked` is set, until the next successful arrange or year change.

- [ ] **Step 1: Write the failing tests:**
  - `arrangeShelf.test.tsx` (renders the shelf screen with the books and shelf mocked as synced, the `bookcase-area` layout fired at 378 × 600, so unit 11; drives `fireGestureHandler(getByGestureTestId(...), [...])`):
    - `dragging a book four units right saves it there`: `saveShelfItems` called once with that book at `offset + 4`.
    - `a drop with no room springs back and saves nothing`.
    - `two same-thickness books swap`.
    - `a double-tap lays a book flat, and another stands it up`.
    - `a book dropped on a stack lies on top of it`.
    - `taking the top book off a stack`, and `pressing the bottom book moves the whole stack`.
    - `the face-out book moves but doesn't lie down`.
    - `no dragging while offline`: shelf `fromCache: true` → no save after a drag, and the offline line shows.
    - `a newer shelf can't be arranged`: a saved `{ kind: 'shelf-cat' }` → no save, the newer-version line shows.
  - `useShelf.test.tsx`: `arrange shows the new layout at once and saves it once`; `a second drop builds on the first before it's saved` (two `arrange` calls before any snapshot → the second save contains both moves); `the held layout ends when the saved shelf catches up`.
  - `shelfStore.test.ts` (emulator): `saves stacks and decorations and reads them back`, with no `undefined` fields.
- [ ] **Step 2:** Run `npm test -- arrangeShelf useShelf` and `npm run test:emulator`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run both again, then `npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5: Simulator check**, installed to the Home Screen with the emulators running: hold-drag a book along a row and to another row; swap two; double-tap to lay flat; build a stack of three; take the top off; move the stack by its bottom book; try a stack past the clearance (shake). Then add two shelf rows and check that a quick swipe scrolls and a hold drags.
- [ ] **Step 6:** Commit: `drag books and stacks on the shelf`.

---

### Task 7: Putting decorations on a shelf

**Files:**
- Create: `src/features/shelf/ShelfYear.tsx`, `src/features/shelf/DecorationSheet.tsx`
- Modify: `src/app/(tabs)/_layout.tsx`, `src/app/(tabs)/index.tsx`, `src/app/(tabs)/decor.tsx`
- Test: `__tests__/decor.test.tsx`, `__tests__/decorationSheet.test.tsx` (new), `__tests__/arrangeShelf.test.tsx`, `__tests__/home.test.tsx`

**Interfaces:**
- Consumes: `placeDecoration`, `setLook`, `removeDecoration`, `canPlace`/`canStack` (for greying sizes), `useShelf().arrange`.
- Produces:
  - `ShelfYearProvider` (inside `BooksProvider` in `(tabs)/_layout.tsx`) and `useShelfYear(): { year: number; pickYear(year: number | null): void; placing: string | null; requestPlace(decorationId: string): void; donePlacing(): void }`. `year` follows the current year while `pickYear(null)`, as `HomeScreen`'s local state does today; that state moves here.
  - Decor: each item in **Yours** gets a button `Put on the {year} shelf` (`accessibilityLabel` `Put the {name} on the {year} shelf`), which calls `requestPlace(id)` and then `router.navigate('/')`. The "soon" line is replaced by `Tap one on a shelf to resize, mirror or take it off.`
  - Shelf screen: when `placing` is set and `canArrange` is true, it calls `placeDecoration` and then `arrange`, or shows `No room for the {name} on this shelf.` above the status line until the next arrange. Either way it then calls `donePlacing()`. The new copy gets the `highlight.target` fill for 2 seconds so it's easy to find.
  - `DecorationSheet({ visible, decoration, look, fits: Record<Variant, boolean>, onLook, onRemove, onClose })`: a `Modal` sheet on `wallShade` with a heading of the decoration's name, the three sizes (selected one marked, ones that don't fit disabled), **Mirror** (a toggle), **Take off the shelf**, **Done**.

- [ ] **Step 1: Write the failing tests:**
  - `decor.test.tsx`: `each decoration you have can go on the shelf you were looking at` (year 2025 picked on Shelf → `Put on the 2025 shelf`; pressing it sets `placing` and navigates to `/`); the new helper line.
  - `arrangeShelf.test.tsx`: `a decoration from Decor lands in the first free spot`; `no room shows a message, saves nothing`; `placing waits until the shelf can be arranged`; `tapping a decoration opens its sheet`; `dragging a decoration onto a stack makes it the topper`; `valid stacks light up while dragging a decoration`.
  - `decorationSheet.test.tsx`: `a size that doesn't fit is disabled`; `Mirror toggles`; `Take off the shelf removes this copy only` (two bookends on the shelf, one removed); `Done closes it`.
  - `home.test.tsx`: the year switcher still works with the year in context, and an app left open over New Year still moves to the new shelf.
- [ ] **Step 2:** Run `npm test -- decor decorationSheet arrangeShelf home`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** Commit: `put decorations on shelves, resize and mirror them`.

---

### Task 8: Simulator, deploy, phone check and docs

- [ ] **Step 1:** Run `npm run test:emulator`, then `npm run build:web && npm test -- exportedHtml hostingConfig`. Expected: PASS.
- [ ] **Step 2:** Whole-branch review (superpowers:requesting-code-review); fix what it confirms.
- [x] **Step 3: Simulator**, installed to the Home Screen with the emulators running. Record results in "Milestone 5 results" below:
  1. Every drag from Task 6's Step 5, plus the face-out book moved to another row.
  2. Two bookends, one mirrored, holding up a run of books in the middle of a row.
  3. A tea cup on a stack; adding a book under it (rises); adding one too many (shake); taking the cup off.
  4. All three sizes of the book nook; the large one refused on a stack.
  5. The trailing plant on row 1, leaves in front of row 2's books; taps on the leaves reach the book behind them.
  6. A past year's shelf: put a decoration on it and arrange it.
  7. Airplane mode in the emulator setup (stop the emulators): a hold shows `Arranging needs a connection.` and nothing moves.
  8. Close and reopen the app: everything is where it was left.
- [ ] **Step 4:** With the owner's go-ahead, run `npm run deploy`. Expected: a deploy to `overbooked-1924c` and the Hosting URL.
- [ ] **Step 5 (manual, on the owner's iPhone):** items 1, 3, 5 and 8 above, and the double-tap: does it lay books flat reliably without starting drags? If not, switch to the long-press menu fallback (Decisions) before closing the milestone.
- [ ] **Step 6:** Update `claude/technical-plan.md`: mark milestone 5 done; settle the open decision (the gesture); State row: no Zustand, one write per drop; decisions log entries for each of this plan's Decisions that differs from the spec (Decor's put-on-shelf button instead of a shelf tray, what a press on a stack moves, books off a stack stand, sizes derived from medium, arranging needs the server, leaves cut at the bottom board). Update the plan list in `CLAUDE.md`. Commit: `record milestone 5 results`.

---

## Milestone 5 results

### Simulator (iPhone 17, iOS 27.3), 2026-12-21
Run in Safari at `http://127.0.0.1:8081`, one tab, against the emulators, not in the installed app. In the installed copy, iOS's own password sheet kept covering the sign-in field. The installed app gets its turn on the owner's phone (Step 5).

1. **Drags:** hold-drag, swap, double-tap to lay flat and stand up, building a stack, taking the top book off, and moving a whole stack by a lower book (to another row and along a row) all work. The face-out book moved from row 0 to row 2. A stack filled to exactly 12 units took its last book; one more shook and stayed off.
2. **Bookends:** a second bookend from Decor landed flush against the right of the Middlemarch stack, and the large mirrored one already held its left side. The pair holds up the stack mid-row.
3. **Tea cup:** with the cup on the Circe/Beloved stack, dropping Middlemarch on it put the book under the cup, and the cup rose. One more book would have gone past 12 units: the drop was refused and nothing changed. **Take off the shelf** in the cup's sheet removed it and left the stack.
4. **Book nook:** it switched from Medium to Large and was drawn bigger. Dragged onto a 7-unit stack, the large nook was refused (7 + 11 > 12) and sprang back.
5. **Trailing plant:** the leaves hang in front of the top of a stack in the row below. A hold that started on a leaf picked up the book behind it (Jazz), which landed standing.
6. **Past year:** on 2025, **Put on the 2025 shelf** placed a bookend next to that year's one book, highlighted. Dragging the book to row 2 saved.
7. **No connection:** a hold shows "Arranging needs a connection." and nothing moves. This was checked earlier in the run with the server unreachable, not by stopping the emulators, which were serving the rest of the checks.
8. **Reload:** reopening the page showed everything where it was left, including the moved face-out book, the large nook and the empty cup stack.

Seen along the way: a downward drag through a row was never visible mid-drag in screenshots. The final review found that on the web a dragged piece was drawn under the next row down. That's fixed in `d335521`, and the fix was checked in the browser pane by asking the page what's on top under the finger mid-drag (one and two rows down).

### Final review
An Opus reviewer read the whole branch (813703e..ae9a69f) and found no Critical issues and three Important ones, all fixed in `d335521` with tests that failed first:
- **Lost decorations:** a decoration, or a stack with its topper, that lost its spot was deleted on the next save. It now moves to the first free gap. Stacks move before standing books, decorations after them, so books get room first.
- **Stale hold:** a held layout could come back after its save, hiding another device's later change, or a save the server refused, and then overwrite it. The hold now ends for good once the saved shelf moves on.
- **Drawn under the next row:** a piece dragged down a row was drawn under the next row down. That row is now lifted while it's dragged.
- **Duplicate ids** (raised from Minor): new stacks and toppers moved to the floor never reuse an id already on the shelf.

Deferred: a piece can stay hidden until the next render if the connection drops mid-drag. A Decor placement that waits offline lands on whichever year is showing when it reconnects. A size from a newer version isn't treated as unknown. A dragged trailing plant leaves its leaves behind until the drop. A drop can land on a layout that changed in the ~30 ms before it's committed.

### Owner's iPhone, 2026-12-21 (first deploy of milestone 5)
1. **Dragging:** finished books drag well, but the hold felt a little long. The reading book and decorations sometimes wouldn't drag. Holding them still showed a copy where they were that followed the finger, but couldn't be put anywhere, and letting go sprang it back.
   - **Cause:** the reading book's cover and every decoration are web pictures (`<img>`). About 650 ms into a still hold, iOS starts its own picture drag (`dragstart`), which cancels the touch. Spines aren't pictures, so books didn't do it. Shown in the simulator with an on-screen event log: without the fix, `dragstart` then `pointercancel`; with it, the same hold drags.
   - **Fixed:** pictures can't be dragged or take touches anywhere in the app (`img { -webkit-user-drag: none; -webkit-touch-callout: none; pointer-events: none; }`). The hold is also shorter, 300 → 200 ms.
2. **Double-tap:** lays books flat and stands them up as expected. Settles the open gesture decision: double-tap stays.
3. **Tea cup:** works. The highlight around a decoration newly put on the shelf from Decor is on purpose. It marks where the copy landed for 2 seconds, and uses the drop-target look.
4. **Trailing plant:** its leaves stayed on the row below while the plant was dragged. Now they're hidden during the drag (browser pane check mid-drag: shown before, hidden after, back after the drop). The plant wouldn't go on a stack. That's on purpose: the 2026-12-19 decision keeps it on a shelf floor, so its leaves have a row below to hang over.

### Owner's iPhone, second round
- The reading book and decorations now drag after a still hold.
- A dragged trailing plant showed no leaves at all, because they were hidden during the drag. The owner asked to see the whole plant while dragging. Now a dragged decoration is drawn unclipped, its leaves moving with it over the rows below, and it's clipped at the floor again after the drop. Checked mid-drag in the browser pane: the leaves are clipped before the change and shown after it.
- Third round: the plant drags with its leaves, and after closing and reopening everything is where it was left. Milestone 5 done.
